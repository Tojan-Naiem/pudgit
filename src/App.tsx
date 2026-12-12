import { useCallback, useEffect, useRef, useState } from 'react';
import type { AI, GuideData, PartKey, PartState, StepKey, StepState } from './types';
import { Home } from './pages/Home';
import { Loading } from './pages/Loading';
import { Guide } from './pages/Guide';
import { PrintDoc } from './components/PrintDoc';
import { DEMO } from './data/demo';
import { fetchIssues, fetchRepo, fetchSaved, fetchStats, writePart, type ApiError } from './lib/api';
import type { IssueRefresh } from './components/Issues';
import { forgetGuide, loadGuide, loadLevel, loadRecent, saveGuide, saveLevel, type Recent } from './lib/storage';
import { LVL, difficultyOf, fmt, parseRepo } from './lib/util';

type View = 'home' | 'loading' | 'guide';
const PARTS: PartKey[] = ['core', 'arch', 'topics', 'issues', 'years'];
const LABEL: Record<StepKey, string> = { gh: 'Reading the repository', hist: 'Counting history and team', core: 'Levels, skills and checklist', arch: 'Architecture, setup and scalability', topics: 'Study topics and resources', issues: 'Open issues for each Pudgit', years: 'Year-by-year history' };
const HOME_TITLE = 'Pudgit · Contribution guides for any GitHub repo';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function setMeta(title: string, description?: string) {
  document.title = title;
  if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
}

/** Address of a guide saved in public/guides (prerendered at build time). */
export const savedPath = (name: string) => '/r/' + name.toLowerCase();
const SAVED_RE = /^\/r\/([\w.-]+)\/([\w.-]+)\/?$/;

/** If this browser refreshed the issues of a saved guide later than the saved file, keep the newer issues. */
function withLocalIssues(g: GuideData): GuideData {
  const local = loadGuide(`${g.ctx.owner}/${g.ctx.repo}`);
  if (local?.ai.issues && (local.ctx.issuesAt || '') > (g.ctx.issuesAt || '')) {
    return { ...g, ctx: { ...g.ctx, issues: local.ctx.issues, issuesAt: local.ctx.issuesAt }, ai: { ...g.ai, issues: local.ai.issues } };
  }
  return g;
}
const guideTitle = (name: string) => `How to contribute to ${name} · Pudgit guide`;

