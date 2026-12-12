import { useEffect, useRef, useState } from 'react';

let ready: Promise<typeof import('mermaid').default> | null = null;
let seq = 0;

function loadMermaid() {
  if (!ready) {
    ready = import('mermaid').then(({ default: m }) => {
      m.initialize({
        startOnLoad: false, securityLevel: 'strict', theme: 'base', fontFamily: '"Geist Sans", system-ui, sans-serif',
        themeVariables: {
          primaryColor: '#FFFFFF', primaryTextColor: '#141210', primaryBorderColor: '#FF8A3D', lineColor: '#5d544c',
          secondaryColor: '#FFE9D9', tertiaryColor: '#FFF8F0', actorBkg: '#FFFFFF', actorBorder: '#FF8A3D',
          signalColor: '#141210', noteBkgColor: '#FFE9D9', fontSize: '14px',
        },
      });
      return m;
    });
  }
  return ready;
}

/** Renders a Mermaid diagram. If the code is invalid, shows it as text instead of breaking the page. */
export function Mermaid({ code, className = 'dg' }: { code: string; className?: string }) {
  const [svg, setSvg] = useState('');
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    setSvg(''); setFailed(false);
    if (!code) return;
    (async () => {
      try {
        const m = await loadMermaid();
        await m.parse(code);
        const out = await m.render('mm' + ++seq, code);
        if (alive.current) setSvg(out.svg);
      } catch {
        if (alive.current) setFailed(true);
      }
    })();
    return () => { alive.current = false; };
  }, [code]);

  if (!code) return null;
  if (failed) return <div className={className}><pre className="mm-fallback"><code>{code}</code></pre></div>;
  // Mermaid output is produced with securityLevel "strict", which sanitizes labels.
  return <div className={className} dangerouslySetInnerHTML={{ __html: svg }} />;
}
