// The words of the executive brief, and of the controls of CORF, in both languages.

export const BRIEF = {
  en: {
    title: 'The move to post quantum cryptography',
    exposed: (n, all, year) => `${n === all && n > 1 ? 'All' : `${n} of the`} ${all} ${all === 1 ? 'system' : 'systems'} read ${n === 1 ? 'holds' : 'hold'} data that a quantum computer in ${year} could open while it still matters`,
    clear: (all, year) => `Nothing in the ${all} ${all === 1 ? 'system' : 'systems'} read is exposed to a quantum computer in ${year}`,
    unread: 'No system could be read',
    longest: (name, data, gap) => `The longest gap is in ${name}, where secrecy and migration together run ${gap} past that year.${data ? ` What it holds: ${data}.` : ''}`,
    figures: { systems: 'Systems', critical: 'Critical systems', exposed: 'Exposed systems', weak: 'With something weak today', readiness: 'Readiness' },
    asks: 'What needs a decision',
    ask: {
      weak: (names, by) => [`Fix what is weak today in ${names} by ${by}`, 'This needs no quantum computer to do harm.'],
      gaps: (names) => [`Have ${names} read in full`, 'Until then this brief is silent on what is in there.'],
      keys: (names, by) => [`Approve the change of key exchange in ${names} by ${by}`, 'Critical, and traffic recorded today can be read later.'],
      owner: (names) => [`Name an owner and the data for ${names}`, 'Nobody can set the years of secrecy for data that is not named.'],
      due: (names) => [`Set a date for the move of ${names}`, 'A plan without a date cannot be followed up.'],
      late: (names, year) => [`Bring the date of ${names} forward`, `The date set now is in or after ${year}, the year assumed for the quantum computer.`],
      suppliers: (names) => [`Ask ${names} when they will support ML-KEM and ML-DSA`, 'Their dates decide part of yours.'],
      none: () => ['Nothing in this run', 'Keep the scan running and compare it with the next one.']
    },
    systems: 'The systems',
    order: 'Critical systems first, then by risk.',
    col: { system: 'System', secret: 'Must stay secret', gap: 'Years exposed', risk: 'Risk', first: 'First to change', due: 'Date of the move' },
    criticalWord: 'critical', noOwner: 'no owner named', notRead: 'not read', noDate: 'not set', no: 'none',
    journey: 'How far the move has come',
    step: {
      seen: 'Read in full', owned: 'Owner and data named', dated: 'Years of secrecy set', planned: 'Date of the move set',
      keys: 'A post quantum key exchange found', signatures: 'A post quantum signature found'
    },
    of: (n, all) => `${n} of ${all}`,
    plan: 'The plan',
    planCol: { by: 'Done by', what: 'Step', items: 'To change', systems: 'Systems' },
    certificates: 'Certificates and keystores',
    cert: {
      total: 'Certificates', broken: 'With a key that a quantum computer breaks', beyond: (year) => `Of those, still valid in ${year}`,
      short: 'Weak today', expired: 'Expired', soon: 'Expire within 90 days', shared: 'Used by more than one system', stores: 'Keystores', old: 'Keystores with old protection'
    },
    corf: 'For the CORF assessor',
    corfText: 'What this scan gives for the controls on cryptography and quantum computing in the framework of the Central Bank of Kuwait. The wording is a summary of ours, and the official document is what counts.',
    corfCol: { id: 'Control', asks: 'What it asks', gives: 'What this scan gives', state: 'Evidence' },
    state: { gives: 'from the scan', part: 'in part', person: 'from a person' },
    page: (n) => `page ${n}`,
    control: {
      policy: ['A cryptography policy, approved and reviewed every year', () => 'Nothing. Attach the policy and the date of its last review.'],
      keys: ['Procedures for strength, for the life of keys and for access to the key store', (n) => `Keystores found: ${n.stores}, with old protection: ${n.old}. Rotation and dual control need the records of the key owners.`],
      length: ['Key lengths by current practice, reviewed every year', (n) => `Systems with something weak today: ${n.weak}. Certificates that are weak today: ${n.short} of ${n.certs}.`],
      use: ['Encryption of sensitive data in files, networks, applications and backups', () => 'The algorithms found and where. Databases and backups need another check.'],
      adopt: ['A start on quantum resistant algorithms', (n) => `Systems with a post quantum key exchange: ${n.keys} of ${n.systems}. With a post quantum signature: ${n.signatures}.`],
      assess: ['A periodic assessment of cryptography against quantum computing', (n) => `This assessment, dated ${n.date}. Keep each one, and miftah diff shows what changed.`],
      strategy: ['A quantum readiness strategy with timelines, critical systems and data, third parties and preparedness', (n) => `The plan above, ${n.critical} critical systems, ${n.suppliers} suppliers. Systems with a date: ${n.planned} of ${n.systems}. With an owner: ${n.owned}.`],
      test: ['Tests of the new algorithms before they go live', () => 'Nothing. Attach the results from the test environment.'],
      thirdPolicy: ['An encryption policy at each third party', () => 'Nothing. Ask each supplier for it.'],
      thirdTransit: ['Strong protocols, such as TLS 1.2 or later, where third parties send personal data', (n) => (n.suppliers ? `The endpoints named for ${n.suppliers} suppliers, where they were given.` : 'No supplier is named in the estate file.')]
    },
    gaps: 'What this scan did not see',
    gap: {
      missing: (detail) => `${detail} is not there`, truncated: () => 'the limit of files or folders was reached',
      keystore: (detail) => `the keystore ${detail} was not read in full`, endpoint: (detail) => `${detail} did not answer`, nothing: () => 'nothing to read was found'
    },
    method: (year) => `The year ${year} is a planning assumption and not a forecast. A system counts as exposed when the years its data must stay secret and the years of its migration together pass that year, and something that keeps data secret in it can be broken. The scan reads code, settings, certificates and the endpoints it was given, so cryptography inside bought products has to come from the supplier.`
  },
  ar: {
    title: 'الانتقال إلى التشفير المقاوم للحاسوب الكمي',
    exposed: (n, all, year) => `في ${n === all ? 'كل' : `${n} من`} الأنظمة المقروءة وعددها ${all} بيانات يستطيع حاسوب كمي في سنة ${year} أن يكشفها وهي ما زالت مهمة`,
    clear: (all, year) => `لا شيء في الأنظمة المقروءة وعددها ${all} ينكشف أمام حاسوب كمي في سنة ${year}`,
    unread: 'لم يقرأ أي نظام',
    longest: (name, data, gap) => `أطول مدة في ${name}، إذ تتجاوز سنوات السرية وسنوات الانتقال معا تلك السنة بمقدار ${gap}${data ? `، وفيه: ${data}` : ''}.`,
    figures: { systems: 'الأنظمة', critical: 'الأنظمة الحرجة', exposed: 'الأنظمة المكشوفة', weak: 'أنظمة فيها ضعف اليوم', readiness: 'الجاهزية' },
    asks: 'ما يحتاج إلى قرار',
    ask: {
      weak: (names, by) => [`معالجة ما هو ضعيف اليوم في ${names} قبل نهاية ${by}`, 'ضرره قائم الآن ولا ينتظر حاسوبا كميا.'],
      gaps: (names) => [`استكمال فحص ${names}`, 'لا يقول هذا الموجز شيئا عما لم يقرأ.'],
      keys: (names, by) => [`اعتماد تغيير تبادل المفاتيح في ${names} قبل نهاية ${by}`, 'أهميتها حرجة، وما يسجل من الاتصالات اليوم يمكن أن يقرأ لاحقا.'],
      owner: (names) => [`تسمية المسؤول والبيانات في ${names}`, 'لا يمكن تحديد سنوات السرية لبيانات غير معروفة.'],
      due: (names) => [`تحديد موعد الانتقال في ${names}`, 'لا يمكن متابعة خطة بلا موعد.'],
      late: (names, year) => [`تقديم موعد ${names}`, `الموعد الحالي في سنة ${year} أو بعدها، وهي السنة المفترضة للحاسوب الكمي.`],
      suppliers: (names) => [`سؤال ${names} عن موعد دعم ML-KEM وML-DSA`, 'مواعيد الموردين تحدد جزءا من مواعيدك.'],
      none: () => ['لا شيء في هذا الفحص', 'أبق الفحص مستمرا وقارنه بما يليه.']
    },
    systems: 'الأنظمة',
    order: 'الأنظمة الحرجة أولا ثم الأعلى خطورة.',
    col: { system: 'النظام', secret: 'مدة السرية', gap: 'سنوات الانكشاف', risk: 'الخطورة', first: 'أول ما يتغير', due: 'موعد الانتقال' },
    criticalWord: 'حرج', noOwner: 'لم يسم مسؤول', notRead: 'لم يقرأ', noDate: 'لم يحدد', no: 'لا يوجد',
    journey: 'أين وصل الانتقال',
    step: {
      seen: 'قرئ كاملا', owned: 'سمي المسؤول والبيانات', dated: 'حددت سنوات السرية', planned: 'حدد موعد الانتقال',
      keys: 'وجد فيه تبادل مفاتيح مقاوم للحاسوب الكمي', signatures: 'وجد فيه توقيع مقاوم للحاسوب الكمي'
    },
    of: (n, all) => `${n} من ${all}`,
    plan: 'الخطة',
    planCol: { by: 'تنتهي في', what: 'الخطوة', items: 'ما يتغير', systems: 'الأنظمة' },
    certificates: 'الشهادات ومخازن المفاتيح',
    cert: {
      total: 'الشهادات', broken: 'مفتاحها يكسره الحاسوب الكمي', beyond: (year) => `ومنها ما يبقى صالحا في سنة ${year}`,
      short: 'ضعيفة اليوم', expired: 'منتهية', soon: 'تنتهي خلال 90 يوما', shared: 'مستخدمة في أكثر من نظام', stores: 'مخازن المفاتيح', old: 'مخازن حمايتها قديمة'
    },
    corf: 'لمقيم إطار CORF',
    corfText: 'ما يقدمه هذا الفحص لضوابط التشفير والحوسبة الكمية في إطار المرونة السيبرانية والتشغيلية الصادر عن بنك الكويت المركزي، والصياغة هنا ملخص من عملنا، أما المرجع فهو الوثيقة الرسمية.',
    corfCol: { id: 'الضابط', asks: 'ما يطلبه', gives: 'ما يقدمه هذا الفحص', state: 'الدليل' },
    state: { gives: 'من الفحص', part: 'جزء منه', person: 'من المختص' },
    page: (n) => `صفحة ${n}`,
    control: {
      policy: ['سياسة تشفير معتمدة تراجع كل سنة', () => 'لا شيء، فأرفق السياسة وتاريخ آخر مراجعة لها.'],
      keys: ['إجراءات لقوة التشفير ودورة حياة المفاتيح والدخول إلى مخزنها', (n) => `مخازن المفاتيح: ${n.stores}، وحمايتها قديمة في ${n.old}، أما تدوير المفاتيح والرقابة المزدوجة فدليلهما سجلات المسؤولين عنها.`],
      length: ['أطوال مفاتيح وفق الممارسات الحالية تراجع كل سنة', (n) => `أنظمة فيها ضعف اليوم: ${n.weak}، وشهادات ضعيفة اليوم: ${n.short} من ${n.certs}.`],
      use: ['تشفير البيانات الحساسة في الملفات والشبكات والتطبيقات والنسخ الاحتياطية', () => 'الخوارزميات الموجودة ومواضعها، أما قواعد البيانات والنسخ الاحتياطية فتحتاج إلى فحص آخر.'],
      adopt: ['البدء في استخدام خوارزميات مقاومة للحاسوب الكمي', (n) => `أنظمة فيها تبادل مفاتيح مقاوم: ${n.keys} من ${n.systems}، وأنظمة فيها توقيع مقاوم: ${n.signatures}.`],
      assess: ['تقييم دوري للتشفير أمام الحوسبة الكمية', (n) => `هذا التقييم بتاريخ ${n.date}، فاحتفظ بكل تقييم، ويبين الأمر miftah diff ما تغير بينها.`],
      strategy: ['استراتيجية للجاهزية الكمية فيها المواعيد والأنظمة والبيانات الحرجة والأطراف الخارجية والاستعداد التشغيلي', (n) => `الخطة أعلاه، والأنظمة الحرجة: ${n.critical}، والموردون: ${n.suppliers}، وأنظمة لها موعد: ${n.planned} من ${n.systems}، وأنظمة لها مسؤول: ${n.owned}.`],
      test: ['اختبار الخوارزميات الجديدة قبل تشغيلها', () => 'لا شيء، فأرفق نتائج بيئة الاختبار.'],
      thirdPolicy: ['سياسة تشفير لدى كل طرف خارجي', () => 'لا شيء، فاطلبها من كل مورد.'],
      thirdTransit: ['بروتوكولات قوية مثل TLS 1.2 أو أحدث حين يرسل الطرف الخارجي بيانات شخصية', (n) => (n.suppliers ? `الخوادم المذكورة للموردين وعددهم ${n.suppliers} حيث ذكرت.` : 'لم يذكر أي مورد في ملف الأنظمة.')]
    },
    gaps: 'ما لم يره هذا الفحص',
    gap: {
      missing: (detail) => `الملف أو المجلد ${detail} غير موجود`, truncated: () => 'بلغ الفحص حد الملفات أو المجلدات',
      keystore: (detail) => `لم يقرأ مخزن المفاتيح ${detail} كاملا`, endpoint: (detail) => `لم يرد ${detail}`, nothing: () => 'لم يوجد ما يقرأ'
    },
    method: (year) => `سنة ${year} افتراض للتخطيط وليست توقعا، ويعد النظام مكشوفا إذا تجاوزت سنوات سرية بياناته وسنوات انتقاله معا تلك السنة وكان فيه تشفير يحفظ السرية ويمكن كسره، ويقرأ الفحص الشيفرة والإعدادات والشهادات والخوادم التي ذكرت له، أما التشفير داخل المنتجات المشتراة فيسأل عنه المورد.`
  }
};

export default BRIEF;
