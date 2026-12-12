// Runs after `vite build`. Renders the home page and every saved guide (public/guides) to
// static HTML so search engines and AI crawlers read real content without running JavaScript,
// fills in the site URL, and writes sitemap.xml, robots.txt and llms.txt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { savedGuides } from './library.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const site = (process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL)
  || 'https://pudgit.vercel.app').replace(/\/$/, '');

const { render, jsonLd, guideHead } = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href);

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Home page
fs.writeFileSync(path.join(dist, 'index.html'), template
  .replace('<!--app-->', render())
  .replace('<!--jsonld-->', jsonLd(site))
  .replaceAll('__SITE_URL__', site));

// One page per saved guide: dist/r/<owner>/<repo>.html, served at /r/<owner>/<repo>
const guides = savedGuides();
const pages = [];
for (const { slug, g } of guides) {
  const h = guideHead(site, slug, g);
  const setMeta = (html, attr, key, value) =>
    html.replace(new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(")`), `$1${esc(value)}$2`);
  let html = template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(h.title)}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${h.url}$2`)
    .replace('<!--app-->', render(g))
    .replace('<!--jsonld-->', h.jsonLd)
    .replace('<script type="module"', `<script id="pudgit-data" type="application/json">${h.data}</script>\n  <script type="module"`);
  html = setMeta(html, 'name', 'description', h.description);
  html = setMeta(html, 'property', 'og:type', 'article');
  html = setMeta(html, 'property', 'og:title', h.title);
  html = setMeta(html, 'property', 'og:description', h.description);
  html = setMeta(html, 'property', 'og:url', h.url);
  html = setMeta(html, 'name', 'twitter:title', h.title);
  html = setMeta(html, 'name', 'twitter:description', h.description);
  html = html.replaceAll('__SITE_URL__', site);
  const out = path.join(dist, 'r', slug + '.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  pages.push({ slug, name: `${g.ctx.owner}/${g.ctx.repo}`, url: h.url, at: g.meta?.at, desc: h.description });
}

const today = new Date().toISOString().slice(0, 10);
const day = (t) => (t ? new Date(t).toISOString().slice(0, 10) : today);
fs.writeFileSync(path.join(dist, 'sitemap.xml'),
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
${pages.map((p) => `  <url><loc>${p.url}</loc><lastmod>${day(p.at)}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`).join('\n')}
  <url><loc>${site}/llms.txt</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.3</priority></url>
</urlset>
`);
fs.writeFileSync(path.join(dist, 'robots.txt'),
`# Search engines and AI crawlers are welcome.
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${site}/sitemap.xml
`);
let llms = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8').replaceAll('__SITE_URL__', site);
if (pages.length) {
  llms = llms.trimEnd() + '\n\n## Ready-made guides\n\n' +
    pages.map((p) => `- [How to contribute to ${p.name}](${p.url}): ${p.desc}`).join('\n') +
    '\n\nEach guide is also available as JSON at ' + site + '/guides/<owner>/<repo>.json\n';
}
fs.writeFileSync(path.join(dist, 'llms.txt'), llms);
fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true });
console.log(`Prerendered the home page and ${pages.length} saved guide${pages.length === 1 ? '' : 's'} for ${site}`);
