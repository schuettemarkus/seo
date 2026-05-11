import { redirect } from 'next/navigation';
import { createSupabaseServer } from '@/lib/supabase/server';
import { db } from '@/lib/db';
import { superAdmins, auditLog, budgetState } from '@seo-platform/db';
import { eq, sql, sum, desc } from 'drizzle-orm';
import { Card, CardHeader, CardTitle, CardContent, Badge } from '@seo-platform/ui';

export default async function AdminBudgetPage() {
  const supabase = await createSupabaseServer();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) redirect('/auth/login');

  // Super-admin check
  const saRows = await db
    .select()
    .from(superAdmins)
    .where(eq(superAdmins.authId, authUser.id))
    .limit(1);

  if (saRows.length === 0) redirect('/');

  // Aggregate spend data
  const totalSpendRows = await db
    .select({ total: sum(auditLog.costUsd) })
    .from(auditLog);
  const totalSpent = Number(totalSpendRows[0]?.total) || 0;

  // Spend by provider
  const spendByProvider = await db
    .select({
      provider: auditLog.provider,
      total: sum(auditLog.costUsd),
    })
    .from(auditLog)
    .groupBy(auditLog.provider)
    .orderBy(desc(sum(auditLog.costUsd)));

  // Spend by feature
  const spendByFeature = await db
    .select({
      feature: auditLog.feature,
      total: sum(auditLog.costUsd),
    })
    .from(auditLog)
    .groupBy(auditLog.feature)
    .orderBy(desc(sum(auditLog.costUsd)));

  // Recent calls
  const recentCalls = await db
    .select()
    .from(auditLog)
    .orderBy(desc(auditLog.createdAt))
    .limit(20);

  // Budget state
  const budgetRows = await db.select().from(budgetState).limit(1);
  const lastThreshold = budgetRows[0]?.lastNotifiedThreshold ?? 0;

  const cap = Number(process.env.LLM_BUDGET_CAP_USD) || 10;
  const usedPercent = cap > 0 ? (totalSpent / cap) * 100 : 0;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-h1">LLM Budget Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Platform-wide LLM spend tracking and budget enforcement
          </p>
        </div>

        {/* Hero metrics */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Spent
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold font-mono-data">
                ${totalSpent.toFixed(2)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Budget Cap
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold font-mono-data">
                ${cap.toFixed(2)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Usage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold font-mono-data">
                {usedPercent.toFixed(1)}%
              </p>
              <div className="mt-2 h-2 w-full rounded-full bg-muted">
                <div
                  className="h-2 rounded-full bg-accent transition-all"
                  style={{ width: `${Math.min(usedPercent, 100)}%` }}
                />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Last Threshold
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold font-mono-data">
                ${lastThreshold.toFixed(2)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Spend by provider */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Spend by Provider</CardTitle>
            </CardHeader>
            <CardContent>
              {spendByProvider.length === 0 ? (
                <p className="text-sm text-muted-foreground">No API calls yet</p>
              ) : (
                <div className="space-y-3">
                  {spendByProvider.map((row) => (
                    <div
                      key={row.provider}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm font-medium">{row.provider}</span>
                      <span className="font-mono-data">
                        ${(Number(row.total) || 0).toFixed(4)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Spend by Feature</CardTitle>
            </CardHeader>
            <CardContent>
              {spendByFeature.length === 0 ? (
                <p className="text-sm text-muted-foreground">No API calls yet</p>
              ) : (
                <div className="space-y-3">
                  {spendByFeature.map((row) => (
                    <div
                      key={row.feature}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm font-medium">{row.feature}</span>
                      <span className="font-mono-data">
                        ${(Number(row.total) || 0).toFixed(4)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent calls */}
        <Card>
          <CardHeader>
            <CardTitle>Recent LLM Calls</CardTitle>
          </CardHeader>
          <CardContent>
            {recentCalls.length === 0 ? (
              <p className="text-sm text-muted-foreground">No API calls yet</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="pb-2 text-left font-medium text-muted-foreground">
                        Time
                      </th>
                      <th className="pb-2 text-left font-medium text-muted-foreground">
                        Provider
                      </th>
                      <th className="pb-2 text-left font-medium text-muted-foreground">
                        Model
                      </th>
                      <th className="pb-2 text-left font-medium text-muted-foreground">
                        Feature
                      </th>
                      <th className="pb-2 text-right font-medium text-muted-foreground">
                        Tokens
                      </th>
                      <th className="pb-2 text-right font-medium text-muted-foreground">
                        Cost
                      </th>
                      <th className="pb-2 text-left font-medium text-muted-foreground">
                        Cached
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentCalls.map((call) => (
                      <tr key={call.id} className="border-b border-border/50">
                        <td className="py-2 font-mono-data">
                          {new Date(call.createdAt).toLocaleString()}
                        </td>
                        <td className="py-2">{call.provider}</td>
                        <td className="py-2 font-mono-data">{call.model}</td>
                        <td className="py-2">{call.feature}</td>
                        <td className="py-2 text-right font-mono-data">
                          {call.tokensIn + call.tokensOut}
                        </td>
                        <td className="py-2 text-right font-mono-data">
                          ${call.costUsd.toFixed(4)}
                        </td>
                        <td className="py-2">
                          {call.cached ? (
                            <Badge variant="secondary">cached</Badge>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
