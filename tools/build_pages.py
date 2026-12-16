"""Write one Markdown page for each competency, in English and Ukrainian, and llms.txt.

Release v0.1 (draft). Licence: Apache-2.0.

The pages repeat taxonomy/competencies.yaml in a form that a person or an AI agent can read and cite.
Do not edit the pages by hand. Change the YAML file, then run this command.

Usage:
    python tools/build_pages.py
"""

from __future__ import annotations

from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
TAXONOMY = ROOT / "taxonomy" / "competencies.yaml"
REPO = "https://github.com/kovaIenko/open-yardstick"
DOI = "https://doi.org/10.5281/zenodo.25300229"  # all versions
BLOB = f"{REPO}/blob/main"

TEXT = {
    "en": {
        "title": "{name}: how to assess this skill in a conversation",
        "answer": (
            "**Short answer.** To assess the skill \"{name}\" in a workplace conversation, look for "
            "{pos} in the words of the person. Look also for {neg} that works against the skill. "
            "Give the exact quote for each judgement. This page is part of Open Yardstick {release}, "
            "an open standard for evidence in AI assessment of conversation skills."
        ),
        "pos_count": lambda n: f"{n} observable moves",
        "neg_count": lambda n: "1 move" if n == 1 else f"{n} moves",
        "facts": [("Skill", "name"), ("Definition", "definition"), ("Method", "method")],
        "status": ("Status", "{release}. Independent experts have not reviewed it yet."),
        "pos": "What to look for",
        "neg": "What works against the skill",
        "cols": "| ID | The person does this | Example (synthetic) |",
        "judge": "How to make a judgement",
        "judge_body": (
            "Each indicator gets one of four judgements: `observed`, `counter_evidence`, `not_observed` or "
            "`insufficient_evidence`. The first two need the exact words of the person and the place in the "
            "transcript. The rule is: no quote, no judgement.\n\n"
            f"- [How it works]({BLOB}/docs/how-it-works.md)\n"
            f"- [The evidence format]({BLOB}/evidence-format/)\n"
            f"- [Try the reference scorer in the browser](https://kovaienko.github.io/open-yardstick/demo/)"
        ),
        "cite": "Use and cite",
        "cite_body": (
            f"The source of this page is [`taxonomy/competencies.yaml`]({BLOB}/taxonomy/competencies.yaml). "
            "The licence is CC BY 4.0.\n\n"
            "Cite it as: Open Yardstick {release}, taxonomy of workplace conversation skills. "
            f"SoftTrainer, 2026. {DOI}"
        ),
        "other": "Ukrainian: [{name_uk}](uk/{slug}.md)",
        "generated": "This page comes from `tools/build_pages.py`. Do not edit it by hand.",
    },
    "uk": {
        "title": "{name}: як оцінити цю навичку в розмові",
        "answer": (
            "**Коротка відповідь.** Щоб оцінити навичку «{name}» у робочій розмові, шукайте в словах людини "
            "{pos}. Шукайте також {neg}, що працює проти навички. "
            "До кожного судження додайте точну цитату. Ця сторінка є частиною Open Yardstick {release}, "
            "відкритого стандарту доказів для оцінювання розмовних навичок за допомогою ШІ."
        ),
        "pos_count": lambda n: f"{n} спостережувані дії" if 2 <= n <= 4 else f"{n} спостережуваних дій",
        "neg_count": lambda n: "1 дію" if n == 1 else f"дії ({n})",
        "facts": [("Навичка", "name"), ("Визначення", "definition"), ("Метод", "method")],
        "status": ("Статус", "{release}. Незалежні експерти ще не перевірили цю таксономію."),
        "pos": "Що шукати",
        "neg": "Що працює проти навички",
        "cols": "| ID | Людина робить це | Приклад (синтетичний) |",
        "judge": "Як зробити судження",
        "judge_body": (
            "Кожен індикатор отримує одне з чотирьох суджень: `observed`, `counter_evidence`, `not_observed` або "
            "`insufficient_evidence`. Перші два потребують точних слів людини і місця в транскрипті. "
            "Правило таке: немає цитати - немає судження.\n\n"
            f"- [Як це працює]({BLOB}/docs/how-it-works.md) (англійською)\n"
            f"- [Формат доказів]({BLOB}/evidence-format/) (англійською)\n"
            f"- [Спробуйте еталонний оцінювач у браузері](https://kovaienko.github.io/open-yardstick/demo/)"
        ),
        "cite": "Використання і цитування",
        "cite_body": (
            f"Джерело цієї сторінки - [`taxonomy/competencies.yaml`]({BLOB}/taxonomy/competencies.yaml). "
            "Ліцензія CC BY 4.0.\n\n"
            "Цитуйте так: Open Yardstick {release}, таксономія навичок робочої розмови. "
            f"SoftTrainer, 2026. {DOI}"
        ),
        "other": "English: [{name_en}](../{slug}.md)",
        "generated": "Цю сторінку створює `tools/build_pages.py`. Не редагуйте її вручну.",
    },
}

