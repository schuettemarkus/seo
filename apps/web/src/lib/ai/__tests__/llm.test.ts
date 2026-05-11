import { describe, it, expect, vi, beforeEach } from 'vitest';

// Build a chainable mock that returns itself for any method call,
// except terminal methods which resolve to the provided value
function createChainMock(resolveValue: unknown = []) {
  const handler: ProxyHandler<Record<string, unknown>> = {
    get(_target, prop) {
      if (prop === 'then') {
        // Make it thenable — resolves to the value
        return (resolve: (v: unknown) => void) => resolve(resolveValue);
      }
      // Return a function that returns the proxy (chainable)
      return (..._args: unknown[]) => new Proxy({}, handler);
    },
  };
  return new Proxy({}, handler);
}

const mockInsertValues: unknown[][] = [];
const mockDbInsert = vi.fn().mockImplementation(() => ({
  values: vi.fn().mockImplementation((...args: unknown[]) => {
    mockInsertValues.push(args);
    return Promise.resolve([]);
  }),
}));

let selectCallCount = 0;
let selectResponses: unknown[][] = [];

const mockDbSelect = vi.fn().mockImplementation(() => {
  const idx = selectCallCount++;
  const resolveValue = selectResponses[idx] ?? [];
  return createChainMock(resolveValue);
});

const mockDbUpdate = vi.fn().mockImplementation(() => createChainMock([]));

vi.mock('@/lib/db', () => ({
  db: {
    insert: (...args: unknown[]) => mockDbInsert(...args),
    select: (...args: unknown[]) => mockDbSelect(...args),
    update: (...args: unknown[]) => mockDbUpdate(...args),
  },
}));

vi.mock('@/lib/logger', () => ({
  logger: {
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('@seo-platform/db', () => ({
  auditLog: {
    costUsd: 'cost_usd',
    feature: 'feature',
    inputHash: 'input_hash',
    cached: 'cached',
    createdAt: 'created_at',
  },
  budgetState: {
    id: 'id',
    lastNotifiedThreshold: 'last_notified_threshold',
  },
}));

vi.mock('@anthropic-ai/sdk', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      messages: {
        create: vi.fn().mockResolvedValue({
          content: [{ type: 'text', text: 'Test response' }],
          usage: { input_tokens: 100, output_tokens: 50 },
        }),
      },
    })),
  };
});

// drizzle-orm helpers used in llm.ts
vi.mock('drizzle-orm', () => ({
  sql: (...args: unknown[]) => args,
  sum: (col: unknown) => col,
  eq: (...args: unknown[]) => args,
  gte: (...args: unknown[]) => args,
}));

describe('LLM Budget Cap', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    selectCallCount = 0;
    selectResponses = [];
    mockInsertValues.length = 0;
    process.env.LLM_BUDGET_CAP_USD = '10';
    process.env.LLM_BUDGET_INCREMENT_USD = '2';
    process.env.LLM_BUDGET_RESET_ON = 'never';
    process.env.ANTHROPIC_API_KEY = 'test-key';
  });

  it('should export BudgetCapError', async () => {
    const { BudgetCapError } = await import('../llm');
    const err = new BudgetCapError(10, 10, ['test ($5.00)']);
    expect(err.name).toBe('BudgetCapError');
    expect(err.message).toContain('LLM budget cap reached');
    expect(err.message).toContain('$10.00 of $10 cap');
  });

  it('BudgetCapError includes top spending features', async () => {
    const { BudgetCapError } = await import('../llm');
    const err = new BudgetCapError(10, 10, [
      'anomaly_explainer ($4.00)',
      'meta_rewriter ($3.50)',
      'digest ($2.50)',
    ]);
    expect(err.message).toContain('anomaly_explainer');
    expect(err.message).toContain('meta_rewriter');
    expect(err.message).toContain('digest');
  });

  it('BudgetCapError message includes actionable guidance', async () => {
    const { BudgetCapError } = await import('../llm');
    const err = new BudgetCapError(10, 10, ['test ($10.00)']);
    expect(err.message).toContain('LLM_BUDGET_CAP_USD');
    expect(err.message).toContain('/admin/budget');
    expect(err.message).toContain('LLM_BUDGET_RESET_ON=monthly');
  });

  it('should throw BudgetCapError when cap is reached', async () => {
    // Select calls in callLLM:
    // 1. Cache check (db.select().from(auditLog).where(...).limit(1)) → no cache
    // 2. getCumulativeSpend (db.select({}).from(auditLog).where(...).groupBy(...)) → over cap
    selectResponses = [
      [], // cache check: no cached rows
      [{ feature: 'test_feature', total: '11.00' }], // cumulative spend: over cap
    ];

    const { callLLM, BudgetCapError } = await import('../llm');

    await expect(
      callLLM({
        provider: 'anthropic',
        model: 'claude-sonnet-4-20250514',
        feature: 'test',
        agencyId: null,
        messages: [{ role: 'user', content: 'test' }],
      }),
    ).rejects.toThrow(BudgetCapError);
  });

  it('should succeed when under budget cap', async () => {
    // Select calls in callLLM:
    // 1. Cache check → no cached rows
    // 2. getCumulativeSpend → under cap ($1)
    // 3. getLastNotifiedThreshold → threshold 0
    // 4. getLastNotifiedThreshold again (after successful call) → threshold 0
    selectResponses = [
      [], // cache check
      [{ feature: 'test', total: '1.00' }], // cumulative spend
      [{ lastNotifiedThreshold: 0, id: 'test-id' }], // last threshold (after call)
    ];

    const { callLLM } = await import('../llm');

    const result = await callLLM({
      provider: 'anthropic',
      model: 'claude-sonnet-4-20250514',
      feature: 'test',
      agencyId: null,
      messages: [{ role: 'user', content: 'test' }],
    });

    expect(result.content).toBe('Test response');
    expect(result.usage.inputTokens).toBe(100);
    expect(result.usage.outputTokens).toBe(50);
  });

  it('should write audit_log entry after successful call', async () => {
    selectResponses = [
      [], // cache check
      [{ feature: 'test', total: '0.00' }], // cumulative spend
      [{ lastNotifiedThreshold: 0, id: 'test-id' }], // last threshold
    ];

    const { callLLM } = await import('../llm');

    await callLLM({
      provider: 'anthropic',
      model: 'claude-sonnet-4-20250514',
      feature: 'audit_test',
      agencyId: 'agency-123',
      messages: [{ role: 'user', content: 'hello' }],
    });

    // db.insert should have been called (at minimum for the audit log entry)
    expect(mockDbInsert).toHaveBeenCalled();
  });
});
