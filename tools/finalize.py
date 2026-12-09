"""Turn a scorer's draft into checked evidence records.

Release v0.1 (draft). Licence: Apache-2.0.

A scorer (a person, a model, or Claude in Claude Code) writes a draft: the turns of one
conversation and, for each indicator, a judgement with a quote and a turn index. This
script applies the open rules, the same rules as demo/rules.js:

- No quote, no judgement. An "observed" or "counter_evidence" record whose quote is not
  the exact words of a learner turn becomes "insufficient_evidence".
- If the exact quote is in one other learner turn, the location moves there.
- A record for an indicator that the competency does not have is dropped.
- An indicator with no record gets "insufficient_evidence".

Then it adds the character offsets of each quote and validates the result.

Usage:
    python tools/finalize.py draft.json -o evidence.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import yaml

from validate import DEFAULT_SCHEMA, DEFAULT_TAXONOMY, validate

JUDGEMENTS = ("observed", "counter_evidence", "not_observed", "insufficient_evidence")
QUOTED = ("observed", "counter_evidence")

# The rationales that the rules write follow the language of the conversation.
SAY = {
    "en": {"rule": "Rule:", "said": "The scorer said:", "nothing": "nothing",
           "no_record": "The scorer gave no record for this indicator.", "no_rationale": "The scorer gave no rationale.",
           "bad": "the judgement is not one of the four allowed values.", "no_quote": "no quote, no judgement.",
           "not_found": "the quote is not in any learner line, so there is no judgement."},
    "uk": {"rule": "Правило:", "said": "Скорер казав:", "nothing": "нічого",
           "no_record": "Скорер не дав запису для цього індикатора.", "no_rationale": "Скорер не дав пояснення.",
           "bad": "судження не входить до чотирьох дозволених.", "no_quote": "немає цитати - немає судження.",
           "not_found": "цитати немає в жодній репліці людини, тому судження немає."},
}


def _find(quote: str, turn_index: object, turns: list[dict]) -> tuple[dict, bool] | None:
    def at(i: int) -> dict | None:
        if not 0 <= i < len(turns) or turns[i].get("speaker") != "learner":
            return None
        start = turns[i]["text"].find(quote)
        return None if start < 0 else {"turn_index": i, "char_start": start, "char_end": start + len(quote)}

    if isinstance(turn_index, int):
        here = at(turn_index)
        if here:
            return here, False
    hits = [hit for hit in (at(i) for i in range(len(turns))) if hit]
    return (hits[0], True) if len(hits) == 1 else None


def finalize(draft: dict, taxonomy_path: Path) -> tuple[dict, list[str]]:
    """Return the checked evidence file and the log of every rule that acted."""
    taxonomy = yaml.safe_load(Path(taxonomy_path).read_text(encoding="utf-8"))
    version = str(taxonomy["version"])
    competency = next(c for c in taxonomy["competencies"] if c["id"] == draft["competency_id"])
    turns = draft["turns"]
    language = draft["language"]
    say = SAY.get(language, SAY["en"])
    scorer = draft.get("scorer") or {"name": "unknown", "version": "0", "kind": "llm"}
    log: list[str] = []

    known = {i["id"] for i in competency["indicators"]}
    by_indicator: dict[str, dict] = {}
    for r in draft.get("records") or []:
        indicator = r.get("indicator_id")
        if indicator not in known:
            log.append(f"Dropped a record with an unknown indicator_id {indicator!r}.")
        elif indicator in by_indicator:
            log.append(f"{indicator}: more than one record. The rule keeps the first.")
        else:
            by_indicator[indicator] = r

    records = []
    for n, indicator in enumerate(competency["indicators"], 1):
        r = by_indicator.get(indicator["id"])
        record = {
            "record_id": f"{draft.get('record_prefix', 'rec')}-{n:02d}",
            "taxonomy_version": version,
            "competency_id": competency["id"],
            "indicator_id": indicator["id"],
            "judgement": "insufficient_evidence",
            "language": language,
            "rationale": "",
            "scorer": scorer,
        }
        records.append(record)
        if r is None:
            record["rationale"] = say["no_record"]
            log.append(f"{indicator['id']}: no record. Rule: insufficient_evidence.")
            continue
        said = str(r.get("rationale") or "").strip()
        record["rationale"] = (said or say["no_rationale"])[:400]

        def refuse(why: str) -> None:
            record["rationale"] = f"{say['rule']} {why} {say['said']} {said or say['nothing']}"[:400]

        judgement = r.get("judgement")
        if judgement not in JUDGEMENTS:
            log.append(f"{indicator['id']}: unknown judgement {judgement!r}. Rule: insufficient_evidence.")
            refuse(say["bad"])
            continue
        if judgement not in QUOTED:
            record["judgement"] = judgement
            continue
        quote = str(r.get("quote") or "")
        if not quote.strip():
            log.append(f"{indicator['id']}: {judgement} with no quote. Rule: insufficient_evidence.")
            refuse(say["no_quote"])
            continue
        hit = _find(quote, r.get("turn_index"), turns)
        if hit is None:
            log.append(f"{indicator['id']}: quote not found in any learner line. Rule: insufficient_evidence.")
            refuse(say["not_found"])
            continue
        location, moved = hit
        if moved:
            log.append(f"{indicator['id']}: the quote is in learner turn {location['turn_index']}. Rule: location corrected.")
        record.update({"judgement": judgement, "quote": quote, "quote_location": location})

    out = {
        "release": "v0.1 (draft)",
        "synthetic": bool(draft.get("synthetic", False)),
        "taxonomy_version": version,
        "language": language,
        "note": "Checked by tools/finalize.py. The rules checked every quote. Nobody validated the judgements.",
        "turns": turns,
        "records": records,
    }
    return out, log


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("draft", type=Path)
    parser.add_argument("-o", "--output", type=Path, required=True)
    args = parser.parse_args(argv)

    out, log = finalize(json.loads(args.draft.read_text(encoding="utf-8")), DEFAULT_TAXONOMY)
    args.output.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Rules:" if log else "Rules: none had to act.")
    for line in log:
        print(f"  - {line}")
    errors = validate(args.output, DEFAULT_SCHEMA, DEFAULT_TAXONOMY, allow_real=True)
    for error in errors:
        print(f"  ! {error}")
    print(f"{'ok' if not errors else 'FAIL'} {args.output}")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
