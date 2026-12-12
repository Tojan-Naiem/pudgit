import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { FAQS } from './pages/Home';
import type { GuideData } from './types';
import { CREW, LVL, difficultyOf, issuePicks } from './lib/util';

/** Used only at build time by scripts/prerender.mjs to turn the home page into static HTML. */
export function render(guide?: GuideData) {
  return renderToString(<StrictMode><App initial={guide} /></StrictMode>);
}

/** Head tags and structured data for a saved guide page (/r/owner/repo). */
export function guideHead(siteUrl: string, slug: string, g: GuideData) {
  const site = siteUrl.replace(/\/$/, '');
  const url = `${site}/r/${slug}`;
  const name = `${g.ctx.owner}/${g.ctx.repo}`;
  const { d, lvl } = difficultyOf(g);
  const label = g.ai.difficultyLabel || LVL[lvl];
  const picks = issuePicks(g);
  const title = `How to contribute to ${name} · Pudgit guide`;
  const first = (g.ai.summary || g.ctx.desc || '').split(/(?<=\.)\s/)[0];
  const description = (`${first} Entry difficulty: ${label} (${d.toFixed(1)} of 4). Skill levels, first tasks${picks.length ? `, ${picks.length} open issues sorted by level` : ''}, architecture, history and a first-PR checklist.`).slice(0, 300);
  const iso = new Date(g.meta?.at || Date.now()).toISOString();
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'TechArticle', '@id': url + '#guide', url, headline: `How to contribute to ${name}`, description,
      inLanguage: 'en', datePublished: iso, dateModified: iso, proficiencyLevel: label,
      author: { '@type': 'Organization', name: 'Pudgit', url: site + '/' },
      publisher: { '@type': 'Organization', name: 'Pudgit', url: site + '/', logo: { '@type': 'ImageObject', url: site + '/icon-512.png' } },
      isPartOf: { '@type': 'WebSite', '@id': site + '/#website', name: 'Pudgit', url: site + '/' },
      image: site + '/og.png',
      about: {
        '@type': 'SoftwareSourceCode', name, codeRepository: g.ctx.url, description: g.ctx.desc || undefined,
        programmingLanguage: g.ctx.lang || undefined, license: g.ctx.license || undefined,
      },
      ...(g.ai.levels?.length ? {
        hasPart: g.ai.levels.slice(0, 4).map((l, i) => ({ '@type': 'WebPageElement', name: `${LVL[i + 1]} (${CREW[i].n})`, text: l.fit })),
      } : {}),
    },
    {
      '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Pudgit', item: site + '/' },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: site + '/#library' },
        { '@type': 'ListItem', position: 3, name, item: url },
      ],
    },
  ];
  return {
    url, title, description,
    jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c'),
    data: JSON.stringify(g).replace(/</g, '\\u003c'),
  };
}

/** Structured data for search engines and AI answer engines. Built from the same text the page shows. */
export function jsonLd(siteUrl: string) {
  const url = siteUrl.replace(/\/$/, '') + '/';
  const graph = [
    {
      '@type': 'WebSite', '@id': url + '#website', url, name: 'Pudgit',
      description: 'Contribution guides for any public GitHub repository, written for your skill level.',
      inLanguage: 'en',
    },
    {
      '@type': 'WebApplication', '@id': url + '#app', name: 'Pudgit', url,
      applicationCategory: 'DeveloperApplication', operatingSystem: 'Any (web browser)',
      browserRequirements: 'Requires JavaScript',
      description:
        'Pudgit turns any public GitHub repository into a contribution guide: entry difficulty, four skill levels with first tasks, required skills, an architecture diagram, setup steps, a year-by-year project history, team and pull request statistics, scalability, study topics with resources, and a first pull request checklist. Guides can be saved as a PDF.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      featureList: [
        'Entry difficulty score for contributing to a repository',
        'Four contribution levels (Beginner, Intermediate, Advanced, Expert) with first tasks',
        'Skills table showing how deep each skill must go and whether it is needed',
        'Architecture diagram with real file names',
        'Year-by-year history of commits, contributors and releases',
        'Bus factor, core team tenure and pull request merge rate',
        'Study topics with diagrams and resources',
        'Official PDF export',
      ],
      isAccessibleForFree: true,
      sameAs: ['https://github.com/Tojan-Naiem/pudgit', 'https://www.linkedin.com/company/pudgit/'],
    },
    {
      '@type': 'HowTo', name: 'How to get a contribution guide for a GitHub repository with Pudgit',
      step: [
        { '@type': 'HowToStep', position: 1, name: 'Paste a link', text: 'Paste the link of any public GitHub repository, such as github.com/owner/repo.' },
        { '@type': 'HowToStep', position: 2, name: 'Let Pudgit read the repo', text: 'Pudgit reads the code, the commit history, the team, pull requests, CI and the contribution rules.' },
        { '@type': 'HowToStep', position: 3, name: 'Read, share or save', text: 'Open the guide, share its link, or save it as a PDF.' },
      ],
    },
    {
      '@type': 'FAQPage', '@id': url + '#faq',
      mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ];
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
