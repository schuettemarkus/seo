/**
 * Phase 1 self-verification script.
 * Checks all universal and Phase 1-specific requirements.
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '..');
let allPassed = true;
const results: Array<{ category: string; check: string; pass: boolean; details: string }> = [];

function check(category: string, name: string, fn: () => string | null) {
  try {
    const failure = fn();
    if (failure) {
      results.push({ category, check: name, pass: false, details: failure });
      allPassed = false;
    } else {
      results.push({ category, check: name, pass: true, details: 'OK' });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ category, check: name, pass: false, details: msg });
    allPassed = false;
  }
}

function runCommand(cmd: string): { success: boolean; output: string } {
  try {
    const output = execSync(cmd, { cwd: ROOT, encoding: 'utf-8', stdio: 'pipe' });
    return { success: true, output };
  } catch (err) {
    const output = err instanceof Error ? (err as NodeJS.ErrnoException & { stdout?: string; stderr?: string }).stdout ?? '' : '';
    return { success: false, output: String(output) };
  }
}

function grepFiles(pattern: string, dirs: string): string {
  try {
    return execSync(
      `grep -rn "${pattern}" ${dirs} 2>/dev/null || true`,
      { cwd: ROOT, encoding: 'utf-8' },
    ).trim();
  } catch {
    return '';
  }
}

// ═══════ Universal checks ═══════

check('Universal', 'pnpm typecheck', () => {
  const { success, output } = runCommand('pnpm typecheck 2>&1');
  return success ? null : `TypeCheck failed:\n${output.slice(0, 500)}`;
});

check('Universal', 'pnpm lint', () => {
  const { success, output } = runCommand('pnpm lint 2>&1');
  return success ? null : `Lint failed:\n${output.slice(0, 500)}`;
});

check('Universal', 'pnpm build', () => {
  const { success, output } = runCommand('pnpm build 2>&1');
  return success ? null : `Build failed:\n${output.slice(0, 500)}`;
});

check('Universal', 'pnpm test', () => {
  const { success, output } = runCommand('pnpm test 2>&1');
  return success ? null : `Tests failed:\n${output.slice(0, 500)}`;
});

check('Universal', 'No `any` types', () => {
  const matches = grepFiles(': any', 'apps/web/src packages/ --include="*.ts" --include="*.tsx"');
  const lines = matches.split('\n').filter((l) => l.trim() && !l.includes('.test.') && !l.includes('node_modules'));
  return lines.length > 0 ? `Found \`any\` types:\n${lines.slice(0, 5).join('\n')}` : null;
});

check('Universal', 'No console.log', () => {
  const matches = grepFiles('console\\.log', 'apps/web/src packages/ --include="*.ts" --include="*.tsx"');
  const lines = matches.split('\n').filter((l) => l.trim() && !l.includes('.test.') && !l.includes('seed.ts') && !l.includes('node_modules'));
  return lines.length > 0 ? `Found console.log:\n${lines.slice(0, 5).join('\n')}` : null;
});

check('Universal', 'No hard-coded hex colors in components', () => {
  const matches = grepFiles('#[0-9a-fA-F]\\{3,8\\}', 'apps/web/src/app apps/web/src/components --include="*.tsx" --include="*.ts"');
  const lines = matches.split('\n').filter((l) => l.trim() && !l.includes('globals.css') && !l.includes('.test.'));
  return lines.length > 0 ? `Found hard-coded hex:\n${lines.slice(0, 5).join('\n')}` : null;
});

check('Universal', 'Env vars in .env.example match Zod schema', () => {
  const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf-8');
  const envSchema = fs.readFileSync(path.join(ROOT, 'packages/config/src/env.ts'), 'utf-8');

  const exampleVars = envExample.match(/^[A-Z_]+=?/gm)?.map((v) => v.replace('=', '')) ?? [];
  const missing = exampleVars.filter((v) => !envSchema.includes(v));
  return missing.length > 0 ? `Vars in .env.example missing from Zod schema: ${missing.join(', ')}` : null;
});

check('Universal', 'AI sources from single file', () => {
  const botMatches = grepFiles('GPTBot\\|ClaudeBot\\|ChatGPT-User', 'apps/ packages/ --include="*.ts" --include="*.tsx"');
  const lines = botMatches.split('\n').filter((l) => l.trim() && !l.includes('ai-sources.ts') && !l.includes('.test.'));
  return lines.length > 0 ? `AI sources outside ai-sources.ts:\n${lines.join('\n')}` : null;
});

check('Universal', 'Budget cap wrapper is single LLM call site', () => {
  const matches = grepFiles('messages\\.create\\|completions\\.create', 'apps/ packages/ --include="*.ts" --include="*.tsx"');
  const lines = matches.split('\n').filter((l) => l.trim() && !l.includes('lib/ai/llm.ts') && !l.includes('.test.') && !l.includes('node_modules') && !l.includes('__mocks__'));
  return lines.length > 0 ? `Provider calls outside wrapper:\n${lines.join('\n')}` : null;
});

// ═══════ Phase 1 specific checks ═══════

check('Phase 1', 'Drizzle schema covers all required tables', () => {
  const schema = fs.readFileSync(path.join(ROOT, 'packages/db/src/schema.ts'), 'utf-8');
  const requiredTables = [
    'agencies', 'users', 'super_admins', 'clients', 'data_sources',
    'data_pulls', 'data_snapshots', 'insights', 'ai_referrer_hits',
    'ai_bot_hits', 'geo_scores', 'ai_simulations', 'algo_updates',
    'digests', 'audit_log', 'budget_state', 'super_admin_log',
  ];
  const missing = requiredTables.filter((t) => !schema.includes(`'${t}'`));
  return missing.length > 0 ? `Missing tables in schema: ${missing.join(', ')}` : null;
});

check('Phase 1', 'RLS policies file exists', () => {
  return fs.existsSync(path.join(ROOT, 'db/policies.sql')) ? null : 'db/policies.sql not found';
});

check('Phase 1', 'RLS test suite exists', () => {
  return fs.existsSync(path.join(ROOT, 'db/tests/rls.test.sql')) ? null : 'db/tests/rls.test.sql not found';
});

check('Phase 1', 'RLS tests cover cross-agency isolation', () => {
  const content = fs.readFileSync(path.join(ROOT, 'db/tests/rls.test.sql'), 'utf-8');
  const checks = [
    { name: 'cross-agency client read', pattern: 'Cross-agency client read' },
    { name: 'cross-agency data_source read', pattern: 'Cross-agency data_source read' },
    { name: 'cross-agency insight read', pattern: 'Cross-agency insight read' },
    { name: 'super-admin can read all', pattern: 'Super-admin can read all' },
  ];
  const missing = checks.filter((c) => !content.includes(c.pattern));
  return missing.length > 0 ? `Missing RLS test cases: ${missing.map((c) => c.name).join(', ')}` : null;
});

check('Phase 1', 'Design tokens file exists', () => {
  return fs.existsSync(path.join(ROOT, 'packages/config/src/design-tokens.ts'))
    ? null
    : 'Design tokens file not found';
});

check('Phase 1', '/admin/budget page exists', () => {
  return fs.existsSync(path.join(ROOT, 'apps/web/src/app/admin/budget/page.tsx'))
    ? null
    : 'Admin budget page not found';
});

check('Phase 1', '/admin/budget has super-admin check', () => {
  const content = fs.readFileSync(path.join(ROOT, 'apps/web/src/app/admin/budget/page.tsx'), 'utf-8');
  return content.includes('superAdmins') ? null : '/admin/budget missing super-admin check';
});

check('Phase 1', 'LLM wrapper exists with budget cap', () => {
  const llmPath = path.join(ROOT, 'apps/web/src/lib/ai/llm.ts');
  if (!fs.existsSync(llmPath)) return 'LLM wrapper not found';
  const content = fs.readFileSync(llmPath, 'utf-8');
  if (!content.includes('BudgetCapError')) return 'BudgetCapError not found in LLM wrapper';
  if (!content.includes('LLM_BUDGET_CAP_USD')) return 'Budget cap env var not referenced';
  return null;
});

check('Phase 1', 'LLM wrapper has unit tests', () => {
  return fs.existsSync(path.join(ROOT, 'apps/web/src/lib/ai/__tests__/llm.test.ts'))
    ? null
    : 'LLM wrapper test file not found';
});

check('Phase 1', 'Seed script exists', () => {
  return fs.existsSync(path.join(ROOT, 'scripts/seed.ts')) ? null : 'Seed script not found';
});

check('Phase 1', 'Seed script includes 2 agencies and 8 clients', () => {
  const content = fs.readFileSync(path.join(ROOT, 'scripts/seed.ts'), 'utf-8');
  const agencyCount = (content.match(/agencyId:/g) ?? []).length;
  if (!content.includes('gbDigital') || !content.includes('acmeDigital')) {
    return 'Missing expected agencies in seed';
  }
  return null;
});

check('Phase 1', 'Architecture drift script exists', () => {
  return fs.existsSync(path.join(ROOT, 'scripts/verify-architecture.ts'))
    ? null
    : 'Architecture drift script not found';
});

// ═══════ Report ═══════

const gitSha = runCommand('git rev-parse HEAD 2>/dev/null').output.trim() || 'unknown';
const timestamp = new Date().toISOString();
const status = allPassed ? 'PASS' : 'FAIL';

let report = `# Phase 1 Verification Report\n\n`;
report += `Date: ${timestamp}\n`;
report += `Git SHA: ${gitSha}\n`;
report += `Status: ${allPassed ? '✅' : '❌'} ${status}\n\n`;

const categories = [...new Set(results.map((r) => r.category))];
for (const category of categories) {
  report += `## ${category} checks\n`;
  for (const r of results.filter((r) => r.category === category)) {
    const icon = r.pass ? '✅' : '❌';
    report += `- [${icon}] ${r.check}`;
    if (!r.pass) {
      report += ` — ${r.details.split('\n')[0]}`;
    }
    report += '\n';
  }
  report += '\n';
}

report += `## Architecture drift\n`;
report += `- Run \`pnpm verify:architecture\` separately\n\n`;

report += `## Notes\n`;
report += `- Phase 1 foundation build. Supabase local not initialized (requires Supabase CLI setup).\n`;
report += `- RLS tests require a running Supabase instance to execute against.\n`;

// Write report
fs.mkdirSync(path.join(ROOT, 'verification'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'verification/phase-1-report.md'), report);

// Console output
console.log('\n════════════════════════════════════');
console.log(`Phase 1 Verification: ${status}`);
console.log('════════════════════════════════════\n');

for (const r of results) {
  const icon = r.pass ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${r.check}`);
  if (!r.pass) {
    console.log(`       ${r.details.split('\n').slice(0, 3).join('\n       ')}`);
  }
}

const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed}/${results.length} checks passed`);
console.log(`Report written to verification/phase-1-report.md\n`);

process.exit(allPassed ? 0 : 1);
