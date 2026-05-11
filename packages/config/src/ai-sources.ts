/**
 * AI source allowlists — single source of truth.
 * Referenced only from this file. No duplicated string literals elsewhere.
 */

export const AI_REFERRER_HOSTNAMES = [
  'chatgpt.com',
  'chat.openai.com',
  'perplexity.ai',
  'www.perplexity.ai',
  'gemini.google.com',
  'bard.google.com',
  'copilot.microsoft.com',
  'claude.ai',
  'you.com',
  'phind.com',
  'meta.ai',
  'poe.com',
  'kagi.com',
  'andi.com',
] as const;

/** DuckDuckGo only when path indicates DuckAssist */
export const DUCKDUCKGO_HOST = 'duckduckgo.com' as const;

export function isAIReferrer(hostname: string, pathname?: string): boolean {
  if ((AI_REFERRER_HOSTNAMES as readonly string[]).includes(hostname)) {
    return true;
  }
  if (hostname === DUCKDUCKGO_HOST && pathname?.includes('duckassist')) {
    return true;
  }
  return false;
}

export const AI_TRAINING_CRAWLERS = [
  'GPTBot',
  'ClaudeBot',
  'anthropic-ai',
  'Google-Extended',
  'Bytespider',
  'CCBot',
  'Applebot-Extended',
  'Meta-ExternalAgent',
  'FacebookBot',
  'cohere-ai',
  'Diffbot',
  'omgili',
  'ImagesiftBot',
] as const;

export const AI_RETRIEVAL_CRAWLERS = [
  'ChatGPT-User',
  'OAI-SearchBot',
  'Perplexity-User',
  'PerplexityBot',
  'Claude-User',
  'Claude-Web',
] as const;

export const ALL_AI_CRAWLERS = [
  ...AI_TRAINING_CRAWLERS,
  ...AI_RETRIEVAL_CRAWLERS,
] as const;

export function classifyBot(
  userAgent: string,
): 'training' | 'retrieval' | null {
  for (const bot of AI_RETRIEVAL_CRAWLERS) {
    if (userAgent.includes(bot)) return 'retrieval';
  }
  for (const bot of AI_TRAINING_CRAWLERS) {
    if (userAgent.includes(bot)) return 'training';
  }
  return null;
}
