# Open Yardstick

Open Yardstick lets a person scored by AI see the quote behind each judgement, and lets anyone test the scorer against human experts in Ukrainian and English.

The first part works today, in draft. The second part (the reference set and the test kit) is planned work. See [ROADMAP.md](ROADMAP.md).

**Status: v0.1 (draft).** Not validated by independent experts. Made for criticism.

**Try it:** [the baseline demo](https://kovaienko.github.io/open-yardstick/demo/) - bring your own OpenRouter key, paste a conversation, and see every judgement with its quote.

## The problem

AI tools now score how people give feedback, set goals and handle conflict at work. The person who gets the score usually cannot see the evidence behind it. Nobody outside the vendor can check if the scorer agrees with human experts, gives the same result twice, or treats Ukrainian and English the same.

## The rule

**No quote, no judgement.** A scorer may say that a person showed a skill, or worked against it, only if it gives the person's exact words and where they said them. Then anyone can check the judgement against the transcript.

## What is here today

| Part | What it is |
|---|---|
| [Taxonomy](taxonomy/) | Six competencies of workplace conversation and 35 observable indicators, with synthetic examples in English and Ukrainian. |
| [Evidence format](evidence-format/) | A JSON Schema for one evidence record: indicator, judgement, exact quote, quote location, rationale, scorer. Two synthetic example files. |
| [Validator](tools/validate.py) | Checks a file against the schema and the taxonomy, and checks every quote character by character. |
| [Baseline demo](demo/) | A browser page in Ukrainian and English. A model that you choose finds the evidence, and open rules check every quote. It runs in your browser with your own key. |
| [How a decision is made](docs/how-a-decision-is-made.md) | The six stages of the SoftTrainer engine, the kind of model at each stage, and what each stage does. |
| [Risk controls](docs/risk-controls.md) | Each risk, its control, and what the control cannot catch. Also the risks with no control yet. |
| [Limitations](docs/limitations.md) | What is not validated, and the known failures of the engine. |

## What is not here yet

- **A reference set:** conversations in Ukrainian and English, scored blind by professional assessors.
- **A test kit:** a tool that runs any scorer on the reference set and reports agreement with experts, stability on a second run, and the gap between the two languages.
- **Independent expert validation** of the taxonomy and of any scorer, ours included.

## What stays closed, and why

The prompts, thresholds and code of the SoftTrainer engine stay closed. Every real conversation stays closed. [docs/open-and-closed.md](docs/open-and-closed.md) gives the reason for each closed item.

## How it works under the hood

In the SoftTrainer engine, models find and quote the evidence, and explicit rules check it:

1. Speech-to-text turns the learner's voice into text.
2. A decision model reads each learner line and answers typed questions about it.
3. An LLM names the parts of the task that a line states and quotes the words. A rule accepts a part only if the words are in that line.
4. An LLM writes one card for each competency: points, quotes and a proposed level.
5. Rules remove every point whose quote is not the learner's own words, and withhold a level that too few lines back.
6. Rules repair the text of the report, or the person gets no report at all.

The full description, with what goes in and what comes out at each stage, is in [docs/how-a-decision-is-made.md](docs/how-a-decision-is-made.md). The demo uses one model and the same quote rule. It is not the engine.

## Try it

**Online:** open [kovaienko.github.io/open-yardstick/demo](https://kovaienko.github.io/open-yardstick/demo/).

1. Get an API key at [openrouter.ai/keys](https://openrouter.ai/keys).
2. Paste the key and choose a model.
3. Load an example, or paste a transcript. Start each turn with `L:` (the person you assess) or `C:` (the counterpart).
4. Click "Find the evidence". The page shows each judgement with its quote and every rule that acted.

The key and the transcript go only from your browser to OpenRouter and to the model vendor that you choose. Do not paste a real conversation without the consent of the people in it. The cost depends on the model: see [openrouter.ai/models](https://openrouter.ai/models).

**On your computer:**

```bash
git clone https://github.com/kovaIenko/open-yardstick.git
cd open-yardstick
python3 -m http.server 8000 --directory demo
```

Then open `http://localhost:8000`.

**Check the format and run the tests** (needs [uv](https://docs.astral.sh/uv/)):

```bash
uv run python tools/validate.py evidence-format/examples/*.json
```

```bash
uv run pytest tools -q
```

## Who makes this

[Ruslan Kovalenko](https://www.linkedin.com/in/kovaienko), co-founder and CEO of [SoftTrainer](https://thesofttrainer.com).

Open Yardstick comes from SoftTrainer, a platform where people practise difficult workplace conversations with AI characters, by voice, in Ukrainian and English. After each practice the person gets a report, and each judgement in it carries the person's own quote. This repository opens the rules behind that report. The open parts work without SoftTrainer.

**Conflict of interest:** SoftTrainer sells a scorer that this standard will test. So the test protocol will be published before any test, and SoftTrainer's result will be published whatever it is, next to the others.

Background research: 130+ interviews with HR and learning leaders in 18 countries, "The Soft Skills Measurement Gap", [DOI 10.5281/zenodo.21791000](https://doi.org/10.5281/zenodo.21791000).

## How to criticise this

Open an [issue](https://github.com/kovaIenko/open-yardstick/issues). Name the file and the line, and say what is wrong or missing. Criticism of the taxonomy from assessors and psychometricians is the most useful.

## Licences

- Code and schema: [Apache-2.0](LICENSE).
- Taxonomy and documents: [CC BY 4.0](LICENSE-docs).
- The Onest font in `demo/fonts/`: [SIL Open Font License 1.1](demo/fonts/OFL.txt).
- The SoftTrainer name and wordmark are not under these licences.
