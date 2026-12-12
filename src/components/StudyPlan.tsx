import { useState } from 'react';
import type { Area, GuideData, Tool } from '../types';
import { LVL, PHASES, TOOL_KINDS, iconUrl, safeUrl, studyPlan, toolDoc, toolsFor } from '../lib/util';
import { Mermaid } from './Mermaid';

/* Study plan information architecture
   - Hub (s empty): progress + Continue, tools, the path of topics, big subjects.
   - Topic page (s=t<i>): one lesson, with "Learned, next" to move through the path.
   - Subject page (s=a<k>): why the field matters here, its topics and progress, where to learn it.
   Tools stay on the hub: they are small and should always be visible. */
export type StudySub = string;
export const readStudySub = (): StudySub => {
  if (typeof window === 'undefined') return '';
  const s = new URLSearchParams(location.search).get('s') || '';
  return /^(t|a)\d+$/.test(s) ? s : '';
};

const pad = (n: number) => String(n).padStart(2, '0');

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

/** Everything the hub and the detail pages share, computed once. */
export function usePlan(g: GuideData, learned: number[]) {
  const topics = g.ai.topics || [];
  const areas: Area[] = g.ai.areas || [];
  const plan = studyPlan(topics);
  const ordered = plan.phases.flatMap((p) => p.list.map((x) => ({ ...x, phase: p.n })));
  const isDone = (i: number) => learned.includes(i);
  const next = ordered.find((x) => !isDone(x.i));
  const doneN = ordered.filter((x) => isDone(x.i)).length;
  const hoursLeft = ordered.filter((x) => !isDone(x.i)).reduce((h, x) => h + x.hours, 0);
  const topicsOf = (a: Area) => (a.topics || [])
    .map((n) => ordered.find((x) => x.t.name.toLowerCase() === n.toLowerCase()))
    .filter((x): x is typeof ordered[number] => !!x);
  const areasOf = (name: string) => areas.map((a, k) => ({ a, k })).filter(({ a }) => (a.topics || []).some((n) => n.toLowerCase() === name.toLowerCase()));
  return { topics, areas, plan, ordered, isDone, next, doneN, hoursLeft, topicsOf, areasOf };
}

