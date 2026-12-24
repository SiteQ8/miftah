// The words of the reports in both languages. What a report says about a finding
// or an asset is in arabic.js, keyed by the English text.

export const LOCALES = ['en', 'ar'];

export const STRINGS = {
  en: {
    dir: 'ltr',
    lang: 'en',
    title: 'Cryptographic inventory and post quantum readiness',
    subtitle: 'What cryptography we run, and what breaks first',
    generated: 'Report date',
    target: 'Target',
    tool: 'Produced by Miftah',

    sectionSummary: 'Summary',
    sectionHorizon: 'The horizon',
    sectionComposition: 'Against a quantum computer',
    sectionInventory: 'Inventory',
    sectionFindings: 'Findings',
    sectionCertificates: 'Certificates',
    sectionEndpoints: 'Endpoints',
    sectionRoadmap: 'Migration roadmap',
    sectionAgility: 'Crypto agility',
    sectionMethod: 'Method',

    exposedYears: 'years exposed',
    marginYears: 'years of margin',
    sectionDependencies: 'Cryptographic dependencies',
    dependenciesExplain: 'Much of the cryptography in a system is not in its own code. These libraries, read from the manifests, provide it, with what each one means once a quantum computer exists.',
    acrossChecks: 'over {scorable} of the {total} checks, the rest need a person',
    colLibrary: 'Library',
    colEcosystem: 'Ecosystem',
    colVersion: 'Version',
    colProvides: 'Provides',
    readiness: 'Post quantum readiness',
    peakRisk: 'Highest asset risk',
    assets: 'Cryptographic assets',
    findings: 'Findings',
    filesScanned: 'Files read',
    needsMigration: 'Assets needing migration',
    criticalHigh: 'Critical and high findings',
    alreadyResistant: 'Already quantum resistant',

    moscaHeading: 'Mosca inequality',
    horizonLabel: 'Quantum computer',
    moscaExplain: 'Add the years the data must stay secret to the years the migration takes. When the sum is more than the years left before a quantum computer that can break it, the data is exposed already.',
    moscaBreached: 'Secrecy and migration together run {deficit} past the quantum computer, so traffic recorded today can be read while it still matters.',
    moscaClear: 'Secrecy and migration together end {slack} before the quantum computer is assumed to exist, and that margin shrinks every year the migration waits.',
    shelfLife: 'Must stay secret',
    migrationTime: 'Migration',
    yearsToHorizon: 'Years left',
    years: 'years',
    year: 'year',

    colAsset: 'Asset',
    colPrimitive: 'Primitive',
    colClassical: 'Today',
    colQuantum: 'Against a quantum computer',
    colRisk: 'Risk',
    colUses: 'Uses',
    colTarget: 'Replace with',
    colSeverity: 'Severity',
    colLocation: 'Location',
    colFinding: 'Finding',
    colAdvice: 'Advice',
    colStatus: 'Status',
    colCheck: 'Check',
    colEffort: 'Effort',
    colExpiry: 'Days left',
    colSignature: 'Signature',
    colKey: 'Public key',

    severity: {
      critical: 'critical', high: 'high', medium: 'medium', low: 'low', info: 'info'
    },
    quantum: {
      broken: 'broken', weakened: 'weakened', resistant: 'resistant', unknown: 'unknown'
    },
    classical: {
      broken: 'broken', weak: 'weak', legacy: 'legacy', acceptable: 'acceptable', strong: 'strong'
    },
    status: { pass: 'in place', fail: 'missing', partial: 'partial', manual: 'needs a person' },
    band: { critical: 'critical', high: 'high', medium: 'medium', low: 'low', none: 'none' },
    primitive: {
      'block-cipher': 'block cipher', 'stream-cipher': 'stream cipher', ae: 'authenticated cipher',
      hash: 'hash', xof: 'hash', mac: 'MAC', kdf: 'key derivation',
      signature: 'signature', 'key-agree': 'key agreement', kem: 'key encapsulation', pke: 'public key encryption',
      combiner: 'hybrid', drbg: 'random generator', other: 'other', unknown: 'not an algorithm'
    },

    wave: 'Wave',
    window: 'Window',
    goal: 'Goal',
    noItems: 'Nothing in this wave.',
    noFindings: 'No findings.',
    priorityActions: 'Priority actions',
    agilityScore: 'Agility score',
    score: 'Agility score',
    exposed: 'Exposed',
    today: 'Today',
    methodText: 'Miftah reads source, configuration and certificates, probes live TLS and SSH endpoints, and gives every algorithm it finds two verdicts, one for today and one against a quantum computer. The inventory is written as CycloneDX 1.6, so it joins the software bill of materials you already keep. Risk grows with the weakness of the algorithm, the years the data must stay secret and the number of places that use it. Nothing is sent anywhere.',
    footer: 'Miftah is open source under the MIT licence.'
  },

  ar: {
    dir: 'rtl',
    lang: 'ar',
    title: 'جرد التشفير والاستعداد للحاسوب الكمي',
    subtitle: 'ما التشفير الذي نستخدمه، وما الذي ينكسر منه أولا',
    generated: 'تاريخ التقرير',
    target: 'المصدر',
    tool: 'من أداة مفتاح',

    sectionSummary: 'الخلاصة',
    sectionHorizon: 'المدة المتبقية',
    sectionComposition: 'ما يصمد أمام الحاسوب الكمي وما ينكسر',
    sectionInventory: 'ما وجد من تشفير',
    sectionFindings: 'المشكلات ومواضعها',
    sectionCertificates: 'الشهادات',
    sectionEndpoints: 'الخوادم المفحوصة',
    sectionRoadmap: 'خطة الانتقال',
    sectionAgility: 'سهولة تغيير التشفير',
    sectionMethod: 'طريقة العمل',

    exposedYears: 'سنة تبقى فيها بياناتك مكشوفة',
    marginYears: 'سنة بقيت قبل أن تنكشف بياناتك',
    sectionDependencies: 'مكتبات التشفير',
    dependenciesExplain: 'كثير من التشفير لا يكتب في شيفرة النظام بل يأتي من المكتبات، وهذه هي المكتبات التي توفره بحسب ملفات الاعتماديات، ومعها ما يعنيه كل منها إذا وجد حاسوب كمي.',
    acrossChecks: 'محسوبة على {scorable} من {total} بندا، والبقية يحكم عليها إنسان',
    colLibrary: 'المكتبة',
    colEcosystem: 'البيئة',
    colVersion: 'الإصدار',
    colProvides: 'ما توفره',
    readiness: 'الاستعداد للحاسوب الكمي',
    peakRisk: 'أعلى خطورة',
    assets: 'ما وجد من خوارزميات ومفاتيح وإعدادات',
    findings: 'المشكلات',
    filesScanned: 'الملفات المقروءة',
    needsMigration: 'منها ما يجب تغييره',
    criticalHigh: 'مشكلات حرجة أو عالية الخطورة',
    alreadyResistant: 'منها ما يصمد أمام الحاسوب الكمي',

    moscaHeading: 'متباينة Mosca',
    horizonLabel: 'الحاسوب الكمي',
    moscaExplain: 'اجمع السنوات التي يجب أن تبقى فيها البيانات سرية مع السنوات التي يحتاج إليها الانتقال إلى تشفير جديد، فإذا زاد المجموع على ما بقي قبل ظهور حاسوب كمي يكسر التشفير فبياناتك مكشوفة من الآن.',
    moscaBreached: 'إذا جمعت مدة الانتقال ومدة سرية البيانات زادتا على ما بقي قبل الحاسوب الكمي بمقدار {deficit}، فمن يسجل بياناتك المشفرة اليوم قد يقرؤها وهي ما زالت سرية.',
    moscaClear: 'تنتهي مدة الانتقال ومدة سرية البيانات معا قبل الموعد المفترض للحاسوب الكمي بمقدار {slack}، وينقص هذا الوقت مع كل سنة يتأخر فيها الانتقال.',
    shelfLife: 'مدة سرية البيانات',
    migrationTime: 'مدة الانتقال',
    yearsToHorizon: 'السنوات المتبقية',
    years: 'سنة',
    year: 'سنة',

    colAsset: 'الاسم',
    colPrimitive: 'النوع',
    colClassical: 'اليوم',
    colQuantum: 'أمام الحاسوب الكمي',
    colRisk: 'الخطورة',
    colUses: 'عدد المواضع',
    colTarget: 'البديل',
    colSeverity: 'درجة الخطورة',
    colLocation: 'الموضع',
    colFinding: 'المشكلة',
    colAdvice: 'التوصية',
    colStatus: 'الحالة',
    colCheck: 'البند',
    colEffort: 'الجهد',
    colExpiry: 'الأيام المتبقية',
    colSignature: 'التوقيع',
    colKey: 'المفتاح العام',

    severity: {
      critical: 'حرجة', high: 'عالية', medium: 'متوسطة', low: 'منخفضة', info: 'معلومة'
    },
    quantum: {
      broken: 'ينكسر', weakened: 'يضعف', resistant: 'يصمد', unknown: 'غير محدد'
    },
    classical: {
      broken: 'مكسور', weak: 'ضعيف', legacy: 'قديم', acceptable: 'مقبول', strong: 'قوي'
    },
    status: { pass: 'مطبق', fail: 'غير مطبق', partial: 'جزئي', manual: 'يحكم عليه إنسان' },
    band: { critical: 'حرجة', high: 'عالية', medium: 'متوسطة', low: 'منخفضة', none: 'لا شيء' },
    primitive: {
      'block-cipher': 'تشفير كتلي', 'stream-cipher': 'تشفير تدفقي', ae: 'تشفير مع مصادقة',
      hash: 'دالة تجزئة', xof: 'دالة تجزئة', mac: 'رمز مصادقة', kdf: 'اشتقاق مفاتيح',
      signature: 'توقيع رقمي', 'key-agree': 'تبادل مفاتيح', kem: 'تغليف مفاتيح', pke: 'تشفير بمفتاح عام',
      combiner: 'حل هجين', drbg: 'مولد عشوائي', other: 'أخرى', unknown: 'ليس خوارزمية'
    },

    wave: 'المرحلة',
    window: 'المدة',
    goal: 'الهدف',
    noItems: 'لا شيء في هذه المرحلة.',
    noFindings: 'لم يجد الفحص شيئا.',
    priorityActions: 'ابدأ بهذه الخطوات',
    agilityScore: 'سهولة تغيير التشفير',
    score: 'الدرجة',
    exposed: 'مكشوفة',
    today: 'اليوم',
    methodText: 'تقرأ الأداة الشيفرة والإعدادات والشهادات، وتفحص نقاط الاتصال التي تعمل ببروتوكولي TLS وSSH، ثم تحكم على كل خوارزمية مرتين، مرة بحسب أدوات اليوم ومرة أمام الحاسوب الكمي، وتكتب الجرد بصيغة CycloneDX 1.6 لينضم إلى قائمة مكونات البرمجيات التي عندك، أما الخطورة فتزيد مع ضعف الخوارزمية ومدة سرية البيانات وعدد المواضع التي تستخدمها، ولا يرسل شيء إلى أي جهة.',
    footer: 'أداة مفتاح متاحة برخصة MIT.'
  }
};

export function t(locale, key, replacements = {}) {
  const table = STRINGS[locale] || STRINGS.en;
  const path = String(key).split('.');
  let value = table;
  for (const part of path) {
    value = value && value[part] !== undefined ? value[part] : undefined;
  }
  if (value === undefined) {
    let fallback = STRINGS.en;
    for (const part of path) {
      fallback = fallback && fallback[part] !== undefined ? fallback[part] : undefined;
    }
    value = fallback !== undefined ? fallback : key;
  }
  if (typeof value !== 'string') return value;
  return value.replace(/\{(\w+)\}/g, (whole, name) => (replacements[name] !== undefined ? replacements[name] : whole));
}

// A number of years with its noun. In Arabic the noun follows the number: 5 سنوات,
// but 11 سنة, and a part of a year is counted as سنة.
export function years(locale, n) {
  if (locale !== 'ar') return `${n} ${n === 1 ? STRINGS.en.year : STRINGS.en.years}`;
  if (n === 1) return 'سنة واحدة';
  if (n === 2) return 'سنتين';
  return `${n} ${Number.isInteger(n) && n % 100 >= 3 && n % 100 <= 10 ? 'سنوات' : 'سنة'}`;
}

export default STRINGS;