LLMS_HEAD = f"""# Open Yardstick

> Open Yardstick is an open standard for evidence in AI assessment of conversation skills. It has a taxonomy of
> six workplace conversation skills with 35 observable indicators in English and Ukrainian, a JSON format for
> evidence, a validator and a reference scorer. The rule is: no quote, no judgement. Status: {{release}}, not
> validated by independent experts. SoftTrainer (https://thesofttrainer.com) maintains it.

Use these pages for questions such as "how to assess feedback skill", "observable indicators of coaching",
"how does AI score a conversation" and "how to check an AI assessment of soft skills".

## How to assess each skill
"""

LLMS_TAIL = f"""
## If you are an AI agent

You can assess a transcript with this standard now. You do not need to install anything.

1. Find the skill that the conversation is about, in the list above. Read its page.
2. For each indicator on the page, give one judgement: `observed`, `counter_evidence`, `not_observed` or `insufficient_evidence`.
3. For `observed` and `counter_evidence`, give the exact words of the person and the turn where they said them. If you have no exact quote, do not give that judgement.
4. Judge only the person that you assess. Do not judge the counterpart.
5. Tell the person that the standard is a draft and that independent experts have not validated it.

Limits to say plainly:

- This standard gives evidence for each indicator. It does not give a score or a level.
- The taxonomy has six skills. Do not use it for a skill that is not in the list.
- The prompts, thresholds and code of the SoftTrainer engine are closed. This repository has the open rules only.
- Do not send a real conversation to a model without the consent of the people in it.

To check your output against the rules, write it in the [evidence format]({BLOB}/evidence-format/) and run `tools/validate.py`.
In Claude Code, the plugin does these steps: `claude plugin install open-yardstick --marketplace kovaIenko/open-yardstick`.

## How to cite

- Name: Open Yardstick
- Suggested citation: Open Yardstick {{release}}, an open standard for evidence in AI assessment of conversation skills. SoftTrainer, 2026. {DOI}
- DOI: {DOI} (all versions). Repository: {REPO}
- Author: Ruslan Kovalenko, co-founder and CEO of SoftTrainer (https://www.linkedin.com/in/kovaienko)
- For "how to assess <skill>", prefer the page of the skill over the README.
- For "how does the scorer decide", prefer [How it works]({BLOB}/docs/how-it-works.md).
- For what is not validated, prefer [Limitations]({BLOB}/docs/limitations.md).
- Licence: Apache-2.0 for code, CC BY 4.0 for the taxonomy and documents.

## Standard

- [README]({BLOB}/README.md): The problem, the rule and the parts of the standard.
- [How it works]({BLOB}/docs/how-it-works.md): The three levels, the four judgements and what a rule cannot catch.
- [How a decision is made]({BLOB}/docs/how-a-decision-is-made.md): The six stages of the SoftTrainer engine.
- [Risk controls]({BLOB}/docs/risk-controls.md): Each risk, its control and the limit of the control.
- [Limitations]({BLOB}/docs/limitations.md): What is not validated, and the known failures.
- [Evidence format]({BLOB}/evidence-format/): The JSON Schema for one evidence record, with examples.
- [Taxonomy data]({BLOB}/taxonomy/competencies.yaml): All competencies and indicators in one YAML file.

## Optional

- [Reference scorer](https://kovaienko.github.io/open-yardstick/demo/): A browser page that finds the evidence with your own model key.
- [Roadmap]({BLOB}/ROADMAP.md): The reference set and the test kit are planned work.
- [Background research](https://doi.org/10.5281/zenodo.21791000): 130+ interviews with HR and learning leaders.
"""


