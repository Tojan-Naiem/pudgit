import { useEffect, useState, type ReactNode } from 'react';
import type { GuideData, Level, PartKey, PartState } from '../types';
import { IssuesChapter, type IssueRefresh } from '../components/Issues';
import { StudyPlan, fitFor, readStudySub } from '../components/StudyPlan';
import { ToolsPage } from '../components/Tools';
import { CREW, LVL, ageOf, crew, dateText, difficultyOf, fmt, issuePicks, mergeRate, shortText, studyPlan } from '../lib/util';
import { loadChecks, saveChecks } from '../lib/storage';
import { Head, Logo, MenuIcon } from '../components/Pudgits';
import { Mermaid } from '../components/Mermaid';
import { HistoryStory } from '../components/HistoryChart';
import { minutesFor, useProgress, useReadTracker } from '../lib/progress';

type Props = {
  g: GuideData; parts: PartState; pill: string; level: number; setLevel: (n: number) => void;
  onHome: () => void; onRegen: () => void; onAgain: () => void;
  onRefreshIssues: () => void; issueRefresh: IssueRefresh;
};

const CHAPTERS = ['overview', 'levels', 'issues', 'skills', 'scale', 'history', 'team', 'tools', 'topics', 'start'];
function readTab() {
  if (typeof window === 'undefined') return 'overview';
  const p = new URLSearchParams(location.search).get('part') || '';
  return CHAPTERS.includes(p) ? p : 'overview';
}

const necL: Record<string, string> = { yes: 'Must have', partly: 'Some areas', no: 'Not needed' };

function Meter({ l, max = 4, width }: { l: number; max?: number; width?: number }) {
  return (
    <span className="meter" style={width ? { width } : undefined} aria-label={`${l} of ${max}`}>
      {Array.from({ length: max }, (_, k) => <i key={k} className={(k < l ? 'f' : '') + (k + 1 === l ? ' t' : '')} />)}
    </span>
  );
}

function Pending({ part, parts }: { part: PartKey; parts: PartState }) {
  const s = parts[part];
  if (s === 'err') return <p className="pend">Forky couldn't write this part. Press Regenerate to try again.</p>;
  if (s === 'doing' || s === 'wait') return <p className="pend">Forky is writing this part…</p>;
  return <p className="muted">Not available for this repo.</p>;
}

const Sec = ({ id, title, lead, children }: { id: string; title: ReactNode; lead?: ReactNode; children: ReactNode }) => (
  <section className="s" id={id}>
    <h2>{title}</h2>
    {lead && <p className="lead">{lead}</p>}
    {children}
  </section>
);

