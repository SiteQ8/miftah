// Writes the guide, the console and the samples under docs/ from the output of the
// tool itself, so they show what it really says. The front page, docs/index.html and
// docs/ar/, is written by hand.
import fs from 'node:fs';
import path from 'node:path';

import { scanTree } from '../src/scan.js';
import { buildConsole } from '../src/console.js';
import { assemble, toHtml, toMarkdown } from '../src/report.js';
import { toRegister } from '../src/register.js';
import { parseEstate, scanEstate, summariseEstate } from '../src/estate.js';
import { toBrief } from '../src/brief.js';
import { buildCbom } from '../src/cbom.js';
import { VERSION } from '../src/index.js';

const ROOT = path.join(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs');

const scan = scanTree(path.join(ROOT, 'examples', 'sample-estate'));
// The samples name the estate by its path in the repository, wherever this
// checkout happens to sit.
scan.target = 'examples/sample-estate';
const profile = { shelfLife: 10, migrationYears: 5, crqcYear: 2033, exposure: 'internet' };

// ----------------------------------------------------------------- samples
fs.writeFileSync(path.join(DOCS, 'console.html'), buildConsole(scan, { home: './' }));
fs.writeFileSync(path.join(DOCS, 'sample-scan.json'), JSON.stringify(scan, null, 2));
fs.writeFileSync(path.join(DOCS, 'sample-cbom.json'), JSON.stringify(buildCbom(scan, { profile }), null, 2));

const report = assemble(scan, profile);
const judged = assemble(scan, profile, new Date(), { level: 'moderate' });
for (const locale of ['en', 'ar']) {
  fs.writeFileSync(path.join(DOCS, `sample-ncs2-${locale}.html`), toHtml(judged, locale));
  fs.writeFileSync(path.join(DOCS, `sample-register-${locale}.csv`), toRegister(judged, locale));
  fs.writeFileSync(path.join(DOCS, `sample-report-${locale}.html`), toHtml(report, locale));
  fs.writeFileSync(path.join(DOCS, `sample-report-${locale}.md`), toMarkdown(report, locale));
}

const estateFile = path.join(ROOT, 'examples', 'estate', 'estate.json');
const estate = parseEstate(fs.readFileSync(estateFile, 'utf8'));
const summary = summariseEstate(await scanEstate(estate, { base: path.dirname(estateFile) }), { ...profile, ...estate.profile });
for (const locale of ['en', 'ar']) fs.writeFileSync(path.join(DOCS, `sample-brief-${locale}.html`), toBrief(summary, locale));

// ------------------------------------------------------- the frame of a page
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// One command may take a second line on a phone, but not in the middle of an option.
const oneLine = (code) => esc(code).replace(/--[a-z-]+(?: [^\s-]\S*)?/g, '<span class="nb">$&</span>');
const snippet = (code) => `<div class="snippet${code.includes('\n') ? '' : ' one'}"><pre>${code.includes('\n') ? esc(code) : oneLine(code)}</pre><button class="copy" type="button">Copy</button></div>`;

const STYLE = fs.readFileSync(path.join(import.meta.dirname, 'site.css'), 'utf8');

const COPY = `document.querySelectorAll('.copy').forEach(function (button) {
  button.addEventListener('click', function () {
    var code = button.parentNode.querySelector('pre').textContent;
    var done = function () {
      button.textContent = 'Copied';
      setTimeout(function () { button.textContent = 'Copy'; }, 1600);
    };
    if (navigator.clipboard) { navigator.clipboard.writeText(code).then(done); return; }
    var area = document.createElement('textarea');
    area.value = code;
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); done(); } finally { document.body.removeChild(area); }
  });
});`;

function write(name, { title, description, heading, lead, main, script = '' }) {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="https://siteq8.github.io/miftah/share-en.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" type="image/svg+xml" href="mark.svg">
<style>
${STYLE}</style>
</head>
<body>

<header class="inner">
  <nav>
    <a class="brand" href="./">Miftah</a>
    <a href="./">How it works</a>
    <a href="console.html">Console</a>
    <a href="sample-report-en.html">Sample report</a>
    <a href="https://github.com/SiteQ8/miftah">GitHub</a>
  </nav>
  <div class="top">
    <h1>${heading}</h1>
    <p class="lead">${lead}</p>
  </div>
</header>

<main class="inner">
${main}
</main>

<footer>
  <div class="inner">
    <span>Miftah ${VERSION}, by <a href="https://github.com/SiteQ8">Ali AlEnezi</a></span>
    <span>MIT licence</span>
  </div>
</footer>

<script>
${COPY}
${script}</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(DOCS, name), html);
  return html.length;
}

