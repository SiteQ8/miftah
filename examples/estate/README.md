# A sample estate

Four invented systems of an invented bank. Every name, host and owner here is fictional, and the weak cryptography is there on purpose.

```bash
miftah estate examples/estate/estate.json --brief brief.html
```

`plan` in the file holds two teams and a freeze over each new year. `miftah plan examples/estate/estate.json --html plan.html` shows what they cost.

`estate.json` names the systems and says what a scan cannot know: who owns each one, what data it holds, how many years that data must stay secret and when the move is due. `payments-api/partners.jks` is a real keystore of the old Java format. Its key was made for this sample and opens nothing.

One system has no owner and one points at a scan that was never made, so the brief shows what a gap looks like.
