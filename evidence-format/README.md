# Evidence format - v0.1 (draft)

**No quote, no judgement.**

A scorer can judge a signal only if it gives the person's exact words. Anyone can then find those words in the transcript and check the judgement.

## One evidence record

`schema.json` defines one record. It is JSON Schema, draft 2020-12.

| Field | Rule |
|---|---|
| `record_id` | Required. |
| `taxonomy_version` | Required. The version of `taxonomy/competencies.yaml`. |
| `competency_id`, `indicator_id` | Must exist in the taxonomy, and the indicator must belong to the competency. |
| `judgement` | `observed`, `counter_evidence`, `not_observed` or `insufficient_evidence`. |
| `quote` | Required and not empty for `observed` and `counter_evidence`. |
| `quote_location` | `turn_index`, `char_start`, `char_end`. The quote must be exactly `turns[turn_index].text[char_start:char_end]`, from a learner turn. |
| `language` | `uk` or `en`. |
| `rationale` | One or two sentences. |
| `scorer` | `name`, `version`, `kind` (`llm`, `classifier`, `rules` or `human`). |

## The four judgements

- `observed`: the quote shows the signal.
- `counter_evidence`: the quote shows the opposite of the signal.
- `not_observed`: the conversation gave a chance for the signal, and the person did not use it.
- `insufficient_evidence`: the conversation gives too little to judge. A scorer must use this, and not a guess.

## Example files

Each file in `examples/` has `synthetic: true`, a `language`, the `turns` of one conversation and its `records`. We wrote both conversations for this repository. Nobody said them in a real session.

## How it differs from the SoftTrainer engine today

The engine keeps the turn of each quote, but not the character offsets. It keeps positive and negative points in two lists, not one list with a `judgement` field. The open format adds offsets so that a machine can check every quote.


To check a file, see "Try it" in the top `README.md`.
