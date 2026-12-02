import { AiProviderId } from '../types/training';

export interface AiProviderDefinition {
  id: AiProviderId;
  label: string;
  description: string;
  baseUrl?: string;
  supportsUrlPrefill: boolean;
  isBuiltin?: boolean;
}

export const AI_PROVIDER_OPTIONS: AiProviderDefinition[] = [
  {
    id: 'builtin_gemini',
    label: 'Vestavěná AI v aplikaci (Gemini)',
    description:
      'Odpovídá přímo tady v okně. Dotaz i kompletní tréninková data se pošlou automaticky bez kopírování.',
    supportsUrlPrefill: false,
    isBuiltin: true,
  },
  {
    id: 'chatgpt',
    label: 'ChatGPT',
    description:
      'Otevře chatgpt.com a rovnou předvyplní tvůj dotaz i přehled tréninků do psacího pole.',
    baseUrl: 'https://chatgpt.com/',
    supportsUrlPrefill: true,
  },
  {
    id: 'claude',
    label: 'Claude',
    description:
      'Otevře claude.ai a rovnou předvyplní tvůj dotaz i přehled tréninků do psacího pole.',
    baseUrl: 'https://claude.ai/new',
    supportsUrlPrefill: true,
  },
  {
    id: 'perplexity',
    label: 'Perplexity',
    description:
      'Otevře perplexity.ai s předvyplněným dotazem a souhrnem posledních tréninků.',
    baseUrl: 'https://www.perplexity.ai/',
    supportsUrlPrefill: true,
  },
  {
    id: 'copilot',
    label: 'Microsoft Copilot',
    description:
      'Otevře copilot.microsoft.com s předvyplněným dotazem i přehledem tréninků.',
    baseUrl: 'https://copilot.microsoft.com/',
    supportsUrlPrefill: true,
  },
  {
    id: 'gemini_web',
    label: 'Gemini (web / aplikace)',
    description:
      'Otevře gemini.google.com a zkopíruje data do schránky (Google zatím neumí text předvyplnit přes odkaz).',
    baseUrl: 'https://gemini.google.com/app',
    supportsUrlPrefill: false,
  },
  {
    id: 'custom',
    label: 'Vlastní AI odkaz',
    description:
      'Zadej vlastní webovou adresu jiné AI (např. Mistral Le Chat, Grok) – data se zkopírují do schránky.',
    supportsUrlPrefill: false,
  },
];

export function getSafeExternalUrl(raw?: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(normalized);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getAiProviderDefinition(id?: AiProviderId): AiProviderDefinition {
  return AI_PROVIDER_OPTIONS.find((p) => p.id === id) ?? AI_PROVIDER_OPTIONS[0];
}

export function buildAiLaunchUrl(
  providerId: AiProviderId,
  customUrl: string | undefined,
  compactPrompt: string
): string | null {
  const def = getAiProviderDefinition(providerId);
  if (def.isBuiltin) return null;

  if (providerId === 'custom') {
    return getSafeExternalUrl(customUrl);
  }

  if (!def.baseUrl) return null;

  if (def.supportsUrlPrefill) {
    try {
      const url = new URL(def.baseUrl);
      url.searchParams.set('q', compactPrompt);
      return url.toString();
    } catch {
      return def.baseUrl;
    }
  }

  return def.baseUrl;
}
