// Open Yardstick demo - the page. Release v0.1 (draft). Licence: Apache-2.0.
// Every value from the model or the transcript goes into the page as text, never as HTML.

(function () {
  "use strict";

  const DATA = window.OY_DATA;
  const TEXT = window.OY_TEXT;
  const R = window.OYRules;
  const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
  const MODELS = "https://openrouter.ai/api/v1/models";
  const KEY_NAME = "open-yardstick-openrouter-key";
  const LANG_NAME = "open-yardstick-ui-language";
  const ORDER = ["observed", "counter_evidence", "not_observed", "insufficient_evidence"];
  const $ = function (id) { return document.getElementById(id); };

  let ui = localStorage.getItem(LANG_NAME) || ((navigator.language || "").toLowerCase().startsWith("uk") ? "uk" : "en");
  let last = null;

  function t(key, vars) {
    let value = (TEXT[ui] && TEXT[ui][key]) || TEXT.en[key] || key;
    Object.keys(vars || {}).forEach(function (k) { value = value.replace("{" + k + "}", vars[k]); });
    return value;
  }

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function local(item, field) {
    return (ui === "uk" && item[field + "_uk"]) || item[field];
  }

  function competency() {
    return DATA.taxonomy.competencies.find(function (c) { return c.id === $("competency").value; });
  }

  function applyLanguage() {
    document.documentElement.lang = ui;
    document.querySelectorAll("[data-i18n]").forEach(function (node) { node.textContent = t(node.dataset.i18n); });
    document.querySelectorAll(".lang-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === ui)); });
    $("transcript").placeholder = t("placeholder");
    const current = $("competency").value;
    $("competency").replaceChildren();
    DATA.taxonomy.competencies.forEach(function (c) {
      const option = el("option", local(c, "name"));
      option.value = c.id;
      $("competency").append(option);
    });
    $("competency").value = current || "c-feedback";
    showCompetency();
    if (last) render(last);
  }

  function showCompetency() {
    const comp = competency();
    $("competency-definition").textContent = local(comp, "definition");
    const list = $("indicators");
    list.replaceChildren();
    comp.indicators.forEach(function (i) {
      const chip = el("span", local(i, "signal"), "chip" + (i.polarity === "negative" ? " chip-negative" : ""));
      chip.title = i.id + " · " + t(i.polarity);
      list.append(chip);
    });
  }

  function loadExample(language) {
    $("language").value = language;
    $("competency").value = "c-feedback";
    showCompetency();
    $("transcript").value = DATA.examples[language].map(function (turn) {
      return (turn.speaker === "learner" ? "L: " : "C: ") + turn.text;
    }).join("\n");
    $("synthetic").checked = true;
  }

  function setStatus(text, isError) {
    $("status").textContent = text;
    $("status").className = isError ? "error" : "muted";
  }

  function restoreKey() {
    const saved = localStorage.getItem(KEY_NAME) || sessionStorage.getItem(KEY_NAME);
    if (saved) $("key").value = saved;
    $("remember").checked = Boolean(localStorage.getItem(KEY_NAME));
  }

  function storeKey() {
    const key = $("key").value.trim();
    localStorage.removeItem(KEY_NAME);
    sessionStorage.removeItem(KEY_NAME);
    if (key) ($("remember").checked ? localStorage : sessionStorage).setItem(KEY_NAME, key);
  }

  async function callModel(key, model, prompt) {
    const body = { model: model, temperature: 0, messages: [{ role: "user", content: prompt }] };
    const send = function (payload) {
      return fetch(ENDPOINT, {
        method: "POST",
        referrerPolicy: "no-referrer",
        headers: { "Authorization": "Bearer " + key, "Content-Type": "application/json", "X-Title": "Open Yardstick demo" },
        body: JSON.stringify(payload),
      });
    };
    let response = await send(Object.assign({ response_format: { type: "json_object" } }, body));
    if (response.status === 400) response = await send(body);
    const json = await response.json().catch(function () { return {}; });
    if (!response.ok) {
      const message = (json.error && json.error.message) || response.statusText;
      throw new Error("OpenRouter " + response.status + ": " + message);
    }
    const content = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
    if (!content) throw new Error("The model gave an empty answer.");
    return content;
  }

  function quoteBlock(record) {
    const box = el("div", null, "quote");
    box.append(el("span", t("quoteLabel") + " " + record.quote_location.turn_index, "quote-label"));
    box.append(el("p", "«" + record.quote + "»"));
    return box;
  }

  function render(result) {
    const comp = DATA.taxonomy.competencies.find(function (c) { return c.id === result.competencyId; });
    const signals = new Map(comp.indicators.map(function (i) { return [i.id, i]; }));
    $("result-title").textContent = local(comp, "name");
    $("result-model").textContent = t("model") + ": " + result.model;

    const counts = $("result-counts");
    counts.replaceChildren();
    ORDER.forEach(function (j) {
      const n = result.records.filter(function (r) { return r.judgement === j; }).length;
      if (n) counts.append(el("span", t(j) + " · " + n, "chip chip-" + j));
    });

    const groups = $("groups");
    groups.replaceChildren();
    ORDER.forEach(function (j) {
      const items = result.records.filter(function (r) { return r.judgement === j; });
      if (!items.length) return;
      const label = el("div", null, "section-label");
      label.append(el("span", t(j), "pill-outline"));
      groups.append(label);
      items.forEach(function (r) {
        const indicator = signals.get(r.indicator_id);
        const item = el("article", null, "point point-" + j);
        const head = el("h3");
        head.append(el("span", j === "observed" ? "✓" : j === "counter_evidence" ? "!" : "·", "mark-icon"), local(indicator, "signal"));
        item.append(head);
        item.append(el("p", r.rationale, "point-text"));
        if (r.quote) item.append(quoteBlock(r));
        item.append(el("p", r.indicator_id + " · " + t(indicator.polarity), "point-id"));
        groups.append(item);
      });
    });

    const log = $("log");
    log.replaceChildren();
    (result.log.length ? result.log : [t("noRules")]).forEach(function (line) { log.append(el("li", line)); });

    const marked = $("marked");
    marked.replaceChildren();
    result.turns.forEach(function (turn, index) {
      const item = el("li", null, turn.speaker);
      item.append(el("b", turn.speaker === "learner" ? "L: " : "C: "));
      const spans = result.records
        .filter(function (r) { return r.quote_location && r.quote_location.turn_index === index; })
        .map(function (r) { return r.quote_location; })
        .sort(function (a, b) { return a.char_start - b.char_start; });
      let at = 0;
      spans.forEach(function (s) {
        if (s.char_start < at) return;
        item.append(turn.text.slice(at, s.char_start), el("mark", turn.text.slice(s.char_start, s.char_end)));
        at = s.char_end;
      });
      item.append(turn.text.slice(at));
      marked.append(item);
    });

    $("prompt").textContent = result.prompt;
    $("raw").textContent = result.raw;
    $("results").hidden = false;
  }

  async function run() {
    const key = $("key").value.trim();
    const model = $("model").value.trim();
    const parsed = R.parseTranscript($("transcript").value);
    const errors = $("transcript-errors");
    errors.hidden = !parsed.errors.length;
    errors.textContent = parsed.errors.join(" ");
    if (parsed.errors.length) return;
    if (!key) { setStatus(t("needKey"), true); return; }
    if (!model) { setStatus(t("needModel"), true); return; }
    storeKey();

    const comp = competency();
    const language = $("language").value;
    const prompt = R.buildPrompt(DATA.prompt, comp, parsed.turns, language);
    $("run").disabled = true;
    setStatus(t("reading"));
    try {
      const raw = await callModel(key, model, prompt);
      const scorer = { name: "open-yardstick-baseline:" + model, version: "0.1-draft", kind: "llm" };
      const checked = R.applyRules(raw, comp, parsed.turns, language, DATA.taxonomy.version, scorer);
      last = { competencyId: comp.id, turns: parsed.turns, language: language, records: checked.records, log: checked.log, prompt: prompt, raw: raw, model: model };
      render(last);
      setStatus(t("done"));
      $("results").scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      setStatus(err.message, true);
    } finally {
      $("run").disabled = false;
    }
  }

  function download() {
    if (!last) return;
    const file = {
      release: "v0.1 (draft)",
      synthetic: $("synthetic").checked,
      taxonomy_version: DATA.taxonomy.version,
      language: last.language,
      note: "Records from the Open Yardstick baseline demo. The rules checked every quote. Nobody validated the judgements.",
      turns: last.turns,
      records: last.records,
    };
    const blob = new Blob([JSON.stringify(file, null, 2) + "\n"], { type: "application/json" });
    const link = el("a");
    link.href = URL.createObjectURL(blob);
    link.download = "open-yardstick-evidence.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function loadModels() {
    setStatus(t("loadingModels"));
    try {
      const response = await fetch(MODELS, { referrerPolicy: "no-referrer" });
      const json = await response.json();
      const list = $("models");
      list.replaceChildren();
      (json.data || []).map(function (m) { return m.id; }).sort().forEach(function (id) {
        const option = el("option");
        option.value = id;
        list.append(option);
      });
      setStatus(t("loadedModels", { n: list.children.length }));
    } catch (err) {
      setStatus(err.message, true);
    }
  }

  document.querySelectorAll(".lang-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      ui = b.dataset.lang;
      localStorage.setItem(LANG_NAME, ui);
      $("language").value = ui;
      applyLanguage();
    });
  });
  $("competency").addEventListener("change", showCompetency);
  $("example-en").addEventListener("click", function () { loadExample("en"); });
  $("example-uk").addEventListener("click", function () { loadExample("uk"); });
  $("run").addEventListener("click", run);
  $("download").addEventListener("click", download);
  $("load-models").addEventListener("click", loadModels);
  $("remember").addEventListener("change", storeKey);
  $("forget").addEventListener("click", function () {
    localStorage.removeItem(KEY_NAME);
    sessionStorage.removeItem(KEY_NAME);
    $("key").value = "";
    $("remember").checked = false;
    setStatus(t("keyDeleted"));
  });
  $("language").value = ui;
  restoreKey();
  applyLanguage();
})();
