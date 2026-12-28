// The invented bank of examples/strategy did not fix everything in one day. This writes its
// history: the estate as it was at five earlier dates, each one scanned by the tool itself.
// Then it scans the bank as it is now, and puts both in the sample that the console carries.
//
//   node scripts/build-sample.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { parseEstate, scanEstate } from '../src/estate.js';
import { checkPolicies } from '../src/policies.js';
import { emptyHistory, historyText, readingOf, record } from '../src/history.js';

const ROOT = path.join(import.meta.dirname, '..', 'examples', 'strategy');
const OUT = path.join(ROOT, 'history.json');
const SAMPLE = path.join(import.meta.dirname, '..', 'src', 'console', 'sample.json');
const TODAY = '2026-12-20';
const PROFILE = { shelfLife: 10, migrationYears: 5, crqcYear: 2033, exposure: 'internet' };
const DATES = ['2026-03-01', '2026-05-03', '2026-07-05', '2026-09-06', '2026-11-01'];

const nginx = (protocols, groups) => `server {
  listen 443 ssl;
  server_name portal.sample-bank.example;
  ssl_protocols ${protocols};
  ssl_ecdh_curve ${groups};
  ssl_ciphers ECDHE-RSA-AES256-GCM-SHA384:ECDHE-RSA-AES128-GCM-SHA256;
}
`;
const link = (kex) => `Host settlement.partner.example\n  KexAlgorithms ${kex}\n  Ciphers aes256-gcm@openssh.com\n  HostKeyAlgorithms rsa-sha2-512\n`;
// A key of no meaning, put together here so that no scanner of this repository trips on it
const key = Array.from({ length: 40 }, (_, i) => 'abcdef0123456789'[(i * 7 + 3) % 16]).join('');

// What each change replaced, and the day it was made. A file of null was not there yet.
const FILES = [
  { on: '2026-12-10', file: 'settlement-link/ssh_config', before: link('curve25519-sha256') },
  { on: '2026-04-20', file: 'settlement-link/ssh_config', before: link('diffie-hellman-group14-sha1,curve25519-sha256') },
  { on: '2026-08-20', file: 'customer-portal/nginx.conf', before: nginx('TLSv1.2 TLSv1.3', 'X25519:prime256v1') },
  { on: '2026-04-10', file: 'customer-portal/nginx.conf', before: nginx('TLSv1.1 TLSv1.2', 'X25519:prime256v1') },
  { on: '2026-04-28', file: 'mobile-api/settings.yaml', before: `token_secret: "${key}"\n` },
  { on: '2026-10-12', file: 'payments-api/partners.crt', before: null },
  { on: '2026-08-15', file: 'payments-api/Cipher3.java', before: 'class Cipher3 {\n  Object old() throws Exception {\n    return javax.crypto.Cipher.getInstance("DESede/CBC/PKCS5Padding");\n  }\n}\n' },
  { on: '2026-06-15', file: 'document-signing/digest.py', before: 'import hashlib\n\n\ndef digest(contract):\n    return hashlib.sha1(contract).digest()\n' }
];
// What was not known yet about a system, and the day somebody wrote it down
const FACTS = [
  { on: '2026-04-15', system: 'settlement-link', keys: ['owner', 'data', 'shelfLife'] },
  { on: '2026-08-01', system: 'document-signing', keys: ['owner', 'data', 'shelfLife'] },
  { on: '2026-06-20', system: 'data-warehouse', keys: ['owner', 'data', 'shelfLife', 'path'] },
  { on: '2026-09-20', system: 'old-terminals', keys: ['owner', 'data', 'shelfLife'] },
  { on: '2026-08-10', system: 'records-archive', keys: ['vendorReady'] },
  { on: '2026-06-01', system: 'payments-api', keys: ['due'] },
  { on: '2026-06-01', system: 'settlement-link', keys: ['due'] },
  { on: '2026-08-10', system: 'records-archive', keys: ['due'] },
  { on: '2026-08-25', system: 'data-warehouse', keys: ['due'] },
  { on: '2026-10-05', system: 'branch-gateway', keys: ['due'] }
];

const described = JSON.parse(fs.readFileSync(path.join(ROOT, 'estate.json'), 'utf8'));

