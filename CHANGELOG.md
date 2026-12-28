# Changelog

## 0.14.1, 28 December 2026

- The console was made for a desk and for a phone, and between the two its tables cut words in half and ran a date into the next column. From 961 to 1240 pixels the side bar is now narrow and the tables have the room, and below that the layout of the phone begins.
- The charts keep their words clear of their lines, and on a phone the sliders stay in place while the answer above them changes.
- A goal whose scope holds no system is drawn as a blank key and says that it covers nothing. It was drawn as a finished one.
- The end of a certificate is told in words, such as 1 January 2034. In a table it stays 2034-01-01.
- In the timeline of the plan, a system that cannot move says so beside its date and no longer under the line.
- One sentence on hybrids stood in English in the Arabic view of the Saudi standard. A text of several sentences is now told in Arabic from the first to the last.
- A long name of a host, a suite or an algorithm breaks between its parts.
- A new README in English and in Arabic, with a picture for each part of the work and the reference in folds below.
- 380 tests.

## 0.14.0, 28 December 2026

- Goals. The estate file names the services an organisation lives on and what each one is worth, then goals from a list of eleven, each with the services or systems it covers, the month it is due and who answers for it. Behind every goal stand policies, a violation is anything a scan finds against one of them, and the goal is done when none is left. `miftah goals` measures them as a page, a table in CSV or JSON, and suggests goals with a month that the plan can keep. `miftah goals list` names every goal and every policy with who asks for it: CORF 1.0, NIST IR 8547, NIST SP 800-131A, the NCSC, PCI DSS 4.0.1, RFC 8996 and NCS-2:2026.
- `miftah govern` scans the estate again, adds the result to a history and measures the goals against it. It is made for a schedule, `examples/ci/goals.yml` runs it every Sunday, and `--fail-on` takes `late`, `behind` or `new` there. What could not be read stays open.
- What has to wait is set aside with a reason and the month in which that ends. After that month it counts again.
- A new console, which opens with the goals and goes on to discover, assess, remediate and govern. A goal can be set and measured in it at once, one team more moves the whole plan, and the goals, the history or everything can be saved and opened again. All that the old one did is still in it.
- A new look for the console, the reports, the brief, the plan, the progress, the website and the guide. Every page carries its two fonts, so it looks the same where there is no network, and on a phone each row of a table becomes a small block.
- The invented bank of `examples/strategy` has ten systems and was scanned on six days. It stands behind the console on the website and the samples of the goals, the brief, the plan and the progress.
- A line that calls a cryptographic interface is a use, whatever stands around it. Three algorithms close together were taken for a list, so a short method in Java that prepares RSA, ECDH and a cipher came out with a lower severity.
- RSA that only signs is no key exchange. A file that signs with it, the host keys of SSH and a suite such as `ECDHE-RSA` counted as traffic that can be recorded today and opened later, so a system could be called exposed for its signatures alone.
- In a plan, RSA named without a length beside RSA whose length is known is one change and not two.
- What `.miftahignore` leaves out is left out as a certificate and as a list of libraries too. Only the code in such a folder was.
- A fixed initialisation vector is found by its name and not by the end of another word. `http-equiv="..."` in a page was reported for it.
- Years of exposure have one decimal. A second one would claim to know the week.
- A brief, a plan or a comparison with a scan of 0.13.0 can therefore change, although the code is the same.
- 374 tests.

## 0.13.0, 28 December 2026

- `miftah plan` makes a dated plan from an estate file or a saved scan, around the number of teams, the months of a freeze, the date a supplier is ready, a system that waits for another and a system that cannot move. It says what is late and why, what one team more would change, and how each change is made and checked. As a page, a table in CSV or JSON.
- `miftah progress` measures what was closed between two scans or more, by kind of work and by system, gives the date the rest is done at that pace, and names what is behind the plan of the first scan. A system that was not read never counts as done.
- Arabic everywhere: `--lang ar` or `MIFTAH_LANG=ar` puts the screen in Arabic, the console has a button for it, and there is a guide and a README in Arabic.
- `--fail-on` with a level it does not know stops the run. It used to pass, so a misspelt level let every build through. `--lang` with another language than `en` or `ar` stops too.
- A plan is held against the dates of NIST IR 8547, final since October 2026, and of the NCSC in the United Kingdom.

## 0.12.0, 28 December 2026

- `miftah estate` reads every system of an organisation as one. A file names the systems with their owner, their data, their years of secrecy and the date of the move, and each one is judged by its own numbers. Folders and saved scans can also be joined without a file.
- `--brief` and `miftah brief` write a page for the people who decide, in English or Arabic: the exposed systems, what needs a decision, the plan with its dates, how far the move has come and what the scan did not see.
- The brief says what the scan gives for ten controls of CORF 1.0, the framework of the Central Bank of Kuwait, among them the quantum readiness strategy of 7.1.4.3.
- Keystores are read: JKS, JCEKS and PKCS#12, with their certificates and the way they are protected. `MIFTAH_STORE_PASSWORD` opens a PKCS#12 file. What could not be read is reported.
- A certificate in DER is read in a scan. Only PEM was, although `miftah cert` read both.
- `miftah baseline --reason` keeps why a finding was accepted. A reason stays with its entry when the baseline is written again.
- In a scan of an estate the register fills the system, the data, the owner, the supplier, the years and the date from the estate file.
- A project with keystores or DER certificates can show new findings in a comparison with an older scan, although nothing changed in it.

