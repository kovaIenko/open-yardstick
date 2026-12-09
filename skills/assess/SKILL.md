---
name: assess
description: Use when the user wants to judge a workplace conversation (feedback, goal setting, task setting, coaching, negotiation or a difficult conversation) against the Open Yardstick taxonomy, with the exact quote behind each judgement. The user gives a transcript file or pastes the conversation.
---

# Open Yardstick: assess a conversation

Release v0.1 (draft). You are the scorer. You find and quote the evidence. The open rules of `tools/finalize.py` then check every quote. **No quote, no judgement.**

This is a baseline. It is not the SoftTrainer engine, and nobody has validated it against human experts. Say so in your report.

## Where the files are

The plugin root is two folders above the base directory of this skill. Call it `ROOT`. You need:

- `ROOT/taxonomy/competencies.yaml`: the competencies and their indicators.
- `ROOT/tools/finalize.py`: the rules and the validator.

## Steps

1. **Get the conversation.** Read the file that the user named, or take the text that the user pasted. If there is no conversation, ask for one. If the conversation is about real people, remind the user that it goes to the model of their Claude Code account, and that they need the consent of the people in it.
2. **Find the learner.** The learner is the person you assess. If the transcript does not make it clear, ask the user which speaker it is.
3. **Make the turns.** Split the conversation into turns in order. Each turn is `{"speaker": "learner"}` or `{"speaker": "counterpart"}` with its `text`. Copy the text exactly. Do not correct spelling, do not translate, do not shorten. Drop speaker names and time stamps from the text.
4. **Choose one competency.** Read the taxonomy. Choose the competency that the conversation practises. If two or more fit, ask the user, and show the six names.
5. **Judge each indicator** of that competency. Give exactly one record for each indicator:
   - `observed`: a learner line shows the signal.
   - `counter_evidence`: a learner line shows the opposite of the signal.
   - `not_observed`: the learner had a clear opportunity and did not take it.
   - `insufficient_evidence`: there was no clear chance, or there is too little to judge.

   Rules:
   - For `observed` and `counter_evidence`, copy the learner's words exactly, character by character, from one learner turn, and give that turn's index (from 0). Copy at least a few words.
   - If you cannot quote, you cannot use `observed` or `counter_evidence`.
   - A negative indicator describes a harmful move. If the learner makes that move, the judgement is `observed`.
   - Do not judge the length of a line, its politeness or its style, unless the signal asks for it.
   - Write each `rationale` in one or two short sentences, in the language of the conversation.
6. **Write the draft** to `<name>.draft.json` in the current folder, where `<name>` is the transcript's file name without its extension (or `conversation`):

   ```json
   {
     "competency_id": "c-feedback",
     "language": "uk",
     "synthetic": false,
     "record_prefix": "rec",
     "scorer": {"name": "claude-code", "version": "<your model name>", "kind": "llm"},
     "turns": [{"speaker": "learner", "text": "..."}],
     "records": [{"indicator_id": "c-feedback.i01", "judgement": "observed", "turn_index": 0, "quote": "...", "rationale": "..."}]
   }
   ```

   `language` is `uk` or `en`. Set `synthetic` to `true` only when the user says that the conversation is invented.
7. **Run the rules:**

   ```bash
   uv run --project "ROOT" python "ROOT/tools/finalize.py" "<name>.draft.json" -o "<name>.evidence.json"
   ```

   If `uv` is not installed, run `python3 -m pip install jsonschema pyyaml` once, then the same command with `python3` in place of `uv run --project "ROOT" python`. The command prints every rule that acted and ends with `ok` or `FAIL`. If it fails, fix the draft (not the rules) and run it again.
8. **Report** to the user, in the language of the conversation:
   - the competency;
   - the judgements in four groups (what went well, what to watch, not said, too little to judge), each with the indicator's signal, the quote and its turn, and the rationale;
   - every rule that acted, in plain words;
   - the path of `<name>.evidence.json`;
   - one line: this is a baseline, not validated by experts, and not the SoftTrainer engine.

Do not add a score or a level. The open format has none yet.
