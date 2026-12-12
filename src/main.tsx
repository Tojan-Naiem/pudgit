import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { inject } from '@vercel/analytics';
import App from './App';
import '@fontsource/geist-sans/latin-400.css';
import '@fontsource/geist-sans/latin-500.css';
import '@fontsource/geist-sans/latin-600.css';
import '@fontsource/geist-mono/latin-400.css';
import '@fontsource/silkscreen/latin-400.css';
import '@fontsource/silkscreen/latin-700.css';
import './styles.css';

import type { GuideData } from './types';

const root = document.getElementById('root')!;

// Saved guide pages (/r/owner/repo) carry their guide as JSON so the first render matches the HTML.
let initial: GuideData | undefined;
try { const el = document.getElementById('pudgit-data'); if (el?.textContent) initial = JSON.parse(el.textContent); } catch { /* ignore */ }
const app = <StrictMode><App initial={initial} /></StrictMode>;

// Pages are prerendered at build time; hydrate them so search engines and AI crawlers get real HTML
// and visitors get an instant first paint. A guide opened on another chapter (?part=) starts fresh,
// because the prerendered HTML shows the overview.
const otherChapter = !!initial && !!new URLSearchParams(location.search).get('part');
if (root.hasChildNodes() && !otherChapter) hydrateRoot(root, app);
else { root.textContent = ''; createRoot(root).render(app); }

// Vercel Web Analytics: visitors and page views, including in-app navigation (no cookies).
// Injected outside React so it cannot affect hydration of the prerendered HTML.
inject();
