import type { Ctx, GuideData, Tool, ToolKind, Topic } from '../types';

export const LVL = ['', 'Beginner', 'Intermediate', 'Advanced', 'Expert'];

export type CrewMember = { n: string; kind: 'pip' | 'mo' | 'forky' | 'sage'; bg: string; blurb: string; more: string };
export const CREW: CrewMember[] = [
  { n: 'Pip', kind: 'pip', bg: '#EEF3E5', blurb: 'Docs, tests, first fixes', more: 'New to open source, or to this language. You can fix docs, add tests and reproduce bugs.' },
  { n: 'Mo', kind: 'mo', bg: '#FBF2D3', blurb: 'Bug fixes inside one module', more: 'You read code comfortably and can debug. You can fix bugs and add small features in one area.' },
  { n: 'Forky', kind: 'forky', bg: '#FFF8F0', blurb: 'Persistence, performance, design', more: 'You are strong in the language and its systems. You can take on performance work and real features.' },
  { n: 'Sage', kind: 'sage', bg: '#ECE7E1', blurb: 'Core architecture, concurrency', more: 'You know the deep internals. You can work on architecture, concurrency and core changes.' },
];
/** crew member for a level 1–4 */
export const crew = (lvl: number) => CREW[Math.min(4, Math.max(1, lvl)) - 1];

export const fmt = (n: number | null | undefined) =>
  n == null || Number.isNaN(Number(n)) ? '—' : Number(n).toLocaleString('en-US');

