import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { FAQS } from './pages/Home';

/** Used only at build time by scripts/prerender.mjs to turn the home page into static HTML. */
export function render() {
  return renderToString(<StrictMode><App /></StrictMode>);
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
      sameAs: ['https://github.com/Tojan-Naiem/pudgit'],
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
