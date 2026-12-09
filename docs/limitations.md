# Limitations - v0.1 (draft)

Read this before you trust any score from the engine or the demo.

## Not done yet

- **No independent expert validation.** Nobody outside the vendor has compared the engine's judgements with blind expert judgements.
- **No public reference set.** The set of conversations scored by experts in Ukrainian and English does not exist yet. The examples here are two short synthetic conversations.
- **No test kit.** Nothing here measures agreement with experts, stability or the gap between languages yet. See `../ROADMAP.md`.
- **One vendor's taxonomy.** The six competencies come from the methodology of one company. Other methods exist.

## How the engine decides today

A model finds and quotes the evidence, and rules check it. But the report model still proposes the competency level. A rule can keep the level, lower it or withhold it. A rule does not compute the level from the evidence yet. An earlier per-indicator read in the background is off since September 2026.

## The 2026 client critique

In 2026 the focus group of a client company criticised the scoring in writing. The main errors were:

- The engine read a line out of the context of the conversation.
- The engine gave credit for a stock phrase of empathy.
- The engine counted one line twice.

## What changed after it

From August to October 2026 the engine was rebuilt:

- The credit model sees the lines before each judged line.
- Every credit and every point needs a quote that a rule finds in the learner's line.
- Rules refuse credit for a bare agreement.
- One learner line gives one point on a card.
- A learner question counts as a behaviour only if the line itself does the behaviour.

These changes fix the cases that the critique found. Nobody has measured if they fix the error rate in general.
