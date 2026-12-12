# Pudgit

Paste a GitHub repo link and get a contribution guide written by Groq, for your level:
entry difficulty, four contribution levels with first tasks, a skills table (including whether
things like multithreading are really needed), an architecture diagram, setup, a year-by-year
history, team and bus factor, PR and issue stats, scalability, study topics with resources, and
a first-PR checklist, plus real open issues sorted under each level. Guides open on their own page
(`/?repo=owner/name`) and save as a formal PDF. Popular repos can be saved as ready-made guides with
their own search-friendly page at `/r/owner/name`.

The site is guided by the Pudgits, four clay characters, one per level:
Pip (Beginner), Mo (Intermediate), Forky (Advanced) and Sage (Expert).
Pick yours on the home page and every guide shows your own first steps.

## Stack
- **Front end:** React 18 + TypeScript + Vite, self-hosted fonts, Mermaid (loaded only on guide pages)
- **Server:** two Vercel functions in `api/`: GitHub data and Groq
- **SEO/GEO:** the home page and every saved guide are prerendered to static HTML at build time,
  with JSON-LD (WebSite, WebApplication, HowTo, FAQPage; TechArticle and breadcrumbs on guides),
  Open Graph and Twitter cards, a sitemap, robots.txt and `llms.txt` for AI search engines
- **No database:** saved guides are JSON files in `public/guides/`

## Files
```
index.html               HTML shell with SEO meta tags
src/App.tsx              views and the guide-building flow
src/pages/               Home, Loading, Guide
src/components/          Pudgits (characters), Issues, Mermaid, HistoryChart, PrintDoc (PDF report)
src/data/library.json    index of saved guides (generated, but commit it)
src/lib/                 API client, storage, helpers
src/entry-server.tsx     prerender entry + structured data
scripts/prerender.mjs    writes the static home page, one page per saved guide, sitemap.xml, robots.txt
scripts/library.mjs      builds src/data/library.json from public/guides
scripts/save-guide.mjs   generates guides and saves them to public/guides (npm run save)
scripts/check.mjs        CI checks: saved guides are valid, prompts fit Groq's free limits
public/guides/           saved guides, one JSON file per repo (owner/name.json, lowercase)
.github/workflows/ci.yml CI on every push and pull request
public/                  favicon, icons, og.png, site.webmanifest, llms.txt
api/repo.js              reads the repo from the GitHub API (server side)
api/guide.js             sends one part of the guide to Groq and returns JSON
lib/prompts.js           the Groq prompts, in five parts: core, arch, topics, issues, years
```

## Run locally
```
npm install
npm run dev        # UI only (no /api)
npx vercel dev     # UI + API functions, reads .env.local
npm run build      # typecheck, build, prerender
npm run check      # the same checks CI runs
```

## Ready-made guides
Saved guides load instantly, cost no Groq calls for visitors, and each gets its own page that
Google can index (`/r/owner/name`). Put `GROQ_API_KEY` and `GITHUB_TOKEN` in a `.env` file, then:
```
npm run save -- facebook/react vercel/next.js     # save these repos
npm run save -- --list guides.txt                  # one owner/repo per line
npm run save -- --issues                           # re-sort open issues in all saved guides (cheap)
npm run save -- --refresh                          # regenerate all saved guides
```
Commit `public/guides/` and `src/data/library.json` and push. The free Groq plan writes a guide
in about 1 to 3 minutes, so a batch of 30 takes an hour or so. Open issues go stale quickly:
run `--issues` every week or two. Visitors can also press "Check for new issues" on any guide.

## Branches, CI and deployment
- **`dev`** is where new work goes. Push to it freely: CI runs, nothing is deployed.
- **`main`** is production. Every push to `main` is deployed by Vercel.
- To release: open a pull request from `dev` into `main`, wait for the green CI check, merge.

CI (`.github/workflows/ci.yml`) installs, checks the saved guides and the Groq token budgets,
loads the API functions, typechecks, builds, and makes sure every saved guide got its page and
sitemap entry. To make sure nothing broken reaches production, protect `main` on GitHub
(Settings, then Branches, then add a rule for `main`) and require the "Check and build" status
check before merging.

## Deploy on Vercel (free)
1. Import this repo on vercel.com (Add New, then Project). Vercel picks up `vercel.json`.
   In Settings, then Git, make sure the Production Branch is `main`. `vercel.json` turns off
   deployments from `dev`.
2. Settings, then Environment Variables:
   - `GROQ_API_KEY`: from console.groq.com
   - `GITHUB_TOKEN`: a fine-grained token with public-repo read access
   - `SITE_URL`: your final address, for example `https://pudgit.dev` (used for canonical
     links, the sitemap and social cards; defaults to the Vercel production URL)
   - optional `GROQ_MODEL` (default `openai/gpt-oss-120b`)
3. Redeploy.

## Getting it on Google
1. Add your domain in Google Search Console and verify it.
2. Submit `https://YOUR-SITE/sitemap.xml`.
3. Use URL Inspection on the home page and request indexing.
4. Check the structured data with Google's Rich Results Test.

## Groq free plan
The free plan allows about 8,000 tokens per minute on gpt-oss-120b, so a guide is written in four
calls of under 8K tokens each (five, with issue sorting). When Groq asks to wait, the page counts down and continues on its
own. A guide takes about 1 to 3 minutes on the free plan and seconds on a paid plan.
Guides built on the site, your Pudgit and your checklist ticks are saved only in the visitor's
browser. Only guides you save with `npm run save` are public.
