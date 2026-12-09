# Risk controls - v0.1 (draft)

This table lists only the controls that run in the SoftTrainer engine in production today (December 2026). The stage numbers refer to `how-a-decision-is-made.md`.

| Risk | Control | What the control cannot catch |
|---|---|---|
| The model invents a quote. | Stages 3 and 5: a rule looks for the quoted words in the learner's line at that turn. If the words are not there, the credit or the point is removed. | A real quote that the model reads wrongly. The words exist, but they do not show the behaviour. |
| A judgement without evidence. | Stage 5: a level stays only when enough different learner lines back it. A level that says "the behaviour came" also needs a line that shows the behaviour. | A level that has enough quotes, but the quotes are weak. The rule counts lines. It does not judge their strength. |
| A question counted as the behaviour. | Stage 5: for a point on a learner question, the decision model answers whether the line does the behaviour or only asks for it. | A wrong answer of the decision model. |
| Credit for a bare agreement. | Stage 3: a rule refuses credit when the learner only agrees with a plan that the character said. | Other forms of agreement that the rules do not list. |
| One line counted twice. | Stage 5: one point for each learner line on a card. | The same line on the cards of two competencies. |
| A point on the wrong competency. | Stage 5: a point that names an indicator of another competency is removed. | A point with no indicator name. It stays. |
| The model states a fact that the conversation does not give, for example a number in advice. | Stage 6: the model is asked again. If the fact stays, the sentence is removed. | A wrong fact without a number or a unit of time, money or share. |
| The report speaks about a third person or uses a wrong gender for the learner. | Stage 6: the model is asked again. | Forms that the rule does not look for. |
| Score, band and verdict tell different stories. | Stage 6: rules make them agree. | A consistent report that is wrong in all three. |
| A half-written report reaches the person. | Stage 6: a report is written whole or not at all. | Nothing. The person waits for a new attempt. |
| The model changes which competency a row belongs to. | The server writes the competency id on each row. The model never writes it. | Nothing within this risk. |

## Risks with no control in production today

These risks are real. The engine has no control for them yet. Open Yardstick is the plan to measure them.

| Risk | State today |
|---|---|
| A different result on a second run of the same conversation. | No re-run check. The report model runs at a low temperature, and stage 3 fixes the step states, but nobody measured the stability. |
| The bias of one model vendor. | Stages 3 and 4 use one vendor. There is no second vendor in the scoring path. |
| A difference between Ukrainian and English. | Not measured. |
| A long answer scored higher than a short one. | Not measured. Credit needs the words of a task part, not length, but nobody tested this. |
