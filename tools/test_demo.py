"""Tests for the browser demo: its data file and the rules that check the model's answer."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from build_demo import build_data_js
from validate import validate

ROOT = Path(__file__).resolve().parent.parent
RULES = ROOT / "demo" / "rules.js"
SCHEMA = ROOT / "evidence-format" / "schema.json"
TAXONOMY = ROOT / "taxonomy" / "competencies.yaml"

NODE = shutil.which("node")
needs_node = pytest.mark.skipif(NODE is None, reason="node is not installed")


def test_data_js_is_up_to_date():
    assert (ROOT / "demo" / "data.js").read_text(encoding="utf-8") == build_data_js(), (
        "demo/data.js is out of date: run `uv run python tools/build_demo.py`"
    )


def _run_rules(model_output: dict, transcript: str, competency_id: str = "c-feedback", language: str = "en") -> dict:
    script = f"""
const R = require({json.dumps(str(RULES))});
const data = {build_data_js().split("window.OY_DATA = ", 1)[1].rstrip().rstrip(";")};
const competency = data.taxonomy.competencies.find(c => c.id === {json.dumps(competency_id)});
const parsed = R.parseTranscript({json.dumps(transcript)});
const out = R.applyRules({json.dumps(json.dumps(model_output))}, competency, parsed.turns, {json.dumps(language)},
  data.taxonomy.version, {{name: "test", version: "0", kind: "llm"}});
process.stdout.write(JSON.stringify({{turns: parsed.turns, records: out.records, log: out.log, events: out.events}}));
"""
    result = subprocess.run([NODE, "-e", script], capture_output=True, text=True, check=True)
    return json.loads(result.stdout)


TRANSCRIPT = (
    "L: I want to talk about the demo on Thursday.\n"
    "C: Okay.\n"
    "L: You answered the price question before my slide.\n"
    "C: I thought it would help.\n"
    "L: You are careless with clients."
)


def _record(out: dict, indicator: str) -> dict:
    return next(r for r in out["records"] if r["indicator_id"] == indicator)


@needs_node
def test_exact_quote_is_kept_with_offsets():
    out = _run_rules(
        {"records": [{"indicator_id": "c-feedback.i03", "judgement": "observed", "turn_index": 2,
                      "quote": "You answered the price question", "rationale": "An action."}]},
        TRANSCRIPT,
    )
    record = _record(out, "c-feedback.i03")
    assert record["judgement"] == "observed"
    loc = record["quote_location"]
    assert out["turns"][loc["turn_index"]]["text"][loc["char_start"]:loc["char_end"]] == record["quote"]


@needs_node
def test_changed_quote_becomes_insufficient_evidence():
    out = _run_rules(
        {"records": [{"indicator_id": "c-feedback.i03", "judgement": "observed", "turn_index": 2,
                      "quote": "You answered the cost question", "rationale": "An action."}]},
        TRANSCRIPT,
    )
    record = _record(out, "c-feedback.i03")
    assert record["judgement"] == "insufficient_evidence"
    assert "quote" not in record
    assert record["rationale"].startswith("Rule:")
    assert any("not found" in line for line in out["log"])


@needs_node
def test_quote_in_another_learner_turn_is_moved():
    out = _run_rules(
        {"records": [{"indicator_id": "c-feedback.i08", "judgement": "observed", "turn_index": 2,
                      "quote": "You are careless with clients", "rationale": "A label."}]},
        TRANSCRIPT,
    )
    record = _record(out, "c-feedback.i08")
    assert record["judgement"] == "observed"
    assert record["quote_location"]["turn_index"] == 4


@needs_node
def test_counterpart_quote_is_refused():
    out = _run_rules(
        {"records": [{"indicator_id": "c-feedback.i05", "judgement": "observed", "turn_index": 3,
                      "quote": "I thought it would help", "rationale": "x"}]},
        TRANSCRIPT,
    )
    assert _record(out, "c-feedback.i05")["judgement"] == "insufficient_evidence"


@needs_node
def test_unknown_and_missing_indicators():
    out = _run_rules({"records": [{"indicator_id": "c-none.i99", "judgement": "observed", "quote": "x"}]}, TRANSCRIPT)
    assert all(r["indicator_id"] != "c-none.i99" for r in out["records"])
    assert any("c-none.i99" in line for line in out["log"])
    assert len(out["records"]) == 8
    assert {r["judgement"] for r in out["records"]} == {"insufficient_evidence"}


@needs_node
def test_demo_output_passes_the_validator(tmp_path):
    out = _run_rules(
        {"records": [
            {"indicator_id": "c-feedback.i02", "judgement": "observed", "turn_index": 0,
             "quote": "the demo on Thursday", "rationale": "A specific event."},
            {"indicator_id": "c-feedback.i05", "judgement": "not_observed", "rationale": "No question."},
            {"indicator_id": "c-feedback.i03", "judgement": "counter_evidence", "turn_index": 4,
             "quote": "You are careless with clients.", "rationale": "A trait, not an action."},
        ]},
        TRANSCRIPT,
    )
    data = {"release": "v0.1 (draft)", "synthetic": True, "taxonomy_version": "0.1-draft", "language": "en",
            "turns": out["turns"], "records": out["records"]}
    path = tmp_path / "demo-output.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    assert validate(path, SCHEMA, TAXONOMY) == []


PROVIDERS = ROOT / "demo" / "providers.js"


def _node(expr: str):
    script = f"const P = require({json.dumps(str(PROVIDERS))}); process.stdout.write(JSON.stringify({expr}));"
    return json.loads(subprocess.run([NODE, "-e", script], capture_output=True, text=True, check=True).stdout)


@needs_node
def test_every_provider_sends_the_key_in_a_header_not_the_url():
    for provider in ("openrouter", "openai", "anthropic", "gemini"):
        req = _node(f'P.chatRequest("{provider}", "KEY123", "m-1", "hello", true)')
        assert "KEY123" not in req["url"], provider
        assert any("KEY123" in v for v in req["init"]["headers"].values()), provider
        assert req["url"].startswith(tuple(_node("P.HOSTS"))), provider


@needs_node
def test_anthropic_request_allows_browser_access_and_sends_no_temperature():
    req = _node('P.chatRequest("anthropic", "k", "claude-opus-5-5", "hi", true)')
    assert req["init"]["headers"]["anthropic-dangerous-direct-browser-access"] == "true"
    body = json.loads(req["init"]["body"])
    assert "temperature" not in body and body["max_tokens"] > 0


@needs_node
def test_answers_are_read_from_each_provider_shape():
    assert _node('P.readAnswer("openai", {choices: [{message: {content: "A"}}]})') == "A"
    assert _node('P.readAnswer("anthropic", {content: [{type: "thinking", thinking: ""}, {type: "text", text: "B"}]})') == "B"
    assert _node('P.readAnswer("gemini", {candidates: [{content: {parts: [{text: "C"}, {text: "D"}]}}]})') == "CD"
    assert _node('P.readModels("gemini", {models: [{name: "models/g-1", supportedGenerationMethods: ["generateContent"]}, {name: "models/e-1", supportedGenerationMethods: ["embedContent"]}]})') == ["g-1"]


@needs_node
def test_effect_groups_follow_polarity():
    script = f"""
