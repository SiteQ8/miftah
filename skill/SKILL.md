---
name: miftah
description: Build a cryptographic inventory and judge post quantum readiness. Use when asked to audit cryptography in a codebase, produce a CBOM, check what a quantum computer would break, assess TLS or SSH endpoints, find weak algorithms such as MD5, SHA-1, 3DES, RC4 or short RSA keys, judge cryptography by the Saudi standard NCS-2:2026, build a register of cryptographic assets, read keystores, write a board brief or CORF evidence on post quantum readiness for a whole organisation, set and measure goals for a post quantum migration, or plan a migration to ML-KEM and ML-DSA.
---

# Miftah

Cryptographic inventory and post quantum readiness. Zero dependencies, Node built-ins only, nothing leaves the machine.

## Install

```bash
npx github:SiteQ8/miftah <command>
```

## Decide what is being asked

| The request | The command |
| --- | --- |
| What cryptography is in this codebase | `miftah scan <path>` |
| Produce an SBOM style inventory | `miftah scan <path> --cbom cbom.json` |
| Is this certificate sound | `miftah cert <path>` |
| What does this server negotiate | `miftah tls <host:port>` |
| Is SSH configured well | `miftah ssh <host:port>` |
| What should we fix first | `miftah roadmap <scan.json>` |
| Will the next migration be cheap | `miftah checklist <scan.json>` |
| Give me something to hand over | `miftah scan <path> --html report.html` |
| Where does the whole organisation stand | `miftah estate estate.json --brief brief.html` |
| What do we change, in what order and by when | `miftah plan estate.json --html plan.html --csv plan.csv` |
| What do we protect first, and by when | `miftah goals estate.json --write goals.json`, then `--goals goals.json --html goals.html` |
| Are the goals on track | `miftah govern estate.json --history history.json --html goals.html` |
| What changed between two scans | `miftah progress january.json june.json --html progress.html` |
| What do we show a CORF assessor | the same brief, its last table |
| Do we meet the Saudi standard | `miftah scan <path> --standard ncs2 --level moderate --html report.html` |
| A register of our cryptographic assets | `miftah scan <path> --register assets.csv` |
| Let me explore the result myself | `miftah console <scan.json> --out console.html` |

## The model, so you can explain the output

Every asset gets two verdicts. The **classical** verdict is whether it is broken today. The **quantum** verdict is whether Shor or Grover breaks it later. They are independent, and saying so matters:

- RSA-4096 is classically **strong** and quantum **broken**. The length of the key does not help it.
- SHA-256 is classically **strong** and quantum **weakened**. Grover halves it, which still leaves 128 bits. Usually fine.
- MD5 is broken in both senses and does not need a quantum computer to hurt anyone.

Risk ordering follows **Mosca's inequality**: if the years the data must stay secret, plus the years the migration takes, exceed the years until a capable quantum computer exists, the estate is already exposed. Report the exposed window in years rather than arguing about the horizon date.

## Reading a scan

Lead with the exposed window and the readiness score, then the top few assets by risk. Do not list every finding unless asked; the report and console exist for that.

Wave 0 of the roadmap is always the honest place to start, and it is deliberately not about quantum computers.

## Adjusting the assumptions

The defaults assume ten years of required secrecy, a five year migration and a 2033 horizon. Change them when the situation calls for it:

```bash
miftah scan . --shelf-life 25 --migration 7 --horizon 2035 --exposure internal
```

Medical records, legal archives and state secrets justify a long shelf life. A session token justifies almost none. `--exposure airgapped` lowers risk but never to zero.

## A whole organisation

`miftah estate estate.json` reads many systems as one. `examples/estate/estate.json` shows the file. Ask who owns each system, what data it holds, how long that must stay secret and when the move is due, and leave a key out when nobody knows, since the brief then lists it as a decision. Never fill an owner or a date with a guess.

Say what was not seen before saying how the estate stands. The CORF table lists evidence and never a verdict of compliance.

Before a plan, ask what cannot be changed: how many teams, the months of a freeze, when each supplier is ready, which system waits for which. The months of work are defaults, so say so and ask for theirs. When you report progress, name the systems that were not read.

`--lang ar` for Arabic.

## Goals

A goal has a template or a list of policies, a scope, a month and an owner. It is done when the scan finds nothing against its policies in the systems it covers, so never report a percentage that did not come from `miftah goals` or `miftah govern`.

1. Ask what the organisation lives on and what each service is worth, `high`, `medium` or `low`, and write it under `services` with the systems that carry it.
2. Run `miftah goals estate.json --write goals.json`. It suggests goals from what was found, each with a month that the plan can keep.
3. Show them to the person before anything else. The target, the owner and what is left out are theirs to decide.
4. Run `miftah govern` on a schedule, and keep its history beside the estate file. `examples/ci/goals.yml` is a workflow to copy.

`miftah goals list` prints the templates and the policies with who asks for each. `examples/strategy` shows a whole estate with services, goals and an exception.

- An exception needs a reason and a month in which it ends. Never write one that nobody asked for.
- What was not read stays open, so say which systems those are before saying how far a goal is.
- In its first month a goal has no pace. Say so, and do not call it behind.

## The Saudi standard

`--standard ncs2` judges the scan by NCS-2:2026 at `--level moderate` or `advanced`. The entity picks the level, so ask which one if nobody said. Every verdict names its section, so quote the section with it.

- The usual hybrid group X25519MLKEM768 is not accepted, because Curve25519 left the standard. SecP384r1MLKEM1024 is.
- A classical algorithm that is still accepted needs a post quantum one beside it, and the other way round.
- The verdict is a reading of the scan. Key lifetimes, IPsec, Wi-Fi and bought products are listed in the report for a person to check, and no result of this tool is an assessment by the authority.

## In CI

```bash
miftah scan . --cbom cbom.json --fail-on high
```

Exits non zero at that severity or worse.

## Arabic

`--lang ar` writes the whole report in Arabic, right to left, with the strip mirrored. File paths, commands and algorithm names stay as they are.

## Do not

- Do not present the horizon year as a prediction. It is an assumption, and the reader may choose another year.
- Do not collapse the classical and quantum verdicts into one number when explaining a finding.
- Do not recommend migrating signatures before traffic. Recorded traffic is being harvested now; signatures are forged only in the future.
