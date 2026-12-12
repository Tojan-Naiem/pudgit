// GET /api/repo?repo=owner/name
// Collects everything Pudgit needs from GitHub. Runs on the server so the
// GitHub token (GITHUB_TOKEN) stays secret and gets 5,000 requests per hour.

const GH = 'https://api.github.com/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function gh(path, { raw = false, full = false } = {}) {
  const headers = {
    Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json',
    'User-Agent': 'pudgit',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const r = await fetch(GH + path, { headers });
  if (r.status === 404) { const e = new Error('Repository not found. Check the link, or the repo may be private.'); e.status = 404; throw e; }
  if (r.status === 403 || r.status === 429) {
    const t = await r.text();
    const e = new Error(/rate limit/i.test(t) ? 'GitHub rate limit reached. Add GITHUB_TOKEN on the server.' : 'GitHub refused the request.');
    e.status = 429; throw e;
  }
  if (r.status === 202) return { pending: true };
  if (!r.ok) { const e = new Error('GitHub error ' + r.status); e.status = 502; throw e; }
  if (full) return r;
  return raw ? r.text() : r.json();
}

const lastPage = (r) => {
  if (!r) return null;
  const m = (r.headers.get('link') || '').match(/[?&]page=(\d+)>; rel="last"/);
  return m ? +m[1] : 1;
};

async function count(q) {
  try { return (await gh('search/issues?per_page=1&q=' + encodeURIComponent(q))).total_count; }
  catch (e) { if (e.status === 429) throw e; return null; }
}

// Turn GitHub's weekly contributor stats into per-year numbers and team facts.
function yearsAndTeam(stats, releases, created) {
  const now = new Date().getUTCFullYear();
  // Imported history can predate the GitHub repo; broken commit dates (1970, the future) are dropped.
  const ok = (y) => y >= 1991 && y <= now;
  let start = created;
  for (const s of stats) for (const w of s.weeks || []) {
    if (!w.c) continue;
    const y = new Date(w.w * 1000).getUTCFullYear();
    if (ok(y) && y < start) start = y;
  }
  const yrs = {};
  for (let y = start; y <= now; y++) yrs[y] = { y, c: 0, a: 0, n: 0, r: 0 };
  const people = [];
  for (const s of stats) {
    const per = {};
    for (const w of s.weeks || []) {
      if (!w.c) continue;
      const y = new Date(w.w * 1000).getUTCFullYear();
      if (!ok(y)) continue;
      per[y] = (per[y] || 0) + w.c;
    }
    const ys = Object.keys(per).map(Number).sort((a, b) => a - b);
    if (!ys.length) continue;
    ys.forEach((y) => { if (yrs[y]) { yrs[y].c += per[y]; yrs[y].a++; } });
    if (yrs[ys[0]]) yrs[ys[0]].n++;
    // years with no commits between first and last = a break
    let gap = null;
    for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] > 2) gap = [ys[i - 1] + 1, ys[i] - 1];
    people.push({ name: s.author ? s.author.login : 'unknown', c: s.total, from: ys[0], to: ys[ys.length - 1], gap, per });
  }
  for (const x of releases) {
    const y = +(x.published_at || x.created_at || '').slice(0, 4);
    if (yrs[y]) yrs[y].r++;
  }
  people.sort((a, b) => b.c - a.c);
  const bus = (arr) => {
    const total = arr.reduce((t, x) => t + x, 0);
    let acc = 0;
    for (let i = 0; i < arr.length; i++) { acc += arr[i]; if (acc >= total / 2) return i + 1; }
    return null;
  };
  const rf = now - 1;
  const recent = people.map((p) => (p.per[rf] || 0) + (p.per[now] || 0)).filter(Boolean).sort((a, b) => b - a);
  return {
    years: Object.values(yrs),
    team: {
      busAll: bus(people.map((p) => p.c)),
      busRecent: bus(recent),
      recentFrom: rf,
      top: people.slice(0, 10).map(({ name, c, from, to, gap }) => (gap ? { name, c, from, to, gap } : { name, c, from, to })),
    },
  };
}

