import type { CSSProperties } from 'react';

type BodyProps = { style?: CSSProperties; className?: string };

/* ---- full-body clay characters (drawn with CSS, sized in px) ---- */

export function Pip({ style, className = '' }: BodyProps) {
  return (
    <div className={'body ' + className} style={{ width: 130, height: 140, ...style }} aria-hidden="true">
      <div className="floor" />
      <div className="foot" style={{ left: 22, width: 38, background: '#9FB386' }} />
      <div className="foot" style={{ right: 22, width: 38, background: '#9FB386' }} />
      <div className="clay c-pip" style={{ borderRadius: '50% 50% 46% 46% / 56% 56% 44% 44%' }} />
      <div className="eye" style={{ left: 44, top: 52, width: 11, height: 15 }} />
      <div className="eye" style={{ right: 44, top: 52, width: 11, height: 15 }} />
      <div className="cheek" style={{ left: 26, top: 72, width: 20, height: 11 }} />
      <div className="cheek" style={{ right: 26, top: 72, width: 20, height: 11 }} />
      <div className="sprout" style={{ position: 'absolute', left: 'calc(50% - 9px)', top: -32, width: 22, height: 36 }}>
        <div style={{ position: 'absolute', left: 9, top: 14, width: 4, height: 22, background: '#8DA474', borderRadius: 2 }} />
        <div style={{ position: 'absolute', left: 2, top: 2, width: 18, height: 14, borderRadius: '50% 50% 50% 0', background: '#B9CDA0', transform: 'rotate(-20deg)' }} />
      </div>
    </div>
  );
}

export function Mo({ style, className = '' }: BodyProps) {
  return (
    <div className={'body ' + className} style={{ width: 150, height: 190, ...style }} aria-hidden="true">
      <div className="floor" />
      <div className="foot" style={{ left: 26, width: 38, background: '#E5BE4E' }} />
      <div className="foot" style={{ right: 26, width: 38, background: '#E5BE4E' }} />
      <div className="clay c-mo" style={{ borderRadius: '48% 48% 42% 42% / 40% 40% 60% 60%' }} />
      <div className="eye" style={{ left: 50, top: 66, width: 11, height: 15 }} />
      <div className="eye" style={{ right: 50, top: 66, width: 11, height: 15 }} />
      <div className="cheek" style={{ left: 30, top: 88, width: 20, height: 11 }} />
      <div className="cheek" style={{ right: 30, top: 88, width: 20, height: 11 }} />
      <div style={{ position: 'absolute', left: 58, top: 96, width: 34, height: 12, borderBottom: '3px solid #1b1512', borderRadius: '0 0 50% 50%' }} />
    </div>
  );
}

export function ForkyAntenna({ style }: { style?: CSSProperties }) {
  return (
    <svg style={{ position: 'absolute', ...style }} width="60" height="64" viewBox="0 0 60 64" aria-hidden="true">
      <path d="M30 64V34M30 34C30 22 14 22 12 12M30 34C30 22 46 22 48 10" stroke="#C75A17" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="12" cy="10" r="8" fill="#141210" />
      <circle cx="48" cy="9" r="8" fill="#FF8A3D" stroke="#141210" strokeWidth="3" />
    </svg>
  );
}

export function Forky({ style, className = '', arm = true }: BodyProps & { arm?: boolean }) {
  return (
    <div className={'body ' + className} style={{ width: 210, height: 230, ...style }} aria-hidden="true">
      <div className="floor" />
      <div className="foot" style={{ left: 40, width: 50, background: '#E06A20' }} />
      <div className="foot" style={{ right: 40, width: 50, background: '#E06A20' }} />
      <div className="clay c-forky" style={{ borderRadius: '50% 50% 44% 44% / 52% 52% 48% 48%' }} />
      <div className="eye" style={{ left: 70, top: 82, width: 13, height: 18 }} />
      <div className="eye" style={{ right: 70, top: 82, width: 13, height: 18 }} />
      <div className="cheek" style={{ left: 44, top: 110, width: 26, height: 11 }} />
      <div className="cheek" style={{ right: 44, top: 110, width: 26, height: 11 }} />
      <ForkyAntenna style={{ left: 76, top: -58 }} />
      {arm && <div style={{ position: 'absolute', right: -36, top: 96, width: 60, height: 26, borderRadius: 14, background: 'radial-gradient(circle at 40% 30%,#FFB98A,#E9732A)', transform: 'rotate(-28deg)' }} />}
    </div>
  );
}

export function Sage({ style, className = '' }: BodyProps) {
  return (
    <div className={'body ' + className} style={{ width: 120, height: 250, ...style }} aria-hidden="true">
      <div className="floor" />
      <div className="foot" style={{ left: 16, width: 38, background: '#2b2622' }} />
      <div className="foot" style={{ right: 16, width: 38, background: '#2b2622' }} />
      <div className="clay c-sage" style={{ borderRadius: '50% 50% 40% 40% / 30% 30% 70% 70%' }} />
      <div style={{ position: 'absolute', left: 22, top: 62, width: 30, height: 22, border: '3px solid #FF8A3D', borderRadius: 8 }} />
      <div style={{ position: 'absolute', right: 22, top: 62, width: 30, height: 22, border: '3px solid #FF8A3D', borderRadius: 8 }} />
      <div style={{ position: 'absolute', left: 52, top: 72, width: 16, height: 3, background: '#FF8A3D' }} />
      <div className="eye" style={{ left: 32, top: 66, width: 8, height: 10, background: '#FFF8F0' }} />
      <div className="eye" style={{ right: 32, top: 66, width: 8, height: 10, background: '#FFF8F0' }} />
    </div>
  );
}

/* ---- small heads, for cards and pickers ---- */

export function Head({ lvl, size = 64 }: { lvl: number; size?: number }) {
  const kind = ['', 'c-pip', 'c-mo', 'c-forky', 'c-sage'][lvl] || 'c-forky';
  const s = size / 64;
  return (
    <span className={'head ' + kind} style={{ width: size, height: size * 0.9 }} aria-hidden="true">
      {lvl === 4 ? (
        <>
          <span style={{ position: 'absolute', left: 10 * s, top: 20 * s, width: 18 * s, height: 13 * s, border: `${Math.max(1.5, 2 * s)}px solid #FF8A3D`, borderRadius: 5 * s }} />
          <span style={{ position: 'absolute', right: 10 * s, top: 20 * s, width: 18 * s, height: 13 * s, border: `${Math.max(1.5, 2 * s)}px solid #FF8A3D`, borderRadius: 5 * s }} />
        </>
      ) : (
        <>
          <span className="eye" style={{ left: 20 * s, top: 24 * s, width: 7 * s, height: 10 * s }} />
          <span className="eye" style={{ right: 20 * s, top: 24 * s, width: 7 * s, height: 10 * s }} />
        </>
      )}
    </span>
  );
}

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <a className="logo" href="./" onClick={(e) => { if (onClick) { e.preventDefault(); onClick(); } }} aria-label="Pudgit home">
      <span className="face" />
      <b>Pudgit</b>
    </a>
  );
}

export function TinyFace({ lvl = 3 }: { lvl?: number }) {
  return <span className={'tinyface ' + (['', 'pip', 'mo', '', 'sage'][lvl] || '')} />;
}

/** Three-line menu icon that turns into a cross when open. */
export function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      {open ? <><path d="M6 6l12 12" /><path d="M18 6L6 18" /></> : <><path d="M4 7h16" /><path d="M4 12h16" /><path d="M4 17h16" /></>}
    </svg>
  );
}
