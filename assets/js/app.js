
/* =========================================================
   FRESHMAN ACADEMIC PLATFORM
   Bilingual Language Engine
   File: assets/js/app.js
========================================================= */

"use strict";

const BilingualApp = (() => {

  const CONFIG = {
    defaultLanguage: "en",
    defaultMode: "side-by-side",
    defaultTheme: "light",

    languageFiles: {
      en: "./languages/en.json",
      am: "./languages/am.json"
    },

    storageKeys: {
      language: "freshman_language",
      mode: "freshman_reading_mode",
      theme: "freshman_theme"
    }
  };

  const state = {
    language: CONFIG.defaultLanguage,
    mode: CONFIG.defaultMode,
    theme: CONFIG.defaultTheme,
    translations: {
      en: {},
      am: {}
    },
    loaded: false
  };

  /* SAFE STORAGE */

  function readStorage(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn("Preference could not be saved:", error);
    }
  }

  /* LOAD LANGUAGE FILES */

  async function loadTranslations() {
    const languages = ["en", "am"];

    const results = await Promise.all(
      languages.map(async language => {
        try {
          const response = await fetch(
            CONFIG.languageFiles[language]
          );

          if (!response.ok) {
            throw new Error(`Cannot load ${language}.json`);
          }

          return {
            language,
            data: await response.json()
          };

        } catch (error) {
          console.error(error);
          return {
            language,
            data: {}
          };
        }
      })
    );

    results.forEach(result => {
      state.translations[result.language] = result.data;
    });

    state.loaded = true;
  }

  /* GET NESTED TRANSLATION */

  function getTranslation(dictionary, key) {
    return key.split(".").reduce((value, part) => {
      return value && typeof value === "object"
        ? value[part]
        : undefined;
    }, dictionary);
  }

  /* TRANSLATE INTERFACE */

  function translatePage() {
    const current =
      state.translations[state.language] || {};

    const fallback =
      state.translations.en || {};

    document.querySelectorAll("[data-i18n]").forEach(element => {
      const key = element.dataset.i18n;

      const translated =
        getTranslation(current, key) ??
        getTranslation(fallback, key);

      if (typeof translated === "string") {
        element.textContent = translated;
      }
    });

    document.querySelectorAll("[data-i18n-placeholder]")
      .forEach(element => {
        const key = element.dataset.i18nPlaceholder;

        const translated =
          getTranslation(current, key) ??
          getTranslation(fallback, key);

        if (typeof translated === "string") {
          element.placeholder = translated;
        }
      });

    document.querySelectorAll("[data-i18n-title]")
      .forEach(element => {
        const key = element.dataset.i18nTitle;

        const translated =
          getTranslation(current, key) ??
          getTranslation(fallback, key);

        if (typeof translated === "string") {
          element.title = translated;
        }
      });

    updateLanguageMetadata();
  }

  /* LANGUAGE METADATA */

  function updateLanguageMetadata() {
    document.documentElement.lang = state.language;

    document.body.dataset.language = state.language;

    document.querySelectorAll("[data-language-button]")
      .forEach(button => {
        const active =
          button.dataset.languageButton === state.language;

        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
  }

  /* CHANGE LANGUAGE */

  function setLanguage(language) {
    if (!["en", "am"].includes(language)) {
      console.warn("Unsupported language:", language);
      return;
    }

    state.language = language;

    saveStorage(
      CONFIG.storageKeys.language,
      language
    );

    translatePage();

    document.dispatchEvent(
      new CustomEvent("languageChanged", {
        detail: { language }
      })
    );
  }

  /* CHANGE READING MODE */

  function setMode(mode) {
    const validModes = [
      "en",
      "am",
      "side-by-side"
    ];

    if (!validModes.includes(mode)) {
      return;
    }

    state.mode = mode;

    saveStorage(CONFIG.storageKeys.mode, mode);

    const readingAreas =
      document.querySelectorAll(".reading-area");

    readingAreas.forEach(area => {
      area.classList.remove(
        "mode-en",
        "mode-am",
        "mode-side-by-side"
      );

      area.classList.add(`mode-${mode}`);
    });

    document.querySelectorAll("[data-reading-mode]")
      .forEach(button => {
        const active =
          button.dataset.readingMode === mode;

        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });

    document.dispatchEvent(
      new CustomEvent("readingModeChanged", {
        detail: { mode }
      })
    );
  }

  /* DARK / LIGHT THEME */

  function setTheme(theme) {
    if (!["light", "dark"].includes(theme)) {
      return;
    }

    state.theme = theme;

    document.documentElement.dataset.theme = theme;

    saveStorage(CONFIG.storageKeys.theme, theme);

    document.querySelectorAll("[data-theme-button]")
      .forEach(button => {
        const active =
          button.dataset.themeButton === theme;

        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });
  }

  /* SEARCH CONTENT */

  function searchContent(query) {
    const term = query.trim().toLowerCase();

    document.querySelectorAll("[data-searchable]")
      .forEach(item => {
        const content = (
          item.dataset.searchKeywords || ""
        ) + " " + item.textContent;

        item.hidden =
          term.length > 0 &&
          !content.toLowerCase().includes(term);
      });
  }

  /* BUTTON EVENTS */

  function bindControls() {

    document.querySelectorAll("[data-language-button]")
      .forEach(button => {
        button.addEventListener("click", () => {
          setLanguage(button.dataset.languageButton);
        });
      });

    document.querySelectorAll("[data-reading-mode]")
      .forEach(button => {
        button.addEventListener("click", () => {
          setMode(button.dataset.readingMode);
        });
      });

    document.querySelectorAll("[data-theme-button]")
      .forEach(button => {
        button.addEventListener("click", () => {
          setTheme(button.dataset.themeButton);
        });
      });

    document.querySelectorAll("[data-search]")
      .forEach(input => {
        input.addEventListener("input", event => {
          searchContent(event.target.value);
        });
      });
  }

  /* INITIALIZE */

  async function init() {

    state.language = readStorage(
      CONFIG.storageKeys.language,
      CONFIG.defaultLanguage
    );

    state.mode = readStorage(
      CONFIG.storageKeys.mode,
      CONFIG.defaultMode
    );

    state.theme = readStorage(
      CONFIG.storageKeys.theme,
      CONFIG.defaultTheme
    );

    if (!["en", "am"].includes(state.language)) {
      state.language = CONFIG.defaultLanguage;
    }

    if (!["en", "am", "side-by-side"].includes(state.mode)) {
      state.mode = CONFIG.defaultMode;
    }

    if (!["light", "dark"].includes(state.theme)) {
      state.theme = CONFIG.defaultTheme;
    }

    bindControls();

    await loadTranslations();

    translatePage();
    setMode(state.mode);
    setTheme(state.theme);
  }

  /* PUBLIC API */

  return {
    init,
    setLanguage,
    setMode,
    setTheme,
    translatePage,
    searchContent,

    getState() {
      return { ...state };
    },

    getText(key, language = state.language) {
      return getTranslation(
        state.translations[language] || {},
        key
      );
    }
  };

})();

/* START APPLICATION */

document.addEventListener("DOMContentLoaded", () => {
  BilingualApp.init();
});

/*
  Other scripts can use:

  BilingualApp.setLanguage("am");
  BilingualApp.setLanguage("en");

  BilingualApp.setMode("side-by-side");
  BilingualApp.setMode("en");
  BilingualApp.setMode("am");

  BilingualApp.setTheme("dark");
  BilingualApp.setTheme("light");

  BilingualApp.getText("site.title");
*/
