// The guide in Arabic. It says what scripts/guide-en.mjs says, in the same order.

const SITE = 'https://github.com/SiteQ8/miftah/tree/main/examples';

export const guideAr = ({ group, step, part, command, commands, file, ci, tabs }) => ({
  title: 'شغل مفتاح على مشروعك',
  description: 'أربع خطوات للمشروع الواحد، ثم أهداف وخطة وفحص كل أسبوع للجهة كلها.',
  heading: 'شغله على مشروعك',
  lead: 'أربع خطوات للمشروع الواحد تعطيك جردا لما فيه من تشفير وفحصا في خط البناء لا يفشل إلا إذا أضيف شيء ضعيف، وما بعدها للجهة كلها بأهدافها وخطتها وفحصها كل أسبوع.',
  main: [
    group('مشروع واحد'),

    step(1, 'افحص', `<p>لا تحتاج إلى تثبيت ولا إعداد، ولا يخرج شيء من جهازك، ويكفي أن يكون عندك Node 18 أو أحدث.</p>
${command('npx github:SiteQ8/miftah scan . --lang ar')}
<p>يعرض الفحص ما وجد من تشفير والسنوات التي تبقى فيها بياناتك مكشوفة والأعلى خطورة، ويكتب الخيار <code>--html report.html</code> تقريرا تسلمه لغيرك، ويكتب الخيار <code>--cbom cbom.json</code> جردا بصيغة CycloneDX 1.6 تقرؤه أدوات SBOM التي عندك.</p>
<p>ضع <code>MIFTAH_LANG=ar</code> في البيئة فتصبح العربية لغة كل الأوامر، وهذا <a href="../sample-report-ar.html">مثال للتقرير</a>.</p>`),

    step(2, 'اقبل الموجود اليوم', `<p>في المشاريع القديمة يفشل الفحص من أول مرة، ثم يأتي من يحذفه، لذلك سجل الموجود اليوم في خط أساس.</p>
${commands('npx github:SiteQ8/miftah baseline .\ngit add .miftah-baseline.json\ngit commit -m "Accept current cryptography"')}
<p>بعدها لا يفشل البناء إلا بما يضاف لاحقا، ولا يختفي شيء، فما قبلته يبقى في التقرير وفي الجرد، ويذكر كل فحص كم قبلت وكم أصلح منه.</p>
<p>في كل مدخل القاعدة والملف والعنوان، ليرى المراجع ما الذي يقبله، وإذا حذفت المدخل عاد البناء إلى الفشل بسببه، ويكتب الخيار <code>--reason</code> سبب القبول.</p>
<p>لا يدخل رقم السطر في المدخل، فنقل الشيفرة لا يغير شيئا، أما الملف وطول المفتاح فيدخلان، والشهادة المقبولة تعود جديدة إذا بقي لها أقل من 90 يوما ثم أقل من 30 ثم إذا انتهت، ويحذف الأمر <code>miftah baseline . --prune</code> ما أصلح.</p>`),

    step(3, 'ضعه في خط البناء', `<p>انسخ ما يناسبك، وكلها تفحص وفق خط الأساس، ويرسل ملف GitHub النتائج أيضا إلى صفحة فحص الشيفرة.</p>
${tabs('خط البناء', [
    { id: 'gha', name: 'GitHub Actions', text: ci('github-actions.yml') },
    { id: 'gl', name: 'GitLab CI', text: ci('gitlab-ci.yml') },
    { id: 'pc', name: 'قبل كل commit', text: ci('pre-commit.sh') }
  ])}
<table>
<thead><tr><th scope="col">رمز الخروج</th><th scope="col">معناه</th></tr></thead>
<tbody>
<tr><th scope="row"><code>0</code></th><td>لا جديد عند الدرجة التي حددتها أو أعلى منها</td></tr>
<tr><th scope="row"><code>1</code></th><td>ظهر جديد عند درجة <code>--fail-on</code> أو أعلى منها</td></tr>
<tr><th scope="row"><code>2</code></th><td>لم يعمل الفحص، كأن يكون ملف خط الأساس غير موجود</td></tr>
</tbody>
</table>`),

    step(4, 'ضع أرقامك', `<p>المعتاد عشر سنوات من السرية وخمس سنوات للانتقال وحاسوب كمي في 2033، وهي افتراضات فضع ما يناسبك.</p>
${command('miftah scan .', '--shelf-life 25', '--migration 7', '--horizon 2035', '--exposure internal')}
<table>
<thead><tr><th scope="col">الخيار</th><th scope="col">معناه</th></tr></thead>
<tbody>
<tr><th scope="row"><code>--shelf-life</code></th><td>السنوات التي يجب أن تبقى فيها البيانات سرية، وهي كثيرة في الملفات الطبية والقانونية وتكاد لا تذكر في رمز جلسة.</td></tr>
<tr><th scope="row"><code>--migration</code></th><td>السنوات التي يحتاج إليها الانتقال كله في جهتك.</td></tr>
<tr><th scope="row"><code>--horizon</code></th><td>السنة المفترضة لحاسوب كمي يكسر RSA.</td></tr>
<tr><th scope="row"><code>--exposure</code></th><td>من يصل إلى النظام، والقيم <code>internet</code> و<code>partner</code> و<code>internal</code> و<code>airgapped</code>، والشبكة المغلقة تقلل الخطورة ولا تلغيها.</td></tr>
</tbody>
</table>`),

    group('الجهة كلها'),

    part('estate', 'اقرأ الجهة كلها', `<p>سم الأنظمة في ملف واحد، ولكل نظام مجلده أو خوادمه أو فحص محفوظ له، واذكر ما لا يعرفه الفحص، أي المسؤول والبيانات وسنوات سريتها وموعد الانتقال.</p>
${command('miftah estate estate.json', '--lang ar', '--brief brief.html', '--cbom cbom.json', '--register assets.csv')}
<p>الموجز لأصحاب القرار، وفيه الأنظمة المكشوفة ومدة انكشافها وما يحتاج إلى قرار والخطة بمواعيدها وما لم يره الفحص، وفي آخره ما يقدمه الفحص لضوابط التشفير والحوسبة الكمية في إطار CORF الصادر عن بنك الكويت المركزي.</p>
<p>هذا <a href="../sample-brief-ar.html">مثال للموجز</a>، وهذه <a href="${SITE}/strategy">الملفات التي خرج منها</a>.</p>`),

    part('goals', 'اجعل الانتقال أهدافا', `<p>لكل هدف شهر يحين فيه، وخدمات أو أنظمة يشملها، وسياسات يقاس بها، والمخالفة هي كل ما يجده الفحص مخالفا لإحدى هذه السياسات، فيتحقق الهدف حين لا يبقى منها شيء، لذلك اكتب أولا في ملف الأنظمة الخدمات التي تقوم عليها الجهة وقيمة كل خدمة.</p>
${file(`"services": [
  {
    "name": "المدفوعات الفورية",
    "value": "high",
    "why": "ينتقل المال فورا ولا يمكن استرجاعه",
    "systems": ["payments-api", "settlement-link"]
  }
]`)}
<p>ثم دع الفحص يقترح الأهداف الأولى من قائمة فيها أحد عشر هدفا، ولكل هدف شهر تستطيع الخطة أن تلتزم به.</p>
${command('miftah goals estate.json', '--lang ar', '--write goals.json')}
<p>خذ ما يناسبك وغير الباقي، وهذا هدف واحد واستثناء واحد من ملف كهذا:</p>
${file(`{
  "goals": [
    {
      "template": "traffic",
      "scope": { "value": "high" },
      "target": "2028-04",
      "owner": "مدير القنوات الرقمية"
    }
  ],
  "exceptions": [
    {
      "policy": "tls",
      "system": "old-terminals",
      "until": "2027-09",
      "reason": "تستبدل الأجهزة في سبتمبر 2027"
    }
  ]
}`)}
<table>
<thead><tr><th scope="col">الحقل</th><th scope="col">معناه</th></tr></thead>
<tbody>
<tr><th scope="row"><code>template</code></th><td>الهدف من القائمة، ويعرض الأمر <code>miftah goals list</code> الأهداف كلها ومعها سياسات كل هدف ومن يطلبها.</td></tr>
<tr><th scope="row"><code>scope</code></th><td>ما يشمله الهدف، ويحدد بواحد أو أكثر من <code>services</code> و<code>systems</code> و<code>value</code> و<code>critical</code> و<code>exposure</code> و<code>shelfLife</code> و<code>supplier</code>، وإذا تركته أخذ الهدف نطاقه المعتاد.</td></tr>
<tr><th scope="row"><code>target</code></th><td>الشهر الذي يحين فيه الهدف.</td></tr>
<tr><th scope="row"><code>exceptions</code></th><td>ما لا بد أن ينتظر، ومعه السبب والشهر الذي ينتهي فيه الاستثناء، ثم يعود بعد ذلك الشهر إلى الحساب.</td></tr>
</tbody>
</table>
<p>قس الأهداف متى شئت، ففي الصفحة ما تحقق من كل هدف وما بقي مفتوحا فيه ومن المسؤول عنه، أما الجدول فتفتحه في أداة متابعة العمل.</p>
${command('miftah goals estate.json', '--lang ar', '--goals goals.json', '--html goals.html', '--csv open.csv')}
<p>هذا <a href="../sample-goals-ar.html">مثال لصفحة الأهداف</a>، وهذه <a href="${SITE}/strategy">الملفات التي خرجت منها</a>.</p>`),

    part('plan', 'خطط للانتقال وفق ما لا تستطيع تغييره', `<p>أضف إلى الملف نفسه عدد الفرق، والأشهر التي يمنع فيها التغيير، وموعد جاهزية المورد، والنظام الذي ينتظر غيره، والنظام الذي لا يمكن تغييره.</p>
${command('miftah plan estate.json', '--lang ar', '--html plan.html', '--csv plan.csv')}
<p>في الخطة ما تبدأ به الآن، وكل خطوة بشهرها وما يتغير فيها وسبب تأخرها، وما الذي يتأخر عن موعده، وما يغيره فريق آخر، وكيف ينفذ كل تغيير وكيف تتأكد منه، أما الجدول فتفتحه في أداة متابعة العمل.</p>
<p>هذا <a href="../sample-plan-ar.html">مثال للخطة</a>.</p>`),

    part('govern', 'راجعه كل أسبوع', `<p>أمر واحد يفحص كل الأنظمة من جديد، ويضيف النتيجة إلى سجل بجانب ملف الأنظمة، ويقيس الأهداف بالمقارنة معه.</p>
${command('miftah govern estate.json', '--lang ar', '--goals goals.json', '--html goals.html', '--fail-on late')}
<table>
<thead><tr><th scope="col">مع <code>--fail-on</code></th><th scope="col">متى يفشل الأمر</th></tr></thead>
<tbody>
<tr><th scope="row"><code>late</code></th><td>فات شهر الهدف وبقي فيه شيء مفتوح</td></tr>
<tr><th scope="row"><code>behind</code></th><td>فات شهر الهدف، أو كان العمل فيه أبطأ مما يطلبه موعده</td></tr>
<tr><th scope="row"><code>new</code></th><td>وجد الفحص مخالفة لم تكن موجودة</td></tr>
</tbody>
</table>
<p>اجعله يعمل في موعد ثابت، فهذا الملف لخدمة GitHub يعمل كل يوم أحد، ويحفظ السجل في المستودع ليقارن به الفحص التالي.</p>
${file(ci('goals.yml'))}
<p>ما لم يمكن قراءته يبقى محسوبا مفتوحا، وفي السجل أسماء الأنظمة والخوارزميات وليس فيه أي سطر من الشيفرة.</p>
<p>لوحة النتائج تفتح الملفات نفسها، فأفلت فيها الفحص والأهداف والسجل، أو اجعلها في صفحة خاصة بها:</p>
${commands(`miftah govern estate.json \\
  --goals goals.json \\
  --json scan.json
miftah console scan.json \\
  --lang ar \\
  --goals goals.json \\
  --history miftah-history.json \\
  --out console.html`)}`),

    part('progress', 'قس ما أنجز', `<p>احفظ كل فحص بالخيار <code>--json</code>، ثم أعط الأمر فحصين أو أكثر.</p>
${command('miftah progress january.json june.json', '--lang ar', '--html progress.html')}
<p>يبين الأمر ما أغلق وما بقي في كل نظام، ومتى ينتهي الباقي بهذه السرعة، وما تأخر عن الخطة كما كانت عند أول فحص، والنظام الذي لم يقرأ في آخر مرة لا يحسب منجزا، ويفشل البناء مع <code>--fail-on behind</code> إذا تأخر العمل عن الخطة.</p>
<p>هذا <a href="../sample-progress-ar.html">مثال للتقدم</a>.</p>`),

    group('المزيد'),

    part('ncs2', 'احكم عليه بالمعيار السعودي', `<p>أصدرت الهيئة الوطنية للأمن السيبراني في السعودية المعايير الوطنية للتشفير <bdi class="nb">NCS-2:2026</bdi> في ديسمبر 2026 بمستويين، وتختار كل جهة مستواها بحسب طبيعة بياناتها وحساسيتها.</p>
${command('miftah scan . --standard ncs2', '--level moderate', '--lang ar', '--html report.html', '--register assets.csv')}
<p>يذكر التقرير ما لا يقبله المستوى ورقم البند وما يقبله بدلا منه، وتتبع البدائل في بقية التقرير المستوى نفسه، ويفشل البناء مع <code>--fail-on standard</code> إذا رفض المعيار شيئا.</p>
<p>السجل جدول لأصول التشفير يملأ الفحص منه ما يعرفه، ويبقى المسؤول والبيانات والمورد والموعد لمن يعرف الأنظمة، وإذا كانت مؤسستك تحت إشراف البنك المركزي السعودي ففي التقرير أيضا ما يطلبه تعميمه عن الحوسبة الكمية ومواعيده.</p>
<p>هذا <a href="../sample-ncs2-ar.html">مثال للتقرير</a> وهذا <a href="../sample-register-ar.csv">مثال للسجل</a>.</p>`),

    part('wrong', 'إذا بدت النتيجة خاطئة', `<dl class="answers">
<div><dt>وجد أكثر من ألف مشكلة</dt>
<dd>انظر في المسارات أولا، فالسبب المعتاد شيفرة منسوخة خارج المجلدات المألوفة، ويتركها الخيار <code>--exclude</code> أو سطر في <code>.miftahignore</code>.</dd></div>
<div><dt>ذكر قائمتنا بالخوارزميات الضعيفة</dt>
<dd>يعرف مفتاح هذه القوائم والاختبارات فيقلل خطورتها ولا يحذفها، لأن المفتاح الحقيقي في ملف اختبار مفتاح حقيقي، ويوقف الخيار <code>--strict</code> هذا التخفيف.</dd></div>
<div><dt>ذكر قيمة للتمثيل فقط</dt>
<dd>لا يذكر قيما مثل <code>your-app-password</code>، فإذا مرت غيرها فاقبلها في خط الأساس وافتح بلاغا فيه السطر.</dd></div>
<div><dt>لم يجد شيئا</dt>
<dd>انظر في عدد الملفات المقروءة، فإذا كان صفرا فقد تكون الشيفرة بلغة لا يقرؤها مفتاح، وهذا أيضا يستحق بلاغا.</dd></div>
<div><dt>فشل البناء ولا نستطيع الإصلاح اليوم</dt>
<dd>شغل <code>miftah baseline .</code> واحفظ الملف، فيبقى المدخل ظاهرا لمن يراجعه لاحقا، أما الفحص المحذوف فلا يراه أحد.</dd></div>
</dl>`)
  ].filter(Boolean).join('\n\n')
});
