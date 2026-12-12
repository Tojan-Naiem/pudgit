import { useState } from 'react';
import type { Area, GuideData, Tool } from '../types';
import { CREW, LVL, PHASES, TOOL_KINDS, iconUrl, safeUrl, studyPlan, toolDoc, toolsFor } from '../lib/util';
import { Head } from './Pudgits';
import { Mermaid } from './Mermaid';

/* Study plan, shaped by the reader's Pudgit.
   - Hub (s empty): the Pudgit's plan (or a picker), progress + Continue, tools,
     quick review / your focus / later, big subjects.
   - Topic page (s=t<i>): one lesson, with a tip from the Pudgit when it is above or below their level.
   - Subject page (s=a<k>): why the field matters, its topics and progress, where to learn it.
   Fit rule, from the level each topic already has: 2+ levels below = quick review,
   2+ levels above = later, otherwise = your focus. */
export type StudySub = string;
export const readStudySub = (): StudySub => {
  if (typeof window === 'undefined') return '';
  const s = new URLSearchParams(location.search).get('s') || '';
  return /^(t|a)\d+$/.test(s) ? s : '';
};
export type Fit = 'review' | 'focus' | 'later';
export const fitFor = (topicLevel: number, you: number): Fit =>
  !you ? 'focus' : topicLevel - you <= -2 ? 'review' : topicLevel - you >= 2 ? 'later' : 'focus';

const pad = (n: number) => String(n).padStart(2, '0');
const FIT_LABEL: Record<Fit, string> = { review: 'Quick review', focus: 'Your focus', later: 'Later, as you grow' };

function Dots({ l }: { l: number }) {
  return <span className="meter sm" aria-label={`${LVL[l]}, ${l} of 4`}>{[1, 2, 3, 4].map((k) => <i key={k} className={k <= l ? 'f' : ''} />)}</span>;
}

