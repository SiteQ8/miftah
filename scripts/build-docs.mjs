// Writes the guide, the console and the samples under docs/ from the output of the tool itself,
// so they show what it really says. The words of the front page, docs/index.html and
// docs/ar/index.html, are written by hand, and scripts/front.mjs fills in what the tool says.
//
//   node scripts/build-sample.mjs && node scripts/build-docs.mjs
import fs from 'node:fs';
import path from 'node:path';

import { scanTree } from '../src/scan.js';
import { buildConsole } from '../src/console.js';
import { assemble, toHtml, toMarkdown } from '../src/report.js';
import { toRegister } from '../src/register.js';
import { summariseEstate } from '../src/estate.js';
import { toBrief } from '../src/brief.js';
import { buildPlan } from '../src/plan.js';
import { measureProgress } from '../src/progress.js';
import { measureGoals } from '../src/goals.js';
import { goalsToCsv, goalsToHtml, planToHtml, planToCsv, progressToHtml } from '../src/pages.js';
import { buildCbom } from '../src/cbom.js';
import { bankOn } from './build-sample.mjs';
import { fillFront } from './front.mjs';
import { guideAr } from './guide-ar.mjs';
import { guideEn } from './guide-en.mjs';

const ROOT = path.join(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const put = (name, text) => fs.writeFileSync(path.join(DOCS, name), text);

// A page of the tool carries its fonts. The samples on the site use the ones that are there.
const FONTS = ['archivo.woff2', 'noto-sans-arabic.woff2'].map((name) => ({ name, data: fs.readFileSync(path.join(ROOT, 'src', 'fonts', name)) }));
for (const { name, data } of FONTS) put(path.join('fonts', name), data);
const linked = (html) => FONTS.reduce((page, { name, data }) => page.replace(`data:font/woff2;base64,${data.toString('base64')}`, `fonts/${name}`), html);

// ----------------------------------------------------------------- samples
// All of them are of one day, so two builds differ only where the tool does.
const sample = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'console', 'sample.json'), 'utf8'));
const now = new Date(sample.scan.startedAt);

// One project
const project = scanTree(path.join(ROOT, 'examples', 'sample-estate'));
// The samples name the project by its path in the repository, wherever this checkout sits.
Object.assign(project, { target: 'examples/sample-estate', startedAt: sample.scan.startedAt, durationMs: 0 });
const profile = { shelfLife: 10, migrationYears: 5, crqcYear: 2033, exposure: 'internet' };
put('sample-scan.json', JSON.stringify(project, null, 2));
put('sample-cbom.json', JSON.stringify(buildCbom(project, { profile, now, serialNumber: 'urn:uuid:6d696674-6168-4000-8000-73616d706c65' }), null, 2));
const report = assemble(project, profile, now);
const judged = assemble(project, profile, now, { level: 'moderate' });

// A whole bank, first as it was in March and then as it is
const march = await bankOn('2026-03-01');
// The names of the bank in Arabic, also where the history has one behind the name of a policy
const names = sample.names.ar;
const inArabic = (value) => {
  if (typeof value === 'string') return value.split('|').map((part) => names[part] || part).join('|');
  if (Array.isArray(value)) return value.map(inArabic);
  return value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map((pair) => pair.map(inArabic))) : value;
};

for (const locale of ['en', 'ar']) {
  put(`sample-ncs2-${locale}.html`, linked(toHtml(judged, locale)));
  put(`sample-register-${locale}.csv`, toRegister(judged, locale));
  put(`sample-report-${locale}.html`, linked(toHtml(report, locale)));
  put(`sample-report-${locale}.md`, toMarkdown(report, locale));

  const [first, last] = [march, sample.scan].map((scan) => (locale === 'ar' ? { ...scan, estate: inArabic(scan.estate) } : scan));
  const own = { now, profile: last.profile };
  const plan = buildPlan(last, own);
  const goals = measureGoals(last, { ...own, history: locale === 'ar' ? inArabic(sample.history) : sample.history, plan });
  put(`sample-brief-${locale}.html`, linked(toBrief(summariseEstate(last, last.profile, now), locale)));
  put(`sample-plan-${locale}.html`, linked(planToHtml(plan, locale)));
  put(`sample-plan-${locale}.csv`, planToCsv(plan, locale));
  put(`sample-goals-${locale}.html`, linked(goalsToHtml(goals, locale)));
  put(`sample-goals-${locale}.csv`, goalsToCsv(goals, locale));
  put(`sample-progress-${locale}.html`, linked(progressToHtml(measureProgress([first, last], { profile: last.profile }), locale)));
}

put('console.html', buildConsole(sample.scan, { sample: true, home: './' }));
fillFront(sample);

