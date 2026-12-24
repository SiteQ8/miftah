# Changelog

## Unreleased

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
- 224 tests.
