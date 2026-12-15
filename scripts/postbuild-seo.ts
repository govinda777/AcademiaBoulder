import { createClient } from '@sanity/client';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const BASE_URL = 'https://academiaboulder.com';
const DIST_DIR = path.join(process.cwd(), 'dist');

const client = createClient({
  projectId: process.env.VITE_SANITY_PROJECT_ID || '4y88u6cf',
  dataset: process.env.VITE_SANITY_DATASET || 'production',
  useCdn: false,
  apiVersion: '2023-05-03',
});

function escapeHtml(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function replaceMeta(html: string, title: string, description: string, canonicalUrl: string): string {
  const safeTitle = escapeHtml(title);
  const safeDesc = escapeHtml(description);
  const safeUrl = escapeHtml(canonicalUrl);

  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${safeTitle}</title>`)
    .replace(/<meta name="description" content="[^"]*"/, `<meta name="description" content="${safeDesc}"`)
    .replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="${safeUrl}"`)
    .replace(/<meta property="og:url" content="[^"]*"/, `<meta property="og:url" content="${safeUrl}"`)
    .replace(/<meta property="og:title" content="[^"]*"/, `<meta property="og:title" content="${safeTitle}"`)
    .replace(/<meta property="og:description" content="[^"]*"/, `<meta property="og:description" content="${safeDesc}"`)
    .replace(/<meta name="twitter:url" content="[^"]*"/, `<meta name="twitter:url" content="${safeUrl}"`)
    .replace(/<meta name="twitter:title" content="[^"]*"/, `<meta name="twitter:title" content="${safeTitle}"`)
    .replace(/<meta name="twitter:description" content="[^"]*"/, `<meta name="twitter:description" content="${safeDesc}"`)
    .replace(/<link rel="alternate" hreflang="pt-BR" href="[^"]*"/, `<link rel="alternate" hreflang="pt-BR" href="${safeUrl}"`);
}

function injectRootContent(html: string, content: string): string {
  return html.replace('<div id="root"></div>', `<div id="root">${content}</div>`);
}

async function postbuildSeo() {
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(indexPath)) {
    throw new Error(`dist/index.html not found at ${indexPath}. Run vite build first.`);
  }

  const baseHtml = fs.readFileSync(indexPath, 'utf-8');

  // 1. Always create 404.html SPA fallback for GitHub Pages
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), baseHtml);
  console.log('Created dist/404.html SPA fallback.');

  // 2. Fetch Sanity content for static SEO pre-rendering
  let siteSettings: any = null;
  let hero: any = null;
  let about: any = null;
  let programs: any[] = [];
  let faq: any = null;

  try {
    [siteSettings, hero, about, programs, faq] = await Promise.all([
      client.fetch(`*[_type == "siteSettings"][0]{ siteName, siteDescription, contactInfo, socialMedia }`),
      client.fetch(`*[_type == "heroSection"][0]{ tagline, subtitle, title }`),
      client.fetch(`*[_type == "aboutSection"][0]{ mainSection { title, description, mission, vision, values } }`),
      client.fetch(`*[_type == "program"] | order(order asc){ title, "slug": slug.current, shortDescription, description, features, schedule, pricing }`),
      client.fetch(`*[_type == "faqSection"][0]{ title, faqs[]{ question, answer } }`),
    ]);
  } catch (err) {
    console.error('Warning: failed to fetch Sanity content for pre-rendering; keeping base HTML.', err);
    return;
  }

  // 3. Inject semantic initial HTML into dist/index.html
  const programLinksHtml = (programs || [])
    .filter((p) => p?.slug && p?.title)
    .map((p) => {
      const href = `/programas/${encodeURIComponent(p.slug)}`;
      return `<li><a href="${href}">${escapeHtml(p.title)}</a>${p.shortDescription ? ` — ${escapeHtml(p.shortDescription)}` : ''}</li>`;
    })
    .join('');

  const faqHtml = (faq?.faqs || [])
    .filter((item: any) => item?.question)
    .map((item: any) => `<dt>${escapeHtml(item.question)}</dt>${item.answer ? `<dd>${escapeHtml(item.answer)}</dd>` : ''}`)
    .join('');

  const homeSeoContent = `
    <main>
      <header>
        <h1>${escapeHtml(hero?.title || siteSettings?.siteName || 'Academia Boulder — Escalada e Cross Training em Sorocaba')}</h1>
        ${hero?.subtitle ? `<p>${escapeHtml(hero.subtitle)}</p>` : ''}
        ${hero?.tagline ? `<p>${escapeHtml(hero.tagline)}</p>` : ''}
      </header>
      ${about?.mainSection?.description ? `<section><h2>${escapeHtml(about.mainSection.title || 'Sobre a Academia Boulder')}</h2><p>${escapeHtml(about.mainSection.description)}</p></section>` : ''}
      ${programLinksHtml ? `<section><h2>Modalidades e Programas</h2><ul>${programLinksHtml}</ul></section>` : ''}
      ${faqHtml ? `<section><h2>${escapeHtml(faq?.title || 'Perguntas Frequentes')}</h2><dl>${faqHtml}</dl></section>` : ''}
      ${siteSettings?.contactInfo?.address ? `<footer><p>${escapeHtml(siteSettings.contactInfo.address)}</p></footer>` : ''}
    </main>
  `.trim();

  fs.writeFileSync(indexPath, injectRootContent(baseHtml, homeSeoContent));
  console.log('Pre-rendered initial SEO content into dist/index.html.');

  // 4. Pre-render each /programas/:slug/index.html so GitHub Pages returns HTTP 200
  for (const program of programs || []) {
    if (!program?.slug || !program?.title) continue;

    const encodedSlug = encodeURIComponent(program.slug);
    const canonicalUrl = `${BASE_URL}/programas/${encodedSlug}`;
    const pageTitle = `${program.title} | Academia Boulder`;
    const pageDesc =
      program.shortDescription ||
      (typeof program.description === 'string' ? program.description.slice(0, 160) : '') ||
      'Programa de treinamento na Academia Boulder em Sorocaba.';

    const featuresHtml = Array.isArray(program.features)
      ? `<ul>${program.features.map((f: string) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>`
      : '';

    const programSeoContent = `
      <main>
        <nav><a href="/">Academia Boulder</a></nav>
        <h1>${escapeHtml(program.title)}</h1>
        ${program.shortDescription ? `<p>${escapeHtml(program.shortDescription)}</p>` : ''}
        ${typeof program.description === 'string' ? `<p>${escapeHtml(program.description)}</p>` : ''}
        ${featuresHtml}
      </main>
    `.trim();

    const programHtml = injectRootContent(
      replaceMeta(baseHtml, pageTitle, pageDesc, canonicalUrl),
      programSeoContent,
    );

    const outDir = path.join(DIST_DIR, 'programas', program.slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), programHtml);
    console.log(`Pre-rendered dist/programas/${program.slug}/index.html`);
  }
}

postbuildSeo().catch((err) => {
  console.error('postbuild-seo failed:', err);
  process.exit(1);
});
