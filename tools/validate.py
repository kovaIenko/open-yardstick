"""Check Open Yardstick example files against the schema and the taxonomy.

Release v0.1 (draft). Licence: Apache-2.0.

Usage:
    python tools/validate.py evidence-format/examples/*.json

The command exits 0 when every file is valid, else 1.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import yaml
from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SCHEMA = ROOT / "evidence-format" / "schema.json"
DEFAULT_TAXONOMY = ROOT / "taxonomy" / "competencies.yaml"
QUOTED = ("observed", "counter_evidence")


def _load_taxonomy(path: Path) -> tuple[str, dict[str, str]]:
    """Return the taxonomy version and a map from indicator id to competency id."""
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    indicators: dict[str, str] = {}
    for competency in data.get("competencies", []):
        for indicator in competency.get("indicators", []):
            indicators[indicator["id"]] = competency["id"]
    return str(data.get("version", "")), indicators


def _schema_errors(data: object, schema: dict) -> list[str]:
    validator = Draft202012Validator(schema)
    errors = []
    for error in sorted(validator.iter_errors(data), key=lambda e: list(e.absolute_path)):
        where = "/".join(str(p) for p in error.absolute_path) or "(root)"
        errors.append(f"schema: {where}: {error.message}")
    return errors


def _record_errors(index: int, record: dict, data: dict, version: str, indicators: dict[str, str]) -> list[str]:
    errors: list[str] = []
    label = f"records[{index}] ({record.get('record_id', '?')})"

    indicator_id = record.get("indicator_id")
    competency_id = record.get("competency_id")
    if indicator_id not in indicators:
        errors.append(f"{label}: unknown indicator_id {indicator_id!r}")
    elif indicators[indicator_id] != competency_id:
        errors.append(f"{label}: indicator_id {indicator_id!r} does not belong to competency_id {competency_id!r}")

    if record.get("taxonomy_version") != version:
        errors.append(f"{label}: taxonomy_version {record.get('taxonomy_version')!r} is not {version!r}")
    if record.get("language") != data.get("language"):
        errors.append(f"{label}: language {record.get('language')!r} differs from the file language")

    if record.get("judgement") not in QUOTED:
        return errors
    quote = record.get("quote") or ""
    location = record.get("quote_location") or {}
    if not quote:
        errors.append(f"{label}: quote is required and not empty for judgement {record.get('judgement')!r}")
        return errors
    turns = data.get("turns") or []
    turn_index = location.get("turn_index")
    if not isinstance(turn_index, int) or not 0 <= turn_index < len(turns):
        errors.append(f"{label}: quote_location.turn_index {turn_index!r} is not a turn of this file")
        return errors
    turn = turns[turn_index]
    if turn.get("speaker") != "learner":
        errors.append(f"{label}: quote is from turn {turn_index}, which is not a learner turn")
    text = turn.get("text", "")
    start, end = location.get("char_start"), location.get("char_end")
    if text[start:end] != quote:
        errors.append(f"{label}: quote is not an exact substring of turn {turn_index} at [{start}:{end}]")
    return errors


def validate(example_path: Path, schema_path: Path, taxonomy_path: Path, allow_real: bool = False) -> list[str]:
    """Return the error messages for one file. An empty list means valid.

    An example file of this repository must be synthetic. Set ``allow_real`` to check
    records about a real conversation, for example the output of tools/finalize.py.
    """
    try:
        data = json.loads(Path(example_path).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        return [f"cannot read {example_path}: {exc}"]
    schema = json.loads(Path(schema_path).read_text(encoding="utf-8"))
    version, indicators = _load_taxonomy(Path(taxonomy_path))

    errors: list[str] = []
    if not isinstance(data, dict) or (data.get("synthetic") is not True and not allow_real):
        errors.append("synthetic must be true: an example file holds only synthetic conversations")
    errors.extend(_schema_errors(data, schema))
    if not isinstance(data, dict):
        return errors
    if data.get("taxonomy_version") != version:
        errors.append(f"taxonomy_version {data.get('taxonomy_version')!r} is not {version!r}")
    for index, record in enumerate(data.get("records") or []):
        if isinstance(record, dict):
            errors.extend(_record_errors(index, record, data, version, indicators))
    return errors


def main(argv: list[str]) -> int:
    allow_real = "--allow-real" in argv
    argv = [a for a in argv if a != "--allow-real"]
    if not argv:
        print("usage: python tools/validate.py [--allow-real] FILE.json [FILE.json ...]", file=sys.stderr)
        return 1
    failed = False
    for name in argv:
        errors = validate(Path(name), DEFAULT_SCHEMA, DEFAULT_TAXONOMY, allow_real)
        if errors:
            failed = True
            print(f"FAIL {name}")
            for error in errors:
                print(f"  - {error}")
        else:
            print(f"ok   {name}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