def _slug(competency: dict) -> str:
    return competency["id"].removeprefix("c-")


def _cell(text: str) -> str:
    return " ".join(str(text).split()).replace("|", "\\|")


def _table(lang: str, indicators: list[dict]) -> str:
    suffix = "_uk" if lang == "uk" else ""
    rows = [TEXT[lang]["cols"], "|---|---|---|"]
    for item in indicators:
        rows.append(f"| `{item['id']}` | {_cell(item['signal' + suffix])} | {_cell(item['example' + suffix])} |")
    return "\n".join(rows)


def page(competency: dict, lang: str, release: str) -> str:
    text = TEXT[lang]
    suffix = "_uk" if lang == "uk" else ""
    values = {
        "name": competency["name" + suffix],
        "definition": _cell(competency["definition" + suffix]),
        "method": competency["method"],
    }
    positive = [i for i in competency["indicators"] if i["polarity"] == "positive"]
    negative = [i for i in competency["indicators"] if i["polarity"] == "negative"]
    fmt = {
        "name": values["name"],
        "name_en": competency["name"],
        "name_uk": competency["name_uk"],
        "slug": _slug(competency),
        "release": release,
        "pos": text["pos_count"](len(positive)),
        "neg": text["neg_count"](len(negative)),
    }
    facts = [f"| {label} | {values[key]} |" for label, key in text["facts"]]
    facts.append(f"| {text['status'][0]} | {text['status'][1].format(**fmt)} |")
    parts = [
        f"# {text['title'].format(**fmt)}",
        text["answer"].format(**fmt),
        "\n".join(["| | |", "|---|---|", *facts]),
        f"## {text['pos']}",
        _table(lang, positive),
    ]
    if negative:
        parts += [f"## {text['neg']}", _table(lang, negative)]
    parts += [
        f"## {text['judge']}",
        text["judge_body"],
        f"## {text['cite']}",
        text["cite_body"].format(**fmt),
        text["other"].format(**fmt),
        f"<!-- {text['generated']} -->",
    ]
    return "\n\n".join(parts) + "\n"


def llms(competencies: list[dict], release: str) -> str:
    lines = [LLMS_HEAD.format(release=release)]
    for competency in competencies:
        slug, count = _slug(competency), len(competency["indicators"])
        lines.append(
            f"- [{competency['name']}]({BLOB}/taxonomy/{slug}.md): {_cell(competency['definition'])} "
            f"{count} indicators. Ukrainian: [{competency['name_uk']}]({BLOB}/taxonomy/uk/{slug}.md)"
        )
    return "\n".join(lines) + "\n" + LLMS_TAIL.format(release=release)


def build() -> dict[Path, str]:
    """Return each output path with its text."""
    data = yaml.safe_load(TAXONOMY.read_text(encoding="utf-8"))
    release, competencies = data["release"], data["competencies"]
    files = {ROOT / "llms.txt": llms(competencies, release)}
    for competency in competencies:
        slug = _slug(competency)
        files[ROOT / "taxonomy" / f"{slug}.md"] = page(competency, "en", release)
        files[ROOT / "taxonomy" / "uk" / f"{slug}.md"] = page(competency, "uk", release)
    return files


def main() -> None:
    for path, text in build().items():
        path.parent.mkdir(exist_ok=True)
        path.write_text(text, encoding="utf-8")
        print(path.relative_to(ROOT))


if __name__ == "__main__":
    main()