export function Guide({ g, parts, pill, level, setLevel, onHome, onRegen, onAgain, onRefreshIssues, issueRefresh }: Props) {
  const { ctx, ai, meta } = g;
  const T = ctx.totals;
  const name = `${ctx.owner}/${ctx.repo}`;
  const { d, lvl } = difficultyOf(g);
  const rate = mergeRate(ctx);
  const when = dateText(meta?.at);
  const pos = Math.max(4, Math.min(96, ((d - 0.5) / 4) * 100));
  const [copied, setCopied] = useState('Copy link');
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [tab, setTabState] = useState<string>(() => readTab());
  const [sub, setSubState] = useState<string>(() => readStudySub());
  const [navSmall, setNavSmall] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [menuOpen]);
  useEffect(() => { try { setNavSmall(localStorage.getItem('pudgit_nav') === 'small'); } catch { /* ignore */ } }, []);
  const toggleNav = () => { const v = !navSmall; setNavSmall(v); try { localStorage.setItem('pudgit_nav', v ? 'small' : 'full'); } catch { /* ignore */ } };
  useEffect(() => { document.querySelector('.chapters button.on')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [tab]);
  const [openLv, setOpenLv] = useState<number[]>([]);
  const [allSkills, setAllSkills] = useState(false);
  const [histView, setHistView] = useState<'story' | 'table'>('story');
  const prog = useProgress(name);
  const picks = issuePicks(g);
  const countFor = (n: number) => picks.filter((p) => p.lvl === n).length;
  const [issueLvl, setIssueLvl] = useState(0);

  useEffect(() => setChecks(loadChecks(name)), [name]);
  useEffect(() => {
    const onPop = () => { setTabState(readTab()); setSubState(readStudySub()); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const copy = async () => {
    const u = meta?.saved ? `${location.origin}/r/${name.toLowerCase()}` : `${location.origin}/?repo=${encodeURIComponent(name)}`;
    try { await navigator.clipboard.writeText(u); setCopied('Link copied'); } catch { setCopied('Copy failed'); }
    setTimeout(() => setCopied('Copy link'), 2500);
  };
  const print = () => { try { window.print(); } catch { /* printing blocked */ } };

  const L = ai.levels || [], S = ai.skills || [], A = ai.arch, U = ai.setup, C = ai.scal, TP = ai.topics || [], CK = ai.checklist || [], EX = ai.extras || [];
  const Y = ctx.years || [], tm = ctx.team || {}, tp = tm.top || [];
  const y0 = Y.length ? Y[0].y : ctx.created, y1 = Y.length ? Y[Y.length - 1].y : new Date().getFullYear(), span = Math.max(1, y1 - y0 + 1);
  // Bar position inside the axis; years outside it (old imported history, broken dates) are clamped.
  const seg = (a: number, b: number) => {
    const f = Math.min(Math.max(a, y0), y1), t = Math.min(Math.max(b, f), y1);
    return { left: `${((f - y0) / span) * 100}%`, width: `${((t - f + 1) / span) * 100}%` };
  };
  const mx = Math.max(T.merged || 0, T.closedUnmerged || 0, T.openPRs || 0, 1), mi = Math.max(T.openIssues || 0, T.closedIssues || 0, 1);
  const peak = Y.reduce<typeof Y[number] | null>((m, y) => (!m || y.c > m.c ? y : m), null);
  const mine = level && L[level - 1];
  const PLAN = [
    { id: 'overview', t: 'Overview', min: 1 },
    { id: 'levels', t: 'Levels', min: minutesFor(L) },
    { id: 'issues', t: 'Open issues', min: Math.max(1, minutesFor(ai.issues)) },
    { id: 'skills', t: 'Skills and build', min: minutesFor([S, A, U]) },
    { id: 'scale', t: 'Scalability', min: minutesFor(C) },
    { id: 'history', t: 'History', min: minutesFor(ai.years) },
    { id: 'team', t: 'Team', min: 1 },
    { id: 'tools', t: 'Tools', min: 1 },
    { id: 'topics', t: 'Study plan', min: minutesFor(TP) },
    { id: 'start', t: 'First PR', min: minutesFor([CK, EX]) },
  ];
  const totalMin = PLAN.reduce((t, x) => t + x.min, 0);
  const ckDone = CK.filter((_, i) => checks[i]).length;
  const learnedN = prog.learned.filter((i) => i < TP.length).length;
  const readN = PLAN.filter((x) => prog.read.includes(x.id)).length;
  const doneN = readN + ckDone + learnedN, totalN = PLAN.length + CK.length + TP.length;
  const pct = totalN ? Math.round((doneN / totalN) * 100) : 0;
  const lvOpen = (n: number) => openLv.includes(n) || n === level || (!level && n === lvl);
  const idx = Math.max(0, PLAN.findIndex((x) => x.id === tab));
  const resetAll = () => { prog.reset(); setChecks({}); saveChecks(name, {}); };
  const go = (id: string, s?: string) => {
    setMenuOpen(false);
    setTabState(id);
    setSubState(s || '');
    const u = new URL(location.href);
    u.searchParams.set('part', id);
    if (s) u.searchParams.set('s', s); else u.searchParams.delete('s');
    history.pushState(null, '', u.pathname + u.search + u.hash);
    document.getElementById('gtop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const outline = studyPlan(TP).phases.flatMap((p) => p.list);
  const next = (id: string) => {
    const k = PLAN.findIndex((x) => x.id === id), pv = PLAN[k - 1], nx = PLAN[k + 1];
    return (
      <div className="next" data-end={id}>
        {pv ? <button type="button" className="prev" onClick={() => go(pv.id)}><span aria-hidden="true">←</span> {pv.t}</button> : <span />}
        <span className="next-mid">{prog.read.includes(id) && <span className="read-ok">Read</span>}</span>
        {nx ? <button type="button" className="nx" onClick={() => go(nx.id)}>Next: {nx.t} <span aria-hidden="true">→</span></button>
          : <button type="button" className="nx" onClick={() => go('overview')}>Back to overview</button>}
      </div>
    );
  };
  const gap = level ? lvl - level : 0;

  useReadTracker(PLAN.map((x) => x.id), prog.markRead, [g, name, tab]);

  const row = (label: string, v: number | null, m: number, accent = false) => (
    <div><span>{label}</span><span className="t"><i className={accent ? 'a' : ''} style={{ width: `${((v || 0) / m) * 100}%` }} /></span><span>{fmt(v)}</span></div>
  );

  return (
    <div id="guide">
      <div className="gbar">
        <div className="wrap">
          <Logo onClick={onHome} />
          <span className="gname">{name}</span>
          <a href="#plan" onClick={(e) => { e.preventDefault(); go('overview'); }} className="pchip" aria-label={`Your progress: ${pct} percent`}>
            <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="#DDD5CB" strokeWidth="4" /><circle cx="18" cy="18" r="15" fill="none" stroke="#FF8A3D" strokeWidth="4" strokeDasharray={`${(pct / 100) * 94.2} 94.2`} strokeLinecap="round" transform="rotate(-90 18 18)" /></svg>
            <span>{pct}%</span>
          </a>
          <div className="acts">
            <button className="btn sm line" type="button" onClick={copy}>{copied}</button>
            <button className="btn sm" type="button" onClick={print}><span className="sq" />Save as PDF</button>
          </div>
          <button type="button" className="menu-btn" aria-expanded={menuOpen} aria-controls="guide-menu" aria-label={menuOpen ? 'Close the chapter menu' : 'Open the chapter menu'} onClick={() => setMenuOpen(!menuOpen)}>
            <MenuIcon open={menuOpen} />
          </button>
        </div>
      </div>

      <div className={"wrap gshell" + (navSmall ? " nav-small" : "")} id="gtop">
        <aside id="guide-menu" className={'chapters' + (menuOpen ? ' open' : '')} aria-label="Guide chapters">
          <div className="ch-mtop">
            <b>Chapters</b>
            <button type="button" className="menu-btn" aria-label="Close the chapter menu" onClick={() => setMenuOpen(false)}><MenuIcon open /></button>
          </div>
          <div className="ch-top">
            <button type="button" className="ch-toggle" onClick={toggleNav} aria-expanded={!navSmall} aria-label={navSmall ? 'Expand the chapter menu' : 'Collapse the chapter menu'} title={navSmall ? 'Expand menu' : 'Collapse menu'}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" />{navSmall ? <path d="M13 10l2 2-2 2" /> : <path d="M16 10l-2 2 2 2" />}</svg>
            </button>
          </div>
          <div className="ch-head"><b>{name}</b><small>{doneN} of {totalN} done · {totalMin} min</small><div className="plan-bar" aria-hidden="true"><i style={{ width: pct + '%' }} /></div><ResetProgress disabled={doneN === 0} onReset={resetAll} /></div>
          <div className="ch-macts">
            <button className="btn sm line" type="button" onClick={copy}>{copied}</button>
            <button className="btn sm" type="button" onClick={() => { setMenuOpen(false); setTimeout(print, 50); }}><span className="sq" />Save as PDF</button>
          </div>
          <ol>
            {PLAN.map((x, i) => (
              <li key={x.id}>
                <button type="button" className={(tab === x.id ? 'on ' : '') + (prog.read.includes(x.id) ? 'done' : '')} aria-current={tab === x.id ? 'page' : undefined} onClick={() => go(x.id)} title={navSmall ? x.t : undefined}>
                  <span className="pn">{prog.read.includes(x.id) ? '✓' : i + 1}</span><span className="pt">{x.t}</span><span className="pm">{x.min}m</span>
                </button>
                {x.id === 'topics' && tab === 'topics' && TP.length > 0 && (
                  <ul className="ch-sub" aria-label="Study plan">
                    <li><button type="button" className={sub === '' || /^a\d+$/.test(sub) ? 'on' : ''} onClick={() => go('topics')}>Overview</button></li>
                    {outline.map((o) => (
                      <li key={o.i}>
                        <button type="button" className={(sub === 't' + o.i ? 'on ' : '') + (prog.learned.includes(o.i) ? 'done ' : '') + (fitFor(o.level, level) === 'later' ? 'later' : '')} onClick={() => go('topics', 't' + o.i)} title={o.t.name}>
                          <span className="cs-n" aria-hidden="true">{prog.learned.includes(o.i) ? '✓' : o.step}</span><span className="cs-t">{o.t.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </aside>
      <main className="gmain">
        <p className="chap">Part {idx + 1} of {PLAN.length} · {PLAN[idx].t} · about {PLAN[idx].min} min</p>
        {tab === 'overview' && (<>
        <section className="ghero" id="top">
          <p className="meta">{meta?.demo ? 'Example guide' : 'Contribution guide · written by Groq'}{when ? ' · ' + when : ''} · about {totalMin} min to read · <button type="button" className="linkish inline" onClick={onRegen}>Regenerate</button></p>
          <h1>{name}</h1>
          {pill && <div className="pill glass" role="status"><i className={pill.includes('failed') ? 'stop' : ''} /><span>{pill}</span></div>}
          <p className="sum">{ai.summary || ctx.desc}</p>
          <div className="reads">
            <div className="glass"><small>Stars</small><b>{fmt(ctx.stars)}</b></div>
            <div className="glass"><small>Commits</small><b>{fmt(T.commits)}</b></div>
            <div className="glass"><small>Contributors</small><b>{fmt(T.contributors)}</b></div>
            <div className="glass"><small>PRs merged</small><b>{rate == null ? '—' : rate + '%'}</b></div>
            <div className="glass"><small>Age</small><b>{ageOf(ctx)} years</b></div>
          </div>
          <div className="dscale" aria-label={`Entry difficulty ${d.toFixed(1)} of 4`}>
            <div className="track" />
            <div className="lbl">{[1, 2, 3, 4].map((n) => <span key={n} className={n === lvl ? 'on' : ''}>{LVL[n]}{level === n ? <em className="youdot">you</em> : null}</span>)}</div>
            <div className="fk" style={{ left: pos + '%' }} aria-hidden="true"><Head lvl={3} size={80} /><span className="stick" /></div>
            <div className="fktag glass" style={pos > 60 ? { right: `calc(${100 - pos}% + 52px)` } : { left: `calc(${pos}% + 52px)` }}>
              <b>{(ai.difficulty ? ai.difficultyLabel || LVL[lvl] : 'Estimated: ' + LVL[lvl]) + ' · ' + d.toFixed(1) + ' of 4'}</b><br />
              <span>Most real work fits {crew(lvl).n}</span>
            </div>
          </div>

          <YourPath level={level} setLevel={setLevel} mine={mine || null} gap={gap} name={name} repoLvl={lvl} issues={level ? countFor(level) : 0} onIssues={() => { setIssueLvl(level); go('issues'); }} />

          <div className="plan glass" id="plan">
            <div className="plan-top">
              <div><b>Your progress</b><small>{doneN} of {totalN} done · parts you read, topics you learn and checklist steps all count</small></div>
              <ResetProgress disabled={doneN === 0} onReset={resetAll} />
            </div>
            <div className="plan-bar" aria-hidden="true"><i style={{ width: pct + '%' }} /></div>
            <p className="plan-hint">Read the chapters in order, or jump around with the menu. Each one ends with a link to the next.</p>
          </div>
          {next('overview')}
        </section>
        </>)}

        {tab === 'levels' && (
<Sec id="levels" title={<>Meet your <span className="pix">level</span></>}
          lead={<>Each Pudgit shows what you can do in {name} and where to start. The orange one is where most real contributions happen.</>}>
          {L.length ? (
            <div className="lv">
              {L.slice(0, 4).map((l, i) => {
                const n = i + 1, c = CREW[i];
                return (
                  <div key={i} className={'glass' + (n === lvl ? ' hi' : '') + (n === level ? ' mine' : '')}>
                    <div className="who"><Head lvl={n} /><div><b>{c.n}{n === level && <i className="me">You</i>}</b><small>{l.name || LVL[n]}{n === lvl ? ' · most work is here' : ''}</small></div></div>
                    <p className="fit">{l.fit}</p>
                    <div><h4>Try first</h4><ul>{(l.tasks || []).map((x, k) => <li key={k}>{x}</li>)}</ul></div>
                    {countFor(n) > 0 && <button type="button" className="lv-iss" onClick={() => { setIssueLvl(n); go('issues'); }}>{countFor(n)} open issue{countFor(n) > 1 ? 's' : ''} for {c.n} <span aria-hidden="true">→</span></button>}
                    {lvOpen(n) ? (
                      <>
                        <div><h4>You can</h4><ul>{(l.canDo || []).map((x, k) => <li key={k}>{x}</li>)}</ul></div>
                        <div><h4>Skills</h4><p className="sk-list">{(l.skills || []).map((s, k) => <span key={k}>{s.s} <span className="muted">· {LVL[s.l] || s.l}</span></span>)}</p></div>
                        <div className="where" style={{ background: c.bg }}>{(l.where || []).map((w, k) => <code key={k}>{w}</code>)}</div>
                      </>
                    ) : (
                      <button type="button" className="more" aria-expanded="false" onClick={() => setOpenLv([...openLv, n])}>Show what {c.n} can do</button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : <Pending part="core" parts={parts} />}
          {next('levels')}
        </Sec>
        )}

        {tab === 'issues' && (
          <Sec id="issues" title={<>Issues for each <span className="pix">Pudgit</span></>}
            lead={<>Real open issues in {name} that nobody has claimed yet, sorted by who could take them.</>}>
            <IssuesChapter g={g} picks={picks} level={level} parts={parts} sel={issueLvl} setSel={setIssueLvl}
              onRefresh={onRefreshIssues} refresh={issueRefresh} />
            {next('issues')}
          </Sec>
        )}

        {tab === 'skills' && (
<section className="s" id="skills">
          <div className="sk2">
            <div className="sk">
              <h2>Skills, and how deep</h2>
              <p className="lead">How far each skill needs to go, and whether you need it at all.</p>
              {S.length ? (allSkills ? S : S.slice(0, 5)).map((s, i) => (
                <div className="skr" key={i}>
                  <span className="nm">{s.name}</span><Meter l={Number(s.level) || 0} />
                  <span className={'nec ' + s.nec}>{necL[s.nec] || s.nec}</span>
                  <p>{s.why}{s.where && <> <code>{s.where}</code></>}</p>
                </div>
              )) : <Pending part="core" parts={parts} />}
              {S.length > 5 && <button type="button" className="more" aria-expanded={allSkills} onClick={() => setAllSkills(!allSkills)}>{allSkills ? 'Show fewer skills' : `Show all ${S.length} skills`}</button>}
            </div>
            <div className="archc glass" id="arch">
              <h2>How it's built</h2>
              {A?.overview && <p className="lead small">{A.overview}</p>}
              {A?.mermaid || A?.modules ? (
                <>
                  {A.mermaid && <Mermaid code={A.mermaid} />}
                  <div className="mods">{(A.modules || []).map((m, i) => <div key={i}><code>{m.p}</code><span>{m.r}</span></div>)}</div>
                </>
              ) : <Pending part="arch" parts={parts} />}
              {U?.build && (
                <div className="tags">
                  <span style={{ background: '#EEF3E5' }}>Build: {shortText(U.build)}</span>
                  <span style={{ background: '#FBF2D3' }}>Tests: {shortText(U.test)}</span>
                  {C?.score ? <span style={{ background: '#FFE3D0' }}>Scales: {C.score} of 5</span> : null}
                </div>
              )}
            </div>
          </div>
          {U?.build && (
            <div className="setup">
              <div className="glass"><h3>Build</h3><p>{U.build}</p><p className="muted">First build: {U.first}</p></div>
              <div className="glass"><h3>Tests</h3><p>{U.test}</p></div>
              <div className="glass"><h3>CI</h3><p>{U.ci}</p></div>
              <div className="glass"><h3>Machine</h3><p>{U.hw}</p></div>
              <div className="glass full"><h3>Your first hour</h3><ol>{(U.steps || []).map((s, i) => <li key={i}><code>{s}</code></li>)}</ol></div>
            </div>
          )}
          {!!ctx.files?.found?.length && <div className="found"><span className="muted">Found in the repo:</span>{ctx.files.found.map((x) => <span key={x}>{x}</span>)}</div>}
          {next('skills')}
        </section>
        )}

        {tab === 'scale' && (
<Sec id="scale" title={<>Does it <span className="pix">scale</span>?</>} lead="How it handles more load, and how easy the code is to grow.">
          {C?.score ? (
            <div className="sc glass">
              <div><div className="big">{Math.round(C.score)}<small> / 5</small></div><div style={{ maxWidth: 240, marginTop: 10 }}><Meter l={Math.round(C.score)} max={5} /></div><p className="verdict">{C.verdict}</p></div>
              <ul>{(C.reasons || []).map((r, i) => <li key={i}>{r}</li>)}</ul>
            </div>
          ) : <Pending part="arch" parts={parts} />}
          {next('scale')}
        </Sec>
        )}

        {tab === 'history' && (
<Sec id="history" title={<>{Y.length} years, <span className="pix">year by year</span></>}
          lead={<>Scroll through the project's life. The chart fills in as each year passes.{peak ? ` The busiest year was ${peak.y}.` : ''}</>}>
          {!ai.years && parts.years && <Pending part="years" parts={parts} />}
          {Y.length ? (
            <>
              <div className="seg" role="group" aria-label="History view">
                <button type="button" aria-pressed={histView === 'story'} onClick={() => setHistView('story')}>Scroll story</button>
                <button type="button" aria-pressed={histView === 'table'} onClick={() => setHistView('table')}>Table</button>
              </div>
              {histView === 'story' ? <HistoryStory years={Y} briefs={ai.years} /> : (
                <div className="htable glass">
                  <table>
                    <thead><tr><th>Year</th><th>Commits</th><th>People</th><th>New</th><th>Releases</th><th>What happened</th></tr></thead>
                    <tbody>{Y.map((y) => { const b = (ai.years || []).find((x) => x.y === y.y); return <tr key={y.y}><td><b>{y.y}</b></td><td>{fmt(y.c)}</td><td>{fmt(y.a)}</td><td>{fmt(y.n)}</td><td>{fmt(y.r)}</td><td>{b?.t && <b>{b.t}. </b>}{b?.b}</td></tr>; })}</tbody>
                  </table>
                </div>
              )}
              <p className="src">{ctx.sources}</p>
            </>
          ) : <p className="muted">{ctx.statsPending ? 'GitHub is still preparing the history numbers for this repo. Press Regenerate in a minute.' : 'No history numbers for this repo.'}</p>}
          {next('history')}
        </Sec>
        )}

        {tab === 'team' && (
<Sec id="team" title={<>Who keeps it <span className="pix">alive</span></>} lead="How concentrated the work is, who the long-term people are, and how busy the review queue is.">
          <div className="tm">
            <div className="dark"><div className="n">{fmt(tm.busAll)}</div><span>All-time bus factor: people who wrote half of all commits.</span></div>
            <div className="glass"><div className="n">{fmt(tm.busRecent)}</div><span>Bus factor since {tm.recentFrom}.</span></div>
            <div className="glass"><div className="n">{fmt(T.openPRs)}</div><span>Open PRs waiting. Small PRs with tests move faster.</span></div>
            <div className="glass"><div className="n">{fmt(T.gfi)}</div><span>Open good first issues{T.gfi ? '. Start there.' : '. Start with tests and docs instead.'}</span></div>
          </div>
          {tp.length > 0 && (
            <div className="ten">
              <h3>Tenure of the top {tp.length}</h3>
              <div className="tr th"><span>Person</span><span>Years active</span><span>Commits</span></div>
              {tp.map((p, i) => (
                <div className="tr" key={p.name + i}>
                  <span className="nm" title={p.name}>{p.name}</span>
                  <span className="bar">
                    {(() => {
                      // Guides made before the date fix can hold a 1970 commit, then a long break: start after the break.
                      const old = p.from < y0 && p.gap && p.gap[1] >= y0 - 1;
                      const from = old ? p.gap![1] + 1 : p.from, gap = old ? null : p.gap;
                      return <><i className={i === 0 ? 'ld' : ''} style={seg(from, p.to)} />{gap && <i className="gap" style={seg(gap[0], gap[1])} />}</>;
                    })()}
                  </span>
                  <span className="muted">{fmt(p.c)}</span>
                </div>
              ))}
              <div className="axis"><span>{y0}</span><span>{y1}</span></div>
              <p className="src">Ranked by commits. A bar shows how long someone has been active, not how much they wrote: it runs from their first to their last year with commits, and a break means no commits in those years.</p>
            </div>
          )}
          <div className="prs" id="prs">
            <div className="glass"><h3>Pull requests{rate != null ? ` · ${rate}% merged` : ''}</h3><div className="hb">{row('Merged', T.merged, mx, true)}{row('Closed, not merged', T.closedUnmerged, mx)}{row('Open', T.openPRs, mx)}</div></div>
            <div className="glass"><h3>Issues</h3><div className="hb">{row('Closed', T.closedIssues, mi)}{row('Open', T.openIssues, mi, true)}{row('Good first issue', T.gfi, mi)}{row('Help wanted', T.help, mi)}</div></div>
          </div>
          {next('team')}
        </Sec>
        )}

        {tab === 'tools' && (
          <Sec id="tools" title={<>Tools you'll <span className="pix">use</span></>}
            lead={<>What you'll have open while working on {name}: the languages, the build, CI, libraries and dev tools. Each one links to its official docs.</>}>
            <ToolsPage g={g} />
            {next('tools')}
          </Sec>
        )}

        {tab === 'topics' && (
          <section className="s" id="topics">
            {TP.length ? (
              <StudyPlan g={g} learned={prog.learned} onToggle={prog.toggleLearned} sub={sub} setSub={(s2) => go('topics', s2)} level={level} setLevel={setLevel} />
            ) : <Pending part="topics" parts={parts} />}
            {sub === '' && <p className="src">Written by AI from the repository. Hours are estimates. Open each resource before you commit time to it.</p>}
            {sub === '' && next('topics')}
          </section>
        )}

        {tab === 'start' && (
<Sec id="start" title={<>Start <span className="pix">here</span></>} lead={CK.length ? `Tick these off before your first pull request. ${ckDone} of ${CK.length} done.` : 'Tick these off before your first pull request.'}>
          {CK.length > 0 && ckDone === CK.length && (
            <div className="ready-note glass" role="status"><Head lvl={level || 3} size={40} /><p><b>You're ready for your first pull request.</b> Keep it small, link the issue, and expect a review conversation. That's normal.</p></div>
          )}
          <div className="ck">
            <div>
              {CK.length ? CK.map((c, i) => (
                <label key={i}>
                  <input type="checkbox" checked={!!checks[i]} onChange={(e) => { const v = { ...checks, [i]: e.target.checked }; setChecks(v); saveChecks(name, v); }} />
                  <span>{c}</span>
                </label>
              )) : <Pending part="core" parts={parts} />}
            </div>
            <div className="ex">
              <h3>Also worth knowing</h3>
              {EX.length ? EX.map((e, i) => <div key={i}><b>{e.t}.</b> {e.b}</div>) : <Pending part="core" parts={parts} />}
            </div>
          </div>
          {next('start')}
        </Sec>
        )}

        {tab === 'start' && <div className="ready">
          <div>
            <h2 className="pix">Ready, {level ? CREW[level - 1].n : 'Forky'}?</h2>
            <p>{CK.length ? CK.slice(0, 2).join(' · ') : 'Read the contributing rules, branch, add a test, open a small PR.'}</p>
          </div>
          <div className="cta-acts">
            <button className="btn" type="button" onClick={print}>Save as PDF</button>
            <button className="btn line" type="button" onClick={onAgain}>Try another repo</button>
          </div>
        </div>}
        <p className="gfoot">
          {meta?.demo
            ? 'Example guide. Numbers come from the real git history and GitHub search; the written parts were prepared by hand for this example.'
            : `Written by Groq${meta?.model ? ' (' + meta.model + ')' : ''} from GitHub data${when ? ' on ' + when : ''}. AI text can be wrong, so check facts and links against the repo before relying on them.`}
        </p>
      </main>
      </div>
    </div>
  );
}

function YourPath({ level, setLevel, mine, gap, name, repoLvl, issues, onIssues }: {
  level: number; setLevel: (n: number) => void; mine: Level | null;
  gap: number; name: string; repoLvl: number; issues: number; onIssues: () => void;
}) {
  if (!level) {
    return (
      <div className="path glass">
        <p><b>Which Pudgit are you?</b> Pick one and this guide will show your own first steps.</p>
        <div className="path-pick">{CREW.map((c, i) => <button key={c.n} type="button" onClick={() => setLevel(i + 1)} aria-label={`I'm ${c.n}, ${LVL[i + 1]}`}><Head lvl={i + 1} size={34} /><span>{c.n}</span></button>)}</div>
      </div>
    );
  }
  const me = CREW[level - 1];
  const fitText = gap <= 0 ? `Good fit: ${name} is within reach for ${me.n}.`
    : gap === 1 ? `A stretch, but doable. Start with these and grow into ${crew(repoLvl).n}'s work.`
    : `A big stretch. Start small with these and study the topics below first.`;
  return (
    <div className="path glass set">
      <div className="path-who"><Head lvl={level} size={56} /><div><b>Your path as {me.n}</b><small>{LVL[level]} · {fitText}</small></div></div>
      {mine ? (
        <div className="path-body">
          <div><h4>Start with</h4><ul>{(mine.tasks || []).map((t, i) => <li key={i}>{t}</li>)}</ul></div>
          <div><h4>Look in</h4>{(mine.where || []).map((w, i) => <code key={i}>{w}</code>)}</div>
        </div>
      ) : <p className="pend">Forky is writing your first steps…</p>}
      {issues > 0 && <button type="button" className="path-iss" onClick={onIssues}><b>{issues}</b> open issue{issues > 1 ? 's' : ''} on GitHub fit {me.n} right now <span aria-hidden="true">→</span></button>}
      <div className="path-switch" aria-label="Change your Pudgit">
        {CREW.map((c, i) => (
          <button key={c.n} type="button" className={level === i + 1 ? 'on' : ''} aria-pressed={level === i + 1} onClick={() => setLevel(i + 1)} title={`${c.n} · ${LVL[i + 1]}`}>
            <Head lvl={i + 1} size={26} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Reset button with an inline "are you sure" step instead of a browser dialog. */
function ResetProgress({ disabled, onReset }: { disabled: boolean; onReset: () => void }) {
  const [ask, setAsk] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { if (!ask) return; const t = setTimeout(() => setAsk(false), 6000); return () => clearTimeout(t); }, [ask]);
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(false), 2200); return () => clearTimeout(t); }, [done]);
  if (done) return <span className="reset-done" role="status">Progress reset</span>;
  if (ask) {
    return (
      <span className="reset-ask" role="group" aria-label="Confirm reset">
        <span>Reset all progress?</span>
        <button type="button" className="reset-yes" onClick={() => { onReset(); setAsk(false); setDone(true); }}>Yes, reset</button>
        <button type="button" className="reset-no" onClick={() => setAsk(false)}>Cancel</button>
      </span>
    );
  }
  return (
    <button type="button" className="reset-btn" disabled={disabled} onClick={() => setAsk(true)}
      title={disabled ? 'Nothing to reset yet' : 'Clear read chapters, learned topics and checklist ticks'}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></svg>
      Reset progress
    </button>
  );
}
