#!/usr/bin/env node
// Miftah command line.

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { scanTree, countBySeverity } from '../src/scan.js';
import { inspectPath, certificateIdentity } from '../src/certs.js';
import { probe as probeTls } from '../src/tls.js';
import { probeSsh } from '../src/ssh.js';
import { buildCbom, validateCbom } from '../src/cbom.js';
import { scoreEstate, tenth, DEFAULT_PROFILE } from '../src/risk.js';
import { buildRoadmap } from '../src/roadmap.js';
import { runChecklist } from '../src/agility.js';
import { assemble, levelIn, toMarkdown, toHtml } from '../src/report.js';
import { toRegister } from '../src/register.js';
import { against } from '../src/ncs2.js';
import { buildConsole } from '../src/console.js';
import { SEVERITY_WEIGHT } from '../src/rules.js';
import { VERSION } from '../src/index.js';
import {
  createBaseline, readBaseline, writeBaseline, applyBaseline, pruneBaseline, DEFAULT_BASELINE
} from '../src/baseline.js';
import { buildSarif, validateSarif } from '../src/sarif.js';
import { readVendors } from '../src/deps.js';
import { diffScans, summariseDiff } from '../src/diff.js';
import { parseEstate, estateFromPaths, scanEstate, summariseEstate } from '../src/estate.js';
import { toBrief } from '../src/brief.js';
import { asEstate, buildPlan } from '../src/plan.js';
import { measureProgress } from '../src/progress.js';
import { measureGoals, suggestGoals, readGoals, goalToFile, policiesOf, GOAL_FILE_KEYS } from '../src/goals.js';
import { emptyHistory, historyText, readHistory, record } from '../src/history.js';
import { isBehind, goalWords } from '../src/goal-words.js';
import { goalsToHtml, goalsToCsv, planToHtml, planToCsv, progressToHtml } from '../src/pages.js';
import { arabicTerminal, choiceLines, goalLines, makePainter, planLines, progressLines, suggestionLines, errorInArabic, USAGE_AR } from '../src/terminal.js';
import { loadConfig, resolveProfile, describeProfile, STANDARDS, LEVELS } from '../src/config.js';

// `miftah scan . | head` closes the pipe before the summary is written. The rest of
// it has no reader, and the exit code still counts.
process.stdout.on('error', (error) => {
  if (error.code !== 'EPIPE') throw error;
});

const COLOUR = process.stdout.isTTY && !process.env.NO_COLOR;
const PAINT = makePainter(COLOUR);
const paint = (code, text) => (COLOUR ? `\u001b[${code}m${text}\u001b[0m` : text);
const bold = (text) => paint('1', text);
const dim = (text) => paint('2', text);
const red = (text) => paint('31', text);
const amber = (text) => paint('33', text);
const green = (text) => paint('32', text);
const cyan = (text) => paint('36', text);

const SEVERITY_PAINT = {
  critical: red,
  high: red,
  medium: amber,
  low: dim,
  info: green
};

const USAGE = `miftah ${VERSION}
Cryptographic inventory and post quantum readiness.

Usage
  miftah scan <path>              Read a code and config tree
  miftah estate <file.json>       Read every system named in an estate file as one
  miftah estate <path> <path>     The same for folders or saved scans, with no file
  miftah brief <scan.json>        Write the executive brief from a saved estate scan
  miftah goals <file.json>        Measure the goals of the migration, from an estate file
                                  or a saved scan, or suggest some where there are none
  miftah goals list               The goals and the policies to choose from
  miftah govern <file.json>       Scan the estate, add the result to its history, measure
                                  the goals and fail when one is late. Made for a schedule
  miftah plan <file.json>         Plan the migration with its dates, from an estate file
                                  or a saved scan, around the constraints in the file
  miftah progress <scan> <scan>   Measure what was done between two saved scans or more
  miftah cert <path>              Inspect a certificate or a keystore, or a directory
  miftah tls <host:port>          Probe a live TLS endpoint
  miftah ssh <host:port>          Probe a live SSH endpoint
  miftah cbom <scan.json>         Emit CycloneDX 1.6 from a saved scan
  miftah risk <scan.json>         Score quantum risk from a saved scan
  miftah roadmap <scan.json>      Sequence the migration from a saved scan
  miftah checklist [scan.json]    Run the crypto agility checklist
  miftah report <scan.json>       Write a Markdown or HTML report
  miftah console [scan.json]      Build the interactive console page

Options
  --json <file>        Write the raw result as JSON
  --cbom <file>        Write a CycloneDX 1.6 CBOM
  --md <file>          Write a Markdown report
  --html <file>        Write an HTML report
  --register <file>    Write a register of cryptographic assets as CSV, with empty
                       columns for the owner, the data and the date of the move
  --brief <file>       Write the executive brief of an estate as HTML
  --reason <text>      Why the findings are accepted, kept in a new baseline entry
  --out <file>         Output path for cbom, report, brief and console
  --lang <en|ar>       Language of the screen and of all that is written, default en,
                       or MIFTAH_LANG in the environment
  --csv <file>         Write the steps of a plan, or the open violations, as a table
  --history <file>     The history that goals are measured against. miftah govern adds to
                       it, and makes it when it is not there
  --goals <file>       Goals, services and exceptions in a file of their own
  --write <file>       Write the goals that are suggested to a file
  --teams <n>          Teams that work at the same time, for a plan
  --start <yyyy-mm>    The month a plan starts, default the next one
  --standard ncs2      Judge the scan by the Saudi standard NCS-2:2026
  --level <level>      moderate or advanced, the level of that standard, default moderate
  --shelf-life <n>     Years the data must stay secret, default ${DEFAULT_PROFILE.shelfLife}
  --migration <n>      Years the migration takes, default ${DEFAULT_PROFILE.migrationYears}
  --horizon <year>     Year a relevant quantum computer is assumed, default ${DEFAULT_PROFILE.crqcYear}
  --exposure <kind>    internet, partner, internal or airgapped
  --certs <path>       Fold certificates into a scan
  --endpoint <h:p>     Fold a live TLS probe into a scan, repeatable
  --fail-on <level>    Exit non zero at or above this severity, with the word standard
                       when the standard refuses something, with late when a plan
                       or a goal misses its date, with behind when progress or a goal
                       is behind, or with new when a scan finds a new violation
  --baseline <file>    Only fail on findings absent from this baseline
  --sarif <file>       Write SARIF 2.1.0 for code scanning
  --vendors <file>     A supplier list, so bought cryptography is tracked too
  --max-files <n>      Raise the twenty thousand file walk limit
  --exclude <dir>      Skip a directory, repeatable
  --strict             Do not downgrade findings in tests, fixtures or lists
  --no-ignore-file     Ignore .miftahignore
  --no-config          Ignore .miftahrc.json
  --lockfiles          Scan dependency lockfiles as well
  --quiet              Suppress the console summary
  --version            Print the version
  --help               Print this text

Examples
  miftah scan . --cbom cbom.json --md CRYPTO.md --fail-on high
  miftah estate estate.json --brief brief.html --cbom cbom.json --register assets.csv
  miftah goals estate.json --write goals.json
  miftah govern estate.json --history history.json --html goals.html --fail-on late
  miftah plan estate.json --html plan.html --csv plan.csv
  miftah progress january.json june.json --html progress.html
  miftah baseline .                       accept what is there today
  miftah diff last-quarter.json now.json  how the estate moved
  miftah scan . --baseline .miftah-baseline.json --fail-on high --sarif out.sarif
  miftah scan ./service --endpoint api.example.com:443 --html report.html
  miftah scan . --standard ncs2 --level advanced --lang ar --html report.html --register assets.csv
  miftah tls example.com:443 --json tls.json
  miftah console scan.json --out console.html

The certificates in a PKCS#12 file are encrypted. MIFTAH_STORE_PASSWORD in the
environment opens them, with one password on each line. Private keys stay closed.
`;

