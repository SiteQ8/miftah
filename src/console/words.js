// The words of the console itself, in both languages. What a goal, a policy or a scan says
// comes from the files that the reports use too. A name that ends in Html holds markup of
// our own and nothing that came from a file.

const command = (text) => `<code dir="ltr">${text}</code>`;

export const UI = {
  en: {
    skip: 'Skip to the content', menu: 'Sections', other: 'العربية', otherLang: 'ar',
    nav: { goals: 'Goals', discover: 'Discover', assess: 'Assess', remediate: 'Remediate', govern: 'Govern' },
    open: 'Open', save: 'Save', saveGoals: 'The goals, for the command line', saveAll: 'Everything, to open here again', saveHistory: 'The history, with this scan in it',
    scanned: (date) => `Scanned on ${date}`, notSaved: 'You changed the goals. Save them before you close this page.',
    local: 'Nothing leaves this tab.',
    demo: 'Demo data: the results shown here are hardcoded samples that only show how the tool works. Every brand, domain and organisation in them is fictional.',

    start: {
      title: 'Drop a scan result here',
      textHtml: 'Nothing is uploaded and nothing leaves this tab.',
      oneHtml: ['One project', command('miftah scan . --json scan.json')], allHtml: ['Every system at once', command('miftah estate estate.json --json scan.json')],
      thenText: 'The history and the goals can be dropped here too, before or after the scan.',
      choose: 'Choose a file', sample: 'See it with sample data', paste: 'Or paste a scan result', read: 'Read what I pasted'
    },
    fail: {
      notScan: (name, why) => `${name} is not a scan result. ${why}`, notJson: (why) => `That is not valid JSON. ${why}`, notLike: 'That does not look like a scan, a history or a file of goals.',
      goals: (name, why) => `The goals in ${name} do not fit this scan. ${why}`
    },
    took: { goals: (n) => `${n} opened.`, history: (n) => `The history was opened, with ${n}.` },

    goals: {
      none: 'A goal says what should be true, in which systems and by when. Every scan measures it.', project: 'This project',
      add: 'New goal', suggested: 'Goals that this scan suggests', suggestedText: 'Each one has a month that the plan can keep. Add what fits, and change it whenever you like.',
      also: 'Not a goal yet', addAll: 'Add them all', addOne: 'Add', change: 'Change it first', open: (n) => `${n} open`, target: 'Target',
      set: 'Set a goal', covered: (n, all) => (n === all ? 'All in a goal' : `${n} of ${all} in a goal`), back: 'All goals', edit: 'Change', remove: 'Remove', removed: 'The goal was removed.', undo: 'Undo', added: 'The goal was added.', saved: 'The goal was saved.',
      looseText: (count) => `${count} in no goal yet.`, see: 'See them'
    },
    goal: {
      chart: 'What is open, scan by scan', chartText: 'The straight line is the pace that reaches the target.', openNow: 'Open', line: 'Line to the target', forecast: 'At the pace so far', noChart: 'The chart begins with the second scan.',
      facts: { target: 'Target', owner: 'Owner', resolved: 'Resolved', pace: 'Pace', systems: 'Systems', from: 'Measured since' }, noOwner: 'Nobody is named',
      policies: 'Its policies', openTitle: 'What is open', resolved: 'What has been resolved', aside: 'Set aside', asideButton: 'Set aside', more: (n) => `Show ${n} more`, all: 'All policies', filter: 'Policy', asideUntil: (month) => `until ${month}`,
      done: 'Nothing is open in this goal.', carried: 'Not read this time, so it still counts.', system: 'System'
    },
    form: {
      newTitle: 'New goal', editTitle: 'Change the goal', what: 'What should be true', where: 'Which systems', when: 'By when', who: 'Who answers for it',
      all: 'All systems', services: 'These services', systems: 'These systems', rule: 'Systems that fit a rule',
      value: 'Value of the service', anyValue: 'Any value', highMedium: 'High or medium', high: 'High', reach: 'Reached from', anyReach: 'Anywhere', secret: 'Kept secret for at least', anySecret: 'Any number of years', critical: 'Critical systems only', supplier: 'From a supplier only',
      month: 'Month', year: 'Year', use: (month) => `Use ${month}`, planSays: (month, teams) => `The plan gets there in ${month} with ${teams}.`, planNone: 'The plan has no step for this, so the date is yours to set.', planLate: 'The plan does not get there by this date. Add a team in Remediate, or choose a later month.',
      ownerHelp: 'A person or a team', name: 'Name', nameHelp: 'Leave it empty to keep the name of the goal above.', policies: 'The policies it is measured by', level: 'Level of the standard',
      preview: 'What this goal covers', counts: (violations, systems) => `${violations} open in ${systems}.`, nothing: 'Nothing is open there, so the goal would be done at once.', noSystem: 'No system fits this. Choose other systems.', noPolicy: 'Choose at least one policy.', others: (n) => `and ${n} more ${n === 1 ? 'system' : 'systems'}`,
      submit: 'Add goal', save: 'Save goal', cancel: 'Cancel'
    },

    discover: {
      title: (algorithms, systems) => `${algorithms} in ${systems}`, algorithms: (n) => `${n} ${n === 1 ? 'algorithm, protocol or key' : 'algorithms, protocols and keys'}`,
      unread: (count) => `${count} could not be read in full, so this is not all of it.`, full: 'Every system was read in full.',
      tab: { systems: 'Systems', cryptography: 'Cryptography', findings: 'Findings', certificates: 'Certificates', keystores: 'Keystores', libraries: 'Libraries', servers: 'Live servers', gaps: 'Not seen' },
      filter: 'Filter by algorithm, file or rule', filterLabel: 'Filter', system: 'System', allSystems: 'All systems', none: 'Nothing matches the filter.', nothing: 'The scan found none.',
      first: (n, all) => `The first ${n} of ${all} are shown. Filter to see the others.`,
      col: { system: 'System', owner: 'Owner', data: 'Data', read: 'Read', algorithms: 'Algorithms', broken: 'A quantum computer breaks', weak: 'Weak today', name: 'Name', key: 'Key', signature: 'Signature', ends: 'Ends', file: 'File', format: 'Format', holds: 'Holds', state: 'State', library: 'Library', version: 'Version', server: 'Server', agreed: 'Agreed on', what: 'What is missing' },
      read: { full: 'in full', part: 'in part', none: 'not read' }, keys: (n) => `${n} private`, certs: (n) => `${n} ${n === 1 ? 'certificate' : 'certificates'}`, opened: 'opened', closed: 'not opened', answered: 'answered', silent: 'did not answer', noOwner: 'not named', gapsNone: 'Nothing was missed that this scan knows of.', gone: 'ended'
    },

    assess: {
      title: (n, all, year, systems) => (!n ? `Nothing read here can be recorded today and opened in ${year}` : n === all ? `Data in every system can be recorded today and opened in ${year}` : `Data in ${n} of ${systems} can be recorded today and opened in ${year}`),
      titleOne: (year) => `What is recorded today can be opened in ${year}`,
      tab: { exposure: 'Years exposed', readiness: 'Readiness', standard: 'Saudi standard', corf: 'CORF' },
      shelf: 'Data must stay secret', shelfAfter: 'years', migration: 'Migration takes', migrationAfter: 'years', horizon: 'Quantum computer in', exposure: 'Reached from',
      reach: { internet: 'The internet', partner: 'Partner networks', internal: 'Inside only', airgapped: 'No network' },
      ownYears: (names) => `These numbers are for the systems that have none of their own. The estate file sets its own for ${names}.`, quantumYear: 'The year is an assumption for planning and not a forecast.',
      svg: 'Years of migration and secrecy against the quantum computer', svgMigration: 'Migration', svgSecret: 'Must stay secret', svgExposed: 'Exposed', svgHorizon: 'Quantum computer', svgToday: 'Today',
      exposedOne: 'year exposed', exposedMany: 'years exposed', marginOne: 'year of margin', marginMany: 'years of margin',
      order: 'What to move first', orderText: 'High value first, then the years that its data stays exposed.', systems: 'Every system', systemsText: 'Secrecy and migration together, less the years that are left until the quantum computer.',
      col: { system: 'System', service: 'Service', value: 'Value', exposed: 'Years exposed', secret: 'Secret for', move: 'Move takes', reach: 'Reached from', risk: 'Risk', why: 'Why it matters' },
      matrix: 'Every system against every policy', matrixText: 'The number is what is open. A tick means that the policy is met, and an empty cell that it has nothing to judge there.', met: 'met', notRead: 'not read', notHere: 'does not apply', openCell: (n, policy, system) => `${n} open: ${policy}, ${system}`,
      levelLabel: 'Level of the standard', verdict: (level, refused, total, open, accepted) => `At ${level} level NCS-2:2026 does not accept ${refused} of the ${total} things found, ${open} need a decision or a second look, and ${accepted} are accepted.`,
      asIs: 'Accepted as they are', aside: 'Named only in tests, comments, documents or lists, so not judged', nothing: 'Nothing here.', toSettle: 'to settle',
      readHtml: (page) => `Each verdict has the section of the standard beside it, so it can be read against <a href="${page}">the text of the authority</a>.`, makeGoal: 'Make it a goal',
      corfNone: 'CORF needs the systems of an organisation with their owners and dates. Scan an estate file to see it.'
    },

    remediate: {
      teams: 'Teams at work', fewer: 'One team less', more: 'One team more', starts: 'Starts in',
      tab: { timeline: 'Timeline', tasks: 'Tasks', how: 'How to', waves: 'Five waves' }, csv: 'Save as a table', goal: 'Goal', allGoals: 'All goals', noGoalFilter: 'In no goal', serves: 'Goals it serves',
      none: 'Nothing here has to move.', legend: 'The five steps in one system, in their order', waves: 'The same work in five waves, for whoever plans by algorithm and not by system.', nothingOpen: 'No task matches.'
    },

    govern: {
      title: (met, all) => (met === all ? 'Every policy is met' : `${met} of ${all} policies ${met === 1 ? 'is' : 'are'} met`),
      tab: { policies: 'Policies', exceptions: 'Exceptions', history: 'History', dates: 'Dates', pipeline: 'Every week' },
      policiesText: 'A policy that is off counts in no goal and in no number here.', off: 'Off', switch: (policy) => `Count this policy: ${policy}`, col: { policy: 'Policy', asks: 'Asked by', aside: 'Set aside', goals: 'Goals', state: 'State', count: 'Counts' }, met: 'met', notRead: 'not read', nothing: 'nothing to judge',
      exceptionsText: 'An exception sets a violation aside until a month you name, with the reason and who approved it. After that month it counts again.', noExceptions: 'There are none. Set one aside from the list of open violations in a goal.', item: 'What', all: 'everything under this policy', ended: 'ended', unused: 'covers nothing any more', remove: 'Remove', removed: 'The exception was removed.',
      dialog: 'Set it aside', until: 'Until the end of', reason: 'Why it can wait', by: 'Approved by', whole: 'The whole policy in this system, and not only this', submit: 'Set aside', cancel: 'Cancel', needReason: 'Write why it can wait.',
      historyTitle: 'Open violations at every scan', historyText: 'What could not be read counts as still open.', historyOne: 'This is the first scan. Save the history with it, scan again next week, and open both here.', fresh: (n) => `${n} appeared since the scan before.`, noFresh: 'Nothing new appeared since the scan before.', col2: { date: 'Scan', open: 'Open', change: 'Change' },
      datesText: 'None of them binds a company in Kuwait, and all of them are what suppliers and auditors measure by.', planned: 'The plan',
      pipelineText: 'One command scans every system, adds the result to the history, measures the goals and stops the build when one of them is late.', pipelineSteps: ['Run it once by hand', 'Then let it run every Sunday', 'Open the result here'], pipelineNote: 'Keep estate.json and history.json in the repository. The history holds names of algorithms and no line of code.', copy: 'Copy', copied: 'Copied',
      level: { discover: 'Know what you have', today: 'Safe today', quantum: 'Safe from a quantum computer', standard: 'The Saudi standard' }
    }
  },

  ar: {
    skip: 'انتقل إلى المحتوى', menu: 'الأقسام', other: 'English', otherLang: 'en',
    nav: { goals: 'الأهداف', discover: 'الاكتشاف', assess: 'التقييم', remediate: 'المعالجة', govern: 'الحوكمة' },
    open: 'افتح', save: 'احفظ', saveGoals: 'الأهداف، ليقرأها سطر الأوامر', saveAll: 'كل شيء، لتفتحه هنا مرة أخرى', saveHistory: 'سجل الفحوص، ومعه هذا الفحص',
    scanned: (date) => `فحص بتاريخ ${date}`, notSaved: 'غيرت الأهداف، فاحفظها قبل إغلاق الصفحة.',
    local: 'لا يخرج شيء من هذه النافذة.',
    demo: 'بيانات للعرض: النتائج هنا مثال ثابت يبين طريقة عمل الأداة، وكل علامة ونطاق وجهة فيه من الخيال.',

    start: {
      title: 'ضع نتيجة الفحص هنا',
      textHtml: 'لا يرفع شيء ولا يخرج شيء من هذه النافذة.',
      oneHtml: ['مشروع واحد', command('miftah scan . --json scan.json')], allHtml: ['كل الأنظمة معا', command('miftah estate estate.json --json scan.json')],
      thenText: 'يمكنك أن تضع هنا سجل الفحوص والأهداف أيضا، قبل الفحص أو بعده.',
      choose: 'اختر ملفا', sample: 'جرب المثال', paste: 'أو ألصق نتيجة فحص', read: 'اقرأ ما ألصقته'
    },
    fail: {
      notScan: (name, why) => `الملف ${name} ليس نتيجة فحص. ${why}`, notJson: (why) => `ما ألصقته ليس بصيغة JSON صحيحة. ${why}`, notLike: 'لا يبدو هذا فحصا ولا سجلا ولا ملف أهداف.',
      goals: (name, why) => `الأهداف في ${name} لا توافق هذا الفحص. ${why}`
    },
    took: { goals: (n) => `فتح ${n}.`, history: (n) => `فتح السجل وفيه ${n}.` },

    goals: {
      none: 'يقول الهدف ما الذي يجب أن يتحقق وفي أي الأنظمة ومتى، ويقيسه كل فحص.', project: 'هذا المشروع',
      add: 'هدف جديد', suggested: 'أهداف يقترحها هذا الفحص', suggestedText: 'لكل هدف شهر تستطيع الخطة أن تلتزم به، فأضف ما يناسبك وغيره متى شئت.',
      also: 'ليست أهدافا بعد', addAll: 'أضفها كلها', addOne: 'أضف', change: 'غيره أولا', open: (n) => `المفتوح ${n}`, target: 'الموعد',
      set: 'ضع هدفا', covered: (n, all) => (n === all ? 'كلها في هدف' : `${n} من ${all} في هدف`), back: 'كل الأهداف', edit: 'غيره', remove: 'احذفه', removed: 'حذف الهدف.', undo: 'تراجع', added: 'أضيف الهدف.', saved: 'حفظ الهدف.',
      looseText: (count) => `ما ليس في أي هدف بعد: ${count}.`, see: 'اعرضها'
    },
    goal: {
      chart: 'المفتوح في كل فحص', chartText: 'الخط المستقيم هو السرعة التي تصل إلى الموعد.', openNow: 'المفتوح', line: 'الخط إلى الموعد', forecast: 'بالسرعة الحالية', noChart: 'يبدأ الرسم من الفحص الثاني.',
      facts: { target: 'الموعد', owner: 'المسؤول', resolved: 'المنجز', pace: 'السرعة', systems: 'الأنظمة', from: 'يقاس منذ' }, noOwner: 'لم يسم أحد',
      policies: 'سياساته', openTitle: 'المفتوح', resolved: 'ما أغلق', aside: 'ما ترك باستثناء', asideButton: 'استثنه', more: (n) => `اعرض ${n} غيرها`, all: 'كل السياسات', filter: 'السياسة', asideUntil: (month) => `حتى ${month}`,
      done: 'لا يوجد شيء مفتوح في هذا الهدف.', carried: 'لم يقرأ هذه المرة، فما زال محسوبا.', system: 'النظام'
    },
    form: {
      newTitle: 'هدف جديد', editTitle: 'تغيير الهدف', what: 'ما الذي تريد أن يتحقق', where: 'في أي الأنظمة', when: 'متى', who: 'من المسؤول عنه',
      all: 'كل الأنظمة', services: 'هذه الخدمات', systems: 'هذه الأنظمة', rule: 'الأنظمة التي ينطبق عليها شرط',
      value: 'قيمة الخدمة', anyValue: 'أي قيمة', highMedium: 'عالية أو متوسطة', high: 'عالية', reach: 'الاتصال', anyReach: 'أي اتصال', secret: 'تبقى سرية مدة لا تقل عن', anySecret: 'أي مدة', critical: 'الأنظمة الحرجة فقط', supplier: 'ما كان من مورد فقط',
      month: 'الشهر', year: 'السنة', use: (month) => `اختر ${month}`, planSays: (month, teams) => `تصل إليه الخطة في ${month} إذا عمل عليها ${teams}.`, planNone: 'لا توجد له خطوة في الخطة، فالموعد لك.', planLate: 'لا تصل إليه الخطة في هذا الموعد، فزد فريقا في قسم المعالجة أو اختر شهرا بعده.',
      ownerHelp: 'شخص أو فريق', name: 'الاسم', nameHelp: 'اتركه فارغا ليبقى اسم الهدف أعلاه.', policies: 'السياسات التي يقاس بها', level: 'مستوى المعيار',
      preview: 'ما يشمله هذا الهدف', counts: (violations, systems) => `المفتوح فيه ${violations}، وعدد الأنظمة: ${systems}.`, nothing: 'لا يوجد شيء مفتوح هناك، فيتحقق الهدف فورا.', noSystem: 'لا يوجد نظام ينطبق عليه هذا، فاختر أنظمة أخرى.', noPolicy: 'اختر سياسة واحدة على الأقل.', others: (n) => `وأنظمة أخرى عددها ${n}`,
      submit: 'أضف الهدف', save: 'احفظ الهدف', cancel: 'إلغاء'
    },

    discover: {
      title: (algorithms, systems) => `${algorithms} في ${systems}`, algorithms: (n) => `${n} من الخوارزميات والبروتوكولات والمفاتيح`,
      unread: (count) => `لم يقرأ كاملا: ${count}، فليس هذا كل شيء.`, full: 'قرئت كل الأنظمة كاملة.',
      tab: { systems: 'الأنظمة', cryptography: 'التشفير', findings: 'المشكلات', certificates: 'الشهادات', keystores: 'مخازن المفاتيح', libraries: 'المكتبات', servers: 'الخوادم', gaps: 'ما لم ير' },
      filter: 'ابحث باسم خوارزمية أو ملف', filterLabel: 'بحث', system: 'النظام', allSystems: 'كل الأنظمة', none: 'لا يوجد ما يطابق البحث.', nothing: 'لم يجد الفحص شيئا من هذا.',
      first: (n, all) => `المعروض أول ${n} من ${all}، فابحث لترى غيرها.`,
      col: { system: 'النظام', owner: 'المسؤول', data: 'البيانات', read: 'القراءة', algorithms: 'الخوارزميات', broken: 'يكسرها الحاسوب الكمي', weak: 'ضعيفة اليوم', name: 'الاسم', key: 'المفتاح', signature: 'التوقيع', ends: 'تنتهي', file: 'الملف', format: 'الصيغة', holds: 'فيه', state: 'الحالة', library: 'المكتبة', version: 'الإصدار', server: 'الخادم', agreed: 'ما اتفق عليه', what: 'الناقص' },
      read: { full: 'كاملة', part: 'ناقصة', none: 'لم يقرأ' }, keys: (n) => `مفاتيح خاصة ${n}`, certs: (n) => `شهادات ${n}`, opened: 'فتح', closed: 'لم يفتح', answered: 'رد', silent: 'لم يرد', noOwner: 'لم يسم', gapsNone: 'لا يعرف هذا الفحص شيئا فاته.', gone: 'انتهت'
    },

    assess: {
      title: (n, all, year, systems) => (!n ? `لا شيء مما قرئ هنا يمكن تسجيله اليوم وفتحه في ${year}` : n === all ? `في كل الأنظمة بيانات يمكن تسجيلها اليوم وفتحها في ${year}` : `في ${n} من أصل ${systems} بيانات يمكن تسجيلها اليوم وفتحها في ${year}`),
      titleOne: (year) => `ما يسجل اليوم يمكن فتحه في ${year}`,
      tab: { exposure: 'سنوات الانكشاف', readiness: 'الاستعداد', standard: 'المعيار السعودي', corf: 'إطار CORF' },
      shelf: 'سنوات سرية البيانات', shelfAfter: '', migration: 'سنوات الانتقال', migrationAfter: '', horizon: 'الحاسوب الكمي في', exposure: 'الاتصال',
      reach: { internet: 'متصل بالإنترنت', partner: 'متصل بشبكات الشركاء', internal: 'داخلي فقط', airgapped: 'معزول عن الشبكات' },
      ownYears: (names) => `هذه الأرقام للأنظمة التي ليس لها أرقام خاصة، ويحدد ملف الأنظمة أرقاما خاصة لكل من ${names}.`, quantumYear: 'السنة افتراض للتخطيط وليست توقعا.',
      svg: 'سنوات الانتقال والسرية أمام الحاسوب الكمي', svgMigration: 'الانتقال', svgSecret: 'مدة السرية', svgExposed: 'مكشوف', svgHorizon: 'الحاسوب الكمي', svgToday: 'اليوم',
      exposedOne: 'سنة تبقى فيها بياناتك مكشوفة', exposedMany: 'سنة تبقى فيها بياناتك مكشوفة', marginOne: 'سنة بقيت قبل أن تنكشف بياناتك', marginMany: 'سنة بقيت قبل أن تنكشف بياناتك',
      order: 'بأيها تبدأ', orderText: 'الأعلى قيمة أولا، ثم الأطول انكشافا.', systems: 'كل الأنظمة', systemsText: 'سنوات السرية مع سنوات الانتقال، مطروحا منها ما بقي حتى الحاسوب الكمي.',
      col: { system: 'النظام', service: 'الخدمة', value: 'القيمة', exposed: 'سنوات الانكشاف', secret: 'مدة السرية', move: 'مدة الانتقال', reach: 'الاتصال', risk: 'الخطورة', why: 'لماذا هي مهمة' },
      matrix: 'كل نظام وكل سياسة', matrixText: 'الرقم هو عدد المفتوح، والعلامة تعني أن السياسة متحققة، والخانة الفارغة أن السياسة ليس لها ما تحكم عليه هناك.', met: 'متحققة', notRead: 'لم يقرأ', notHere: 'لا تنطبق', openCell: (n, policy, system) => `المفتوح ${n}، والسياسة: ${policy}، والنظام: ${system}`,
      levelLabel: 'مستوى المعيار', verdict: (level, refused, total, open, accepted) => `عدد ما وجد ${total}، ولا يقبل ${level} من NCS-2:2026 منه ${refused}، ويحتاج ${open} إلى قرار أو مراجعة، ويقبل ${accepted}.`,
      asIs: 'المقبول كما هو', aside: 'ما ورد في الاختبارات أو التعليقات أو الوثائق أو القوائم وحدها ولم يحكم عليه', nothing: 'لا شيء هنا.', toSettle: 'يحتاج إلى قرار',
      readHtml: (page) => `بجانب كل حكم رقم البند، فيمكنك مراجعته في <a href="${page}">نص الهيئة</a>.`, makeGoal: 'اجعله هدفا',
      corfNone: 'يحتاج إطار CORF إلى أنظمة المؤسسة ومسؤوليها ومواعيدها، فافحص ملف أنظمة لتراه.'
    },

    remediate: {
      teams: 'الفرق العاملة', fewer: 'أنقص فريقا', more: 'زد فريقا', starts: 'تبدأ في',
      tab: { timeline: 'المدة', tasks: 'المهام', how: 'طريقة التنفيذ', waves: 'المراحل الخمس' }, csv: 'احفظها جدولا', goal: 'الهدف', allGoals: 'كل الأهداف', noGoalFilter: 'بلا هدف', serves: 'الأهداف التي تخدمها',
      none: 'لا شيء هنا يحتاج إلى تغيير.', legend: 'الخطوات الخمس في النظام الواحد بترتيبها', waves: 'العمل نفسه في خمس مراحل، لمن يخطط بحسب الخوارزمية وليس بحسب النظام.', nothingOpen: 'لا توجد مهمة تطابق.'
    },

    govern: {
      title: (met, all, policies) => (met === all ? 'كل السياسات متحققة' : met ? `تحققت ${policies} من أصل ${all}` : `لم تتحقق أي سياسة من أصل ${all}`),
      tab: { policies: 'السياسات', exceptions: 'الاستثناءات', history: 'السجل', dates: 'المواعيد', pipeline: 'كل أسبوع' },
      policiesText: 'السياسة الموقوفة لا تحسب في أي هدف ولا في أي رقم هنا.', off: 'موقوفة', switch: (policy) => `احسب هذه السياسة: ${policy}`, col: { policy: 'السياسة', asks: 'يطلبها', aside: 'المستثنى', goals: 'الأهداف', state: 'الحالة', count: 'محسوبة' }, met: 'متحققة', notRead: 'لم يقرأ', nothing: 'لا شيء تحكم عليه',
      exceptionsText: 'الاستثناء يترك المخالفة حتى شهر تحدده، ومعه السبب ومن اعتمده، وتعود إلى الحساب بعد ذلك الشهر.', noExceptions: 'لا توجد استثناءات، ويمكنك أن تستثني مخالفة من قائمة المفتوح في أي هدف.', item: 'ما هو', all: 'كل ما تحت هذه السياسة', ended: 'انتهى', unused: 'لم يعد يغطي شيئا', remove: 'احذفه', removed: 'حذف الاستثناء.',
      dialog: 'استثناء', until: 'حتى نهاية', reason: 'لماذا يمكن أن ينتظر', by: 'من اعتمده', whole: 'السياسة كلها في هذا النظام وليس هذا وحده', submit: 'استثنه', cancel: 'إلغاء', needReason: 'اكتب لماذا يمكن أن ينتظر.',
      historyTitle: 'المخالفات المفتوحة في كل فحص', historyText: 'ما لم يمكن قراءته يبقى محسوبا مفتوحا.', historyOne: 'هذا هو الفحص الأول، فاحفظ السجل معه، وأعد الفحص بعد أسبوع، ثم افتحهما هنا.', fresh: (n) => `ظهر منذ الفحص السابق: ${n}.`, noFresh: 'لم يظهر شيء جديد منذ الفحص السابق.', col2: { date: 'الفحص', open: 'المفتوح', change: 'التغير' },
      datesText: 'لا يلزم أي منها شركة في الكويت، لكن الموردين والمدققين يقيسون بها.', planned: 'الخطة',
      pipelineText: 'أمر واحد يفحص كل الأنظمة ويضيف النتيجة إلى السجل ويقيس الأهداف ويوقف البناء إذا فات موعد أحدها.', pipelineSteps: ['شغله مرة بنفسك', 'ثم اجعله يعمل كل يوم أحد', 'وافتح النتيجة هنا'], pipelineNote: 'احفظ estate.json وhistory.json في المستودع، وفي السجل أسماء الخوارزميات وليس فيه أي سطر من الشيفرة.', copy: 'انسخ', copied: 'نسخ',
      level: { discover: 'معرفة ما لديك', today: 'الأمان اليوم', quantum: 'الأمان أمام الحاسوب الكمي', standard: 'المعيار السعودي' }
    }
  }
};

export default UI;
