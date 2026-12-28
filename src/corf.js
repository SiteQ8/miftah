// The controls on cryptography in the Cyber and Operational Resilience Framework of the
// Central Bank of Kuwait, CORF version 1.0, and what an estate scan gives for each one.
//
// The numbers and the pages are those of the official English document. The words are our
// own and shorter, and the document is what counts. A scan is evidence for an assessor and
// never a verdict, so nothing here says that a control is met.

export const CORF = {
  name: 'CORF 1.0',
  url: 'https://www.cbk.gov.kw/en/images/corf-170113_v10_tcm10-170113.pdf'
};

// state: gives, the scan is evidence for it. part, it covers some of it. person, it does
// not cover it.
export const CONTROLS = [
  { id: '5.7.1.1', page: 250, key: 'policy', state: () => 'person' },
  { id: '5.7.1.2', page: 250, key: 'keys', state: () => 'part' },
  { id: '5.7.1.3', page: 250, key: 'length', state: () => 'gives' },
  { id: '5.7.1.4', page: 250, key: 'use', state: () => 'part' },
  { id: '7.1.4.1', page: 269, key: 'adopt', state: () => 'gives' },
  { id: '7.1.4.2', page: 270, key: 'assess', state: () => 'gives' },
  { id: '7.1.4.3', page: 270, key: 'strategy', state: (s) => (s.steps.planned === s.systems.length && s.steps.owned === s.systems.length ? 'gives' : 'part') },
  { id: '7.1.4.4', page: 270, key: 'test', state: () => 'person' },
  { id: '9.1.1.1', page: 370, key: 'thirdPolicy', state: () => 'person' },
  { id: '9.1.1.3', page: 370, key: 'thirdTransit', state: (s) => (s.suppliers.length ? 'part' : 'person') }
];

export function corfRows(summary, day = (date) => date.slice(0, 10)) {
  const { systems, steps, keystores, certificates, suppliers, weakToday } = summary;
  const numbers = {
    systems: systems.length, planned: steps.planned, owned: steps.owned, keys: steps.keys, signatures: steps.signatures,
    stores: keystores.total, old: keystores.old, weak: weakToday, certs: certificates.total, short: certificates.shortKey,
    critical: summary.critical, suppliers: suppliers.length, date: day(summary.generatedAt)
  };
  return CONTROLS.map(({ id, page, key, state }) => ({ id, page, key, state: state(summary), numbers }));
}

export default corfRows;
