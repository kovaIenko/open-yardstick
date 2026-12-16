# Open Yardstick

**An open standard for evidence in AI assessment of conversation skills.**

Open Yardstick lets a person scored by AI see the quote behind each judgement, and lets anyone test the scorer against human experts in Ukrainian and English. The first part works today, in draft. The second part (the reference set and the test kit) is planned work: see [ROADMAP.md](ROADMAP.md).

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25300229.svg)](https://doi.org/10.5281/zenodo.25300229)

**Status: v0.1 (draft).** Not validated by independent experts. Published for criticism.

**If you think an AI score about a person must come with evidence, star this repository.** A star helps assessors, researchers and funders find the project.

| | |
|---|---|
| How it works, in plain words | [kovaienko.github.io/open-yardstick/demo/how-it-works.html](https://kovaienko.github.io/open-yardstick/demo/how-it-works.html) |
| Reference baseline scorer (in the browser) | [kovaienko.github.io/open-yardstick/demo](https://kovaienko.github.io/open-yardstick/demo/) |
| Use it in Claude Code | [one command](#use-it-in-claude-code) |

## The problem

AI tools now score how people give feedback, set goals and handle conflict at work. The person who gets the score usually cannot see the evidence behind it. Nobody outside the vendor can check if the scorer agrees with human experts, gives the same result twice, or treats Ukrainian and English the same.

## The rule

**No quote, no judgement.** A scorer may say that a person showed a skill, or worked against it, only if it gives the person's exact words and where they said them. Then anyone can check the judgement against the transcript.

## The model in one table

| Level | What it is | Example |
|---|---|---|
| Competency | A stable ability that shows in different situations | Giving feedback |
| Behavioural indicator | One observable move in speech; the unit of evidence | "The speaker describes concrete actions or words of the colleague, not traits." |
| Contextual indicator | A concrete result that one scenario expects | "Name the release date that was missed." |

Each judgement is one of four: `observed`, `counter_evidence`, `not_observed`, `insufficient_evidence`. The first two need an exact quote. A model finds and quotes the evidence; explicit rules check it. Details: [docs/how-it-works.md](docs/how-it-works.md).

## What is here today

| Part | What it is |
|---|---|
| [Taxonomy](taxonomy/) | Six competencies of workplace conversation and 35 observable indicators, in English and Ukrainian, with synthetic examples. |
| How to assess each skill | One page for each competency, with every indicator and an example: [giving feedback](taxonomy/feedback.md), [setting a goal](taxonomy/goal-setting.md), [setting a task](taxonomy/task-setting.md), [coaching](taxonomy/coaching.md), [negotiating](taxonomy/negotiation.md), [holding a difficult conversation](taxonomy/difficult-conversation.md). In Ukrainian: [taxonomy/uk/](taxonomy/uk/). |
| [Evidence format](evidence-format/) | A JSON Schema for one evidence record: indicator, judgement, exact quote, quote location, rationale, scorer. Two synthetic example files. |
| [Validator and rules](tools/) | `validate.py` checks a file against the schema and the taxonomy, and every quote character by character. `finalize.py` applies the open rules to a scorer's draft. |
| [Reference baseline scorer](demo/) | A browser page in Ukrainian and English. A model from OpenRouter, OpenAI, Anthropic or Google Gemini finds the evidence with your own key, and the open rules check every quote. |
| [Claude Code plugin](skills/) | `/open-yardstick:assess` judges a transcript file on your computer, with Claude as the scorer and the same rules. |
| [How it works](docs/how-it-works.md) | The three levels, the four judgements, how a decision is made, and what a rule cannot catch. |
| [How a decision is made](docs/how-a-decision-is-made.md) | The six stages of the SoftTrainer engine, the kind of model at each stage, and what each stage does. |
| [Risk controls](docs/risk-controls.md) | Each risk, its control, and what the control cannot catch. Also the risks with no control yet. |
| [Limitations](docs/limitations.md) | What is not validated, and the known failures of the engine. |

## What is not here yet

- **A reference set:** conversations in Ukrainian and English, scored blind by professional assessors.
- **A test kit:** a tool that runs any scorer on the reference set and reports agreement with experts, stability on a second run, and the gap between the two languages.
- **Independent expert validation** of the taxonomy and of any scorer, ours included.

## What stays closed, and why

The prompts, thresholds and code of the SoftTrainer engine stay closed. Every real conversation stays closed. [docs/open-and-closed.md](docs/open-and-closed.md) gives the reason for each closed item. Each judgement carries its quote, so you can check it without the prompts.

## Use it

### In the browser

Open [the reference baseline scorer](https://kovaienko.github.io/open-yardstick/demo/), choose a provider, paste your API key, load an example or paste a transcript (each turn starts with `L:` for the person you assess or `C:` for the counterpart), and click "Find the evidence". The key and the transcript go only from your browser to the provider that you choose. Do not paste a real conversation without the consent of the people in it.

To run the same page on your computer:

```bash
git clone https://github.com/kovaIenko/open-yardstick.git && python3 -m http.server 8000 --directory open-yardstick/demo
```

Then open `http://localhost:8000`.

### Use it in Claude Code

Install the plugin with one command (Claude Code 2.1.275 or later):

```bash
claude plugin install open-yardstick --marketplace kovaIenko/open-yardstick
```

Or, inside Claude Code: `/plugin install open-yardstick --marketplace kovaIenko/open-yardstick`.

Then, in any folder with a transcript:

- `/open-yardstick:assess conversation.txt` - Claude reads the conversation, judges each indicator of the matching competency with exact quotes, and `finalize.py` applies the open rules. You get a report and `conversation.evidence.json`.
- `/open-yardstick:demo` - starts the browser scorer on your computer.

The transcript goes to the model of your Claude Code account. The scripts need Python 3 and [uv](https://docs.astral.sh/uv/) (or `pip install jsonschema pyyaml`).

### Check the format and run the tests

```bash
uv run python tools/validate.py evidence-format/examples/*.json
```

```bash
uv run pytest tools -q
```

### For AI agents

[llms.txt](llms.txt) lists each page of this repository with one line about it. `tools/build_pages.py` writes `llms.txt` and the competency pages from `taxonomy/competencies.yaml`. To cite the project, use [CITATION.cff](CITATION.cff) or the DOI [10.5281/zenodo.25300229](https://doi.org/10.5281/zenodo.25300229). The DOI covers all versions.

## Who makes this

[Ruslan Kovalenko](https://www.linkedin.com/in/kovaienko), co-founder and CEO of [SoftTrainer](https://thesofttrainer.com).

Open Yardstick comes from SoftTrainer, a platform where people practise difficult workplace conversations with AI characters, by voice, in Ukrainian and English. After each practice the person gets a report, and each judgement in it carries the person's own quote. This repository opens the rules behind that report. The open parts work without SoftTrainer.

**Conflict of interest:** SoftTrainer sells a scorer that this standard will test. So the test protocol will be published before any test, and SoftTrainer's result will be published whatever it is, next to the others.

Background research: 130+ interviews with HR and learning leaders in 18 countries, "The Soft Skills Measurement Gap", [DOI 10.5281/zenodo.21791000](https://doi.org/10.5281/zenodo.21791000).

## How to criticise this

Open an [issue](https://github.com/kovaIenko/open-yardstick/issues/new). Name the file and the line, and say what is wrong or missing. Criticism of the taxonomy from assessors and psychometricians is the most useful.

## Licences

- Code, schema and the Claude Code plugin: [Apache-2.0](LICENSE).
- Taxonomy and documents: [CC BY 4.0](LICENSE-docs).
- The Onest font in `demo/fonts/`: [SIL Open Font License 1.1](demo/fonts/OFL.txt).
- The SoftTrainer name and wordmark are not under these licences.
