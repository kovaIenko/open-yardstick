"""Tests for finalize: the rules that check a scorer's draft records, and real-file validation."""

import json
from pathlib import Path

from finalize import finalize
from validate import validate

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = ROOT / "evidence-format" / "schema.json"
TAXONOMY = ROOT / "taxonomy" / "competencies.yaml"

TURNS = [
    {"speaker": "learner", "text": "I want to talk about the demo on Thursday."},
    {"speaker": "counterpart", "text": "Okay."},
    {"speaker": "learner", "text": "You answered the price question before my slide."},
    {"speaker": "counterpart", "text": "I thought it would help."},
    {"speaker": "learner", "text": "You are careless with clients."},
]


def _draft(records, synthetic=False):
    return {
        "competency_id": "c-feedback",
        "language": "en",
        "synthetic": synthetic,
        "scorer": {"name": "claude-code", "version": "test", "kind": "llm"},
        "turns": TURNS,
        "records": records,
    }


def _record(out, indicator):
    return next(r for r in out["records"] if r["indicator_id"] == indicator)


def test_exact_quote_gets_offsets():
    out, log = finalize(_draft([{"indicator_id": "c-feedback.i03", "judgement": "observed", "turn_index": 2,
                                 "quote": "You answered the price question", "rationale": "An action."}]), TAXONOMY)
    record = _record(out, "c-feedback.i03")
    loc = record["quote_location"]
    assert record["judgement"] == "observed"
    assert TURNS[loc["turn_index"]]["text"][loc["char_start"]:loc["char_end"]] == record["quote"]


def test_quote_not_in_a_learner_line_is_refused():
    out, log = finalize(_draft([
        {"indicator_id": "c-feedback.i03", "judgement": "observed", "turn_index": 2,
         "quote": "You answered the cost question", "rationale": "x"},
        {"indicator_id": "c-feedback.i05", "judgement": "observed", "turn_index": 3,
         "quote": "I thought it would help", "rationale": "x"},
    ]), TAXONOMY)
    for indicator in ("c-feedback.i03", "c-feedback.i05"):
        record = _record(out, indicator)
        assert record["judgement"] == "insufficient_evidence"
        assert "quote" not in record
        assert record["rationale"].startswith("Rule:")
    assert any("not found" in line for line in log)


def test_quote_in_another_learner_turn_is_moved():
    out, log = finalize(_draft([{"indicator_id": "c-feedback.i08", "judgement": "observed", "turn_index": 0,
                                 "quote": "You are careless with clients", "rationale": "A label."}]), TAXONOMY)
    assert _record(out, "c-feedback.i08")["quote_location"]["turn_index"] == 4


def test_unknown_dropped_and_missing_filled():
    out, log = finalize(_draft([{"indicator_id": "c-none.i99", "judgement": "observed", "quote": "x"}]), TAXONOMY)
    assert len(out["records"]) == 8
    assert {r["judgement"] for r in out["records"]} == {"insufficient_evidence"}
    assert any("c-none.i99" in line for line in log)


def test_real_conversation_needs_allow_real(tmp_path):
    out, _ = finalize(_draft([{"indicator_id": "c-feedback.i02", "judgement": "observed", "turn_index": 0,
                               "quote": "the demo on Thursday", "rationale": "A specific event."}]), TAXONOMY)
    path = tmp_path / "evidence.json"
    path.write_text(json.dumps(out), encoding="utf-8")
    assert any("synthetic must be true" in e for e in validate(path, SCHEMA, TAXONOMY))
    assert validate(path, SCHEMA, TAXONOMY, allow_real=True) == []


def test_rule_rationales_follow_the_language():
    draft = _draft([{"indicator_id": "c-feedback.i03", "judgement": "observed", "turn_index": 2,
                     "quote": "not in the transcript", "rationale": "x"}])
    draft["language"] = "uk"
    out, _ = finalize(draft, TAXONOMY)
    assert _record(out, "c-feedback.i03")["rationale"].startswith("Правило:")
    assert _record(out, "c-feedback.i01")["rationale"].startswith("Скорер не дав")