function parseArgs(argv) {
  const options = { _: [], exclude: [], endpoint: [], ssh: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) {
      options._.push(arg);
      continue;
    }
    const name = arg.slice(2);
    const takesValue = ![
      'quiet', 'help', 'version', 'no-color', 'validate', 'redact', 'strict', 'lockfiles', 'prune', 'no-ignore-file', 'no-config'
    ].includes(name);
    if (!takesValue) {
      options[name] = true;
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      options[name] = true;
      continue;
    }
    i += 1;
    if (name === 'exclude' || name === 'endpoint' || name === 'ssh') options[name].push(value);
    else options[name] = value;
  }
  return options;
}

// Defaults, then the committed file, then the command line. A flag typed today
// should win over a file written last year, and the origin of every value is
// kept so the summary can say where the assumptions came from.
function resolveFrom(options) {
  const flags = {
    shelfLife: options['shelf-life'] !== undefined ? Number(options['shelf-life']) : undefined,
    migrationYears: options.migration !== undefined ? Number(options.migration) : undefined,
    crqcYear: options.horizon !== undefined ? Number(options.horizon) : undefined,
    exposure: options.exposure || undefined
  };
  return resolveProfile(DEFAULT_PROFILE, options.config, flags);
}

function profileFrom(options) {
  return resolveFrom(options).profile;
}

// The level of the Saudi standard to judge by, or null when nobody asked for it.
function levelFrom(options, saved = null) {
  const { standard, level } = options;
  if (standard !== undefined && !STANDARDS.includes(standard)) {
    throw new Error(`--standard takes ${STANDARDS.join(' or ')}, got ${standard === true ? 'nothing' : standard}.`);
  }
  if (level !== undefined && !LEVELS.includes(level)) {
    throw new Error(`--level takes ${LEVELS.join(' or ')}, got ${level === true ? 'nothing' : level}.`);
  }
  if (standard === undefined && level !== undefined && !saved) throw new Error('--level belongs to --standard ncs2.');
  return standard !== undefined || level !== undefined || saved ? level || saved || 'moderate' : null;
}

function readConfig(target, options) {
  if (options['no-config']) return null;
  const root = fs.existsSync(target) && fs.statSync(target).isDirectory() ? target : path.dirname(target);
  let config;
  try {
    config = loadConfig(root);
  } catch (error) {
    // A file that will not parse is not something to shrug at. Falling back to
    // defaults silently would score the estate against assumptions nobody chose.
    throw new Error(`${error.message}\nRemove it or fix it. Use --no-config to ignore it deliberately.`);
  }
  if (!config) return null;
  for (const problem of config.errors) {
    process.stderr.write(`${amber('config:')} ${problem}\n`);
  }
  if (!options['fail-on'] && config.failOn) options['fail-on'] = config.failOn;
  if (!options.vendors && config.vendors) options.vendors = config.vendors;
  if (!options.baseline && config.baseline) options.baseline = config.baseline;
  if (!options.standard && config.standard) options.standard = config.standard;
  if (!options.level && config.level && options.standard) options.level = config.level;
  if (config.strict) options.strict = true;
  if (config.lockfiles) options.lockfiles = true;
  if (config.maxFiles && !options['max-files']) options['max-files'] = config.maxFiles;
  return config;
}

function write(file, contents) {
  const target = path.resolve(file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents);
  return target;
}

function readScan(file) {
  if (!file) throw new Error('A saved scan is required. Run miftah scan <path> --json scan.json first.');
  const resolved = path.resolve(file);
  if (!fs.existsSync(resolved)) throw new Error(`No such file: ${resolved}`);
  return JSON.parse(fs.readFileSync(resolved, 'utf8'));
}

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

function bar(value, width = 24) {
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * width);
  return `${'#'.repeat(filled)}${'.'.repeat(width - filled)}`;
}

// The language of the screen. It is set once, before any command runs.
let screen = null;
const show = (text) => process.stdout.write(text);

function printSummary(scan, profile) {
  const estate = scoreEstate(scan.assets || [], profile);
  const counts = countBySeverity(scan.findings || []);
  const mosca = estate.mosca;
  if (screen) {
    show(screen.summary(scan, estate, counts));
    return estate;
  }

  process.stdout.write('\n');
  process.stdout.write(`${bold('Miftah')} ${dim(`v${VERSION}`)}  ${dim(scan.target || '')}\n`);
  process.stdout.write(`${dim('-'.repeat(64))}\n`);
  if (scan.filesScanned !== undefined) {
    process.stdout.write(`  Files read           ${scan.filesScanned}\n`);
  if (scan.truncated) {
    const reasons = [];
    if (scan.limits?.fileLimit) reasons.push(`the ${scan.limits.fileLimit} file limit was reached`);
    if (scan.limits?.depthLimit) reasons.push(`${scan.limits.directoriesNotEntered} directories were deeper than ${scan.limits.depthLimit}`);
    process.stdout.write(`  ${red('INCOMPLETE')}           ${reasons.join(' and ')}\n`);
    process.stdout.write(`  ${dim('Raise it with --max-files, or scan subtrees separately. This report is partial.')}\n`);
  }
  }
  process.stdout.write(`  Cryptographic assets ${estate.counts.assets}\n`);
  const deps = scan.dependencies || [];
  if (deps.length) {
    const attention = deps.filter((d) => d.severity !== 'info').length;
    const pq = deps.filter((d) => d.quantum === 'resistant').length;
    const parts = [`${deps.length} recognised`];
    if (attention) parts.push(amber(`${attention} needing attention`));
    if (pq) parts.push(green(`${pq} post quantum`));
    process.stdout.write(`  Crypto dependencies  ${parts.join(', ')}\n`);
  }
  process.stdout.write(`  Findings             ${(scan.findings || []).length}  `);
  process.stdout.write(
    `${red(`critical ${counts.critical}`)}  ${red(`high ${counts.high}`)}  ` +
    `${amber(`medium ${counts.medium}`)}  ${dim(`low ${counts.low}`)}  ${green(`info ${counts.info}`)}\n`
  );
  process.stdout.write(`${dim('-'.repeat(64))}\n`);
  const readinessPaint = estate.readiness >= 70 ? green : estate.readiness >= 35 ? amber : red;
  process.stdout.write(`  Readiness  ${readinessPaint(bar(estate.readiness))} ${readinessPaint(`${estate.readiness}/100`)}\n`);
  process.stdout.write(`  Quantum    ${red(`broken ${estate.counts.quantumBroken}`)}  ${amber(`weakened ${estate.counts.quantumWeakened}`)}  ${green(`resistant ${estate.counts.quantumResistant}`)}\n`);
  process.stdout.write(`${dim('-'.repeat(64))}\n`);
  process.stdout.write(`  ${bold('Mosca')}  shelf life ${mosca.shelfLife}y + migration ${mosca.migrationYears}y vs horizon ${tenth(mosca.yearsToHorizon)}y\n`);
  // Say where the assumptions came from, because a number scored against
  // settings nobody can see is a number nobody can argue with.
  if (scan.profileOrigin) process.stdout.write(`  ${dim(scan.profileOrigin)}\n`);
  process.stdout.write(
    mosca.breached
      ? `  ${red(`Exposed by ${tenth(mosca.deficit)} years.`)} Traffic recorded today is readable before the data stops mattering.\n`
      : `  ${green(`Inside the horizon by ${tenth(Math.abs(mosca.deficit))} years.`)} The margin shrinks every year the migration waits.\n`
  );

  const top = estate.assets.slice(0, 8);
  if (top.length) {
    process.stdout.write(`${dim('-'.repeat(64))}\n`);
    process.stdout.write(`  ${bold('Highest risk assets')}\n`);
    for (const asset of top) {
      const painter = SEVERITY_PAINT[asset.band] || dim;
      process.stdout.write(
        `    ${painter(String(asset.score).padStart(3))}  ${asset.name.padEnd(30)} ${dim(plural(asset.occurrences, 'use'))}` +
        `${asset.replacement ? dim(`  -> ${asset.replacement}`) : ''}\n`
      );
    }
  }
  process.stdout.write('\n');
  return estate;
}

