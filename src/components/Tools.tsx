import { useState } from 'react';
import type { GuideData, Tool } from '../types';
import { TOOL_KINDS, iconUrl, toolDoc, toolsFor } from '../lib/util';

/** A tool's logo from Simple Icons, or its first letters when there is none. */
export function ToolLogo({ name }: { name: string }) {
  const [bad, setBad] = useState(false);
  const src = iconUrl(name);
  if (bad || !src) return <span className="tl-ini" aria-hidden="true">{name.replace(/[^A-Za-z0-9+#]/g, '').slice(0, 2)}</span>;
  return <img src={src} alt="" width={16} height={16} loading="lazy" onError={() => setBad(true)} />;
}

function ToolChip({ t }: { t: Tool }) {
  const doc = toolDoc(t);
  const inner = <><span className="tc-logo"><ToolLogo name={t.name} /></span><span className="tc-n">{t.name}</span>{doc && <span className="tc-ext" aria-hidden="true">↗</span>}</>;
  return doc
    ? <a className="tc" href={doc} target="_blank" rel="noopener" title={(t.use ? t.use + '. ' : '') + 'Opens the official docs'}>{inner}</a>
    : <span className="tc" title={t.use}>{inner}</span>;
}

/** The Tools chapter: one line per kind of tool, each tool a small chip that opens its official docs. */
export function ToolsPage({ g }: { g: GuideData }) {
  const tools = toolsFor(g);
  if (!tools.length) return <p className="muted">No tools were detected for {g.ctx.owner}/{g.ctx.repo}.</p>;
  return (
    <dl className="tc-table">
      {TOOL_KINDS.map((k) => ({ ...k, list: tools.filter((t) => t.kind === k.k) })).filter((k) => k.list.length).map((k) => (
        <div key={k.k} className="tc-line"><dt>{k.t}</dt><dd>{k.list.map((t) => <ToolChip key={t.name} t={t} />)}</dd></div>
      ))}
    </dl>
  );
}
