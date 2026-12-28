<div dir="rtl">

# <img src="docs/mark.svg" width="34" height="34" alt="" align="absmiddle"> مفتاح

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/flow-ar-phone.webp">
  <img src="docs/flow-ar.gif" width="100%" alt="أربع عشرة ثانية من لوحة النتائج، يختار فيها هدف من القائمة وتحدد له خدمة وشهر فيقاس في الحال، ثم يضاف فريق فتتقدم نهاية الخطة">
</picture>

<sub>بنك من الخيال يختار هدفا من القائمة، فيعرف الفحص ما هو مفتوح فيه ومتى تغلقه الخطة، ثم ينضم فريق ثالث فتتقدم نهاية الانتقال من فبراير 2030 إلى أبريل 2029.</sub>

أي تشفير عندك يكسره الحاسوب الكمي، وبماذا تستبدله، وما الذي تحقق من أهدافك.

**[شرحها](https://siteq8.github.io/miftah/ar/)** | [الدليل](https://siteq8.github.io/miftah/ar/start.html) | [لوحة النتائج](https://siteq8.github.io/miftah/console.html#ar) | [English](README.md)

يقرأ مفتاح الشيفرة والإعدادات والشهادات ومخازن المفاتيح وخوادم TLS وSSH التي تسميها، ويجرد ما فيها من تشفير، ثم يرتب العمل الذي يليه ويجعله أهدافا بمواعيد.

<div dir="ltr">

```bash
npx github:SiteQ8/miftah scan . --lang ar
```

</div>

يكفي Node 18 أو أحدث، ولا يخرج شيء من جهازك، وإذا وضعت <code dir="ltr">MIFTAH_LANG=ar</code> في البيئة صارت العربية لغة كل الأوامر.

## الأهداف

**ما الذي نحميه أولا، ومتى؟** سم الخدمات التي تقوم عليها الجهة وقيمة كل خدمة، ثم اختر من أحد عشر هدفا وحدد ما يشمله الهدف وشهره والمسؤول عنه، ووراء كل هدف سياسات، فإذا لم يجد الفحص ما يخالفها تحقق الهدف، ولا يكتب أحد نسبة بيده.

<div dir="ltr">

```bash
miftah goals estate.json --lang ar --write goals.json
```

</div>

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/goal-ar-phone.webp">
  <img src="docs/readme/goal-ar.webp" width="100%" alt="هدف مرسوم على شكل مفتاح فيه سن لكل سياسة، وتحته رسم للمفتوح في ستة فحوص نزل من سبعة إلى أربعة، ومعه الخط الذي يصل إلى الموعد في أبريل 2028">
</picture>

## الاكتشاف

**أين التشفير عندنا؟** يقرأ مفتاح الشيفرة والإعدادات والمكتبات والشهادات ومخازن المفاتيح والخوادم التي تسميها، ومع كل خوارزمية عدد مواضعها وحالها اليوم وأمام الحاسوب الكمي وما يحل محلها.

هذا الأمر لمشروع واحد:

<div dir="ltr">

```bash
miftah scan . --lang ar
```

</div>

وهذا للجهة كلها:

<div dir="ltr">

```bash
miftah estate estate.json --lang ar
```

</div>

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/discover-ar-phone.webp">
  <img src="docs/readme/discover-ar.webp" width="100%" alt="ما وجده الفحص في عشرة أنظمة، ومنه SHA-1 و3DES وRSA وDH، ومع كل واحدة حالها اليوم وأمام الحاسوب الكمي وخطورتها وعدد مواضعها وبديلها">
</picture>

## التقييم

**أي الأنظمة والبيانات معرض؟** إذا زادت السنوات التي يجب أن تبقى فيها بياناتك سرية مع السنوات التي يحتاج إليها الانتقال على ما بقي قبل الحاسوب الكمي، فقد تأخر الانتقال، لأن ما يسجل اليوم يمكن أن يفتح لاحقا، ولا يعرف أحد السنة بالتحديد، فسنة 2033 هنا افتراض تغيره أنت.

<div dir="ltr">

```bash
miftah estate estate.json --lang ar --brief brief.html
```

</div>

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/years-ar-phone.webp">
  <img src="docs/readme/years-ar.webp" width="100%" alt="سنوات الانكشاف 8.9، وفيها خمس سنوات للانتقال وعشر سنوات للسرية أمام حاسوب كمي في 2033، وتحتها ما يغير الأرقام الثلاثة">
</picture>

<picture>
  <img src="docs/readme/policies-ar.webp" width="100%" alt="جدول لعشرة أنظمة واثنتي عشرة سياسة، فيه علامة حيث تحققت السياسة وعدد المخالفات المفتوحة حيث لم تتحقق">
</picture>

## المعالجة

**ماذا نغير، وبأي ترتيب، ومتى؟** يبدأ العمل بما هو ضعيف اليوم، ثم تبادل المفاتيح، ثم البيانات المحفوظة، ثم التوقيعات، وتراعي الخطة ما لا تستطيع تغييره، مثل عدد الفرق وأشهر التجميد والمورد الذي لم يجهز بعد والنظام الذي ينتظر نظاما آخر.

<div dir="ltr">

```bash
miftah plan estate.json --lang ar --html plan.html --csv plan.csv
```

</div>

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/plan-ar-phone.webp">
  <img src="docs/readme/plan-ar.webp" width="100%" alt="الخطة على الأشهر، وفيها سطر لكل نظام من عشرة أنظمة بخطواته من الجرد إلى التوقيعات، ومعها علامة للموعد المحدد له">
</picture>

## الحوكمة

**هل نتقدم، وكيف نمنع عودة الضعيف؟** أمر واحد يفحص كل الأنظمة من جديد، ويضيف النتيجة إلى السجل، ويقيس الأهداف بالمقارنة معه، ويستطيع أن يعمل كل يوم أحد وأن يوقف البناء إذا تأخر هدف أو أضيف شيء ضعيف.

يقيس هذا الأمر الأهداف من جديد، ويفشل إذا فات موعد أحدها:

<div dir="ltr">

```bash
miftah govern estate.json --lang ar --fail-on late
```

</div>

ويوقف هذا الأمر البناء إذا ظهر ضعف جديد، ويترك ما كان قبله:

<div dir="ltr">

```bash
miftah scan . --baseline .miftah-baseline.json --fail-on high
```

</div>

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/history-ar-phone.webp">
  <img src="docs/readme/history-ar.webp" width="100%" alt="المفتوح في كل فحص من مارس إلى ديسمبر 2026، نزل من 54 إلى 28، ومعه الأرقام نفسها في جدول">
</picture>

## بالتفصيل

<details>
<summary><b>ملف الأهداف والخدمات والاستثناءات</b></summary>
<br>

يقول الهدف ما الذي يجب أن يتحقق، وفي أي الأنظمة، وفي أي شهر، ووراء كل هدف سياسات، والمخالفة هي كل ما يجده الفحص مخالفا لإحداها، فيتحقق الهدف حين لا يبقى منها شيء.

تكتب في ملف الأنظمة الخدمات التي تقوم عليها الجهة وقيمة كل خدمة، ثم الأهداف، ثم ما لا بد أن ينتظر:

<div dir="ltr">

```json
{
  "services": [
    {
      "name": "المدفوعات الفورية",
      "value": "high",
      "systems": ["payments-api", "settlement-link"]
    }
  ],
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
}
```

</div>

ويقترح هذا الأمر أهدافا من الفحص، ولكل هدف شهر تستطيع الخطة أن تلتزم به:

<div dir="ltr">

```bash
miftah goals estate.json --lang ar --write goals.json
```

</div>

ثم يبين هذا الأمر ما تحقق من كل هدف وما بقي مفتوحا فيه:

<div dir="ltr">

```bash
miftah goals estate.json --lang ar --goals goals.json --html goals.html
```

</div>

وهذا يسرد كل الأهداف والسياسات ومن يطلبها:

<div dir="ltr">

```bash
miftah goals list --lang ar
```

</div>

هذا [مثال لصفحة الأهداف](https://siteq8.github.io/miftah/sample-goals-ar.html)، وهذه [الملفات التي خرجت منها](examples/strategy).

</details>

<details>
<summary><b>الأهداف الأحد عشر</b></summary>
<br>

| الهدف | ما الذي يجب أن يتحقق |
| :-- | :-- |
| `know` | كل نظام مقروء وله مسؤول وموعد |
| `suppliers` | تعرف متى يمكن أن ينتقل كل منتج اشتريته |
| `today` | تختفي الخوارزميات المكسورة وإصدارات TLS القديمة والمفاتيح المكتوبة في الملفات ومخازن المفاتيح القديمة |
| `certificates` | تتجدد الشهادات في وقتها، ولا تبقى شهادة يمكن تزويرها صالحة سنوات |
| `traffic` | يستخدم تبادل المفاتيح ML-KEM، فلا يفتح لاحقا ما يسجل بعده |
| `long` | تحصل البيانات الطويلة السرية على تبادل مفاتيح آمن ومفاتيح طولها 256 بتا |
| `signatures` | توقع الشيفرة والوثائق والشهادات بخوارزمية ML-DSA أو غيرها مما يقاوم الحاسوب الكمي |
| `critical` | يغلق كل ما هو مفتوح في الأنظمة الحرجة |
| `nist` | الخروج من RSA والمنحنيات الإهليلجية، فلا تنصح بهما NIST بعد 2030 ولا تسمح بهما بعد 2035 |
| `corf` | يكتمل ما يستطيع الفحص تقديمه من أدلة لضوابط التشفير في إطار بنك الكويت المركزي |
| `ncs2` | لا يرفض المعيار السعودي NCS-2:2026 شيئا مما هو مستخدم في المستوى الذي اخترته |

</details>

<details>
<summary><b>الأهداف كل أسبوع</b></summary>
<br>

<div dir="ltr">

```bash
miftah govern estate.json --lang ar \
  --history history.json --html goals.html --fail-on late
```

</div>

في السجل أسماء الأنظمة والخوارزميات وليس فيه أي سطر من الشيفرة، ويأخذ الخيار <code dir="ltr">--fail-on</code> القيمة `late` إذا فات شهر هدف وبقي فيه شيء مفتوح، أو `behind` إذا كان العمل أبطأ مما يطلبه الموعد، أو `new` إذا ظهرت مخالفة لم تكن موجودة، و[هذا الملف](examples/ci/goals.yml) يشغله كل يوم أحد في GitHub Actions.

</details>

<details>
<summary><b>الخطة وما لا تستطيع تغييره</b></summary>
<br>

في ملف الأنظمة تذكر ما لا تستطيع تغييره:

| الحقل | معناه |
| :-- | :-- |
| `plan.teams` | عدد الفرق التي تعمل في وقت واحد |
| `plan.freeze` | أشهر لا يغير فيها شيء، مثل <code dir="ltr">2027-12/2028-01</code> |
| `plan.months` | أشهر العمل لكل نوع من الخطوات |
| `after` | أنظمة يجب أن تنتقل قبل هذا النظام |
| `vendorReady` | الشهر الذي يكون فيه المورد جاهزا |
| `blocked` | سبب أن النظام لا يمكن تغييره الآن |
| `due` | موعد الانتقال |

لا ينتظر إصلاح الضعيف اليوم موردا ولا نظاما آخر، أما أشهر كل خطوة فنقطة بداية وليست قياسا، فضع أرقامك.

</details>

<details>
<summary><b>قياس التقدم بين فحصين</b></summary>
<br>

<div dir="ltr">

```bash
miftah progress january.json june.json --lang ar --html progress.html
```

</div>

يعد التغيير مغلقا حين لا يجده فحص كامل، والنظام الذي لم يقرأ في آخر مرة يبقى ما فيه مفتوحا، والنظام الذي حذف من الملف يذكر باسمه، فلا ترتفع النسبة لأن أحدا لم ينظر.

</details>

<details>
<summary><b>لوحة النتائج</b></summary>
<br>

صفحة واحدة تعمل من غير خادم ولا شبكة، تفتح فيها الفحص ومعه الأهداف والسجل، وتضيف هدفا فتعرف في الحال ما يشمله، وتغير عدد الفرق أو سنوات السرية فترى ما الذي يتحرك، ثم تحفظ الأهداف ليقرأها سطر الأوامر، ولا يخرج منها شيء.

<div dir="ltr">

```bash
miftah govern estate.json --lang ar --json scan.json
miftah console scan.json --lang ar --out console.html
```

</div>

</details>

## حدود الأداة

يقرأ مفتاح الشيفرة بالأنماط فقد تفوته خوارزمية تختار وقت التشغيل، ولا يرى ما في داخل المنتجات المشتراة، وما يكتبه عن ضوابط CORF أو المعيار السعودي دليل يقرؤه المقيم وليس حكما بالالتزام.

## العمل على الأداة

الشرح الكامل للخيارات في [README](README.md) بالإنجليزية، وما تغير في كل إصدار في [CHANGELOG](CHANGELOG.md).

مفتاح من عمل [علي العنزي](https://3li.info)، وهو برخصة MIT.

</div>
