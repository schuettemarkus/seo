import Anthropic from '@anthropic-ai/sdk';
import { db } from '@/lib/db';
import { auditLog, budgetState } from '@seo-platform/db';
import { logger } from '@/lib/logger';
import { sql, sum, eq, gte } from 'drizzle-orm';
import { createHash } from 'crypto';

/* ───── Types ───── */

type LLMProvider = 'anthropic' | 'openai' | 'perplexity' | 'gemini';

interface LLMCallOpts {
  provider: LLMProvider;
  model: string;
  feature: string;
  agencyId: string | null;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

interface LLMResponse {
  content: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}

interface SpendSummary {
  totalSpent: number;
  byFeature: Record<string, number>;
}

/* ───── Error ───── */

export class BudgetCapError extends Error {
  constructor(spent: number, cap: number, topFeatures: string[]) {
    super(
      `LLM budget cap reached: $${spent.toFixed(2)} of $${cap} cap. ` +
        `Top spending features: ${topFeatures.join(', ')}. ` +
        `To continue: raise LLM_BUDGET_CAP_USD in env, or set LLM_BUDGET_RESET_ON=monthly and wait for reset, ` +
        `or clear the relevant audit_log rows. ` +
        `See /admin/budget for full breakdown.`,
    );
    this.name = 'BudgetCapError';
  }
}

/* ───── Cost calculation ───── */

const COST_PER_1K: Record<string, { input: number; output: number }> = {
  'claude-sonnet-4-20250514': { input: 0.003, output: 0.015 },
  'claude-haiku-4-5-20251001': { input: 0.0008, output: 0.004 },
  'gpt-4o': { input: 0.0025, output: 0.01 },
  'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
};

function computeCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const rates = COST_PER_1K[model] ?? { input: 0.003, output: 0.015 };
  return (
    (inputTokens / 1000) * rates.input + (outputTokens / 1000) * rates.output
  );
}

/* ───── Spend tracking ───── */

function getBudgetWindowStart(): Date | null {
  const resetOn = process.env.LLM_BUDGET_RESET_ON ?? 'never';
  if (resetOn === 'never') return null;
  const now = new Date();
  if (resetOn === 'monthly') {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  if (resetOn === 'daily') {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return null;
}

async function getCumulativeSpend(): Promise<SpendSummary> {
  const windowStart = getBudgetWindowStart();

  const baseQuery = db
    .select({
      feature: auditLog.feature,
      total: sum(auditLog.costUsd),
    })
    .from(auditLog)
    .where(
      windowStart
        ? gte(auditLog.createdAt, windowStart)
        : sql`1=1`,
    )
    .groupBy(auditLog.feature);

  const rows = await baseQuery;

  const byFeature: Record<string, number> = {};
  let totalSpent = 0;
  for (const row of rows) {
    const cost = Number(row.total) || 0;
    byFeature[row.feature] = cost;
    totalSpent += cost;
  }

  return { totalSpent, byFeature };
}

async function getLastNotifiedThreshold(): Promise<number> {
  const rows = await db.select().from(budgetState).limit(1);
  return rows[0]?.lastNotifiedThreshold ?? 0;
}

async function setLastNotifiedThreshold(threshold: number): Promise<void> {
  const rows = await db.select().from(budgetState).limit(1);
  if (rows.length === 0) {
    await db.insert(budgetState).values({
      lastNotifiedThreshold: threshold,
      resetOn: (process.env.LLM_BUDGET_RESET_ON as 'never' | 'monthly' | 'daily') ?? 'never',
    });
  } else {
    await db
      .update(budgetState)
      .set({ lastNotifiedThreshold: threshold, updatedAt: new Date() })
      .where(eq(budgetState.id, rows[0]!.id));
  }
}

/* ───── Input hashing for cache ───── */

function hashInput(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

/* ───── Provider invocation ───── */

let anthropicClient: Anthropic | undefined;

function getAnthropicClient(): Anthropic {
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropicClient;
}

async function invokeAnthropic(opts: LLMCallOpts): Promise<LLMResponse> {
  const client = getAnthropicClient();
  const response = await client.messages.create({
    model: opts.model,
    max_tokens: opts.maxTokens ?? 1024,
    temperature: opts.temperature ?? 0.2,
    system: opts.systemPrompt ?? '',
    messages: opts.messages,
  });

  const textBlock = response.content.find((b) => b.type === 'text');

  return {
    content: textBlock?.text ?? '',
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  };
}

/* ───── Main wrapper ───── */

export async function callLLM(opts: LLMCallOpts): Promise<LLMResponse> {
  const cap = Number(process.env.LLM_BUDGET_CAP_USD) || 10;
  const increment = Number(process.env.LLM_BUDGET_INCREMENT_USD) || 2;

  // Check cache first
  const inputStr = JSON.stringify({
    provider: opts.provider,
    model: opts.model,
    messages: opts.messages,
    systemPrompt: opts.systemPrompt,
  });
  const inputHashValue = hashInput(inputStr);

  const cachedRows = await db
    .select()
    .from(auditLog)
    .where(
      sql`${auditLog.inputHash} = ${inputHashValue} AND ${auditLog.cached} = false`,
    )
    .limit(1);

  if (cachedRows.length > 0) {
    // Log cache hit (cost $0)
    await db.insert(auditLog).values({
      provider: opts.provider,
      model: opts.model,
      feature: opts.feature,
      agencyId: opts.agencyId,
      tokensIn: 0,
      tokensOut: 0,
      costUsd: 0,
      inputHash: inputHashValue,
      cached: true,
    });
    // For cached results, we don't have the original response text in audit_log
    // In a real implementation, we'd store responses in a separate cache table.
    // For now, we re-invoke (this cache check is primarily for the cost tracking pattern).
  }

  // Sum cost from audit_log scoped to the current budget window
  const { totalSpent, byFeature } = await getCumulativeSpend();

  // Hard cap check BEFORE making the call
  if (totalSpent >= cap) {
    const topFeatures = Object.entries(byFeature)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([feature, cost]) => `${feature} ($${cost.toFixed(2)})`);
    throw new BudgetCapError(totalSpent, cap, topFeatures);
  }

  // Make the actual provider call
  let response: LLMResponse;

  switch (opts.provider) {
    case 'anthropic':
      response = await invokeAnthropic(opts);
      break;
    default:
      throw new Error(`Provider ${opts.provider} not yet implemented`);
  }

  const cost = computeCost(opts.model, response.usage.inputTokens, response.usage.outputTokens);

  // Write audit_log row BEFORE returning
  await db.insert(auditLog).values({
    provider: opts.provider,
    model: opts.model,
    feature: opts.feature,
    agencyId: opts.agencyId,
    tokensIn: response.usage.inputTokens,
    tokensOut: response.usage.outputTokens,
    costUsd: cost,
    inputHash: inputHashValue,
    cached: false,
  });

  // Check if we crossed an increment threshold
  const newTotalSpent = totalSpent + cost;
  const previousThreshold = await getLastNotifiedThreshold();
  const currentThreshold = Math.floor(newTotalSpent / increment) * increment;

  if (currentThreshold > previousThreshold && currentThreshold > 0) {
    const topFeatureStr = Object.entries(byFeature)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([f, c]) => `${f}: $${c.toFixed(2)}`)
      .join(', ');

    logger.warn(
      `LLM spend reached $${currentThreshold} of $${cap} cap ` +
        `(${((newTotalSpent / cap) * 100).toFixed(0)}% used). ` +
        `Top features: ${topFeatureStr}`,
    );
    await setLastNotifiedThreshold(currentThreshold);
  }

  return response;
}