export const safeUrl = (u?: string) => (/^https:\/\/[^\s"'<>]+$/.test(u || '') ? (u as string) : '');

export const guessDifficulty = (ctx: Ctx) =>
  ({ C: 3.2, 'C++': 3.4, Rust: 3.2, Go: 2.6, Java: 2.5, Scala: 3, Python: 2, TypeScript: 2, JavaScript: 1.8 } as Record<string, number>)[ctx.lang || ''] || 2.3;

export const difficultyOf = (g: GuideData) => {
  const d = Number(g.ai.difficulty) || guessDifficulty(g.ctx);
  return { d, lvl: Math.min(4, Math.max(1, Math.round(d))) };
};

export const mergeRate = (ctx: Ctx) => {
  const t = ctx.totals || ({} as Ctx['totals']);
  const closed = (t.merged || 0) + (t.closedUnmerged || 0);
  return closed ? Math.round(((t.merged || 0) / closed) * 100) : null;
};

export const ageOf = (ctx: Ctx) => new Date().getFullYear() - ctx.created;

export const shortText = (s?: string) => {
  const first = String(s || '').split(/[.;]/)[0];
  return first.length > 38 ? first.slice(0, 36) + '…' : first;
};

export const dateText = (at?: number) =>
  at ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

export function parseRepo(v: string): [string, string] | null {
  const m = String(v).trim().match(/^(?:https?:\/\/)?(?:www\.)?(?:github\.com[/:])?([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?(?:[#?].*|\/.*)?$/i);
  return m ? [m[1], m[2]] : null;
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Groq's issue picks joined with the real issue data. Drops picks for numbers GitHub didn't return. */
export function issuePicks(g: GuideData) {
  const byN = new Map((g.ctx.issues || []).map((i) => [i.n, i]));
  return (g.ai.issues || [])
    .map((p) => ({ ...p, lvl: Math.min(4, Math.max(1, Math.round(Number(p.lvl) || 1))), issue: byN.get(Number(p.n)) }))
    .filter((p): p is typeof p & { issue: NonNullable<typeof p.issue> } => !!p.issue);
}
export const issueUrl = (g: GuideData, n: number) => `https://github.com/${g.ctx.owner}/${g.ctx.repo}/issues/${n}`;

export const PHASES = [
  { n: 1, t: 'Foundations', d: 'Enough to read the code, run the tests and land a small fix.' },
  { n: 2, t: 'Core internals', d: 'The mechanisms most features and bug fixes touch.' },
  { n: 3, t: 'Advanced', d: 'What the hard bugs are about: concurrency, persistence, scale.' },
];

/** Topics grouped into the three study phases. Older guides have no phase or hours, so both are derived from the level. */
export function studyPlan(topics: Topic[]) {
  const items = topics.map((t, i) => {
    const level = Math.min(4, Math.max(1, Math.round(Number(t.level) || 1)));
    const phase = Math.min(3, Math.max(1, Math.round(Number(t.phase) || (level <= 1 ? 1 : level === 2 ? 2 : 3))));
    const hours = Number(t.hours) > 0 ? Math.round(Number(t.hours)) : [0, 2, 4, 6, 8][level];
    return { t, i, level, phase, hours };
  }).sort((a, b) => a.phase - b.phase || a.i - b.i);
  items.forEach((x, k) => Object.assign(x, { step: k + 1 }));
  const phases = PHASES.map((p) => {
    const list = items.filter((x) => x.phase === p.n) as (typeof items[number] & { step: number })[];
    return { ...p, list, hours: list.reduce((h, x) => h + x.hours, 0) };
  }).filter((p) => p.list.length);
  return { phases, hours: items.reduce((h, x) => h + x.hours, 0), count: items.length };
}

/* ---------- tools ---------- */

/** Simple Icons slug for a tool name (their rule: lowercase, + → plus, . → dot, drop the rest). */
const SLUG_FIX: Record<string, string> = {
  shell: 'gnubash', bash: 'gnubash', make: '', gnumake: '', java: 'openjdk', maven: 'apachemaven',
  githubactions: 'githubactions', nodejs: 'nodedotjs', node: 'nodedotjs', golang: 'go', vim: 'vim', gdb: '',
  postgres: 'postgresql', k8s: 'kubernetes', tailwind: 'tailwindcss', 'c++': 'cplusplus', cpp: 'cplusplus', csharp: 'csharp',
};
export function iconSlug(name: string) {
  const n = name.toLowerCase().trim();
  if (n in SLUG_FIX) return SLUG_FIX[n];
  const s = n.replace(/\+/g, 'plus').replace(/\./g, 'dot').replace(/#/g, 'sharp').replace(/[^a-z0-9]/g, '');
  return s in SLUG_FIX ? SLUG_FIX[s] : s;
}
/** Single-colour logo from Simple Icons (black on our cream tiles). */
export const iconUrl = (name: string) => { const s = iconSlug(name); return s ? `https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${s}.svg` : ''; };

const FOUND_TOOLS: Record<string, [string, ToolKind, string]> = {
  'GitHub Actions': ['GitHub Actions', 'CI', 'Runs the checks on every pull request'],
  Makefile: ['Make', 'Build', 'Builds the project'],
  CMake: ['CMake', 'Build', 'Configures the build'],
  npm: ['npm', 'Build', 'Installs packages and runs scripts'],
  Cargo: ['Cargo', 'Build', 'Builds and tests the crates'],
  'Go modules': ['Go', 'Build', 'Builds and tests the modules'],
  'Maven / Gradle': ['Gradle', 'Build', 'Builds and tests the project'],
  'Python packaging': ['pip', 'Build', 'Installs the package and its dependencies'],
  Bazel: ['Bazel', 'Build', 'Builds and tests the project'],
  Docker: ['Docker', 'Tool', 'Builds images and reproducible environments'],
  'pre-commit': ['pre-commit', 'Tool', 'Runs format and lint checks before each commit'],
};
export const TOOL_KINDS: { k: ToolKind; t: string; one: string }[] = [
  { k: 'Language', t: 'Languages', one: 'Language' }, { k: 'Build', t: 'Build and run', one: 'Build' }, { k: 'Test', t: 'Tests', one: 'Tests' },
  { k: 'CI', t: 'CI', one: 'CI' }, { k: 'Library', t: 'Libraries', one: 'Library' }, { k: 'Tool', t: 'Dev tools', one: 'Dev tool' },
];

/** Tools from the AI, plus anything GitHub's data shows that it missed (languages, build files, CI). */
export function toolsFor(g: GuideData): Tool[] {
  const out: Tool[] = [];
  const seen = new Set<string>();
  const add = (t: Tool) => {
    const k = t.name.toLowerCase().replace(/[^a-z0-9+#]/g, '');
    if (!t.name || seen.has(k)) return;
    seen.add(k);
    out.push({ ...t, kind: TOOL_KINDS.some((x) => x.k === t.kind) ? t.kind : 'Tool' });
  };
  (g.ai.tools || []).forEach(add);
  (g.ctx.languages || []).filter((l) => l.pct >= 3).forEach((l) => add({ name: l.name, kind: 'Language', use: `${l.pct}% of the code` }));
  (g.ctx.files?.found || []).forEach((f) => { const m = FOUND_TOOLS[f]; if (m) add({ name: m[0], kind: m[1], use: m[2] }); });
  return out.slice(0, 16);
}

/** Official documentation for well-known tools; the AI's link is used only when a tool is not listed here. */
const DOCS: Record<string, string> = {
  c: 'https://en.cppreference.com/w/c', 'c++': 'https://en.cppreference.com/w/cpp', cpp: 'https://en.cppreference.com/w/cpp',
  python: 'https://docs.python.org/3/', go: 'https://go.dev/doc/', golang: 'https://go.dev/doc/', rust: 'https://doc.rust-lang.org/book/',
  typescript: 'https://www.typescriptlang.org/docs/', javascript: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
  java: 'https://docs.oracle.com/en/java/', kotlin: 'https://kotlinlang.org/docs/home.html', 'c#': 'https://learn.microsoft.com/en-us/dotnet/csharp/',
  ruby: 'https://www.ruby-lang.org/en/documentation/', php: 'https://www.php.net/docs.php', swift: 'https://www.swift.org/documentation/',
  tcl: 'https://www.tcl.tk/doc/', shell: 'https://www.gnu.org/software/bash/manual/', bash: 'https://www.gnu.org/software/bash/manual/',
  make: 'https://www.gnu.org/software/make/manual/', cmake: 'https://cmake.org/cmake/help/latest/', bazel: 'https://bazel.build/docs',
  'github actions': 'https://docs.github.com/en/actions', docker: 'https://docs.docker.com/', kubernetes: 'https://kubernetes.io/docs/',
  lua: 'https://www.lua.org/manual/', linux: 'https://man7.org/linux/man-pages/', gdb: 'https://sourceware.org/gdb/documentation/',
  valgrind: 'https://valgrind.org/docs/manual/', jemalloc: 'https://jemalloc.net/', hiredis: 'https://github.com/redis/hiredis',
  npm: 'https://docs.npmjs.com/', cargo: 'https://doc.rust-lang.org/cargo/', gradle: 'https://docs.gradle.org/', maven: 'https://maven.apache.org/guides/',
  pip: 'https://pip.pypa.io/', pytest: 'https://docs.pytest.org/', jest: 'https://jestjs.io/docs/getting-started', react: 'https://react.dev/',
  'node.js': 'https://nodejs.org/docs/latest/api/', nodejs: 'https://nodejs.org/docs/latest/api/', postgresql: 'https://www.postgresql.org/docs/',
  'pre-commit': 'https://pre-commit.com/', vite: 'https://vite.dev/guide/', protobuf: 'https://protobuf.dev/', grpc: 'https://grpc.io/docs/',
};
export function toolDoc(t: { name: string; doc?: string }) {
  return DOCS[t.name.toLowerCase().trim()] || safeUrl(t.doc || '') || '';
}
