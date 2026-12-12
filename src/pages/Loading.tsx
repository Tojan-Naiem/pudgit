import type { StepKey, StepState } from '../types';
import { ForkyAntenna, Logo } from '../components/Pudgits';

export const STEPS: [StepKey, string][] = [
  ['gh', 'Reading the repository'],
  ['hist', 'Counting history and team'],
  ['core', 'Levels, skills and checklist'],
  ['arch', 'Architecture, setup and scalability'],
  ['topics', 'Study topics and resources'],
  ['years', 'Year-by-year history'],
];

type Props = { name: string; steps: Partial<Record<StepKey, StepState>>; fileTag: string; sub: string; onCancel: () => void };

export function Loading({ name, steps, fileTag, sub, onCancel }: Props) {
  const done = STEPS.filter(([k]) => ['done', 'err'].includes(steps[k]?.state || '')).length;
  const doing = STEPS.some(([k]) => steps[k]?.state === 'doing');
  const filled = Math.round((done / STEPS.length) * 12);
  return (
    <div id="loading">
      <header className="wrap top">
        <Logo onClick={onCancel} />
        <button className="btn sm line" type="button" onClick={onCancel}>Cancel</button>
      </header>
      <main className="wrap lgrid">
        <div className="dig" aria-hidden="true">
          <div className="blocks">
            {['ink', '', 'butter', '', '', 'apricot', 'ink', 'sage', 'sage', 'ink', '', 'ink'].map((c, i) => <i key={i} className={c} />)}
          </div>
          <div className="glass filetag">{fileTag}</div>
          <div className="digger">
            <div className="dfoot" />
            <div className="clay c-forky" style={{ borderRadius: '50% 50% 44% 44% / 52% 52% 48% 48%' }} />
            <div className="eye" style={{ left: 88, top: 86, width: 13, height: 18 }} />
            <div className="eye" style={{ right: 58, top: 86, width: 13, height: 18 }} />
            <div className="cheek" style={{ left: 72, top: 112, width: 24, height: 11 }} />
            <div className="cheek" style={{ right: 40, top: 112, width: 24, height: 11 }} />
            <ForkyAntenna style={{ left: 78, top: -56 }} />
            <div className="lens" /><div className="handle" />
          </div>
          <div className="dshadow" />
        </div>
        <div>
          <p className="l-kick">Digging into</p>
          <h1 className="pix l-title">{name}</h1>
          <p className="l-sub">{sub}</p>
          <div className="glass l-card">
            <ul className="lsteps" aria-live="polite">
              {STEPS.map(([k, label]) => (
                <li key={k} className={steps[k]?.state || ''}>
                  <span className="b" /><span>{label}</span><small>{steps[k]?.note}</small>
                </li>
              ))}
            </ul>
            <div className="cells" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => <i key={i} className={i < filled ? 'f' : i === filled && doing ? 'c' : ''} />)}
            </div>
          </div>
          <p className="l-note">Groq's free plan pauses between parts. Forky waits and carries on by himself.</p>
        </div>
      </main>
    </div>
  );
}