const VERDICT_PAINT = { refused: red, look: amber, beside: amber, case: amber, accepted: green };

function printStandard(standard) {
  if (screen) return void show(screen.standard(standard));
  const { counts, total } = standard;
  const open = counts.look + counts.beside + counts.case;
  process.stdout.write(`${dim('-'.repeat(64))}\n`);
  process.stdout.write(`  ${bold(standard.name)}  ${dim(`${standard.level.toUpperCase()} level, ${total} things judged`)}\n`);
  process.stdout.write(`  ${red(`not accepted ${counts.refused}`)}  ${amber(`to settle ${open}`)}  ${green(`accepted ${counts.accepted}`)}\n`);
  const missing = standard.requirements.some((requirement) => requirement.missing);
  if (missing) process.stdout.write(`  ${red('No post quantum algorithm that this level accepts was found.')}\n`);
  const certificates = standard.certificates.filter((cert) => cert.faults.length)
    .map((cert) => ({ verdict: cert.verdict, at: cert.faults[0].at, name: `Certificate ${cert.subject}`, places: [cert.source] }));
  const left = [...certificates, ...standard.rows.filter((item) => item.verdict !== 'accepted')];
  for (const row of left.slice(0, 10)) {
    process.stdout.write(`    ${VERDICT_PAINT[row.verdict](row.at.padEnd(8))} ${row.name.padEnd(36)} ${dim(row.places[0] || '')}\n`);
  }
  const more = left.length - 10;
  if (more > 0) process.stdout.write(`    ${dim(`and ${more} more, all of them in the report`)}\n`);
  process.stdout.write('\n');
}

function failLevel(scan, level) {
  if (!level || level === true) return 0;
  const threshold = SEVERITY_WEIGHT[level];
  // A misspelt level would pass every build.
  if (threshold === undefined) throw new Error(`--fail-on does not know ${level} here. It takes ${Object.keys(SEVERITY_WEIGHT).join(', ')}.`);
  const hit = (scan.findings || []).filter((f) => (SEVERITY_WEIGHT[f.severity] || 0) >= threshold);
  return hit.length ? 1 : 0;
}

async function commandScan(options) {
  const target = options._[1] || '.';
  if (!fs.existsSync(target)) throw new Error(`No such path: ${target}`);

  options.config = readConfig(target, options);
  const level = levelFrom(options);
  if (options['fail-on'] === 'standard' && !level) throw new Error('--fail-on standard needs --standard ncs2.');

  const scan = scanTree(target, {
    exclude: [...options.exclude, ...(options.config?.exclude || [])],
    redactEvidence: options.redact !== false,
    strict: options.strict === true,
    maxFiles: options['max-files'] ? Number(options['max-files']) : undefined,
    lockfiles: options.lockfiles === true,
    ignoreFile: options['no-ignore-file'] !== true
  });
  scan.version = VERSION;
  const resolved = resolveFrom(options);
  scan.profile = resolved.profile;
  scan.profileOrigin = describeProfile(resolved);

  if (options.vendors && options.vendors !== true) {
    if (!fs.existsSync(options.vendors)) throw new Error(`No vendor list at ${options.vendors}`);
    scan.vendors = readVendors(options.vendors);
  }

  if (options.certs) {
    scan.certificates = inspectPath(options.certs);
    for (const cert of scan.certificates) {
      if (cert.error || cert.severity === 'info' || cert.severity === 'low') continue;
      scan.findings.push({
        rule: 'MFT-X002',
        title: `Certificate signed with ${cert.signatureAlgorithm}`,
        severity: cert.severity,
        classical: cert.classical,
        quantum: cert.quantum,
        advice: cert.advice,
        file: cert.source,
        line: 0,
        detail: `${cert.publicKey.name}, expires in ${cert.daysLeft} days`,
        ...certificateIdentity(cert)
      });
    }
  }

  if (options.ssh.length) {
    scan.sshEndpoints = [];
    for (const endpoint of options.ssh) {
      const result = await probeSsh(endpoint);
      scan.sshEndpoints.push(result);
      scan.findings.push(...result.findings);
    }
  }

  if (options.endpoint.length) {
    scan.endpoints = [];
    for (const endpoint of options.endpoint) {
      const result = await probeTls(endpoint);
      scan.endpoints.push(result);
      scan.findings.push(...result.findings);
      if (!scan.certificates) scan.certificates = [];
      scan.certificates.push(...result.chain.filter((c) => c && !c.error));
    }
  }

  // Findings gathered after the tree walk still belong in the inventory.
  if (options.certs || options.endpoint.length || options.ssh.length) {
    const { inventory } = await import('../src/scan.js');
    scan.assets = inventory(scan.findings);
  }

  // The gate looks at what a baseline has not already accepted. Nothing is
  // removed from the scan, so every report still shows the whole estate.
  let gated = scan.findings;
  let split = null;
  if (options.baseline && options.baseline !== true) {
    if (!fs.existsSync(options.baseline)) {
      throw new Error(`No baseline at ${options.baseline}. Create one with: miftah baseline ${target}`);
    }
    split = applyBaseline(scan, readBaseline(options.baseline));
    gated = split.introduced;
    scan.baseline = {
      file: options.baseline,
      accepted: split.suppressed.length,
      introduced: split.introduced.length,
      resolved: split.resolved.length
    };
  }

  if (level) scan.standard = against(scan, level);

  emit(scan, options, gated);
  if (!options.quiet) {
    printSummary(scan, profileFrom(options));
    if (scan.standard) printStandard(scan.standard);
    if (split) printBaseline(split, options.baseline);
  }
  if (options['fail-on'] === 'standard') {
    // With a baseline, only what came after it can fail the build.
    const judged = split ? against({ findings: gated }, level) : scan.standard;
    return judged.counts.refused ? 1 : 0;
  }
  return failLevel({ findings: gated }, options['fail-on']);
}

