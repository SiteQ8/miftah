// The register of cryptographic assets, as a CSV that opens in a spreadsheet.
//
// The scan fills what it knows: the asset, where it is, how it stands today and against a
// quantum computer, and what replaces it. The rest stays empty for the people who know the
// systems: which service it belongs to, what data it protects, who owns it and by when.

import { t } from './i18n.js';
import { arabic } from './arabic.js';
import { lookup } from './catalog.js';
import { scoreAsset } from './risk.js';
import { targetFor } from './roadmap.js';
import { VERDICTS, insteadOfAsset, insteadOfUse, judge, judgeCertificate, useOf } from './ncs2.js';

const FILLED = ['number', 'asset', 'type', 'found', 'places', 'uses', 'today', 'quantum', 'verdict', 'section', 'instead', 'risk'];
const EMPTY = ['system', 'data', 'sensitivity', 'years', 'owner', 'supplier', 'constraints', 'due', 'notes'];

// Where an asset lives: the first folder of its path, or the file itself at the top
const folderOf = (file) => String(file).split(/[\\/]/).slice(0, -1)[0] || file;
const lineOf = (item) => (item.line ? `${item.file}:${item.line}` : item.file);

const CLASSICAL_ORDER = ['broken', 'weak', 'legacy', 'acceptable', 'strong'];
const QUANTUM_ORDER = ['broken', 'weakened', 'unknown', 'resistant'];
function worst(order, a, b) {
  if (!a || !b) return a || b || null;
  const rank = (word) => (order.includes(word) ? order.indexOf(word) : order.length);
  return rank(a) <= rank(b) ? a : b;
}

export function registerRows(model) {
  // In a scan of an estate every item knows its system, and one asset can be in several.
  let current = null;
  const { scan, level, estate } = model;
  const now = new Date(model.generatedAt);
  const rows = new Map();

  const put = (key, item, place, uses = 1) => {
    if (!rows.has(key)) rows.set(key, { ...item, places: [], uses: 0, systems: [] });
    const row = rows.get(key);
    if (current && !row.systems.includes(current)) row.systems.push(current);
    row.uses += uses;
    row.classical = worst(CLASSICAL_ORDER, row.classical, item.classical);
    row.quantum = worst(QUANTUM_ORDER, row.quantum, item.quantum);
    if (item.verdict && VERDICTS.indexOf(item.verdict) < VERDICTS.indexOf(row.verdict)) row.verdict = item.verdict;
    if (place && row.places.length < 3 && !row.places.includes(place)) row.places.push(place);
  };

  // The settings of a protocol in one file are one asset, whatever they name.
  const protocols = new Map();
  for (const item of scan.named || []) {
    current = item.system;
    if (item.context || item.kind === 'mode') continue;
    const protocol = /^ssh/.test(item.kind) ? 'ssh' : 'tls';
    if (item.kind !== 'version') protocols.set(lineOf(item), protocol);
    put(`protocol|${protocol}|${item.file}`, settings(protocol, item.file, level && judge({ ...item, id: item.name }, level).verdict, level), lineOf(item));
  }

  for (const finding of scan.findings || []) {
    current = finding.system;
    // What stands only in a test, in prose or in a list is not an asset of the entity, and
    // endpoints and certificates have rows of their own.
    if (finding.contextNote || /^MFT-(?:X|T01|S01)/.test(finding.rule)) continue;
    const name = finding.algorithm || finding.mode || finding.materialType || finding.protocol;
    if (!name) continue;
    const use = useOf(finding);
    const word = level && use ? judge(use, level) : null;

    const protocol = finding.materialType ? null : protocols.get(lineOf(finding)) || (finding.algorithm ? null : finding.protocol);
    if (protocol) {
      const verdict = word && use.kind === 'version' ? word.verdict : null;
      // What a listed name is made of is already counted with the name.
      const counted = finding.algorithm || protocol === 'ssh' ? 0 : 1;
      put(`protocol|${protocol}|${finding.file}`, { ...settings(protocol, finding.file, verdict, level), classical: finding.classical, quantum: finding.quantum }, lineOf(finding), counted);
      continue;
    }

    const meta = lookup(finding.algorithm) || {};
    const asset = {
      algorithm: finding.algorithm, mode: finding.mode, materialType: finding.materialType, bits: finding.bits,
      primitive: finding.assetPrimitive || meta.primitive || 'unknown', replacement: meta.replacement, quantum: finding.quantum
    };
    put(`${use ? `${use.kind}|${use.id}` : name}|${folderOf(finding.file)}`, {
      name: use ? use.name : finding.assetLabel || meta.name || name,
      type: finding.materialType ? 'key' : `primitive.${asset.primitive}`,
      found: folderOf(finding.file),
      classical: finding.classical,
      quantum: finding.quantum,
      verdict: word && word.verdict,
      at: word ? word.at : '',
      instead: word ? insteadOfUse(use, level) : targetFor(asset)
    }, lineOf(finding));
  }

  for (const endpoint of [...(scan.endpoints || []), ...(scan.sshEndpoints || [])]) {
    if (!endpoint.reachable) continue;
    current = endpoint.system;
    const protocol = endpoint.versions ? 'tls' : 'ssh';
    const quantum = (endpoint.findings || []).reduce((sum, finding) => worst(QUANTUM_ORDER, sum, finding.quantum), null);
    const classical = (endpoint.findings || []).reduce((sum, finding) => worst(CLASSICAL_ORDER, sum, finding.classical), null);
    put(`protocol|${protocol}|${endpoint.endpoint}`, { ...settings(protocol, endpoint.endpoint, level && 'look', level), quantum, classical }, endpoint.endpoint);
  }
  for (const cert of (scan.certificates || []).filter((item) => item && !item.error)) {
    current = cert.system;
    const word = level ? judgeCertificate(cert, level) : null;
    put(`certificate|${cert.fingerprint256 || cert.subject}`, {
      name: String(cert.subject || '').replace(/\n/g, ' '), type: 'certificate', found: cert.source || '', classical: cert.classical, quantum: cert.quantum,
      verdict: word && word.verdict, at: word ? word.faults.map((fault) => fault.at).join(' ') : '', instead: ''
    }, cert.source);
  }
  for (const library of scan.dependencies || []) {
    current = library.system;
    put(`library|${library.ecosystem}|${library.name}`, {
      name: `${library.name} ${library.version || ''}`.trim(), type: 'library', found: library.ecosystem,
      classical: library.classical, quantum: library.quantum, instead: ''
    }, library.manifest);
  }

  for (const row of rows.values()) row.risk = scoreAsset({ classical: row.classical, quantum: row.quantum, occurrences: Array(Math.max(1, row.uses)).fill(0) }, estate.profile, now).score;
  return [...rows.values()].sort((a, b) => b.risk - a.risk || (a.name < b.name ? -1 : 1));
}

