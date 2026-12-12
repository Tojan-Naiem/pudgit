import type { AI, Ctx, Extra, Issue, PartKey, Year, GuideData } from '../types';

export class ApiError extends Error {
  status?: number; retryAfter?: number; retryable?: boolean; offline?: boolean;
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try { r = await fetch(url, init); } catch { const e = new ApiError('offline'); e.offline = true; throw e; }
  let j: any = null;
  try { j = await r.json(); } catch { /* not JSON: no server functions here */ }
  if (!j) { const e = new ApiError('offline'); e.offline = true; throw e; }
  if (!r.ok) {
    const e = new ApiError(j.error || 'Server error ' + r.status);
    e.status = r.status; e.retryAfter = j.retryAfter; e.retryable = j.retryable;
    throw e;
  }
  return j as T;
}

export const fetchRepo = (name: string) => call<{ ctx: Ctx; extra: Extra }>('/api/repo?repo=' + encodeURIComponent(name));

export const fetchStats = (name: string) =>
  call<{ years?: Year[]; team?: Ctx['team']; pending?: boolean }>('/api/repo?stats=1&repo=' + encodeURIComponent(name));

export const fetchIssues = (name: string) =>
  call<{ issues: (Issue & { b?: string })[]; issuesAt: string; tree: string[] }>('/api/repo?issues=1&repo=' + encodeURIComponent(name));

/** A guide saved in the repo's guides/ folder, served as /guides/owner/repo.json. Null when there isn't one. */
export async function fetchSaved(name: string): Promise<GuideData | null> {
  try {
    const r = await fetch('/guides/' + name.toLowerCase() + '.json');
    if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) return null;
    return (await r.json()) as GuideData;
  } catch { return null; }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Ask Groq for one part. Waits out rate limits and reports progress through onNote. */
export async function writePart(
  part: PartKey, ctx: Ctx, extra: Extra, onNote: (note: string) => void, alive: () => boolean,
): Promise<{ data: AI; model?: string }> {
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      onNote('writing…');
      return await call('/api/guide', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ part, ctx, extra }),
      });
    } catch (e) {
      const err = e as ApiError;
      if (err.status === 429) {
        for (let s = (err.retryAfter || 20) + 1; s > 0; s--) {
          if (!alive()) throw err;
          onNote(`waiting for Groq · ${s}s`);
          await sleep(1000);
        }
        continue;
      }
      if (err.retryable && attempt < 3) { await sleep(1500); continue; }
      throw err;
    }
  }
  throw new ApiError('Groq stayed busy. Try Regenerate later.');
}

export type { GuideData };
