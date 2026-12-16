# Taxonomy - v0.1 (draft)

This is the taxonomy of one vendor. It is a draft for criticism.

`competencies.yaml` lists the six competencies that the SoftTrainer engine reports on today.

Each competency has its own page with every indicator and an example: [giving feedback](feedback.md), [setting a goal](goal-setting.md), [setting a task](task-setting.md), [coaching](coaching.md), [negotiating](negotiation.md), [holding a difficult conversation](difficult-conversation.md). The Ukrainian pages are in [uk/](uk/). `tools/build_pages.py` writes these pages from `competencies.yaml`.

## Competency

A competency is one skill of conversation, for example "giving feedback". Each competency has a stable `id` (`c-<slug>`), a name and a plain definition in English and Ukrainian, and the public method that it follows, for example SBI for feedback.

## Indicator

An indicator is one signal that a person can show in what they say. Each indicator has a stable `id` (`c-<slug>.i<nn>`), a `signal` (`signal_uk` in Ukrainian), a `polarity` and two synthetic example sentences.

- A `positive` indicator is a move that the method asks for.
- A `negative` indicator is a move that works against the method.

## Contextual indicators

A contextual indicator is a concrete result that one scenario expects, for example "name the release date that was missed". It belongs to the scenario, not to this taxonomy.

## Why an indicator must be observable in a quote

A judgement about a person must point to words that the person said. Nobody can check a trait or an intention against a transcript. So each signal describes a move in speech. A reader can take the quote and decide if it shows the signal.

## Known limits

- The current engine does not run a separate detector for negative indicators. It shows such a line as a point to watch.
- Independent experts have not reviewed this taxonomy yet.

## Licence

CC BY 4.0. See `../LICENSE-docs`.
