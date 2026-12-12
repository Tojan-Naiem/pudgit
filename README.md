<div align="center">

<a href="https://pudgit.tech"><img src=".github/assets/logo.svg" width="88" alt="Pudgit logo"></a>

# Pudgit

**Find your way into any GitHub repo.**
A free contribution guide for any public repository, written for your level.

[![Live site](https://img.shields.io/badge/live-pudgit.tech-FF8A3D?style=flat-square)](https://pudgit.tech)
[![CI](https://img.shields.io/github/actions/workflow/status/Tojan-Naiem/pudgit/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Tojan-Naiem/pudgit/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React_18-1b1512?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-1b1512?style=flat-square&logo=typescript)
![Vercel](https://img.shields.io/badge/Vercel-1b1512?style=flat-square&logo=vercel)

[**Try it →**](https://pudgit.tech) · [Example: Redis](https://pudgit.tech/r/redis/redis) · [Report a bug](https://github.com/Tojan-Naiem/pudgit/issues)

<br>

<a href="https://pudgit.tech"><img src="public/og.png" width="760" alt="Pudgit: a free contribution guide for any GitHub repo, written for your level"></a>

</div>

---

## Why Pudgit

Opening a big repository for the first time is overwhelming: thousands of files, unfamiliar
tools, and no idea which issue is safe to pick. Pudgit reads the repo for you and writes a
guide that answers *"where do I start?"* for **your** level, from first-timer to expert.

Paste a link like `github.com/facebook/react` and you get:

- **Entry difficulty** and **four contribution levels**, each with concrete first tasks
- **Real open issues**, sorted under the level they fit
- **Skills table**, including whether things like multithreading are actually needed
- **Architecture diagram** (Mermaid) and **setup steps**
- **Year-by-year history**, **team and bus factor**, PR and issue stats
- **Scalability notes**, **study topics with resources** and a **first-PR checklist**
- **PDF export** of the whole guide

## Meet the Pudgits

<div align="center">
<img src=".github/assets/pudgits.svg" width="640" alt="Pip, Mo, Forky and Sage">
</div>

Four clay characters, one per level. Pick yours on the home page and every guide shows
your own first steps.

| Pudgit | Level | For you if… |
|---|---|---|
| **Pip** | Beginner | you've never opened a pull request on a real project |
| **Mo** | Intermediate | you can build and debug, but this codebase is new |
| **Forky** | Advanced | you want to change real features or internals |
| **Sage** | Expert | you're looking at design, performance or maintainership |

## How it works

```
 repo link ──► api/repo.js ──► GitHub API (code, history, issues, contributors)
                    │
                    ▼
              api/guide.js ──► Groq (gpt-oss-120b), in 5 small parts:
                                core · architecture · topics · issues · years
                    │
                    ▼
              guide page  /?repo=owner/name   (+ PDF export)
```

Each guide is split into parts that fit Groq's free limits (~8K tokens per minute). When Groq
asks to wait, the page counts down and continues by itself. A guide takes about 1–3 minutes
on the free plan, and seconds on a paid one.

Popular repos are saved as **ready-made guides**: they load instantly, cost no Groq calls,
and get their own prerendered, search-friendly page at `/r/owner/name`.

**Privacy:** guides you build on the site, your chosen Pudgit and your checklist ticks stay
in your browser. Nothing is stored on a server. There is no database.

## Tech stack

| Part | Built with |
|---|---|
| Front end | React 18, TypeScript, Vite, self-hosted Geist fonts, Mermaid (lazy-loaded on guide pages) |
| Server | Two Vercel serverless functions in `api/` (GitHub data, Groq) |
| AI | [Groq](https://groq.com) · `openai/gpt-oss-120b` |
| SEO / GEO | Static prerendering, JSON-LD (WebSite, WebApplication, HowTo, FAQPage, TechArticle), Open Graph, sitemap, `robots.txt`, `llms.txt` |
| Storage | None. Saved guides are JSON files in `public/guides/` |
| CI/CD | GitHub Actions + Vercel |

## Run it locally

You need **Node 18+** (CI uses Node 20), a free [Groq API key](https://console.groq.com) and a
[GitHub token](https://github.com/settings/personal-access-tokens) with read access to public repos.

```bash
git clone https://github.com/Tojan-Naiem/pudgit.git
cd pudgit
npm install
cp .env.example .env.local   # then fill in your keys
```

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | yes | Groq API key |
| `GITHUB_TOKEN` | yes | Fine-grained token, public-repo read access |
| `SITE_URL` | in production | Final address, e.g. `https://pudgit.tech` (canonical links, sitemap, social cards) |
| `GROQ_MODEL` | no | Defaults to `openai/gpt-oss-120b` |

```bash
npm run dev        # UI only (no /api)
npx vercel dev     # UI + API functions, reads .env.local
npm run build      # typecheck, build, prerender
npm run check      # the same checks CI runs
```

## Ready-made guides

Put `GROQ_API_KEY` and `GITHUB_TOKEN` in a `.env` file, then:

```bash
npm run save -- facebook/react vercel/next.js   # save these repos
npm run save -- --list guides.txt                # one owner/repo per line
npm run save -- --issues                         # re-sort open issues in all saved guides (cheap)
npm run save -- --refresh                        # regenerate all saved guides
```

Commit `public/guides/` and `src/data/library.json`. On the free Groq plan a batch of 30
guides takes about an hour. Open issues go stale quickly, so run `--issues` every week or two
(visitors can also press **Check for new issues** on any guide).

## Project structure

```
api/
  repo.js              reads the repo from the GitHub API
  guide.js             sends one part of the guide to Groq, returns JSON
lib/prompts.js         Groq prompts in five parts: core, arch, topics, issues, years
src/
  App.tsx              views and the guide-building flow
  pages/               Home, Loading, Guide
  components/          Pudgits, Issues, Mermaid, HistoryChart, StudyPlan, PrintDoc (PDF)
  lib/                 API client, storage, helpers
  data/library.json    index of saved guides (generated, committed)
  entry-server.tsx     prerender entry + structured data
scripts/
  prerender.mjs        static home page, one page per saved guide, sitemap, robots.txt
  library.mjs          builds src/data/library.json
  save-guide.mjs       generates and saves guides (npm run save)
  check.mjs            CI checks: valid guides, prompts fit Groq's free limits
public/
  guides/              saved guides, owner/name.json (lowercase)
  og.png, icons, llms.txt, site.webmanifest
```

## Deployment

- **`dev`**: where new work goes. CI runs, nothing is deployed.
- **`main`**: production. Every push is deployed by Vercel.
- **Release:** open a pull request from `dev` into `main`, wait for the green CI check, merge.

CI (`.github/workflows/ci.yml`) installs, validates saved guides and Groq token budgets, loads
the API functions, typechecks, builds, and checks that every saved guide got its page and
sitemap entry.

To deploy your own copy: import the repo on [Vercel](https://vercel.com/new), set the
Production Branch to `main`, add the environment variables above, and redeploy.

## Contributing

Ideas, bug reports and pull requests are welcome.

1. Open an [issue](https://github.com/Tojan-Naiem/pudgit/issues) describing the bug or idea
2. Fork the repo and branch off `dev`
3. Run `npm run check` and `npm run build` before pushing
4. Open a pull request into `dev`

Want a repo added as a ready-made guide? Open an issue with its `owner/name`.

## Author

Made by **Tojan Abu Gholah** · [GitHub @Tojan-Naiem](https://github.com/Tojan-Naiem)

If Pudgit helped you make your first contribution, a ⭐ on the repo means a lot.
