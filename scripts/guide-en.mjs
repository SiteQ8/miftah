// The guide in English. scripts/guide-ar.mjs says the same, in the same order.

const SITE = 'https://github.com/SiteQ8/miftah/tree/main/examples';

export const guideEn = ({ group, step, part, command, commands, file, ci, tabs }) => ({
  title: 'Run Miftah on your repository',
  description: 'Four steps for one project, then goals, a plan and a weekly scan for a whole organisation.',
  heading: 'Run it on your repository',
  lead: 'Four steps give one project an inventory of its cryptography, and a check in the pipeline that fails only when something weak is added. The rest is for a whole organisation, with its goals, its plan and a scan every week.',
  main: [
    group('One project'),

    step(1, 'Scan', `<p>There is nothing to install or configure, and nothing leaves your machine. It needs Node 18 or later.</p>
${command('npx github:SiteQ8/miftah scan .')}
<p>It prints the number of assets, the years of exposure and the assets with the highest risk. Add <code>--html report.html</code> for a report to hand to someone, or <code>--cbom cbom.json</code> for an inventory in CycloneDX 1.6 that your SBOM tools can read.</p>
<p>Look at <a href="sample-report-en.html">a sample of the report</a>.</p>`),

    step(2, 'Accept what is there today', `<p>On code with some history the check would fail from the first run, and sooner or later someone would remove it. So record what is there today in a baseline.</p>
${commands('npx github:SiteQ8/miftah baseline .\ngit add .miftah-baseline.json\ngit commit -m "Accept current cryptography"')}
<p>From then on the build fails only on what is added later. Nothing is hidden: the accepted findings stay in the report and the CBOM, and every run says how many the baseline covers and how many of them are fixed.</p>
<p>Each entry names its rule, file and title, so a reviewer can see in the pull request what is being accepted. Delete an entry and the build fails on it again.</p>
<p>The line number is not part of an entry, so moving code does not disturb the baseline. The file and the key size are, so the same call in another file counts as new. An accepted certificate counts as new again when it has less than 90 days left, less than 30, and when it has expired. <code>miftah baseline . --prune</code> removes the entries that are fixed.</p>`),

    step(3, 'Put it in the pipeline', `<p>Copy the one that fits. All three check against the baseline, and the GitHub workflow also sends the findings to code scanning.</p>
${tabs('Pipeline', [
    { id: 'gha', name: 'GitHub Actions', text: ci('github-actions.yml') },
    { id: 'gl', name: 'GitLab CI', text: ci('gitlab-ci.yml') },
    { id: 'pc', name: 'Pre-commit hook', text: ci('pre-commit.sh') }
  ])}
<table>
<thead><tr><th scope="col">Exit code</th><th scope="col">Meaning</th></tr></thead>
<tbody>
<tr><th scope="row"><code>0</code></th><td>Nothing new at or above the level you set</td></tr>
<tr><th scope="row"><code>1</code></th><td>Something new at or above <code>--fail-on</code></td></tr>
<tr><th scope="row"><code>2</code></th><td>The scan could not run, for example because the baseline file is missing</td></tr>
</tbody>
</table>`),

    step(4, 'Set your own numbers', `<p>The defaults are ten years of secrecy, a migration of five years and a quantum computer in 2033. They are assumptions, so set them to your own case.</p>
${command('miftah scan .', '--shelf-life 25', '--migration 7', '--horizon 2035', '--exposure internal')}
<table>
<thead><tr><th scope="col">Option</th><th scope="col">Meaning</th></tr></thead>
<tbody>
<tr><th scope="row"><code>--shelf-life</code></th><td>Years the data must stay secret. Medical records and legal archives need many, a session token almost none.</td></tr>
<tr><th scope="row"><code>--migration</code></th><td>Years a full migration will take in your organisation.</td></tr>
<tr><th scope="row"><code>--horizon</code></th><td>The year a quantum computer that breaks RSA is assumed to exist.</td></tr>
<tr><th scope="row"><code>--exposure</code></th><td><code>internet</code>, <code>partner</code>, <code>internal</code> or <code>airgapped</code>. A closer network lowers the risk, but never to zero.</td></tr>
</tbody>
</table>`),

    group('A whole organisation'),

    part('estate', 'Read a whole organisation', `<p>Name the systems in one file, each with its folder, its endpoints or a saved scan, and say what a scan cannot know: who owns it, what data it holds, how many years that data must stay secret and when the move is due.</p>
${command('miftah estate estate.json', '--brief brief.html', '--cbom cbom.json', '--register assets.csv')}
<p>The brief is for the people who decide. It says which systems are exposed and for how long, what needs a decision, the plan with its dates, what the scan did not see, and what it gives an assessor for the controls on cryptography and quantum computing in CORF, the framework of the Central Bank of Kuwait. <code>--lang ar</code> writes it in Arabic.</p>
<p>Look at <a href="sample-brief-en.html">a sample of the brief</a> or at <a href="${SITE}/strategy">the files behind it</a>.</p>`),

    part('goals', 'Turn the move into goals', `<p>A goal has a month in which it is due, the services or systems it covers, and the policies behind it. A violation is anything the scan finds against one of those policies, and the goal is done when none is left. So first say in the estate file what the organisation lives on, and what each service is worth.</p>
${file(`"services": [
  {
    "name": "Instant payments",
    "value": "high",
    "why": "Money moves at once and cannot be called back",
    "systems": ["payments-api", "settlement-link"]
  }
]`)}
<p>Then let the scan suggest the first goals. They come from a list of eleven, and each one has a month that the plan can keep.</p>
${command('miftah goals estate.json', '--write goals.json')}
<p>Take what fits and change the rest. This is one goal and one exception from such a file:</p>
${file(`{
  "goals": [
    {
      "template": "traffic",
      "scope": { "value": "high" },
      "target": "2028-04",
      "owner": "Head of digital channels"
    }
  ],
  "exceptions": [
    {
      "policy": "tls",
      "system": "old-terminals",
      "until": "2027-09",
      "reason": "The terminals are replaced in September 2027"
    }
  ]
}`)}
<table>
<thead><tr><th scope="col">Key</th><th scope="col">Meaning</th></tr></thead>
<tbody>
<tr><th scope="row"><code>template</code></th><td>The goal from the list. <code>miftah goals list</code> prints all eleven, with the policies behind each one and who asks for them.</td></tr>
<tr><th scope="row"><code>scope</code></th><td>What the goal covers, by one or more of <code>services</code>, <code>systems</code>, <code>value</code>, <code>critical</code>, <code>exposure</code>, <code>shelfLife</code> and <code>supplier</code>. Without it the goal has its usual scope.</td></tr>
<tr><th scope="row"><code>target</code></th><td>The month in which it is due.</td></tr>
<tr><th scope="row"><code>exceptions</code></th><td>What has to wait, with a reason and the month in which that ends. After that month it counts again.</td></tr>
</tbody>
</table>
<p>Measure the goals whenever you like. The page shows how far each one is, what is still open in it and who answers for it, and the table opens in the tool where your team follows its work.</p>
${command('miftah goals estate.json', '--goals goals.json', '--html goals.html', '--csv open.csv')}
<p>Look at <a href="sample-goals-en.html">a sample of the goals</a> or at <a href="${SITE}/strategy">the files behind it</a>.</p>`),

    part('plan', 'Plan the move around what you cannot change', `<p>Add to the same file the number of teams, the months when nothing may change, the month a supplier is ready, the system that waits for another and the one that cannot move at all.</p>
${command('miftah plan estate.json', '--html plan.html', '--csv plan.csv')}
<p>The plan says what to start with, each step with its months, what changes in it and why it does not come sooner, what will miss its date, what another team would change, and how each change is made and checked. The table opens in the tool where your team follows its work.</p>
<p>Look at <a href="sample-plan-en.html">a sample of the plan</a>.</p>`),

    part('govern', 'Look at it every week', `<p>One command scans every system again, adds the result to a history beside the estate file, and measures the goals against it.</p>
${command('miftah govern estate.json', '--goals goals.json', '--html goals.html', '--fail-on late')}
<table>
<thead><tr><th scope="col">With <code>--fail-on</code></th><th scope="col">The run fails when</th></tr></thead>
<tbody>
<tr><th scope="row"><code>late</code></th><td>The month of a goal has passed and something in it is still open</td></tr>
<tr><th scope="row"><code>behind</code></th><td>A goal is late, or slower than its month asks for</td></tr>
<tr><th scope="row"><code>new</code></th><td>The scan finds a violation that was not there before</td></tr>
</tbody>
</table>
<p>Put it on a schedule. This workflow for GitHub runs on Sunday, and keeps the history in the repository so that the next scan has something to compare with.</p>
${file(ci('goals.yml'))}
<p>What could not be read counts as still open. The history holds the names of systems and algorithms, and no line of code.</p>
<p>The console opens the same files. Drop the scan, the goals and the history on it, or write them into a page of their own:</p>
${commands(`miftah govern estate.json \\
  --goals goals.json \\
  --json scan.json
miftah console scan.json \\
  --goals goals.json \\
  --history miftah-history.json \\
  --out console.html`)}`),

    part('progress', 'Measure what was done', `<p>Keep each scan with <code>--json</code>, then give two of them or more.</p>
${command('miftah progress january.json june.json', '--html progress.html')}
<p>It says what was closed and what is left in each system, when the rest is done at this pace, and what is behind the plan as it stood at the first scan. A system that nobody read this time does not count as done. <code>--fail-on behind</code> fails when the work is behind the plan.</p>
<p>Look at <a href="sample-progress-en.html">a sample of the progress</a>.</p>`),

    group('More'),

    part('ncs2', 'Judge it by the Saudi standard', `<p>The National Cybersecurity Authority of Saudi Arabia published NCS-2:2026 in December 2026, with two levels. An entity picks its level by the nature and the sensitivity of its data.</p>
${command('miftah scan . --standard ncs2', '--level moderate', '--html report.html', '--register assets.csv')}
<p>The report says what the level does not accept, with the number of the section and what it accepts in its place, and the replacements in the rest of the report follow the same level. <code>--fail-on standard</code> fails a build when the standard refuses something, and with a baseline only when that something is new.</p>
<p>The register is a spreadsheet of the cryptographic assets. The scan fills what it knows, and the owner, the data, the supplier and the date of the move stay empty for the people who know the systems. If the Saudi Central Bank supervises you, the same report sets out the four measures of its circular on quantum computing and the dates of two of them: the assets identified and classified by 31 December 2026, and the risk assessment by 31 March 2027.</p>
<p>Look at <a href="sample-ncs2-en.html">a sample of the report</a> and <a href="sample-register-en.csv">of the register</a>, or read <a href="https://nca.gov.sa/en/regulatory-documents/frameworks-and-standard-list/ncs/">the standard itself</a>.</p>`),

    part('wrong', 'When the result looks wrong', `<dl class="answers">
<div><dt>It found more than a thousand findings</dt>
<dd>Look at the paths first. Bundled or copied code outside the usual folders is the common cause, and <code>--exclude</code> or a line in <code>.miftahignore</code> leaves it out. Lockfiles are skipped already, because a <code>package-lock.json</code> holds a <code>sha512</code> hash for every package.</dd></div>
<div><dt>It flagged our own list of weak algorithms</dt>
<dd>Such a list, a test that checks the list, and a file named <code>vulnerable_config.env</code> are recognised and given a lower severity. They are not dropped, because a real key in a test file is still a real key. <code>--strict</code> turns this off.</dd></div>
<div><dt>It flagged a placeholder</dt>
<dd>Values like <code>your-app-password</code> and <code>\${API_KEY}</code> are ignored. If another one gets through, accept it in the baseline and open an issue with the line.</dd></div>
<div><dt>It found nothing at all</dt>
<dd>Check the number of files in the summary. If it is zero, the code may be in a language or a format that Miftah does not read, and that is worth an issue too.</dd></div>
<div><dt>The build fails and we cannot fix it today</dt>
<dd>Run <code>miftah baseline .</code> and commit the file. The entry stays visible to whoever reviews it later, which a deleted check does not.</dd></div>
</dl>`)
  ].filter(Boolean).join('\n\n')
});