// ------------------------------------------------------- the frame of a page
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const WORDS = {
  en: {
    dir: 'ltr', up: '', hash: '', copy: ['Copy', 'Copied'], other: ['ar', 'العربية', 'ar/start.html'],
    skip: 'Skip to the first step', brand: 'Miftah', how: 'How it works', sample: 'Sample report', code: 'Code', console: 'Open the console', contents: 'On this page', font: 'archivo'
  },
  ar: {
    dir: 'rtl', up: '../', hash: '#ar', copy: ['انسخ', 'نسخ'], other: ['en', 'English', '../start.html'],
    skip: 'انتقل إلى الخطوة الأولى', brand: 'مفتاح', how: 'شرحها', sample: 'مثال للتقرير', code: 'الشيفرة', console: 'افتح لوحة النتائج', contents: 'في هذه الصفحة', font: 'noto-sans-arabic'
  }
};

// What a guide is written with: a command to copy, a file to copy, a numbered step, a part
function kit(locale) {
  const [copy, copied] = WORDS[locale].copy;
  const box = (text, kind) => `<div class="cmd has${kind}" data-done="${copied}"><pre tabindex="0">${esc(text)}</pre><button type="button" hidden>${copy}</button></div>`;
  const parts = [];
  const part = (id, title, body, number = '') => {
    parts.push({ id, title, number });
    return `<section class="step" id="${id}"><h2>${number ? `<span class="no">${number}</span>` : ''}${title}</h2>\n${body}\n</section>`;
  };
  return {
    parts,
    group: (title) => { parts.push({ title }); return ''; },
    command: (...lines) => box(lines.join(' \\\n  '), ''),
    commands: (text) => box(text, ''),
    file: (text) => box(text, ' file'),
    ci: (name) => fs.readFileSync(path.join(ROOT, 'examples', 'ci', name), 'utf8').trim(),
    step: (number, title, body) => part(`step-${number}`, title, body, number),
    part,
    tabs: (label, list) => `<div class="tabs" role="tablist" aria-label="${label}">${list.map(({ id, name }, index) => `<button type="button" role="tab" id="tab-${id}" aria-controls="${id}" aria-selected="${index === 0}"${index ? ' tabindex="-1"' : ''}>${name}</button>`).join('')}</div>\n${list.map(({ id, text }, index) => `<div id="${id}" role="tabpanel" aria-labelledby="tab-${id}"${index ? ' hidden' : ''}>${box(text, ' file')}</div>`).join('\n')}`
  };
}

function writeGuide(name, locale, guide) {
  const own = WORDS[locale];
  const { up } = own;
  const tools = kit(locale);
  const { title, description, heading, lead, main } = guide(tools);
  const front = fs.readFileSync(path.join(DOCS, locale === 'ar' ? 'ar/index.html' : 'index.html'), 'utf8');
  const foot = front.slice(front.indexOf('<footer class="foot">'), front.indexOf('</footer>') + 9);
  const here = `https://siteq8.github.io/miftah/${name}`;
  const contents = tools.parts.map((part) => (part.id ? `<li><a href="#${part.id}">${part.number ? `<span class="no">${part.number}</span>` : ''}${part.title}</a></li>` : `<li class="group">${part.title}</li>`)).join('');
  put(name, `<!DOCTYPE html>
<html lang="${locale}" dir="${own.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${here}">
<link rel="alternate" hreflang="${own.other[0]}" href="https://siteq8.github.io/miftah/${locale === 'ar' ? '' : 'ar/'}start.html">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${here}">
<meta property="og:image" content="https://siteq8.github.io/miftah/share-${locale}.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0F3A2D">
<link rel="icon" type="image/svg+xml" href="${up}mark.svg">
<link rel="preload" href="${up}fonts/${own.font}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}page.css">
<script src="${up}copy.js" defer></script>
<script src="${up}parts.js" defer></script>
<script src="${up}tabs.js" defer></script>
</head>
<body class="guide">
<a class="skip" href="#step-1">${own.skip}</a>
<div class="opening">
  <header class="bar wrap"><a class="who" href="./">${own.brand}</a><nav><a class="code" href="./">${own.how}</a><a class="code" href="${up}sample-report-${locale}.html">${own.sample}</a><a class="code" href="https://github.com/SiteQ8/miftah">${own.code}</a><a href="${own.other[2]}" lang="${own.other[0]}" hreflang="${own.other[0]}">${own.other[1]}</a><a class="go" href="${up}console.html${own.hash}">${own.console}</a></nav></header>
  <div class="title wrap"><h1>${heading}</h1><p class="ask">${lead}</p></div>
</div>
<main class="book wrap">
<nav class="toc" aria-label="${own.contents}"><h2>${own.contents}</h2><ol>${contents}</ol></nav>
<div class="steps">
${main}
</div>
</main>
${foot}
</body>
</html>
`);
}

writeGuide('start.html', 'en', guideEn);
writeGuide('ar/start.html', 'ar', guideAr);

put('.nojekyll', '');
console.log(`docs written: console ${fs.statSync(path.join(DOCS, 'console.html')).size} bytes, guide ${fs.statSync(path.join(DOCS, 'start.html')).size} bytes`);
