// Quick checks that run in CI (npm run check):
//  1. every saved guide in public/guides is valid and points to real issues
//  2. every Groq prompt part stays under the free plan's 8,000 tokens-per-minute limit
//     when the repo data is as large as api/repo.js allows
import { savedGuides } from './library.mjs';
import { buildMessages, PART_NAMES } from '../lib/prompts.js';

let bad = 0;
const fail = (m) => { bad++; console.error('✗ ' + m); };

const guides = savedGuides();
for (const { slug, g } of guides) {
  if (!g.ctx?.owner || !g.ctx?.repo || !g.ctx?.totals) fail(`${slug}: ctx is missing owner, repo or totals`);
  if (`${g.ctx.owner}/${g.ctx.repo}`.toLowerCase() !== slug) fail(`${slug}: file name does not match ${g.ctx.owner}/${g.ctx.repo} (use lowercase)`);
  if (!g.ai?.levels?.length) fail(`${slug}: no levels`);
  const ns = new Set((g.ctx.issues || []).map((i) => i.n));
  for (const p of g.ai?.issues || []) if (!ns.has(p.n)) fail(`${slug}: issue #${p.n} is not in ctx.issues`);
}
console.log(`Checked ${guides.length} saved guide(s)`);

// Worst-case input sizes from api/repo.js
const long = (n) => 'x'.repeat(n);
const ctx = {
  owner: 'owner-name', repo: 'repository-name', url: 'https://github.com/owner-name/repository-name', desc: long(350),
  stars: 100000, forks: 20000, lang: 'TypeScript', license: 'Apache-2.0', created: 2008, branch: 'main', topics: Array(8).fill('topic-name'),
  languages: Array(6).fill({ name: 'TypeScript', pct: 16 }),
  totals: { commits: 99999, contributors: 9999, merged: 99999, closedUnmerged: 9999, openPRs: 999, openIssues: 9999, closedIssues: 99999, gfi: 99, help: 99 },
  years: Array.from({ length: 19 }, (_, i) => ({ y: 2008 + i, c: 9999, a: 999, n: 99, r: 99 })),
  team: { busAll: 3, busRecent: 5, recentFrom: 2025, top: Array(10).fill({ name: 'contributor-name', c: 9999, from: 2010, to: 2026 }) },
  files: { found: Array(18).fill('Issue / PR templates') },
};
const extra = {
  readme: long(3000), contributing: long(2500), manifestPath: 'package.json', manifest: long(900),
  tree: Array(130).fill('packages/some-package-name'), threadPaths: Array(15).fill('src/runtime/thread_pool.c'),
  releases: Array(40).fill({ n: 'v12.34.56-rc.1', d: '2026-12-12' }), fileCount: 99999, truncated: true,
  issues: Array(30).fill({ n: 123456, t: long(140), labels: ['good first issue', 'help wanted', 'area: core'], c: 12, u: '2026-12-12', b: long(200) }),
};
// Rough estimate: ~3.6 characters per token for this mix of English, JSON and paths.
for (const part of PART_NAMES) {
  const { messages, max } = buildMessages(part, ctx, extra);
  const input = Math.ceil(messages.reduce((t, m) => t + m.content.length, 0) / 3.6);
  const total = input + max + 500;
  const ok = total <= 8000;
  console.log(`${ok ? '✓' : '✗'} ${part.padEnd(7)} ~${input} in + ${max + 500} out = ~${total} tokens`);
  if (!ok) fail(`${part} may exceed Groq's 8K tokens per minute`);
}
process.exit(bad ? 1 : 0);
