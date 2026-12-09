// Open Yardstick demo - the page. Release v0.1 (draft). Licence: Apache-2.0.
// Every value from the model or the transcript goes into the page as text, never as HTML.

(function () {
  "use strict";

  const DATA = window.OY_DATA;
  const TEXT = window.OY_TEXT;
  const R = window.OYRules;
  const P = window.OYProviders;
  const KEY_PREFIX = "open-yardstick-key-";
  const PROVIDER_NAME = "open-yardstick-provider";
  const LANG_NAME = "open-yardstick-ui-language";
  const ORDER = ["went_well", "to_watch", "not_observed", "insufficient_evidence"];
  const CHIP = { went_well: "observed", to_watch: "counter_evidence", not_observed: "not_observed", insufficient_evidence: "insufficient_evidence" };
  const REFUSED = ["quote_not_found", "no_quote", "unknown_judgement"];
  const $ = function (id) { return document.getElementById(id); };

  // First visit: the browser's language list decides. A manual switch is remembered.
  const browserLangs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
  let ui = localStorage.getItem(LANG_NAME) || (browserLangs.some(function (l) { return String(l).toLowerCase().startsWith("uk"); }) ? "uk" : "en");
  let provider = localStorage.getItem(PROVIDER_NAME) || "openrouter";
  if (!P.PROVIDERS[provider]) provider = "openrouter";
  let last = null;

  function t(key, vars) {
    let value = (TEXT[ui] && TEXT[ui][key]) || TEXT.en[key] || key;
    Object.keys(vars || {}).forEach(function (k) { value = value.split("{" + k + "}").join(String(vars[k])); });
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
    showChips();
    showCompetency();
    if (last) render(last);
  }

  function showChips() {
    const chips = $("competency-chips");
    if (!chips) return;
    chips.replaceChildren();
    DATA.taxonomy.competencies.forEach(function (c) { chips.append(el("span", local(c, "name"), "chip-outline")); });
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

  function keyName() { return KEY_PREFIX + provider; }

  function restoreKey() {
    const saved = localStorage.getItem(keyName()) || sessionStorage.getItem(keyName());
    $("key").value = saved || "";
    $("remember").checked = Boolean(localStorage.getItem(keyName()));
  }

  function storeKey() {
    const key = $("key").value.trim();
    localStorage.removeItem(keyName());
    sessionStorage.removeItem(keyName());
    if (key) ($("remember").checked ? localStorage : sessionStorage).setItem(keyName(), key);
  }

  function showProvider() {
    const info = P.PROVIDERS[provider];
    $("provider").value = provider;
    $("key").placeholder = info.keyHint;
    $("key-link").href = info.keyUrl;
    $("model").value = info.defaultModel;
    $("models").replaceChildren();
    restoreKey();
  }

  async function callModel(key, model, prompt) {
    const send = function (strictJson) {
      const req = P.chatRequest(provider, key, model, prompt, strictJson);
      return fetch(req.url, req.init);
    };
    let response = await send(true);
    if (response.status === 400 && provider !== "anthropic") response = await send(false);
    const body = await response.json().catch(function () { return {}; });
    if (!response.ok) {
      throw new Error(P.PROVIDERS[provider].label + " " + response.status + ": " + P.errorMessage(body, response.statusText));
    }
    const content = P.readAnswer(provider, body);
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

    const effect = function (r) { return R.effectOf(r, signals.get(r.indicator_id).polarity); };
    const counts = $("result-counts");
    counts.replaceChildren();
    ORDER.forEach(function (g) {
      const n = result.records.filter(function (r) { return effect(r) === g; }).length;
      if (n) counts.append(el("span", t(g) + " · " + n, "chip chip-" + CHIP[g]));
    });

    const groups = $("groups");
    groups.replaceChildren();
    ORDER.forEach(function (g) {
      const items = result.records.filter(function (r) { return effect(r) === g; });
      if (!items.length) return;
      const label = el("div", null, "section-label");
      label.append(el("span", t(g), "pill-outline"));
      groups.append(label);
      items.forEach(function (r) {
        const indicator = signals.get(r.indicator_id);
        const item = el("article", null, "point point-" + g);
        const head = el("h4");
        head.append(el("span", g === "went_well" ? "✓" : g === "to_watch" ? "!" : "·", "mark-icon"), local(indicator, "signal"));
        item.append(head);
        const refused = (result.events || []).find(function (e) { return e.indicator === r.indicator_id && REFUSED.indexOf(e.code) >= 0; });
        const missing = (result.events || []).some(function (e) { return e.indicator === r.indicator_id && e.code === "no_record"; });
        if (refused) {
          item.append(el("p", t("refuse_" + refused.code), "point-text"));
          if (refused.said) item.append(el("p", t("modelSaid") + " " + refused.said, "point-id"));
        } else if (missing) {
          item.append(el("p", t("noRecord"), "point-text"));
        } else {
          item.append(el("p", r.rationale, "point-text"));
        }
        if (r.quote) item.append(quoteBlock(r));
        item.append(el("p", r.indicator_id + " · " + t(indicator.polarity), "point-id"));
        groups.append(item);
      });
    });

    const log = $("log");
    log.replaceChildren();
    const lines = (result.events || []).map(function (e) { return t("ev_" + e.code, { id: e.indicator, from: e.from, to: e.to }); });
    (lines.length ? lines : [t("noRules")]).forEach(function (line) { log.append(el("li", line)); });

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
    errors.textContent = parsed.problems.map(function (p) { return t("err_" + p.code, { n: p.line }); }).join(" ");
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
      const scorer = { name: "open-yardstick-baseline:" + provider + ":" + model, version: "0.1-draft", kind: "llm" };
      const checked = R.applyRules(raw, comp, parsed.turns, language, DATA.taxonomy.version, scorer);
      last = { competencyId: comp.id, turns: parsed.turns, language: language, records: checked.records, log: checked.log, events: checked.events, prompt: prompt, raw: raw, model: P.PROVIDERS[provider].label + " · " + model };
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
      const key = $("key").value.trim();
      if (provider !== "openrouter" && !key) { setStatus(t("needKey"), true); return; }
      const req = P.modelsRequest(provider, key);
      const response = await fetch(req.url, req.init);
      const body = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(P.PROVIDERS[provider].label + " " + response.status + ": " + P.errorMessage(body, response.statusText));
      const list = $("models");
      list.replaceChildren();
      P.readModels(provider, body).forEach(function (id) {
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
  Object.keys(P.PROVIDERS).forEach(function (id) {
    const option = el("option", P.PROVIDERS[id].label);
    option.value = id;
    $("provider").append(option);
  });
  $("provider").addEventListener("change", function () {
    provider = $("provider").value;
    localStorage.setItem(PROVIDER_NAME, provider);
    showProvider();
  });
  $("forget").addEventListener("click", function () {
    localStorage.removeItem(keyName());
    sessionStorage.removeItem(keyName());
    $("key").value = "";
    $("remember").checked = false;
    setStatus(t("keyDeleted"));
  });
  $("language").value = ui;
  showProvider();
  applyLanguage();
})();
