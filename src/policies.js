// The policies that a goal is measured by. Each one is a sentence that is either true of a
// system or not, and every place where it is not true is a violation with a name of its own,
// so two scans can be compared one by one.
//
// A policy says what this tool can see in code, settings, certificates and live servers. It
// is evidence for an auditor and not the audit.

import { asEstate, openWork } from './plan.js';
import { summariseEstate } from './summary.js';
import { DEFAULT_PROFILE } from './risk.js';
import { NCS2, against } from './ncs2.js';
import { CORF } from './corf.js';

// Data that stays secret this long is read in a time when half the key may be gone.
export const LONG = 10;
// Days before its end when a certificate has to be renewed already
export const SOON = 30;

const NIST = { name: 'NIST IR 8547', url: 'https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf' };
const NIST_131 = { name: 'NIST SP 800-131A', url: 'https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-131Ar2.pdf' };
const NCSC = { name: 'NCSC', url: 'https://www.ncsc.gov.uk/guidance/pqc-migration-timelines' };
const TLS_OLD = { name: 'RFC 8996', url: 'https://www.rfc-editor.org/rfc/rfc8996' };
const PCI = { name: 'PCI DSS 4.0.1', url: 'https://www.pcisecuritystandards.org/document_library/' };
const corf = (at) => ({ name: CORF.name, url: CORF.url, at });
const pci = (at) => ({ ...PCI, at });

// work is the step of the plan that resolves the violation. A violation without one is a
// decision, and it needs a person more than it needs a month of work.
export const POLICIES = [
  { id: 'inventory', stage: 'discover', work: 'find', refs: [corf('7.1.4.2'), { ...NCSC, at: '2028' }, pci('12.3.3')] },
  { id: 'owners', stage: 'discover', work: 'find', file: true, refs: [corf('7.1.4.3')] },
  { id: 'dates', stage: 'discover', work: null, file: true, refs: [corf('7.1.4.3'), { ...NCSC, at: '2028' }] },
  { id: 'suppliers', stage: 'discover', work: null, file: true, refs: [corf('7.1.4.3'), corf('9.1.1.1')] },
  { id: 'weak', stage: 'today', work: 'weak', refs: [corf('5.7.1.3'), NIST_131] },
  { id: 'tls', stage: 'today', work: 'weak', refs: [TLS_OLD, corf('9.1.1.3'), pci('4.2.1')] },
  { id: 'secrets', stage: 'today', work: 'weak', refs: [corf('5.7.1.2')] },
  { id: 'keystores', stage: 'today', work: 'weak', refs: [corf('5.7.1.2')] },
  { id: 'renewal', stage: 'today', work: null, refs: [pci('4.2.1')] },
  { id: 'key-exchange', stage: 'quantum', work: 'keys', refs: [NIST, corf('7.1.4.1')] },
  { id: 'stored-data', stage: 'quantum', work: 'rest', refs: [corf('5.7.1.4')] },
  { id: 'signatures', stage: 'quantum', work: 'signatures', refs: [NIST, corf('7.1.4.1')] },
  { id: 'certificates', stage: 'quantum', work: null, refs: [NIST, pci('4.2.1.1')] },
  { id: 'ncs2', stage: 'standard', work: null, refs: [{ name: NCS2.name, url: NCS2.page.en, urls: NCS2.page }] }
];

export const POLICY = Object.fromEntries(POLICIES.map((policy) => [policy.id, policy]));
export const POLICY_IDS = POLICIES.map((policy) => policy.id);

const DAY = 86400000;
const named = (cert) => {
  const text = String(cert.subject || '').split('\n').map((part) => part.trim()).filter(Boolean);
  return (text.find((part) => /^CN=/.test(part)) || text[0] || cert.source || '').replace(/^CN=/, '');
};
// A renewed certificate is another certificate, so the old violation closes and the name
// alone would not show it.
const certificateKey = (cert) => (cert.fingerprint256 ? cert.fingerprint256.replace(/:/g, '').slice(0, 16) : `${named(cert)} ${cert.serialNumber || ''}`.trim());

