# Cryptographic inventory and post quantum readiness

What cryptography we run, and what breaks first.

Target: `examples/sample-estate`
Report date: 2026-12-24T09:04:45.764Z

## Summary

| | |
| --- | --- |
| Post quantum readiness | 26 / 100 |
| Highest asset risk | 77 (critical) |
| Cryptographic assets | 23 |
| Assets needing migration | 16 |
| Already quantum resistant | 4 |
| Findings | 50 |
| Files read | 7 |
| Agility score | 22 / 100 over 9 of the 14 checks, the rest need a person |

critical 4, high 21, medium 8, low 4, info 13.

## The horizon

Add the years the data must stay secret to the years the migration takes. When the sum is more than the years left before a quantum computer that can break it, the data is exposed already.

Secrecy and migration together run 8.92 years past the quantum computer, so traffic recorded today can be read while it still matters.

| | years |
| --- | --- |
| Must stay secret | 10 |
| Migration | 5 |
| Years left | 6.08 |

## Inventory

| Asset | Primitive | Today | Against a quantum computer | Risk | Uses | Replace with |
| --- | --- | --- | --- | ---: | ---: | --- |
| RC4 | stream cipher | broken | broken | 74 | 1 | ChaCha20-Poly1305 or AES-256-GCM |
| Embedded secret key material | not an algorithm | broken | unknown | 48 | 1 |  |
| RSA | public key encryption | acceptable | broken | 49 | 4 | ML-KEM-768 for key establishment, ML-DSA-65 for signatures |
| ECDH | key agreement | strong | broken | 42 | 4 | X25519MLKEM768 hybrid key exchange |
| SHA-1 | hash | broken | broken | 77 | 4 | SHA-256 or SHA-384 |
| SSH configuration | not an algorithm | weak | broken | 66 | 3 |  |
| MD5 | hash | broken | broken | 75 | 2 | SHA-256 for integrity, Argon2id or scrypt for passwords |
| 3DES | block cipher | broken | broken | 75 | 2 | AES-256-GCM |
| TLS configuration | not an algorithm | broken | unknown | 48 | 1 |  |
| DH 2048 | key agreement | acceptable | broken | 46 | 1 | X25519MLKEM768 hybrid key exchange |
| RSA 1024 | public key encryption | broken | broken | 74 | 1 | ML-KEM-768 for key establishment, ML-DSA-65 for signatures |
| ECB mode | block cipher | broken | unknown | 48 | 1 |  |
| Curve25519 family | signature | strong | broken | 42 | 4 | ML-DSA-65 |
| PBKDF2 | key derivation | weak | weakened | 45 | 2 |  |
| RSA 2048 | public key encryption | acceptable | broken | 46 | 1 | ML-KEM-768 for key establishment, ML-DSA-65 for signatures |
| Elliptic curve key | public key encryption | strong | broken | 39 | 1 | ML-KEM-768 for key establishment, ML-DSA-65 for signatures |
| AES-128 | block cipher | strong | weakened | 21 | 3 | AES-256 |
| HMAC-SHA1 | MAC | legacy | weakened | 36 | 1 | HMAC-SHA-256 |
| SHA-256 | hash | strong | weakened | 22 | 4 |  |
| AES-256 | block cipher | strong | resistant | 5 | 3 |  |
| X25519MLKEM768 | hybrid | strong | resistant | 2 | 1 |  |
| ML-DSA-65 | signature | strong | resistant | 2 | 1 |  |
| scrypt | key derivation | strong | resistant | 2 | 1 |  |

## Findings

