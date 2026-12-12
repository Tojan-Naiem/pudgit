import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
import { Forky, Head, Logo, MenuIcon, Mo, Pip, Sage } from '../components/Pudgits';
import { CREW, LVL, parseRepo, reducedMotion } from '../lib/util';
import type { Recent } from '../lib/storage';
import LIBRARY from '../data/library.json';

type Props = {
  onBuild: (owner: string, repo: string) => void;
  onExample: () => void;
  onOpen: (name: string) => void;
  onOpenSaved: (name: string) => void;
  onForget: (name: string) => void;
  recent: Recent[];
  level: number;
  setLevel: (n: number) => void;
};

const SCENE_W = 1216, SCENE_H = 470;

export function Home({ onBuild, onExample, onOpen, onOpenSaved, onForget, recent, level, setLevel }: Props) {
  const [url, setUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setNavOpen(false); };
    const onDown = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('.top')) setNavOpen(false); };
    document.addEventListener('keydown', onKey); document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [navOpen]);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = parseRepo(url);
    if (!p) { setMsg('Paste a link like github.com/owner/repo'); inputRef.current?.focus(); return; }
    setMsg('');
    onBuild(p[0], p[1]);
  };
  useEffect(() => {
    document.documentElement.classList.add('js');
    const els = [...document.querySelectorAll('#home [data-reveal]')];
    if (reducedMotion()) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach((e, i) => { (e as HTMLElement).style.setProperty('--d', `${(i % 4) * 70}ms`); io.observe(e); });
    return () => io.disconnect();
  }, [recent.length]);

  const toTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350);
  };

  return (
    <div id="home">
      <header className="wrap top">
        <Logo />
        <nav id="mainnav" className={'pillnav' + (navOpen ? ' open' : '')} aria-label="Main" onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setNavOpen(false); }}>
          <a className="on" href="#build">Build a guide</a>
          <a href="#crew">Your Pudgit</a>
          <a href="#inside">What's inside</a>
          <a href="#faq">FAQ</a>
          <a className="nav-star" href="https://github.com/Tojan-Naiem/pudgit" rel="noopener">Star on GitHub</a>
        </nav>
        <a className="btn sm line star" href="https://github.com/Tojan-Naiem/pudgit" rel="noopener">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="0" y="6" width="5" height="5" fill="currentColor" /><rect x="6" y="0" width="5" height="5" fill="currentColor" /></svg>
          Star on GitHub
        </a>
        <button type="button" className="menu-btn" aria-expanded={navOpen} aria-controls="mainnav" aria-label={navOpen ? 'Close menu' : 'Open menu'} onClick={() => setNavOpen(!navOpen)}>
          <MenuIcon open={navOpen} />
        </button>
      </header>

      <section className="wrap hero" id="build">
        <p className="kick">Find your</p>
        <h1 aria-label="Way in">
          {'WAY IN'.split('').map((ch, i) => <span key={i} className="drop" aria-hidden="true" style={{ ['--i' as string]: i }}>{ch === ' ' ? '\u00a0' : ch === 'W' ? <PixelW /> : ch}</span>)}
          <span className="cursor" aria-hidden="true">.</span>
        </h1>
        <p className="sub">Paste any GitHub repo. The Pudgits dig through the code, the history and the people, then show you exactly where someone at your level can start.</p>
        <form className="go glass" onSubmit={submit}>
          <label htmlFor="url" className="sr">GitHub repository link</label>
          <span className="ic" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#141210" strokeWidth="1.8" strokeLinecap="round"><circle cx="6" cy="5" r="2.2" /><circle cx="6" cy="19" r="2.2" /><circle cx="18" cy="7" r="2.2" /><path d="M6 7.2v9.6M18 9.2c0 4-6 3.5-11 7.6" /></svg>
          </span>
          <input id="url" ref={inputRef} type="text" inputMode="url" autoComplete="off" spellCheck={false}
            placeholder="github.com/owner/repo" value={url} onChange={(e) => setUrl(e.target.value)}
            aria-invalid={!!msg} aria-describedby="homeMsg" />
          <button className="btn" type="submit">Build my guide <span className="sq" /></button>
        </form>
        <p id="homeMsg" role="status" aria-live="polite">{msg}</p>
        {recent.length > 0 && <RecentGuides recent={recent} onOpen={onOpen} onForget={onForget} />}
        <p className="note">
          Free · about a minute · written with Groq · saves as PDF ·{' '}
          <button type="button" className="eg" onClick={onExample}>see an example</button>
        </p>
        {level > 0 && (
          <p className="you-line"><Head lvl={level} size={22} /> Guides will highlight what <b>{CREW[level - 1].n}</b> can do first.</p>
        )}
      </section>


      <CrewPicker level={level} setLevel={setLevel} />
      <Inside />
      <HowItWorks />
      <Faq />
      <Footer onStart={toTop} onExample={onExample} onOpenSaved={onOpenSaved} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function RecentGuides({ recent, onOpen, onForget }: { recent: Recent[]; onOpen: (n: string) => void; onForget: (n: string) => void }) {
  return (
    <div className="recent-mini" role="group" aria-label="Your recent guides">
      <span className="rm-label">Recent</span>
      {recent.map((r) => {
        const lvl = Math.min(4, Math.max(1, Math.round(r.d)));
        return (
          <span className="rm" key={r.name}>
            <button type="button" className="rm-open" onClick={() => onOpen(r.name)} title={`${r.label || LVL[lvl]} · ${r.d.toFixed(1)} of 4`}>
              <Head lvl={lvl} size={18} /><span>{r.name}</span>
            </button>
            <button type="button" className="rm-x" aria-label={`Remove ${r.name} from recent guides`} onClick={() => onForget(r.name)}>×</button>
          </span>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */


/* ------------------------------------------------------------------ */

const PICKS: { lvl: number; left?: string; right?: string; w: number; h: number; tagBottom: number; body: ReactNode; shift?: string }[] = [
  { lvl: 1, left: '7%', w: 130, h: 140, tagBottom: 70 + 140 + 44, body: <Pip /> },
  { lvl: 2, left: '27%', w: 150, h: 190, tagBottom: 70 + 190 + 16, body: <Mo /> },
  { lvl: 3, left: '50%', w: 210, h: 230, tagBottom: 70 + 230 + 70, shift: 'translateX(-30%)', body: <Forky /> },
  { lvl: 4, right: '7%', w: 120, h: 250, tagBottom: 70 + 250 + 16, body: <Sage /> },
];

function CrewPicker({ level, setLevel }: { level: number; setLevel: (n: number) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useIsoLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / SCENE_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pick = (n: number) => setLevel(level === n ? 0 : n);
  const raf = useRef(0);
  const look = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || reducedMotion()) return;
    const el = boxRef.current; if (!el) return;
    const r = el.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
    const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.6)) / (r.height / 2)));
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => { el.style.setProperty('--ex', `${(x * 3).toFixed(2)}px`); el.style.setProperty('--ey', `${(y * 2.5).toFixed(2)}px`); });
  };
  const rest = () => { const el = boxRef.current; if (el) { el.style.setProperty('--ex', '0px'); el.style.setProperty('--ey', '0px'); } };
  const me = level ? CREW[level - 1] : null;

  return (
    <section className="wrap crew-sec" id="crew" aria-labelledby="crewH">
      <div className="sec-head" data-reveal>
        <h2 id="crewH">Which <span className="pix">Pudgit</span> are you?</h2>
        <p className="lead">Tap the one that sounds like you today. Every guide will then point out what you can do first.</p>
      </div>

      <div className="scene-box" ref={boxRef} style={{ height: SCENE_H * scale }} onPointerMove={look} onPointerLeave={rest}>
        <div className={'scene' + (level ? ' has-pick' : '')} style={{ transform: `scale(${scale})` }}>
          {PICKS.map((p) => {
            const c = CREW[p.lvl - 1];
            const on = level === p.lvl;
            return (
              <button key={p.lvl} type="button" className={'pick' + (on ? ' on' : '')} aria-pressed={on}
                aria-label={`${c.n}, ${LVL[p.lvl]}: ${c.blurb}`}
                style={{ left: p.left, right: p.right, width: p.w, height: p.h, transform: p.shift }}
                onClick={() => pick(p.lvl)}>
                <span className={'pick-body' + (p.lvl === 3 ? ' bob' : '')}>{p.body}</span>
                <span className="tag glass" style={{ bottom: p.tagBottom - 70 }}>
                  <b>{c.n}</b> <span>· {LVL[p.lvl]}</span>
                  {on && <i className="me">That's me</i>}
                  <em>{c.blurb}</em>
                </span>
              </button>
            );
          })}
          <div className="glass pcard" aria-hidden="true">
            <div className="pc-top"><span>Guide ready</span><span className="pix">PDF</span></div>
            <div className="pix pc-name">redis/redis</div>
            <div className="pc-bars"><i /><i /><i className="a" /><i className="e" /></div>
            <div className="pc-foot"><span>Advanced · 3.1 of 4</span><span>17 years</span></div>
          </div>
          <div className="scale4" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => <span key={n} className={level === n ? 'on' : ''}>{n} · {LVL[n]}</span>)}
          </div>
        </div>
      </div>

      {/* phone picker */}
      <div className="crew-grid" role="group" aria-label="Pick your Pudgit">
        {CREW.map((c, i) => (
          <button key={c.n} type="button" className={'cg glass' + (level === i + 1 ? ' on' : '')} aria-pressed={level === i + 1} onClick={() => pick(i + 1)}>
            <Head lvl={i + 1} size={34} />
            <span><b>{c.n}</b><small>{LVL[i + 1]} · {c.blurb}</small></span>
          </button>
        ))}
      </div>

      <div className={'you glass' + (me ? ' set' : '')} aria-live="polite">
        {me ? (
          <>
            <Head lvl={level} size={44} />
            <p><b>You're {me.n}, {LVL[level]}.</b> {me.more} Every guide will now highlight what {me.n} can do first.</p>
            <button type="button" className="btn sm line" onClick={() => setLevel(0)}>Pick again</button>
          </>
        ) : (
          <p className="hint"><span className="sq" /> Not sure? Start with Pip. You can change it anytime, even inside a guide.</p>
        )}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Inside() {
  const tiles: { t: string; d: string; v: ReactNode; wide?: boolean }[] = [
    { t: 'Your level, your first task', d: 'Four levels with what you can do, where in the code, and a task to start this week.', wide: true,
      v: <div className="mv-lv">{[1, 2, 3, 4].map((n) => <span key={n} className={n === 3 ? 'hi' : ''}><Head lvl={n} size={26} /><i /><i /><i /></span>)}</div> },
    { t: 'Skills, and how deep', d: 'Which skills matter, how far to go, and if you need them at all.',
      v: <div className="mv-sk">{[4, 3, 2].map((l, i) => <div key={i}><i style={{ width: 54 - i * 10 }} /><span>{[1, 2, 3, 4].map((k) => <b key={k} className={k <= l ? 'f' : ''} />)}</span></div>)}</div> },
    { t: 'How it\'s built', d: 'An architecture diagram with real file names.',
      v: <div className="mv-ar"><span>client</span><i /><span className="a">server.c</span><i /><span>dict.c</span></div> },
    { t: 'Year by year', d: 'Commits, people and a short story for every year.',
      v: <div className="mv-yr">{[36, 88, 69, 53, 67, 91, 52, 100, 84, 61].map((h, i) => <i key={i} style={{ height: h + '%' }} className={i === 7 ? 'k' : ''} />)}</div> },
    { t: 'Team and PRs', d: 'Bus factor, core team, merge rate and the review queue.',
      v: <div className="mv-tm"><b className="pix">64%</b><span>merged</span></div> },
    { t: 'What to study', d: 'Topics with a small drawing and deep resources.',
      v: <div className="mv-tp"><span>epoll_wait</span><i /><span className="a">handler</span></div> },
    { t: 'Saves as an official PDF', d: 'A clean report with a cover, contents and page numbers.',
      v: <div className="mv-pdf"><div><Head lvl={3} size={14} /><b>redis/redis</b></div><div className="ln" /><div className="ln s" /></div> },
  ];
  return (
    <section className="wrap inside" id="inside" aria-labelledby="insideH">
      <div className="sec-head" data-reveal>
        <h2 id="insideH">What's inside a <span className="pix">guide</span></h2>
        <p className="lead">Hard numbers come straight from GitHub. Groq writes the parts that need judgment.</p>
      </div>
      <div className="tiles">
        {tiles.map((x) => (
          <div key={x.t} className={'tile glass' + (x.wide ? ' wide' : '')} data-reveal>
            <div className="tv" aria-hidden="true">{x.v}</div>
            <h3>{x.t}</h3>
            <p>{x.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="wrap how" aria-labelledby="howH">
      <h2 id="howH" className="sr">How it works</h2>
      <ol className="steps3">
        <li data-reveal><span className="num pix">1</span><div><b>Paste a link</b><p>Any public GitHub repo, any language, any size.</p></div></li>
        <li data-reveal><span className="num pix">2</span><div><b>Forky digs in</b><p>Code, commits per year, team, PRs, CI and the rules. About a minute.</p></div></li>
        <li data-reveal><span className="num pix">3</span><div><b>Read, share, save</b><p>Open your guide, send the link, or save the PDF.</p></div></li>
      </ol>
    </section>
  );
}

export const FAQS: [string, string][] = [
  ['Is it free?', 'Yes. Pudgit uses free GitHub data and Groq. On Groq\'s free plan a guide takes about one to three minutes, because Forky has to pause between parts.'],
  ['Does it work with private repos?', 'No, only public repositories. Pudgit reads repos the same way any visitor to GitHub can.'],
  ['How accurate is it?', 'The numbers (commits, people, PRs, issues) are exact counts from GitHub. The written parts come from AI, so they can be wrong. Check facts and links against the repo before relying on them.'],
  ['How long does it take?', 'Usually under a minute to read the repo, then one to three minutes for Groq to write the four parts. Sections appear as soon as each part is ready.'],
  ['What do the levels mean?', 'Pip is a beginner, Mo is intermediate, Forky is advanced and Sage is an expert. Each guide places the repo on this scale and shows what each level can do.'],
  ['Do you keep my data?', 'No accounts and no database. Your guides, your Pudgit and your checklist ticks are saved only in your own browser.'],
];

function Faq() {
  return (
    <section className="wrap faq" id="faq" aria-labelledby="faqH">
      <div className="sec-head" data-reveal><h2 id="faqH">Questions, <span className="pix">answered</span></h2></div>
      <div className="faq-list">
        {FAQS.map(([q, a], i) => (
          <details key={q} className="glass" open={i === 0} data-reveal>
            <summary><span>{q}</span><i aria-hidden="true" /></summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Footer({ onStart, onExample, onOpenSaved }: { onStart: () => void; onExample: () => void; onOpenSaved: (name: string) => void }) {
  const guides = LIBRARY as { slug: string; name: string }[];
  const [year] = useState(() => new Date().getFullYear());
  useEffect(() => { /* keep footer static */ }, []);
  return (
    <footer className="big" aria-label="Footer">
      <div className="grad" />
      <svg className="grain" aria-hidden="true"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .1  0 0 0 .9 0" /></filter><rect width="100%" height="100%" filter="url(#g)" /></svg>

      <div className="wrap">
        <div className="cta glass" data-reveal>
          <div className="peek" aria-hidden="true">
            <Pip style={{ transform: 'scale(.55)', transformOrigin: 'bottom center' }} />
            <Mo style={{ transform: 'scale(.55)', transformOrigin: 'bottom center' }} />
            <Forky arm={false} style={{ transform: 'scale(.55)', transformOrigin: 'bottom center' }} />
            <Sage style={{ transform: 'scale(.55)', transformOrigin: 'bottom center' }} />
          </div>
          <div>
            <h2>Ready to find your <span className="pix">way in</span>?</h2>
            <p>Paste a repo and meet the crew. It's free and takes about a minute.</p>
          </div>
          <div className="cta-acts">
            <button type="button" className="btn" onClick={onStart}>Build a guide <span className="sq" /></button>
            <button type="button" className="btn line" onClick={onExample}>See an example</button>
          </div>
        </div>

        <div className="fcols">
          <div className="fabout">
            <span className="logo"><span className="face" /><b>Pudgit</b></span>
            <p>The Pudgits read any open-source repo and map it for the level you're at today.</p>
          </div>
          <nav className="cols" aria-label="Footer">
            <div><b>Product</b><a href="#build">Build a guide</a><button type="button" onClick={onExample}>Example guide</button><a href="#inside">What's inside</a><a href="#faq">FAQ</a></div>
            {guides.length > 0 && (
              <div><b>Ready-made guides</b>{guides.slice(0, 8).map((x) => (
                <a key={x.slug} href={`/r/${x.slug}`} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onOpenSaved(x.name); }}>{x.name}</a>
              ))}</div>
            )}
            <div><b>The Pudgits</b>{CREW.map((c, i) => <a key={c.n} href="#crew"><Head lvl={i + 1} size={16} /> {c.n} · {LVL[i + 1]}</a>)}</div>
            <div><b>Project</b><a href="https://github.com/Tojan-Naiem/pudgit" rel="noopener">GitHub repo</a><a href="https://www.linkedin.com/company/pudgit/" rel="noopener">LinkedIn</a><span>Data: GitHub API</span><span>Writing: Groq</span></div>
          </nav>
        </div>
      </div>
      <div className="wordmark pix" aria-hidden="true">PUDGIT</div>
      <div className="wrap fbar"><span>© {year} Pudgit</span><span>AI text can be wrong. Check it against the repo.</span></div>
    </footer>
  );
}

// Silkscreen's bold W is a notched block that reads as a U at hero size,
// so it is drawn here on the font's own grid (0.125em pixels, 5 rows, 1px side bearings).
const W_ROWS = ['##....##', '##.##.##', '##.##.##', '########', '.##..##.'];
function PixelW() {
  return (
    <svg className="pw" viewBox="0 0 10 5" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {W_ROWS.flatMap((r, y) => [...r].map((c, x) => (c === '#' ? <rect key={`${x}-${y}`} x={x + 1} y={y} width="1.02" height="1.02" fill="currentColor" /> : null)))}
    </svg>
  );
}
