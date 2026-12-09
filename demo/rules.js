// Open Yardstick demo - the rules that check a model's answer. Release v0.1 (draft). Licence: Apache-2.0.
//
// The model finds and quotes evidence. These rules check it. No quote, no judgement:
// a judgement whose quote is not in a learner line becomes "insufficient_evidence".
// The functions are pure, so the browser page and the tests use the same code.

(function (root) {
  "use strict";

  const JUDGEMENTS = ["observed", "counter_evidence", "not_observed", "insufficient_evidence"];
  const QUOTED = ["observed", "counter_evidence"];
  const PREFIXES = [
    [/^\s*(L|learner|учень|учениця)\s*:\s*/i, "learner"],
    [/^\s*(C|counterpart|співрозмовник|співрозмовниця)\s*:\s*/i, "counterpart"],
  ];

  // Read a transcript where each turn starts with "L:" (learner) or "C:" (counterpart).
  // A line with no prefix continues the turn before it.
  function parseTranscript(text) {
    const turns = [];
    const errors = [];
    String(text || "").split(/\r?\n/).forEach(function (raw, n) {
      const line = raw.trim();
      if (!line) return;
      for (const [pattern, speaker] of PREFIXES) {
        if (pattern.test(line)) {
          const body = line.replace(pattern, "").trim();
          if (body) turns.push({ speaker: speaker, text: body });
          return;
        }
      }
      if (turns.length) {
        turns[turns.length - 1].text += " " + line;
      } else {
        errors.push("Line " + (n + 1) + " has no speaker. Start it with L: or C:.");
      }
    });
    if (!turns.some(function (t) { return t.speaker === "learner"; })) {
      errors.push("The transcript has no learner line (L:).");
    }
    return { turns: turns, errors: errors };
  }

  function buildPrompt(template, competency, turns, language) {
    const indicators = competency.indicators.map(function (i) {
      return "- " + i.id + " (" + i.polarity + "): " + i.signal;
    }).join("\n");
    const transcript = turns.map(function (t, i) {
      return "[" + i + "] " + (t.speaker === "learner" ? "L" : "C") + ": " + t.text;
    }).join("\n");
    return template
      .replace("{{competency}}", competency.name + ". " + competency.definition)
      .replace("{{indicators}}", indicators)
      .replace("{{transcript}}", transcript)
      .replace("{{language}}", language === "uk" ? "Ukrainian" : "English");
  }

  // Take the JSON object out of a model answer, also when the model wraps it in a code fence.
  function parseModelJson(text) {
    const value = String(text || "");
    const start = value.indexOf("{");
    const end = value.lastIndexOf("}");
    if (start < 0 || end <= start) throw new Error("The model answer has no JSON object.");
    return JSON.parse(value.slice(start, end + 1));
  }

  function findQuote(quote, turnIndex, turns) {
    const tryTurn = function (i) {
      const turn = turns[i];
      if (!turn || turn.speaker !== "learner") return null;
      const at = turn.text.indexOf(quote);
      return at < 0 ? null : { turn_index: i, char_start: at, char_end: at + quote.length };
    };
    if (Number.isInteger(turnIndex)) {
      const here = tryTurn(turnIndex);
      if (here) return { location: here, moved: false };
    }
    const found = [];
    turns.forEach(function (_, i) { const hit = tryTurn(i); if (hit) found.push(hit); });
    return found.length === 1 ? { location: found[0], moved: true } : null;
  }

  // Check the model's records against the taxonomy and the transcript.
  // Return one record for each indicator of the competency, and a log of every rule that acted.
  function applyRules(modelText, competency, turns, language, taxonomyVersion, scorer) {
    const log = [];
    let answer;
    try {
      answer = typeof modelText === "string" ? parseModelJson(modelText) : modelText;
    } catch (err) {
      log.push("The model answer is not valid JSON: " + err.message);
      answer = { records: [] };
    }
    const raw = Array.isArray(answer && answer.records) ? answer.records : [];
    const known = new Set(competency.indicators.map(function (i) { return i.id; }));
    const byIndicator = new Map();
    raw.forEach(function (r) {
      const id = r && r.indicator_id;
      if (!known.has(id)) {
        log.push("Dropped a record with an unknown indicator_id " + JSON.stringify(id) + ".");
        return;
      }
      if (byIndicator.has(id)) {
        log.push(id + ": the model gave more than one record. The rule keeps the first.");
        return;
      }
      byIndicator.set(id, r);
    });

    const records = competency.indicators.map(function (indicator, n) {
      const r = byIndicator.get(indicator.id);
      const record = {
        record_id: "demo-" + String(n + 1).padStart(2, "0"),
        taxonomy_version: taxonomyVersion,
        competency_id: competency.id,
        indicator_id: indicator.id,
        judgement: "insufficient_evidence",
        language: language,
        rationale: "",
        scorer: scorer,
      };
      if (!r) {
        record.rationale = "The model gave no record for this indicator.";
        log.push(indicator.id + ": no record from the model. Rule: insufficient_evidence.");
        return record;
      }
      const rationale = String(r.rationale || "").trim();
      record.rationale = (rationale || "The model gave no rationale.").slice(0, 400);
      const refuse = function (why) {
        record.rationale = ("Rule: " + why + " The model said: " + (rationale || "nothing")).slice(0, 400);
      };
      if (JUDGEMENTS.indexOf(r.judgement) < 0) {
        log.push(indicator.id + ": unknown judgement " + JSON.stringify(r.judgement) + ". Rule: insufficient_evidence.");
        refuse("the judgement is not one of the four allowed values.");
        return record;
      }
      if (QUOTED.indexOf(r.judgement) < 0) {
        record.judgement = r.judgement;
        return record;
      }
      const quote = String(r.quote || "");
      if (!quote.trim()) {
        log.push(indicator.id + ": " + r.judgement + " with no quote. No quote, no judgement. Rule: insufficient_evidence.");
        refuse("no quote, no judgement.");
        return record;
      }
      const hit = findQuote(quote, r.turn_index, turns);
      if (!hit) {
        log.push(indicator.id + ": quote not found in any learner line. Rule: insufficient_evidence. Quote: " + JSON.stringify(quote));
        refuse("the quote is not in any learner line, so there is no judgement.");
        return record;
      }
      if (hit.moved) {
        log.push(indicator.id + ": the quote is in learner turn " + hit.location.turn_index + ", not in turn " + r.turn_index + ". Rule: location corrected.");
      }
      record.judgement = r.judgement;
      record.quote = quote;
      record.quote_location = hit.location;
      return record;
    });
    return { records: records, log: log };
  }

  const api = { parseTranscript: parseTranscript, buildPrompt: buildPrompt, parseModelJson: parseModelJson, applyRules: applyRules };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.OYRules = api;
})(typeof window !== "undefined" ? window : globalThis);
