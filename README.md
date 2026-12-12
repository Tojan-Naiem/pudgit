# Pudgit

Paste a GitHub repo link and get a contribution guide written by Groq: entry difficulty, four
contribution levels, a skills table (including whether multithreading etc. is really needed),
an architecture diagram, setup, a year-by-year history, team and bus factor, PR and issue stats,
scalability, study topics with diagrams and resources, and a first-PR checklist.
The guide opens on its own page (`/?repo=owner/name`, shareable) and saves as a PDF.

The site is guided by the Pudgits, four clay characters, one per contribution level:
Pip (Beginner), Mo (Intermediate), Forky (Advanced) and Sage (Expert).

## Files
- `index.html`: the whole front end (home page, guide page, PDF print styles)
- `api/repo.js`: reads the repo from the GitHub API (server side)
- `api/guide.js`: sends one part of the guide to Groq and returns JSON
- `lib/prompts.js`: the prompts, split into 4 parts: core, arch, topics, years

## Deploy on Vercel (free)
1. Push this folder to a GitHub repo.
2. On vercel.com: Add New, then Project, import the repo, then Deploy (no build settings needed).
3. Project, then Settings, then Environment Variables:
   - `GROQ_API_KEY`: from console.groq.com, under API Keys
   - `GITHUB_TOKEN`: a fine-grained token with public-repo read-only access (gives 5,000 GitHub requests an hour)
   - optional `GROQ_MODEL` (default `openai/gpt-oss-120b`)
4. Redeploy. Open your site, paste a link, press Build the guide.

Local: `npm i -g vercel`, put the variables in `.env.local`, then run `vercel dev`.

## Groq free plan
The free plan allows about 8,000 tokens per minute on gpt-oss-120b, so the guide is written in
4 calls of under 8K tokens each. When Groq says "wait", the page counts down and continues on
its own. A full guide takes about 1 to 3 minutes on the free plan and seconds on a paid plan.
Finished guides are cached in the visitor's browser; Regenerate makes a fresh one.

## Save as PDF
The Save as PDF button opens the browser's print dialog. Choose "Save as PDF" there. The PDF is a
formal A4 report: cover page with key figures, numbered sections, tables, page numbers, and the
full history chart, diagrams and resource links, with small Pudgit touches.
