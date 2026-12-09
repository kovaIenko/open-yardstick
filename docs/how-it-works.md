# How Open Yardstick works - v0.1 (draft)

Open Yardstick describes how an AI system may judge a conversation skill, so that anyone can check the judgement. It has one central rule: **no quote, no judgement.**

## 1. Three levels of a skill

| Level | What it is | Example (giving feedback) | In the open taxonomy |
|---|---|---|---|
| **Competency** | A stable ability. It shows in different situations, not in one scene only. | Giving feedback | Yes, 6 competencies |
| **Behavioural indicator** | One observable move in speech that shows the competency. It is the unit of evidence. | "The speaker describes concrete actions or words of the colleague, not traits." | Yes, 35 indicators |
| **Contextual indicator** | A concrete result that one scenario expects. It makes sense only inside that scenario. | In a scenario about a late release: "name the release date that was missed". | No. Each scenario has its own. |

**Why three levels.** A list of what a person did in one scene is not a picture of their skill. The contextual level tells what the person did in this case. The indicator and the competency levels tell what that says about the skill. So everything that is counted and reported uses the two upper levels. The contextual level only helps to find the evidence.

**Positive and negative indicators.** A positive indicator is a move that the method asks for. A negative indicator is a move that works against it, for example a label about the person instead of a description of an action.

## 2. Evidence

Each judgement is one evidence record about one indicator. A record has one of four judgements:

| Judgement | Meaning | Quote |
|---|---|---|
| `observed` | A line of the person shows the signal. | Required |
| `counter_evidence` | A line of the person shows the opposite of the signal. | Required |
| `not_observed` | The conversation gave a clear chance, and the person did not use it. | None |
| `insufficient_evidence` | There was no clear chance, or there is too little to judge. | None |

A quote is the person's exact words, with the turn and the character position. A machine can check it against the transcript. The fourth judgement is important: a scorer that must answer every question starts to guess.

## 3. How a decision is made

A model finds and quotes the evidence. Explicit rules check it. A rule can refuse a judgement, correct the location of its quote, or withhold a level. A rule never turns "no evidence" into a positive or a negative judgement.

1. **Transcript.** The conversation becomes turns, with the speaker of each turn.
2. **Evidence.** A model reads the lines of the person and, for each indicator, gives a judgement and a quote.
3. **Rules.** The rules check each record:
   - the quote is the exact words of the person, not of the other speaker;
   - the indicator belongs to the competency;
   - a judgement without a quote becomes `insufficient_evidence`;
   - an indicator with no record gets `insufficient_evidence`.
4. **Result.** The person sees each judgement with its quote and every rule that acted.

The SoftTrainer engine does this in six stages, with three kinds of model, and adds more rules, for example one point for each learner line. See [how-a-decision-is-made.md](how-a-decision-is-made.md). In the engine today, the report model still proposes the competency level. Rules can keep it, lower it or withhold it. They do not compute it from the evidence yet.

The reference baseline scorer in this repository uses one model of your choice and the same quote rule. It is not the engine.

## 4. What a rule can catch, and what it cannot

A rule can catch:

- an invented quote;
- a quote from the other speaker;
- an indicator from another competency;
- a judgement with no quote.

A rule cannot catch a real quote that the model reads wrongly. In our own test, a model counted the line "you did well, you try hard" as specific recognition, although it is general praise of effort. The words exist, so the quote rule accepts them. Only a comparison with human experts finds this kind of error. That is why the reference set comes next.

## 5. What is open and what is closed

Open: the taxonomy, the evidence format, the validator, the reference baseline scorer and its prompt, the stages of the engine, its risk controls and its known failures.

Closed: the prompts, thresholds and code of the SoftTrainer engine, every real conversation, client names and internal benchmark results. [open-and-closed.md](open-and-closed.md) gives the reason for each item.

## 6. What is not done yet

- No independent expert validation.
- No public reference set.
- No test kit for agreement with experts, stability and the gap between Ukrainian and English.

See [../ROADMAP.md](../ROADMAP.md).
