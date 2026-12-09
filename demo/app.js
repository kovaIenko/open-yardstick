// Open Yardstick demo - the page. Release v0.1 (draft). Licence: Apache-2.0.
// Every value from the model or the transcript goes into the page as text, never as HTML.

(function () {
  "use strict";

  const DATA = window.OY_DATA;
  const R = window.OYRules;
  const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
  const MODELS = "https://openrouter.ai/api/v1/models";
  const KEY_NAME = "open-yardstick-openrouter-key";
  const $ = function (id) { return document.getElementById(id); };

  let last = null;

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function competency() {
    return DATA.taxonomy.competencies.find(function (c) { return c.id === $("competency").value; });
  }

  function showIndicators() {
    const list = $("indicators");
    list.replaceChildren();
    competency().indicators.forEach(function (i) {
      const item = el("li");
      item.append(el("code", i.id), " ", el("span", i.polarity, "tag " + i.polarity), " ", i.signal);
      list.append(item);
    });
  }

  function loadExample(language) {
    $("language").value = language;
    $("competency").value = "c-feedback";
    showIndicators();
    $("transcript").value = DATA.examples[language].map(function (t) {
      return (t.speaker === "learner" ? "L: " : "C: ") + t.text;
    }).join("\n");
    $("synthetic").checked = true;
  }

  function setStatus(text, isError) {
    $("status").textContent = text;
    $("status").className = isError ? "error" : "";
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
    if (!key) return;
    ($("remember").checked ? localStorage : sessionStorage).setItem(KEY_NAME, key);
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
      throw new Error("OpenRouter answered " + response.status + ": " + message);
    }
    const content = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
    if (!content) throw new Error("The model gave an empty answer.");
    return content;
  }

  function judgementBadge(j) {
    return el("span", j.replace("_", " "), "badge " + j);
  }

  function render(result) {
    const comp = competency();
    const signals = new Map(comp.indicators.map(function (i) { return [i.id, i]; }));
    const counts = {};
    result.records.forEach(function (r) { counts[r.judgement] = (counts[r.judgement] || 0) + 1; });
    $("summary").textContent = comp.name + ": " + Object.keys(counts).map(function (k) {
      return counts[k] + " " + k.replace("_", " ");
    }).join(", ") + ". Model: " + result.model + ".";

    const body = $("records");
    body.replaceChildren();
    result.records.forEach(function (r) {
      const row = el("tr");
      const ind = el("td");
      ind.append(el("code", r.indicator_id), el("br"), el("small", signals.get(r.indicator_id).signal));
      const quote = el("td");
      if (r.quote) {
        quote.append(el("q", r.quote), el("br"), el("small", "turn " + r.quote_location.turn_index));
      } else {
        quote.append(el("small", "no quote"));
      }
      const judge = el("td");
      judge.append(judgementBadge(r.judgement));
      row.append(ind, judge, quote, el("td", r.rationale));
      body.append(row);
    });

    const log = $("log");
    log.replaceChildren();
    (result.log.length ? result.log : ["No rule had to act. Every quote is a learner's exact words."]).forEach(function (line) {
      log.append(el("li", line));
    });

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
    if (!key) { setStatus("Paste your OpenRouter API key first.", true); return; }
    if (!model) { setStatus("Name a model first.", true); return; }
    storeKey();

    const comp = competency();
    const language = $("language").value;
    const prompt = R.buildPrompt(DATA.prompt, comp, parsed.turns, language);
    $("run").disabled = true;
    setStatus("The model is reading the conversation...");
    try {
      const raw = await callModel(key, model, prompt);
      const scorer = { name: "open-yardstick-baseline:" + model, version: "0.1-draft", kind: "llm" };
      const checked = R.applyRules(raw, comp, parsed.turns, language, DATA.taxonomy.version, scorer);
      last = { turns: parsed.turns, language: language, records: checked.records, log: checked.log, prompt: prompt, raw: raw, model: model };
      render(last);
      setStatus("Done.");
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
    setStatus("Loading the model list...");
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
      setStatus("Loaded " + list.children.length + " models. Start typing in the model field.");
    } catch (err) {
      setStatus("Could not load the model list: " + err.message, true);
    }
  }

  DATA.taxonomy.competencies.forEach(function (c) {
    const option = el("option", c.name);
    option.value = c.id;
    $("competency").append(option);
  });
  $("competency").addEventListener("change", showIndicators);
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
    setStatus("The saved key is deleted from this browser.");
  });
  restoreKey();
  showIndicators();
})();