// Open issues nobody has claimed yet, most recently active first.
async function openIssues(o, r) {
  const q = encodeURIComponent(`repo:${o}/${r} is:issue is:open no:assignee`);
  const j = await gh(`search/issues?per_page=30&sort=updated&order=desc&q=${q}`).catch((e) => { if (e.status === 429) throw e; return { items: [] }; });
  return (j.items || []).filter((i) => !i.pull_request).map((i) => ({
    n: i.number,
    t: String(i.title || '').slice(0, 140),
    labels: (i.labels || []).map((l) => (typeof l === 'string' ? l : l.name)).filter(Boolean).slice(0, 5),
    c: i.comments || 0,
    u: String(i.updated_at || '').slice(0, 10),
    b: String(i.body || '').replace(/```[\s\S]*?```/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200),
  }));
}

async function getStats(o, r, tries) {
  for (let i = 0; i < tries; i++) {
    const s = await gh(`repos/${o}/${r}/stats/contributors`).catch(() => null);
    if (Array.isArray(s) && s.length) return s;
    await sleep(2500);
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400');
  const m = String(req.query.repo || '').match(/^([\w.-]+)\/([\w.-]+)$/);
  if (!m) return res.status(400).json({ error: 'Use ?repo=owner/name' });
  const [, o, r] = m;

  try {
    // Second call from the browser when GitHub was still computing history.
    if (req.query.stats) {
      const repo = await gh(`repos/${o}/${r}`);
      const stats = await getStats(o, r, 3);
      if (!stats) return res.status(200).json({ pending: true });
      const rel = await gh(`repos/${o}/${r}/releases?per_page=100`).catch(() => []);
      return res.status(200).json(yearsAndTeam(stats, rel, +repo.created_at.slice(0, 4)));
    }

    // Fresh list of open issues only (used by "Check for new issues").
    if (req.query.issues) {
      const repo = await gh(`repos/${o}/${r}`);
      const [issues, treeJ] = await Promise.all([
        openIssues(o, r),
        gh(`repos/${o}/${r}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`).catch(() => ({ tree: [] })),
      ]);
      const paths = (treeJ.tree || []).map((t) => t.path);
      return res.status(200).json({
        issues, issuesAt: new Date().toISOString().slice(0, 10),
        tree: [...new Set(paths.map((p) => p.split('/').slice(0, 2).join('/')))].slice(0, 130),
      });
    }

    const repo = await gh(`repos/${o}/${r}`);
    const br = repo.default_branch;
    const [langs, treeJ, readme, cr, ur, rel, stats] = await Promise.all([
      gh(`repos/${o}/${r}/languages`).catch(() => ({})),
      gh(`repos/${o}/${r}/git/trees/${encodeURIComponent(br)}?recursive=1`).catch(() => ({ tree: [] })),
      gh(`repos/${o}/${r}/readme`, { raw: true }).catch(() => ''),
      gh(`repos/${o}/${r}/commits?per_page=1&sha=${encodeURIComponent(br)}`, { full: true }).catch(() => null),
      gh(`repos/${o}/${r}/contributors?per_page=1&anon=true`, { full: true }).catch(() => null),
      gh(`repos/${o}/${r}/releases?per_page=100`).catch(() => []),
      getStats(o, r, 3),
    ]);

    const base = `repo:${o}/${r} `;
    const totals = { commits: lastPage(cr), contributors: lastPage(ur) };
    // Search API allows 30 requests a minute with a token, so run these one by one.
    totals.merged = await count(base + 'type:pr is:merged');
    totals.closedUnmerged = await count(base + 'type:pr is:closed is:unmerged');
    totals.openPRs = await count(base + 'type:pr is:open');
    totals.openIssues = await count(base + 'type:issue is:open');
    totals.closedIssues = await count(base + 'type:issue is:closed');
    totals.gfi = await count(base + 'type:issue is:open label:"good first issue"');
    totals.help = await count(base + 'type:issue is:open label:"help wanted"');
    const issues = await openIssues(o, r);

    const paths = (treeJ.tree || []).map((t) => t.path);
    const has = (re) => paths.filter((p) => re.test(p));
    const found = [];
    const tag = (re, label) => { if (has(re).length) found.push(label); };
    tag(/(^|\/)CONTRIBUTING(\.md|\.rst|\.txt)?$/i, 'CONTRIBUTING');
    tag(/(^|\/)CODEOWNERS$/, 'CODEOWNERS');
    tag(/(^|\/)CODE_OF_CONDUCT/i, 'Code of conduct');
    tag(/(^|\/)SECURITY(\.md)?$/i, 'Security policy');
    tag(/^\.github\/workflows\//, 'GitHub Actions');
    tag(/^\.github\/(ISSUE_TEMPLATE|PULL_REQUEST_TEMPLATE)/i, 'Issue / PR templates');
    tag(/(^|\/)Makefile$/, 'Makefile');
    tag(/(^|\/)CMakeLists\.txt$/, 'CMake');
    tag(/^package\.json$/, 'npm');
    tag(/^Cargo\.toml$/, 'Cargo');
    tag(/^go\.mod$/, 'Go modules');
    tag(/^(pom\.xml|build\.gradle(\.kts)?)$/, 'Maven / Gradle');
    tag(/^(pyproject\.toml|setup\.py|requirements.*\.txt)$/, 'Python packaging');
    tag(/^(WORKSPACE|MODULE\.bazel|BUILD\.bazel)$/, 'Bazel');
    tag(/(^|\/)Dockerfile/, 'Docker');
    tag(/(^|\/)(tests?|spec|__tests__)\//, 'Test folder');
    tag(/\.clang-format$|\.eslintrc|\.prettierrc|rustfmt\.toml|\.editorconfig$/, 'Formatter config');
    tag(/^\.pre-commit-config/, 'pre-commit');

    const cpath = has(/^(\.github\/|docs\/)?CONTRIBUTING(\.md|\.rst|\.txt)?$/i)[0];
    const contributing = cpath ? await gh(`repos/${o}/${r}/contents/${cpath}`, { raw: true }).catch(() => '') : '';
    const mpath = paths.find((p) => /^(package\.json|Cargo\.toml|go\.mod|pom\.xml|pyproject\.toml|CMakeLists\.txt|build\.gradle(\.kts)?|Makefile)$/.test(p));
    const manifest = mpath ? await gh(`repos/${o}/${r}/contents/${mpath}`, { raw: true }).catch(() => '') : '';
    if (/contributor license agreement|\bCLA\b/i.test(contributing)) found.push('CLA required');
    if (/signed-off-by|\bDCO\b/i.test(contributing)) found.push('DCO sign-off');

    const created = +repo.created_at.slice(0, 4);
    const lt = Object.values(langs).reduce((a, b) => a + b, 0) || 1;
    const yt = stats ? yearsAndTeam(stats, rel, created) : { years: [], team: {} };

    const ctx = {
      owner: repo.owner.login, repo: repo.name, url: repo.html_url, desc: repo.description,
      stars: repo.stargazers_count, forks: repo.forks_count, lang: repo.language,
      license: repo.license ? (repo.license.spdx_id !== 'NOASSERTION' ? repo.license.spdx_id : repo.license.name) : null,
      created, branch: br, topics: (repo.topics || []).slice(0, 8),
      langBasis: 'bytes of code',
      languages: Object.entries(langs).slice(0, 6).map(([n, b]) => ({ name: n, pct: Math.max(1, Math.round((b / lt) * 100)) })),
      totals, years: yt.years, team: yt.team, files: { found },
      statsPending: !stats,
      sources: 'GitHub REST API. Per-year numbers come from the commit history of the top 100 contributors; releases are GitHub releases. Collected ' +
        new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '.',
    };

    // Raw material for the AI prompts (kept small to respect Groq's token limits).
    const extra = {
      readme: readme.slice(0, 3000),
      contributing: contributing.slice(0, 2500),
      manifestPath: mpath || '',
      manifest: manifest.slice(0, 900),
      tree: [...new Set(paths.map((p) => p.split('/').slice(0, 2).join('/')))].slice(0, 130),
      threadPaths: paths.filter((p) => /thread|async|concurr|worker|pool|mutex|lock|atomic|parallel|executor|goroutine|actor/i.test(p)).slice(0, 15),
      releases: rel.slice(0, 40).map((x) => ({ n: x.name || x.tag_name, d: (x.published_at || '').slice(0, 10) })),
      fileCount: paths.length,
      truncated: !!treeJ.truncated,
      issues,
    };
    ctx.issuesAt = new Date().toISOString().slice(0, 10);
    ctx.issues = issues.map(({ b, ...rest }) => rest);

    return res.status(200).json({ ctx, extra });
  } catch (e) {
    return res.status(e.status || 500).json({ error: e.message || 'Something went wrong' });
  }
}
