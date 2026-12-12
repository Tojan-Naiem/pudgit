import { useState } from 'react';
import type { GuideData } from '../types';
import { TOOL_KINDS, iconUrl, toolDoc, toolsFor } from '../lib/util';

/** A tool's logo from Simple Icons, or its first letters when there is none. */
export function ToolLogo({ name, size = 18 }: { name: string; size?: number }) {
  const [bad, setBad] = useState(false);
  const src = iconUrl(name);
  if (bad || !src) return <span className="tl-ini" aria-hidden="true">{name.replace(/[^A-Za-z0-9+#]/g, '').slice(0, 2)}</span>;
  return <img src={src} alt="" width={size} height={size} loading="lazy" onError={() => setBad(true)} />;
}

/** The Tools chapter: every tool in the repo, by kind, with what it's for here and a link to its official docs. */
export function ToolsPage({ g }: { g: GuideData }) {
  const tools = toolsFor(g);
  const name = `${g.ctx.owner}/${g.ctx.repo}`;
  const groups = TOOL_KINDS.map((k) => ({ ...k, list: tools.filter((t) => t.kind === k.k) })).filter((k) => k.list.length);
  if (!tools.length) return <p className="muted">No tools were detected for {name}.</p>;
  return (
    <div className="tlp">
      <p className="tlp-sum">{tools.length} tools in {groups.length} groups</p>
      {groups.map((k) => (
        <section key={k.k} className="tlp-group" aria-labelledby={'tk-' + k.k}>
          <h3 id={'tk-' + k.k}>{k.t}</h3>
          <ul className="tlp-list">
            {k.list.map((t) => {
              const doc = toolDoc(t);
              return (
                <li key={t.name} className="tlp-row">
                  <span className="tlp-logo"><ToolLogo name={t.name} size={20} /></span>
                  <span className="tlp-txt"><b>{t.name}</b>{t.use && <span>{t.use}</span>}</span>
                  {doc
                    ? <a className="tlp-doc" href={doc} target="_blank" rel="noopener">Official docs <span aria-hidden="true">↗</span><span className="sr"> for {t.name}</span></a>
                    : <span className="tlp-doc none">No docs link</span>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
