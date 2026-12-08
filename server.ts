import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { GenerateContentResponse } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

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
const MODEL_TIMEOUT_MS = 18_000;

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

function buildSystemInstruction(trainingContext: string): string {
  return [
    'Jsi odborný sportovně-fyziologický poradce aplikace „KineLoad“.',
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
}

function parseChatPayload(req: express.Request): {
  error?: { status: number; message: string };
  contents?: { role: 'user' | 'model'; parts: { text: string }[] }[];
  systemInstruction?: string;
} {
  const body = req.body as {
    messages?: unknown;
    trainingContext?: unknown;
  };

  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    return { error: { status: 400, message: 'Chybí zpráva pro Gemini.' } };
  }

  if (body.messages.length > MAX_MESSAGES) {
    return {
      error: { status: 400, message: 'Konverzace překročila maximální délku pro jeden dotaz.' },
    };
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
      role: (m.role === 'model' ? 'model' : 'user') as 'user' | 'model',
      parts: [{ text: m.text.trim().slice(0, MAX_MESSAGE_CHARS) }],
    }));

  if (contents.length === 0) {
    return { error: { status: 400, message: 'Zpráva nesmí být prázdná.' } };
  }

  return {
    contents,
    systemInstruction: buildSystemInstruction(trainingContext),
  };
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const status =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status?: number }).status === 'number'
      ? (err as { status: number }).status
      : 500;
  const errMsg = err instanceof Error ? err.message : '';

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'API klíč pro Gemini není na serveru nastaven (zkontroluj Settings > Secrets).',
    };
  }
  if (
    status === 401 ||
    status === 403 ||
    errMsg.includes('API_KEY_INVALID') ||
    errMsg.includes('PERMISSION_DENIED')
  ) {
    return {
      status: 403,
      message: 'Neplatný nebo nedostatečně oprávněný API klíč Gemini. Zkontroluj Settings > Secrets.',
    };
  }
  if (status === 429) {
    return {
      status: 429,
      message: 'Služba Gemini je dočasně přetížená (limit dotazů). Zkus to prosím za chvilku.',
    };
  }
  if (status === 503) {
    return {
      status: 503,
      message: 'Model Gemini je momentálně dočasně přetížený. Zkus to prosím za chvilku.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 502,
    message: 'Nepodařilo se zpracovat dotaz v Gemini. Zkus to prosím znovu.',
  };
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error(`Timeout (${ms}ms) při čekání na ${label}`);
          (timeoutErr as { status?: number }).status = 504;
          reject(timeoutErr);
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  const configuredOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use('/api', (req, res, next) => {
    const origin = typeof req.headers.origin === 'string' ? req.headers.origin.replace(/\/+$/, '') : '';
    const isAllowedOrigin =
      Boolean(origin) &&
      (configuredOrigins.includes('*') ||
        configuredOrigins.includes(origin) ||
        /^https:\/\/[a-z0-9-]+\.github\.io$/i.test(origin) ||
        /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin));

    if (isAllowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Streaming SSE endpoint for immediate feedback and zero proxy-timeout stalls
  app.post('/api/gemini/chat/stream', async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res
        .status(429)
        .json({ error: 'Příliš mnoho dotazů za minutu. Zkus to prosím za chvíli.' });
      return;
    }

    const parsed = parseChatPayload(req);
    if (parsed.error || !parsed.contents || !parsed.systemInstruction) {
      res.status(parsed.error?.status ?? 400).json({ error: parsed.error?.message ?? 'Neplatný požadavek.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    // Keep connection alive while model starts thinking
    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': keepalive\n\n');
      }
    }, 4000);

    try {
      const ai = getGeminiClient();
      const modelsToTry = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'] as const;
      let streamedAnyText = false;
      let lastError: unknown = null;

      for (const modelName of modelsToTry) {
        const startedAt = Date.now();
        try {
          const stream = await withTimeout(
            ai.models.generateContentStream({
              model: modelName,
              contents: parsed.contents,
              config: {
                systemInstruction: parsed.systemInstruction,
                ...(modelName === 'gemini-4-hydrogen'
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
              },
            }),
            MODEL_TIMEOUT_MS,
            modelName
          );

          for await (const chunk of stream) {
            const c = chunk as GenerateContentResponse;
            const piece = c.text;
            if (piece) {
              streamedAnyText = true;
              sendEvent({ chunk: piece });
            }
          }

          if (streamedAnyText) {
            console.log(`[api/gemini/chat/stream] ${modelName} OK in ${Date.now() - startedAt}ms`);
            break;
          }
        } catch (err) {
          lastError = err;
          console.warn(
            `[api/gemini/chat/stream] ${modelName} failed in ${Date.now() - startedAt}ms:`,
            err instanceof Error ? err.message : err
          );
          if (streamedAnyText) {
            break;
          }
          const errStatus =
            typeof err === 'object' &&
            err !== null &&
            'status' in err &&
            typeof (err as { status?: number }).status === 'number'
              ? (err as { status: number }).status
              : 500;
          if (errStatus === 400 || errStatus === 401 || errStatus === 403) {
            throw err;
          }
        }
      }

      if (!streamedAnyText) {
        throw lastError ?? new Error('Gemini nevrátilo žádnou odpověď.');
      }

      sendEvent({ done: true });
      res.end();
    } catch (err: unknown) {
      console.error('[api/gemini/chat/stream] Error:', err);
      const mapped = mapGeminiError(err);
      sendEvent({ error: mapped.message });
      res.end();
    } finally {
      clearInterval(heartbeat);
    }
  });

  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (isRateLimited(clientIp)) {
        res
          .status(429)
          .json({ error: 'Příliš mnoho dotazů za minutu. Zkus to prosím za chvíli.' });
        return;
      }

      const parsed = parseChatPayload(req);
      if (parsed.error || !parsed.contents || !parsed.systemInstruction) {
        res.status(parsed.error?.status ?? 400).json({ error: parsed.error?.message ?? 'Neplatný požadavek.' });
        return;
      }

      const ai = getGeminiClient();
      const modelsToTry = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'] as const;
      let response: GenerateContentResponse | null = null;
      let lastError: unknown = null;

      for (const modelName of modelsToTry) {
        const startedAt = Date.now();
        try {
          response = await withTimeout(
            ai.models.generateContent({
              model: modelName,
              contents: parsed.contents,
              config: {
                systemInstruction: parsed.systemInstruction,
                ...(modelName === 'gemini-4-hydrogen'
                  ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                  : {}),
              },
            }),
            MODEL_TIMEOUT_MS,
            modelName
          );
          if (response.text?.trim()) {
            console.log(`[api/gemini/chat] ${modelName} OK in ${Date.now() - startedAt}ms`);
            break;
          }
        } catch (err) {
          lastError = err;
          console.warn(
            `[api/gemini/chat] ${modelName} failed in ${Date.now() - startedAt}ms:`,
            err instanceof Error ? err.message : err
          );
          const errStatus =
            typeof err === 'object' &&
            err !== null &&
            'status' in err &&
            typeof (err as { status?: number }).status === 'number'
              ? (err as { status: number }).status
              : 500;
          if (errStatus === 400 || errStatus === 401 || errStatus === 403) {
            throw err;
          }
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
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.message });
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