| Severity | Finding | Location | Advice |
| --- | --- | --- | --- |
| high | Deprecated TLS version permitted | `config/app.yaml:4` | Require TLS 1.2 as a floor and TLS 1.3 wherever the peer supports it. |
| high | MD5 in use | `config/app.yaml:5` | Replace with SHA-256. For passwords move to Argon2id. |
| high | Triple DES in use | `config/app.yaml:5` | Replace with AES-256-GCM. Disallowed by NIST SP 800-131A. |
| critical | RC4 in use | `config/app.yaml:5` | Remove. Prohibited in TLS by RFC 7465. |
| low | AES-128 recorded | `config/app.yaml:5` | Move to AES-256 for anything with a secrecy horizon past 2035. |
| low | HMAC-SHA1 in a cipher suite | `config/app.yaml:5` | Prefer the suites with GCM or POLY1305 in their name. No attack on this use is known, but it keeps SHA-1 in your systems. |
| medium | RSA in use | `config/app.yaml:5` | Plan a move to ML-KEM-768 for key establishment and ML-DSA-65 for signatures. |
| high | ECDH or ECDHE key agreement | `config/app.yaml:5` | Move to the X25519MLKEM768 hybrid group. Session keys are what an attacker records today to decrypt later. |
| medium | PBKDF2 iteration count below guidance | `config/app.yaml:12` | Raise to at least 600000 with SHA-256, or move to Argon2id. |
| critical | Hardcoded secret | `config/app.yaml:16` | Move to a KMS or an HSM and rotate the exposed value. A key in source is a key in every clone. |
| high | SHA-1 in use | `config/sshd_config:3` | Replace with SHA-256, or SHA-384 where the artefact must outlive 2035. |
| high | Finite field Diffie-Hellman | `config/sshd_config:3` | Move to the X25519MLKEM768 hybrid group. |
| medium | Ed25519 or X25519 in use | `config/sshd_config:3` | Keep it as the classical half of a hybrid, then add ML-KEM-768 or ML-DSA-65 alongside. |
| high | Weak SSH algorithm permitted | `config/sshd_config:3` | Restrict to rsa-sha2-512, ssh-ed25519 and sntrup761x25519-sha512 in sshd_config. |
| medium | RSA in use | `config/sshd_config:4` | Plan a move to ML-KEM-768 for key establishment and ML-DSA-65 for signatures. |
| medium | Ed25519 or X25519 in use | `config/sshd_config:4` | Keep it as the classical half of a hybrid, then add ML-KEM-768 or ML-DSA-65 alongside. |
| high | Weak SSH algorithm permitted | `config/sshd_config:4` | Restrict to rsa-sha2-512, ssh-ed25519 and sntrup761x25519-sha512 in sshd_config. |
| low | AES-128 recorded | `config/sshd_config:5` | Move to AES-256 for anything with a secrecy horizon past 2035. |
| high | SHA-1 in use | `config/sshd_config:6` | Replace with SHA-256, or SHA-384 where the artefact must outlive 2035. |
| high | Weak SSH algorithm permitted | `config/sshd_config:6` | Restrict to rsa-sha2-512, ssh-ed25519 and sntrup761x25519-sha512 in sshd_config. |
| high | SHA-1 in use | `src/client.py:7` | Replace with SHA-256, or SHA-384 where the artefact must outlive 2035. |
| critical | Certificate verification disabled | `src/client.py:10` | Verification off means any interception succeeds. Pin a trust store instead. |
| critical | Certificate verification disabled | `src/client.py:14` | Verification off means any interception succeeds. Pin a trust store instead. |
| medium | RSA in use | `src/keys.js:5` | Plan a move to ML-KEM-768 for key establishment and ML-DSA-65 for signatures. |
| high | RSA in use | `src/keys.js:9` | Plan a move to ML-KEM-768 for key establishment and ML-DSA-65 for signatures. |
| medium | Elliptic curve key in use | `src/keys.js:13` | Find out whether the key signs or agrees on a secret, then plan a move to ML-DSA-65 or to a hybrid key exchange. |
| high | ECDH or ECDHE key agreement | `src/keys.js:17` | Move to the X25519MLKEM768 hybrid group. Session keys are what an attacker records today to decrypt later. |
| high | ECDH or ECDHE key agreement | `src/keys.js:18` | Move to the X25519MLKEM768 hybrid group. Session keys are what an attacker records today to decrypt later. |
| high | ECDH or ECDHE key agreement | `src/keys.js:19` | Move to the X25519MLKEM768 hybrid group. Session keys are what an attacker records today to decrypt later. |
| medium | RSA in use | `src/keys.js:23` | Plan a move to ML-KEM-768 for key establishment and ML-DSA-65 for signatures. |
| high | RSA PKCS#1 v1.5 encryption padding | `src/keys.js:23` | Use OAEP for encryption and PSS for signatures. Bleichenbacher oracles keep resurfacing. |
| high | MD5 in use | `src/legacy.js:5` | Replace with SHA-256. For passwords move to Argon2id. |
| high | SHA-1 in use | `src/legacy.js:9` | Replace with SHA-256, or SHA-384 where the artefact must outlive 2035. |
| high | Triple DES in use | `src/legacy.js:13` | Replace with AES-256-GCM. Disallowed by NIST SP 800-131A. |
| high | ECB mode | `src/legacy.js:18` | Move to GCM. ECB leaks plaintext structure whatever the cipher. |
| low | AES-128 recorded | `src/legacy.js:18` | Move to AES-256 for anything with a secrecy horizon past 2035. |
| high | Non-cryptographic randomness in a cryptographic context | `src/legacy.js:23` | Use crypto.randomBytes, secrets.token_bytes, or the platform CSPRNG. |

