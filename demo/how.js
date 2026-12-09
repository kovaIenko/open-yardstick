// Open Yardstick - "How it works" page: the language switch. Release v0.1 (draft). Licence: Apache-2.0.
(function () {
  "use strict";
  const TEXT = window.OY_TEXT;
  const LANG_NAME = "open-yardstick-ui-language";
  const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
  let ui = localStorage.getItem(LANG_NAME) || (langs.some(function (l) { return String(l).toLowerCase().startsWith("uk"); }) ? "uk" : "en");
  function apply() {
    document.documentElement.lang = ui;
    document.querySelectorAll("[data-lang-block]").forEach(function (b) { b.hidden = b.dataset.langBlock !== ui; });
    document.querySelectorAll("[data-i18n]").forEach(function (n) { n.textContent = TEXT[ui][n.dataset.i18n] || TEXT.en[n.dataset.i18n]; });
    document.querySelectorAll(".lang-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.lang === ui)); });
    document.title = (ui === "uk" ? "Як це працює" : "How it works") + " - Open Yardstick v0.1 (draft)";
  }
  document.querySelectorAll(".lang-btn").forEach(function (b) {
    b.addEventListener("click", function () { ui = b.dataset.lang; localStorage.setItem(LANG_NAME, ui); apply(); });
  });
  apply();
})();
