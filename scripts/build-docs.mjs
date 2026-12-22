// Writes the website under docs/ from the output of the tool itself, so the pages
// show what the tool really says.
import fs from 'node:fs';
import path from 'node:path';

import { scanTree } from '../src/scan.js';
import { moscaDeficit, scoreEstate } from '../src/risk.js';
import { buildRoadmap, WAVES } from '../src/roadmap.js';
import { horizonStrip, compositionBar } from '../src/timeline.js';
import { THEME } from '../src/theme.js';
import { STRINGS } from '../src/i18n.js';
import { lookup } from '../src/catalog.js';
import { buildConsole } from '../src/console.js';
import { assemble, toHtml, toMarkdown } from '../src/report.js';
import { buildCbom } from '../src/cbom.js';
import { RULES } from '../src/rules.js';
import { VERSION } from '../src/index.js';

const ROOT = path.join(import.meta.dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const MEDIA = path.join(DOCS, 'media');
fs.mkdirSync(MEDIA, { recursive: true });

const scan = scanTree(path.join(ROOT, 'examples', 'sample-estate'));
// The samples name the estate by its path in the repository, wherever this
// checkout happens to sit.
scan.target = 'examples/sample-estate';
const profile = { shelfLife: 10, migrationYears: 5, crqcYear: 2033, exposure: 'internet' };
const mosca = moscaDeficit(profile);
const estate = scoreEstate(scan.assets, profile);
const month = new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

// ---------------------------------------------------------------- drawings
const ar = STRINGS.ar;
fs.writeFileSync(path.join(MEDIA, 'horizon-breached.svg'), horizonStrip(mosca));
fs.writeFileSync(
  path.join(MEDIA, 'horizon-clear.svg'),
  horizonStrip(moscaDeficit({ shelfLife: 3, migrationYears: 2, crqcYear: 2045 }))
);
fs.writeFileSync(
  path.join(MEDIA, 'horizon-rtl.svg'),
  horizonStrip(mosca, {
    rtl: true,
    labels: {
      migration: ar.migrationTime,
      shelf: ar.shelfLife,
      horizon: ar.horizonLabel,
      exposed: ar.exposed,
      today: ar.today
    }
  })
);
fs.writeFileSync(path.join(MEDIA, 'composition.svg'), compositionBar(estate.counts));

// ----------------------------------------------------------------- samples
fs.writeFileSync(path.join(DOCS, 'console.html'), buildConsole(scan, { home: './' }));
fs.writeFileSync(path.join(DOCS, 'sample-scan.json'), JSON.stringify(scan, null, 2));
fs.writeFileSync(path.join(DOCS, 'sample-cbom.json'), JSON.stringify(buildCbom(scan, { profile }), null, 2));

const report = assemble(scan, profile);
for (const locale of ['en', 'ar']) {
  fs.writeFileSync(path.join(DOCS, `sample-report-${locale}.html`), toHtml(report, locale));
  fs.writeFileSync(path.join(DOCS, `sample-report-${locale}.md`), toMarkdown(report, locale));
}

// ------------------------------------------------------- what both pages share
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// AES-256-GCM is one word, so it does not break at its hyphens.
const whole = (text) => esc(text).replace(/[A-Za-z0-9]+(?:-[A-Za-z0-9]+)+/g, '<span class="nb">$&</span>');
// One command may take a second line on a phone, but not in the middle of an option.
const oneLine = (code) => esc(code).replace(/--[a-z-]+(?: [^\s-]\S*)?/g, '<span class="nb">$&</span>');
const snippet = (code) => `<div class="snippet${code.includes('\n') ? '' : ' one'}"><pre>${code.includes('\n') ? esc(code) : oneLine(code)}</pre><button class="copy" type="button">Copy</button></div>`;

const COLOURS = {
  vault: THEME.vault, 'vault-raised': THEME.vaultRaised,
  'on-vault': THEME.onVault, 'on-vault-dim': THEME.onVaultDim,
  paper: THEME.paper, 'paper-line': THEME.paperLine,
  ink: THEME.ink, slate: THEME.slate,
  signal: THEME.signal, 'signal-dim': THEME.signalDim,
  live: THEME.live, 'live-deep': THEME.liveDeep,
  alarm: THEME.alarm, 'alarm-deep': THEME.alarmDeep,
  steel: THEME.steel, 'steel-deep': THEME.steelDeep
};
const STYLE = `:root {\n${Object.entries(COLOURS).map(([name, value]) => `  --${name}: ${value};`).join('\n')}\n}\n${fs.readFileSync(path.join(import.meta.dirname, 'site.css'), 'utf8')}`;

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

// The notice and the tour are written into the page by another script. They stay
// when the page is written again.
function guideParts(file) {
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const style = old.match(/<link rel="stylesheet" href="about\/guide\.css">\n/);
  const block = old.match(/<!-- guide -->[\s\S]*?<!-- \/guide -->\n/);
  return [style ? style[0] : '', block ? block[0] : ''];
}

function write(name, { title, description, hero, main, script = '', tour = false }) {
  const file = path.join(DOCS, name);
  const [guideStyle, guide] = guideParts(file);
  const link = (href, label) => `<a class="nav" href="${href}"${href === name ? ' aria-current="page"' : ''}>${label}</a>`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="https://siteq8.github.io/miftah/about/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="mark.svg">
<style>
${STYLE}</style>
${guideStyle}</head>
<body>

<div class="vault">
  <header class="bar inner">
    <a class="brand" href="./"><img src="mark.svg" width="38" height="38" alt="">Miftah <span lang="ar" dir="rtl">مفتاح</span></a>
    <nav>
      ${link('start.html', 'Get started')}
      ${link('console.html', 'Console')}
      ${link('sample-report-en.html', 'Sample report')}
      <a class="nav" href="https://github.com/SiteQ8/miftah">GitHub</a>
      <a class="nav" href="about/">About</a>${tour ? '\n      <button type="button" class="nav" data-tour>Tour</button>' : ''}
    </nav>
  </header>
${hero}
</div>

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
${guide}</body>
</html>
`;
  fs.writeFileSync(file, html);
  return html.length;
}

// --------------------------------------------------------------- the home page
const strip = (width) => horizonStrip(mosca, { theme: 'dark', width, inset: 16, fontFamily: 'Alexandria, system-ui, sans-serif' });

const VERDICTS = ['RSA', 'SHA-256', 'AES-256', 'MD5'].map(lookup);
const verdict = (value) => `<strong class="${value}">${value}</strong>`;

const { quantumBroken: broken, quantumWeakened: weakened, quantumResistant: resistant } = estate.counts;
const unjudged = scan.assets.filter((asset) => asset.quantum === 'unknown').map((asset) => asset.name);
const lower = (name) => (/^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name);
const listed = (names) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

const found = new Map(scan.assets.map((asset) => [asset.name, asset.occurrences]));
const worst = buildRoadmap(scan, profile).waves
  .flatMap((wave) => wave.items)
  .sort((a, b) => b.risk - a.risk)
  .slice(0, 6);

// The months of a wave, out of the 36 of the whole plan.
const months = (wave) => (wave.window.match(/\d+/g) || [0, 1]).map(Number);
const PLAN = Math.max(...WAVES.flatMap(months));
const percent = (value) => `${Number(((value / PLAN) * 100).toFixed(1))}%`;

const home = write('index.html', {
  title: 'Miftah, a cryptographic inventory for the move to post quantum',
  description: 'Miftah lists the cryptography in your code, certificates and live endpoints, and shows which of it a quantum computer breaks while your data must still stay secret.',
  tour: true,
  hero: `  <div class="hero inner">
    <h1>What cryptography you run, and what breaks first</h1>
    <p class="lead">Miftah reads your code, certificates and live endpoints and lists the algorithms it finds. Then it works out which of them a quantum computer would break while your data still has to stay secret.</p>
    <p class="go">
      <a class="first" href="start.html">Run it on your repository</a>
      <a href="console.html">Open the console</a>
    </p>
    ${snippet('npx github:SiteQ8/miftah scan .')}
    <figure class="strip">
      <div class="wide">${strip(1152)}</div>
      <div class="narrow">${strip(400)}</div>
      <figcaption>An example, worked out in ${month}. The data must stay secret for ${mosca.shelfLife} years, the migration takes ${mosca.migrationYears}, and a quantum computer exists in ${mosca.crqcYear}. Traffic recorded today can then be read for ${mosca.deficit} years in which it still matters.</figcaption>
    </figure>
  </div>`,
  main: `<section class="two" id="sum">
  <div>
    <h2>The sum behind it</h2>
    <p>Nobody knows in which year a quantum computer will break RSA. Mosca's inequality does without the exact year: add the years your data must stay secret to the years your migration takes, and compare the result with the years that are left.</p>
    <p>If it is larger, the migration is late already, because traffic recorded today can be kept and decrypted once the machine exists.</p>
    <p>The three numbers are yours to set, with the options of the command or the sliders of the console. As a guide, NIST IR 8547 deprecates the algorithms a quantum computer breaks after 2030 and disallows them after 2035.</p>
  </div>
  <table class="sum">
    <tr><td>The data must stay secret</td><td class="num">${mosca.shelfLife} years</td></tr>
    <tr><td>The migration takes</td><td class="num">plus ${mosca.migrationYears}</td></tr>
    <tr><td>Years left until ${mosca.crqcYear}</td><td class="num">minus ${mosca.yearsToHorizon}</td></tr>
    <tr class="total"><td>Exposed</td><td class="num">${mosca.deficit} years</td></tr>
  </table>
</section>

<section class="two" id="verdicts">
  <div>
    <h2>Two verdicts for every algorithm</h2>
    <p>Each algorithm is judged twice, once against the computers of today and once against a quantum computer. One score for both would hide which of them needs work now.</p>
    <p>An RSA key below 2048 bits is rated broken today, and a longer one does not help against a quantum computer. SHA-256 loses half its strength and keeps 128 bits, which is usually enough. MD5 is broken already, so it comes first in the plan.</p>
  </div>
  <table>
    <thead><tr><th>Algorithm</th><th>Today</th><th>Against a quantum computer</th></tr></thead>
    <tbody>
${VERDICTS.map((entry) => `      <tr><td>${whole(entry.name)}</td><td>${entry.classical}</td><td>${verdict(entry.quantum)}</td></tr>`).join('\n')}
    </tbody>
  </table>
</section>

<section id="scan">
  <h2>What a scan finds</h2>
  <p>The sample estate in the repository is ${scan.filesScanned} small files with mistakes left in on purpose. The scan makes ${scan.findings.length} findings in them, and they come down to ${scan.assets.length} cryptographic assets.</p>
  <div class="shares">
    <div style="--n:${broken}"><b style="background:var(--alarm)">${broken}</b><span>broken</span></div>
    <div style="--n:${weakened}"><b style="background:var(--signal)">${weakened}</b><span>weakened</span></div>
    <div style="--n:${resistant}"><b style="background:var(--live)">${resistant}</b><span>resistant</span></div>
  </div>
  <p>These are the verdicts against a quantum computer. The other ${unjudged.length} assets are not algorithms and have none: ${listed(unjudged.map(lower).map(whole))}.</p>
  <table class="assets">
    <thead><tr><th>Highest risk</th><th>Found first in</th><th>Uses</th><th>Risk</th><th>Replace with</th></tr></thead>
    <tbody>
${worst.map((item) => {
    const uses = found.get(item.from);
    return `      <tr><td>${whole(item.from)}</td><td data-th="Found first in"><code>${esc(uses[0].file)}:${uses[0].line}</code></td><td data-th="Uses">${uses.length}</td><td data-th="Risk">${item.risk}</td><td data-th="Replace with">${whole(item.to)}</td></tr>`;
  }).join('\n')}
    </tbody>
  </table>
  <p class="after">The whole report is there <a href="sample-report-en.html">in English</a> and <a href="sample-report-ar.html" hreflang="ar">in Arabic</a>, with <a href="sample-cbom.json">its inventory</a> and <a href="sample-scan.json">the raw scan</a>.</p>
</section>

<section id="reads">
  <h2>What it reads</h2>
  <div class="reads">
    <div>
      <h3>Code and configuration</h3>
      <p>${RULES.length} rules look for broken hashes, old ciphers, ECB mode, short RSA keys, DH, fixed initialisation vectors, keys left in the code, weak randomness, low PBKDF2 counts, old TLS versions and certificate checks that are switched off. They know how the same cipher is spelled in Java, C#, Go, PHP, Ruby and Swift. Post quantum algorithms are recorded as well.</p>
    </div>
    <div>
      <h3>Dependencies</h3>
      <p>Much of the cryptography of a system sits in its libraries. Miftah reads the manifests of eight ecosystems, from <code>package.json</code> to <code>pom.xml</code>, names the libraries that provide cryptography and marks the abandoned ones. It is not a vulnerability scanner and fetches nothing.</p>
    </div>
    <div>
      <h3>Certificates</h3>
      <p>The signature algorithm, the type, size and curve of the key, and the days left. The weakest of them decides the grade.</p>
    </div>
    <div>
      <h3>Live endpoints</h3>
      <p>TLS is tried once for each version from 1.0 to 1.3, to record the cipher suite, the key exchange and the chain. From SSH it reads the algorithms the server offers, without logging in. Only the hosts you name are contacted.</p>
    </div>
  </div>
</section>

<section id="plan">
  <h2>The order of the work</h2>
  <p>The findings are sorted into five waves. Traffic comes before signatures, because traffic can be recorded today, while nobody can forge a signature before the machine exists.</p>
  <ol class="waves">
${WAVES.map((wave) => {
    const [from, to] = months(wave);
    return `    <li${wave.window === 'now' ? ' class="now"' : ''}><b>${wave.id}</b><div><h3>${esc(wave.name)}</h3><p>${whole(wave.goal)}</p></div><div class="when"><span class="track"><i style="left:${percent(from)};width:${percent(to - from)}"></i></span>${esc(wave.window)}</div></li>`;
  }).join('\n')}
  </ol>
</section>

<section id="writes">
  <h2>What it writes</h2>
  <p>It needs Node 18 or later and no other package. Nothing is uploaded, and the console works without a network.</p>
  <table class="outputs">
    <thead><tr><th>Result</th><th>Command</th></tr></thead>
    <tbody>
      <tr><td>A report in English or Arabic</td><td><code>miftah scan . --html report.html --lang ar</code></td></tr>
      <tr><td>An inventory in CycloneDX 1.6, for the tools that read your SBOM</td><td><code>miftah scan . --cbom cbom.json</code></td></tr>
      <tr><td>Findings in SARIF 2.1.0, for code scanning</td><td><code>miftah scan . --sarif miftah.sarif</code></td></tr>
      <tr><td>A build that fails when something weak is added</td><td><code>miftah scan . --baseline .miftah-baseline.json --fail-on high</code></td></tr>
      <tr><td>A comparison of two scans, to see what changed in a quarter</td><td><code>miftah diff last-quarter.json now.json</code></td></tr>
      <tr><td>A console in one file, to try other numbers</td><td><code>miftah console scan.json --out console.html</code></td></tr>
    </tbody>
  </table>
</section>`
});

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
  hero: `  <div class="hero inner">
    <h1>Run it on your repository</h1>
    <p class="lead">Four steps: first an inventory of your cryptography, then a check in the pipeline that fails only when something weak is added.</p>
  </div>`,
  main: `${step(1, 'Scan', `    <p>There is nothing to install or configure, and nothing leaves your machine. It needs Node 18 or later.</p>
    ${snippet('npx github:SiteQ8/miftah scan .')}
    <p>It prints the number of assets, the years of exposure and the assets with the highest risk. Add <code>--html report.html</code> for a report to hand to someone, or <code>--cbom cbom.json</code> for an inventory in CycloneDX 1.6 that your SBOM tools can read.</p>`)}

${step(2, 'Accept what is there today', `    <p>On code with some history the check would fail from the first run, and sooner or later someone would remove it. So record what is there today in a baseline.</p>
    ${snippet('npx github:SiteQ8/miftah baseline .\ngit add .miftah-baseline.json\ngit commit -m "Accept current cryptography"')}
    <p>From then on the build fails only on what is added later. Nothing is hidden: the accepted findings stay in the report and the CBOM, and every run says how many the baseline covers and how many of them are fixed.</p>
    <p>Each entry names its rule, file and title, so a reviewer can see in the pull request what is being accepted. Delete an entry and the build fails on it again.</p>
    <p>The line number is not part of an entry, so moving code does not disturb the baseline. The file and the key size are, so the same call in another file counts as new. <code class="nb">miftah baseline . --prune</code> removes the entries that are fixed.</p>`)}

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
console.log(`docs written: index ${home}, start ${start}, console ${fs.statSync(path.join(DOCS, 'console.html')).size} bytes`);