// The bank as it was on one day. Its first plan began in April, and in December it was moved
// to the new year.
export async function bankOn(date) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'miftah-history-'));
  fs.cpSync(ROOT, dir, { recursive: true });
  // The keystore of the payments team was in the old Java format until October.
  if (date < '2026-10-12') fs.copyFileSync(path.join(ROOT, '..', 'estate', 'payments-api', 'partners.jks'), path.join(dir, 'payments-api', 'partners.jks'));
  for (const { on, file, before } of FILES) {
    if (on <= date) continue;
    if (before === null) fs.rmSync(path.join(dir, file));
    else fs.writeFileSync(path.join(dir, file), before);
  }
  const raw = structuredClone(described);
  for (const { on, system, keys } of FACTS) {
    const own = raw.systems.find((one) => one.name === system);
    if (on > date) for (const name of keys) delete own[name];
  }
  if (date < TODAY) raw.plan.start = '2026-04';
  const estate = parseEstate(JSON.stringify(raw));
  const scan = await scanEstate(estate, { base: dir });
  fs.rmSync(dir, { recursive: true });
  return Object.assign(scan, { startedAt: `${date}T08:00:00.000Z`, durationMs: 0, profile: { ...PROFILE, ...estate.profile } });
}

// The names of the sample in Arabic. The systems keep theirs, as they do in a real estate.
const ar = {
  'Sample Bank': 'بنك للعرض',
  'Instant payments': 'المدفوعات الفورية', 'Money moves at once and cannot be called back': 'ينتقل المال فورا ولا يمكن استرجاعه', 'Head of payments': 'مدير المدفوعات',
  'Online and mobile banking': 'الخدمات عبر الإنترنت والهاتف', 'Every customer signs in through it': 'يدخل منها كل عميل', 'Head of digital channels': 'مدير القنوات الرقمية',
  Cards: 'البطاقات', 'Runs day and night for every customer': 'تعمل ليلا ونهارا لكل العملاء', 'Head of cards': 'مدير البطاقات',
  'Loans and contracts': 'التمويل والعقود', 'Holds identity papers for 25 years': 'فيها وثائق هوية تحفظ 25 سنة', 'Head of operations': 'مدير العمليات',
  Branches: 'الفروع', 'Can work on paper for a day': 'يمكن أن تعمل بالورق يوما', 'Head of branches': 'مدير الفروع',
  'Security architecture': 'فريق هندسة الأمن', 'Security operations': 'فريق عمليات الأمن', Procurement: 'المشتريات',
  'Payments team': 'فريق المدفوعات', 'Digital channels': 'القنوات الرقمية', 'Cards team': 'فريق البطاقات', 'Records office': 'مكتب السجلات', 'Legal office': 'الإدارة القانونية', 'Data office': 'مكتب البيانات', 'Branch operations': 'عمليات الفروع',
  'Payment instructions': 'أوامر الدفع', 'Settlement files': 'ملفات التسوية', 'Customer identity and balances': 'هوية العملاء وأرصدتهم', 'Sign in and balances': 'الدخول والأرصدة', 'Card transactions': 'عمليات البطاقات',
  'Loan files and identity papers': 'ملفات التمويل ووثائق الهوية', 'Signed contracts': 'العقود الموقعة', 'Reports on customers and loans': 'تقارير العملاء والتمويل', 'Deposit slips': 'قسائم الإيداع',
  'Example Cards Co': 'شركة بطاقات للعرض', 'Example Archive Co': 'شركة أرشيف للعرض', 'Example Networks': 'شركة شبكات للعرض',
  'The maker stopped updating them': 'توقف صانعها عن تحديثها',
  'The terminals are replaced in September 2027 and cannot be updated before that': 'تستبدل الأجهزة في سبتمبر 2027 ولا يمكن تحديثها قبل ذلك'
};

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  let history = emptyHistory();
  for (const date of DATES) {
    const scan = await bankOn(date);
    const now = new Date(scan.startedAt);
    history = record(history, readingOf(checkPolicies(scan, { profile: scan.profile, now }), { at: now }));
  }
  fs.writeFileSync(OUT, historyText(history));

  const scan = await bankOn(TODAY);
  fs.writeFileSync(SAMPLE, `${JSON.stringify({ scan, history, names: { ar } })}\n`);
  for (const file of [OUT, SAMPLE]) process.stdout.write(`wrote ${path.relative(process.cwd(), file)}\n`);
}
