// Pudgit prompts for Groq.
// The guide is written in 4 parts so each call stays well under the
// free plan's tokens-per-minute limit and each part can be retried alone.

export const SYSTEM = `You are Pudgit, a principal engineer and long-time open-source maintainer. You write contribution guides for developers who want to contribute to a GitHub repository they have never seen before.

GROUNDING
1. Base every statement on the DATA block. You may add widely known public facts about THIS specific project only when you are confident they are true. Never invent numbers, people, dates, file paths, commands or URLs.
2. Any file path you mention must appear in DATA.tree, or be a folder or glob that matches entries there. If you are unsure a file exists, name its folder instead.
3. Commands (build, test, run) must come from DATA.readme, DATA.contributing or DATA.manifest. If they are not there, write what the files suggest and say "check the README" rather than guessing flags.
4. When the data is thin, say less. A short true answer beats a long guess.

STYLE
5. Write like a senior engineer who maintains this project, briefing a capable new teammate: precise and technical, plain direct English, short sentences. Name the real mechanisms, functions, files, invariants and trade-offs. Never vague, no hype, no motivational phrases, no filler such as "it is important to", no emojis.
6. Be specific to this repository. A sentence that would be true of any repository is not allowed.
7. Skill and topic levels: 1 = Beginner, 2 = Intermediate, 3 = Advanced, 4 = Expert.

DIAGRAMS (Mermaid) - they are rendered automatically, so they must be valid
8. Start with exactly "flowchart LR", "flowchart TB" or "sequenceDiagram".
9. Node ids are short letters or digits only (A, B, N1). Every node label is in double quotes, e.g. A["networking.c<br/>parses requests"].
10. Inside labels never use double quotes, brackets, parentheses, braces, semicolons or the # character. Use <br/> for a line break.
11. Edge labels use the form A -->|short label| B with plain words only.
12. No styling, no classDef, no click, no subgraph.
13. Separate statements with \\n inside the JSON string.

LINKS
14. Use only https URLs from: the repository itself (https://github.com/OWNER/REPO/...), the project's official docs site if DATA shows it, official language or tool docs (docs.python.org, en.cppreference.com, doc.rust-lang.org, go.dev, developer.mozilla.org, docs.oracle.com, man7.org, nodejs.org, kubernetes.io, postgresql.org), or the official home page of a well-known book or course. If you do not know an exact deep link, use the site's main page. Never shorten or guess slugs.

OUTPUT
15. Reply with ONE JSON object in exactly the requested shape. No markdown fences, no comments, no extra keys, no trailing text.`;

// Compact facts shared by every part.
function facts(ctx, extra) {
  return {
    repo: {
      name: `${ctx.owner}/${ctx.repo}`, url: ctx.url, description: ctx.desc, stars: ctx.stars, forks: ctx.forks,
      mainLanguage: ctx.lang, license: ctx.license, createdYear: ctx.created, defaultBranch: ctx.branch, topics: ctx.topics,
    },
    languages: ctx.languages,
    totals: ctx.totals,
    filesFound: ctx.files?.found || [],
    tree: { fileCount: extra.fileCount, truncated: extra.truncated, paths: extra.tree },
  };
}

