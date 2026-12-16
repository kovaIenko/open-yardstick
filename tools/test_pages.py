"""The pages on disk must match the taxonomy. Run tools/build_pages.py after a change of the YAML file."""

from build_pages import ROOT, build


def test_pages_match_the_taxonomy():
    files = build()
    assert len(files) == 13  # six competencies in two languages, and llms.txt
    for path, text in files.items():
        assert path.read_text(encoding="utf-8") == text, f"{path.relative_to(ROOT)} is stale"


def test_each_indicator_is_on_its_page():
    files = build()
    page = files[ROOT / "taxonomy" / "feedback.md"]
    assert page.count("`c-feedback.i") == 8
    assert "{" not in page and "{" not in files[ROOT / "llms.txt"]
