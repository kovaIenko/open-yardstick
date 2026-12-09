# What is open and what is closed - v0.1 (draft)

Open Yardstick publishes what you need to check a judgement about a person. It keeps closed what you would need to copy a product or to identify a person.

## Open

| Item | Where |
|---|---|
| Competency names and plain definitions | `taxonomy/competencies.yaml` |
| The observable signals of each competency | `taxonomy/competencies.yaml` |
| The fields of an evidence record | `evidence-format/schema.json` |
| The stages of the engine and the job of each stage | `docs/how-a-decision-is-made.md` |
| The kind of model at each stage, and its vendor | `docs/how-a-decision-is-made.md` |
| The principle: a model finds evidence, rules check it | `docs/how-a-decision-is-made.md` |
| Each risk control and what it cannot catch | `docs/risk-controls.md` |
| Known limits and known failures, as a summary | `docs/limitations.md` |
| A reference baseline scorer that you run with your own key, its prompt and its rules | `demo/`, `tools/finalize.py`, `skills/` |

## Closed, and why

| Item | Why it is closed |
|---|---|
| The prompts of the SoftTrainer engine | They are the product's work. A reader can check a judgement without them, because every judgement carries its quote. |
| The thresholds, weights and cut-off values of the rules | They change often. A published number invites a scorer that is tuned to the number. The test kit will measure the result instead. |
| Aggregation formulas with their numbers | Same reason as the thresholds. |
| Source code, file paths, class names, table names | Product and security reasons. |
| Scenarios, characters and simulation texts | They are the product's content, and some belong to clients. |
| Client names, user data and any real quote | Privacy. Every example here is synthetic. |
| Raw results of the internal benchmark | They come from internal data and an internal method. The public reference set will replace them. |
| Keys, endpoints and infrastructure | Security. |
| Usage numbers | They are not part of the standard. |

## The demo is not the engine

The scorer in `demo/` and in the Claude Code plugin is a plain single-model baseline. We wrote it for this repository, and its prompt is open. It follows the same evidence rule. It does not use the SoftTrainer prompts, thresholds or rules.
