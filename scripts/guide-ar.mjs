// The guide in Arabic. It says what the English one says, in the same order.

export const guideAr = ({ snippet, step, ci }) => ({
  title: 'شغل مفتاح على مشروعك',
  description: 'أربع خطوات إلى جرد للتشفير وفحص في خط البناء لا يفشل إلا إذا أضيف شيء ضعيف.',
  heading: 'شغله على مشروعك',
  lead: 'أربع خطوات، تبدأ بجرد لما عندك من تشفير، ثم فحص في خط البناء لا يفشل إلا إذا أضيف شيء ضعيف.',
  main: `${step(1, 'افحص', `    <p>لا تحتاج إلى تثبيت ولا إعداد، ولا يخرج شيء من جهازك، ويكفي أن يكون عندك Node 18 أو أحدث.</p>
    ${snippet('npx github:SiteQ8/miftah scan . --lang ar')}
    <p>يعرض الفحص ما وجد من تشفير والسنوات التي تبقى فيها بياناتك مكشوفة والأعلى خطورة، ويكتب الخيار <code>--html report.html</code> تقريرا تسلمه لغيرك، ويكتب الخيار <code>--cbom cbom.json</code> جردا بصيغة CycloneDX 1.6 تقرؤه أدوات SBOM التي عندك.</p>
    <p>ضع <code>MIFTAH_LANG=ar</code> في البيئة فتصبح العربية لغة كل الأوامر.</p>`)}

${step(2, 'اقبل الموجود اليوم', `    <p>في المشاريع القديمة يفشل الفحص من أول مرة، ثم يأتي من يحذفه، لذلك سجل الموجود اليوم في خط أساس.</p>
    ${snippet('npx github:SiteQ8/miftah baseline .\ngit add .miftah-baseline.json\ngit commit -m "Accept current cryptography"')}
    <p>بعدها لا يفشل البناء إلا بما يضاف لاحقا، ولا يختفي شيء، فما قبلته يبقى في التقرير وفي الجرد، ويذكر كل فحص كم قبلت وكم أصلح منه.</p>
    <p>في كل مدخل القاعدة والملف والعنوان، ليرى المراجع ما الذي يقبله، وإذا حذفت المدخل عاد البناء إلى الفشل بسببه، ويكتب الخيار <code>--reason</code> سبب القبول.</p>
    <p>لا يدخل رقم السطر في المدخل، فنقل الشيفرة لا يغير شيئا، أما الملف وطول المفتاح فيدخلان، والشهادة المقبولة تعود جديدة إذا بقي لها أقل من 90 يوما ثم أقل من 30 ثم إذا انتهت، ويحذف الأمر <code class="nb">miftah baseline . --prune</code> ما أصلح.</p>`)}

${step(3, 'ضعه في خط البناء', `    <p>انسخ ما يناسبك، وكلها تفحص وفق خط الأساس، ويرسل ملف GitHub النتائج أيضا إلى صفحة فحص الشيفرة.</p>
    <div class="tabs" role="tablist" aria-label="خط البناء">
      <button type="button" role="tab" id="tab-gha" aria-controls="gha" aria-selected="true">GitHub Actions</button>
      <button type="button" role="tab" id="tab-gl" aria-controls="gl" aria-selected="false">GitLab CI</button>
      <button type="button" role="tab" id="tab-pc" aria-controls="pc" aria-selected="false">قبل كل commit</button>
    </div>
    <div id="gha" role="tabpanel" aria-labelledby="tab-gha">${snippet(ci('github-actions.yml'))}</div>
    <div id="gl" role="tabpanel" aria-labelledby="tab-gl" hidden>${snippet(ci('gitlab-ci.yml'))}</div>
    <div id="pc" role="tabpanel" aria-labelledby="tab-pc" hidden>${snippet(ci('pre-commit.sh'))}</div>
    <table>
      <thead><tr><th>رمز الخروج</th><th>معناه</th></tr></thead>
      <tbody>
        <tr><td><code>0</code></td><td>لا جديد عند الدرجة التي حددتها أو أعلى منها</td></tr>
        <tr><td><code>1</code></td><td>ظهر جديد عند درجة <code class="nb">--fail-on</code> أو أعلى منها</td></tr>
        <tr><td><code>2</code></td><td>لم يعمل الفحص، كأن يكون ملف خط الأساس غير موجود</td></tr>
      </tbody>
    </table>`)}

${step(4, 'ضع أرقامك', `    <p>المعتاد عشر سنوات من السرية وخمس سنوات للانتقال وحاسوب كمي في 2033، وهي افتراضات فضع ما يناسبك.</p>
    ${snippet('miftah scan . --shelf-life 25 --migration 7 --horizon 2035 --exposure internal')}
    <table>
      <thead><tr><th>الخيار</th><th>معناه</th></tr></thead>
      <tbody>
        <tr><td><code class="nb">--shelf-life</code></td><td>السنوات التي يجب أن تبقى فيها البيانات سرية، وهي كثيرة في الملفات الطبية والقانونية وتكاد لا تذكر في رمز جلسة.</td></tr>
        <tr><td><code class="nb">--migration</code></td><td>السنوات التي يحتاج إليها الانتقال كله في جهتك.</td></tr>
        <tr><td><code class="nb">--horizon</code></td><td>السنة المفترضة لحاسوب كمي يكسر RSA.</td></tr>
        <tr><td><code class="nb">--exposure</code></td><td>من يصل إلى النظام، والقيم <code>internet</code> و<code>partner</code> و<code>internal</code> و<code>airgapped</code>، والشبكة المغلقة تقلل الخطورة ولا تلغيها.</td></tr>
      </tbody>
    </table>`)}

<section id="estate">
  <h2>اقرأ الجهة كلها</h2>
  <p>سم الأنظمة في ملف واحد، ولكل نظام مجلده أو خوادمه أو فحص محفوظ له، واذكر ما لا يعرفه الفحص، أي المسؤول والبيانات وسنوات سريتها وموعد الانتقال.</p>
  ${snippet('miftah estate estate.json --lang ar --brief brief.html --cbom cbom.json --register assets.csv')}
  <p>الموجز لأصحاب القرار، وفيه الأنظمة المكشوفة ومدة انكشافها وما يحتاج إلى قرار والخطة بمواعيدها وما لم يره الفحص، وفي آخره ما يقدمه الفحص لضوابط التشفير والحوسبة الكمية في إطار CORF الصادر عن بنك الكويت المركزي.</p>
  <p>هذا <a href="../sample-brief-ar.html">مثال للموجز</a>، وهذا <a href="https://github.com/SiteQ8/miftah/tree/main/examples/estate">الملف الذي خرج منه</a>.</p>
</section>

<section id="plan">
  <h2>خطط للانتقال وفق ما لا تستطيع تغييره</h2>
  <p>أضف إلى الملف نفسه عدد الفرق، والأشهر التي يمنع فيها التغيير، وموعد جاهزية المورد، والنظام الذي ينتظر غيره، والنظام الذي لا يمكن تغييره.</p>
  ${snippet('miftah plan estate.json --lang ar --html plan.html --csv plan.csv')}
  <p>في الخطة ما تبدأ به الآن، وكل خطوة بشهرها وما يتغير فيها وسبب تأخرها، وما الذي يتأخر عن موعده، وما يغيره فريق آخر، وكيف ينفذ كل تغيير وكيف تتأكد منه، أما الجدول فتفتحه في أداة متابعة العمل.</p>
  <p>هذا <a href="../sample-plan-ar.html">مثال للخطة</a>.</p>
</section>

<section id="progress">
  <h2>قس ما أنجز</h2>
  <p>احفظ كل فحص بالخيار <code>--json</code>، ثم أعط الأمر فحصين أو أكثر.</p>
  ${snippet('miftah progress january.json june.json --lang ar --html progress.html')}
  <p>يبين الأمر ما أغلق وما بقي في كل نظام، ومتى ينتهي الباقي بهذه السرعة، وما تأخر عن الخطة كما كانت عند أول فحص، والنظام الذي لم يقرأ في آخر مرة لا يحسب منجزا، ويفشل البناء مع <code class="nb">--fail-on behind</code> إذا تأخر العمل عن الخطة.</p>
  <p>هذا <a href="../sample-progress-ar.html">مثال للتقدم</a>.</p>
</section>

<section id="ncs2">
  <h2>احكم عليه بالمعيار السعودي</h2>
  <p>أصدرت الهيئة الوطنية للأمن السيبراني في السعودية المعايير الوطنية للتشفير NCS-2:2026 في ديسمبر 2026 بمستويين، وتختار كل جهة مستواها بحسب طبيعة بياناتها وحساسيتها.</p>
  ${snippet('miftah scan . --standard ncs2 --level moderate --lang ar --html report.html --register assets.csv')}
  <p>يذكر التقرير ما لا يقبله المستوى ورقم البند وما يقبله بدلا منه، وتتبع البدائل في بقية التقرير المستوى نفسه، ويفشل البناء مع <code class="nb">--fail-on standard</code> إذا رفض المعيار شيئا.</p>
  <p>السجل جدول لأصول التشفير يملأ الفحص منه ما يعرفه، ويبقى المسؤول والبيانات والمورد والموعد لمن يعرف الأنظمة، وإذا كانت مؤسستك تحت إشراف البنك المركزي السعودي ففي التقرير أيضا ما يطلبه تعميمه عن الحوسبة الكمية ومواعيده.</p>
  <p>هذا <a href="../sample-ncs2-ar.html">مثال للتقرير</a> وهذا <a href="../sample-register-ar.csv">مثال للسجل</a>.</p>
</section>

<section id="wrong">
  <h2>إذا بدت النتيجة خاطئة</h2>
  <div class="answers">
    <div>
      <h3>وجد أكثر من ألف مشكلة</h3>
      <p>انظر في المسارات أولا، فالسبب المعتاد شيفرة منسوخة خارج المجلدات المألوفة، ويتركها الخيار <code>--exclude</code> أو سطر في <code>.miftahignore</code>.</p>
    </div>
    <div>
      <h3>ذكر قائمتنا بالخوارزميات الضعيفة</h3>
      <p>يعرف مفتاح هذه القوائم والاختبارات فيقلل خطورتها ولا يحذفها، لأن المفتاح الحقيقي في ملف اختبار مفتاح حقيقي، ويوقف الخيار <code>--strict</code> هذا التخفيف.</p>
    </div>
    <div>
      <h3>ذكر قيمة للتمثيل فقط</h3>
      <p>لا يذكر قيما مثل <code>your-app-password</code>، فإذا مرت غيرها فاقبلها في خط الأساس وافتح بلاغا فيه السطر.</p>
    </div>
    <div>
      <h3>لم يجد شيئا</h3>
      <p>انظر في عدد الملفات المقروءة، فإذا كان صفرا فقد تكون الشيفرة بلغة لا يقرؤها مفتاح، وهذا أيضا يستحق بلاغا.</p>
    </div>
    <div>
      <h3>فشل البناء ولا نستطيع الإصلاح اليوم</h3>
      <p>شغل <code>miftah baseline .</code> واحفظ الملف، فيبقى المدخل ظاهرا لمن يراجعه لاحقا، أما الفحص المحذوف فلا يراه أحد.</p>
    </div>
  </div>
</section>`
});
