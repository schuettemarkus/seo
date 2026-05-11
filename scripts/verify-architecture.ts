/**
 * Architecture drift detection script.
 * Runs at every phase gate to ensure structural constraints are maintained.
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const ROOT = path.resolve(__dirname, '..');
let exitCode = 0;
const results: Array<{ check: string; pass: boolean; details: string }> = [];

function check(name: string, fn: () => string | null) {
  try {
    const failure = fn();
    if (failure) {
      results.push({ check: name, pass: false, details: failure });
      exitCode = 1;
    } else {
      results.push({ check: name, pass: true, details: 'OK' });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ check: name, pass: false, details: msg });
    exitCode = 1;
  }
}

function grepFiles(pattern: string, globs: string): string {
  try {
    return execSync(
      `grep -rn "${pattern}" ${globs} 2>/dev/null || true`,
      { cwd: ROOT, encoding: 'utf-8' },
    ).trim();
  } catch {
    return '';
  }
}

// ─── Design tokens: single color source ───
check('Design tokens is single color source', () => {
  const hexMatches = grepFiles(
    '#[0-9a-fA-F]\\{3,8\\}',
    'apps/web/src/app apps/web/src/components --include="*.tsx" --include="*.ts"',
  );
  // Filter out legitimate uses (comments, imports, etc.)
  const lines = hexMatches
    .split('\n')
    .filter((l) => l.trim() !== '')
    .filter((l) => !l.includes('// '))
    .filter((l) => !l.includes('globals.css'))
    .filter((l) => !l.includes('.test.'));

  if (lines.length > 0) {
    return `Hard-coded hex colors found outside design tokens:\n${lines.join('\n')}`;
  }
  return null;
});

// ─── AI sources allowlist: single source ───
check('AI sources allowlist is single source', () => {
  // Check for duplicated bot/referrer strings outside ai-sources.ts
  const botMatches = grepFiles(
    'GPTBot\\|ClaudeBot\\|ChatGPT-User\\|PerplexityBot',
    'apps/ packages/ --include="*.ts" --include="*.tsx"',
  );
  const lines = botMatches
    .split('\n')
    .filter((l) => l.trim() !== '')
    .filter((l) => !l.includes('ai-sources.ts'))
    .filter((l) => !l.includes('.test.'));

  if (lines.length > 0) {
    return `AI source strings found outside ai-sources.ts:\n${lines.join('\n')}`;
  }
  return null;
});

// ─── LLM wrapper: single call site ───
check('LLM wrapper is single LLM call site', () => {
  const anthropicMatches = grepFiles(
    'messages\\.create\\|completions\\.create',
    'apps/ packages/ --include="*.ts" --include="*.tsx"',
  );
  const lines = anthropicMatches
    .split('\n')
    .filter((l) => l.trim() !== '')
    .filter((l) => !l.includes('lib/ai/llm.ts'))
    .filter((l) => !l.includes('.test.'))
    .filter((l) => !l.includes('node_modules'))
    .filter((l) => !l.includes('__mocks__'));

  if (lines.length > 0) {
    return `Provider SDK calls found outside LLM wrapper:\n${lines.join('\n')}`;
  }
  return null;
});

// ─── Admin routes have super-admin check ───
check('All /admin/* routes have super-admin protection', () => {
  const adminDir = path.join(ROOT, 'apps/web/src/app/admin');
  if (!fs.existsSync(adminDir)) {
    return 'No admin directory found';
  }

  const adminPages = execSync(
    `find ${adminDir} -name "page.tsx" -o -name "route.ts" 2>/dev/null || true`,
    { encoding: 'utf-8' },
  )
    .trim()
    .split('\n')
    .filter(Boolean);

  for (const pagePath of adminPages) {
    const content = fs.readFileSync(pagePath, 'utf-8');
    if (
      !content.includes('superAdmins') &&
      !content.includes('super_admin') &&
      !content.includes('is_super_admin') &&
      !content.includes('isSuperAdmin')
    ) {
      return `Admin page missing super-admin check: ${pagePath}`;
    }
  }
  return null;
});

// ─── No Phase 2+ features in Phase 1 ───
check('No premature Phase 2+ features', () => {
  // Check for Stripe code (Phase 4)
  const stripeMatches = grepFiles(
    "from 'stripe'\\|require('stripe')",
    'apps/ packages/ --include="*.ts" --include="*.tsx"',
  );
  const stripeLines = stripeMatches
    .split('\n')
    .filter((l) => l.trim() !== '')
    .filter((l) => !l.includes('node_modules'));

  if (stripeLines.length > 0) {
    return `Stripe code found (Phase 4 feature):\n${stripeLines.join('\n')}`;
  }
  return null;
});

// ─── No console.log ───
check('No console.log in app code', () => {
  const matches = grepFiles(
    'console\\.log',
    'apps/web/src packages/ --include="*.ts" --include="*.tsx"',
  );
  const lines = matches
    .split('\n')
    .filter((l) => l.trim() !== '')
    .filter((l) => !l.includes('.test.'))
    .filter((l) => !l.includes('seed.ts'))
    .filter((l) => !l.includes('node_modules'));

  if (lines.length > 0) {
    return `console.log found in app code:\n${lines.join('\n')}`;
  }
  return null;
});

// ─── No `any` types ───
check('No `any` types in app code', () => {
  const matches = grepFiles(
    ': any',
    'apps/web/src packages/ --include="*.ts" --include="*.tsx"',
  );
  const lines = matches
    .split('\n')
    .filter((l) => l.trim() !== '')
    .filter((l) => !l.includes('.test.'))
    .filter((l) => !l.includes('node_modules'));

  if (lines.length > 0) {
    return `\`any\` types found:\n${lines.join('\n')}`;
  }
  return null;
});

// ─── Output ───
console.log('\n════════════════════════════════════');
console.log('Architecture Drift Check');
console.log('════════════════════════════════════\n');

for (const r of results) {
  const icon = r.pass ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${r.check}`);
  if (!r.pass) {
    console.log(`       ${r.details.split('\n').join('\n       ')}`);
  }
}

console.log(`\n${results.filter((r) => r.pass).length}/${results.length} checks passed\n`);

process.exit(exitCode);
