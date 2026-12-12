import type { Topic } from '../types';
import { LVL, safeUrl, studyPlan } from '../lib/util';
import { Mermaid } from './Mermaid';

function Meter({ l }: { l: number }) {
  return (
    <span className="meter" style={{ width: 64 }} aria-label={`${l} of 4`}>
      {[1, 2, 3, 4].map((k) => <i key={k} className={(k <= l ? 'f' : '') + (k === l ? ' t' : '')} />)}
    </span>
  );
}

/** The study plan: a map of the phases, then one card per topic with its design diagram. */
export function StudyPlan({ topics, repo, learned, onToggle }: {
  topics: Topic[]; repo: string; learned: number[]; onToggle: (i: number) => void;
}) {
  const plan = studyPlan(topics);
  const jump = (i: number) => document.getElementById('topic-' + i)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="sp">
      <nav className="sp-map glass" aria-label="Study plan overview">
        <div className="sp-map-head">
          <b>{plan.count} topics · {plan.phases.length} phases · about {plan.hours} hours</b>
          <span>{learned.filter((i) => i < topics.length).length} of {plan.count} learned</span>
        </div>
        <ol className="sp-phases">
          {plan.phases.map((p) => (
            <li key={p.n}>
              <span className="sp-pn">Phase {p.n} · {p.t}</span>
              <span className="sp-ph-h">~{p.hours} h</span>
              <span className="sp-chips">
                {p.list.map((x) => (
                  <button key={x.i} type="button" className={learned.includes(x.i) ? 'done' : ''} onClick={() => jump(x.i)} title={x.t.name}>
                    <b>{String(x.step).padStart(2, '0')}</b><span>{x.t.name}</span>
                  </button>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </nav>

      {plan.phases.map((p) => (
        <section key={p.n} className="sp-phase" aria-labelledby={'phase-' + p.n}>
          <header className="sp-phase-h">
            <span className="sp-badge pix">P{p.n}</span>
            <div><h3 id={'phase-' + p.n}>{p.t}</h3><p>{p.d} About {p.hours} hours.</p></div>
          </header>

          {p.list.map(({ t, i, level, hours, step }) => {
            const done = learned.includes(i);
            return (
              <article key={i} id={'topic-' + i} className={'st glass' + (done ? ' learned' : '')}>
                <header className="st-h">
                  <span className="st-num pix">{String(step).padStart(2, '0')}</span>
                  <div className="st-title">
                    <h3>{t.name}</h3>
                    <span className="st-meta"><Meter l={level} /> {LVL[level]} · about {hours} h</span>
                  </div>
                </header>
                {t.why && <p className="st-why">{t.why}</p>}

                {t.mermaid && (
                  <figure className="st-fig wide">
                    <figcaption>The design</figcaption>
                    <Mermaid code={t.mermaid} />
                  </figure>
                )}

                <div className="st-grid">
                  <div className="st-text">
                    <h4>How it works</h4>
                    <p>{t.explain}</p>
                  </div>
                  <div className="st-text">
                    {!!t.inRepo?.length && (
                      <>
                        <h4>Where to read it in {repo}</h4>
                        <ul className="st-read">{t.inRepo.map((r, k) => <li key={k}><code>{r.p}</code><span>{r.r}</span></li>)}</ul>
                      </>
                    )}
                    {t.pitfalls && (<><h4>Watch out</h4><p className="st-pit">{t.pitfalls}</p></>)}
                  </div>
                </div>

                {t.check && <div className="st-check"><b>Check yourself</b><p>{t.check}</p></div>}

                <footer className="st-f">
                  {!!t.res?.length && (
                    <ul className="st-res" aria-label="Resources">
                      {t.res.map((r, k) => {
                        const u = safeUrl(r.u);
                        return <li key={k}><span className="st-k">{r.k}</span>{u ? <a href={u} rel="noopener" target="_blank">{r.t}</a> : r.t}</li>;
                      })}
                    </ul>
                  )}
                  <label className="learn"><input type="checkbox" checked={done} onChange={() => onToggle(i)} /><span>I've learned this</span></label>
                </footer>
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}
