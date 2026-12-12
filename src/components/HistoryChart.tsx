import { useEffect, useRef, useState } from 'react';
import type { AI, Year } from '../types';
import { fmt } from '../lib/util';

/** Scroll story: year articles on the left, a sticky chart that fills in as each year passes. */
export function HistoryStory({ years, briefs }: { years: Year[]; briefs: AI['years'] }) {
  const [active, setActive] = useState(years[0]?.y);
  const [size, setSize] = useState({ w: 600, h: 300 });
  const svgRef = useRef<SVGSVGElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const byYear = Object.fromEntries((briefs || []).map((b) => [b.y, b]));

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth || 600, h: el.clientHeight || 300 }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const arts = listRef.current ? [...listRef.current.querySelectorAll('article')] : [];
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.y)); }),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    arts.forEach((a) => io.observe(a));
    return () => io.disconnect();
  }, [years]);

  const ai = Math.max(0, years.findIndex((y) => y.y === active));
  const upto = years.slice(0, ai + 1);
  const { w: W, h: H } = size;
  const pl = 36, pr = 6, pt = 10, pb = 24, iw = W - pl - pr, ih = H - pt - pb;
  const mc = Math.max(...years.map((y) => y.c), 1), ma = Math.max(...years.map((y) => y.a), 1), bw = iw / years.length;
  const line = upto.map((y, i) => `${pl + i * bw + bw / 2},${pt + ih - (y.a / ma) * ih}`).join(' ');

  return (
    <div className="hs">
      <div className="yrs" ref={listRef}>
        {years.map((y) => {
          const b = byYear[y.y];
          return (
            <article key={y.y} data-y={y.y} className={y.y === active ? 'on' : ''}>
              <div className="yn">{y.y}</div>
              {b?.t && <h3>{b.t}</h3>}
              <div className="yfacts">
                <span><b>{fmt(y.c)}</b> commits</span><span><b>{fmt(y.a)}</b> people</span>
                <span><b>{fmt(y.n)}</b> new</span><span><b>{fmt(y.r)}</b> releases</span>
              </div>
              {b?.b && <p>{b.b}</p>}
            </article>
          );
        })}
      </div>
      <div className="stage glass">
        <div className="nums">
          <div><small>Year</small><b>{active}</b></div>
          <div><small>Commits so far</small><b>{fmt(upto.reduce((t, y) => t + y.c, 0))}</b></div>
          <div><small>People so far</small><b>{fmt(upto.reduce((t, y) => t + y.n, 0))}</b></div>
        </div>
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Commits and contributors per year">
          {[0, 1, 2].map((k) => {
            const yy = pt + ih - (ih * k) / 2;
            return (
              <g key={k}>
                <line x1={pl} x2={W - pr} y1={yy} y2={yy} stroke="#141210" strokeOpacity=".1" />
                <text x={pl - 6} y={yy + 4} textAnchor="end" fontSize="11" fill="#7a7067">{Math.round((mc * k) / 2)}</text>
              </g>
            );
          })}
          {years.map((y, i) => {
            const h = Math.max(2, (y.c / mc) * ih);
            return (
              <g key={y.y}>
                <rect x={pl + i * bw + bw * 0.16} y={pt + ih - h} width={bw * 0.68} height={h} rx="4"
                  fill={i < ai ? '#FF8A3D' : i === ai ? '#141210' : '#DDD5CB'} />
                {(years.length <= 20 || i % 2 === 0) && (
                  <text x={pl + i * bw + bw / 2} y={H - 6} textAnchor="middle" fontSize="11"
                    fill={i === ai ? '#141210' : '#7a7067'} fontWeight={i === ai ? 600 : 400}>{String(y.y).slice(2)}</text>
                )}
              </g>
            );
          })}
          <polyline points={line} fill="none" stroke="#141210" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {upto.length > 0 && (
            <circle cx={pl + ai * bw + bw / 2} cy={pt + ih - (years[ai].a / ma) * ih} r="5.5" fill="#FFF8F0" stroke="#141210" strokeWidth="2.5" />
          )}
        </svg>
        <div className="leg"><span style={{ ['--c' as string]: '#FF8A3D' }}>Commits</span><span style={{ ['--c' as string]: '#141210' }}>Active contributors</span></div>
      </div>
    </div>
  );
}

/** Static chart of all years, used in the PDF. */
export function StaticHistoryChart({ years }: { years: Year[] }) {
  if (!years.length) return null;
  const W = 680, H = 170, pl = 34, pb = 18, iw = W - pl - 4, ih = H - pb - 8;
  const mc = Math.max(...years.map((y) => y.c), 1), ma = Math.max(...years.map((y) => y.a), 1), bw = iw / years.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Commits per year">
      {[0, 1, 2].map((k) => {
        const yy = 8 + ih - (ih * k) / 2;
        return (
          <g key={k}>
            <line x1={pl} x2={W} y1={yy} y2={yy} stroke="#CFC6BB" strokeWidth=".6" />
            <text x={pl - 4} y={yy + 3} textAnchor="end" fontSize="8" fill="#5d544c">{Math.round((mc * k) / 2)}</text>
          </g>
        );
      })}
      {years.map((y, i) => {
        const h = Math.max(1, (y.c / mc) * ih);
        return (
          <g key={y.y}>
            <rect x={pl + i * bw + bw * 0.18} y={8 + ih - h} width={bw * 0.64} height={h} fill="#FF8A3D" />
            {(years.length <= 24 || i % 2 === 0) && <text x={pl + i * bw + bw / 2} y={H - 4} textAnchor="middle" fontSize="7.5" fill="#5d544c">{String(y.y).slice(2)}</text>}
          </g>
        );
      })}
      <polyline points={years.map((y, i) => `${pl + i * bw + bw / 2},${8 + ih - (y.a / ma) * ih}`).join(' ')} fill="none" stroke="#141210" strokeWidth="1.4" />
    </svg>
  );
}