function printBaseline(split, file) {
  if (screen) return void show(screen.baseline(split, path.relative(process.cwd(), file)));
  const line = [];
  line.push(`${dim('baseline')} ${path.relative(process.cwd(), file)}`);
  line.push(`${split.suppressed.length} accepted`);
  line.push(split.introduced.length ? red(`${split.introduced.length} new`) : `${green('0 new')}`);
  if (split.resolved.length) line.push(`${split.resolved.length} fixed since`);
  process.stdout.write(`\n  ${line.join('  ')}\n`);
  if (split.resolved.length) {
    process.stdout.write(`  ${dim('Run')} miftah baseline . --prune ${dim('to drop what is fixed.')}\n`);
  }
  if (split.introduced.length) {
    process.stdout.write(`\n  ${bold('New since the baseline')}\n`);
    for (const finding of split.introduced.slice(0, 10)) {
      // A certificate can be new again for its date alone, so the date is shown with it.
      const date = finding.expiry && finding.expiry !== 'info' ? dim(`  ${String(finding.detail).replace(/\s+/g, ' ')}`) : '';
      process.stdout.write(`    ${(SEVERITY_PAINT[finding.severity] || dim)(finding.severity.padEnd(8))} ${finding.file}:${finding.line}  ${finding.title}${date}\n`);
    }
    if (split.introduced.length > 10) {
      process.stdout.write(`    ${dim(`and ${split.introduced.length - 10} more`)}\n`);
    }
  }
}

async function commandBaseline(options) {
  const target = options._[1] || '.';
  if (!fs.existsSync(target)) throw new Error(`No such path: ${target}`);
  const file = (options.baseline && options.baseline !== true) ? options.baseline : DEFAULT_BASELINE;

  const scan = scanTree(target, {
    exclude: options.exclude,
    redactEvidence: options.redact !== false,
    strict: options.strict === true,
    maxFiles: options['max-files'] ? Number(options['max-files']) : undefined,
    lockfiles: options.lockfiles === true,
    ignoreFile: options['no-ignore-file'] !== true
  });
  scan.version = VERSION;

  if (options.prune) {
    if (!fs.existsSync(file)) throw new Error(`No baseline at ${file} to prune.`);
    const { baseline, removed } = pruneBaseline(readBaseline(file), scan);
    writeBaseline(file, baseline);
    if (!options.quiet && screen) show(screen.pruned(path.relative(process.cwd(), file), removed, baseline.accepted.length));
    else if (!options.quiet) {
      process.stdout.write(`\n  ${cyan('pruned')} ${path.relative(process.cwd(), file)}  ${removed} fixed and removed, ${baseline.accepted.length} still accepted\n\n`);
    }
    return 0;
  }

  if (options.reason === true) throw new Error('--reason needs a text.');
  const previous = fs.existsSync(file) ? readBaseline(file) : null;
  const baseline = createBaseline(scan, { reason: options.reason, previous });
  writeBaseline(file, baseline);
  if (!options.quiet && screen) show(screen.accepted(path.relative(process.cwd(), file), baseline.accepted.length));
  else if (!options.quiet) {
    process.stdout.write(`\n  ${cyan('wrote')} ${path.relative(process.cwd(), file)}  ${baseline.accepted.length} findings accepted\n`);
    process.stdout.write(`  ${dim('Commit this file. From now on the build fails only on what is new.')}\n\n`);
  }
  return 0;
}

function emit(scan, options, gated) {
  const profile = profileFrom(options);
  const written = [];

  if (options.json && options.json !== true) written.push(write(options.json, `${JSON.stringify(scan, null, 2)}\n`));

  if (options.cbom && options.cbom !== true) {
    const bom = buildCbom(scan, { version: VERSION });
    const check = validateCbom(bom);
    if (!check.valid) {
      process.stderr.write(`${red('CBOM failed validation:')}\n${check.errors.map((e) => `  ${e}`).join('\n')}\n`);
    }
    written.push(write(options.cbom, `${JSON.stringify(bom, null, 2)}\n`));
  }

  if (options.sarif && options.sarif !== true) {
    // Code scanning shows what needs acting on, so a baseline narrows the file
    // as well as the exit code.
    const sarif = buildSarif(scan, { findings: gated || scan.findings });
    const check = validateSarif(sarif);
    if (!check.valid) {
      process.stderr.write(`${red('SARIF failed validation:')}\n${check.errors.slice(0, 5).map((e) => `  ${e}`).join('\n')}\n`);
    }
    written.push(write(options.sarif, `${JSON.stringify(sarif, null, 2)}\n`));
  }

  const model = assemble(scan, profile);
  const locale = options.lang;
  if (options.md && options.md !== true) written.push(write(options.md, toMarkdown(model, locale)));
  if (options.html && options.html !== true) written.push(write(options.html, toHtml(model, locale)));
  if (options.register && options.register !== true) written.push(write(options.register, toRegister(model, locale)));

  if (written.length && !options.quiet) {
    for (const file of written) printWrote(path.relative(process.cwd(), file));
  }
}

async function commandEstate(options) {
  const targets = options._.slice(1);
  if (!targets.length) throw new Error('Give an estate file, or two or more folders or saved scans.');
  for (const target of targets) if (!fs.existsSync(target)) throw new Error(`No such path: ${target}`);
  if (options.baseline) throw new Error('A baseline belongs to one project. Run miftah scan with --baseline in each one.');
  if (options.certs || options.endpoint.length || options.ssh.length) {
    throw new Error('In an estate the certificates and the endpoints belong to a system. Name them in the estate file.');
  }

  // One JSON file is the estate, unless it is a saved scan.
  let estate = null;
  let base = '.';
  if (targets.length === 1) {
    if (fs.statSync(targets[0]).isDirectory()) throw new Error('One folder is not an estate. Use miftah scan for it, or name an estate file.');
    const text = fs.readFileSync(targets[0], 'utf8');
    estate = parseEstate(text, path.basename(targets[0]));
    base = path.dirname(targets[0]);
  } else {
    estate = estateFromPaths(targets);
  }

  const level = levelFrom(options);
  if (options['fail-on'] === 'standard' && !level) throw new Error('--fail-on standard needs --standard ncs2.');
  options.config = { source: 'the estate file', profile: estate.profile };
  const resolved = resolveFrom(options);

  const scan = await scanEstate(estate, {
    base,
    ...estateOptions(options)
  });
  scan.version = VERSION;
  scan.profile = resolved.profile;
  scan.profileOrigin = describeProfile(resolved);
  const vendors = options.vendors && options.vendors !== true ? options.vendors : estate.vendors ? path.resolve(base, estate.vendors) : null;
  if (vendors) {
    if (!fs.existsSync(vendors)) throw new Error(`No vendor list at ${vendors}`);
    scan.vendors = readVendors(vendors);
  }
  if (level) scan.standard = against(scan, level);

  emit(scan, options);
  const summary = summariseEstate(scan, resolved.profile);
  writeBrief(summary, options.brief, options);
  if (!options.quiet) {
    printEstate(summary);
    if (scan.standard) printStandard(scan.standard);
  }
  if (options['fail-on'] === 'standard') return scan.standard.counts.refused ? 1 : 0;
  return failLevel(scan, options['fail-on']);
}

