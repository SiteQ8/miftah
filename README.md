<!-- logo -->
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/about/logo-dark.svg">
    <img src="docs/about/logo.svg" height="84" alt="Miftah">
  </picture>
</p>
<!-- /logo -->

# Miftah

Miftah (**مفتاح**, Arabic for key) lists the cryptography in your code, certificates and live endpoints. It works out which of it a quantum computer would break while your data still has to stay secret, and puts the work that follows in order.

```
npx github:SiteQ8/miftah scan .
```

It needs Node 18 or later and no other package, and nothing leaves your machine. A guide in four steps, a sample report and the console are at [siteq8.github.io/miftah](https://siteq8.github.io/miftah/).

## The sum behind it

Nobody knows in which year a quantum computer will break RSA. Mosca's inequality does without the exact year:

> If the years your data must stay secret plus the years your migration takes are more than the years left until such a machine exists, the migration is late already.

Traffic recorded today can be kept and decrypted later, so waiting for an announcement does not help.

![Ten years of secrecy and five years of migration against a quantum computer in 2033](docs/media/horizon.png)

In this example the data must stay secret for ten years, the migration takes five and a quantum computer exists in 2033. The amber part is the years in which traffic recorded today can be read and still matters. All three numbers are yours to set.

## What it reads

**Code and configuration.** The rules cover MD5, SHA-1, 3DES, DES, RC4, ECB mode, RSA with the length of its key, DH, fixed initialisation vectors, keys left in the code, weak randomness near cryptography, low PBKDF2 counts, old TLS versions and certificate checks that are switched off. Post quantum algorithms are recorded as well. Each language is read in its own spelling:

| Language | For example |
| --- | --- |
| Java | `Cipher.getInstance("DESede/CBC/PKCS5Padding")`, `MessageDigest.getInstance("MD5")`, `KeyPairGenerator` with its size on the next line |
| C# | `SHA1Managed`, `TripleDESCryptoServiceProvider`, `CipherMode.ECB`, a validation callback that returns true |
| Go | `crypto/des`, `des.NewCipher`, `InsecureSkipVerify`, `tls.VersionTLS10`, `math/rand` |
| PHP | `mcrypt_encrypt`, `MCRYPT_3DES`, `MCRYPT_MODE_ECB`, `mt_rand` |
| Ruby | `OpenSSL::Digest::MD5`, `OpenSSL::Cipher.new('DES-EDE3-CBC')` |
| Swift | `CC_MD5`, `kCCAlgorithm3DES`, `kCCOptionECBMode` |

However it is spelled, 3DES is one asset in the inventory.

**Dependencies.** Miftah reads `package.json`, `requirements.txt`, `pyproject.toml`, `go.mod`, `pom.xml`, `build.gradle`, `Gemfile`, `Cargo.toml`, `composer.json` and `*.csproj`. A library that provides cryptography is listed with what it provides and what a quantum computer does to it, and abandoned libraries are marked. There is no CVE feed and nothing is fetched.

**Certificates.** The signature algorithm, the type, size and curve of the public key, and the days left.

**Live endpoints.** TLS is tried once for each version from 1.0 to 1.3, to record the cipher suite, the key exchange group and the chain. From SSH it reads the algorithms the server offers, without logging in, and says whether a post quantum key exchange is among them. Only the hosts you name are contacted.

Every algorithm gets two verdicts, one for today and one against a quantum computer. SHA-256 is strong today and weakened later. For RSA the verdict of today follows the length of the key: broken below 2048 bits, acceptable from there on and strong from 3072. Against a quantum computer the length does not help.

### Tests, lists and comments

The name of an algorithm in a file does not mean it is in use. A list of weak ciphers, a test that checks the list, a comment, a pattern that looks for algorithms and a file called `vulnerable_config.env` are recognised and given a lower severity. They are not dropped, because a real key in a test file is still a real key. A source file that names ten or more algorithms counts as a list of them.

Configuration keeps its full severity, because one cipher string can switch on many weak suites. So does `examples/`, because people copy from examples. Lockfiles are skipped, since they hold a hash for every package.

Whatever else should stay out goes in `.miftahignore`, written like a `.gitignore`:

```
examples/
docs/sample-*
**/testdata/
```

`--strict` turns the lower severities off, and `--no-ignore-file` ignores the file.

## Use

```bash
# Scan a tree, write the inventory and a report
miftah scan . --cbom cbom.json --html report.html

# Fail a build on anything high or worse
miftah scan . --fail-on high

# Look at a certificate
miftah cert /etc/ssl/certs/service.pem

# Look at live endpoints
miftah tls example.com:443
miftah ssh example.com:22

# Put the endpoints into the scan, so one report covers everything
miftah scan . --endpoint example.com:443 --ssh example.com:22

# The report in Arabic
miftah report scan.json --lang ar --html تقرير.html

# The console, from a saved scan
miftah console scan.json --out console.html
```

| Option | Meaning | Default |
| --- | --- | --- |
| `--shelf-life` | Years the data must stay secret | 10 |
| `--migration` | Years the migration will take | 5 |
| `--horizon` | Year a quantum computer that breaks RSA is assumed to exist | 2033 |
| `--exposure` | `internet`, `partner`, `internal` or `airgapped` | internet |
| `--fail-on` | Exit with an error at this severity or worse | none |

`miftah --help` prints the rest.

### Keep the numbers in the repository

A `.miftahrc.json` in the folder you scan holds the assumptions, where the team can see and discuss them:

```json
{
  "profile": {
    "shelfLife": 25,
    "migrationYears": 7,
    "crqcYear": 2035,
    "exposure": "internal"
  },
  "failOn": "high",
  "vendors": "suppliers.txt"
}
```

An option on the command line wins over the file, and every run says where its numbers came from. A file that cannot be read stops the run. `--no-config` leaves it out.

### In a pipeline

On code with some history the check would fail from the first run, so record what is there first:

```bash
npx github:SiteQ8/miftah baseline .
git add .miftah-baseline.json && git commit -m "Accept current cryptography"
```

From then on the build fails only on what is added later:

```bash
miftah scan . --baseline .miftah-baseline.json --fail-on high --sarif miftah.sarif
```

The accepted findings stay in the JSON, the CBOM and the report, and every run says how many the baseline covers and how many of them are fixed. The baseline lists the rule, file and title of each entry, so it can be read in a pull request. It leaves out the line number, so moving code does not disturb it. An accepted certificate is new again when it has less than 90 days left, less than 30, and when it has expired.

```bash
miftah baseline . --prune     # remove the entries that are fixed
```

Files to copy: [GitHub Actions](examples/ci/github-actions.yml), [GitLab CI](examples/ci/gitlab-ci.yml) and [a pre-commit hook](examples/ci/pre-commit.sh). [The guide](https://siteq8.github.io/miftah/start.html) goes through the same steps and says what to do when a result looks wrong.

### Compare two scans

```bash
miftah diff last-quarter.json now.json
```

It lists what was fixed, what is new and which assets got worse. It also says how much of the margin time has taken, because the assumed year comes closer even when no code changes. With `--fail-on` it exits with an error when things got worse. Two versions of Miftah can judge the same code differently, and the [changelog](CHANGELOG.md) says where.

## What it writes

**A CBOM** in CycloneDX 1.6, for the tools that already read your SBOM. Each asset is a `cryptographic-asset` with its OID, its primitive, the NIST security level where there is one, and the file and line it was found on under `evidence.occurrences`. Libraries are components with a package URL. To check the file against the published schema:

```bash
miftah scan . --cbom cbom.json
curl -sO https://raw.githubusercontent.com/CycloneDX/specification/master/schema/bom-1.6.schema.json
# then use any validator for JSON Schema Draft 7
```

**SARIF 2.1.0**, for code scanning in GitHub, GitLab or Azure DevOps. Each result carries a fingerprint, so an alert stays the same alert when the code moves.

**A report** in Markdown or HTML, in English or Arabic, which also prints on A4.

**A console**, one HTML file that works without a server or a network. Drop a scan on it and move the three numbers to see what changes.

![The console with the sample scan](docs/media/console.png)

The console on the website opens with a scan of `examples/sample-estate`, and the files under `docs/sample-*` come from the same scan. The mistakes in it are there on purpose, and every brand, domain and organisation is fictional.

## The order of the work

The findings are sorted into five waves:

| Wave | What | When |
| --- | --- | --- |
| 0 | Fix what is broken today | now |
| 1 | Keep an inventory | months 0 to 6 |
| 2 | Protect traffic in flight | months 3 to 12 |
| 3 | Protect data at rest | months 9 to 24 |
| 4 | Move identity and signing | months 18 to 36 |

MD5 and RC4 are in wave 0, since they are broken without a quantum computer. Traffic comes before signatures, because traffic can be recorded today, while nobody can forge a signature before the machine exists.

## Crypto agility

Fourteen checks ask whether the next migration will be easier than this one. Is the algorithm a setting or part of the code? Does a pipeline write the inventory? Can a change be taken back? Some are answered from the files and the rest need a person, so the score says how many checks it covers. It is kept apart from the risk, because a system can be sound today and still be hard to change.

`--vendors suppliers.txt` adds the suppliers, whose dates decide part of yours:

```
# name | status | target
Acme HSM            | committed | 2027
Regional CA         | asked
Core banking vendor | unknown
```

## Limits

- The year 2033 is an assumption. As a guide, NIST IR 8547 deprecates the algorithms a quantum computer breaks after 2030 and disallows them after 2035.
- The code is read with patterns. An algorithm chosen at run time can be missed, and a name that is not in use can be flagged. An RSA key counts as acceptable when its length does not stand within two lines of the call, and the length of a DH key in code is not read at all.
- The risk comes from the two verdicts, the years above, the number of uses and the exposure. Readiness counts a resistant asset in full and a weakened one at half. Both help to sort the findings and do not replace reading them.

## Development

```bash
git clone https://github.com/SiteQ8/miftah
cd miftah
npm test
```

The endpoint tests start TLS and SSH servers on your machine and make their certificates with openssl. The tests of the console page need jsdom and are skipped without it. `node scripts/build-docs.mjs` writes the website under `docs/` again.

<!-- about -->
## The author and the book

<a href="https://cyberingulf.3li.info/"><img src="docs/about/books-en.webp" width="360" align="right" alt="The two books standing side by side, the English textbook in front and the Arabic reference behind it"></a>

Miftah is by [Ali AlEnezi](https://3li.info), a senior security architect in Kuwait who leads security architecture at one of the largest financial institutions in the country and chairs cybersecurity risk committees in the financial sector in Kuwait and the Arabian Gulf.

Its information is used to update his textbook, [Cybersecurity in the Gulf](https://cyberingulf.3li.info/). When NIST moves a date or approves a new standard, the list of algorithms in the tool changes, and with it the table of deadlines in the post quantum chapter. It adds:

- What a TLS or SSH server offers for exchanging keys, which is the first thing a migration changes (chapter 8, Network and Cloud Security, Residency and Sovereignty)
- Common mistakes with cryptography as they are written in six programming languages, from MD5 to ECB mode (chapter 9, Application Security and Open Banking)
- A finished inventory of a small estate, to hold against the one readers build in the exercises (chapter 13, Post Quantum Migration)
- The years a secret stays exposed, worked out from its lifetime, the length of the migration and the date of the machine (chapter 13, Post Quantum Migration)

The [About page](https://siteq8.github.io/miftah/about/) shows where each of these lands in the book.

<br clear="both">

<div dir="rtl">

## عن الأداة والكتاب

<a href="https://gulfcyber.3li.info/"><img src="docs/about/books-ar.webp" width="360" align="left" alt="الكتابان واقفان جنبا إلى جنب، المرجع العربي في الأمام والكتاب الإنجليزي خلفه"></a>

«مفتاح» أداة لمن يدير أمن الأنظمة، تجرد التشفير المستخدم في الشيفرة والشهادات والخوادم، وتبين ما يكسره الحاسوب الكمي منه وما يحل محله.

الأداة من إعداد [علي العنزي](https://3li.info)، وهو مهندس وقيادي في أمن المعلومات يقود هندسة الأمن في إحدى كبرى المؤسسات المالية في الكويت، ويرأس لجانا لمخاطر الأمن السيبراني في القطاع المالي في الكويت والخليج العربي.

تستخدم معلومات الأداة في تحديث كتابه [«المرجع الخليجي الشامل في الأمن السيبراني»](https://gulfcyber.3li.info/).

إذا غيرت NIST موعدا أو اعتمد معيار جديد تغير فهرس الخوارزميات في الأداة، وتغير معه جدول الخيارات المعتمدة في فصل التشفير.

- جرد تشفيري كامل لبيئة صغيرة، يقابل به القارئ الجرد الذي يعده في تمارين الفصل (الفصل 5، التشفير)
- حساب السنوات التي تنكشف فيها البيانات، من مدة سريتها ومدة الانتقال وموعد الحاسوب الكمي (الفصل 5، التشفير)
- طريقة تبادل المفاتيح التي يعرضها خادم TLS أو SSH، وهي أول ما يتغير في خطة الانتقال (الفصل 7، أمن الشبكات)
- أخطاء التشفير الشائعة كما تكتب في ست لغات برمجة، من MD5 إلى نمط ECB (الفصل 9، أمن التطبيقات والتطوير الآمن)

في [صفحة عن الأداة](https://siteq8.github.io/miftah/about/ar/) موضع كل إضافة من فصول الكتاب.

<br clear="both">

</div>
<!-- /about -->

## Licence

MIT, see [LICENSE](LICENSE).
