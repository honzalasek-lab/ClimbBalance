import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, RotateCcw, Send, Settings, Sparkles, X } from 'lucide-react';
import { buildAiLaunchUrl, getAiProviderDefinition } from '../data/aiProviders';
import { AiProviderId, AppDataState } from '../types/training';
import { generateAiExportSummary, generateCompactAiPrompt } from '../utils/calculations';

interface GeminiCoachModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: AppDataState;
  onOpenAiSettings: () => void;
  onSwitchToBuiltin: () => void;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

function getApiUrl(endpointPath: string): string {
  const cleanPath = endpointPath.replace(/^\/+/, '');
  return API_BASE_URL ? `${API_BASE_URL}/${cleanPath}` : `./${cleanPath}`;
}

const STARTER_PROMPTS = [
  'Co mám dnes trénovat vzhledem k únavě a prstům?',
  'Zhodnoť můj týdenní objem a rovnováhu partií.',
  'Jsou moje šlachy (prsty, lokty, achilovky) v bezpečné zóně?',
  'Navrhni lehkou kompenzaci na dnešek.',
];

export const GeminiCoachModal: React.FC<GeminiCoachModalProps> = ({
  isOpen,
  onClose,
  state,
  onOpenAiSettings,
  onSwitchToBuiltin,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [externalQuestion, setExternalQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeProviderId: AiProviderId = state.settings.preferredAiProvider ?? 'builtin_gemini';
  const providerDef = getAiProviderDefinition(activeProviderId);
  const activeLabel =
    activeProviderId === 'custom'
      ? state.settings.customAiName?.trim() || 'Vlastní AI'
      : providerDef.label;

  const fullExportContext = generateAiExportSummary(state, 30);

  useEffect(() => {
    if (scrollEndRef.current) {
      scrollEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, streamingText, loading]);

  useEffect(() => {
    if (!isOpen && abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setLoading(false);
      setStreamingText('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeProviderId !== 'builtin_gemini') return;
    let cancelled = false;
    const controller = new AbortController();

    fetch(getApiUrl('api/health'), {
      method: 'GET',
      signal: controller.signal,
    })
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          if (!cancelled) setBackendUnavailable(true);
          return;
        }
        const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
        if (!cancelled) {
          setBackendUnavailable(!data?.ok);
        }
      })
      .catch(() => {
        if (!cancelled && !controller.signal.aborted) {
          setBackendUnavailable(true);
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [isOpen, activeProviderId]);

  if (!isOpen) return null;

  const buildFullClipboardText = (question?: string) => {
    const q = question?.trim();
    const intro = q
      ? `Dotaz: ${q}\n\nPřikládám kompletní přehled z mého tréninkového deníku (KineLoad):`
      : 'Ahoj, posílám ti kompletní přehled z mého tréninkového deníku (KineLoad). Prosím zhodnoť mou aktuální zátěž, únavu/šlachy a navrhni dnešní postup:';
    return [intro, '', fullExportContext].join('\n');
  };

  const copyToClipboard = async (question?: string, noticeLabel?: string) => {
    try {
      await navigator.clipboard.writeText(buildFullClipboardText(question));
      setCopiedNotice(
        noticeLabel
          ? `Zkopírováno do schránky · Vlož (Vložit / Ctrl+V) v ${noticeLabel}`
          : 'Data zkopírována do schránky'
      );
      window.setTimeout(() => setCopiedNotice(null), 4000);
    } catch {
      setShowContext(true);
    }
  };

  const getLaunchHref = (question?: string) => {
    const compact = generateCompactAiPrompt(state, question);
    return buildAiLaunchUrl(activeProviderId, state.settings.customAiUrl, compact);
  };

  const sendMessageFallbackJson = async (
    nextMessages: ChatMessage[],
    signal: AbortSignal
  ): Promise<string> => {
    const res = await fetch(getApiUrl('api/gemini/chat'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: nextMessages,
        trainingContext: fullExportContext,
      }),
      signal,
    });
    const contentType = res.headers.get('content-type') || '';
    const rawText = await res.text();
    let data: { reply?: string; error?: string } = {};
    if (rawText && !contentType.includes('text/html')) {
      try {
        data = JSON.parse(rawText) as { reply?: string; error?: string };
      } catch {
        data = {};
      }
    }

    if (res.status === 404 || res.status === 405 || contentType.includes('text/html')) {
      setBackendUnavailable(true);
      throw new Error(
        'Vestavěný AI chat vyžaduje běžící backend server (na čistě statickém hostingu, jako je GitHub Pages bez připojeného serveru, není dostupný).'
      );
    }

    if (!res.ok || !data.reply) {
      throw new Error(data.error || `Chyba serveru (${res.status}).`);
    }
    return data.reply;
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setErrorMsg(null);
    setStreamingText('');
    setLoading(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch(getApiUrl('api/gemini/chat/stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          trainingContext: fullExportContext,
        }),
        signal: controller.signal,
      });

      const contentType = res.headers.get('content-type') || '';

      // If SSE endpoint isn't available yet (e.g. older server), fallback cleanly to JSON endpoint
      if (res.status === 404 || res.status === 405 || contentType.includes('application/json')) {
        if (contentType.includes('application/json')) {
          const errBody = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errBody.error || `Chyba serveru (${res.status}).`);
        }
        const reply = await sendMessageFallbackJson(nextMessages, controller.signal);
        setMessages((prev) => [...prev, { role: 'model', text: reply }]);
        return;
      }

      if (contentType.includes('text/html') || !res.ok || !res.body) {
        if (contentType.includes('text/html')) {
          setBackendUnavailable(true);
          throw new Error(
            'Vestavěný AI chat vyžaduje běžící backend server (na čistě statickém hostingu bez serveru není dostupný).'
          );
        }
        throw new Error(`Chyba spojení se serverem (${res.status}).`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let streamError: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine.startsWith('data:')) continue;
          const jsonPart = trimmedLine.slice(5).trim();
          if (!jsonPart) continue;
          try {
            const payload = JSON.parse(jsonPart) as {
              chunk?: string;
              done?: boolean;
              error?: string;
            };
            if (payload.error) {
              streamError = payload.error;
            }
            if (payload.chunk) {
              accumulated += payload.chunk;
              setStreamingText(accumulated);
            }
          } catch {
            // Ignore malformed SSE line
          }
        }
      }

      if (streamError && !accumulated.trim()) {
        throw new Error(streamError);
      }

      const finalText = accumulated.trim();
      if (!finalText) {
        throw new Error('Gemini nevrátilo žádnou odpověď.');
      }

      setStreamingText('');
      setMessages((prev) => [...prev, { role: 'model', text: finalText }]);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const msg =
        err instanceof Error ? err.message : 'Nepodařilo se spojit s vestavěnou AI.';
      setStreamingText('');
      setErrorMsg(msg);
    } finally {
      abortControllerRef.current = null;
      setLoading(false);
    }
  };

  const isBuiltinMode = activeProviderId === 'builtin_gemini';
  const primaryLaunchHref = getLaunchHref(externalQuestion);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-[88vh] sm:h-[82vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-surface border border-line-strong text-ink overflow-hidden shadow-2xl"
      >
        {/* Clean, Focused Header */}
        <div className="shrink-0 px-5 pt-4 pb-3.5 border-b border-line space-y-2.5">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-ink-muted/30 sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg font-bold leading-tight text-ink">Konzultace s AI</h2>
                <p className="text-xs text-ink-muted truncate">
                  {activeLabel} · tréninková data připojena automaticky
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isBuiltinMode && messages.length > 0 && !loading && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setErrorMsg(null);
                  }}
                  aria-label="Nová konverzace"
                  title="Nová konverzace"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-elevated hover:bg-elevated-hover text-ink-secondary hover:text-ink transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAiSettings}
                aria-label="Změnit AI v nastavení"
                title="Změnit AI v nastavení"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-elevated hover:bg-elevated-hover text-ink-secondary hover:text-ink transition-colors"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zavřít konzultaci"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-elevated hover:bg-elevated-hover text-ink transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {copiedNotice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-500/40 text-emerald-800 dark:bg-[#0F2517] dark:border-[#22C55E]/35 dark:text-[#86EFAC] px-3 py-2 text-xs">
              {copiedNotice}
            </div>
          )}
        </div>

        {/* Optional full context preview */}
        {showContext && (
          <div className="shrink-0 max-h-44 overflow-y-auto bg-inset border-b border-line p-4 font-mono-tabular text-[11px] text-ink-muted whitespace-pre-wrap">
            {fullExportContext}
          </div>
        )}

        {isBuiltinMode ? (
          <>
            {/* Clean In-App Chat Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {backendUnavailable && !errorMsg && (
                <div className="rounded-2xl bg-amber-50 border border-amber-400/50 text-amber-950 dark:bg-[#27180B] dark:border-[#F59E0B]/40 dark:text-[#FDE68A] p-4 text-xs space-y-3">
                  <div className="space-y-1">
                    <div className="font-bold text-sm text-ink">
                      Vestavěný AI chat potřebuje backend server
                    </div>
                    <p className="text-ink-secondary leading-relaxed">
                      Na statickém hostingu (např. GitHub Pages) neběží Node.js server s Gemini
                      API. Můžeš ale jedním kliknutím otevřít externí AI s automaticky připojenými
                      tréninkovými daty, nebo připojit vlastní backend přes{' '}
                      <span className="font-mono-tabular font-semibold">VITE_API_BASE_URL</span>.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(['chatgpt', 'claude', 'gemini_web'] as const).map((pid) => {
                      const label =
                        pid === 'chatgpt'
                          ? 'ChatGPT'
                          : pid === 'claude'
                            ? 'Claude'
                            : 'Gemini (web)';
                      const compact = generateCompactAiPrompt(state, input.trim() || undefined);
                      const href = buildAiLaunchUrl(pid, undefined, compact);
                      if (!href) return null;
                      return (
                        <a
                          key={pid}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => copyToClipboard(input.trim() || undefined, label)}
                          className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-surface border border-line-strong px-3 text-xs font-semibold text-ink hover:bg-elevated transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-accent" />
                          {label}
                        </a>
                      );
                    })}
                    <button
                      type="button"
                      onClick={onOpenAiSettings}
                      className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-fg hover:bg-accent-hover transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      Změnit výchozí AI
                    </button>
                  </div>
                </div>
              )}

              {messages.length === 0 && (
                <div className="space-y-3">
                  <p className="text-xs text-ink-muted leading-relaxed">
                    Zeptej se rovnou tady v okně — tvoje data za posledních 30 dní (tréninky,
                    svalový objem, šlachy, únava i spánek) se pošlou automaticky s každým dotazem:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {STARTER_PROMPTS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="min-h-[48px] rounded-2xl bg-inset border border-line p-3 text-left text-xs font-medium text-ink-secondary hover:bg-elevated hover:text-ink transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-accent text-accent-fg font-medium'
                        : 'bg-inset border border-line text-ink'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {loading && streamingText && (
                <div className="flex justify-start">
                  <div className="max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap bg-inset border border-accent/40 text-ink">
                    {streamingText}
                  </div>
                </div>
              )}

              {loading && !streamingText && (
                <div className="flex justify-start">
                  <div className="rounded-2xl bg-inset border border-line px-4 py-3 text-xs text-ink-muted">
                    AI analyzuje tvoje tréninky a regeneraci…
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-2xl bg-red-50 border border-red-400/50 text-red-800 dark:bg-[#2A1B1C] dark:border-[#EF4444]/35 dark:text-[#FECACA] p-3.5 text-xs space-y-2.5">
                  <div>
                    <div className="font-semibold">Spojení se nezdařilo</div>
                    <div className="mt-0.5 leading-relaxed">{errorMsg}</div>
                    {backendUnavailable && (
                      <div className="mt-1 text-[11px] text-ink-secondary">
                        Tip: Otevři níže ChatGPT nebo Claude (rovnou předvyplní dotaz i data).
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      const lastUserQuestion =
                        messages[messages.length - 1]?.role === 'user'
                          ? messages[messages.length - 1].text
                          : undefined;
                      const compactPrompt = generateCompactAiPrompt(state, lastUserQuestion);
                      const chatGptHref = buildAiLaunchUrl('chatgpt', undefined, compactPrompt);
                      return (
                        <>
                          {lastUserQuestion && (
                            <button
                              type="button"
                              onClick={() => sendMessage(lastUserQuestion)}
                              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl bg-accent hover:bg-accent-hover px-3 text-[11px] font-semibold text-accent-fg transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              Zkusit znovu
                            </button>
                          )}
                          {chatGptHref && (
                            <a
                              href={chatGptHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => copyToClipboard(lastUserQuestion, 'ChatGPT')}
                              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl bg-surface border border-line-strong px-3 text-[11px] font-semibold text-ink hover:bg-elevated transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-accent" />
                              Otevřít ChatGPT (s daty)
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => copyToClipboard(lastUserQuestion)}
                            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-xl bg-surface border border-line-strong px-3 text-[11px] font-semibold text-ink hover:bg-elevated transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5 text-accent" />
                            Zkopírovat dotaz i data
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Quiet context inspection row + Input Form */}
            <div className="shrink-0 border-t border-line bg-surface">
              <div className="px-4 pt-2 flex items-center justify-between text-[11px] text-ink-muted">
                <button
                  type="button"
                  onClick={() => setShowContext((s) => !s)}
                  className="hover:text-ink py-0.5 transition-colors"
                >
                  {showContext ? 'Skrýt připojená data' : 'Zobrazit připojená data'}
                </button>
                <button
                  type="button"
                  onClick={() => copyToClipboard()}
                  className="inline-flex items-center gap-1 hover:text-ink py-0.5 transition-colors"
                >
                  {copiedNotice ? (
                    <Check className="w-3 h-3 text-emerald-600 dark:text-[#4ADE80]" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  Zkopírovat data
                </button>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="p-3 sm:p-4 pt-2 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Napiš dotaz k tréninku, prstům nebo únavě…"
                  className="min-h-[46px] flex-1 rounded-2xl bg-inset border border-line-strong px-4 text-sm text-ink placeholder:text-ink-muted"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Odeslat dotaz"
                  className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-2xl bg-accent text-accent-fg disabled:opacity-40 hover:bg-accent-hover transition-colors"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </div>
          </>
        ) : (
          /* Single-Provider External AI Launch View + One-Tap Switch to Built-in Chat */
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            <div className="rounded-2xl bg-accent-soft border border-accent/35 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs text-ink-secondary leading-snug">
                Nechceš kopírovat data a přepínat okna? Použij vestavěného AI poradce přímo tady.
              </div>
              <button
                type="button"
                onClick={onSwitchToBuiltin}
                className="min-h-[38px] shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-fg hover:bg-accent-hover transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Chatovat přímo v aplikaci
              </button>
            </div>

            {!primaryLaunchHref ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-400/50 text-amber-900 dark:bg-[#271609] dark:border-[#F97316]/40 dark:text-[#FDBA74] p-4 text-xs space-y-2.5">
                <div className="font-semibold">Vlastní AI odkaz není nastaven</div>
                <p className="text-ink-secondary">
                  Doplň v Nastavení platnou webovou adresu své AI (např. https://chat.mistral.ai).
                </p>
                <button
                  type="button"
                  onClick={onOpenAiSettings}
                  className="min-h-[40px] rounded-xl bg-accent hover:bg-accent-hover px-3.5 text-xs font-semibold text-accent-fg transition-colors"
                >
                  Otevřít Nastavení
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-ink-secondary">
                    Tvůj dotaz pro {activeLabel} (volitelné)
                  </label>
                  <input
                    type="text"
                    value={externalQuestion}
                    onChange={(e) => setExternalQuestion(e.target.value)}
                    placeholder="Např. Můžu zítra lézt těžké bouldery?"
                    className="min-h-[46px] w-full rounded-2xl bg-inset border border-line-strong px-4 text-sm text-ink placeholder:text-ink-muted"
                  />
                </div>

                <a
                  href={primaryLaunchHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => copyToClipboard(externalQuestion, activeLabel)}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-accent px-4 text-sm font-semibold text-accent-fg hover:bg-accent-hover transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  {providerDef.supportsUrlPrefill
                    ? `Otevřít ${activeLabel} s dotazem a daty`
                    : `Zkopírovat data & otevřít ${activeLabel}`}
                </a>

                <p className="text-[11px] text-ink-muted leading-relaxed">
                  {providerDef.supportsUrlPrefill
                    ? `${activeLabel} automaticky předvyplní dotaz i přehled tréninků přímo do psacího pole. Kompletní 30denní export máš navíc zálohovaný ve schránce.`
                    : `Po kliknutí se dotaz i tréninková data zkopírují do schránky a otevře se ${activeLabel}. Pro chat bez přepínání oken můžeš kdykoli kliknout výše na „Chatovat přímo v aplikaci“.`}
                </p>

                <div className="space-y-2 pt-1">
                  <div className="text-xs font-medium text-ink-muted">
                    Rychlé dotazy jedním klepnutím:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {STARTER_PROMPTS.map((q) => {
                      const qHref = getLaunchHref(q) ?? primaryLaunchHref;
                      return (
                        <a
                          key={q}
                          href={qHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => copyToClipboard(q, activeLabel)}
                          className="min-h-[52px] flex items-center justify-between gap-2 rounded-2xl bg-inset border border-line p-3 text-left text-xs font-medium text-ink-secondary hover:bg-elevated hover:text-ink transition-colors"
                        >
                          <span>{q}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-accent shrink-0" />
                        </a>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-line flex items-center justify-between text-xs text-ink-muted">
                  <button
                    type="button"
                    onClick={() => setShowContext((s) => !s)}
                    className="hover:text-ink py-1 transition-colors"
                  >
                    {showContext ? 'Skrýt připojená data' : 'Zobrazit připojená data'}
                  </button>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(externalQuestion)}
                    className="inline-flex items-center gap-1.5 hover:text-ink py-1 transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Jen zkopírovat vše
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