// ------------------------------------------------------- the get started page
// The pipeline files are read from the ones people copy, so the page and the
// repository say the same.
const ci = (name) => fs.readFileSync(path.join(ROOT, 'examples', 'ci', name), 'utf8').trim();
const step = (number, title, body) => `<section class="step" id="step-${number}">
  <b>${number}</b>
  <div>
    <h2>${title}</h2>
${body}
  </div>
</section>`;

const start = write('start.html', {
  title: 'Run Miftah on your repository',
  description: 'Four steps to a cryptographic inventory and a pipeline check that fails only when something weak is added.',
  heading: 'Run it on your repository',
  lead: 'Four steps: first an inventory of your cryptography, then a check in the pipeline that fails only when something weak is added.',
  main: `${step(1, 'Scan', `    <p>There is nothing to install or configure, and nothing leaves your machine. It needs Node 18 or later.</p>
    ${snippet('npx github:SiteQ8/miftah scan .')}
    <p>It prints the number of assets, the years of exposure and the assets with the highest risk. Add <code>--html report.html</code> for a report to hand to someone, or <code>--cbom cbom.json</code> for an inventory in CycloneDX 1.6 that your SBOM tools can read.</p>`)}

${step(2, 'Accept what is there today', `    <p>On code with some history the check would fail from the first run, and sooner or later someone would remove it. So record what is there today in a baseline.</p>
    ${snippet('npx github:SiteQ8/miftah baseline .\ngit add .miftah-baseline.json\ngit commit -m "Accept current cryptography"')}
    <p>From then on the build fails only on what is added later. Nothing is hidden: the accepted findings stay in the report and the CBOM, and every run says how many the baseline covers and how many of them are fixed.</p>
    <p>Each entry names its rule, file and title, so a reviewer can see in the pull request what is being accepted. Delete an entry and the build fails on it again.</p>
    <p>The line number is not part of an entry, so moving code does not disturb the baseline. The file and the key size are, so the same call in another file counts as new. An accepted certificate counts as new again when it has less than 90 days left, less than 30, and when it has expired. <code class="nb">miftah baseline . --prune</code> removes the entries that are fixed.</p>`)}

${step(3, 'Put it in the pipeline', `    <p>Copy the one that fits. All three check against the baseline, and the GitHub workflow also sends the findings to code scanning.</p>
    <div class="tabs" role="tablist" aria-label="Pipeline">
      <button type="button" role="tab" id="tab-gha" aria-controls="gha" aria-selected="true">GitHub Actions</button>
      <button type="button" role="tab" id="tab-gl" aria-controls="gl" aria-selected="false">GitLab CI</button>
      <button type="button" role="tab" id="tab-pc" aria-controls="pc" aria-selected="false">Pre-commit hook</button>
    </div>
    <div id="gha" role="tabpanel" aria-labelledby="tab-gha">${snippet(ci('github-actions.yml'))}</div>
    <div id="gl" role="tabpanel" aria-labelledby="tab-gl" hidden>${snippet(ci('gitlab-ci.yml'))}</div>
    <div id="pc" role="tabpanel" aria-labelledby="tab-pc" hidden>${snippet(ci('pre-commit.sh'))}</div>
    <table>
      <thead><tr><th>Exit code</th><th>Meaning</th></tr></thead>
      <tbody>
        <tr><td><code>0</code></td><td>Nothing new at or above the level you set</td></tr>
        <tr><td><code>1</code></td><td>Something new at or above <code class="nb">--fail-on</code></td></tr>
        <tr><td><code>2</code></td><td>The scan could not run, for example because the baseline file is missing</td></tr>
      </tbody>
    </table>`)}

${step(4, 'Set your own numbers', `    <p>The defaults are ten years of secrecy, a migration of five years and a quantum computer in 2033. They are assumptions, so set them to your own case.</p>
    ${snippet('miftah scan . --shelf-life 25 --migration 7 --horizon 2035 --exposure internal')}
    <table>
      <thead><tr><th>Option</th><th>Meaning</th></tr></thead>
      <tbody>
        <tr><td><code class="nb">--shelf-life</code></td><td>Years the data must stay secret. Medical records and legal archives need many, a session token almost none.</td></tr>
        <tr><td><code class="nb">--migration</code></td><td>Years a full migration will take in your organisation.</td></tr>
        <tr><td><code class="nb">--horizon</code></td><td>The year a quantum computer that breaks RSA is assumed to exist.</td></tr>
        <tr><td><code class="nb">--exposure</code></td><td><code>internet</code>, <code>partner</code>, <code>internal</code> or <code>airgapped</code>. A closer network lowers the risk, but never to zero.</td></tr>
      </tbody>
    </table>`)}

<section id="estate">
  <h2>Read a whole organisation</h2>
  <p>Name the systems in one file, each with its folder, its endpoints or a saved scan, and say what a scan cannot know: who owns it, what data it holds, how many years that data must stay secret and when the move is due.</p>
  ${snippet('miftah estate estate.json --brief brief.html --cbom cbom.json --register assets.csv')}
  <p>The brief is for the people who decide. It says which systems are exposed and for how long, what needs a decision, the plan with its dates, what the scan did not see, and what it gives an assessor for the controls on cryptography and quantum computing in CORF, the framework of the Central Bank of Kuwait. <code class="nb">--lang ar</code> writes it in Arabic.</p>
  <p>Look at <a href="sample-brief-en.html">a sample of the brief</a> or at <a href="https://github.com/SiteQ8/miftah/tree/main/examples/estate">the file behind it</a>.</p>
</section>

<section id="ncs2">
  <h2>Judge it by the Saudi standard</h2>
  <p>The National Cybersecurity Authority of Saudi Arabia published NCS-2:2026 in December 2026, with two levels. An entity picks its level by the nature and the sensitivity of its data.</p>
  ${snippet('miftah scan . --standard ncs2 --level moderate --html report.html --register assets.csv')}
  <p>The report says what the level does not accept, with the number of the section and what it accepts in its place, and the replacements in the rest of the report follow the same level. <code class="nb">--fail-on standard</code> fails a build when the standard refuses something, and with a baseline only when that something is new.</p>
  <p>The register is a spreadsheet of the cryptographic assets. The scan fills what it knows, and the owner, the data, the supplier and the date of the move stay empty for the people who know the systems. If the Saudi Central Bank supervises you, the same report sets out the four measures of its circular on quantum computing and the dates of two of them: the assets identified and classified by 31 December 2026, and the risk assessment by 31 March 2027.</p>
  <p>Look at <a href="sample-ncs2-en.html">a sample of the report</a> and <a href="sample-register-en.csv">of the register</a>, or read <a href="https://nca.gov.sa/en/regulatory-documents/frameworks-and-standard-list/ncs/">the standard itself</a>.</p>
</section>

<section id="wrong">
  <h2>When the result looks wrong</h2>
  <div class="answers">
    <div>
      <h3>It found more than a thousand findings</h3>
      <p>Look at the paths first. Bundled or copied code outside the usual folders is the common cause, and <code>--exclude</code> or a line in <code>.miftahignore</code> leaves it out. Lockfiles are skipped already, because a <code>package-lock.json</code> holds a <code>sha512</code> hash for every package.</p>
    </div>
    <div>
      <h3>It flagged our own list of weak algorithms</h3>
      <p>Such a list, a test that checks the list, and a file named <code>vulnerable_config.env</code> are recognised and given a lower severity. They are not dropped, because a real key in a test file is still a real key. <code>--strict</code> turns this off.</p>
    </div>
    <div>
      <h3>It flagged a placeholder</h3>
      <p>Values like <code>your-app-password</code> and <code>\${API_KEY}</code> are ignored. If another one gets through, accept it in the baseline and open an issue with the line.</p>
    </div>
    <div>
      <h3>It found nothing at all</h3>
      <p>Check the number of files in the summary. If it is zero, the code may be in a language or a format that Miftah does not read, and that is worth an issue too.</p>
    </div>
    <div>
      <h3>The build fails and we cannot fix it today</h3>
      <p>Run <code>miftah baseline .</code> and commit the file. The entry stays visible to whoever reviews it later, which a deleted check does not.</p>
    </div>
  </div>
</section>`,
  script: `
var tabs = document.querySelectorAll('.tabs button');
tabs.forEach(function (tab) {
  tab.addEventListener('click', function () {
    tabs.forEach(function (other) {
      other.setAttribute('aria-selected', String(other === tab));
      document.getElementById(other.getAttribute('aria-controls')).hidden = other !== tab;
    });
  });
});
`
});

fs.writeFileSync(path.join(DOCS, '.nojekyll'), '');
console.log(`docs written: start ${start}, console ${fs.statSync(path.join(DOCS, 'console.html')).size} bytes`);
