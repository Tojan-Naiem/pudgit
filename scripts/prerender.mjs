// Runs after `vite build`. Renders the home page to static HTML so search engines and
// AI crawlers read real content without running JavaScript, fills in the site URL,
// and writes sitemap.xml and robots.txt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

const site = (process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL)
  || 'https://pudgit.vercel.app').replace(/\/$/, '');

const { render, jsonLd } = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href);

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
html = html
  .replace('<!--app-->', render())
  .replace('<!--jsonld-->', jsonLd(site))
  .replaceAll('__SITE_URL__', site);
fs.writeFileSync(path.join(dist, 'index.html'), html);

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(dist, 'sitemap.xml'),
`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${site}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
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
const llms = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8').replaceAll('__SITE_URL__', site);
fs.writeFileSync(path.join(dist, 'llms.txt'), llms);
fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true });
console.log('Prerendered home page for', site);
