// The words of the plan and of its progress, in both languages, for the pages and for
// the terminal.

// In Arabic the noun changes with its number: نظام واحد, نظامان, 3 أنظمة, 11 نظاما.
const arabicCount = ([one, two, few, many]) => (n) => {
  if (n === 0) return `لا ${many.replace(/ا$/, '')}`;
  if (n === 1) return one;
  if (n === 2) return two;
  const rest = n % 100;
  return `${n} ${rest >= 3 && rest <= 10 ? few : rest >= 11 ? many : many.replace(/ا$/, '')}`;
};
const englishCount = (one, many) => (n) => `${n} ${n === 1 ? one : many}`;

export const WORDS = {
  en: {
    count: {
      systems: englishCount('system', 'systems'), months: englishCount('month', 'months'), teams: englishCount('team', 'teams'),
      changes: englishCount('change', 'changes'), scans: englishCount('scan', 'scans'), steps: englishCount('step', 'steps')
    },
    and: (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0] || ''),
    comma: ', ',
    work: {
      find: 'Complete the inventory', weak: 'Fix what is weak today', keys: 'Move the key exchange',
      rest: 'Strengthen stored data', signatures: 'Move signatures and certificates'
    },
    short: { find: 'Inventory', weak: 'Weak today', keys: 'Key exchange', rest: 'Stored data', signatures: 'Signatures' },
    waits: {
      after: (n) => `waited ${n} for another system`, supplier: (n) => `waited ${n} for the supplier`,
      freeze: (n) => `stood still ${n} in a freeze`, teams: (n) => `waited ${n} for a free team`, work: () => 'the work itself'
    },
    gap: {
      missing: (detail) => `${detail} is not there`, truncated: () => 'the scan reached its limit of files',
      keystore: (detail) => `the keystore ${detail} did not open`, endpoint: (detail) => `${detail} did not answer`, nothing: () => 'nothing to read was found'
    },
    owner: 'the owner and the data are not named',
    to: 'to',
    plan: {
      title: 'Migration plan',
      headline: (end, teams, late, dated) => `With ${teams} the move ends in ${end}${late ? `, and ${late} will be late` : dated ? ', and every date is met' : ''}`,
      nothing: 'Nothing here has to move',
      worst: (name, months, why) => `${name} ends ${months} after its date. What held it most: it ${why}.`,
      unread: (names) => `Not read yet, so its work is not in this plan: ${names}.`,
      figures: { systems: 'Systems', steps: 'Steps', months: 'Months of work', late: 'Late systems', stuck: 'Systems that cannot move' },
      now: 'Start with these', nowText: (month) => `The steps that begin by ${month}.`,
      time: 'The plan over time', timeText: 'A mark shows the date set for the system.',
      due: 'date set',
      steps: 'The steps after that',
      systems: 'Each system against its date',
      protectedText: 'Traffic recorded after the key exchange has moved stays closed to a quantum computer. What was recorded before it does not.',
      teams: 'What another team changes',
      stuck: 'What cannot move yet',
      stuckText: 'Until each of these is replaced: put it behind a server that does the hybrid exchange, limit who can reach it, keep less data in it, and set the date of its replacement.',
      dates: 'Dates that others have set',
      how: 'How each change is made',
      check: 'Check it with',
      method: 'The months of each step are a starting point and not a measurement: 1 for the inventory, 2 for what is weak, 3 for the key exchange, 3 for stored data and 6 for signatures, with 1 more where there are over 20 places. Put your own in the estate file. One system does one step at a time, and what is weak today waits for no supplier and no other system.',
      yes: 'met', no: 'not met', none: 'none', notSet: 'not set', notRead: 'not read', cannot: 'cannot move yet', onTime: 'on time', later: (months) => `${months} late`,
      col: {
        when: 'When', system: 'System', step: 'Step', change: 'What changes', wait: 'Why not sooner', end: 'Ends', due: 'Date set',
        safe: 'Protected from', held: 'Result', teams: 'Teams', late: 'Late systems', reason: 'Why it cannot move', open: 'What stays open', date: 'Date', asks: 'What it asks', state: 'This plan'
      },
      date: {
        found: 'Find what needs to change and have a plan', deprecated: 'RSA and elliptic curves are deprecated after this year', priority: 'The most critical systems have moved',
        disallowed: 'RSA and elliptic curves are disallowed after this year', complete: 'Everything has moved', horizon: 'Key exchange has moved before the year assumed for a quantum computer'
      },
      own: 'Your own assumption'
    },
    progress: {
      title: 'Progress of the migration',
      headline: (closed, all, months) => `${closed} of ${all} done in ${months}`,
      finish: (date, plan) => `At this pace the rest is done in ${date}. The plan said ${plan}.`,
      done: 'Everything that was open is closed.',
      noPace: 'Nothing has been closed yet, so there is no pace to go by.',
      early: 'Less than a month lies between the scans, which is too short to speak of a pace.',
      figures: { share: 'Done', closed: 'Closed', open: 'Still open', found: 'Found since the start', behind: 'Steps behind the plan' },
      time: 'Still open at each scan', kinds: 'By kind of work', systems: 'By system', behind: 'Behind the plan', behindText: 'The plan as it stood at the first scan.',
      onPlan: 'Nothing that should be finished by now is open.',
      not: 'What does not count as progress',
      unread: (names) => `Not read in full in the last scan, so what was open there still counts as open: ${names}.`,
      gone: (names) => `No longer in the estate file, and left out of the numbers: ${names}. See that each one was retired and not forgotten.`,
      col: { work: 'Work', system: 'System', done: 'Done', closed: 'Closed', open: 'Open', found: 'Found later', left: 'What is left', end: 'Planned end' },
      method: 'One change is one algorithm, protocol or certificate type in one system, whatever the number of its places. It counts as closed when a full scan no longer finds it. What is found later is added to the total, so a wider scan lowers the percentage and that is not a step back.'
    },
    recipe: {
      store: ['Convert old keystores', 'keytool asks for both passwords. Point the application at the new file before the old one is deleted.'],
      rotate: ['Replace every exposed key', 'Make a new key in a key management service or a hardware module, move to it, and withdraw the old one. Deleting it from the files is not enough, because the history keeps it.'],
      sshWeak: ['Take old algorithms out of SSH', 'Remove SHA-1, CBC and ssh-rsa from the lists of the server and of the clients.'],
      weak: ['Turn off what is weak', 'First log which clients still use it, tell their owners the date, then remove it.'],
      nginx: ['Hybrid key exchange in TLS', 'nginx needs OpenSSL 3.5 or later. The group after the hybrid one serves clients that do not know it yet, and it stays open in this plan until it goes. TLS 1.2 has no post quantum exchange.'],
      ssh: ['Hybrid key exchange in SSH', 'OpenSSH has mlkem768x25519-sha256 from version 9.9 and uses it by default from version 10.0.'],
      sshAdvanced: ['Hybrid key exchange in SSH', 'Few builds have mlkem1024nistp384-sha384, so look at the list of the server before you set it.'],
      java: ['Hybrid key exchange in Java', 'Java 27 offers X25519MLKEM768 on its own in TLS 1.3. For an older version ask your supplier, or let the server in front do the exchange.'],
      go: ['Hybrid key exchange in Go', 'Go 1.24 and later offer X25519MLKEM768 on their own, unless the code sets CurvePreferences. Remove that line or add the group to it.'],
      goLevel: ['Key exchange in Go', 'See which hybrid groups your version of Go has, because the default one is not accepted at this level. Otherwise let the server in front do the exchange.'],
      front: ['When the application cannot change', 'Put a server that does the hybrid exchange in front of it and keep the part behind it in a closed network.'],
      wrap: ['Keys that are wrapped with RSA', 'Wrap the data keys again with ML-KEM. The data itself does not have to be encrypted again when it uses AES-256.'],
      aes: ['Go to AES-256', 'New data first, then the old data with the longest secrecy. NIST does not ask for this move, and it is for data that has to stay secret for long.'],
      order: ['Start where the years are longest', 'Backups and archives usually hold the oldest data and are usually forgotten.'],
      short: ['Shorten and automate certificates', 'Certificates that renew on their own are what makes the next change cheap.'],
      pilot: ['Try ML-DSA in an internal authority', 'It needs OpenSSL 3.5 or later. Measure the size of the handshake, the load and which devices refuse it.'],
      public: ['Public certificates', 'Public authorities do not issue ML-DSA certificates that every browser accepts. Follow your authority, and do not wait for it with the internal ones.']
    }
  },

  ar: {
    count: {
      systems: arabicCount(['نظام واحد', 'نظامان', 'أنظمة', 'نظاما']), months: arabicCount(['شهر واحد', 'شهران', 'أشهر', 'شهرا']),
      teams: arabicCount(['فريق واحد', 'فريقان', 'فرق', 'فريقا']), changes: arabicCount(['تغيير واحد', 'تغييران', 'تغييرات', 'تغييرا']),
      scans: arabicCount(['فحص واحد', 'فحصان', 'فحوص', 'فحصا']), steps: arabicCount(['خطوة واحدة', 'خطوتان', 'خطوات', 'خطوة'])
    },
    and: (list) => list.join(' و'),
    comma: '، ',
    work: {
      find: 'استكمال الجرد', weak: 'إصلاح الضعيف اليوم', keys: 'تغيير تبادل المفاتيح',
      rest: 'تقوية تشفير البيانات المحفوظة', signatures: 'تغيير التوقيعات والشهادات'
    },
    short: { find: 'الجرد', weak: 'ضعيف اليوم', keys: 'تبادل المفاتيح', rest: 'البيانات المحفوظة', signatures: 'التوقيعات' },
    waits: {
      after: (n) => `انتظر نظاما آخر، والمدة ${n}`, supplier: (n) => `انتظر المورد، والمدة ${n}`,
      freeze: (n) => `توقف في فترة التجميد، والمدة ${n}`, teams: (n) => `انتظر فريقا متاحا، والمدة ${n}`, work: () => 'حجم العمل نفسه'
    },
    gap: {
      missing: (detail) => `الملف أو المجلد ${detail} غير موجود`, truncated: () => 'بلغ الفحص حد الملفات',
      keystore: (detail) => `لم يفتح مخزن المفاتيح ${detail}`, endpoint: (detail) => `لم يرد ${detail}`, nothing: () => 'لم يوجد ما يقرأ'
    },
    owner: 'لم يسم المسؤول ولا البيانات',
    to: 'إلى',
    plan: {
      title: 'خطة الانتقال',
      headline: (end, teams, late, dated) => `ينتهي الانتقال في ${end} إذا عمل عليه ${teams}${late ? `، ويتأخر عن موعده ${late}` : dated ? '، وتتحقق كل المواعيد' : ''}`,
      nothing: 'لا شيء هنا يحتاج إلى تغيير',
      worst: (name, months, why) => `ينتهي ${name} بعد موعده، ومقدار التأخير ${months}، وأكثر ما أخره أنه ${why}.`,
      unread: (names) => `لم يقرأ بعد، فعمله غير محسوب في هذه الخطة: ${names}.`,
      figures: { systems: 'الأنظمة', steps: 'الخطوات', months: 'أشهر العمل', late: 'أنظمة متأخرة', stuck: 'أنظمة لا يمكن تغييرها' },
      now: 'ابدأ بهذه الخطوات', nowText: (month) => `الخطوات التي تبدأ حتى ${month}.`,
      time: 'الخطة على مدى الأشهر', timeText: 'العلامة هي الموعد المحدد للنظام.',
      due: 'الموعد المحدد',
      steps: 'الخطوات التي بعدها',
      systems: 'كل نظام وموعده',
      protectedText: 'ما يسجل من اتصالات بعد تغيير تبادل المفاتيح لا يستطيع الحاسوب الكمي فتحه، أما ما سجل قبله فيبقى معرضا.',
      teams: 'ما يغيره فريق آخر',
      stuck: 'ما لا يمكن تغييره الآن',
      stuckText: 'حتى يستبدل كل واحد منها ضع أمامه خادما يقوم بالتبادل الهجين، وقلل من يصل إليه، وقلل البيانات التي فيه، وحدد موعد استبداله.',
      dates: 'مواعيد حددها غيرك',
      how: 'كيف ينفذ كل تغيير',
      check: 'تأكد بالأمر',
      method: 'أشهر كل خطوة نقطة بداية وليست قياسا، وهي شهر للجرد وشهران للضعيف اليوم و3 أشهر لتبادل المفاتيح و3 أشهر للبيانات المحفوظة و6 أشهر للتوقيعات، ويزيد شهر إذا تجاوزت المواضع 20 موضعا، فضع أرقامك في ملف الأنظمة، وينفذ النظام خطوة واحدة في كل مرة، ولا ينتظر إصلاح الضعيف اليوم موردا ولا نظاما آخر.',
      yes: 'متحقق', no: 'غير متحقق', none: 'لا يوجد', notSet: 'لم يحدد', notRead: 'لم يقرأ', cannot: 'لا يمكن تغييره الآن', onTime: 'في الموعد', later: (months) => `متأخر ${months}`,
      col: {
        when: 'المدة', system: 'النظام', step: 'الخطوة', change: 'ما يتغير', wait: 'سبب التأخر', end: 'ينتهي', due: 'الموعد المحدد',
        safe: 'محمي من', held: 'النتيجة', teams: 'الفرق', late: 'أنظمة متأخرة', reason: 'لماذا لا يتغير', open: 'ما يبقى معرضا', date: 'الموعد', asks: 'المطلوب', state: 'هذه الخطة'
      },
      date: {
        found: 'معرفة ما يجب تغييره ووضع خطة له', deprecated: 'لا ينصح باستخدام RSA والمنحنيات الإهليلجية بعد هذه السنة', priority: 'انتقال الأنظمة الأشد أهمية',
        disallowed: 'لا يسمح باستخدام RSA والمنحنيات الإهليلجية بعد هذه السنة', complete: 'انتقال كل شيء', horizon: 'تغيير تبادل المفاتيح قبل السنة المفترضة للحاسوب الكمي'
      },
      own: 'افتراضك أنت'
    },
    progress: {
      title: 'التقدم في الانتقال',
      headline: (closed, all, months) => `أنجز ${closed} من ${all} في ${months}`,
      finish: (date, plan) => `إذا استمر العمل بهذه السرعة ينتهي الباقي في ${date}، وكانت الخطة ${plan}.`,
      done: 'أغلق كل ما كان مفتوحا.',
      noPace: 'لم يغلق شيء بعد، فلا توجد سرعة يحسب عليها.',
      early: 'بين الفحوص أقل من شهر، وهي مدة أقصر من أن تحسب عليها سرعة.',
      figures: { share: 'المنجز', closed: 'أغلق', open: 'ما زال مفتوحا', found: 'ظهر بعد البداية', behind: 'خطوات متأخرة عن الخطة' },
      time: 'المفتوح في كل فحص', kinds: 'بحسب نوع العمل', systems: 'بحسب النظام', behind: 'المتأخر عن الخطة', behindText: 'الخطة كما كانت عند أول فحص.',
      onPlan: 'لا يوجد عمل مفتوح كان يجب أن ينتهي حتى اليوم.',
      not: 'ما لا يحسب تقدما',
      unread: (names) => `لم يقرأ كاملا في آخر فحص، فما كان مفتوحا فيه ما زال محسوبا: ${names}.`,
      gone: (names) => `لم يعد في ملف الأنظمة وخرج من الأرقام: ${names}، فتأكد أنه أوقف ولم ينس.`,
      col: { work: 'العمل', system: 'النظام', done: 'المنجز', closed: 'أغلق', open: 'مفتوح', found: 'ظهر لاحقا', left: 'ما بقي', end: 'نهايته في الخطة' },
      method: 'التغيير الواحد خوارزمية أو بروتوكول أو نوع شهادة في نظام واحد مهما كان عدد مواضعه، ويعد مغلقا حين لا يجده فحص كامل، وما يظهر لاحقا يضاف إلى المجموع، فالفحص الأوسع يخفض النسبة وليس ذلك تراجعا.'
    },
    recipe: {
      store: ['حول مخازن المفاتيح القديمة', 'يطلب keytool كلمتي المرور، ووجه التطبيق إلى الملف الجديد قبل حذف القديم.'],
      rotate: ['استبدل كل مفتاح مكشوف', 'أنشئ مفتاحا جديدا في خدمة لإدارة المفاتيح أو في وحدة HSM، ثم انتقل إليه وألغ القديم، ولا يكفي حذفه من الملفات لأنه يبقى في السجل القديم للمستودع.'],
      sshWeak: ['احذف الخوارزميات القديمة من SSH', 'احذف SHA-1 وCBC وssh-rsa من قوائم الخادم والعملاء.'],
      weak: ['أوقف الضعيف', 'سجل أولا من يستخدمه، وأبلغ المسؤولين بالموعد، ثم احذفه.'],
      nginx: ['التبادل الهجين في TLS', 'يحتاج nginx إلى OpenSSL 3.5 أو أحدث، والمجموعة التي بعد الهجينة لمن لا يعرفها بعد، وتبقى مفتوحة في هذه الخطة حتى تحذفها، ولا يوجد في TLS 1.2 تبادل مقاوم للحاسوب الكمي.'],
      ssh: ['التبادل الهجين في SSH', 'توجد mlkem768x25519-sha256 في OpenSSH من الإصدار 9.9، وهي الاختيار التلقائي من الإصدار 10.0.'],
      sshAdvanced: ['التبادل الهجين في SSH', 'لا توجد mlkem1024nistp384-sha384 في كل نسخة، فانظر في قائمة الخادم قبل اختيارها.'],
      java: ['التبادل الهجين في Java', 'يعرض Java 27 مجموعة X25519MLKEM768 تلقائيا في TLS 1.3، أما الإصدار الأقدم فاسأل عنه المورد أو اجعل الخادم الذي أمامه يقوم بالتبادل.'],
      go: ['التبادل الهجين في Go', 'يعرض Go 1.24 وما بعده X25519MLKEM768 تلقائيا إلا إذا حددت الشيفرة CurvePreferences، فاحذف السطر أو أضف المجموعة إليه.'],
      goLevel: ['تبادل المفاتيح في Go', 'انظر أي المجموعات الهجينة في إصدارك من Go لأن المجموعة التلقائية غير مقبولة في هذا المستوى، وإلا فاجعل الخادم الذي أمامه يقوم بالتبادل.'],
      front: ['إذا تعذر تغيير التطبيق', 'ضع أمامه خادما يقوم بالتبادل الهجين، واجعل ما خلفه في شبكة مغلقة.'],
      wrap: ['المفاتيح المغلفة بخوارزمية RSA', 'غلف مفاتيح البيانات من جديد بخوارزمية ML-KEM، ولا حاجة إلى إعادة تشفير البيانات نفسها إذا كانت بخوارزمية AES-256.'],
      aes: ['انتقل إلى AES-256', 'ابدأ بالبيانات الجديدة ثم القديمة الأطول سرية، ولا يطلب NIST هذا التغيير بل هو لما يجب أن يبقى سريا مدة طويلة.'],
      order: ['ابدأ بالأطول سرية', 'في النسخ الاحتياطية والأرشيف أقدم البيانات عادة، وهي أول ما ينسى.'],
      short: ['قصر مدة الشهادات واجعل تجديدها آليا', 'الشهادات التي تتجدد وحدها هي ما يجعل التغيير القادم قليل الكلفة.'],
      pilot: ['جرب ML-DSA في جهة إصدار داخلية', 'تحتاج إلى OpenSSL 3.5 أو أحدث، وقس حجم الاتصال والحمل واعرف الأجهزة التي ترفضها.'],
      public: ['الشهادات العامة', 'لا تصدر جهات الإصدار العامة شهادات ML-DSA تقبلها كل المتصفحات، فتابع جهة إصدار شهاداتك ولا تنتظرها في الشهادات الداخلية.']
    }
  }
};

export const wordsFor = (locale) => WORDS[locale] || WORDS.en;

export default WORDS;
