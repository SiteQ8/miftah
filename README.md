# <img src="docs/mark.svg" width="34" height="34" alt="" align="absmiddle"> Miftah

<!-- film -->
<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/flow-en-phone.webp">
  <img src="docs/flow.gif" width="100%" alt="Fourteen seconds of the console: a goal is chosen from a list, given the service it covers and a month, and measured at once, then one more team brings the end of the plan forward">
</picture>

<sub>An invented bank. It takes a goal from the list, that signatures cannot be forged, and the scan knows at once what is open there and when the plan can close it. Then a third team joins, and the end of the move comes forward from February 2030 to April 2029.</sub>

Which of your encryption a quantum computer would break, what replaces it, and how far each goal has come.

**[How it works](https://siteq8.github.io/miftah/)** | [The guide](https://siteq8.github.io/miftah/start.html) | [The console](https://siteq8.github.io/miftah/console.html) | [بالعربية](README.ar.md)
<!-- /film -->

Miftah (**مفتاح**, Arabic for key) reads your code, certificates and live endpoints, lists the cryptography in them, puts the work that follows in order, and turns it into goals with a date.

```bash
npx github:SiteQ8/miftah scan .
```

It needs Node 18 or later and no other package, and nothing leaves your machine. [The console](https://siteq8.github.io/miftah/console.html) opens with the invented bank of the film and of the pictures below, and there is [a sample report](https://siteq8.github.io/miftah/sample-report-en.html).

## Goals

**What do we protect first, and by when?** Name the services your organisation lives on and what each one is worth, then choose from eleven goals. Each has a scope, a month and an owner. Policies stand behind it, and it is done when a scan finds nothing against them any more, so nobody types in a percentage.

```bash
miftah goals estate.json --write goals.json
```

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/goal-en-phone.webp">
  <img src="docs/readme/goal-en.webp" width="100%" alt="A goal drawn as a key with a cut for each policy, and below it a chart of what was open at each of six scans, falling from seven to four, with the line that reaches the target in April 2028">
</picture>

## Discover

**Where do we use cryptography?** Miftah reads code, settings, certificates, keystores and libraries, and the TLS and SSH servers you name. Each algorithm comes with the places it stands in, its verdict today and against a quantum computer, and what replaces it.

```bash
# One project
miftah scan .

# A whole organisation
miftah estate estate.json
```

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/discover-en-phone.webp">
  <img src="docs/readme/discover-en.webp" width="100%" alt="The list of what was found in ten systems: SHA-1, 3DES, an SSH configuration, RSA and DH, each with its verdict today and against a quantum computer, its risk, how often it is used and what replaces it">
</picture>

## Assess

**Which systems and data are at risk?** Nobody knows in which year a quantum computer will break RSA. Mosca's inequality does without the exact year:

> If the years your data must stay secret plus the years your migration takes are more than the years left until such a machine exists, the migration is late already.

Traffic recorded today can be kept and decrypted later, so waiting for an announcement does not help.

```bash
miftah estate estate.json --brief brief.html
```

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/years-en-phone.webp">
  <img src="docs/readme/years-en.webp" width="100%" alt="8.9 years exposed: five years of migration and ten years of secrecy drawn against a quantum computer in 2033, with sliders to change the three numbers">
</picture>

<picture>
  <img src="docs/readme/policies-en.webp" width="100%" alt="A table of ten systems and twelve policies, with a tick where a policy is met and the number of open violations where it is not">
</picture>

## Remediate

**What do we change, in what order and by when?** What is weak today comes first, then the key exchange, stored data and signatures. The plan goes around what you cannot change: how many teams there are, the months when nothing may move, a supplier that is not ready, a system that waits for another.

```bash
miftah plan estate.json --html plan.html --csv plan.csv
```

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/plan-en-phone.webp">
  <img src="docs/readme/plan-en.webp" width="100%" alt="The plan over its months: a line for each of ten systems with its steps from the inventory to the signatures, and a mark for the date each system was given">
</picture>

## Govern

**Are we getting anywhere, and what keeps the weak from coming back?** One command scans every system again, adds the result to the history and measures the goals against it. It can run every Sunday, and it can stop a build when a goal is late or when something weak is added.

```bash
# Measure the goals again
miftah govern estate.json --fail-on late

# Stop a build on what is new, and leave what was there before
miftah scan . --baseline .miftah-baseline.json --fail-on high
```

<picture>
  <source media="(max-width: 600px)" srcset="https://raw.githubusercontent.com/SiteQ8/miftah/main/docs/readme/history-en-phone.webp">
  <img src="docs/readme/history-en.webp" width="100%" alt="What was open at each scan from March to December 2026, falling from 54 to 28, and the same numbers in a table">
</picture>

`--lang ar` puts the screen and all that is written in Arabic, and `MIFTAH_LANG=ar` in the environment does it for every command.

## In detail

<details>
<summary><b>What it reads</b></summary>
<br>

**Code and configuration.** The rules cover MD5, SHA-1, 3DES, DES, RC4, ECB mode, RSA and DH with the length of the key, elliptic curves by name, fixed initialisation vectors, keys left in the code, weak randomness near cryptography, low PBKDF2 counts, old TLS versions and certificate checks that are switched off. Post quantum algorithms are recorded as well, each with its size. What a line switches off, such as `!MD5`, `-SSLv3` or `OP_NO_TLSv1`, is not counted as in use, and a suite is read under both of its names, `ECDHE-RSA-AES256-SHA` and `TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA`. Each language is read in its own spelling:

| Language | For example |
| :-- | :-- |
| Java | `Cipher.getInstance("DESede/CBC/PKCS5Padding")`, `MessageDigest.getInstance("MD5")`, `KeyPairGenerator` with its size on the next line |
| C# | `SHA1Managed`, `TripleDESCryptoServiceProvider`, `CipherMode.ECB`, a validation callback that returns true |
| Go | `crypto/des`, `des.NewCipher`, `InsecureSkipVerify`, `tls.VersionTLS10`, `math/rand` |
| PHP | `mcrypt_encrypt`, `MCRYPT_3DES`, `MCRYPT_MODE_ECB`, `mt_rand` |
| Ruby | `OpenSSL::Digest::MD5`, `OpenSSL::Cipher.new('DES-EDE3-CBC')` |
| Swift | `CC_MD5`, `kCCAlgorithm3DES`, `kCCOptionECBMode` |
| nginx, Apache, OpenSSL and SSH | the suites, the groups and the algorithms a server allows, such as `ssl_ecdh_curve` and `KexAlgorithms` |

However it is spelled, 3DES is one asset in the inventory.

**Dependencies.** Miftah reads `package.json`, `requirements.txt`, `pyproject.toml`, `go.mod`, `pom.xml`, `build.gradle`, `Gemfile`, `Cargo.toml`, `composer.json` and `*.csproj`. A library that provides cryptography is listed with what it provides and what a quantum computer does to it, and abandoned libraries are marked. There is no CVE feed and nothing is fetched.

**Certificates.** The signature algorithm, the type, size and curve of the public key, and the days left. PEM and DER are both read.

**Keystores.** JKS, JCEKS and PKCS#12, the `.jks`, `.keystore`, `.p12` and `.pfx` files. The certificates in a Java keystore are read without a password. Those in a PKCS#12 file are usually encrypted, so put the passwords in `MIFTAH_STORE_PASSWORD`, one on each line. The report also says how the store itself is protected, such as 3DES or RC2 with 40 bits. A store that could not be read in full is reported and never passed over, and private keys are counted and not opened.

**Live endpoints.** TLS is tried once for each version from 1.0 to 1.3, to record the cipher suite, the key exchange group and the chain. From SSH it reads the algorithms the server offers, without logging in, and says whether a post quantum key exchange is among them. Only the hosts you name are contacted.

Every algorithm gets two verdicts, one for today and one against a quantum computer. SHA-256 is strong today and weakened later. For RSA the verdict of today follows the length of the key: broken below 2048 bits, acceptable from there on and strong from 3072. Against a quantum computer the length does not help.

</details>

<details>
<summary><b>Tests, lists and comments</b></summary>
<br>

The name of an algorithm in a file does not mean it is in use. A list of weak ciphers, a test that checks the list, a comment, a pattern that looks for algorithms and a file called `vulnerable_config.env` are recognised and given a lower severity. They are not dropped, because a real key in a test file is still a real key. A source file that names ten or more algorithms counts as a list of them.

Configuration keeps its full severity, because one cipher string can switch on many weak suites. So does `examples/`, because people copy from examples. Lockfiles are skipped, since they hold a hash for every package.

Whatever else should stay out goes in `.miftahignore`, written like a `.gitignore`:

```
examples/
docs/sample-*
**/testdata/
```

`--strict` turns the lower severities off, and `--no-ignore-file` ignores the file.

</details>

<details>
<summary><b>Commands and options</b></summary>
<br>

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
| :-- | :-- | :-- |
| `--shelf-life` | Years the data must stay secret | 10 |
| `--migration` | Years the migration will take | 5 |
| `--horizon` | Year a quantum computer that breaks RSA is assumed to exist | 2033 |
| `--exposure` | `internet`, `partner`, `internal` or `airgapped` | internet |
| `--fail-on` | Exit with an error at this severity or worse | none |
| `--standard` | `ncs2` judges the scan by the Saudi standard NCS-2:2026 | none |
| `--level` | The level of that standard, `moderate` or `advanced` | moderate |
| `--register` | Write a register of the cryptographic assets as CSV | none |

`miftah --help` prints the rest.

</details>

<details>
<summary><b>A whole organisation in one file</b></summary>
<br>

One file names the systems and says what a scan cannot know:

```json
{
  "organisation": "Sample Bank",
  "profile": { "migrationYears": 5, "crqcYear": 2033 },
  "systems": [
    {
      "name": "payments-api",
      "path": "../payments-api",
      "endpoints": ["payments.example:443"],
      "ssh": ["payments.example:22"],
      "owner": "Payments team",
      "data": "Payment instructions",
      "critical": true,
      "shelfLife": 10,
      "exposure": "partner",
      "due": "2028-06"
    },
    { "name": "card-switch", "scan": "card-switch.json", "supplier": "Example Cards Co" }
  ]
}
```

```bash
miftah estate estate.json --brief brief.html --cbom cbom.json --register assets.csv
```

Each system takes a `path`, `certs`, `endpoints`, `ssh`, or a `scan` saved earlier, so a team can scan its own system and send only the result. The years of secrecy, the years of migration and the exposure can differ from one system to the next. A misspelt key stops the run, because passing over it would drop a system or an owner without a word.

The result is one scan, so the CBOM, the register, the report and the console work on it as they are, and the register comes with the owner, the data, the supplier and the date already filled in. Without a file, `miftah estate service-a service-b other.json` joins folders and saved scans.

`--brief` writes the page for the people who decide, in English or Arabic: which systems are exposed and for how long, what needs a decision, the plan with its dates, how far the move has come, and what the scan did not see. A system counts as exposed when its years of secrecy and migration together pass the assumed year and something that keeps data secret in it can be broken. A signature alone does not count, since recording it today opens nothing.

The brief ends with a table for a [CORF](https://www.cbk.gov.kw/en/images/corf-170113_v10_tcm10-170113.pdf) assessor. The framework of the Central Bank of Kuwait asks for a quantum readiness strategy in control 7.1.4.3 and for a periodic assessment in 7.1.4.2, and the table says for these and eight more what the scan gives and what has to come from a person. It never says that a control is met.

Samples: [the brief](https://siteq8.github.io/miftah/sample-brief-en.html), [the brief in Arabic](https://siteq8.github.io/miftah/sample-brief-ar.html) and [the bank behind them](examples/strategy). [A smaller estate](examples/estate) of four systems is there to start from.

</details>

<details>
<summary><b>Goals, services and exceptions</b></summary>
<br>

A goal says what has to be true, in which systems and by which month. Behind it stand policies, and a violation is anything the scan finds against one of them. The goal is done when none is left, so nobody types in a percentage.

The same file says what the organisation lives on and what each service is worth, and a system takes the value of the best service it carries:

```json
{
  "services": [
    {
      "name": "Instant payments",
      "value": "high",
      "why": "Money moves at once and cannot be called back",
      "owner": "Head of payments",
      "systems": ["payments-api", "settlement-link"]
    }
  ],
  "goals": [
    {
      "template": "today",
      "scope": { "services": ["Instant payments"] },
      "target": "2027-03",
      "owner": "Security operations"
    },
    {
      "template": "traffic",
      "scope": { "value": "high" },
      "target": "2028-04",
      "owner": "Head of digital channels"
    }
  ],
  "exceptions": [
    {
      "policy": "tls",
      "system": "old-terminals",
      "until": "2027-09",
      "reason": "The terminals are replaced in September 2027"
    }
  ]
}
```

```bash
# Goals that the scan suggests, each with a month the plan can keep
miftah goals estate.json --write goals.json

# How far each one is, and what is open in it
miftah goals estate.json --goals goals.json --html goals.html

# Every goal and every policy, and who asks for it
miftah goals list
```

| Goal | What has to be true |
| :-- | :-- |
| `know` | Every system is read, has an owner and has a date |
| `suppliers` | You know when each product you bought can move |
| `today` | Broken algorithms, old TLS, keys in files and old keystores are gone |
| `certificates` | Certificates renew in time, and none that can be forged stays valid for years |
| `traffic` | Keys are exchanged with ML-KEM, so what is recorded from then on cannot be opened later |
| `long` | Data with many years of secrecy has a safe key exchange and 256 bit keys |
| `signatures` | Code, documents and certificates are signed with ML-DSA or another post quantum algorithm |
| `critical` | Nothing is open in the critical systems |
| `nist` | RSA and elliptic curves are out of use, which NIST deprecates after 2030 and disallows after 2035 |
| `corf` | The evidence that a scan can give for the cryptography controls of CORF is complete |
| `ncs2` | Nothing in use is refused by NCS-2:2026 at the level you chose |

`scope` takes one or more of `services`, `systems`, `value`, `critical`, `exposure`, `shelfLife` and `supplier`, and a goal without it has its usual scope. In place of a `template` a goal can have a `name` and `policies` of its own.

A goal is on track, behind or late by what was resolved so far, held against a straight line from the month it was set to its target. In its first month there is no pace to go by yet. What a later scan finds is added to the total, and what could not be read stays open. An exception needs a reason and a month in which it ends, and after that month the violation counts again.

Samples: [the goals](https://siteq8.github.io/miftah/sample-goals-en.html), [the goals in Arabic](https://siteq8.github.io/miftah/sample-goals-ar.html) and [the bank behind them](examples/strategy).

</details>

<details>
<summary><b>The plan, and what you cannot change</b></summary>
<br>

A plan has to live with what an organisation cannot change. The estate file holds that too:

```json
{
  "plan": {
    "start": "2027-01",
    "teams": 2,
    "freeze": ["2027-12/2028-01"],
    "months": { "keys": 4 }
  },
  "systems": [
    { "name": "gateway", "path": "gateway", "due": "2028-06" },
    { "name": "payments", "path": "payments", "after": ["gateway"] },
    { "name": "archive", "path": "archive", "vendorReady": "2028-03" },
    { "name": "old-terminal", "path": "terminal", "blocked": "The maker is gone" }
  ]
}
```

```bash
miftah plan estate.json --html plan.html --csv plan.csv
```

| Key | Meaning |
| :-- | :-- |
| `plan.teams` | Teams that work at the same time, 1 when it is not given. `--teams` tries another number |
| `plan.freeze`, or `freeze` in a system | Months when nothing may change. Work that has begun stands still |
| `plan.months`, or `months` in a system | Months of work for `find`, `weak`, `keys`, `rest` or `signatures` |
| `after` | Systems that move before this one |
| `vendorReady` | The month the supplier is ready |
| `blocked` | Why the system cannot move. It leaves the schedule and gets a list of what to do until then |
| `due` | The date to meet |

The plan has the steps to start with, every step with its months and the reason it does not come sooner, each system against its date, what one team more would change, and how each change is made and checked. It also holds the plan against the dates of [NIST IR 8547](https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf) and of the [NCSC](https://www.ncsc.gov.uk/guidance/pqc-migration-timelines) in the United Kingdom.

One system does one step at a time, in this order: the inventory, what is weak today, the key exchange, stored data, signatures. What is weak today waits for no supplier and no other system. The months are a starting point and not a measurement: 1, 2, 3, 3 and 6, with 1 more where there are over 20 places. A system that was not read is named, because its work is not in the plan. `--fail-on late` fails when a date is missed or a system was not read. A saved scan of one project works too.

</details>

<details>
<summary><b>The progress between two scans</b></summary>
<br>

```bash
miftah estate estate.json --json january.json
miftah estate estate.json --json june.json
miftah progress january.json june.json --html progress.html
```

It counts one change for each algorithm, protocol or certificate type in a system, and a change is closed when a full scan no longer finds it. What is found later is added to the total. The rest is held against the plan as it stood at the first scan, so nobody moves the goal afterwards.

A number can also go down because nobody looked. What was open in a system stays open when the last scan could not read it, and a system that left the estate file is named. `--fail-on behind` fails when a step that should be finished is open.

</details>

<details>
<summary><b>The goals every week</b></summary>
<br>

```bash
miftah govern estate.json --history history.json --html goals.html --fail-on late
```

One command scans every system again, adds the result to the history and measures the goals against it. The history holds the names of systems and algorithms and no line of code, so it can live in the repository. It keeps every scan of the last three months and one for each month before that.

`--fail-on` takes `late`, when the month of a goal has passed and something in it is open, `behind`, when a goal is late or slower than its month asks for, or `new`, when a scan finds a violation that was not there before.

[This workflow](examples/ci/goals.yml) does it every Sunday in GitHub Actions and keeps the history. The console opens the same files:

```bash
miftah govern estate.json --json scan.json
miftah console scan.json --history miftah-history.json --out console.html
```

</details>

<details>
<summary><b>The Saudi standard NCS-2:2026</b></summary>
<br>

The National Cybersecurity Authority of Saudi Arabia published [NCS-2:2026](https://nca.gov.sa/en/regulatory-documents/frameworks-and-standard-list/ncs/) in December 2026. It has two levels, and each entity picks its own by the nature and the sensitivity of its data.

```bash
miftah scan . --standard ncs2 --level advanced --html report.html --register assets.csv
```

The report then says, for each thing it found, whether the level accepts it, in which section that stands and what is accepted in its place. Some answers surprise people:

| Name | MODERATE | ADVANCED | Section |
| :-- | :-- | :-- | :-- |
| `X25519MLKEM768`, the usual hybrid group of TLS | no | no | 2-5-2 |
| `SecP384r1MLKEM1024` | yes | yes | 2-5-2 |
| P-256 and Curve25519 | no | no | 2-4-3 |
| RSA of 3072 bits or more | beside a post quantum algorithm | no | 2-4-1 |
| `ssh-ed25519` | no | no | 4-5-2 |
| `mlkem768x25519-sha256` in SSH | yes | no | 4-5-3 |
| AES-128 | yes | no | 2-2-1 |
| SHA-256 | yes | no | 2-3-1 |
| bcrypt | no | no | 3-5 |

The standard lists no groups for TLS, so the first two rows follow from its rule that a hybrid needs an accepted classical half. SSH has a list of its own.

With the option on, the replacements in the whole report follow the level, so the plan never recommends what the standard refuses. `--fail-on standard` fails a build when something is refused, and with a baseline only when that something is new. The scan cannot see how long a key stays in use, how IPsec or Wi-Fi is set up, or what a supplier built in, and the report lists those for a person to check.

If the Saudi Central Bank supervises your institution, the same report sets out the four measures of its circular 482021280 on quantum computing. Two have a date: identifying and classifying the cryptographic assets by 31 December 2026, and the risk assessment by 31 March 2027. The register is where the first one starts. The scan fills what it knows, and the owner, the data, the supplier and the date of the move stay empty for the people who know the systems.

Samples: [the report](https://siteq8.github.io/miftah/sample-ncs2-en.html), [the report in Arabic](https://siteq8.github.io/miftah/sample-ncs2-ar.html) and [the register](https://siteq8.github.io/miftah/sample-register-en.csv).

</details>

<details>
<summary><b>Numbers kept in the repository</b></summary>
<br>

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
  "vendors": "suppliers.txt",
  "standard": "ncs2",
  "level": "moderate"
}
```

An option on the command line wins over the file, and every run says where its numbers came from. A file that cannot be read stops the run. `--no-config` leaves it out.

</details>

<details>
<summary><b>In a pipeline</b></summary>
<br>

On code with some history the check would fail from the first run, so record what is there first:

```bash
npx github:SiteQ8/miftah baseline .
git add .miftah-baseline.json && git commit -m "Accept current cryptography"
```

From then on the build fails only on what is added later:

```bash
miftah scan . --baseline .miftah-baseline.json --fail-on high --sarif miftah.sarif
```

The accepted findings stay in the JSON, the CBOM and the report, and every run says how many the baseline covers and how many of them are fixed. The baseline lists the rule, file and title of each entry, so it can be read in a pull request. `--reason "replaced in June"` keeps why something was accepted beside each new entry. It leaves out the line number, so moving code does not disturb it. An accepted certificate is new again when it has less than 90 days left, less than 30, and when it has expired.

```bash
# Remove the entries that are fixed
miftah baseline . --prune
```

Files to copy: [GitHub Actions](examples/ci/github-actions.yml), [GitLab CI](examples/ci/gitlab-ci.yml), [a pre-commit hook](examples/ci/pre-commit.sh) and [the goals every week](examples/ci/goals.yml). [The guide](https://siteq8.github.io/miftah/start.html) goes through the same steps and says what to do when a result looks wrong.

</details>

<details>
<summary><b>Two scans compared</b></summary>
<br>

```bash
miftah diff last-quarter.json now.json
```

It lists what was fixed, what is new and which assets got worse. It also says how much of the margin time has taken, because the assumed year comes closer even when no code changes. With `--fail-on` it exits with an error when things got worse. Two versions of Miftah can judge the same code differently, and the [changelog](CHANGELOG.md) says where.

</details>

<details>
<summary><b>What it writes</b></summary>
<br>

**A CBOM** in CycloneDX 1.6, for the tools that already read your SBOM. Each asset is a `cryptographic-asset` with its OID, its primitive, the NIST security level where there is one, and the file and line it was found on under `evidence.occurrences`. Libraries are components with a package URL. To check the file against the published schema:

```bash
miftah scan . --cbom cbom.json

# The schema, for any validator of JSON Schema Draft 7
curl -sO \
  https://raw.githubusercontent.com/CycloneDX/specification/master/schema/bom-1.6.schema.json
```

**SARIF 2.1.0**, for code scanning in GitHub, GitLab or Azure DevOps. Each result carries a fingerprint, so an alert stays the same alert when the code moves.

**A report** in Markdown or HTML, in English or Arabic, which also prints on A4.

**A register** of the cryptographic assets in CSV, in English or Arabic, with empty columns for what a scan cannot know.

**A brief** of an estate for the people who decide, in HTML, in English or Arabic.

**The goals** in HTML, each with what is open in it, and as a table in CSV. **A plan** in HTML and as a table in CSV, and **the progress** between scans in HTML, all in English or Arabic.

**A console**, one HTML file that works without a server or a network. Drop a scan on it, with its goals and its history if you have them. Set a goal and see at once what it covers, change the three numbers or the number of teams and see what moves, set something aside with a reason, then save the goals for the command line, the tasks as a table, or everything, to open there again. A button switches it between English and Arabic.

The console on the website opens with the invented bank of `examples/strategy`. Among the samples the goals, the brief, the plan and the progress come from the same bank, and the report, the register and the CBOM from the project in `examples/sample-estate`. The mistakes in both are there on purpose, and every brand, domain and organisation is fictional.

</details>

<details>
<summary><b>The order of the work</b></summary>
<br>

The findings are sorted into five waves:

| Wave | What | When |
| :-- | :-- | :-- |
| 0 | Fix what is broken today | now |
| 1 | Keep an inventory | months 0 to 6 |
| 2 | Protect traffic in flight | months 3 to 12 |
| 3 | Protect data at rest | months 9 to 24 |
| 4 | Move identity and signing | months 18 to 36 |

MD5 and RC4 are in wave 0, since they are broken without a quantum computer. Traffic comes before signatures, because traffic can be recorded today, while nobody can forge a signature before the machine exists.

</details>

<details>
<summary><b>Crypto agility</b></summary>
<br>

Fourteen checks ask whether the next migration will be easier than this one. Is the algorithm a setting or part of the code? Does a pipeline write the inventory? Can a change be taken back? Some are answered from the files and the rest need a person, so the score says how many checks it covers. It is kept apart from the risk, because a system can be sound today and still be hard to change.

`--vendors suppliers.txt` adds the suppliers, whose dates decide part of yours:

```
# name | status | target
Acme HSM            | committed | 2027
Regional CA         | asked
Core banking vendor | unknown
```

</details>

## Limits

- The year 2033 is an assumption. As a guide, NIST IR 8547 deprecates the algorithms a quantum computer breaks after 2030 and disallows them after 2035.
- The code is read with patterns. An algorithm chosen at run time can be missed, and a name that is not in use can be flagged. An RSA key counts as acceptable when its length does not stand within two lines of the call.
- The risk comes from the two verdicts, the years above, the number of uses and the exposure. Readiness counts a resistant asset in full and a weakened one at half. Both help to sort the findings and do not replace reading them.

## Development

```bash
git clone https://github.com/SiteQ8/miftah
cd miftah
npm test
```

The endpoint tests start TLS and SSH servers on your machine and make their certificates with openssl. The tests of the console page need jsdom and are skipped without it.

```bash
# Scan the invented bank as it was on six days, for its history
node scripts/build-sample.mjs

# Write the guide, the console and the samples under docs/ again
node scripts/build-docs.mjs
```

The words of the front page are written by hand, and its tables come from the tool.

<!-- about -->
## In my textbook

<a href="https://cyberingulf.3li.info/"><img src="docs/about/books-en.webp" width="34%" align="right" alt="The two books standing side by side, the English textbook in front and the Arabic reference behind it"></a>

Exercise 13.1 of my textbook, [Cybersecurity in the Gulf](https://cyberingulf.3li.info/), asks for a cryptographic bill of materials, ranked by how long the data has to last. Miftah writes that file. When NIST moves a date, the tool changes first and the chapter’s table of deadlines after it.

Miftah is the work of [Ali AlEnezi](https://3li.info), a senior security architect in Kuwait. [My other tools](https://github.3li.info/)

<br clear="both">

<div dir="rtl">

## بالعربية

<!-- film-ar -->
أي تشفير عندك يكسره الحاسوب الكمي، وبماذا تستبدله، وما الذي تحقق من أهدافك.

**[شرحها](https://siteq8.github.io/miftah/ar/)** | [الدليل](https://siteq8.github.io/miftah/ar/start.html) | [لوحة النتائج](https://siteq8.github.io/miftah/console.html#ar) | [README بالعربية](README.ar.md)
<!-- /film-ar -->

<a href="https://gulfcyber.3li.info/"><img src="docs/about/books-ar.webp" width="34%" align="left" alt="الكتابان واقفان جنبا إلى جنب، المرجع العربي في الأمام والكتاب الإنجليزي خلفه"></a>

في فصل التشفير من كتابي [«المرجع الخليجي الشامل في الأمن السيبراني»](https://gulfcyber.3li.info/) تمرين تعد فيه جردا تشفيريا لنظام تعرفه، فإذا انتهيت منه شغل الأداة على النظام نفسه وقارن بينهما، وإذا غيرت NIST موعدا تغير هنا أولا ثم في الكتاب.

مفتاح من عمل [علي العنزي](https://3li.info)، وهو مهندس وقيادي في أمن المعلومات في الكويت، و[هذه بقية أدواتي](https://github.3li.info/ar/).

<br clear="both">

</div>
<!-- /about -->

## Licence

MIT, see [LICENSE](LICENSE).
