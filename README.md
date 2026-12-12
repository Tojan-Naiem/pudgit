# Pudgit

Paste a GitHub repo link and get a contribution guide written by Groq, for your level:
entry difficulty, four contribution levels with first tasks, a skills table (including whether
things like multithreading are really needed), an architecture diagram, setup, a year-by-year
history, team and bus factor, PR and issue stats, scalability, study topics with resources, and
a first-PR checklist. Guides open on their own page (`/?repo=owner/name`) and save as a formal PDF.

The site is guided by the Pudgits, four clay characters, one per level:
Pip (Beginner), Mo (Intermediate), Forky (Advanced) and Sage (Expert).
Pick yours on the home page and every guide shows your own first steps.

## Stack
- **Front end:** React 18 + TypeScript + Vite, self-hosted fonts, Mermaid (loaded only on guide pages)
- **Server:** two Vercel functions in `api/`: GitHub data and Groq
- **SEO/GEO:** the home page is prerendered to static HTML at build time, with JSON-LD
  (WebSite, WebApplication, HowTo, FAQPage), Open Graph and Twitter cards, a sitemap, robots.txt
  and `llms.txt` for AI search engines

## Files
```
index.html               HTML shell with SEO meta tags
src/App.tsx              views and the guide-building flow
src/pages/               Home, Loading, Guide
src/components/          Pudgits (characters), Mermaid, HistoryChart, PrintDoc (PDF report)
src/lib/                 API client, storage, helpers
src/entry-server.tsx     prerender entry + structured data
scripts/prerender.mjs    writes the static home page, sitemap.xml and robots.txt
public/                  favicon, icons, og.png, site.webmanifest, llms.txt
api/repo.js              reads the repo from the GitHub API (server side)
api/guide.js             sends one part of the guide to Groq and returns JSON
lib/prompts.js           the Groq prompts, in four parts: core, arch, topics, years
```

## Run locally
```
npm install
npm run dev        # UI only (no /api)
npx vercel dev     # UI + API functions, reads .env.local
npm run build      # typecheck, build, prerender
```

## Deploy on Vercel (free)
1. Import this repo on vercel.com (Add New, then Project). Vercel picks up `vercel.json`.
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
calls of under 8K tokens each. When Groq asks to wait, the page counts down and continues on its
own. A guide takes about 1 to 3 minutes on the free plan and seconds on a paid plan.
Finished guides, your Pudgit and your checklist ticks are saved only in the visitor's browser.
