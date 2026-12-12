import { useState } from 'react';
import type { GuideData, Tool } from '../types';
import { LVL, PHASES, TOOL_KINDS, iconUrl, safeUrl, studyPlan, toolsFor } from '../lib/util';
import { Mermaid } from './Mermaid';

/* The study plan chapter, broad to specific:
   1. the tools you'll touch, 2. the big subjects behind the code, 3. the topics, one row each,
   with the details (design, files, exercise) opened only when you want them. */

function Dots({ l }: { l: number }) {
  return <span className="meter sm" aria-label={`${LVL[l]}, ${l} of 4`}>{[1, 2, 3, 4].map((k) => <i key={k} className={k <= l ? 'f' : ''} />)}</span>;
}

function Logo({ name }: { name: string }) {
  const [bad, setBad] = useState(false);
  const src = iconUrl(name);
  if (bad || !src) return <span className="tl-ini" aria-hidden="true">{name.replace(/[^A-Za-z0-9+#]/g, '').slice(0, 2)}</span>;
  return <img src={src} alt="" width={26} height={26} loading="lazy" onError={() => setBad(true)} />;
}

function Tools({ tools }: { tools: Tool[] }) {
  const order = TOOL_KINDS.map((k) => k.k);
  const sorted = [...tools].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  const label = (k: Tool['kind']) => TOOL_KINDS.find((x) => x.k === k)?.one || k;
  return (
    <section className="sp-block" aria-labelledby="sp-tools">
      <h3 id="sp-tools" className="sp-h">Tools you'll use</h3>
      <p className="sp-sub">What you'll have open while working on this repo.</p>
      <ul className="tl-list">
        {sorted.map((t) => (
          <li key={t.name} className="tl glass">
            <span className="tl-logo"><Logo name={t.name} /></span>
            <span className="tl-txt"><span className={'tl-k k-' + t.kind.toLowerCase()}>{label(t.kind)}</span><b>{t.name}</b>{t.use && <small>{t.use}</small>}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function StudyPlan({ g, learned, onToggle }: { g: GuideData; learned: number[]; onToggle: (i: number) => void }) {
  const topics = g.ai.topics || [];
  const areas = g.ai.areas || [];
  const tools = toolsFor(g);
  const plan = studyPlan(topics);
  const ordered = plan.phases.flatMap((p) => p.list);
  const startHere = ordered.find((x) => !learned.includes(x.i))?.i;
  const [open, setOpen] = useState<number[]>([]);
  const isOpen = (i: number) => open.includes(i);
  const toggle = (i: number) => setOpen(isOpen(i) ? open.filter((x) => x !== i) : [...open, i]);
  const stepOf = (name: string) => ordered.find((x) => x.t.name.toLowerCase() === name.toLowerCase());
  const goTopic = (i: number) => {
    if (!isOpen(i)) setOpen([...open, i]);
    setTimeout(() => document.getElementById('topic-' + i)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };
  const doneN = learned.filter((i) => i < topics.length).length;

  return (
    <div className="sp">
      {tools.length > 0 && <Tools tools={tools} />}

      {areas.length > 0 && (
        <section className="sp-block" aria-labelledby="sp-areas">
          <h3 id="sp-areas" className="sp-h">The big subjects</h3>
          <p className="sp-sub">The fields behind this code. You don't need all of them on day one, but every topic below belongs to one.</p>
          <ul className="ar-list">
            {areas.map((a, k) => {
              const u = a.res && safeUrl(a.res.u);
              const covered = (a.topics || []).map(stepOf).filter(Boolean) as typeof ordered;
              return (
                <li key={k} className="ar glass">
                  <b className="ar-n">{a.name}</b>
                  <p>{a.why}</p>
                  {covered.length > 0 && (
                    <span className="ar-t">
                      {covered.map((x) => (
                        <button key={x.i} type="button" onClick={() => goTopic(x.i)} title={x.t.name}>
                          {String(x.step).padStart(2, '0')} · {x.t.name}
                        </button>
                      ))}
                    </span>
                  )}
                  {a.res && <span className="ar-r">{a.res.k || 'Read'}: {u ? <a href={u} target="_blank" rel="noopener">{a.res.t}</a> : a.res.t}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="sp-block" aria-labelledby="sp-topics">
        <div className="sp-th">
          <div>
            <h3 id="sp-topics" className="sp-h">Topics, step by step</h3>
            <p className="sp-sub">Learn them in this order. Open a topic when you're ready to study it.</p>
          </div>
          <span className="sp-sum">{doneN} of {plan.count} learned · about {plan.hours} h in total</span>
        </div>

        {plan.phases.map((p) => (
          <div key={p.n} className="tp-phase">
            <p className="tp-ph"><b>{PHASES[p.n - 1].t}</b> <span>{PHASES[p.n - 1].d}</span></p>
            <ol className="tp-list">
              {p.list.map(({ t, i, level, hours, step }) => {
                const done = learned.includes(i), o = isOpen(i);
                const what = t.what || t.explain.split(/(?<=\.)\s/)[0];
                return (
                  <li key={i} id={'topic-' + i} className={'tr2' + (done ? ' done' : '') + (o ? ' open' : '')}>
                    <div className="tr2-row">
                      <label className="tr2-tick" title={done ? 'Learned' : 'Mark as learned'}>
                        <input type="checkbox" checked={done} onChange={() => onToggle(i)} aria-label={`I've learned ${t.name}`} />
                        <span aria-hidden="true">{done ? '✓' : String(step).padStart(2, '0')}</span>
                      </label>
                      <button type="button" className="tr2-main" aria-expanded={o} aria-controls={'topic-d-' + i} onClick={() => toggle(i)}>
                        <span className="tr2-name">{t.name}{startHere === i && <em className="tr2-start">Start here</em>}</span>
                        <span className="tr2-what">{what}</span>
                      </button>
                      <span className="tr2-meta"><Dots l={level} /><small>{LVL[level]} · ~{hours} h</small></span>
                      <button type="button" className="tr2-chev" aria-hidden="true" tabIndex={-1} onClick={() => toggle(i)}>{o ? '−' : '+'}</button>
                    </div>

                    {o && (
                      <div className="tr2-d" id={'topic-d-' + i}>
                        {t.mermaid && (
                          <figure className="st-fig wide">
                            <figcaption>The design</figcaption>
                            <Mermaid code={t.mermaid} />
                          </figure>
                        )}
                        <div className={'tr2-cols' + (t.inRepo?.length ? '' : ' one')}>
                          <div>
                            <h4>In this repo</h4>
                            <p>{t.explain}</p>
                          </div>
                          {!!t.inRepo?.length && (
                            <div>
                              <h4>Read these files</h4>
                              <ul className="st-read">{t.inRepo.map((r, k) => <li key={k}><code>{r.p}</code><span>{r.r}</span></li>)}</ul>
                            </div>
                          )}
                        </div>
                        {t.pitfalls && <p className="tr2-pit"><b>Watch out:</b> {t.pitfalls}</p>}
                        {t.check && <div className="st-check"><b>Try this</b><p>{t.check}</p></div>}
                        <div className="tr2-f">
                          {!!t.res?.length && (
                            <ul className="st-res" aria-label="Resources">
                              {t.res.map((r, k) => {
                                const u = safeUrl(r.u);
                                return <li key={k}><span className="st-k">{r.k}</span>{u ? <a href={u} rel="noopener" target="_blank">{r.t}</a> : r.t}</li>;
                              })}
                            </ul>
                          )}
                          <button type="button" className="btn sm" onClick={() => { if (!done) onToggle(i); toggle(i); }}>
                            {done ? 'Close' : "I've learned this"}
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </section>
    </div>
  );
}