export function StudyPlan({ g, learned, onToggle, sub, setSub }: {
  g: GuideData; learned: number[]; onToggle: (i: number) => void; sub: StudySub; setSub: (s: StudySub) => void;
}) {
  const name = `${g.ctx.owner}/${g.ctx.repo}`;
  const P = usePlan(g, learned);
  const tools = toolsFor(g);
  const topic = /^t\d+$/.test(sub) ? P.ordered.find((x) => 't' + x.i === sub) : undefined;
  const areaK = /^a\d+$/.test(sub) ? Number(sub.slice(1)) : -1;
  const area = areaK >= 0 ? P.areas[areaK] : undefined;

  /* ---------------- topic page ---------------- */
  if (topic) {
    const { t, i, level, hours, step, phase } = topic;
    const k = P.ordered.indexOf(topic), pv = P.ordered[k - 1], nx = P.ordered[k + 1];
    const done = P.isDone(i);
    const advance = () => { if (!done) onToggle(i); setSub(nx ? 't' + nx.i : ''); };
    return (
      <article className="tpg" aria-labelledby="tpg-h">
        <nav className="crumbs" aria-label="Breadcrumb">
          <button type="button" onClick={() => setSub('')}>Study plan</button><span aria-hidden="true">/</span>
          <span>{PHASES[phase - 1].t}</span><span aria-hidden="true">/</span>
          <span aria-current="page">Topic {step} of {P.plan.count}</span>
        </nav>
        <h2 id="tpg-h">{t.name}</h2>
        <p className="tpg-what">{t.what || t.explain.split(/(?<=\.)\s/)[0]}</p>
        <p className="tpg-meta">
          <span><Dots l={level} /> {LVL[level]}</span><span>About {hours} h</span>
          {done && <span className="tpg-done">✓ Learned</span>}
          {P.areasOf(t.name).map(({ a, k: ak }) => <button key={ak} type="button" className="tpg-area" onClick={() => setSub('a' + ak)}>{a.name}</button>)}
        </p>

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
          {pv ? <button type="button" className="prev" onClick={() => setSub('t' + pv.i)}><span aria-hidden="true">←</span> {pv.t.name}</button> : <button type="button" className="prev" onClick={() => setSub('')}><span aria-hidden="true">←</span> Study plan</button>}
          <span className="tpg-acts">
            {done && <button type="button" className="linkish" onClick={() => onToggle(i)}>Mark as not learned</button>}
            <button type="button" className="btn" onClick={advance}>
              {done ? (nx ? 'Next topic' : 'Back to the plan') : (nx ? 'Learned, next topic' : 'Learned, finish the plan')} <span aria-hidden="true">→</span>
            </button>
          </span>
        </nav>
        {nx && <p className="tpg-upnext">Up next: <b>{nx.t.name}</b></p>}
      </article>
    );
  }

  /* ---------------- subject page ---------------- */
  if (area) {
    const list = P.topicsOf(area);
    const doneHere = list.filter((x) => P.isDone(x.i)).length;
    const u = area.res && safeUrl(area.res.u);
    const pv = P.areas[areaK - 1], nx = P.areas[areaK + 1];
    const firstOpen = list.find((x) => !P.isDone(x.i));
    return (
      <article className="sbj" aria-labelledby="sbj-h">
        <nav className="crumbs" aria-label="Breadcrumb">
          <button type="button" onClick={() => setSub('')}>Study plan</button><span aria-hidden="true">/</span>
          <span>Big subjects</span><span aria-hidden="true">/</span><span aria-current="page">{area.name}</span>
        </nav>
        <h2 id="sbj-h">{area.name}</h2>
        <p className="tpg-what">{area.why}</p>

        <div className="sbj-grid">
          <section className="sbj-main" aria-labelledby="sbj-t">
            <div className="sbj-th">
              <h3 id="sbj-t">In your plan</h3>
              <span>{doneHere} of {list.length} learned</span>
            </div>
            <Bar v={doneHere} of={list.length} />
            {list.length ? (
              <ol className="tp-list sbj-list">
                {list.map((x) => (
                  <li key={x.i} className={'tr2' + (P.isDone(x.i) ? ' done' : '')}>
                    <button type="button" className="tr2-row tr2-link" onClick={() => setSub('t' + x.i)}>
                      <span className="tr2-num" aria-hidden="true">{P.isDone(x.i) ? '✓' : pad(x.step)}</span>
                      <span className="tr2-main"><span className="tr2-name">{x.t.name}</span><span className="tr2-what">{x.t.what || x.t.explain.split(/(?<=\.)\s/)[0]}</span></span>
                      <span className="tr2-meta"><small>{PHASES[x.phase - 1].t} · ~{x.hours} h</small></span>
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
          {pv ? <button type="button" className="prev" onClick={() => setSub('a' + (areaK - 1))}><span aria-hidden="true">←</span> {pv.name}</button> : <button type="button" className="prev" onClick={() => setSub('')}><span aria-hidden="true">←</span> Study plan</button>}
          {nx ? <button type="button" className="prev" onClick={() => setSub('a' + (areaK + 1))}>{nx.name} <span aria-hidden="true">→</span></button> : <span />}
        </nav>
      </article>
    );
  }

  /* ---------------- hub ---------------- */
  const allDone = P.plan.count > 0 && !P.next;
  return (
    <div className="sp">
      <div className="spo-hero glass">
        <div className="spo-prog">
          <b>{P.doneN} of {P.plan.count} topics learned</b>
          <Bar v={P.doneN} of={P.plan.count} />
          <small>{allDone ? 'You have worked through the whole plan.' : `About ${P.hoursLeft} hours left`}</small>
        </div>
        {P.next ? (
          <button type="button" className="btn spo-cta" onClick={() => setSub('t' + P.next!.i)}>
            <span>{P.doneN ? 'Continue' : 'Start'} with {pad(P.next.step)} · {P.next.t.name}</span> <span aria-hidden="true">→</span>
          </button>
        ) : allDone ? <span className="spo-done">✓ All topics learned</span> : null}
      </div>

      {tools.length > 0 && (
        <section className="sp-block" aria-labelledby="sp-tools">
          <h3 id="sp-tools" className="sp-h">Tools you'll use</h3>
          <p className="sp-sub">What you'll have open while working on {name}. Each one opens its official docs.</p>
          <dl className="tc-table">
            {TOOL_KINDS.map((k) => ({ ...k, list: tools.filter((t) => t.kind === k.k) })).filter((k) => k.list.length).map((k) => (
              <div key={k.k} className="tc-line">
                <dt>{k.t}</dt>
                <dd>{k.list.map((t) => <ToolChip key={t.name} t={t} />)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="sp-block" aria-labelledby="sp-path">
        <h3 id="sp-path" className="sp-h">Your path</h3>
        <p className="sp-sub">The topics to learn, in order. Each one opens as its own lesson.</p>
        {P.plan.phases.map((p) => {
          const dn = p.list.filter((x) => P.isDone(x.i)).length;
          return (
            <div key={p.n} className="tp-phase">
              <div className="tp-ph">
                <b>Phase {p.n} · {PHASES[p.n - 1].t}</b>
                <span>{PHASES[p.n - 1].d}</span>
                <small>{dn} of {p.list.length} · ~{p.hours} h</small>
              </div>
              <ol className="tp-list">
                {p.list.map(({ t, i, level, hours, step }) => {
                  const done = P.isDone(i), isNext = P.next?.i === i;
                  return (
                    <li key={i} className={'tr2' + (done ? ' done' : '') + (isNext ? ' up' : '')}>
                      <button type="button" className="tr2-row tr2-link" onClick={() => setSub('t' + i)}>
                        <span className="tr2-num" aria-hidden="true">{done ? '✓' : pad(step)}</span>
                        <span className="tr2-main">
                          <span className="tr2-name">{t.name}{isNext && <em className="tr2-start">Up next</em>}</span>
                          <span className="tr2-what">{t.what || t.explain.split(/(?<=\.)\s/)[0]}</span>
                        </span>
                        <span className="tr2-meta"><Dots l={level} /><small>{LVL[level]} · ~{hours} h{done ? ' · learned' : ''}</small></span>
                        <span className="tr2-go" aria-hidden="true">→</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </section>

      {P.areas.length > 0 && (
        <section className="sp-block" aria-labelledby="sp-areas">
          <h3 id="sp-areas" className="sp-h">Big subjects</h3>
          <p className="sp-sub">The fields behind the topics. Open one when you want the bigger picture or a topic feels hard.</p>
          <ul className="ar-list">
            {P.areas.map((a, k) => {
              const list = P.topicsOf(a), dn = list.filter((x) => P.isDone(x.i)).length;
              return (
                <li key={k}>
                  <button type="button" className="ar glass" onClick={() => setSub('a' + k)}>
                    <b className="ar-n">{a.name}</b>
                    <span className="ar-why">{a.why}</span>
                    <span className="ar-f"><span>{list.length} topic{list.length === 1 ? '' : 's'}{list.length ? ` · ${dn} learned` : ''}</span><span aria-hidden="true">→</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
