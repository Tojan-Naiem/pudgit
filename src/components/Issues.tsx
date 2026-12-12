import type { GuideData, PartState } from '../types';
import { CREW, LVL, dateText, issuePicks, issueUrl } from '../lib/util';
import { Head } from './Pudgits';

export type IssueRefresh = { state: '' | 'doing' | 'err'; note?: string };
type Pick = ReturnType<typeof issuePicks>[number];

const ago = (iso: string) => {
  const t = Date.parse(iso);
  if (!t) return '';
  const days = Math.max(0, Math.round((Date.now() - t) / 864e5));
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : days < 31 ? `${days} days ago` : dateText(t);
};

/** Open issues sorted under each Pudgit. sel = 0 means "the best default". */
export function IssuesChapter({ g, picks, level, parts, sel, setSel, onRefresh, refresh }: {
  g: GuideData; picks: Pick[]; level: number; parts: PartState; sel: number; setSel: (n: number) => void;
  onRefresh: () => void; refresh: IssueRefresh;
}) {
  const writing = parts.issues === 'doing' || parts.issues === 'wait';
  const failed = parts.issues === 'err';
  const total = g.ctx.issues?.length || 0;
  const firstWithIssues = [1, 2, 3, 4].find((n) => picks.some((p) => p.lvl === n)) || 1;
  const cur = sel || level || firstWithIssues;
  const list = picks.filter((p) => p.lvl === cur);
  const who = CREW[cur - 1];
  const asOf = g.ctx.issuesAt ? dateText(Date.parse(g.ctx.issuesAt)) : '';

  if (!picks.length) {
    return (
      <div className="iss-empty glass">
        <Head lvl={3} size={56} />
        <div>
          {writing ? <p className="pend">Forky is reading the open issues…</p>
            : failed ? <p className="pend">Forky couldn't sort the issues this time.</p>
            : !g.ai.issues && !total ? <p>This guide was made before Pudgit sorted issues. Check GitHub now to see which open issues fit each Pudgit.</p>
            : <p>None of the {total} newest open issues look right for a newcomer. That happens in busy repos. Start with tests and docs, or check again in a few days.</p>}
          {!writing && <RefreshButton onRefresh={onRefresh} refresh={refresh} />}
        </div>
      </div>
    );
  }

  return (
    <div className="iss">
      <div className="iss-tabs" role="tablist" aria-label="Choose a Pudgit">
        {CREW.map((c, i) => {
          const n = i + 1, k = picks.filter((p) => p.lvl === n).length;
          return (
            <button key={c.n} type="button" role="tab" aria-selected={cur === n} className={(cur === n ? 'on' : '') + (k ? '' : ' none')} onClick={() => setSel(n)}>
              <Head lvl={n} size={30} />
              <span className="it-n"><b>{c.n}</b><small>{LVL[n]}</small></span>
              <span className="it-k" aria-label={`${k} issues`}>{k}</span>
              {level === n && <em className="it-you">you</em>}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" aria-label={`Issues for ${who.n}`}>
        {list.length ? (
          <ol className="iss-list">
            {list.map((p) => (
              <li key={p.n} className="ic glass">
                <div className="ic-top">
                  <span className="ic-num">#{p.n}</span>
                  {p.issue.labels.slice(0, 3).map((l) => <span key={l} className="ic-lab">{l}</span>)}
                  <span className="ic-meta">{p.issue.c} comment{p.issue.c === 1 ? '' : 's'} · active {ago(p.issue.u)}</span>
                </div>
                <h3><a href={issueUrl(g, p.n)} target="_blank" rel="noopener">{p.issue.t}</a></h3>
                <p className="ic-why">{p.why}</p>
                {(p.first || p.files?.length) ? (
                  <div className="ic-start">
                    <b>Start with</b>
                    {p.first && <span>{p.first}</span>}
                    {!!p.files?.length && <span className="ic-files">{p.files.map((f) => <code key={f}>{f}</code>)}</span>}
                  </div>
                ) : null}
                <a className="ic-go" href={issueUrl(g, p.n)} target="_blank" rel="noopener">Open on GitHub <span aria-hidden="true">↗</span></a>
              </li>
            ))}
          </ol>
        ) : (
          <div className="iss-none glass">
            <Head lvl={cur} size={44} />
            <p>No open issue fits {who.n} right now.{' '}
              {cur > 1 && picks.some((p) => p.lvl < cur) ? 'Easier ones are in the other tabs, and they are a good warm-up.' : 'Try the next Pudgit up, or start with tests and docs.'}</p>
          </div>
        )}
      </div>

      <div className="iss-foot">
        <p className="src">
          Picked by Groq from the {total} most recently active open issues with no one assigned{asOf ? `, on ${asOf}` : ''}.
          Before you start, check the issue is still open and leave a comment so no one else does the same work.
        </p>
        <RefreshButton onRefresh={onRefresh} refresh={refresh} />
      </div>
    </div>
  );
}

function RefreshButton({ onRefresh, refresh }: { onRefresh: () => void; refresh: IssueRefresh }) {
  return (
    <span className="iss-refresh">
      <button type="button" className="btn sm line" disabled={refresh.state === 'doing'} onClick={onRefresh}>
        {refresh.state === 'doing' ? (refresh.note || 'Checking GitHub…') : 'Check for new issues'}
      </button>
      {refresh.state === 'err' && <span className="iss-err" role="status">{refresh.note}</span>}
    </span>
  );
}