## 0.11.0, 24 December 2026

- `--standard ncs2` judges a scan by the Saudi standard NCS-2:2026, at `--level moderate` or `advanced`. For each thing it found, the report says whether the level accepts it, in which section that stands and what is accepted in its place. The replacements and the plan of the whole report follow the level, the console has a tab for it, and `--fail-on standard` fails a build when something is refused. The report also sets out the four measures of the circular of the Saudi Central Bank on quantum computing.
- `--register` writes a register of the cryptographic assets as CSV, in English or Arabic. The scan fills what it knows, and the owner, the data, the supplier and the date of the move stay empty.
- The members of a family are told apart. SHA-512 was listed as SHA-384, ML-KEM-1024 as ML-KEM-768, ML-DSA-87 as ML-DSA-65, SecP256r1MLKEM768 as X25519MLKEM768 and scrypt as Argon2id. A comparison with an older scan shows those assets as gone and as new.
- Found for the first time: keys on an elliptic curve in Java, Python, Node, Swift and OpenSSL where nothing says ECDSA, with the name of the curve, and SHA-3, AES-192, Ed448, X448 and bcrypt.
- The group SecP384r1MLKEM1024 of TLS and the hybrid key exchanges of SSH are recognised. The tool recommended two of the SSH names and did not know them when it saw them.
- The length of an RSA key is read from more calls, such as `rsa.GenerateKey`, `RSA.Create` and `-newkey rsa:2048`, and the length of a DH key from `dhparam` and from the numbered groups of SSH. An accepted RSA finding that gains its length this way is new again in a baseline.
- The count of PBKDF2 is read from the line beside it in a configuration file, and a use with no count is recorded. A count that meets the guidance is no longer called weak, and one low count among good ones makes the asset weak.
- A call with two quoted arguments could be taken for a sentence, which lowered its severity. Only words inside one pair of quotes count now.
- The three letters LMS alone are no longer read as a signature. They are more often a learning system.
- A line of code that holds `</script>` no longer breaks the console page.
- The verdict of today on RSA follows the length of the key: broken below 2048 bits, acceptable from there on and strong from 3072. Before, every RSA key found in code was acceptable, and a certificate was judged by its signature alone, so a key of 1024 bits signed with SHA-256 came out as strong. The DH group of a TLS server is judged by the same lengths, where it used to be strong at any length.
- The numbers move with it. RSA 1024 in the sample estate goes from a risk of 46 to 74 and from wave 2 of the plan to wave 0, and a key of 3072 bits or more loses a few points of risk.
- An RSA certificate is listed by the length of its key, such as RSA 2048, and no longer under RSA without a length. That can add an asset to the inventory and take a point off the readiness.
- A comparison with a scan of 0.10.3 or earlier can therefore show a change, or fail with `--fail-on`, although the code is the same. Scan the older state again first.
- The report can be read on a phone, where each row of a table becomes a small block, and it prints on A4 with nothing cut. The Arabic one no longer breaks a word in two.
- The console names the same replacement for an asset as the report does. It used to say "review by hand" where the report had an answer.
- A file that is not a scan says so in the console, also when a scan is open already.
- The deepest red is now critical and ochre is high. It was the other way round.
- The console and the report have quieter colours: brass for the exposed years, a deep red for what a quantum computer breaks and ochre for the findings between.
- The first action of the plan counts everything it leaves out: five names and how many more.
- The Arabic is edited again, and its nouns follow their numbers: 5 أيام and 11 يوما.
- The Arabic report says in plain words what each number counts, and in both languages what was found stands before what must change.
- The body of a certificate or a key is no longer searched for the names of algorithms. About one certificate in three hundred spelled RC4 or 3DES by chance and was reported for it.
- 3DES is no longer reported as single DES as well. `DES-CBC3-SHA` in a cipher list, `3des-cbc` in an SSH configuration and `TripleDES/CBC` in Java each counted as both, so the sample estate loses one critical finding and one asset that were never there.
- `miftah scan . | head` ends quietly. It used to print an error of Node when the pipe closed.
- An accepted certificate stays accepted. The days it had left were part of its entry in the baseline, so a build with `--baseline --fail-on high` failed the next morning although nothing had changed. Now it is new again only when it has less than 90 days left, less than 30, and when it has expired, and a renewed one stays accepted. `miftah diff` had the same fault and counted every certificate as fixed and as new. Certificates in a baseline have to be accepted once more. Everything else in it holds.
- Two certificates of a live chain with the same kind of key and signature are two findings. They were folded into one, which kept the date of the first and hid that the other had expired.
- What a line switches off is no longer reported as in use. `ssl_ciphers HIGH:!aNULL:!MD5` in nginx was a critical and a high finding, and so were `SSLProtocol all -SSLv3` in Apache, `!SSLv2` in Postfix, `Ciphers -3des-cbc` in `sshd_config`, `OP_NO_SSLv3` in code and the disabled algorithms of Java.
- A cipher suite is read under the name of the standard, `TLS_RSA_WITH_AES_128_CBC_SHA`, where only the spelling of OpenSSL was understood before.
- A suite that ends with SHA and no number is recorded as HMAC-SHA1, at low severity. The sample estate gains one finding and one asset for it.
- Triple DES is found as `DES3` in Python, `-des3` on the command line and `EVP_des_ede3_cbc` in C.
- 256 tests.
