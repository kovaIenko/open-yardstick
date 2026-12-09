# How a decision is made - v0.1 (draft)

This document describes how the SoftTrainer engine judges conversation skills in production, in December 2026.

The principle: a model finds and quotes the evidence, and explicit rules check it. A rule can refuse a judgement, lower it or withhold it. A judgement without a quote does not reach the person. In this version of the engine, the report model still proposes the competency level. A rule does not compute the level from the evidence yet. See `limitations.md`.

```text
voice -> [1 speech-to-text] -> learner lines
learner lines -> [2 line reading] -> typed answers per line
learner lines -> [3 task credit]  -> credited task parts, each with a quote
transcript + 3 -> [4 report model] -> one card per competency: points, quotes, proposed level
cards -> [5 card rules] -> checked cards
checked cards -> [6 text rules] -> the report that the person sees
```

## 1. Speech-to-text

- In: the learner's voice during a practice conversation with an AI character.
- Does: turns speech into text, one learner line for each turn.
- Out: the transcript. Model kind: speech-to-text model. Vendor: OpenAI.

## 2. Line reading

- In: one learner line and the conversation before it.
- Does: answers typed questions about the line, for example "does this line ask a question".
- Out: one stored reading of each line. Later stages use it and do not read the words again. Model kind: decision model (a classifier). Vendor: TypeSafe, model family Jev.

## 3. Task credit

- In: one learner line, the earlier lines of the conversation, and the parts of the learner's task (for example "name the deadline").
- Does: a model names the parts that the line states and quotes the learner's words for each part. A rule accepts a part only when it finds the quoted words in that line. Other rules refuse a credit, for example for a bare "yes" to a plan that only the character said.
- Out: the credited parts, each with its quote and turn. Model kind: LLM, then rules. Vendor: OpenAI, GPT family.

## 4. Report model

- In: the transcript, the scenario, the competencies of the scenario with their methods, and the result of stage 3.
- Does: writes one card for each competency. A card has points that went well, points to watch, the state of each method step, and a proposed level.
- Out: draft cards. Each point carries a quote and a turn. Model kind: LLM. Vendor: OpenAI, GPT family.

## 5. Card rules

- In: the draft cards and the transcript.
- Does: removes a point when its quote is not the learner's own words at that turn. Removes a point that names an indicator of another competency. Keeps one point for each learner line. Uses the step state from stage 3 when stage 3 recorded one. Withholds the level when too few different learner lines back it. Asks the decision model whether a learner question shows the behaviour or only asks for it.
- Out: cards that agree with the transcript. Model kind: rules, with one question to the decision model.

## 6. Text rules

- In: the checked cards and the summary.
- Does: asks the model one more time when the text states a number that the conversation does not give, names a third person, or uses a wrong grammatical gender for the learner. Removes the sentence if the second answer has the same problem. Makes the score, the band and the verdict agree.
- Out: the report. If a part of the report fails after its retry, the person gets no report, and the next request writes it again.

## What this document does not give

It does not give prompts, thresholds, model versions or code. `open-and-closed.md` explains why.
