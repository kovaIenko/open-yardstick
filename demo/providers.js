// Open Yardstick demo - model providers. Release v0.1 (draft). Licence: Apache-2.0.
//
// Each provider is called directly from the browser with the user's own key. The key goes
// in a request header, never in the URL. The functions are pure, so the page and the tests
// use the same code.

(function (root) {
  "use strict";

  const PROVIDERS = {
    openrouter: {
      label: "OpenRouter",
      keyHint: "sk-or-...",
      keyUrl: "https://openrouter.ai/keys",
      defaultModel: "openai/gpt-4.1-mini",
    },
    openai: {
      label: "OpenAI",
      keyHint: "sk-...",
      keyUrl: "https://platform.openai.com/api-keys",
      defaultModel: "gpt-4.1-mini",
    },
    anthropic: {
      label: "Anthropic (Claude)",
      keyHint: "sk-ant-...",
      keyUrl: "https://console.anthropic.com/settings/keys",
      defaultModel: "claude-opus-5-5",
    },
    gemini: {
      label: "Google Gemini",
      keyHint: "AIza...",
      keyUrl: "https://aistudio.google.com/apikey",
      defaultModel: "gemini-flash-latest",
    },
  };

  const HOSTS = ["https://openrouter.ai", "https://api.openai.com", "https://api.anthropic.com", "https://generativelanguage.googleapis.com"];

  function json(headers, body) {
    return { method: "POST", referrerPolicy: "no-referrer", headers: Object.assign({ "Content-Type": "application/json" }, headers), body: JSON.stringify(body) };
  }

  // Build the request for one prompt. `strictJson` asks the provider for a JSON object
  // where it can; the page retries once without it if the provider refuses the option.
  function chatRequest(provider, key, model, prompt, strictJson) {
    const user = [{ role: "user", content: prompt }];
    switch (provider) {
      case "openrouter":
        return { url: "https://openrouter.ai/api/v1/chat/completions", init: json(
          { "Authorization": "Bearer " + key, "X-Title": "Open Yardstick demo" },
          Object.assign({ model: model, temperature: 0, messages: user }, strictJson ? { response_format: { type: "json_object" } } : {})) };
      case "openai":
        return { url: "https://api.openai.com/v1/chat/completions", init: json(
          { "Authorization": "Bearer " + key },
          Object.assign({ model: model, messages: user }, strictJson ? { response_format: { type: "json_object" } } : {})) };
      case "anthropic":
        return { url: "https://api.anthropic.com/v1/messages", init: json(
          { "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
          { model: model, max_tokens: 16000, messages: user }) };
      case "gemini":
        return { url: "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", init: json(
          { "x-goog-api-key": key },
          { contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: Object.assign({ temperature: 0 }, strictJson ? { responseMimeType: "application/json" } : {}) }) };
      default:
        throw new Error("Unknown provider: " + provider);
    }
  }

  // Take the text of the answer out of a provider's response body.
  function readAnswer(provider, body) {
    if (provider === "anthropic") {
      if (body.stop_reason === "refusal") throw new Error("The model declined the request.");
      return (body.content || []).filter(function (b) { return b.type === "text"; }).map(function (b) { return b.text; }).join("");
    }
    if (provider === "gemini") {
      const parts = (((body.candidates || [])[0] || {}).content || {}).parts || [];
      return parts.map(function (p) { return p.text || ""; }).join("");
    }
    const choice = (body.choices || [])[0];
    return (choice && choice.message && choice.message.content) || "";
  }

  function errorMessage(body, fallback) {
    const err = body && body.error;
    if (!err) return fallback;
    return typeof err === "string" ? err : (err.message || fallback);
  }

  // The request that lists the provider's models. OpenRouter needs no key for it.
  function modelsRequest(provider, key) {
    const get = function (url, headers) { return { url: url, init: { method: "GET", referrerPolicy: "no-referrer", headers: headers || {} } }; };
    switch (provider) {
      case "openrouter": return get("https://openrouter.ai/api/v1/models");
      case "openai": return get("https://api.openai.com/v1/models", { "Authorization": "Bearer " + key });
      case "anthropic": return get("https://api.anthropic.com/v1/models?limit=100", { "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" });
      case "gemini": return get("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", { "x-goog-api-key": key });
      default: throw new Error("Unknown provider: " + provider);
    }
  }

  function readModels(provider, body) {
    if (provider === "gemini") {
      return (body.models || [])
        .filter(function (m) { return (m.supportedGenerationMethods || []).indexOf("generateContent") >= 0; })
        .map(function (m) { return String(m.name || "").replace(/^models\//, ""); }).sort();
    }
    return (body.data || []).map(function (m) { return m.id; }).filter(Boolean).sort();
  }

  const api = { PROVIDERS: PROVIDERS, HOSTS: HOSTS, chatRequest: chatRequest, readAnswer: readAnswer, errorMessage: errorMessage, modelsRequest: modelsRequest, readModels: readModels };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.OYProviders = api;
})(typeof window !== "undefined" ? window : globalThis);
