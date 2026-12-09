# Taxonomy - v0.1 (draft)

This is the taxonomy of one vendor. It is a draft for criticism.

The file `competencies.yaml` lists six competencies of workplace conversation. The SoftTrainer engine reads its reports against these six today.

## Competency

A competency is one skill of conversation, for example "giving feedback". Each competency has a stable `id` (`c-<slug>`), a name and a plain definition in English and Ukrainian, and the public method that it follows, for example SBI for feedback.

## Indicator

An indicator is one signal that a person can show in what they say. Each indicator has a stable `id` (`c-<slug>.i<nn>`), a `signal` (`signal_uk` in Ukrainian), a `polarity` and two synthetic example sentences.

- A `positive` indicator is a move that the method asks for.
- A `negative` indicator is a move that works against the method.

## Why an indicator must be observable in a quote

A judgement about a person must point to words that the person said. If an indicator describes a trait or an intention, nobody can check it against a transcript. So each signal describes a move in speech. A reader can take the quote and decide if it shows the signal.

## Known limits

- The current engine does not run a separate detector for negative indicators. It shows such a line as a point to watch.
- Independent experts have not reviewed this taxonomy yet.

## Licence

CC BY 4.0. See `../LICENSE-docs`.
