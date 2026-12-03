import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY není na serveru nastaven.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 2000;
const MAX_CONTEXT_CHARS = 24000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const requestLogByIp = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const recent = (requestLogByIp.get(ip) || []).filter((ts) => ts > windowStart);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    requestLogByIp.set(ip, recent);
    return true;
  }

  recent.push(now);
  requestLogByIp.set(ip, recent);

  // Prevent unbounded memory growth from stale keys
  if (requestLogByIp.size > 500) {
    for (const [key, timestamps] of requestLogByIp.entries()) {
      const active = timestamps.filter((ts) => ts > windowStart);
      if (active.length === 0) {
        requestLogByIp.delete(key);
      } else {
        requestLogByIp.set(key, active);
      }
    }
  }
  return false;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (isRateLimited(clientIp)) {
        res
          .status(429)
          .json({ error: 'Příliš mnoho dotazů za minutu. Zkus to prosím za chvíli.' });
        return;
      }

      const body = req.body as {
        messages?: unknown;
        trainingContext?: unknown;
      };

      if (!Array.isArray(body?.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Chybí zpráva pro Gemini.' });
        return;
      }

      if (body.messages.length > MAX_MESSAGES) {
        res.status(400).json({ error: 'Konverzace překročila maximální délku pro jeden dotaz.' });
        return;
      }

      const trainingContext =
        typeof body?.trainingContext === 'string'
          ? body.trainingContext.trim().slice(0, MAX_CONTEXT_CHARS)
          : '';

      const contents = body.messages
        .filter((m): m is ChatMessageInput => {
          if (!m || typeof m !== 'object') return false;
          const candidate = m as Partial<ChatMessageInput>;
          return (
            (candidate.role === 'user' || candidate.role === 'model') &&
            typeof candidate.text === 'string' &&
            candidate.text.trim().length > 0
          );
        })
        .slice(-14)
        .map((m) => ({
          role: m.role === 'model' ? 'model' : 'user',
          parts: [{ text: m.text.trim().slice(0, MAX_MESSAGE_CHARS) }],
        }));

      if (contents.length === 0) {
        res.status(400).json({ error: 'Zpráva nesmí být prázdná.' });
        return;
      }

      const ai = getGeminiClient();

      const systemInstruction = [
        'Jsi odborný sportovně-fyziologický poradce aplikace „Trénink & Rovnováha 3.0“.',
        'Komunikuj česky, věcně, prakticky a srozumitelně pro mobilní obrazovku.',
        'Vycházej výhradně z níže přiložených tréninkových dat uživatele (svalový objem, AU, lezení, badminton, kolo, domácí silový trénink, ranní check-iny kloubů/šlach, spánek a suplementace).',
        'Zásady vědecké poctivosti:',
        '1) Jasně rozlišuj svalovou únavu, zátěž šlach (zejména poutka prstů při lezení, lokty, achilovky při badmintonu), kloubní bolest a celkovou únavu/spánek.',
        '2) Orientační modely a odhady nikdy nevydávej za skutečně změřenou biologickou regeneraci.',
        '3) Při hlášené bolesti kloubu nebo šlachy buď konzervativní a doporuč oblast nezatěžovat.',
        '4) Pokud dnešní ranní check-in chybí, nepředpokládej automaticky, že je vše v pořádku.',
        '5) Suplementy (kreatin, hořčík, D3, omega-3) nepovažuj za důkaz akutního zotavení.',
        '',
        '--- AKTUÁLNÍ DATA UŽIVATELE ---',
        trainingContext || 'Uživatel zatím nemá uložené žádné záznamy.',
      ].join('\n');

      const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
      let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null = null;
      let lastError: unknown = null;

      for (const modelName of modelsToTry) {
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            response = await ai.models.generateContent({
              model: modelName,
              contents,
              config: {
                systemInstruction,
                ...(modelName === 'gemini-4-hydrogen'
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
              },
            });
            if (response.text?.trim()) {
              break;
            }
          } catch (err) {
            lastError = err;
            const errStatus =
              typeof err === 'object' &&
              err !== null &&
              'status' in err &&
              typeof (err as { status?: number }).status === 'number'
                ? (err as { status: number }).status
                : 500;
            // Stop immediately on auth or bad-request errors
            if (errStatus === 400 || errStatus === 401 || errStatus === 403) {
              throw err;
            }
            if (attempt === 0 && (errStatus === 503 || errStatus === 429 || errStatus >= 500)) {
              await new Promise((resolve) => setTimeout(resolve, 450));
              continue;
            }
          }
          break;
        }
        if (response?.text?.trim()) {
          break;
        }
      }

      if (!response) {
        throw lastError ?? new Error('Nepodařilo se získat odpověď z Gemini.');
      }

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini nevrátilo žádnou odpověď.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      console.error('[api/gemini/chat] Error:', err);
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: number }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      const errMsg = err instanceof Error ? err.message : '';

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'API klíč pro Gemini není na serveru nastaven (zkontroluj Settings > Secrets).',
        });
        return;
      }
      if (
        status === 401 ||
        status === 403 ||
        errMsg.includes('API_KEY_INVALID') ||
        errMsg.includes('PERMISSION_DENIED')
      ) {
        res.status(403).json({
          error: 'Neplatný nebo nedostatečně oprávněný API klíč Gemini. Zkontroluj Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error: 'Služba Gemini je dočasně přetížená (limit dotazů). Zkus to za chvíli nebo použij externí AI níže.',
        });
        return;
      }
      if (status === 503) {
        res.status(503).json({
          error: 'Model Gemini je momentálně dočasně přetížený. Zkus to prosím za chvilku nebo vyber jinou AI v horní liště.',
        });
        return;
      }
      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: 'Nepodařilo se zpracovat dotaz v Gemini. Zkus to prosím znovu nebo vyber jinou AI v horní liště.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build nenalezen.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
