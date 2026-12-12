// Generates guides and saves them as JSON in public/guides/<owner>/<repo>.json.
// Each saved guide gets its own page at /r/<owner>/<repo> on the next build.
//
//   npm run save -- redis/redis facebook/react      save these repos
//   npm run save -- --list guides.txt              one owner/repo per line (# for comments)
//   npm run save -- --refresh                      regenerate every saved guide
//   npm run save -- --issues                       only re-sort open issues in every saved guide (1 Groq call each)
//
// Needs GROQ_API_KEY and GITHUB_TOKEN, in your shell or in a .env file in the project folder.
// Uses the same code as the website (api/repo.js, api/guide.js), so guides look exactly the same.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
try { process.loadEnvFile?.(path.join(root, '.env')); } catch { /* no .env file */ }
for (const k of ['GROQ_API_KEY', 'GITHUB_TOKEN']) {
  if (!process.env[k]) { console.error(`Missing ${k}. Put it in .env or export it in your shell.`); process.exit(1); }
}

const { default: repoHandler } = await import('../api/repo.js');
const { default: guideHandler } = await import('../api/guide.js');
const { savedGuides } = await import('./library.mjs');

const PARTS = ['core', 'arch', 'topics', 'issues', 'years'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fileFor = (name) => path.join(root, 'public', 'guides', name.toLowerCase() + '.json');

// Call a Vercel-style handler without a server.
function call(handler, { query = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    let status = 200;
    const res = {
      setHeader() {},
      status(s) { status = s; return res; },
      json(j) { resolve({ status, j }); return res; },
    };
    Promise.resolve(handler({ method: body ? 'POST' : 'GET', query, body }, res)).catch(reject);
  });
}

async function collect(name) {
  const r = await call(repoHandler, { query: { repo: name } });
  if (r.status !== 200) throw new Error(r.j.error || 'GitHub error ' + r.status);
  const { ctx, extra } = r.j;
  for (let i = 0; ctx.statsPending && i < 6; i++) {
    process.stdout.write('  GitHub is preparing the history, waiting…\n');
    await sleep(5000);
    const s = await call(repoHandler, { query: { repo: name, stats: '1' } });
    if (s.j.years) { ctx.years = s.j.years; ctx.team = s.j.team || ctx.team; ctx.statsPending = false; }
  }
  if (ctx.statsPending) console.warn('  History numbers were not ready. The guide will show no yearly chart; rerun later with --refresh.');
  return { ctx, extra };
}

async function part(p, ctx, extra) {
  for (let attempt = 1; attempt <= 10; attempt++) {
    const r = await call(guideHandler, { body: { part: p, ctx, extra } });
    if (r.status === 200) return r.j;
    if (r.status === 429) {
      const wait = (r.j.retryAfter || 20) + 1;
      process.stdout.write(`  Groq rate limit, waiting ${wait}s…\n`);
      await sleep(wait * 1000);
      continue;
    }
    if (r.j.retryable && attempt < 4) { await sleep(2000); continue; }
    throw new Error(r.j.error || 'Groq error ' + r.status);
  }
  throw new Error('Groq stayed busy');
}

function save(g) {
  const name = `${g.ctx.owner}/${g.ctx.repo}`;
  const f = fileFor(name);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(g));
  console.log(`  Saved ${path.relative(root, f)} (${Math.round(fs.statSync(f).size / 1024)} KB)`);
}

async function full(name) {
  console.log(`\n${name}`);
  const { ctx, extra } = await collect(name);
  console.log(`  ${extra.fileCount} files, ${ctx.years.length} years, ${(extra.issues || []).length} open issues`);
  const ai = {};
  let model = '';
  for (const p of PARTS) {
    process.stdout.write(`  Writing ${p}…\n`);
    const j = await part(p, ctx, extra);
    Object.assign(ai, j.data || {});
    model = j.model || model;
  }
  save({ ctx, ai, meta: { at: Date.now(), model, saved: true } });
}

async function issuesOnly(file, g) {
  const name = `${g.ctx.owner}/${g.ctx.repo}`;
  console.log(`\n${name} (issues only)`);
  const r = await call(repoHandler, { query: { repo: name, issues: '1' } });
  if (r.status !== 200) throw new Error(r.j.error || 'GitHub error ' + r.status);
  const j = await part('issues', g.ctx, { tree: r.j.tree, issues: r.j.issues });
  g.ctx.issues = r.j.issues.map(({ b, ...x }) => x);
  g.ctx.issuesAt = r.j.issuesAt;
  g.ai.issues = j.data.issues || [];
  fs.writeFileSync(file, JSON.stringify(g));
  console.log(`  ${g.ai.issues.length} issues sorted`);
}

// ---- arguments ----
const args = process.argv.slice(2);
let names = [];
const failed = [];
if (args.includes('--issues')) {
  for (const { file, g } of savedGuides()) {
    try { await issuesOnly(file, g); } catch (e) { failed.push(`${g.ctx.owner}/${g.ctx.repo}: ${e.message}`); }
  }
} else {
  if (args.includes('--refresh')) names = savedGuides().filter(({ g }) => !g.meta?.demo).map(({ g }) => `${g.ctx.owner}/${g.ctx.repo}`);
  const li = args.indexOf('--list');
  if (li >= 0) {
    names.push(...fs.readFileSync(args[li + 1], 'utf8').split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean));
  }
  names.push(...args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--list'));
  names = [...new Set(names.map((n) => n.replace(/^https?:\/\/github\.com\//, '').replace(/\.git$|\/$/g, '')))];
  if (!names.length) { console.log('Usage: npm run save -- owner/repo [owner/repo …]   (see the top of scripts/save-guide.mjs)'); process.exit(0); }
  for (const n of names) {
    if (!/^[\w.-]+\/[\w.-]+$/.test(n)) { failed.push(`${n}: not owner/repo`); continue; }
    try { await full(n); } catch (e) { failed.push(`${n}: ${e.message}`); console.error('  Failed:', e.message); }
  }
}

await import('./library.mjs').then(() => import('node:child_process')).then(({ execFileSync }) =>
  execFileSync(process.execPath, [path.join(root, 'scripts', 'library.mjs')], { stdio: 'inherit' }));
if (failed.length) { console.log('\nFailed:\n  ' + failed.join('\n  ')); process.exitCode = 1; }
else console.log('\nDone. Commit public/guides and src/data/library.json, then push to deploy.');
