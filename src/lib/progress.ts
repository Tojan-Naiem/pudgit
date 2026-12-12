import { useCallback, useEffect, useState } from 'react';

// Reading progress for one guide, stored only in this browser.
const key = (name: string) => 'pudgit_progress_' + name.toLowerCase();
type Saved = { read: string[]; learned: number[] };

function load(name: string): Saved {
  try { const v = JSON.parse(localStorage.getItem(key(name)) || ''); return { read: v.read || [], learned: v.learned || [] }; }
  catch { return { read: [], learned: [] }; }
}

export function useProgress(name: string) {
  const [state, setState] = useState<Saved>({ read: [], learned: [] });
  useEffect(() => setState(load(name)), [name]);
  const save = (v: Saved) => { setState(v); try { localStorage.setItem(key(name), JSON.stringify(v)); } catch { /* ignore */ } };

  const markRead = useCallback((id: string) => {
    setState((s) => {
      if (s.read.includes(id)) return s;
      const v = { ...s, read: [...s.read, id] };
      try { localStorage.setItem(key(name), JSON.stringify(v)); } catch { /* ignore */ }
      return v;
    });
  }, [name]);
  // Functional update, so several toggles in one click (e.g. "I know all 3") all apply.
  const toggleLearned = (i: number) =>
    setState((s) => {
      const v = { ...s, learned: s.learned.includes(i) ? s.learned.filter((x) => x !== i) : [...s.learned, i] };
      try { localStorage.setItem(key(name), JSON.stringify(v)); } catch { /* ignore */ }
      return v;
    });
  const reset = () => save({ read: [], learned: [] });
  return { read: state.read, learned: state.learned, markRead, toggleLearned, reset };
}

/** Marks a section as read once the reader has stayed at its end marker for a moment (not just scrolled past). */
export function useReadTracker(ids: string[], markRead: (id: string) => void, deps: unknown[]) {
  useEffect(() => {
    const timers = new Map<string, number>();
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const id = (e.target as HTMLElement).dataset.end || '';
      if (e.isIntersecting) {
        if (!timers.has(id)) timers.set(id, window.setTimeout(() => markRead(id), 1500));
      } else {
        const t = timers.get(id); if (t) { clearTimeout(t); timers.delete(id); }
      }
    }), { rootMargin: '0px 0px -15% 0px' });
    ids.forEach((id) => { const el = document.querySelector(`[data-end="${id}"]`); if (el) io.observe(el); });
    return () => { io.disconnect(); timers.forEach((t) => clearTimeout(t)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** Rough reading time in minutes at 200 words per minute. */
export const minutesFor = (value: unknown) => {
  const words = JSON.stringify(value ?? '').split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
};