const R = require({json.dumps(str(RULES))});
process.stdout.write(JSON.stringify([
  R.effectOf({{judgement: "observed"}}, "positive"), R.effectOf({{judgement: "observed"}}, "negative"),
  R.effectOf({{judgement: "counter_evidence"}}, "positive"), R.effectOf({{judgement: "counter_evidence"}}, "negative"),
  R.effectOf({{judgement: "not_observed"}}, "positive"), R.effectOf({{judgement: "insufficient_evidence"}}, "negative")]));
"""
    out = json.loads(subprocess.run([NODE, "-e", script], capture_output=True, text=True, check=True).stdout)
    assert out == ["went_well", "to_watch", "to_watch", "went_well", "not_observed", "insufficient_evidence"]


@needs_node
def test_rules_report_structured_events():
    out = _run_rules(
        {"records": [{"indicator_id": "c-feedback.i03", "judgement": "observed", "turn_index": 2,
                      "quote": "not in the transcript", "rationale": "x"}]},
        TRANSCRIPT,
    )
    event = next(e for e in out["events"] if e["indicator"] == "c-feedback.i03")
    assert event["code"] == "quote_not_found" and event["said"] == "x"


@needs_node
def test_demo_rule_rationales_follow_the_language():
    out = _run_rules(
        {"records": [{"indicator_id": "c-feedback.i03", "judgement": "observed", "turn_index": 2,
                      "quote": "not in the transcript", "rationale": "x"}]},
        TRANSCRIPT, language="uk",
    )
    assert _record(out, "c-feedback.i03")["rationale"].startswith("Правило:")
    assert _record(out, "c-feedback.i01")["rationale"].startswith("Модель не дала")