const PARTS = {
  core: {
    max: 3000,
    task: `Write the core of the contribution guide: overall difficulty, a summary, four contribution levels, a skills table, a pre-PR checklist and extra notes.

How to judge "difficulty": the effort needed for a first MEANINGFUL code contribution (not a typo fix). Weigh the language and its demands, codebase size, build and test complexity, contribution rules (CLA, design review), and how often PRs get merged (totals.merged vs totals.closedUnmerged).

For "skills": list the skills that actually matter here. If concurrency, multithreading, async, memory management, distributed systems or performance work appear in the code (see threadPaths and tree), include them and say honestly whether a contributor really needs them ("yes", "partly" = only for some areas, "no").

SHAPE:
{"difficulty": 1.0-4.0 with one decimal,
 "difficultyLabel": "Beginner" | "Intermediate" | "Advanced" | "Expert",
 "summary": "3 sentences: what the project is, how it works at a high level, how approachable contributing is",
 "levels": [exactly 4 objects in order Beginner, Intermediate, Advanced, Expert:
   {"name": "...", "fit": "one sentence: who this level suits, in terms of skills",
    "canDo": ["3 kinds of contributions possible at this level"],
    "tasks": ["1-2 concrete first tasks a person could start this week"],
    "skills": [{"s": "skill name", "l": 1-4}],
    "where": ["2-3 real paths where this work lives"]}],
 "skills": [6-9 objects: {"name": "...", "level": 1-4 depth required, "nec": "yes" | "partly" | "no", "why": "1-2 sentences specific to this repo", "where": "real paths"}],
 "checklist": ["6-9 concrete steps before opening a first PR, taken from CONTRIBUTING and the files found"],
 "extras": [3-5 {"t": "short title", "b": "1-2 sentences"} about license, beginner labels (use totals.gfi and totals.help), review queue (totals.openPRs), release habits, community channels named in the README or CONTRIBUTING, related forks]}`,
    data: (ctx, extra) => ({ ...facts(ctx, extra), team: { busAll: ctx.team?.busAll, busRecent: ctx.team?.busRecent }, threadPaths: extra.threadPaths, readme: extra.readme.slice(0, 2200), contributing: extra.contributing, manifest: { path: extra.manifestPath, text: extra.manifest } }),
  },

  arch: {
    max: 2700,
    task: `Explain how the code is built, how to set it up, whether it scales, and which tools a contributor will touch.

"overview" traces one real request, command or data flow through the main components, naming files or folders in order.
"scal.score" judges two things together: runtime scalability (how the software handles more load or data) and codebase scalability (how easy it is to grow and change: modularity, size of core files, tests, CI).

SHAPE:
{"arch": {"overview": "one paragraph, 4-6 sentences",
          "mermaid": "flowchart LR of the main components using real file or folder names, 6-12 nodes",
          "modules": [6-10 {"p": "real path", "r": "its role in under 10 words"}]},
 "setup": {"build": "how to build, 1-2 sentences", "test": "how tests run, 1-2 sentences", "ci": "what CI checks, from filesFound and the tree",
           "first": "rough first build time, clearly marked as an estimate", "hw": "OS and machine needs",
           "steps": ["4-6 shell commands for the first hour: clone, build, run, run one test"]},
 "scal": {"score": 1-5, "verdict": "one sentence covering runtime and codebase scalability",
          "reasons": ["4-5 reasons, each tied to something in this repo"]},
 "tools": [6-12 tools and technologies a contributor will actually use here, grounded in languages, filesFound, the tree, the manifest or the README: languages, build system, test framework, CI, key libraries, dev tools such as debuggers, formatters or containers:
   {"name": "official name, e.g. GitHub Actions", "kind": "Language" | "Build" | "Test" | "CI" | "Library" | "Tool", "use": "under 10 words: what you use it for in this repo", "doc": "https URL of its official documentation"}]}`,
    data: (ctx, extra) => ({ ...facts(ctx, extra), threadPaths: extra.threadPaths, readme: extra.readme.slice(0, 2500), contributing: extra.contributing.slice(0, 1500), manifest: { path: extra.manifestPath, text: extra.manifest } }),
  },

  topics: {
    max: 3600,
    task: `Build a study plan for someone who wants to contribute here: the big subjects behind the code, and the 6-7 concrete topics to learn, in order.

TOPICS: each one is a mechanism this code really implements or depends on, named precisely ("Incremental rehashing", not "Hash tables"). No generic topics (Git, GitHub, reading code). Put them in learning order and give each a phase: 1 = needed to read the code and land a small fix, 2 = core internals most changes touch, 3 = advanced (concurrency, persistence, distribution, performance). Every phase gets at least one topic.
Per topic:
- "what": one plain sentence that defines the concept itself, understandable without knowing this repo.
- "explain": 2-3 sentences on how THIS repo uses it, with real file or function names.
- "inRepo": 2 real paths and what to read in each.
- "mermaid": the design as built here, 4-7 nodes with real names.
- "pitfalls": one sentence: the mistake people make here.
- "check": one concrete exercise that proves understanding.
- "hours": realistic study hours. "res": 2 deep resources (official docs, spec, classic book site, or an exact repo file).

AREAS: 3-5 broad computer science subjects a contributor should study for this repo, such as "Operating systems", "Computer networks", "Database internals", "Distributed systems", or the main language itself. Per area: why this repo needs it, which of your topics it covers (exact topic names), and one classic resource.

SHAPE:
{"areas": [3-5 {"name": "...", "why": "one sentence", "topics": ["exact topic names"], "res": {"t": "title", "u": "https URL", "k": "Book" | "Course" | "Docs"}}],
 "topics": [6-7 {"name": "...", "what": "...", "phase": 1-3, "level": 1-4, "hours": number, "explain": "...", "inRepo": [{"p": "real path", "r": "what to read"}], "mermaid": "...", "pitfalls": "...", "check": "...", "res": [{"t": "...", "u": "https URL", "k": "Docs" | "Spec" | "Paper" | "Book" | "Course" | "Code"}]}]}`,
    data: (ctx, extra) => ({ ...facts(ctx, extra), threadPaths: extra.threadPaths, readme: extra.readme.slice(0, 1400) }),
  },

  issues: {
    max: 1800,
    task: `Match open issues to the four contributor levels so each person knows which issue they could take.

Read each issue in DATA.issues (n = number, t = title, labels, c = comments, b = start of the body). Pick up to 12 issues that a newcomer could realistically work on, at most 4 per level. Skip questions, duplicates, security reports, vague proposals, crash reports with no clear cause, and issues that need a maintainer's design decision first.

Level: 1 = Beginner (docs, tests, small isolated fixes, clear error messages), 2 = Intermediate (a bug in one module, a small feature with a clear spec), 3 = Advanced (touches several modules, performance, concurrency, protocol), 4 = Expert (core design, storage engine, distributed behaviour).

"files" must be real paths or folders from DATA.tree. If you cannot tell, give the most likely folder.

SHAPE:
{"issues": [up to 12 {"n": issue number from DATA, "lvl": 1-4, "why": "one sentence: why it fits this level", "files": ["1-3 real paths"], "first": "one sentence: the first thing to do, e.g. reproduce it with a command or find the function"}]}`,
    data: (ctx, extra) => ({ repo: { name: `${ctx.owner}/${ctx.repo}`, mainLanguage: ctx.lang }, tree: (extra.tree || []).slice(0, 90), issues: extra.issues || [] }),
  },

  years: {
    max: 2500,
    task: `Write a short history of the project, one entry for EVERY year in yearlyStats, oldest first.

yearlyStats fields: y = year, c = commits, a = active contributors, n = first-time contributors, r = releases.
Use the numbers and release names to describe what changed: growth or decline, big releases, new contributors joining. Compare with the year before when it is interesting. Mention known events (sponsors, forks, license changes, founder leaving or returning) only if you are confident they happened that year. If a year was quiet, say so in one sentence.

SHAPE:
{"years": [{"y": year, "t": "title, at most 6 words", "b": "2-3 sentences"}]}`,
    data: (ctx, extra) => ({ repo: { name: `${ctx.owner}/${ctx.repo}`, description: ctx.desc, createdYear: ctx.created }, yearlyStats: ctx.years, team: ctx.team, releases: extra.releases }),
  },
};

export const PART_NAMES = Object.keys(PARTS);

export function buildMessages(part, ctx, extra) {
  const p = PARTS[part];
  if (!p) throw new Error('Unknown part');
  return {
    max: p.max,
    messages: [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: `TASK\n${p.task}\n\nDATA\n${JSON.stringify(p.data(ctx, extra))}` },
    ],
  };
}
