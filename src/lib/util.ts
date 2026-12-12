import type { Ctx, GuideData } from '../types';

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
