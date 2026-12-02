import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Send, Sparkles, X } from 'lucide-react';
import { AppDataState } from '../types/training';
import { generateAiExportSummary } from '../utils/calculations';

interface GeminiCoachModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: AppDataState;
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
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
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showContext, setShowContext] = useState(false);
  const [copiedExternal, setCopiedExternal] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const trainingContext = generateAiExportSummary(state, 30);

  useEffect(() => {
    if (scrollEndRef.current) {
      scrollEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  if (!isOpen) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          trainingContext,
        }),
      });
      const rawText = await res.text();
      let data: { reply?: string; error?: string } = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText) as { reply?: string; error?: string };
        } catch {
          data = {};
        }
      }

      if (res.status === 404 || res.status === 405) {
        throw new Error(
          'Vestavěný AI chat vyžaduje běžící backend server (na statickém webu typu GitHub Pages není dostupný).',
        );
      }

      if (!res.ok || !data.reply) {
        throw new Error(data.error || `Chyba serveru (${res.status}).`);
      }
      setMessages((prev) => [...prev, { role: 'model', text: data.reply! }]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Nepodařilo se spojit s Gemini.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyForExternal = async () => {
    const fullPrompt = [
      'Ahoj Gemini, posílám ti aktuální export z mého tréninkového deníku (Trénink & Rovnováha 3.0). Prosím zhodnoť mou aktuální zátěž, stav prstů/šlach a navrhni další postup:',
      '',
      trainingContext,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(fullPrompt);
      setCopiedExternal(true);
      window.setTimeout(() => setCopiedExternal(false), 3000);
    } catch {
      setShowContext(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-[90vh] sm:h-[84vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#171B1F] border border-white/[0.1] text-[#E6E9ED] overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-5 pt-4 pb-3 border-b border-white/[0.08] space-y-2.5">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A8C7FA]/15 text-[#A8C7FA]">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold leading-tight">Konzultace s Gemini</h2>
                <p className="text-xs text-[#9BA3AF]">
                  Všechna aktuální data (30 dní, svaly, prsty, spánek) jsou připojena automaticky
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zavřít konzultaci"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#222830] text-[#E6E9ED]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Action bar: Copy + Open external Gemini + Inspect exported context */}
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://gemini.google.com/app"
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCopyForExternal}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#222830] px-3 py-1.5 text-xs font-semibold text-[#A8C7FA] hover:bg-[#2B333E]"
            >
              {copiedExternal ? (
                <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
              ) : (
                <ExternalLink className="w-3.5 h-3.5" />
              )}
              {copiedExternal
                ? 'Data zkopírována · Vlož v Gemini'
                : 'Zkopírovat vše & otevřít Gemini'}
            </a>

            <button
              type="button"
              onClick={handleCopyForExternal}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#111518] border border-white/[0.08] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-white"
            >
              <Copy className="w-3.5 h-3.5" />
              Jen zkopírovat data
            </button>

            <button
              type="button"
              onClick={() => setShowContext((s) => !s)}
              className="min-h-[38px] rounded-xl px-2.5 text-xs text-[#9BA3AF] hover:text-[#E6E9ED]"
            >
              {showContext ? 'Skrýt exportovaný kontext' : 'Zobrazit exportovaný kontext'}
            </button>
          </div>
        </div>

        {/* Optional context preview */}
        {showContext && (
          <div className="shrink-0 max-h-44 overflow-y-auto bg-[#0E1113] border-b border-white/[0.08] p-4 font-mono-tabular text-[11px] text-[#9BA3AF] whitespace-pre-wrap">
            {trainingContext}
          </div>
        )}

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {messages.length === 0 && (
            <div className="space-y-3">
              <p className="text-xs text-[#9BA3AF] leading-relaxed">
                Zeptej se rovnou na aktuální tréninkovou situaci, přetížení prstů po lezení nebo
                plánování dalších dnů:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STARTER_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="min-h-[48px] rounded-2xl bg-[#111518] border border-white/[0.07] p-3 text-left text-xs font-medium text-[#CBD5E1] hover:bg-[#1E242B] hover:text-white transition-colors"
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
                    ? 'bg-[#A8C7FA] text-[#062E6F] font-medium'
                    : 'bg-[#111518] border border-white/[0.07] text-[#E6E9ED]'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-[#111518] border border-white/[0.07] px-4 py-3 text-xs text-[#9BA3AF]">
                Gemini analyzuje tvoje tréninky a regeneraci…
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-[#2A1B1C] border border-[#EF4444]/35 p-3.5 text-xs text-[#FECACA] space-y-1">
              <div className="font-semibold">Spojení se nezdařilo</div>
              <div>{errorMsg}</div>
              <div className="text-[#9BA3AF]">
                Můžeš kdykoli použít tlačítko „Zkopírovat vše &amp; otevřít Gemini“ výše a vložit
                data přímo do své aplikace Gemini.
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="shrink-0 p-3 sm:p-4 border-t border-white/[0.08] bg-[#14181C] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Napiš dotaz k tréninku, prstům nebo únavě…"
            className="min-h-[46px] flex-1 rounded-2xl bg-[#0E1113] border border-white/[0.08] px-4 text-sm text-[#E6E9ED] placeholder:text-[#64748B]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Odeslat dotaz"
            className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-2xl bg-[#A8C7FA] text-[#062E6F] disabled:opacity-40 hover:bg-[#BED6FB] transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};