function Logo({ name }: { name: string }) {
  const [bad, setBad] = useState(false);
  const src = iconUrl(name);
  if (bad || !src) return <span className="tl-ini" aria-hidden="true">{name.replace(/[^A-Za-z0-9+#]/g, '').slice(0, 2)}</span>;
  return <img src={src} alt="" width={16} height={16} loading="lazy" onError={() => setBad(true)} />;
}

function ToolChip({ t }: { t: Tool }) {
  const doc = toolDoc(t);
  const inner = <><span className="tc-logo"><Logo name={t.name} /></span><span className="tc-n">{t.name}</span>{doc && <span className="tc-ext" aria-hidden="true">↗</span>}</>;
  return doc
    ? <a className="tc" href={doc} target="_blank" rel="noopener" title={(t.use ? t.use + '. ' : '') + 'Opens the official docs'}>{inner}</a>
    : <span className="tc" title={t.use}>{inner}</span>;
}

function Bar({ v, of }: { v: number; of: number }) {
  return <span className="sp-bar" aria-hidden="true"><i style={{ width: (of ? (v / of) * 100 : 0) + '%' }} /></span>;
}

/** The four heads, to change your Pudgit. */
function Switcher({ level, setLevel }: { level: number; setLevel: (n: number) => void }) {
  return (
    <div className="pg-switch" role="group" aria-label="Your Pudgit">
      {CREW.map((c, k) => (
        <button key={c.n} type="button" aria-pressed={level === k + 1} className={level === k + 1 ? 'on' : ''} onClick={() => setLevel(k + 1)} title={`${c.n} · ${LVL[k + 1]}`} aria-label={`${c.n}, ${LVL[k + 1]}`}>
          <Head lvl={k + 1} size={26} />
        </button>
      ))}
    </div>
  );
}

/** Everything the hub and the detail pages share, computed once for this Pudgit. */
export function usePlan(g: GuideData, learned: number[], you: number) {
  const topics = g.ai.topics || [];
  const areas: Area[] = g.ai.areas || [];
  const plan = studyPlan(topics);
  const ordered = plan.phases.flatMap((p) => p.list.map((x) => ({ ...x, phase: p.n, fit: fitFor(x.level, you) })));
  const isDone = (i: number) => learned.includes(i);
  const review = ordered.filter((x) => x.fit === 'review');
  // Focus: easiest first (then learning order), so each Pudgit starts where it's gentlest.
  const focus = ordered.filter((x) => x.fit === 'focus').sort((a, b) => (you ? a.level - b.level : 0) || a.step - b.step);
  const later = ordered.filter((x) => x.fit === 'later');
  const personal = [...review, ...focus, ...later];
  const next = focus.find((x) => !isDone(x.i)) || later.find((x) => !isDone(x.i)) || review.find((x) => !isDone(x.i));
  const doneIn = (list: typeof ordered) => list.filter((x) => isDone(x.i)).length;
  const hoursLeft = (list: typeof ordered) => list.filter((x) => !isDone(x.i)).reduce((h, x) => h + x.hours, 0);
  const topicsOf = (a: Area) => (a.topics || [])
    .map((n) => ordered.find((x) => x.t.name.toLowerCase() === n.toLowerCase()))
    .filter((x): x is typeof ordered[number] => !!x);
  const areasOf = (name: string) => areas.map((a, k) => ({ a, k })).filter(({ a }) => (a.topics || []).some((n) => n.toLowerCase() === name.toLowerCase()));
  return { topics, areas, plan, ordered, review, focus, later, personal, isDone, next, doneIn, hoursLeft, topicsOf, areasOf };
}

/** What the reader's Pudgit says at the top of the plan. */
function greeting(you: number, repo: string, P: ReturnType<typeof usePlan>) {
  const f = P.focus.length, r = P.review.length, l = P.later.length;
  if (f && P.doneIn(P.focus) === f) return l ? `You've finished your focus. Ready to stretch? The ${l} later topic${l > 1 ? 's are' : ' is'} next.` : 'You have worked through your whole plan. Time to pick an issue.';
  switch (you) {
    case 1: return `${repo} is big, so we'll learn only what a beginner needs to land a first fix.${l ? " The hard parts can wait until you're ready." : ''}`;
    case 2: return `You can already read the code. Work through your ${f} focus topics in order${l ? `; leave the last ${l} for later` : ''}.`;
    case 3: return `${r ? 'Skim the review, then dig' : 'Dig'} into the internals, where most real work in ${repo} happens.`;
    default: return `You know the foundations.${r ? ' Tick off the review in a few minutes, then go' : ' Go'} straight to where the hard bugs live.`;
  }
}

export function StudyPlan({ g, learned, onToggle, sub, setSub, level, setLevel }: {
  g: GuideData; learned: number[]; onToggle: (i: number) => void; sub: StudySub; setSub: (s: StudySub) => void;
  level: number; setLevel: (n: number) => void;
}) {
  const name = `${g.ctx.owner}/${g.ctx.repo}`;
  const P = usePlan(g, learned, level);
  const tools = toolsFor(g);
  const me = level ? CREW[level - 1] : null;
  const planName = me ? `${me.n}'s study plan` : 'Study plan';
  const topic = /^t\d+$/.test(sub) ? P.ordered.find((x) => 't' + x.i === sub) : undefined;
  const areaK = /^a\d+$/.test(sub) ? Number(sub.slice(1)) : -1;
  const area = areaK >= 0 ? P.areas[areaK] : undefined;
  const firstOpenFocus = P.focus.find((x) => !P.isDone(x.i));

  /* ---------------- topic page ---------------- */
  if (topic) {
    const { t, i, level: tl, hours, step } = topic;
    const k = P.personal.indexOf(topic), pv = P.personal[k - 1], nx = P.personal[k + 1];
    const done = P.isDone(i);
    const advance = () => { if (!done) onToggle(i); setSub(nx ? 't' + nx.i : ''); };
    const before = P.focus.filter((x) => !P.isDone(x.i)).slice(0, 2);
    return (
      <article className="tpg" aria-labelledby="tpg-h">
        <nav className="crumbs" aria-label="Breadcrumb">
          <button type="button" onClick={() => setSub('')}>{planName}</button><span aria-hidden="true">/</span>
          <span>{level ? FIT_LABEL[topic.fit] : PHASES[topic.phase - 1].t}</span><span aria-hidden="true">/</span>
          <span aria-current="page">Topic {step} of {P.plan.count}</span>
        </nav>
        <h2 id="tpg-h">{t.name}</h2>
        <p className="tpg-what">{t.what || t.explain.split(/(?<=\.)\s/)[0]}</p>
        <p className="tpg-meta">
          {level > 0 && topic.fit !== 'focus' && <span className={'fit-tag ' + topic.fit}>{topic.fit === 'later' ? 'Above your level' : 'Below your level'}</span>}
          <span><Dots l={tl} /> {LVL[tl]}</span><span>About {hours} h</span>
          {done && <span className="tpg-done">✓ Learned</span>}
          {P.areasOf(t.name).map(({ a, k: ak }) => <button key={ak} type="button" className="tpg-area" onClick={() => setSub('a' + ak)}>{a.name}</button>)}
        </p>

        {me && topic.fit === 'later' && (
          <aside className={'pg-tip lv' + level} aria-label={`${me.n}'s tip`}>
            <Head lvl={level} size={48} />
            <div>
              <b>{me.n}'s tip</b>
              <p>
                This one's a stretch for {me.n}.{' '}
                {before.length
                  ? <>Finish your focus first, especially {before.map((x, n) => <span key={x.i}>{n ? ' and ' : ''}<b>{x.t.name}</b></span>)}, and this page will make much more sense.</>
                  : <>Skim the design first, then read the files slowly.</>}
              </p>
              {firstOpenFocus && firstOpenFocus.i !== i && (
                <button type="button" className="btn sm" onClick={() => setSub('t' + firstOpenFocus.i)}>Back to my focus: {firstOpenFocus.t.name} <span aria-hidden="true">→</span></button>
              )}
            </div>
          </aside>
        )}
        {me && topic.fit === 'review' && !done && (
          <aside className={'pg-tip lv' + level} aria-label={`${me.n}'s tip`}>
            <Head lvl={level} size={48} />
            <div>
              <b>{me.n}'s tip</b>
              <p>You probably know this already. Skim the design; if nothing surprises you, mark it learned and move on.</p>
            </div>
          </aside>
        )}

        {t.mermaid && (
          <figure className="st-fig wide tpg-fig">
            <figcaption>The design</figcaption>
            <Mermaid code={t.mermaid} />
          </figure>
        )}
        <div className={'tr2-cols' + (t.inRepo?.length ? '' : ' one')}>
          <div className="tpg-sec"><h3>In this repo</h3><p>{t.explain}</p></div>
          {!!t.inRepo?.length && (
            <div className="tpg-sec">
              <h3>Read these files</h3>
              <ul className="st-read">{t.inRepo.map((r, n) => <li key={n}><code>{r.p}</code><span>{r.r}</span></li>)}</ul>
            </div>
          )}
        </div>
        {t.pitfalls && <p className="tr2-pit"><b>Watch out:</b> {t.pitfalls}</p>}
        {t.check && <div className="st-check"><b>Try this</b><p>{t.check}</p></div>}
        {!!t.res?.length && (
          <div className="tpg-sec"><h3>Go deeper</h3>
            <ul className="st-res">
              {t.res.map((r, n) => {
                const u = safeUrl(r.u);
                return <li key={n}><span className="st-k">{r.k}</span>{u ? <a href={u} rel="noopener" target="_blank">{r.t}</a> : r.t}</li>;
              })}
            </ul>
          </div>
        )}

        <nav className="tpg-nav" aria-label="Topic navigation">
          {pv ? <button type="button" className="prev" onClick={() => setSub('t' + pv.i)}><span aria-hidden="true">←</span> {pv.t.name}</button> : <button type="button" className="prev" onClick={() => setSub('')}><span aria-hidden="true">←</span> {planName}</button>}
          <span className="tpg-acts">
            {done && <button type="button" className="linkish" onClick={() => onToggle(i)}>Mark as not learned</button>}
            <button type="button" className="btn" onClick={advance}>
              {done ? (nx ? 'Next topic' : 'Back to the plan') : (nx ? 'Learned, next topic' : 'Learned, finish the plan')} <span aria-hidden="true">→</span>
            </button>
          </span>
        </nav>
        {nx && <p className="tpg-upnext">Up next: <b>{nx.t.name}</b>{level > 0 && nx.fit !== topic.fit ? ` · ${FIT_LABEL[nx.fit].toLowerCase()}` : ''}</p>}
      </article>
    );
  }

  /* ---------------- subject page ---------------- */
  if (area) {
    const list = P.topicsOf(area);
    const doneHere = P.doneIn(list);
    const u = area.res && safeUrl(area.res.u);
    const pv = P.areas[areaK - 1], nx = P.areas[areaK + 1];
    const firstOpen = list.find((x) => !P.isDone(x.i) && x.fit !== 'later') || list.find((x) => !P.isDone(x.i));
    return (
      <article className="sbj" aria-labelledby="sbj-h">
        <nav className="crumbs" aria-label="Breadcrumb">
          <button type="button" onClick={() => setSub('')}>{planName}</button><span aria-hidden="true">/</span>
          <span>Big subjects</span><span aria-hidden="true">/</span><span aria-current="page">{area.name}</span>
        </nav>
        <h2 id="sbj-h">{area.name}</h2>
        <p className="tpg-what">{area.why}</p>

        <div className="sbj-grid">
          <section className="sbj-main" aria-labelledby="sbj-t">
            <div className="sbj-th"><h3 id="sbj-t">In your plan</h3><span>{doneHere} of {list.length} learned</span></div>
            <Bar v={doneHere} of={list.length} />
            {list.length ? (
              <ol className="tp-list sbj-list">
                {list.map((x) => (
                  <li key={x.i} className={'tr2' + (P.isDone(x.i) ? ' done' : '') + (level && x.fit === 'later' ? ' dim' : '')}>
                    <button type="button" className="tr2-row tr2-link" onClick={() => setSub('t' + x.i)}>
                      <span className="tr2-num" aria-hidden="true">{P.isDone(x.i) ? '✓' : pad(x.step)}</span>
                      <span className="tr2-main"><span className="tr2-name">{x.t.name}</span><span className="tr2-what">{x.t.what || x.t.explain.split(/(?<=\.)\s/)[0]}</span></span>
                      <span className="tr2-meta"><small>{level ? FIT_LABEL[x.fit] : PHASES[x.phase - 1].t} · ~{x.hours} h</small></span>
                      <span className="tr2-go" aria-hidden="true">→</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : <p className="muted">No topic in this plan belongs only to this subject. It is background knowledge for the whole repo.</p>}
            {firstOpen && <button type="button" className="btn sbj-cta" onClick={() => setSub('t' + firstOpen.i)}>Study {firstOpen.t.name} <span aria-hidden="true">→</span></button>}
          </section>
          {area.res && (
            <aside className="sbj-res glass" aria-labelledby="sbj-r">
              <h3 id="sbj-r">Where to learn it</h3>
              <span className="st-k">{area.res.k || 'Read'}</span>
              <p>{u ? <a href={u} target="_blank" rel="noopener">{area.res.t}</a> : area.res.t}</p>
              <small>Start with the parts that match the topics on the left; you don't need the whole thing.</small>
            </aside>
          )}
        </div>
        <nav className="tpg-nav" aria-label="Subject navigation">
          {pv ? <button type="button" className="prev" onClick={() => setSub('a' + (areaK - 1))}><span aria-hidden="true">←</span> {pv.name}</button> : <button type="button" className="prev" onClick={() => setSub('')}><span aria-hidden="true">←</span> {planName}</button>}
          {nx ? <button type="button" className="prev" onClick={() => setSub('a' + (areaK + 1))}>{nx.name} <span aria-hidden="true">→</span></button> : <span />}
        </nav>
      </article>
    );
  }

  /* ---------------- hub ---------------- */
  const row = (x: typeof P.ordered[number], later = false) => {
    const done = P.isDone(x.i), isNext = P.next?.i === x.i;
    return (
      <li key={x.i} className={'tr2' + (done ? ' done' : '') + (isNext ? ' up' : '') + (later ? ' dim' : '')}>
        <button type="button" className="tr2-row tr2-link" onClick={() => setSub('t' + x.i)}>
          <span className="tr2-num" aria-hidden="true">{done ? '✓' : pad(x.step)}</span>
          <span className="tr2-main">
            <span className="tr2-name">{x.t.name}{isNext && <em className="tr2-start">Up next</em>}</span>
            {!later && <span className="tr2-what">{x.t.what || x.t.explain.split(/(?<=\.)\s/)[0]}</span>}
          </span>
          {later
            ? <span className="tr2-meta row-lv"><Head lvl={x.level} size={22} /><small>{CREW[x.level - 1]?.n}'s level · ~{x.hours} h</small></span>
            : <span className="tr2-meta"><Dots l={x.level} /><small>{LVL[x.level]} · ~{x.hours} h{done ? ' · learned' : ''}</small></span>}
          <span className="tr2-go" aria-hidden="true">→</span>
        </button>
      </li>
    );
  };
  const focusDone = P.doneIn(P.focus), allDone = P.plan.count > 0 && !P.next;
  const areasSorted = P.areas.map((a, k) => ({ a, k, list: P.topicsOf(a) }))
    .map((x) => ({ ...x, mine: !level || x.list.some((t) => t.fit === 'focus') }))
    .sort((a, b) => Number(b.mine) - Number(a.mine));

  return (
    <div className="sp">
      {me ? (
        <header className="pg-head">
          <Head lvl={level} size={76} />
          <div className="pg-say">
            <h2>{me.n}'s study <span className="pix">plan</span></h2>
            <p className="pg-bubble">{greeting(level, name, P)}</p>
          </div>
          <div className="pg-change"><span>Not you?</span><Switcher level={level} setLevel={setLevel} /></div>
        </header>
      ) : (
        <>
          <h2>Your study <span className="pix">plan</span></h2>
          <p className="lead">What to learn to contribute to {name}: the tools you'll use, the topics in order, and the big subjects behind them.</p>
          <section className="pg-pick glass" aria-labelledby="pg-pick-h">
            <h3 id="pg-pick-h">Pick your Pudgit to shape this plan</h3>
            <p>Your Pudgit decides where you start, what you can skip and what can wait. You can change it any time.</p>
            <div className="pg-cards">
              {CREW.map((c, k) => {
                const lv = k + 1;
                const cnt = (f: Fit) => P.ordered.filter((x) => fitFor(x.level, lv) === f).length;
                return (
                  <button key={c.n} type="button" className="pg-card" onClick={() => setLevel(lv)}>
                    <Head lvl={lv} size={56} />
                    <b>{c.n}</b><small>{LVL[lv]}</small>
                    <span>{cnt('focus')} to focus on{cnt('review') ? `, ${cnt('review')} quick review` : ''}{cnt('later') ? `, ${cnt('later')} for later` : ''}</span>
                  </button>
                );
              })}
            </div>
            <p className="pg-full">Not sure yet? The full plan for everyone is below.</p>
          </section>
        </>
      )}

      <div className="spo-hero glass">
        <div className="spo-prog">
          <b>{me ? `Your focus: ${focusDone} of ${P.focus.length} topics` : `${P.doneIn(P.ordered)} of ${P.plan.count} topics learned`}</b>
          <Bar v={me ? focusDone : P.doneIn(P.ordered)} of={me ? P.focus.length : P.plan.count} />
          <small>
            {allDone ? 'You have worked through the whole plan.'
              : me ? `About ${P.hoursLeft(P.focus)} hours${P.later.length ? ` · ${P.later.length} more later` : ''}${P.review.length ? ` · plus a quick review of ${P.review.length}` : ''}`
              : `About ${P.hoursLeft(P.ordered)} hours left`}
          </small>
        </div>
        {P.next ? (
          <button type="button" className="btn spo-cta" onClick={() => setSub('t' + P.next!.i)}>
            <span>{P.doneIn(P.ordered) ? 'Continue' : 'Start'} with {pad(P.next.step)} · {P.next.t.name}</span> <span aria-hidden="true">→</span>
          </button>
        ) : allDone ? <span className="spo-done">✓ All topics learned</span> : null}
      </div>

      {tools.length > 0 && (
        <section className="sp-block" aria-labelledby="sp-tools">
          <h3 id="sp-tools" className="sp-h">Tools you'll use</h3>
          <p className="sp-sub">What you'll have open while working on {name}. Each one opens its official docs.</p>
          <dl className="tc-table">
            {TOOL_KINDS.map((k) => ({ ...k, list: tools.filter((t) => t.kind === k.k) })).filter((k) => k.list.length).map((k) => (
              <div key={k.k} className="tc-line"><dt>{k.t}</dt><dd>{k.list.map((t) => <ToolChip key={t.name} t={t} />)}</dd></div>
            ))}
          </dl>
        </section>
      )}

      {me ? (
        <>
          {P.review.length > 0 && (
            <section className="sp-block" aria-labelledby="sp-review">
              <div className="sp-hrow">
                <h3 id="sp-review" className="sp-h sm">Quick review</h3>
                {P.doneIn(P.review) < P.review.length && (
                  <button type="button" className="btn sm line" onClick={() => P.review.filter((x) => !P.isDone(x.i)).forEach((x) => onToggle(x.i))}>
                    I know {P.review.length === 1 ? 'it' : P.review.length === 2 ? 'both' : `all ${P.review.length}`}
                  </button>
                )}
              </div>
              <p className="sp-sub">Below your level. Tick what you already know; open one only if it's rusty.</p>
              <ul className="rv-list">
                {P.review.map((x) => (
                  <li key={x.i} className={P.isDone(x.i) ? 'done' : ''}>
                    <label><input type="checkbox" checked={P.isDone(x.i)} onChange={() => onToggle(x.i)} /><span>{pad(x.step)} · {x.t.name}</span></label>
                    <button type="button" className="rv-open" onClick={() => setSub('t' + x.i)} aria-label={`Open ${x.t.name}`}>Open</button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="sp-block" aria-labelledby="sp-focus">
            <div className="sp-hrow">
              <h3 id="sp-focus" className="sp-h">Your focus</h3>
              <span className="sp-hmeta">{P.focus.length} topics · ~{P.focus.reduce((h, x) => h + x.hours, 0)} h</span>
            </div>
            <p className="sp-sub">{level <= 2 ? 'Easiest first.' : 'In learning order.'} This is the part of the plan written for {me.n}.</p>
            {P.focus.length ? <ol className="tp-list">{P.focus.map((x) => row(x))}</ol> : <p className="muted">Nothing at your level here. Try the quick review or the later topics.</p>}
          </section>

          {P.later.length > 0 && (
            <section className="sp-block" aria-labelledby="sp-later">
              <div className="sp-hrow">
                <h3 id="sp-later" className="sp-h sm">Later, as you grow</h3>
                <span className="sp-hmeta">{P.later.length} topics · ~{P.later.reduce((h, x) => h + x.hours, 0)} h</span>
              </div>
              <p className="sp-sub">These need a higher level than {me.n}'s. Peek any time; they'll make more sense after your focus.</p>
              <ol className="tp-list later">{P.later.map((x) => row(x, true))}</ol>
            </section>
          )}
        </>
      ) : (
        <section className="sp-block" aria-labelledby="sp-path">
          <h3 id="sp-path" className="sp-h">The full path</h3>
          <p className="sp-sub">Every topic, in learning order. Pick your Pudgit above to see which ones matter for you.</p>
          {P.plan.phases.map((p) => {
            const list = P.ordered.filter((x) => x.phase === p.n);
            return (
              <div key={p.n} className="tp-phase">
                <div className="tp-ph"><b>Phase {p.n} · {PHASES[p.n - 1].t}</b><span>{PHASES[p.n - 1].d}</span><small>{P.doneIn(list)} of {list.length} · ~{p.hours} h</small></div>
                <ol className="tp-list">{list.map((x) => row(x))}</ol>
              </div>
            );
          })}
        </section>
      )}

      {P.areas.length > 0 && (
        <section className="sp-block" aria-labelledby="sp-areas">
          <h3 id="sp-areas" className="sp-h">Big subjects</h3>
          <p className="sp-sub">{me ? 'The ones behind your focus come first.' : 'The fields behind the topics. Open one when you want the bigger picture or a topic feels hard.'}</p>
          <ul className="ar-list">
            {areasSorted.map(({ a, k, list, mine }) => (
              <li key={k}>
                <button type="button" className={'ar glass' + (me && !mine ? ' dim' : '') + (me && mine ? ' mine' : '')} onClick={() => setSub('a' + k)}>
                  {me && mine && <span className="ar-tag">For your focus</span>}
                  <b className="ar-n">{a.name}</b>
                  <span className="ar-why">{a.why}</span>
                  <span className="ar-f"><span>{list.length} topic{list.length === 1 ? '' : 's'}{list.length ? ` · ${P.doneIn(list)} learned` : ''}</span><span aria-hidden="true">→</span></span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