## Migration roadmap

### Priority actions

1. **Deal with what is broken or weak today before anything else, 10 in all**: SHA-1, MD5, 3DES, RC4, RSA 1024 and 5 more
2. **Rotate every key found in the tree and purge it from history**: A key in a repository is a key in every clone, every fork and every backup.
3. **Turn certificate verification back on**: Disabled verification defeats the transport layer entirely, quantum computers not required.
4. **Generate the CBOM in CI and fail the build on new cryptography that a quantum computer breaks**: `miftah scan . --cbom cbom.json --fail-on high`
5. **Put every algorithm choice behind configuration rather than a literal**: The next migration then costs a setting and a test, where this one costs a rebuild.
6. **Enable X25519MLKEM768 on every TLS terminator that faces the internet**: Hybrid, so a flaw in either half is survivable. Supported by OpenSSL 3.5, BoringSSL, Go 1.24 and current browsers.
7. **Add sntrup761x25519-sha512 or mlkem768x25519-sha256 to SSH**: Administrative sessions carry the credentials for everything else.
8. **Raise AES-128 to AES-256 for anything with a long secrecy horizon**: Doubling the key is the whole answer to Grover, and it is cheap.
9. **Pilot ML-DSA-65 in an internal certificate authority before touching the public chain**: Signature sizes change assumptions in protocols, embedded devices and hardware security modules.

### Wave 0: Fix what is broken today

Window: now

Remove cryptography that is already broken against a classical attacker. None of this needs a quantum computer to hurt you.

| Asset | Replace with | Risk | Uses | Effort |
| --- | --- | ---: | ---: | --- |
| SHA-1 | SHA-256 or SHA-384 | 77 | 4 | low |
| MD5 | SHA-256 for integrity, Argon2id or scrypt for passwords | 75 | 2 | low |
| 3DES | AES-256-GCM | 75 | 2 | low |
| RC4 | ChaCha20-Poly1305 or AES-256-GCM | 74 | 1 | low |
| RSA 1024 | ML-KEM-768 for key establishment, ML-DSA-65 for signatures | 74 | 1 | low |
| SSH configuration | rsa-sha2-512 and ssh-ed25519 host keys with sntrup761x25519-sha512 key exchange | 66 | 3 | low |
| Embedded secret key material | a key management service, with the exposed value rotated | 48 | 1 | low |
| TLS configuration | TLS 1.3 with the X25519MLKEM768 group | 48 | 1 | low |
| ECB mode | AES-256-GCM | 48 | 1 | low |
| PBKDF2 | Argon2id for passwords, HKDF-SHA-384 for key separation | 45 | 2 | low |

### Wave 1: Keep an inventory

Window: months 0 to 6

Hold a complete inventory, put crypto agility in place, and make the CBOM a build artefact rather than a one-off report.