function printWrote(file, note = '') {
  if (screen) show(screen.wrote([file]));
  else process.stdout.write(`${cyan('wrote')} ${file}${note ? `  ${dim(note)}` : ''}\n`);
}

function writeBrief(summary, file, options) {
  if (!file) return;
  if (file === true) throw new Error('--brief needs a file name.');
  write(file, toBrief(summary, options.lang));
  if (!options.quiet) printWrote(path.relative(process.cwd(), path.resolve(file)));
}

async function commandBrief(options) {
  const scan = readScan(options._[1]);
  // The numbers the scan was made with, unless today's command says otherwise
  options.config = { source: 'the saved scan', profile: scan.profile || {} };
  const summary = summariseEstate(scan, profileFrom(options));
  writeBrief(summary, options.out || options.brief || 'miftah-brief.html', options);
  return 0;
}

// The options of an estate, for the commands that read one
function estateOptions(options) {
  return {
    probe: { timeout: Number(options.timeout) || 7000 },
    scan: {
      exclude: options.exclude,
      redactEvidence: options.redact !== false,
      strict: options.strict === true,
      maxFiles: options['max-files'] ? Number(options['max-files']) : undefined,
      lockfiles: options.lockfiles === true,
      ignoreFile: options['no-ignore-file'] !== true
    }
  };
}

// An estate file is scanned now, and a saved scan is taken as it is.
async function readEstate(file, options) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`${path.basename(file)} is not valid JSON: ${error.message}`);
  }
  if (Array.isArray(data.findings)) {
    options.config = { source: 'the saved scan', profile: data.profile || {} };
    return data;
  }
  const estate = parseEstate(JSON.stringify(data), path.basename(file));
  options.config = { source: 'the estate file', profile: estate.profile };
  const scan = await scanEstate(estate, { base: path.dirname(file), ...estateOptions(options) });
  scan.version = VERSION;
  return scan;
}

function planSettings(options) {
  const settings = {};
  if (options.teams !== undefined) {
    settings.teams = Number(options.teams);
    if (!Number.isInteger(settings.teams) || settings.teams < 1 || settings.teams > 100) throw new Error('--teams has to be a whole number from 1 to 100.');
  }
  if (options.start !== undefined) {
    if (!/^\d{4}-(?:0[1-9]|1[0-2])$/.test(String(options.start))) throw new Error('--start has to be a month such as 2027-01.');
    settings.start = options.start;
  }
  return settings;
}

const GATES = ['late', 'behind', 'new'];

async function commandGoals(options, keep = false) {
  const file = options._[1];
  if (file === 'list' && !keep) {
    show(choiceLines(options.lang, PAINT));
    return 0;
  }
  if (!file) throw new Error(keep ? 'Give an estate file. miftah govern scans every system in it each time it runs.' : 'Give an estate file or a saved scan.');
  if (options._.length > 2) throw new Error('Goals are measured on one file. Name the systems in an estate file.');
  if (!fs.existsSync(file)) throw new Error(`No such file: ${file}`);
  if (fs.statSync(file).isDirectory()) throw new Error('Goals are measured on an estate file or a saved scan. Write one with miftah scan <path> --json scan.json');
  for (const name of ['history', 'goals', 'write']) if (options[name] === true) throw new Error(`--${name} needs a file name.`);
  const gate = options['fail-on'];
  if (gate !== undefined && !GATES.includes(gate)) throw new Error(`--fail-on does not know ${gate} here. It takes ${GATES.join(', ')}.`);

  const scan = await readEstate(file, options);
  const systems = scan.estate ? scan.estate.systems : asEstate(scan).estate.systems;
  let strategy = {};
  if (options.goals) {
    if (!fs.existsSync(options.goals)) throw new Error(`No such file: ${options.goals}`);
    const errors = [];
    const raw = JSON.parse(fs.readFileSync(options.goals, 'utf8'));
    const own = Object.fromEntries(GOAL_FILE_KEYS.filter((key) => raw[key] !== undefined).map((key) => [key, raw[key]]));
    // A file of goals alone may name the services of the estate file.
    if (own.services === undefined && scan.estate) own.services = scan.estate.services;
    strategy = readGoals(own, systems, errors);
    if (errors.length) throw new Error(`${path.basename(options.goals)} needs fixing:\n${errors.map((line) => `  ${line}`).join('\n')}`);
  }
  const goals = strategy.goals || (scan.estate && scan.estate.goals) || [];
  const wanted = goals.some((goal) => policiesOf(goal).includes('ncs2'));
  const level = levelFrom(options, levelIn(scan)) || (wanted ? 'moderate' : null);

  // The history lives beside the estate file unless another place is named.
  const place = options.history || (keep ? path.join(path.dirname(file), 'miftah-history.json') : null);
  const history = place && fs.existsSync(place) ? readHistory(fs.readFileSync(place, 'utf8'), path.basename(place)) : emptyHistory();
  const shared = { profile: profileFrom(options), level, ...strategy };
  const plan = buildPlan(scan, { profile: shared.profile, level, plan: planSettings(options), compare: false });
  const result = measureGoals(scan, { ...shared, history, plan });
  const suggested = result.goals.length && !options.write ? [] : suggestGoals(scan, { ...shared, plan });

  const written = [];
  let kept = '';
  if (keep) {
    const next = record(history, result.reading);
    written.push(write(place, historyText(next)));
    kept = goalWords(options.lang).screen.added(result.at, goalWords(options.lang).count.readings(next.readings.length));
  }
  const { reading, ...rest } = result;
  if (options.write) {
    const all = [...goals, ...suggested].map(goalToFile);
    written.push(write(options.write, `${JSON.stringify({ generator: 'miftah', kind: 'goals', ...(strategy.services ? { services: strategy.services } : {}), goals: all, ...(strategy.exceptions ? { exceptions: strategy.exceptions, policiesOff: strategy.policiesOff } : {}) }, null, 2)}\n`));
  }
  if (options.json && options.json !== true) written.push(write(options.json, `${JSON.stringify(keep ? scan : rest, null, 2)}\n`));
  if (options.html && options.html !== true) written.push(write(options.html, goalsToHtml(result, options.lang)));
  if (options.csv && options.csv !== true) written.push(write(options.csv, goalsToCsv(result, options.lang)));
  if (!options.quiet) {
    show(goalLines(result, options.lang, PAINT));
    if (!result.goals.length && suggested.length) show(suggestionLines(suggested, options.lang, PAINT, options.write ? '' : `miftah goals ${file} --write goals.json`));
    if (kept) show(`${screen ? '\u200f' : ''}${kept}\n`);
    for (const one of written) printWrote(path.relative(process.cwd(), one));
  }
  if (gate === 'late') return result.goals.some((goal) => goal.state === 'late') ? 1 : 0;
  if (gate === 'behind') return result.goals.some(isBehind) ? 1 : 0;
  if (gate === 'new') return result.fresh ? 1 : 0;
  return 0;
}

