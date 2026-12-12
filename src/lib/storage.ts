import type { GuideData } from '../types';

// Everything here lives only in the visitor's browser.
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage may be off */ } };
const del = (k: string) => { try { localStorage.removeItem(k); } catch { /* ignore */ } };

const guideKey = (name: string) => 'pudgit_guide_' + name.toLowerCase();

export function loadGuide(name: string): GuideData | null {
  const raw = get(guideKey(name));
  if (!raw) return null;
  try { return JSON.parse(raw) as GuideData; } catch { return null; }
}

export type Recent = { name: string; at: number; d: number; label: string };
const RECENT = 'pudgit_recent';

export function loadRecent(): Recent[] {
  try { return (JSON.parse(get(RECENT) || '[]') as Recent[]).filter((r) => r && r.name); } catch { return []; }
}

export function saveGuide(g: GuideData, d: number, label: string) {
  const name = `${g.ctx.owner}/${g.ctx.repo}`;
  set(guideKey(name), JSON.stringify(g));
  const list = loadRecent().filter((r) => r.name.toLowerCase() !== name.toLowerCase());
  list.unshift({ name, at: g.meta?.at || Date.now(), d, label });
  set(RECENT, JSON.stringify(list.slice(0, 6)));
}

export function forgetGuide(name: string) {
  del(guideKey(name));
  set(RECENT, JSON.stringify(loadRecent().filter((r) => r.name !== name)));
}

const LEVEL = 'pudgit_level';
export const loadLevel = () => { const n = Number(get(LEVEL)); return n >= 1 && n <= 4 ? n : 0; };
export const saveLevel = (n: number) => (n ? set(LEVEL, String(n)) : del(LEVEL));

export const loadChecks = (name: string): Record<string, boolean> => {
  try { return JSON.parse(get('pudgit_ck_' + name) || '{}'); } catch { return {}; }
};
export const saveChecks = (name: string, v: Record<string, boolean>) => set('pudgit_ck_' + name, JSON.stringify(v));