| Asset | Replace with | Risk | Uses | Effort |
| --- | --- | ---: | ---: | --- |
| AES-256 | no change needed | 5 | 3 | low |
| X25519MLKEM768 | no change needed | 2 | 1 | low |
| ML-DSA-65 | no change needed | 2 | 1 | high |
| scrypt | no change needed | 2 | 1 | low |

### Wave 2: Protect traffic in flight

Window: months 3 to 12

Deploy hybrid key establishment everywhere a session key is negotiated. This is the only wave that protects what is recorded today and decrypted later.

| Asset | Replace with | Risk | Uses | Effort |
| --- | --- | ---: | ---: | --- |
| RSA | ML-KEM-768 for key establishment, ML-DSA-65 for signatures | 49 | 4 | low |
| DH 2048 | X25519MLKEM768 hybrid key exchange | 46 | 1 | low |
| RSA 2048 | ML-KEM-768 for key establishment, ML-DSA-65 for signatures | 46 | 1 | low |
| ECDH | X25519MLKEM768 hybrid key exchange | 42 | 4 | low |
| Elliptic curve key | ML-KEM-768 for key establishment, ML-DSA-65 for signatures | 39 | 1 | low |

### Wave 3: Protect data at rest

Window: months 9 to 24

Raise symmetric keys to 256 bits, and wrap the keys of long-lived data again with a post quantum algorithm.

| Asset | Replace with | Risk | Uses | Effort |
| --- | --- | ---: | ---: | --- |
| HMAC-SHA1 | HMAC-SHA-256 | 36 | 1 | low |
| SHA-256 | SHA-384 | 22 | 4 | low |
| AES-128 | AES-256 | 21 | 3 | low |

### Wave 4: Move identity and signing

Window: months 18 to 36

Move certificates, code signing and firmware roots of trust to ML-DSA or a hash-based signature. This is the slowest wave, because a new root of trust takes years to reach every device.

| Asset | Replace with | Risk | Uses | Effort |
| --- | --- | ---: | ---: | --- |
| Curve25519 family | ML-DSA-65 | 42 | 4 | high |

## Crypto agility

Agility score: 22 / 100 over 9 of the 14 checks, the rest need a person

| Status | Check | Advice |
| --- | --- | --- |
| in place | A cryptographic inventory exists and is current | 23 cryptographic assets identified |
| missing | The inventory is machine-readable and written again on every build | No pipeline configuration found, so the inventory is a snapshot |
| missing | No broken primitive remains in the estate | 10 occurrences of broken primitives |
| missing | No key material is held in source or configuration | 1 occurrence of embedded key material |
| missing | Algorithm choices are configuration, not literals | 24 percent of algorithm references sit in configuration, the rest are hardcoded |
| partial | Symmetric keys are 256 bits where the data outlives 2035 | Reduced margin in PBKDF2, AES-128, HMAC-SHA1, SHA-256 |
| partial | Key establishment uses a hybrid post quantum group | Hybrid key establishment beside paths that are classical only |
| needs a person | Certificates carry SHA-256 or stronger and expire inside 398 days | No certificates inspected in this run |
| missing | Randomness comes from a cryptographic source everywhere | 1 occurrence of weak randomness or static IVs |
| missing | Transport refuses anything older than TLS 1.2 | 1 place permits TLS 1.1 or older |
| needs a person | A named owner is accountable for the migration | No CODEOWNERS or security policy found. Name the owner and the review cadence |
| needs a person | Suppliers have been asked for their post quantum timeline | Supply a vendor list with --vendors to track this |
| needs a person | A rollback path exists for every algorithm change | Confirm each change can be reversed without a release |
| needs a person | Protocol changes have been tested against signature and key size growth | Test with artefacts as large as those of ML-DSA-65 before committing |

## Method

Miftah reads source, configuration and certificates, probes live TLS and SSH endpoints, and gives every algorithm it finds two verdicts, one for today and one against a quantum computer. The inventory is written as CycloneDX 1.6, so it joins the software bill of materials you already keep. Risk grows with the weakness of the algorithm, the years the data must stay secret and the number of places that use it. Nothing is sent anywhere.

_Miftah is open source under the MIT licence._