const commandGovern = (options) => commandGoals(options, true);

async function commandPlan(options) {
  const file = options._[1];
  if (!file) throw new Error('Give an estate file or a saved scan.');
  if (options._.length > 2) throw new Error('A plan is made from one file. Name the systems in an estate file.');
  if (!fs.existsSync(file)) throw new Error(`No such file: ${file}`);
  if (fs.statSync(file).isDirectory()) throw new Error('A plan is made from an estate file or a saved scan. Write one with miftah scan <path> --json scan.json');

  const scan = await readEstate(file, options);

  const plan = buildPlan(scan, { profile: profileFrom(options), level: levelFrom(options, levelIn(scan)), plan: planSettings(options) });
  const written = [];
  if (options.json && options.json !== true) written.push(write(options.json, `${JSON.stringify(plan, null, 2)}\n`));
  if (options.html && options.html !== true) written.push(write(options.html, planToHtml(plan, options.lang)));
  if (options.csv && options.csv !== true) written.push(write(options.csv, planToCsv(plan, options.lang)));
  if (!options.quiet) {
    show(planLines(plan, options.lang, PAINT));
    for (const one of written) printWrote(path.relative(process.cwd(), one));
  }
  return options['fail-on'] === 'late' && (plan.systems.some((system) => system.late) || plan.unread.length) ? 1 : 0;
}

async function commandProgress(options) {
  const files = options._.slice(1);
  if (files.length < 2) throw new Error('Give two saved scans or more: miftah progress january.json june.json');
  const scans = files.map(readScan);
  options.config = { source: 'the saved scan', profile: scans[scans.length - 1].profile || {} };
  const progress = measureProgress(scans, { profile: profileFrom(options), level: levelFrom(options, levelIn(scans[scans.length - 1])) });
  const written = [];
  if (options.json && options.json !== true) written.push(write(options.json, `${JSON.stringify(progress, null, 2)}\n`));
  if (options.html && options.html !== true) written.push(write(options.html, progressToHtml(progress, options.lang)));
  if (!options.quiet) {
    show(progressLines(progress, options.lang, PAINT));
    for (const one of written) printWrote(path.relative(process.cwd(), one));
  }
  return options['fail-on'] === 'behind' && progress.behind.length ? 1 : 0;
}

const GAP_TEXT = {
  missing: (detail) => `${detail} is not there`,
  truncated: () => 'the limit of files or folders was reached',
  keystore: (detail) => `the keystore ${detail} was not read in full`,
  endpoint: (detail) => `${detail} did not answer`,
  nothing: () => 'nothing to read was found'
};

function printEstate(summary) {
  if (screen) return void show(screen.estate(summary));
  const { systems, steps, certificates, keystores, profile } = summary;
  const line = () => process.stdout.write(`${dim('-'.repeat(78))}\n`);
  process.stdout.write(`\n${bold('Miftah')} ${dim(`v${VERSION}`)}  ${summary.organisation || 'estate'}, ${plural(systems.length, 'system')}\n`);
  line();
  const width = Math.min(28, Math.max(8, ...systems.map((system) => system.name.length)));
  process.stdout.write(`  ${dim(`${'System'.padEnd(width)}  Risk  Exposed    Move due  First to change`)}\n`);
  for (const system of systems) {
    const unread = !system.assets && !system.steps.seen;
    const exposed = unread ? 'not read' : system.exposed ? `${system.mosca.deficit.toFixed(1)} years` : 'no';
    process.stdout.write(
      `  ${system.name.slice(0, width).padEnd(width)}  ${unread ? '   -' : (SEVERITY_PAINT[system.band] || dim)(String(system.risk).padStart(4))}  ` +
      `${(system.exposed ? red : dim)(exposed.padEnd(10))} ${(system.due || 'not set').padEnd(9)} ${dim(system.worst.slice(0, 2).join(', '))}${system.critical ? '  critical' : ''}\n`
    );
  }
  line();
  process.stdout.write(`  Certificates ${certificates.total}, valid past ${profile.crqcYear} with a key it breaks ${certificates.beyond}. Keystores ${keystores.total}, old protection ${keystores.old}\n`);
  process.stdout.write(`  Of ${systems.length}: read in full ${steps.seen}, owner ${steps.owned}, date ${steps.planned}, post quantum keys ${steps.keys}, signatures ${steps.signatures}\n`);
  const gaps = systems.flatMap((system) => system.gaps.map((gap) => `${system.name}: ${GAP_TEXT[gap.kind](gap.detail)}`));
  if (gaps.length) {
    line();
    process.stdout.write(`  ${amber('Not seen')}\n`);
    for (const gap of gaps) process.stdout.write(`    ${gap}\n`);
  }
  process.stdout.write('\n');
}

async function commandCert(options) {
  const target = options._[1];
  if (!target) throw new Error('Give a certificate file or a directory.');
  const results = inspectPath(target);
  if (options.json && options.json !== true) write(options.json, `${JSON.stringify(results, null, 2)}\n`);
  if (options.quiet) return 0;

  for (const cert of results) {
    if (screen) {
      show(screen.certificate(cert));
      continue;
    }
    if (cert.error) {
      process.stdout.write(`${red('unreadable')} ${cert.source}: ${cert.error}\n`);
      continue;
    }
    const painter = SEVERITY_PAINT[cert.severity] || dim;
    process.stdout.write(`\n${bold(cert.subject.split('\n')[0])}\n`);
    process.stdout.write(`  issuer     ${cert.issuer.split('\n')[0]}\n`);
    process.stdout.write(`  signature  ${cert.signatureAlgorithm} ${painter(`(${cert.signature.classical})`)}\n`);
    process.stdout.write(`  key        ${cert.publicKey.name}\n`);
    process.stdout.write(`  expires    ${cert.validTo.slice(0, 10)} ${dim(`${cert.daysLeft} days`)}\n`);
    process.stdout.write(`  quantum    ${cert.quantum === 'resistant' ? green(cert.quantum) : red(cert.quantum)}\n`);
    process.stdout.write(`  ${dim(cert.publicKey.advice)}\n`);
  }
  process.stdout.write('\n');
  return results.some((c) => c.severity === 'critical') ? 1 : 0;
}

