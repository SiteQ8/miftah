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
    footer: 'Miftah is open source under the MIT licence.',

    // the Saudi standard
    sectionStandard: 'Against the Saudi standard NCS-2:2026',
    standardIntro: 'The National Cybersecurity Authority of Saudi Arabia published its cryptographic standards again in December 2026. This section judges what the scan found at the {level} level. An entity chooses its level by the nature and the sensitivity of its data.',
    standardVerdict: 'At the {level} level the standard does not accept {refused} of the {total} things found, {open} need a decision or a second look, and {accepted} are accepted.',
    standardRequirements: 'Each requirement that a scan can see',
    standardChanges: 'What has to change, and what the level accepts in its place',
    standardAccepted: 'Accepted as they are: {names}.',
    standardAside: 'Named only in tests, comments, documents or lists, so not judged: {names}.',
    standardMissing: 'No post quantum algorithm that this level accepts was found',
    standardBegun: 'Some post quantum algorithms are in use, so see that each connection and each signature has one',
    standardCertificates: 'Certificates by the standard',
    standardUnseen: 'What no scan can see',
    standardRead: 'A verdict here is a reading of the scan with the section of the standard beside it, and not an assessment by the authority.',
    standardLink: 'The standard on the site of the authority',
    level: { moderate: 'MODERATE', advanced: 'ADVANCED' },
    colSection: 'Section',
    colRequirement: 'Requirement',
    colState: 'State',
    colFound: 'What was found',
    colUse: 'What was found',
    colVerdict: 'Verdict',
    colInstead: 'Accepted in its place',
    colCertificate: 'Certificate',
    colRole: 'Kind',
    colLacks: 'What it lacks',
    ncs: { refused: 'not accepted', look: 'look by hand', beside: 'in a hybrid only', case: 'in one case only', accepted: 'accepted' },
    state: { met: 'met', unmet: 'not met', open: 'to settle', none: 'nothing seen' },
    role: { root: 'root', intermediate: 'intermediate', end: 'end user' },
    unseen: {
      lifetimes: 'How long each key stays in use and who holds it (6-1 and 6-2).',
      networks: 'The settings of IPsec, DNSSEC, Bluetooth, mobile networks, Wi-Fi and Kerberos (4-2, 4-4 and 4-6 to 4-9).',
      settings: 'The memory and the passes of Argon2 and the cost of scrypt, where the code reads them from elsewhere (3-5-8 and 3-5-9).',
      preshared: 'Pre-shared keys or quantum key distribution, where one of them stands in the place of a post quantum algorithm (2-5-1).',
      bought: 'The cryptography inside the products you buy, until each supplier answers.'
    },

    // the circular of the Saudi Central Bank
    sectionCircular: 'If the Saudi Central Bank supervises you',
    circularIntro: 'Its circular {number} on quantum computing asks for four things, and two of them have a date. This report holds the technical part of each one.',
    circularLink: 'The circular in the rulebook of the bank',
    colAsks: 'What it asks for',
    colDue: 'By',
    colGives: 'In this report',
    colAdds: 'What you add',
    circular: {
      inventory: {
        asks: 'Procedures that identify and classify every cryptographic asset',
        due: '31 December 2026',
        gives: 'The inventory, and the register that --register writes from it',
        adds: 'The system and the data behind each asset, their sensitivity, the constraints and the suppliers'
      },
      assessment: {
        asks: 'An assessment of the quantum risk to the whole institution, with action plans',
        due: '31 March 2027',
        gives: 'The years left, the risk of each asset and the order of the migration',
        adds: 'The operational, legal, regulatory, strategic and people risks'
      },
      plans: {
        asks: 'A plan or a suitable alternative for each asset that has priority',
        due: 'No date given',
        gives: 'What the standard accepts in the place of each asset, and the wave it belongs to',
        adds: 'An owner, a budget and a date for each one'
      },
      committees: {
        asks: 'A standing item for the committee that supervises information security and for the risk committee of the board',
        due: 'No date given',
        gives: 'The paper for the first meeting, and miftah diff for what moved before the next',
        adds: 'The decision, and who follows it'
      }
    },

    // the columns of the register
    register: {
      number: 'No.', asset: 'Cryptographic asset', type: 'Type', found: 'Found in', places: 'First places', uses: 'Uses',
      today: 'Today', quantum: 'Against a quantum computer', verdict: 'By NCS-2:2026', section: 'Section', instead: 'Replace with', risk: 'Risk from 0 to 100',
      system: 'System or service', data: 'Data it protects', sensitivity: 'Sensitivity', years: 'Years it must stay secret', owner: 'Owner',
      supplier: 'Supplier', constraints: 'Constraints', due: 'Date of the move', notes: 'Notes'
    },
    registerType: { protocol: 'protocol', key: 'key', certificate: 'certificate', library: 'library' }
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
    footer: 'أداة مفتاح متاحة برخصة MIT.',

    sectionStandard: 'بحسب المعايير الوطنية السعودية للتشفير NCS-2:2026',
    standardIntro: 'أصدرت الهيئة الوطنية للأمن السيبراني في السعودية نسختها الجديدة من هذه المعايير في ديسمبر 2026، وفي هذا القسم حكم على ما وجده الفحص بحسب {level}، أما المستوى فتختاره الجهة بحسب طبيعة بياناتها وحساسيتها.',
    standardVerdict: 'وجد الفحص {total} للتشفير، لا يقبل {level} منها {refused}، ويحتاج {open} منها إلى قرار أو مراجعة، ويقبل {accepted}.',
    standardRequirements: 'الاشتراطات التي يمكن أن يراها الفحص',
    standardChanges: 'ما يجب تغييره وما يقبله المستوى بدلا منه',
    standardAccepted: 'المقبول كما هو: {names}.',
    standardAside: 'ما ورد في الاختبارات أو التعليقات أو الوثائق أو القوائم وحدها ولم يحكم عليه: {names}.',
    standardMissing: 'لا توجد خوارزمية مقاومة للحاسوب الكمي يقبلها هذا المستوى',
    standardBegun: 'توجد خوارزميات مقاومة للحاسوب الكمي، فتأكد أنها في كل اتصال وكل توقيع',
    standardCertificates: 'الشهادات بحسب المعيار',
    standardUnseen: 'ما لا يراه أي فحص',
    standardRead: 'كل حكم هنا قراءة لنتيجة الفحص وبجانبه رقم البند في المعيار، وليس تقييما من الهيئة.',
    standardLink: 'المعيار في موقع الهيئة',
    level: { moderate: 'المستوى الأساسي', advanced: 'المستوى المتقدم' },
    colSection: 'رقم البند',
    colRequirement: 'الاشتراط',
    colState: 'الحالة',
    colFound: 'ما وجده الفحص',
    colUse: 'ما وجده الفحص',
    colVerdict: 'الحكم',
    colInstead: 'المقبول بدلا منه',
    colCertificate: 'الشهادة',
    colRole: 'النوع',
    colLacks: 'ما ينقصها',
    ncs: { refused: 'غير مقبول', look: 'راجعه بنفسك', beside: 'ضمن حل هجين فقط', case: 'في حالة واحدة فقط', accepted: 'مقبول' },
    state: { met: 'متحقق', unmet: 'غير متحقق', open: 'يحتاج إلى قرار', none: 'لم يظهر شيء' },
    role: { root: 'شهادة الجذر', intermediate: 'شهادة وسيطة', end: 'شهادة مستخدم نهائي' },
    // The mark before a section number keeps it in its own direction after an Arabic word.
    unseen: {
      lifetimes: 'مدة استخدام كل مفتاح ومن يحتفظ به (\u200e6-1 و\u200e6-2).',
      networks: 'إعدادات IPsec وDNSSEC وBluetooth وشبكات الهاتف وWi-Fi وKerberos (\u200e4-2 و\u200e4-4 ومن \u200e4-6 إلى \u200e4-9).',
      settings: 'ذاكرة Argon2 ودوراتها وكلفة scrypt إذا كانت الشيفرة تأخذها من موضع آخر (\u200e3-5-8 و\u200e3-5-9).',
      preshared: 'المفاتيح المشتركة مسبقا أو التوزيع الكمي للمفاتيح إذا حل أحدهما محل الخوارزميات المقاومة للحاسوب الكمي (\u200e2-5-1).',
      bought: 'التشفير داخل المنتجات التي تشتريها حتى يجيب كل مورد.'
    },

    sectionCircular: 'إذا كانت مؤسستك تحت إشراف البنك المركزي السعودي',
    circularIntro: 'يطلب تعميم البنك رقم {number} عن الحوسبة الكمية أربعة أمور لاثنين منها موعد، وفي هذا التقرير الجانب التقني من كل واحد منها.',
    circularLink: 'التعميم في الدليل التنظيمي للبنك',
    colAsks: 'المطلوب',
    colDue: 'الموعد',
    colGives: 'ما في هذا التقرير',
    colAdds: 'ما تضيفه المؤسسة',
    circular: {
      inventory: {
        asks: 'إجراءات تحصي كل أصول التشفير وتصنفها',
        due: '31 ديسمبر 2026',
        gives: 'الجرد، والسجل الذي يكتبه منه الخيار --register',
        adds: 'النظام والبيانات خلف كل أصل ودرجة حساسيتها والقيود والموردون'
      },
      assessment: {
        asks: 'تقييم لمخاطر الحوسبة الكمية على المؤسسة كلها مع خطط عمل',
        due: '31 مارس 2027',
        gives: 'السنوات المتبقية وخطورة كل أصل وترتيب الانتقال',
        adds: 'المخاطر التشغيلية والقانونية والتنظيمية والاستراتيجية والبشرية'
      },
      plans: {
        asks: 'خطة أو بديل مناسب لكل أصل له أولوية',
        due: 'لم يحدد موعد',
        gives: 'ما يقبله المعيار بدلا من كل أصل والمرحلة التي ينتقل فيها',
        adds: 'مسؤول وميزانية وموعد لكل واحد منها'
      },
      committees: {
        asks: 'بند دائم على جدول لجنة الإشراف على أمن المعلومات ولجنة المخاطر في مجلس الإدارة',
        due: 'لم يحدد موعد',
        gives: 'ورقة الاجتماع الأول، والأمر miftah diff لما تغير قبل الاجتماع الذي يليه',
        adds: 'القرار ومن يتابعه'
      }
    },

    register: {
      number: 'الرقم', asset: 'أصل التشفير', type: 'النوع', found: 'وجد في', places: 'أول المواضع', uses: 'عدد المواضع',
      today: 'اليوم', quantum: 'أمام الحاسوب الكمي', verdict: 'بحسب NCS-2:2026', section: 'رقم البند', instead: 'البديل', risk: 'الخطورة من 0 إلى 100',
      system: 'النظام أو الخدمة', data: 'البيانات التي يحميها', sensitivity: 'درجة الحساسية', years: 'سنوات السرية المطلوبة', owner: 'المسؤول',
      supplier: 'المورد', constraints: 'القيود', due: 'موعد الانتقال', notes: 'ملاحظات'
    },
    registerType: { protocol: 'بروتوكول', key: 'مفتاح', certificate: 'شهادة', library: 'مكتبة' }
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
