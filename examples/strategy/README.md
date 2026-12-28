# A bank with goals

An invented bank of ten systems, with the services it lives on, six goals for its move to post quantum cryptography and one exception. Every name, host and owner here is fictional, and the weak cryptography is there on purpose.

```bash
miftah goals examples/strategy/estate.json --history examples/strategy/history.json --html goals.html
```

| File | What it holds |
|---|---|
| `estate.json` | The systems, the services with the value of each, the goals, one exception, the number of teams and the months when nothing may change |
| `history.json` | What was open at five earlier scans, from March to November 2026 |
| The folders | A few files for each system, with the cryptography a scan finds there |

One system points at a scan that was never made, one cannot be changed until it is replaced, and one has no owner, so the pages show what each of these looks like.

The history was not written by hand. `scripts/build-sample.mjs` puts back what each change had replaced, scans the bank as it was on each of those days, and keeps the result.

The same bank is behind [the console](https://siteq8.github.io/miftah/console.html), [the goals](https://siteq8.github.io/miftah/sample-goals-en.html), [the plan](https://siteq8.github.io/miftah/sample-plan-en.html), [the brief](https://siteq8.github.io/miftah/sample-brief-en.html) and [the progress](https://siteq8.github.io/miftah/sample-progress-en.html) on the website.