async function commandTls(options) {
  const endpoint = options._[1];
  if (!endpoint) throw new Error('Give an endpoint as host:port.');
  const result = await probeTls(endpoint, { timeout: Number(options.timeout) || 7000 });
  if (options.json && options.json !== true) write(options.json, `${JSON.stringify(result, null, 2)}\n`);
  if (options.quiet) return 0;
  if (screen) {
    show(screen.tls(result));
    return result.reachable ? failLevel(result, options['fail-on']) : 1;
  }

  process.stdout.write(`\n${bold(result.endpoint)}\n`);
  if (!result.reachable) {
    process.stdout.write(`  ${red('no TLS handshake completed')}\n\n`);
    return 1;
  }
  for (const version of result.versions) {
    const label = version.version.padEnd(8);
    if (!version.supported) {
      process.stdout.write(`  ${label} ${dim('refused')} ${dim(version.error || '')}\n`);
      continue;
    }
    const painter = version.version === 'TLSv1.3' ? green : version.version === 'TLSv1.2' ? amber : red;
    process.stdout.write(`  ${label} ${painter('accepted')}  ${version.cipher || ''}  ${dim(version.group || '')}\n`);
  }
  if (result.negotiated) {
    process.stdout.write(`\n  negotiated ${bold(result.negotiated.version)} ${result.negotiated.cipher}\n`);
    process.stdout.write(`  group      ${result.negotiated.group || 'not reported'}\n`);
  }
  const leaf = result.chain[0];
  if (leaf && !leaf.error) {
    process.stdout.write(`  leaf       ${leaf.publicKey.name}, ${leaf.signatureAlgorithm}, ${leaf.daysLeft} days left\n`);
  }
  process.stdout.write('\n');
  for (const finding of result.findings.filter((f) => f.severity !== 'info')) {
    const painter = SEVERITY_PAINT[finding.severity] || dim;
    process.stdout.write(`  ${painter(finding.severity.padEnd(8))} ${finding.title}\n    ${dim(finding.advice)}\n`);
  }
  process.stdout.write('\n');
  return failLevel(result, options['fail-on']);
}

async function commandSsh(options) {
  const endpoint = options._[1];
  if (!endpoint) throw new Error('Give an endpoint as host:port.');
  const result = await probeSsh(endpoint, { timeout: Number(options.timeout) || 7000 });
  if (options.json && options.json !== true) write(options.json, `${JSON.stringify(result, null, 2)}\n`);
  if (options.quiet) return 0;
  if (screen) {
    show(screen.ssh(result));
    return result.reachable ? failLevel(result, options['fail-on']) : 1;
  }

  process.stdout.write(`\n${bold(result.endpoint)}\n`);
  if (!result.reachable) {
    process.stdout.write(`  ${red(result.error || 'unreachable')}\n\n`);
    return 1;
  }
  process.stdout.write(`  banner     ${result.banner}\n`);
  if (result.algorithms) {
    process.stdout.write(`  kex        ${result.algorithms.kex.slice(0, 4).join(', ')}\n`);
    process.stdout.write(`  host key   ${result.algorithms.hostKey.join(', ')}\n`);
    process.stdout.write(`  cipher     ${result.algorithms.cipherServerToClient.slice(0, 4).join(', ')}\n`);
  }
  process.stdout.write('\n');
  for (const finding of result.findings || []) {
    const painter = SEVERITY_PAINT[finding.severity] || dim;
    process.stdout.write(`  ${painter(finding.severity.padEnd(8))} ${finding.title}\n    ${dim(finding.advice)}\n`);
  }
  process.stdout.write('\n');
  return failLevel(result, options['fail-on']);
}

async function commandCbom(options) {
  const scan = readScan(options._[1]);
  const bom = buildCbom(scan, { version: VERSION });
  const check = validateCbom(bom);
  const out = options.out || options.cbom;
  const text = `${JSON.stringify(bom, null, 2)}\n`;
  if (out && out !== true) {
    write(out, text);
    if (!options.quiet) printWrote(out, `${bom.components.length} components`);
  } else {
    process.stdout.write(text);
  }
  if (!check.valid) {
    process.stderr.write(`${red('validation errors')}\n${check.errors.map((e) => `  ${e}`).join('\n')}\n`);
    return 1;
  }
  return 0;
}

async function commandRisk(options) {
  const scan = readScan(options._[1]);
  const estate = scoreEstate(scan.assets || [], profileFrom(options));
  if (options.json && options.json !== true) write(options.json, `${JSON.stringify(estate, null, 2)}\n`);
  if (!options.quiet) printSummary(scan, profileFrom(options));
  return estate.peakRisk >= 75 ? 1 : 0;
}

async function commandRoadmap(options) {
  const scan = readScan(options._[1]);
  const roadmap = buildRoadmap(scan, profileFrom(options), new Date(), levelFrom(options, levelIn(scan)));
  if (options.json && options.json !== true) write(options.json, `${JSON.stringify(roadmap, null, 2)}\n`);
  if (options.quiet) return 0;
  if (screen) {
    show(screen.roadmap(roadmap));
    return 0;
  }

  process.stdout.write(`\n${bold('Migration roadmap')}  ${dim(`readiness ${roadmap.readiness}/100`)}\n\n`);
  process.stdout.write(`${bold('Priority actions')}\n`);
  for (const [index, action] of roadmap.actions.entries()) {
    process.stdout.write(`  ${index + 1}. ${action.action}\n     ${dim(action.detail)}\n`);
  }
  for (const wave of roadmap.waves) {
    process.stdout.write(`\n${bold(`Wave ${wave.id}. ${wave.name}`)}  ${dim(`(${wave.window})`)}\n`);
    process.stdout.write(`  ${dim(wave.goal)}\n`);
    if (!wave.items.length) {
      process.stdout.write(`  ${dim('nothing in this wave')}\n`);
      continue;
    }
    for (const item of wave.items) {
      const painter = SEVERITY_PAINT[item.band] || dim;
      process.stdout.write(`  ${painter(String(item.risk).padStart(3))}  ${item.from.padEnd(30)} ${dim('->')} ${item.to}\n${' '.repeat(7)}${dim(`${plural(item.occurrences, 'use')}, ${item.effort} effort`)}\n`);
    }
  }
  process.stdout.write('\n');
  return 0;
}

