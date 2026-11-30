(function () {
  const DARK = "dark";
  const LIGHT = "light";

  let currentLang = "ko";
  let selectedRarityIndex = "all";
  let selectedMelodyNotes = "all";
  let selectedMelodySlot = "all";
  const selectedAbilityTags = new Set();

  function getCookie(name) {
    const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : null;
  }

  function setCookie(name, value, days = 365) {
    const expires = new Date(Date.now() + days * 864e5).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
  }

  function getUserColorTheme() {
    const saved = localStorage.getItem("color-theme");
    if (saved === DARK || saved === LIGHT) return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? DARK : LIGHT;
  }

  function getUserLanguage() {
    const cookieLang = getCookie("lang");
    if (cookieLang === "ko" || cookieLang === "en") return cookieLang;
    const stored = localStorage.getItem("lang");
    if (stored === "ko" || stored === "en") return stored;
    return "ko";
  }

  function applyColorTheme(theme) {
    document.documentElement.setAttribute("color-theme", theme);
    const icon = document.getElementById("dark-mode-toggle-icon");
    if (icon) icon.textContent = theme === DARK ? "☾" : "✵";
  }

  function renderRarityGroups() {
    document.querySelectorAll(".rv-group[data-values]").forEach((group) => {
      const values = group.dataset.values.split("|");
      if (selectedRarityIndex === "all") {
        group.innerHTML = values
          .map((v, i) => `<span class="rv-${Math.min(i, 3)}">${v}</span>`)
          .join("/");
      } else {
        const idx = Math.min(parseInt(selectedRarityIndex, 10), values.length - 1);
        group.innerHTML = `<span class="rv-${Math.min(idx, 3)} rv-single">${values[idx]}</span>`;
      }
    });
  }

  function applyAbilityHighlight() {
    const cards = document.querySelectorAll(".compendium-card[data-tags]");
    if (selectedAbilityTags.size === 0) {
      cards.forEach((card) => {
        card.classList.remove("ability-highlighted", "ability-dimmed");
      });
      return;
    }

    cards.forEach((card) => {
      const tags = card.dataset.tags ? card.dataset.tags.split(",").filter(Boolean) : [];
      const isMatch = tags.some((t) => selectedAbilityTags.has(t));
      card.classList.toggle("ability-highlighted", isMatch);
      card.classList.toggle("ability-dimmed", !isMatch);
    });
  }

  function applyLanguage(lang) {
    document.documentElement.setAttribute("lang", lang);
    const langIcon = document.getElementById("lang-toggle-icon");
    if (langIcon) langIcon.textContent = lang.toUpperCase();

    const titleAttr = lang === "en" ? "titleEn" : "titleKo";
    if (document.documentElement.dataset[titleAttr]) {
      document.title = document.documentElement.dataset[titleAttr];
    }

    document.querySelectorAll("[data-ko][data-en]").forEach((el) => {
      const value = lang === "en" ? el.dataset.en : el.dataset.ko;
      if (value !== undefined) el.textContent = value;
    });

    document.querySelectorAll("[data-html-ko][data-html-en]").forEach((el) => {
      const value = lang === "en" ? el.dataset.htmlEn : el.dataset.htmlKo;
      if (value !== undefined) el.innerHTML = value;
    });

    document.querySelectorAll("img[data-alt-ko][data-alt-en]").forEach((img) => {
      img.alt = lang === "en" ? img.dataset.altEn : img.dataset.altKo;
    });

    document.querySelectorAll("[data-lang-block]").forEach((block) => {
      block.hidden = block.dataset.langBlock !== lang;
    });

    renderRarityGroups();
  }

  function initFilters() {
    const rarityButtons = document.getElementById("rarity-filter-buttons");
    if (rarityButtons) {
      rarityButtons.addEventListener("click", (event) => {
        const btn = event.target.closest(".rarity-btn");
        if (!btn) return;
        selectedRarityIndex = btn.dataset.rarityIdx;
        rarityButtons.querySelectorAll(".rarity-btn").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        renderRarityGroups();
      });
    }

    const abilityButtons = document.getElementById("ability-filter-buttons");
    if (abilityButtons) {
      abilityButtons.addEventListener("click", (event) => {
        const btn = event.target.closest(".ability-btn");
        if (!btn) return;
        const tag = btn.dataset.abilityTag;
        if (selectedAbilityTags.has(tag)) {
          selectedAbilityTags.delete(tag);
          btn.classList.remove("active");
        } else {
          selectedAbilityTags.add(tag);
          btn.classList.add("active");
        }
        applyAbilityHighlight();
      });
    }

    const notesButtons = document.getElementById("melody-notes-filter-buttons");
    const slotButtons = document.getElementById("melody-slot-filter-buttons");
    if (notesButtons || slotButtons) {
      const applyMelodyFilter = () => {
        const cards = document.querySelectorAll(".compendium-card[data-notes][data-slots]");
        let visibleCount = 0;
        cards.forEach((card) => {
          const notesMatch =
            selectedMelodyNotes === "all" || card.dataset.notes === selectedMelodyNotes;
          const slots = card.dataset.slots ? card.dataset.slots.split(",") : [];
          const slotMatch =
            selectedMelodySlot === "all" || slots.includes(selectedMelodySlot);
          const visible = notesMatch && slotMatch;
          card.hidden = !visible;
          if (visible) visibleCount += 1;
        });
        const emptyStatus = document.getElementById("melody-empty-status");
        if (emptyStatus) emptyStatus.hidden = visibleCount > 0;
      };

      if (notesButtons) {
        notesButtons.addEventListener("click", (event) => {
          const btn = event.target.closest(".melody-filter-btn");
          if (!btn) return;
          selectedMelodyNotes = btn.dataset.notesVal;
          notesButtons.querySelectorAll(".melody-filter-btn").forEach((b) => {
            b.classList.toggle("active", b === btn);
          });
          applyMelodyFilter();
        });
      }

      if (slotButtons) {
        slotButtons.addEventListener("click", (event) => {
          const btn = event.target.closest(".melody-filter-btn");
          if (!btn) return;
          selectedMelodySlot = btn.dataset.slotVal;
          slotButtons.querySelectorAll(".melody-filter-btn").forEach((b) => {
            b.classList.toggle("active", b === btn);
          });
          applyMelodyFilter();
        });
      }
    }
  }

  function syncPreferences() {
    applyColorTheme(getUserColorTheme());
    const nextLang = getUserLanguage();
    if (nextLang !== currentLang || !document.documentElement.dataset.i18nInitialized) {
      currentLang = nextLang;
      applyLanguage(currentLang);
      document.documentElement.dataset.i18nInitialized = "1";
    }
  }

  function init() {
    syncPreferences();
    initFilters();

    window.addEventListener("pageshow", () => {
      syncPreferences();
    });

    const darkToggle = document.getElementById("dark-mode-toggle");
    if (darkToggle) {
      darkToggle.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("color-theme") === DARK ? LIGHT : DARK;
        applyColorTheme(next);
        localStorage.setItem("color-theme", next);
      });
    }

    const langToggle = document.getElementById("lang-toggle");
    if (langToggle) {
      langToggle.addEventListener("click", () => {
        currentLang = currentLang === "ko" ? "en" : "ko";
        setCookie("lang", currentLang);
        localStorage.setItem("lang", currentLang);
        applyLanguage(currentLang);
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
