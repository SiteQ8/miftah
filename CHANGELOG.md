# Changelog

## Unreleased

- The verdict of today on RSA follows the length of the key: broken below 2048 bits, acceptable from there on and strong from 3072. Before, every RSA key found in code was acceptable, and a certificate was judged by its signature alone, so a key of 1024 bits signed with SHA-256 came out as strong. The DH group of a TLS server is judged by the same lengths, where it used to be strong at any length.
- The numbers move with it. RSA 1024 in the sample estate goes from a risk of 46 to 74 and from wave 2 of the plan to wave 0, and a key of 3072 bits or more loses a few points of risk.
- An RSA certificate is listed by the length of its key, such as RSA 2048, and no longer under RSA without a length. That can add an asset to the inventory and take a point off the readiness.
- A comparison with a scan of 0.10.3 or earlier can therefore show a change, or fail with `--fail-on`, although the code is the same. Scan the older state again first.
