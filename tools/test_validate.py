"""Tests for the Open Yardstick example validator."""

import copy
import json
from pathlib import Path

import pytest

from validate import validate

ROOT = Path(__file__).resolve().parent.parent
SCHEMA = ROOT / "evidence-format" / "schema.json"
TAXONOMY = ROOT / "taxonomy" / "competencies.yaml"
EXAMPLES = sorted((ROOT / "evidence-format" / "examples").glob("*.json"))


def _write_changed(tmp_path: Path, change) -> Path:
    data = json.loads(EXAMPLES[0].read_text(encoding="utf-8"))
    data = copy.deepcopy(data)
    change(data)
    path = tmp_path / "changed.json"
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    return path


def _first_quoted(data: dict) -> dict:
    return next(r for r in data["records"] if r["judgement"] in ("observed", "counter_evidence"))


def test_valid_examples_pass():
    assert len(EXAMPLES) == 2
    for path in EXAMPLES:
        assert validate(path, SCHEMA, TAXONOMY) == [], path.name


def test_quote_must_be_exact(tmp_path):
    def change(data):
        record = _first_quoted(data)
        quote = record["quote"]
        letter = "x" if quote[0] != "x" else "y"
        record["quote"] = letter + quote[1:]

    errors = validate(_write_changed(tmp_path, change), SCHEMA, TAXONOMY)
    assert any("quote is not an exact substring of turn" in e for e in errors), errors


def test_observed_needs_quote(tmp_path):
    def change(data):
        record = next(r for r in data["records"] if r["judgement"] == "observed")
        record["quote"] = ""

    assert validate(_write_changed(tmp_path, change), SCHEMA, TAXONOMY) != []


def test_unknown_indicator_fails(tmp_path):
    def change(data):
        data["records"][0]["indicator_id"] = "c-none.i99"

    errors = validate(_write_changed(tmp_path, change), SCHEMA, TAXONOMY)
    assert any("unknown indicator_id" in e for e in errors), errors


def test_example_must_be_synthetic(tmp_path):
    def change(data):
        del data["synthetic"]

    errors = validate(_write_changed(tmp_path, change), SCHEMA, TAXONOMY)
    assert any("synthetic must be true" in e for e in errors), errors


if __name__ == "__main__":
    raise SystemExit(pytest.main([__file__, "-q"]))