export default function App({ initial }: { initial?: GuideData }) {
  const [view, setView] = useState<View>(initial ? 'guide' : 'home');
  const [guide, setGuide] = useState<GuideData | null>(initial || null);
  const [issueRefresh, setIssueRefresh] = useState<IssueRefresh>({ state: '' });
  const [parts, setParts] = useState<PartState>({});
  const [steps, setSteps] = useState<Partial<Record<StepKey, StepState>>>({});
  const [pill, setPill] = useState('');
  const [loadName, setLoadName] = useState('');
  const [fileTag, setFileTag] = useState('Opening the repo…');
  const [sub, setSub] = useState('');
  const [recent, setRecent] = useState<Recent[]>([]);
  const [level, setLevelState] = useState(0);
  const run = useRef(0);

  const go = (v: View) => { setView(v); window.scrollTo(0, 0); };
  const setLevel = (n: number) => { setLevelState(n); saveLevel(n); };
  const step = (k: StepKey, state: StepState['state'], note = '') => {
    setSteps((s) => ({ ...s, [k]: { state, note } }));
    if (state === 'doing') setPill(`Forky is writing: ${LABEL[k]}${note && note !== 'writing…' ? ' · ' + note : ''}`);
  };

  const showSaved = useCallback((g: GuideData) => {
    const name = `${g.ctx.owner}/${g.ctx.repo}`;
    setParts({}); setPill(''); setIssueRefresh({ state: '' });
    setGuide(withLocalIssues(g)); go('guide');
    const part = new URLSearchParams(location.search).get('part');
    history.replaceState(null, '', savedPath(name) + (part ? '?part=' + encodeURIComponent(part) : ''));
    setMeta(guideTitle(name), g.ai.summary || g.ctx.desc || undefined);
  }, []);

  const openExample = useCallback(() => { run.current++; showSaved(DEMO); }, [showSaved]);

  const build = useCallback(async (owner: string, repo: string, force = false) => {
    const name = `${owner}/${repo}`;
    const id = ++run.current;
    const alive = () => run.current === id;
    history.replaceState(null, '', '/?repo=' + encodeURIComponent(name));
    setMeta(`${name} contribution guide · Pudgit`, `How to contribute to ${name}: skill levels, architecture, history, team and first tasks, written by Pudgit.`);

    if (!force) {
      // A saved guide (no Groq call needed) wins unless this browser has a newer one of its own.
      const cached = loadGuide(name);
      const saved = await fetchSaved(name);
      if (!alive()) return;
      if (saved && (!cached || (saved.meta?.at || 0) >= (cached.meta?.at || 0))) { showSaved(saved); return; }
      if (cached) { setParts({}); setPill(''); setIssueRefresh({ state: '' }); setGuide(cached); go('guide'); return; }
    }

    setParts(Object.fromEntries(PARTS.map((p) => [p, 'wait'])) as PartState);
    setSteps({}); setPill(''); setLoadName(name); setFileTag('Opening the repo…');
    setSub("Forky is digging through the code and the history. Groq writes each part of your guide as soon as it's ready.");
    go('loading');

    let data;
    try {
      step('gh', 'doing');
      data = await fetchRepo(name);
      if (!alive()) return;
      step('gh', 'done', fmt(data.extra.fileCount) + ' files');
      setFileTag(fmt(data.extra.fileCount) + ' files');
    } catch (e) {
      const err = e as ApiError;
      step('gh', 'err');
      if (err.offline) {
        setSub("Forky can't reach the Pudgit server from here, so here is the example guide instead.");
        await sleep(2200);
        if (alive()) openExample();
      } else setSub(err.message);
      return;
    }

    const { ctx, extra } = data;
    step('hist', 'doing');
    if (ctx.statsPending) {
      for (let i = 0; i < 4 && alive(); i++) {
        step('hist', 'doing', 'GitHub is preparing…');
        await sleep(4000);
        const s = await fetchStats(name).catch(() => null);
        if (s?.years) { ctx.years = s.years; ctx.team = s.team || ctx.team; ctx.statsPending = false; break; }
      }
    }
    step('hist', ctx.statsPending ? 'err' : 'done', ctx.statsPending ? 'not ready yet' : `${ctx.years.length} years`);

    const ai: AI = {};
    const meta = { at: Date.now(), model: '' };
    let failed = 0, first = true;
    for (const k of PARTS) {
      if (!alive()) return;
      setParts((p) => ({ ...p, [k]: 'doing' }));
      try {
        const j = await writePart(k, ctx, extra, (note) => step(k, 'doing', note), alive);
        Object.assign(ai, j.data || {});
        meta.model = j.model || '';
        setParts((p) => ({ ...p, [k]: 'done' }));
        step(k, 'done');
      } catch (e) {
        failed++;
        setParts((p) => ({ ...p, [k]: 'err' }));
        step(k, 'err', String((e as Error).message).slice(0, 48));
      }
      if (!alive()) return;
      setGuide({ ctx, ai: { ...ai }, meta: { ...meta } });
      if (first) { first = false; go('guide'); }
    }
    if (!failed) {
      const g = { ctx, ai, meta };
      const { d, lvl } = difficultyOf(g);
      saveGuide(g, d, ai.difficultyLabel || LVL[lvl]);
      setRecent(loadRecent());
      setPill('');
    } else {
      setPill(`${failed} part${failed > 1 ? 's' : ''} failed. Press Regenerate to try again.`);
    }
  }, [openExample, showSaved]);

  const home = useCallback(() => {
    run.current++;
    history.replaceState(null, '', '/');
    setMeta(HOME_TITLE);
    setRecent(loadRecent());
    go('home');
  }, []);

  // Browser-only start-up (the home page is prerendered without any of this).
  const openSaved = useCallback(async (owner: string, repo: string) => {
    const saved = await fetchSaved(`${owner}/${repo}`);
    if (saved) showSaved(saved);
    else build(owner, repo);
  }, [build, showSaved]);

  // Ask GitHub for the newest open issues and let Groq sort them again.
  const refreshIssues = useCallback(async () => {
    if (!guide) return;
    const g0 = guide, name = `${g0.ctx.owner}/${g0.ctx.repo}`;
    const same = (g: GuideData | null) => !!g && `${g.ctx.owner}/${g.ctx.repo}` === name;
    setIssueRefresh({ state: 'doing', note: 'Checking GitHub…' });
    try {
      const f = await fetchIssues(name);
      const j = await writePart('issues', g0.ctx, { tree: f.tree, issues: f.issues },
        (note) => setIssueRefresh({ state: 'doing', note: note === 'writing…' ? 'Forky is sorting them…' : note }), () => true);
      const ng: GuideData = {
        ...g0,
        ctx: { ...g0.ctx, issues: f.issues.map(({ b: _b, ...x }) => x), issuesAt: f.issuesAt },
        ai: { ...g0.ai, issues: j.data.issues || [] },
      };
      setGuide((cur) => (same(cur) ? ng : cur));
      const { d, lvl } = difficultyOf(ng);
      saveGuide(ng, d, ng.ai.difficultyLabel || LVL[lvl]);
      setIssueRefresh({ state: '' });
    } catch (e) {
      const err = e as ApiError;
      setIssueRefresh({ state: 'err', note: err.offline ? "Can't reach the Pudgit server from here." : err.message });
    }
  }, [guide]);

  // Browser-only start-up (prerendered pages are rendered without any of this).
  useEffect(() => {
    setRecent(loadRecent());
    setLevelState(loadLevel());
    if (initial) {
      const g = withLocalIssues(initial);
      if (g !== initial) setGuide(g);
      return;
    }
    const m = location.pathname.match(SAVED_RE);
    const q = new URLSearchParams(location.search).get('repo');
    const p = q && parseRepo(q);
    if (m) openSaved(m[1], m[2]);
    else if (p) build(p[0], p[1]);
    else if (location.hash === '#example') openExample();
  }, [build, openExample, openSaved, initial]);

  return (
    <>
      {view === 'home' && (
        <Home
          onBuild={(o, r) => build(o, r)} onExample={openExample}
          onOpen={(n) => { const p = parseRepo(n); if (p) build(p[0], p[1]); }}
          onOpenSaved={(n) => { const p = parseRepo(n); if (p) openSaved(p[0], p[1]); }}
          onForget={(n) => { forgetGuide(n); setRecent(loadRecent()); }}
          recent={recent} level={level} setLevel={setLevel}
        />
      )}
      {view === 'loading' && <Loading name={loadName} steps={steps} fileTag={fileTag} sub={sub} onCancel={home} />}
      {view === 'guide' && guide && (
        <>
          <Guide g={guide} parts={parts} pill={pill} level={level} setLevel={setLevel} onHome={home}
            onRegen={() => build(guide.ctx.owner, guide.ctx.repo, true)}
            onAgain={() => { home(); setTimeout(() => document.getElementById('url')?.focus(), 80); }}
            onRefreshIssues={refreshIssues} issueRefresh={issueRefresh} />
          <PrintDoc g={guide} />
        </>
      )}
    </>
  );
}