function settings(protocol, found, verdict, level) {
  const asset = { protocol };
  return {
    name: protocol === 'ssh' ? 'SSH configuration' : 'TLS configuration', type: 'protocol', found,
    classical: null, quantum: null, verdict, at: level ? { ssh: '4-5', tls: '4-3' }[protocol] : '',
    instead: (level && insteadOfAsset(asset, level)) || targetFor(asset)
  };
}

// A cell that starts with one of these signs would run as a formula in a spreadsheet.
export const cell = (value) => {
  const text = String(value ?? '').replace(/^(?=[=+\-@\t\r])/, "'");
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export function toRegister(model, locale = 'en') {
  const L = (key) => t(locale, key);
  const say = (text) => (locale === 'ar' ? arabic(text) ?? String(text ?? '') : String(text ?? ''));
  const word = (group, value) => (value ? L(`${group}.${value}`) : '');
  const columns = FILLED.filter((name) => model.level || (name !== 'verdict' && name !== 'section')).concat(EMPTY);

  // The estate file already names what a scan cannot know.
  const systems = new Map((model.scan.estate?.systems || []).map((system) => [system.name, system]));
  const known = (row, key) => [...new Set((row.systems || []).map((name) => systems.get(name)?.[key]).filter((value) => value !== undefined && value !== ''))];

  const lines = [columns.map((name) => L(`register.${name}`))];
  registerRows(model).forEach((row, index) => {
    const filled = {
      number: index + 1,
      asset: say(row.name),
      type: /^primitive\./.test(row.type) ? L(row.type) : L(`registerType.${row.type}`),
      found: row.found,
      places: row.places.join(' '),
      uses: row.uses,
      today: word('classical', row.classical),
      quantum: word('quantum', row.quantum),
      verdict: word('ncs', row.verdict),
      section: row.at,
      instead: say(row.instead),
      risk: row.risk ?? '',
      system: (row.systems || []).join(', '),
      data: known(row, 'data').join(', '),
      // The longest of the systems it serves
      years: known(row, 'shelfLife').length ? Math.max(...known(row, 'shelfLife')) : '',
      owner: known(row, 'owner').join(', '),
      supplier: known(row, 'supplier').join(', '),
      // The first of the dates
      due: known(row, 'due').sort()[0] || ''
    };
    lines.push(columns.map((name) => filled[name] ?? ''));
  });
  // The mark at the start tells a spreadsheet that the text is UTF-8.
  return `\ufeff${lines.map((line) => line.map(cell).join(',')).join('\r\n')}\r\n`;
}

export default toRegister;
