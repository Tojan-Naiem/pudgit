import { useState } from 'react';
import type { GuideData, Tool } from '../types';
import { LVL, PHASES, TOOL_KINDS, iconUrl, safeUrl, studyPlan, toolDoc, toolsFor } from '../lib/util';
import { Mermaid } from './Mermaid';

/* The study plan chapter has sub-pages, so nothing is crammed onto one page:
   'topics' (the list, default), 't<i>' (one topic), 'subjects', 'tools'. */
export type StudySub = string;
export const readStudySub = (): StudySub => {
  if (typeof window === 'undefined') return 'topics';
  const s = new URLSearchParams(location.search).get('s') || '';
  return /^(topics|subjects|tools|t\d+)$/.test(s) ? s : 'topics';
};

function Dots({ l }: { l: number }) {
  return <span className="meter sm" aria-label={`${LVL[l]}, ${l} of 4`}>{[1, 2, 3, 4].map((k) => <i key={k} className={k <= l ? 'f' : ''} />)}</span>;
}

function Logo({ name, size = 18 }: { name: string; size?: number }) {
  const [bad, setBad] = useState(false);
  const src = iconUrl(name);
  if (bad || !src) return <span className="tl-ini" aria-hidden="true">{name.replace(/[^A-Za-z0-9+#]/g, '').slice(0, 2)}</span>;
  return <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setBad(true)} />;
}

function ToolChip({ t }: { t: Tool }) {
  const doc = toolDoc(t);
  const inner = <><span className="tc-logo"><Logo name={t.name} /></span><span className="tc-n">{t.name}</span>{doc && <span className="tc-ext" aria-hidden="true">↗</span>}</>;
  return doc
    ? <a className="tc" href={doc} target="_blank" rel="noopener" title={(t.use ? t.use + ' · ' : '') + 'Official docs'}>{inner}</a>
    : <span className="tc" title={t.use}>{inner}</span>;
}

export function StudyPlan({ g, learned, onToggle, sub, setSub }: {
  g: GuideData; learned: number[]; onToggle: (i: number) => void; sub: StudySub; setSub: (s: StudySub) => void;
}) {
  const name = `${g.ctx.owner}/${g.ctx.repo}`;
  const topics = g.ai.topics || [];
  const areas = g.ai.areas || [];
  const tools = toolsFor(g);
  const plan = studyPlan(topics);
  const ordered = plan.phases.flatMap((p) => p.list.map((x) => ({ ...x, phase: p.n })));
  const startHere = ordered.find((x) => !learned.includes(x.i))?.i;
  const doneN = learned.filter((i) => i < topics.length).length;
  const byName = (n: string) => ordered.find((x) => x.t.name.toLowerCase() === n.toLowerCase());
  const areasOf = (topicName: string) => areas.filter((a) => (a.topics || []).some((n) => n.toLowerCase() === topicName.toLowerCase()));
  const pad = (n: number) => String(n).padStart(2, '0');

  const tabs: { id: string; t: string; n: number }[] = [
    { id: 'topics', t: 'Topics', n: topics.length },
    { id: 'subjects', t: 'Big subjects', n: areas.length },
    { id: 'tools', t: 'Tools', n: tools.length },
  ];
  const onTopic = /^t\d+$/.test(sub);
  const current = onTopic ? ordered.find((x) => 't' + x.i === sub) : undefined;
  const activeTab = onTopic ? 'topics' : sub;

  return (
    <div className="sp">
      <div className="sp-tabs" role="tablist" aria-label="Study plan sections">
        {tabs.filter((x) => x.n > 0).map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={activeTab === x.id} className={activeTab === x.id ? 'on' : ''} onClick={() => setSub(x.id)}>
            {x.t} <span>{x.n}</span>
          </button>
        ))}
        <span className="sp-sum">{doneN} of {plan.count} topics learned · about {plan.hours} h</span>
      </div>

      {/* ---------- one topic ---------- */}
      {current && (() => {
        const { t, i, level, hours, step, phase } = current;
        const k = ordered.indexOf(current), pv = ordered[k - 1], nx = ordered[k + 1];
        const done = learned.includes(i);
        return (
          <article className="tpg" aria-labelledby="tpg-h">
            <button type="button" className="tpg-back" onClick={() => setSub('topics')}><span aria-hidden="true">←</span> All topics</button>
            <p className="tpg-k">Topic {step} of {plan.count} · {PHASES[phase - 1].t} · {LVL[level]} · about {hours} h</p>
            <h2 id="tpg-h">{t.name}</h2>
            <p className="tpg-what">{t.what || t.explain.split(/(?<=\.)\s/)[0]}</p>
            {areasOf(t.name).length > 0 && (
              <p className="tpg-areas">{areasOf(t.name).map((a) => <button key={a.name} type="button" onClick={() => setSub('subjects')}>{a.name}</button>)}</p>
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
              <ul className="st-res tpg-res" aria-label="Resources">
                {t.res.map((r, n) => {
                  const u = safeUrl(r.u);
                  return <li key={n}><span className="st-k">{r.k}</span>{u ? <a href={u} rel="noopener" target="_blank">{r.t}</a> : r.t}</li>;
                })}
              </ul>
            )}
            <nav className="tpg-nav" aria-label="Topic navigation">
              {pv ? <button type="button" className="prev" onClick={() => setSub('t' + pv.i)}><span aria-hidden="true">←</span> {pv.t.name}</button> : <span />}
              <button type="button" className={'btn sm' + (done ? ' line' : '')} aria-pressed={done} onClick={() => onToggle(i)}>{done ? '✓ Learned' : "I've learned this"}</button>
              {nx ? <button type="button" className="nx" onClick={() => setSub('t' + nx.i)}>Next: {nx.t.name} <span aria-hidden="true">→</span></button>
                : <button type="button" className="nx" onClick={() => setSub('topics')}>Back to all topics</button>}
            </nav>
          </article>
        );
      })()}

      {/* ---------- topic list ---------- */}
      {(sub === 'topics' || (onTopic && !current)) && (
        <div>
          <p className="sp-sub">Learn them in this order. Open a topic to study it on its own page.</p>
          {plan.phases.map((p) => (
            <div key={p.n} className="tp-phase">
              <p className="tp-ph"><b>{PHASES[p.n - 1].t}</b> <span>{PHASES[p.n - 1].d}</span></p>
              <ol className="tp-list">
                {p.list.map(({ t, i, level, hours, step }) => {
                  const done = learned.includes(i);
                  return (
                    <li key={i} className={'tr2' + (done ? ' done' : '')}>
                      <div className="tr2-row">
                        <label className="tr2-tick" title={done ? 'Learned' : 'Mark as learned'}>
                          <input type="checkbox" checked={done} onChange={() => onToggle(i)} aria-label={`I've learned ${t.name}`} />
                          <span aria-hidden="true">{done ? '✓' : pad(step)}</span>
                        </label>
                        <button type="button" className="tr2-main" onClick={() => setSub('t' + i)}>
                          <span className="tr2-name">{t.name}{startHere === i && <em className="tr2-start">Start here</em>}</span>
                          <span className="tr2-what">{t.what || t.explain.split(/(?<=\.)\s/)[0]}</span>
                        </button>
                        <span className="tr2-meta"><Dots l={level} /><small>{LVL[level]} · ~{hours} h</small></span>
                        <button type="button" className="tr2-chev" aria-label={`Open ${t.name}`} onClick={() => setSub('t' + i)}>→</button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}

      {/* ---------- big subjects ---------- */}
      {sub === 'subjects' && (
        <div>
          <p className="sp-sub">The fields behind {name}. You don't need all of them on day one; go deeper here when a topic feels hard.</p>
          <ul className="ar-list">
            {areas.map((a, k) => {
              const u = a.res && safeUrl(a.res.u);
              const covered = (a.topics || []).map(byName).filter(Boolean) as typeof ordered;
              return (
                <li key={k} className="ar glass">
                  <b className="ar-n">{a.name}</b>
                  <p>{a.why}</p>
                  {covered.length > 0 && (
                    <span className="ar-t">
                      {covered.map((x) => <button key={x.i} type="button" onClick={() => setSub('t' + x.i)}>{pad(x.step)} · {x.t.name}</button>)}
                    </span>
                  )}
                  {a.res && <span className="ar-r">{a.res.k || 'Read'}: {u ? <a href={u} target="_blank" rel="noopener">{a.res.t}</a> : a.res.t}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* ---------- tools ---------- */}
      {sub === 'tools' && (
        <div>
          <p className="sp-sub">What you'll have open while working on {name}. Each one links to its official docs.</p>
          {TOOL_KINDS.map((k) => ({ ...k, list: tools.filter((t) => t.kind === k.k) })).filter((k) => k.list.length).map((k) => (
            <div key={k.k} className="tc-group">
              <h3>{k.t}</h3>
              <div className="tc-row">{k.list.map((t) => <ToolChip key={t.name} t={t} />)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