async function commandDiff(options) {
  const [, beforeFile, afterFile] = options._;
  if (!beforeFile || !afterFile) throw new Error('Give two scan results: miftah diff before.json after.json');
  for (const file of [beforeFile, afterFile]) {
    if (!fs.existsSync(file)) throw new Error(`No such file: ${file}`);
  }

  const before = JSON.parse(fs.readFileSync(beforeFile, 'utf8'));
  const after = JSON.parse(fs.readFileSync(afterFile, 'utf8'));
  const result = diffScans(before, after, { profile: profileFrom(options) });

  if (options.json && options.json !== true) {
    write(options.json, `${JSON.stringify(result, null, 2)}\n`);
  }
  if (options.quiet) return failDiff(result, options);
  if (screen) {
    show(screen.diff(result));
    return failDiff(result, options);
  }

  const arrow = (change, goodWhenPositive = true) => {
    if (change === 0) return dim('no change');
    const better = goodWhenPositive ? change > 0 : change < 0;
    const text = `${change > 0 ? '+' : ''}${change}`;
    return better ? green(text) : red(text);
  };

  process.stdout.write(`\n${bold('Posture change')}`);
  if (result.elapsedDays !== null) process.stdout.write(`  ${dim(`${result.elapsedDays} days apart`)}`);
  process.stdout.write(`\n${'-'.repeat(64)}\n`);
  process.stdout.write(`  Readiness            ${result.readiness.before} to ${result.readiness.after}  ${arrow(result.readiness.change)}\n`);
  process.stdout.write(`  Findings             ${result.before.findings} to ${result.after.findings}  ${green(`${result.findings.resolved.length} fixed`)}  ${result.findings.introduced.length ? red(`${result.findings.introduced.length} new`) : dim('0 new')}\n`);
  process.stdout.write(`  Quantum broken       ${arrow(result.quantum.quantumBroken, false)}\n`);

  // The number with no code change behind it, and the reason a quiet quarter is
  // still a worse quarter.
  if (result.horizon.marginLost > 0) {
    process.stdout.write(`${'-'.repeat(64)}\n`);
    process.stdout.write(`  ${amber('Margin lost to time')}  ${result.horizon.marginLost} years. `);
    process.stdout.write(`Runway ${result.horizon.yearsBefore} to ${result.horizon.yearsAfter} years.\n`);
    process.stdout.write(`  ${dim('The horizon is a fixed year, so standing still moves you toward it.')}\n`);
  }

  if (result.assets.worse.length) {
    process.stdout.write(`\n  ${bold('Worse')}\n`);
    for (const item of result.assets.worse) {
      process.stdout.write(`    ${red(item.name.padEnd(26))} ${item.from} to ${item.to}\n`);
    }
  }
  if (result.assets.better.length) {
    process.stdout.write(`\n  ${bold('Better')}\n`);
    for (const item of result.assets.better) {
      process.stdout.write(`    ${green(item.name.padEnd(26))} ${item.from} to ${item.to}\n`);
    }
  }
  if (result.assets.added.length) {
    process.stdout.write(`\n  ${bold('New assets')}  ${result.assets.added.map((a) => a.name).join(', ')}\n`);
  }
  if (result.assets.removed.length) {
    process.stdout.write(`\n  ${bold('Gone')}  ${result.assets.removed.map((a) => a.name).join(', ')}\n`);
  }

  process.stdout.write(`\n  ${summariseDiff(result)}\n\n`);
  return failDiff(result, options);
}

function failDiff(result, options) {
  return options['fail-on'] && result.regressed ? 1 : 0;
}

async function commandChecklist(options) {
  const scan = options._[1] ? readScan(options._[1]) : { findings: [], assets: [] };
  const result = runChecklist(scan);
  if (options.json && options.json !== true) write(options.json, `${JSON.stringify(result, null, 2)}\n`);
  if (options.quiet) return 0;
  if (screen) {
    show(screen.checklist(result));
    return result.counts.fail > 0 ? 1 : 0;
  }

  const painter = { pass: green, fail: red, partial: amber, manual: dim };
  process.stdout.write(`\n${bold('Crypto agility')}  ${dim(`${result.score}/100 across ${result.scorable} answerable checks of ${result.results.length}, ${result.results.length - result.scorable} need a person`)}\n\n`);
  for (const check of result.results) {
    process.stdout.write(`  ${painter[check.status](check.status.padEnd(8))} ${check.title}\n`);
    if (check.detail) process.stdout.write(`           ${dim(check.detail)}\n`);
  }
  process.stdout.write('\n');
  return result.counts.fail > 0 ? 1 : 0;
}

async function commandReport(options) {
  const scan = readScan(options._[1]);
  const model = assemble(scan, profileFrom(options), new Date(), { level: levelFrom(options, levelIn(scan)) });
  const locale = options.lang;
  const out = options.out;

  if (options.md && options.md !== true) write(options.md, toMarkdown(model, locale));
  if (options.html && options.html !== true) write(options.html, toHtml(model, locale));
  if (options.register && options.register !== true) write(options.register, toRegister(model, locale));
  if (out && out !== true) {
    write(out, out.endsWith('.html') ? toHtml(model, locale) : toMarkdown(model, locale));
  }
  if (!options.md && !options.html && !options.register && !out) {
    process.stdout.write(toMarkdown(model, locale));
    return 0;
  }
  if (!options.quiet) printWrote(...(screen ? [[options.md, options.html, options.register, out].filter((one) => one && one !== true).join(' ')] : [`report in ${locale}`]));
  return 0;
}

async function commandConsole(options) {
  const scan = options._[1] ? readScan(options._[1]) : null;
  if ((options.history || options.goals) && !scan) throw new Error('A history and goals belong to a scan. Give the scan too: miftah console scan.json --history history.json');
  for (const name of ['history', 'goals']) if (options[name] && !fs.existsSync(options[name])) throw new Error(`No such file: ${options[name]}`);
  const own = {};
  if (options.history) own.history = readHistory(fs.readFileSync(options.history, 'utf8'), path.basename(options.history));
  if (options.goals) own.goals = JSON.parse(fs.readFileSync(options.goals, 'utf8'));
  const html = buildConsole(scan, { version: VERSION, locale: options.lang, ...own });
  const out = options.out || 'miftah-console.html';
  write(out, html);
  if (!options.quiet) printWrote(out, 'open it in a browser');
  return 0;
}

const COMMANDS = {
  scan: commandScan,
  estate: commandEstate,
  brief: commandBrief,
  goals: commandGoals,
  govern: commandGovern,
  plan: commandPlan,
  progress: commandProgress,
  baseline: commandBaseline,
  diff: commandDiff,
  cert: commandCert,
  certs: commandCert,
  tls: commandTls,
  ssh: commandSsh,
  cbom: commandCbom,
  risk: commandRisk,
  roadmap: commandRoadmap,
  checklist: commandChecklist,
  agility: commandChecklist,
  report: commandReport,
  console: commandConsole
};

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.version) {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }
  // An unknown language stops the run, where it used to fall back to English unseen.
  const lang = options.lang ?? (process.env.MIFTAH_LANG || 'en');
  if (lang !== 'en' && lang !== 'ar') throw new Error(`--lang takes en or ar, not ${lang === true ? 'nothing' : lang}.`);
  options.lang = lang;
  if (lang === 'ar') screen = arabicTerminal(PAINT, VERSION);
  const usage = lang === 'ar' ? USAGE_AR(VERSION, DEFAULT_PROFILE) : USAGE;
  const command = options._[0];
  if (!command || options.help) {
    process.stdout.write(usage);
    return command ? 0 : 1;
  }
  const handler = COMMANDS[command];
  if (!handler) {
    process.stderr.write(`${red(screen ? `أمر غير معروف: ${command}` : `Unknown command: ${command}`)}\n\n${usage}`);
    return 1;
  }
  return handler(options);
}

main()
  .then((code) => {
    process.exitCode = code || 0;
  })
  .catch((error) => {
    process.stderr.write(screen ? `${red('مفتاح')}: ${errorInArabic(error.message)}\n` : `${red('miftah:')} ${error.message}\n`);
    process.exitCode = 2;
  });
