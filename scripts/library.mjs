// Builds src/data/library.json: a small index of the guides saved in public/guides/.
// The home page lists them, and scripts/prerender.mjs makes a page for each.
// Runs before every build; also run it after saving a guide while `npm run dev` is open.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'public', 'guides');

export function savedGuides() {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const owner of fs.readdirSync(dir)) {
    const od = path.join(dir, owner);
    if (!fs.statSync(od).isDirectory()) continue;
    for (const f of fs.readdirSync(od)) {
      if (!f.endsWith('.json')) continue;
      const file = path.join(od, f);
      try {
        const g = JSON.parse(fs.readFileSync(file, 'utf8'));
        if (!g?.ctx?.owner || !g?.ai) { console.warn('Skipping', file, '(not a Pudgit guide)'); continue; }
        out.push({ file, slug: `${owner}/${f.slice(0, -5)}`, g });
      } catch (e) { console.warn('Skipping', file, e.message); }
    }
  }
  return out.sort((a, b) => (b.g.ctx.stars || 0) - (a.g.ctx.stars || 0));
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const list = savedGuides().map(({ slug, g }) => ({
    slug,
    name: `${g.ctx.owner}/${g.ctx.repo}`,
    desc: (g.ai.summary || g.ctx.desc || '').split(/(?<=\.)\s/)[0].slice(0, 160),
    lang: g.ctx.lang || null,
    stars: g.ctx.stars || 0,
    d: typeof g.ai.difficulty === 'number' ? g.ai.difficulty : null,
    label: g.ai.difficultyLabel || null,
    issues: (g.ai.issues || []).length,
    at: g.meta?.at || null,
  }));
  fs.writeFileSync(path.join(root, 'src', 'data', 'library.json'), JSON.stringify(list, null, 1) + '\n');
  console.log(`Library: ${list.length} saved guide${list.length === 1 ? '' : 's'}`);
}
