// The words of the goals: the policies, the templates, the scopes and the states, in both
// languages. The command line, the pages and the console take them from here, so a policy has
// one name everywhere.

const englishCount = (one, many) => (n) => `${n} ${n === 1 ? one : many}`;
// The noun follows its number: هدف واحد, هدفان, 3 أهداف, 11 هدفا, 100 هدف.
const arabicCount = (one, two, few, many, hundred) => (n) => {
  if (n === 0) return `0 ${hundred}`;
  if (n === 1) return one;
  if (n === 2) return two;
  const rest = n % 100;
  return `${n} ${rest >= 3 && rest <= 10 ? few : rest >= 11 ? many : hundred}`;
};

const englishList = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] || '');
const arabicList = (list) => list.join(' و');

export const GOAL_WORDS = {
  en: {
    count: {
      goals: englishCount('goal', 'goals'), violations: englishCount('violation', 'violations'), policies: englishCount('policy', 'policies'),
      services: englishCount('service', 'services'), systems: englishCount('system', 'systems'), exceptions: englishCount('exception', 'exceptions'),
      readings: englishCount('scan', 'scans'), years: englishCount('year', 'years'), places: englishCount('place', 'places')
    },
    list: englishList,
    comma: ', ',

    policy: {
      inventory: ['Every system is read in full', 'Read in full', 'Give the scan the path, the password or the address that was missing.'],
      owners: ['Every system has an owner, its data and its years of secrecy', 'Owner and data', 'Write owner, data and shelfLife for the system in the estate file.'],
      dates: ['Every system has a date for its move', 'Date set', 'Write due for the system in the estate file, before the year assumed for a quantum computer.'],
      suppliers: ['Every supplier has given a date', 'Supplier dates', 'Ask when the product supports ML-KEM and ML-DSA, and write the month as vendorReady.'],
      weak: ['Nothing that is broken or weak today is in use', 'Weak today', 'Replace it. None of this needs a quantum computer to do harm.'],
      tls: ['TLS is 1.2 or later and checks certificates', 'TLS', 'Turn off the old versions and suites, and turn the check of certificates on.'],
      secrets: ['No key or password is written in the files', 'Keys in files', 'Move it to a key management service and make a new one, because the history keeps the old.'],
      keystores: ['Keystores have current protection', 'Keystores', 'Convert it to PKCS#12 with AES-256 and SHA-256.'],
      renewal: ['No certificate ends within 30 days', 'Renewal', 'Renew it, and let it renew on its own from now on.'],
      'key-exchange': ['Keys are exchanged in a way that a quantum computer cannot break', 'Key exchange', 'Move to a hybrid with ML-KEM. Traffic recorded from then on stays closed.'],
      'stored-data': ['Data kept secret for 10 years or more has 256 bit keys', 'Stored data', 'Move it to AES-256, the oldest secrets first.'],
      signatures: ['Signatures are of a kind that a quantum computer cannot forge', 'Signatures', 'Move to ML-DSA, internal authorities first.'],
      certificates: ['No certificate that can be forged is valid for years to come', 'Long certificates', 'Replace it with one that ends before the year assumed for a quantum computer.'],
      ncs2: ['The Saudi standard NCS-2:2026 accepts what is in use', 'Saudi standard', 'Replace what this level refuses with what it accepts.']
    },
    stage: { discover: 'First steps', today: 'Safe today', quantum: 'Safe from a quantum computer', standard: 'What others ask for' },

    // The name of an open item that has no name of its own
    item: {
      owner: 'No owner is named', data: 'Its data is not named', secrecy: 'Its years of secrecy are not set',
      none: 'No date for the move', late: (date) => `The date set, ${date}, is not before the year assumed`,
      supplier: (name) => `${name} has given no date`, ends: (name, date) => `${name} ends on ${date}`, until: (name, date) => `${name} is valid until ${date}`,
      missing: (detail) => `${detail} is not there`, truncated: () => 'The scan reached its limit of files',
      keystore: (detail) => `The keystore ${detail} did not open`, endpoint: (detail) => `${detail} did not answer`, nothing: () => 'Nothing to read was found'
    },

    template: {
      know: ['Know what you have', 'Every system is read, has an owner and has a date.'],
      suppliers: ['Suppliers give their dates', 'You know when each product you bought can move.'],
      today: ['Nothing weak today', 'Broken algorithms, old TLS, keys in files and old keystores are gone. None of them needs a quantum computer to do harm.'],
      certificates: ['Certificates change without trouble', 'They renew in time, and none that can be forged stays valid for years.'],
      traffic: ['Traffic recorded today stays closed', 'Keys are exchanged with ML-KEM, so what is recorded from then on cannot be opened later.'],
      long: ['Old data stays closed', 'Data with many years of secrecy gets a safe key exchange and 256 bit keys.'],
      signatures: ['Signatures cannot be forged', 'Code, documents and certificates are signed with ML-DSA or another post quantum algorithm.'],
      critical: ['Critical systems move first', 'Everything open in the critical systems is closed. The NCSC of the United Kingdom asks for it by 2031.'],
      nist: ['Out of RSA and elliptic curves', 'NIST deprecates both after 2030 and disallows them after 2035.'],
      corf: ['Ready for the CORF assessor', 'The evidence that a scan can give for the cryptography controls of the Central Bank of Kuwait is complete.'],
      ncs2: ['Accepted by the Saudi standard', 'Nothing in use is refused by NCS-2:2026 at the level you chose.']
    },
    ownPolicies: 'A goal of your own',

    value: { high: 'High value', medium: 'Medium value', low: 'Low value' },
    worth: { high: 'high', medium: 'medium', low: 'low' },
    exposure: { internet: 'Reached from the internet', partner: 'Reached from partner networks', internal: 'Reached from inside only', airgapped: 'Kept off every network' },
    scope: {
      all: 'All systems', critical: 'Critical systems', supplier: 'Systems from a supplier', supplierName: (name) => `Systems from ${name}`,
      value: (values) => `${values.map((value, index) => (index ? value : value[0].toUpperCase() + value.slice(1))).join(' and ')} value services`,
      exposure: { internet: 'Systems reached from the internet', partner: 'Systems reached from partner networks', internal: 'Systems reached from inside only', airgapped: 'Systems kept off every network' },
      shelfLife: (years) => `Data kept secret for ${years} years or more`
    },

    state: { done: 'Done', 'on-track': 'On track', behind: 'Behind', late: 'Late', started: 'Just started', blind: 'Not read', empty: 'Covers nothing' },
    say: {
      done: ({ closed }) => (closed ? 'Nothing goes against it any more.' : 'Nothing goes against it.'),
      'on-track': ({ finish, due }) => (finish ? `At the pace so far it ends in ${finish}, in time for its target.` : `Nothing is resolved yet, and the first one is due by ${due}.`),
      behind: ({ finish, target }) => (finish ? `At the pace so far it ends in ${finish}, and the target is ${target}.` : 'Nothing has been resolved yet, and the target will not wait.'),
      late: ({ target, open }) => `The target was ${target}, and ${open} ${open === 1 ? 'violation is' : 'violations are'} still open.`,
      started: () => 'It is in its first month, so there is no pace to go by yet.',
      blind: ({ names }) => `Nothing is open in what was read, and ${names} could not be read.`,
      empty: () => 'No system in its scope has anything that its policies judge.'
    },
    plan: {
      reach: (month) => `The plan finishes it in ${month}.`,
      late: (month) => `The plan needs until ${month}, which is after the target.`,
      stuck: (names) => `${names} cannot move yet, so the plan does not close it.`
    },
    // Violations in a time that a person can picture. Under one a month it is told by the year.
    rate: (needed, pace) => {
      const yearly = Math.max(needed, pace || 0) < 1;
      const n = (value) => (yearly ? Math.max(1, Math.round(value * 12)) : Math.round(value * 10) / 10);
      return `Needs ${n(needed)} a ${yearly ? 'year' : 'month'}${pace ? `, doing ${n(pace)}` : ''}`;
    },

    headline: {
      none: 'No goals yet',
      behind: (n, all) => `${n} of ${all} goals ${n === 1 ? 'is' : 'are'} behind`,
      all: (all) => (all === 1 ? 'The goal is done' : `All ${all} goals are done`),
      done: (n, all) => (n ? `${n} of ${all} goals ${n === 1 ? 'is' : 'are'} done` : `None of the ${all} goals is done yet`),
      rest: (n, all) => `${n} of ${all} goals ${n === 1 ? 'is' : 'are'} done, and the rest ${all - n === 1 ? 'is' : 'are'} on track`,
      track: (all) => (all === 1 ? 'The goal is on track' : `All ${all} goals are on track`),
      started: (all) => (all === 1 ? 'The goal is set, and a month of scans shows its pace' : `${all} goals are set, and a month of scans shows their pace`)
    },
    resolved: (closed, total, since) => `${closed} of ${total} violations ${closed === 1 ? 'is' : 'are'} resolved since ${since}.`,
    firstReading: (total) => `${englishCount('violation is', 'violations are')(total)} open in the first scan. Scan again next month to see the pace.`,
    of: (n, all) => `${n} of ${all}`,

    page: {
      title: 'Goals of the migration',
      goals: 'The goals', services: 'What the goals protect', servicesText: 'High value first, then the years that its data stays exposed.',
      derived: 'No services are named in the estate file, so each system stands for itself and a critical one counts as high value.',
      loose: (count) => `${count} in no goal yet.`,
      policies: 'The policies', policiesText: 'What each goal is measured by. A policy names what a scan can see, so it is evidence for an auditor and not the audit.',
      open: 'What is open', exceptions: 'Exceptions', exceptionsText: 'Set aside until the month named here. After it they count again.', notRead: 'Not read in full', notReadText: (names) => `Not read in full, so what was open there still counts as open: ${names}.`,
      method: 'A violation is one thing that goes against one policy in one system, such as one algorithm, however many places it has. It counts as resolved when a full scan no longer finds it. What is found later is added to the total. A goal is behind when its pace so far ends after its target.',
      col: {
        goal: 'Goal', scope: 'Scope', resolved: 'Resolved', met: 'Policies met', target: 'Target', state: 'State', owner: 'Owner', service: 'Service', value: 'Value', exposed: 'Years exposed', open: 'Open',
        goals: 'Goals', policy: 'Policy', asks: 'Asked by', systems: 'Systems', system: 'System', what: 'What is open', to: 'Change to', when: 'In the plan', until: 'Until', reason: 'Reason', by: 'Approved by', first: 'First place'
      },
      figures: { goals: 'Goals', done: 'Done', behind: 'Behind', resolved: 'Violations resolved', open: 'Violations open' },
      decision: 'needs a decision', cannot: 'cannot move yet', notReadCell: 'not read', none: 'none', yes: 'met', noGoal: 'no goal', expired: 'ended', notExposed: 'none'
    },
    screen: {
      suggested: 'Goals that this scan suggests', write: (command) => `Write them to a file with ${command}`, target: 'target', open: 'open', exposed: 'years exposed', next: 'What to resolve first', more: (n) => `and ${n} more, all of them in the page and in the table`,
      goals: 'Goals to choose from', policies: 'Policies that a goal can name', added: (date, n) => `Added the scan of ${date} to the history, which now holds ${n}.`, fresh: (n) => `${n} appeared since the scan before.`
    }
  },

  ar: {
    count: {
      goals: arabicCount('هدف واحد', 'هدفان', 'أهداف', 'هدفا', 'هدف'), violations: arabicCount('مخالفة واحدة', 'مخالفتان', 'مخالفات', 'مخالفة', 'مخالفة'),
      policies: arabicCount('سياسة واحدة', 'سياستان', 'سياسات', 'سياسة', 'سياسة'), services: arabicCount('خدمة واحدة', 'خدمتان', 'خدمات', 'خدمة', 'خدمة'),
      systems: arabicCount('نظام واحد', 'نظامان', 'أنظمة', 'نظاما', 'نظام'), exceptions: arabicCount('استثناء واحد', 'استثناءان', 'استثناءات', 'استثناء', 'استثناء'),
      readings: arabicCount('فحص واحد', 'فحصان', 'فحوص', 'فحصا', 'فحص'), years: arabicCount('سنة واحدة', 'سنتان', 'سنوات', 'سنة', 'سنة'), places: arabicCount('موضع واحد', 'موضعان', 'مواضع', 'موضعا', 'موضع')
    },
    list: arabicList,
    comma: '، ',

    policy: {
      inventory: ['كل نظام مقروء كاملا', 'القراءة الكاملة', 'أعط الفحص المسار أو كلمة المرور أو العنوان الناقص.'],
      owners: ['لكل نظام مسؤول وبيانات معروفة وسنوات سرية محددة', 'المسؤول والبيانات', 'اكتب للنظام في ملف الأنظمة owner وdata وshelfLife.'],
      dates: ['لكل نظام موعد للانتقال', 'الموعد', 'اكتب للنظام due في ملف الأنظمة، وليكن قبل السنة المفترضة للحاسوب الكمي.'],
      suppliers: ['كل مورد أعلن موعده', 'مواعيد الموردين', 'اسأل المورد متى يدعم ML-KEM وML-DSA، واكتب الشهر في vendorReady.'],
      weak: ['لا يستخدم شيء مكسور أو ضعيف اليوم', 'الضعيف اليوم', 'استبدله، فضرره قائم الآن ولا ينتظر حاسوبا كميا.'],
      tls: ['إصدار TLS لا يقل عن 1.2 والشهادات تفحص', 'TLS', 'أوقف الإصدارات والحزم القديمة، وشغل التحقق من الشهادات.'],
      secrets: ['لا يوجد مفتاح أو كلمة مرور في الملفات', 'مفاتيح في الملفات', 'انقله إلى خدمة لإدارة المفاتيح وأنشئ غيره، لأن السجل القديم للمستودع يحتفظ به.'],
      keystores: ['حماية مخازن المفاتيح حديثة', 'مخازن المفاتيح', 'حوله إلى صيغة PKCS#12 مع AES-256 وSHA-256.'],
      renewal: ['لا تنتهي أي شهادة خلال 30 يوما', 'تجديد الشهادات', 'جددها، واجعل تجديدها آليا من الآن.'],
      'key-exchange': ['تبادل المفاتيح لا يكسره الحاسوب الكمي', 'تبادل المفاتيح', 'انتقل إلى حل هجين فيه ML-KEM، فيبقى مغلقا ما يسجل من الاتصالات بعده.'],
      'stored-data': ['مفتاح البيانات التي تبقى سرية 10 سنوات أو أكثر طوله 256 بتا', 'البيانات المحفوظة', 'انقلها إلى AES-256، وابدأ بأطولها سرية.'],
      signatures: ['التوقيعات من نوع لا يزوره الحاسوب الكمي', 'التوقيعات', 'انتقل إلى ML-DSA، وابدأ بجهات الإصدار الداخلية.'],
      certificates: ['لا تبقى شهادة يمكن تزويرها صالحة سنوات طويلة', 'شهادات طويلة المدة', 'استبدل بها شهادة تنتهي قبل السنة المفترضة للحاسوب الكمي.'],
      ncs2: ['المعيار السعودي NCS-2:2026 يقبل كل ما هو مستخدم', 'المعيار السعودي', 'استبدل بما يرفضه هذا المستوى ما يقبله.']
    },
    stage: { discover: 'البداية', today: 'الأمان اليوم', quantum: 'الأمان أمام الحاسوب الكمي', standard: 'ما يطلبه غيرك' },

    item: {
      owner: 'لم يسم المسؤول', data: 'لم تسم البيانات', secrecy: 'لم تحدد سنوات السرية',
      none: 'لا يوجد موعد للانتقال', late: (date) => `الموعد المحدد ${date} ليس قبل السنة المفترضة`,
      supplier: (name) => `لم يعلن ${name} موعده`, ends: (name, date) => `تنتهي شهادة ${name} في ${date}`, until: (name, date) => `تبقى شهادة ${name} صالحة حتى ${date}`,
      missing: (detail) => `الملف أو المجلد ${detail} غير موجود`, truncated: () => 'بلغ الفحص حد الملفات',
      keystore: (detail) => `لم يفتح مخزن المفاتيح ${detail}`, endpoint: (detail) => `لم يرد ${detail}`, nothing: () => 'لم يوجد ما يقرأ'
    },

    template: {
      know: ['اعرف ما لديك', 'كل نظام مقروء وله مسؤول وموعد.'],
      suppliers: ['الموردون يعلنون مواعيدهم', 'تعرف متى يمكن أن ينتقل كل منتج اشتريته.'],
      today: ['لا ضعف اليوم', 'تختفي الخوارزميات المكسورة وإصدارات TLS القديمة والمفاتيح المكتوبة في الملفات ومخازن المفاتيح القديمة، ولا ينتظر ضررها حاسوبا كميا.'],
      certificates: ['الشهادات تتغير بسهولة', 'تتجدد في وقتها، ولا تبقى شهادة يمكن تزويرها صالحة سنوات.'],
      traffic: ['ما يسجل اليوم يبقى مغلقا', 'يستخدم تبادل المفاتيح ML-KEM، فلا يفتح لاحقا ما يسجل بعده.'],
      long: ['البيانات القديمة تبقى مغلقة', 'تحصل البيانات الطويلة السرية على تبادل مفاتيح آمن ومفاتيح طولها 256 بتا.'],
      signatures: ['التوقيعات لا تزور', 'توقع الشيفرة والوثائق والشهادات بخوارزمية ML-DSA أو غيرها مما يقاوم الحاسوب الكمي.'],
      critical: ['الأنظمة الحرجة أولا', 'يغلق كل ما هو مفتوح في الأنظمة الحرجة، ويطلب ذلك المركز الوطني البريطاني للأمن السيبراني حتى 2031.'],
      nist: ['الخروج من RSA والمنحنيات الإهليلجية', 'لا ينصح بهما NIST بعد 2030، ولا يسمح بهما بعد 2035.'],
      corf: ['جاهزون لمقيم إطار CORF', 'يكتمل ما يستطيع الفحص تقديمه من أدلة لضوابط التشفير في إطار بنك الكويت المركزي.'],
      ncs2: ['مقبول بحسب المعيار السعودي', 'لا يرفض NCS-2:2026 شيئا مما هو مستخدم في المستوى الذي اخترته.']
    },
    ownPolicies: 'هدف تضعه بنفسك',

    value: { high: 'قيمة عالية', medium: 'قيمة متوسطة', low: 'قيمة منخفضة' },
    worth: { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' },
    exposure: { internet: 'متصل بالإنترنت', partner: 'متصل بشبكات الشركاء', internal: 'داخلي فقط', airgapped: 'معزول عن الشبكات' },
    scope: {
      all: 'كل الأنظمة', critical: 'الأنظمة الحرجة', supplier: 'الأنظمة التي من مورد', supplierName: (name) => `الأنظمة التي من ${name}`,
      value: (values) => `الخدمات ذات القيمة ${values.join(' وال').replace(/^/, 'ال')}`,
      exposure: { internet: 'الأنظمة المتصلة بالإنترنت', partner: 'الأنظمة المتصلة بشبكات الشركاء', internal: 'الأنظمة الداخلية فقط', airgapped: 'الأنظمة المعزولة عن الشبكات' },
      shelfLife: (years) => `البيانات التي تبقى سرية ${arabicCount('سنة واحدة', 'سنتين', 'سنوات', 'سنة', 'سنة')(years)} أو أكثر`
    },

    state: { done: 'تحقق', 'on-track': 'في موعده', behind: 'متأخر', late: 'فات موعده', started: 'بدأ الآن', blind: 'لم يقرأ', empty: 'لا يشمل شيئا' },
    say: {
      done: ({ closed }) => (closed ? 'لم يعد شيء يخالفه.' : 'لا شيء يخالفه.'),
      'on-track': ({ finish, due }) => (finish ? `إذا استمر العمل بهذه السرعة ينتهي في ${finish}، أي في موعده.` : `لم يغلق شيء بعد، وموعد إغلاق أولها ${due}.`),
      behind: ({ finish, target }) => (finish ? `إذا استمر العمل بهذه السرعة ينتهي في ${finish}، والموعد ${target}.` : 'لم يغلق شيء بعد، والموعد لا ينتظر.'),
      late: ({ target, open }) => `كان الموعد ${target}، وما زال مفتوحا منه ${open}.`,
      started: () => 'هو في شهره الأول، فلا توجد سرعة يحسب عليها بعد.',
      blind: ({ names }) => `لا يوجد شيء مفتوح فيما قرئ، ولم يقرأ ${names}.`,
      empty: () => 'لا يوجد في نطاقه نظام تحكم عليه سياساته.'
    },
    plan: {
      reach: (month) => `تنهيه الخطة في ${month}.`,
      late: (month) => `تحتاج الخطة إلى ${month}، وهو بعد الموعد.`,
      stuck: (names) => `لا يمكن تغيير ${names} الآن، فلا تغلقه الخطة.`
    },
    rate: (needed, pace) => {
      const yearly = Math.max(needed, pace || 0) < 1;
      const n = (value) => (yearly ? Math.max(1, Math.round(value * 12)) : Math.round(value * 10) / 10);
      return `المطلوب ${n(needed)} ${yearly ? 'سنويا' : 'شهريا'}${pace ? `، والمنجز ${n(pace)}` : ''}`;
    },

    headline: {
      none: 'لا توجد أهداف بعد',
      behind: (n, all) => `تأخر ${arabicCount('هدف واحد', 'هدفان', 'أهداف', 'هدفا', 'هدف')(n)} من أصل ${all}`,
      all: (all) => (all === 1 ? 'تحقق الهدف' : 'تحققت كل الأهداف'),
      done: (n, all) => (n ? `تحقق ${arabicCount('هدف واحد', 'هدفان', 'أهداف', 'هدفا', 'هدف')(n)} من أصل ${all}` : 'لم يتحقق أي هدف بعد'),
      rest: (n, all) => `تحقق ${arabicCount('هدف واحد', 'هدفان', 'أهداف', 'هدفا', 'هدف')(n)} من أصل ${all}، والباقي في موعده`,
      track: (all) => (all === 1 ? 'الهدف في موعده' : 'كل الأهداف في مواعيدها'),
      started: (all) => (all === 1 ? 'وضع الهدف، وتتبين سرعته بعد شهر من الفحوص' : 'وضعت الأهداف، وتتبين سرعتها بعد شهر من الفحوص')
    },
    resolved: (closed, total, since) => `أغلقت ${closed} من أصل ${arabicCount('مخالفة واحدة', 'مخالفتين', 'مخالفات', 'مخالفة', 'مخالفة')(total)} منذ ${since}.`,
    firstReading: (total) => `عدد المخالفات المفتوحة في الفحص الأول ${total}، وأعد الفحص بعد شهر لتظهر السرعة.`,
    of: (n, all) => `${n} من ${all}`,

    page: {
      title: 'أهداف الانتقال',
      goals: 'الأهداف', services: 'ما تحميه الأهداف', servicesText: 'الأعلى قيمة أولا، ثم الأطول انكشافا.',
      derived: 'لم تسم الخدمات في ملف الأنظمة، فكل نظام هنا يمثل نفسه، والنظام الحرج يعد عالي القيمة.',
      loose: (count) => `ما ليس في أي هدف بعد: ${count}.`,
      policies: 'السياسات', policiesText: 'ما يقاس به كل هدف، وكل سياسة تقول ما يستطيع الفحص أن يراه، فهي دليل للمدقق وليست التدقيق نفسه.',
      open: 'المفتوح', exceptions: 'الاستثناءات', exceptionsText: 'ما ترك حتى الشهر المذكور هنا، ويعود إلى الحساب بعده.', notRead: 'لم يقرأ كاملا', notReadText: (names) => `لم يقرأ كاملا، فما كان مفتوحا فيه ما زال محسوبا: ${names}.`,
      method: 'المخالفة الواحدة شيء واحد يخالف سياسة واحدة في نظام واحد، مثل خوارزمية واحدة مهما كان عدد مواضعها، وتعد مغلقة حين لا يجدها فحص كامل، وما يظهر لاحقا يضاف إلى المجموع، ويعد الهدف متأخرا إذا كانت سرعته حتى الآن تنتهي بعد موعده.',
      col: {
        goal: 'الهدف', scope: 'النطاق', resolved: 'المنجز', met: 'السياسات المتحققة', target: 'الموعد', state: 'الحالة', owner: 'المسؤول', service: 'الخدمة', value: 'القيمة', exposed: 'سنوات الانكشاف', open: 'المفتوح',
        goals: 'الأهداف', policy: 'السياسة', asks: 'يطلبها', systems: 'الأنظمة', system: 'النظام', what: 'المفتوح', to: 'البديل', when: 'في الخطة', until: 'حتى', reason: 'السبب', by: 'اعتمده', first: 'أول المواضع'
      },
      figures: { goals: 'الأهداف', done: 'تحقق', behind: 'متأخر', resolved: 'مخالفات أغلقت', open: 'مخالفات مفتوحة' },
      decision: 'يحتاج إلى قرار', cannot: 'لا يمكن تغييره الآن', notReadCell: 'لم يقرأ', none: 'لا يوجد', yes: 'متحققة', noGoal: 'بلا هدف', expired: 'انتهى', notExposed: 'لا يوجد'
    },
    screen: {
      suggested: 'أهداف يقترحها هذا الفحص', write: (command) => `اكتبها في ملف بالأمر ${command}`, target: 'الموعد', open: 'المفتوح', exposed: 'سنوات الانكشاف', next: 'ابدأ بهذه', more: (n) => `وغيرها ${n} في الصفحة وفي الجدول`,
      goals: 'أهداف تختار منها', policies: 'سياسات يمكن أن يسميها الهدف', added: (date, n) => `أضيف فحص ${date} إلى السجل، وفيه الآن ${n}.`, fresh: (n) => `ظهر منذ الفحص السابق: ${n}.`
    }
  }
};

// Behind its line, or past its date
export const isBehind = (goal) => goal.state === 'late' || goal.state === 'behind';

export const goalWords = (locale) => GOAL_WORDS[locale] || GOAL_WORDS.en;

// The scope of a goal as a person would say it. names are the services and systems that the
// owner of the estate wrote, so they come back through tell, which a page uses to escape them.
export function scopeText(scope = {}, text, tell = (name) => name) {
  const say = text.scope;
  const named = [...(scope.services || []), ...(scope.systems || [])].map(tell);
  const parts = [
    named.length ? text.list(named) : '',
    scope.value ? say.value([].concat(scope.value).map((value) => text.worth[value])) : '',
    scope.critical ? say.critical : '',
    scope.exposure ? text.list([].concat(scope.exposure).map((one) => say.exposure[one])) : '',
    scope.shelfLife !== undefined ? say.shelfLife(scope.shelfLife) : '',
    scope.supplier ? (scope.supplier === true ? say.supplier : say.supplierName(tell(scope.supplier))) : ''
  ].filter(Boolean);
  return parts.length ? parts.join(text.comma) : say.all;
}

export const goalName = (goal, text) => goal.name || (text.template[goal.template] || [text.ownPolicies])[0];

// The words for one open violation. say turns what the scan says in English, and tell
// escapes a name where a page needs it. A page also writes the dates in words.
const same = (value) => value;
export function violationText(one, text, say = same, tell = same, { day = same, when = same } = {}) {
  const { item } = text;
  if (one.policy === 'inventory') {
    const [kind, ...detail] = one.item.split('|');
    return (item[kind] || item.nothing)(tell(detail.join('|')));
  }
  if (one.policy === 'owners') return item[one.item] || one.item;
  if (one.policy === 'dates') return one.item === 'late' ? item.late(when(one.name)) : item.none;
  if (one.policy === 'suppliers') return item.supplier(tell(one.item));
  if (one.policy === 'renewal') return one.until ? item.ends(tell(one.name), day(one.until)) : tell(one.name);
  if (one.policy === 'certificates') return one.until ? item.until(tell(one.name), day(one.until)) : tell(one.name);
  return say(one.name || one.item);
}

// The sentence that goes with the state of a goal, and what the plan says about it
export function goalStory(goal, text, { when, names }) {
  const target = goal.target ? when(goal.target) : '';
  const state = text.say[goal.state]({ finish: goal.finish ? when(goal.finish) : '', due: goal.due ? when(goal.due) : '', target, open: goal.open, closed: goal.closed, names: names(goal.blind) });
  const plan = goal.state === 'done' || goal.state === 'empty' ? []
    : [goal.planEnd ? text.plan[goal.planLate ? 'late' : 'reach'](when(goal.planEnd)) : '', goal.stuck.length ? text.plan.stuck(names(goal.stuck)) : ''];
  return [state, ...plan].filter(Boolean);
}

export function goalsHeadline(result, text) {
  const all = result.goals.length;
  const count = (state) => result.goals.filter((goal) => goal.state === state).length;
  const behind = result.goals.filter(isBehind).length;
  const done = count('done');
  if (!all) return text.headline.none;
  if (behind) return text.headline.behind(behind, all);
  if (done === all) return text.headline.all(all);
  if (count('started') === all) return text.headline.started(all);
  // The rest is on track only when each one of them is.
  if (done + count('on-track') === all) return done ? text.headline.rest(done, all) : text.headline.track(all);
  return text.headline.done(done, all);
}

export default GOAL_WORDS;