// What each system holds against each policy.
//   applies  the policy has something to say about this system
//   known    it could be judged, which needs a system that was read
export function checkPolicies(scan, options = {}) {
  const profile = { ...DEFAULT_PROFILE, ...(options.profile || {}) };
  const now = options.now || new Date();
  const level = options.level || null;
  const estate = asEstate(scan);
  const summary = options.summary || summariseEstate(estate, profile, now);
  const work = openWork(estate, level);
  // An owner and a date are asked where somebody described the estate, and not of a folder.
  const described = Boolean(estate.estate.organisation);
  const raw = new Map(estate.estate.systems.map((system) => [system.name, system]));

  return summary.systems.map((system) => {
    const own = raw.get(system.name) || {};
    const open = work.get(system.name);
    const mine = (list) => (list || []).filter((item) => item.system === system.name);
    const unread = !system.assets && !system.steps.seen;
    const full = !system.gaps.length;
    const cells = {};
    const put = (id, applies, violations = []) => {
      const policy = POLICY[id];
      cells[id] = {
        applies: Boolean(applies),
        known: !unread || id === 'inventory' || Boolean(policy.file),
        violations: applies ? violations.map((item) => ({ id: `${id}|${item.item}`, policy: id, system: system.name, work: policy.work, name: '', to: '', uses: 0, places: [], ...item })) : []
      };
    };
    const items = (kind, id) => open[kind].filter((item) => item.policy === id).map((item) => ({ item: item.id, name: item.name, to: item.to, uses: item.uses, places: item.places }));

    put('inventory', true, system.gaps.map((gap) => ({ item: `${gap.kind}|${gap.detail}` })));
    put('owners', described, [
      ...(system.owner ? [] : [{ item: 'owner' }]),
      ...(system.data ? [] : [{ item: 'data' }]),
      ...(own.shelfLife === undefined ? [{ item: 'secrecy' }] : [])
    ]);
    put('dates', described, !system.due ? [{ item: 'none' }] : system.late ? [{ item: 'late', name: system.due.slice(0, 7) }] : []);
    put('suppliers', system.supplier, own.vendorReady ? [] : [{ item: system.supplier, name: system.supplier }]);

    put('weak', true, items('weak', 'weak'));
    put('tls', true, items('weak', 'tls'));
    put('secrets', true, items('weak', 'secrets'));
    put('keystores', mine(estate.keystores).length, items('weak', 'keystores'));

    const certificates = [...new Map(mine(estate.certificates).filter((cert) => cert && !cert.error).map((cert) => [certificateKey(cert), cert])).entries()];
    const ends = (cert) => new Date(cert.validTo);
    const held = (test) => certificates.filter(([, cert]) => test(cert)).map(([item, cert]) => ({ item, name: named(cert), uses: 1, places: [cert.source].filter(Boolean), until: ends(cert).toISOString().slice(0, 10) }));
    put('renewal', certificates.length, held((cert) => ends(cert).getTime() - now.getTime() < SOON * DAY));
    put('certificates', certificates.length, held((cert) => cert.quantum === 'broken' && ends(cert).getUTCFullYear() >= summary.profile.crqcYear));

    put('key-exchange', true, items('keys', 'key-exchange'));
    put('stored-data', system.shelfLife >= LONG, items('rest', 'stored-data'));
    put('signatures', true, items('signatures', 'signatures'));
    put('ncs2', level, level ? refused(estate, mine, level) : []);
    return { name: system.name, unread, full, cells };
  });
}

// What the level of the Saudi standard does not accept in one system
function refused(estate, mine, level) {
  const result = against({
    findings: mine(estate.findings), named: mine(estate.named), certificates: mine(estate.certificates),
    endpoints: mine(estate.endpoints), sshEndpoints: mine(estate.sshEndpoints)
  }, level);
  return [
    ...result.rows.filter((row) => row.verdict === 'refused').map((row) => ({ item: `${row.kind}|${row.id}`, name: row.name, to: row.instead, uses: row.uses, places: row.places, at: row.at })),
    ...result.certificates.filter((cert) => cert.verdict === 'refused').map((cert) => ({
      item: `certificate|${cert.subject}|${cert.source}`, name: String(cert.subject).replace(/^CN=/, ''), uses: 1, places: [cert.source].filter(Boolean), at: cert.faults[0]?.at
    }))
  ];
}

export default checkPolicies;
