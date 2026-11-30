const characters = [
  { id: "scarlet", name: "스칼렛", name_en: "Scarlet" },
  {
    id: "the_piped_piper",
    name: "피리 부는 사나이",
    name_en: "The Pied Piper",
  },
  { id: "beowulf", name: "베오울프", name_en: "Beowulf" },
  { id: "the_snow_queen", name: "눈의 여왕", name_en: "The Snow Queen" },
  { id: "aladdin", name: "알라딘", name_en: "Aladdin" },
  { id: "melusine", name: "멜루신", name_en: "Melusine" },
  { id: "geppetto", name: "제페토", name_en: "Geppetto" },
  { id: "wukong", name: "손오공", name_en: "Sun Wukong" },
  { id: "carmilla", name: "카르밀라", name_en: "Carmilla" },
  { id: "romeo", name: "로미오", name_en: "Romeo" },
  { id: "juliet", name: "줄리엣", name_en: "Juliet" },
  { id: "merlin", name: "멀린", name_en: "Merlin" },
  { id: "kintaro", name: "킨타로", name_en: "Kintarō" },
];

const I18N = {
  ko: {
    buildNamePlaceholder: "빌드 이름",
    loadTitle: "빌드 불러오기",
    shareTitle: "공유",
    close: "닫기",
    back: "돌아가기",
    noSavedBuilds: "저장된 빌드가 없습니다.",
    confirmDelete: "정말 삭제하시겠습니까?",
    enterBuildName: "빌드 이름을 입력하세요.",
    buildNameMaxLength: "빌드 이름은 20자까지 작성 가능합니다.",
    overwriteConfirm: (name) => `${name}은 이미 있는 빌드입니다. 덮어쓰시겠습니까?`,
    overwriteKeyword: "덮어쓰시겠습니까?",
    saveComplete: (name) => `'${name}' 저장이 완료되었습니다.`,
    loadComplete: (name) => `'${name}' 불러오기가 완료되었습니다.`,
    rarityLabel: "등급 수치",
    rarityAll: "전체",
    rarities: {
      COMMON: "일반",
      RARE: "희귀",
      EPIC: "서사",
      LEGENDARY: "전설",
      CURSED: "저주받음",
    },
    abilityLabel: "능력 하이라이트",
    abilities: {
      attack: "공격",
      power: "파워",
      special: "특수",
      defense: "방어",
      trait: "고유 능력",
      dash: "돌진",
      ultimate: "궁극기",
    },
    notes: (n) => `음표 ${n}`,
    shareHeaders: {
      character: "캐릭터",
      startTalents: "시작 특성",
      talents: "특성",
      ultimates: "궁극기",
      ultimateTalents: "궁극기 특성",
      melodies: "멜로디",
      magicalObjects: "마법 물체",
    },
  },
  en: {
    buildNamePlaceholder: "Build Name",
    loadTitle: "Load Build",
    shareTitle: "Share",
    close: "Close",
    back: "Back",
    noSavedBuilds: "No saved builds.",
    confirmDelete: "Delete this build?",
    enterBuildName: "Please enter a build name.",
    buildNameMaxLength: "Build name can be up to 20 characters.",
    overwriteConfirm: (name) => `'${name}' already exists. Overwrite?`,
    overwriteKeyword: "Overwrite?",
    saveComplete: (name) => `'${name}' saved.`,
    loadComplete: (name) => `'${name}' loaded.`,
    rarityLabel: "Rarity Values",
    rarityAll: "All",
    rarities: {
      COMMON: "Common",
      RARE: "Rare",
      EPIC: "Epic",
      LEGENDARY: "Legendary",
      CURSED: "Cursed",
    },
    abilityLabel: "Highlight",
    abilities: {
      attack: "Attack",
      power: "Power",
      special: "Special",
      defense: "Defense",
      trait: "Trait",
      dash: "Dash",
      ultimate: "Ultimate",
    },
    notes: (n) => `Notes ${n}`,
    shareHeaders: {
      character: "Character",
      startTalents: "Starting Talent",
      talents: "Talents",
      ultimates: "Ultimate",
      ultimateTalents: "Ultimate Talent",
      melodies: "Melodies",
      magicalObjects: "Magical Objects",
    },
  },
};

const initialTalents = {
  startTalents: [],
  talents: [],
  ultimates: [],
  ultimateTalents: [],
  melodies: [],
  magicalObjects: [],
};

const COLOR_THEME = {
  DARK: { name: "dark", icon: "☾" },
  LIGHT: { name: "light", icon: "✵" },
};

const rarityColors = ["#fff", "#88f", "#d8bfd8", "#ff0"];
const stackableRarities = ["COMMON", "RARE", "EPIC"];

let currentLang = getUserLanguage();
let selectedRarityIndex = "all";
const selectedAbilityTags = new Set();

let originalCharacterTalents = null;
let originalMagicalObjects = null;
let originalMelodies = null;
let selectedTalents = {
  characterId: "",
  startTalents: [],
  talents: [],
  ultimates: [],
  ultimateTalents: [],
  melodies: [],
  magicalObjects: [],
};
let selectedCharacter = null;
let routeVersion = 0;

let tooltipTimer = null;

let lastTouchedItem = null;

const characterName = document.getElementById("character-name");
const characterImage = document.getElementById("character-image");
const characterButtonsContainer = document.getElementById("character-buttons");
const startTalents = document.getElementById("start-talents");
const talents = document.getElementById("talents");
const ultimates = document.getElementById("ultimates");
const ultimateTalents = document.getElementById("ultimate-talents");
const melodies = document.getElementById("melodies");
const magicalObjects = document.getElementById("magical-objects");
const mainPage = document.getElementById("main-page");
const detailPage = document.getElementById("detail-page");
const headerLogo = document.getElementById("header-logo");
const darkModeToggle = document.getElementById("dark-mode-toggle");
const darkModeToggleIcon = document.getElementById("dark-mode-toggle-icon");
const langToggle = document.getElementById("lang-toggle");
const langToggleIcon = document.getElementById("lang-toggle-icon");
const backButton = document.getElementById("back-button");
const rarityFilterButtons = document.getElementById("rarity-filter-buttons");
const abilityFilterButtons = document.getElementById("ability-filter-buttons");

document.addEventListener("DOMContentLoaded", DOMContentLoadedHandler);
characters.forEach(createCharacterImage);
applyLanguage(currentLang);
handleRouteChange();
window.addEventListener("popstate", popstateHandler);

darkModeToggle.addEventListener("click", darkModeToggleClickHandler);
langToggle.addEventListener("click", langToggleClickHandler);
rarityFilterButtons.addEventListener("click", rarityFilterClickHandler);
abilityFilterButtons.addEventListener("click", abilityFilterClickHandler);
headerLogo.addEventListener("click", headerLogoClickHandler);
mainPage.addEventListener("click", mainPageClickHandler);
detailPage.addEventListener("click", detailPageClickHandler);
backButton.addEventListener("click", backButtonClickHandler);
function getCookie(name) {
  const match = document.cookie.match(new RegExp("(^| )" + name + "=([^;]+)"));
  return match ? decodeURIComponent(match[2]) : null;
}

function setCookie(name, value, maxAgeSeconds = 31536000) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
}

function getUserLanguage() {
  const cookieLang = getCookie("lang");
  if (cookieLang === "ko" || cookieLang === "en") return cookieLang;
  const storedLang = localStorage.getItem("lang");
  if (storedLang === "ko" || storedLang === "en") return storedLang;
  return "ko";
}

function getLocalizedName(item) {
  if (!item) return "";
  return currentLang === "en" && item.name_en ? item.name_en : item.name;
}

function getLocalizedDescription(item) {
  if (!item) return "";
  if (currentLang === "en") {
    return item.description_en || item.effect_en || item.description || item.effect || "";
  }
  return item.description || item.effect || "";
}

function getLocalizedSetEffect(item) {
  if (!item) return "";
  return currentLang === "en" && item.setEffect_en ? item.setEffect_en : item.setEffect;
}

function langToggleClickHandler() {
  currentLang = currentLang === "ko" ? "en" : "ko";
  setCookie("lang", currentLang);
  localStorage.setItem("lang", currentLang);
  applyLanguage(currentLang);
}

function applyLanguage(lang) {
  const t = I18N[lang] || I18N.ko;
  document.documentElement.setAttribute("lang", lang);
  localizeBuildUI();
  if (langToggleIcon) {
    langToggleIcon.textContent = lang.toUpperCase();
  }

  const backBtnText = document.getElementById("back-button-text");
  if (backBtnText) backBtnText.textContent = t.back;

  const rarityFilterLabel = document.getElementById("rarity-filter-label");
  if (rarityFilterLabel) rarityFilterLabel.textContent = t.rarityLabel;

  const rarityBtnAll = document.getElementById("rarity-btn-all");
  if (rarityBtnAll) rarityBtnAll.textContent = t.rarityAll;
  const rarityBtn0 = document.getElementById("rarity-btn-0");
  if (rarityBtn0) rarityBtn0.textContent = t.rarities.COMMON;
  const rarityBtn1 = document.getElementById("rarity-btn-1");
  if (rarityBtn1) rarityBtn1.textContent = t.rarities.RARE;
  const rarityBtn2 = document.getElementById("rarity-btn-2");
  if (rarityBtn2) rarityBtn2.textContent = t.rarities.EPIC;
  const rarityBtn3 = document.getElementById("rarity-btn-3");
  if (rarityBtn3) rarityBtn3.textContent = t.rarities.LEGENDARY;

  const abilityFilterLabel = document.getElementById("ability-filter-label");
  if (abilityFilterLabel) abilityFilterLabel.textContent = t.abilityLabel;

  Object.entries(t.abilities).forEach(([tag, label]) => {
    const btn = document.getElementById(`ability-btn-${tag}`);
    if (btn) btn.textContent = label;
  });


  if (selectedCharacter) {
    characterName.textContent = getLocalizedName(selectedCharacter);
    characterImage.setAttribute("alt", getLocalizedName(selectedCharacter));
  }

  document.querySelectorAll(".character-portrait").forEach((img) => {
    const charObj = characters.find((c) => c.id === img.dataset.character);
    if (charObj) {
      img.setAttribute("alt", getLocalizedName(charObj));
    }
  });

  document.querySelectorAll("[data-ko][data-en]").forEach((el) => {
    el.textContent = lang === "en" ? el.dataset.en : el.dataset.ko;
  });
}

function rarityFilterClickHandler(event) {
  const btn = event.target.closest(".rarity-btn");
  if (!btn) return;
  selectedRarityIndex = btn.dataset.rarityIdx;
  rarityFilterButtons.querySelectorAll(".rarity-btn").forEach((b) => {
    b.classList.toggle("active", b === btn);
  });
}

function abilityFilterClickHandler(event) {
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
  updateAbilityHighlight();
}

function updateAbilityHighlight() {

  const targetItems = document.querySelectorAll(
    "#start-talents-row .item, #talents-row .item, #ultimates-row .item, #ultimate-talents-row .item, #magical-objects-row .item",
  );

  if (selectedAbilityTags.size === 0) {
    targetItems.forEach((item) => {
      item.classList.remove("ability-highlighted", "ability-dimmed");
    });
    return;
  }

  targetItems.forEach((item) => {
    const tags = item.dataset.tags ? item.dataset.tags.split(",").filter(Boolean) : [];
    const isMatch = tags.some((t) => selectedAbilityTags.has(t));
    item.classList.toggle("ability-highlighted", isMatch);
    item.classList.toggle("ability-dimmed", !isMatch);
  });
}

function DOMContentLoadedHandler() {
  const savedColorTheme = getUserColorTheme();
  applyColorTheme(savedColorTheme);
  applyLanguage(currentLang);
}

window.addEventListener("pageshow", () => {
  applyColorTheme(getUserColorTheme());
  const nextLang = getUserLanguage();
  if (nextLang !== currentLang) {
    currentLang = nextLang;
    applyLanguage(currentLang);
  }
});

function darkModeToggleClickHandler() {
  const currentColorTheme =
    document.documentElement.getAttribute("color-theme");
  const changedColorTheme =
    currentColorTheme === COLOR_THEME.DARK.name
      ? COLOR_THEME.LIGHT
      : COLOR_THEME.DARK;

  applyColorTheme(changedColorTheme.name);
  localStorage.setItem("color-theme", changedColorTheme.name);
}

function headerLogoClickHandler(event) {
  event.preventDefault();
  navigateTo("/");
}

function popstateHandler() {
  handleRouteChange();
  hideTooltip();
}

function mainPageClickHandler(event) {
  // 캐릭터 버튼 클릭 이벤트 처리 (navigateTo() 사용)
  if (event.target.classList.contains("character-portrait")) {
    const characterId = event.target.dataset.character;
    navigateTo(`/characters/${characterId}`);
  }
}

function detailPageClickHandler(event) {
  if (event.target.closest(".disabled")) return;

  const item = event.target.closest("#character-table .item");
  if (!item) return;

  if (window.matchMedia("(max-width: 768px)").matches) {
    // 모바일에서는 두 번 터치 시 선택
    if (lastTouchedItem === item) {
      // 두 번째 터치 시 선택
      itemClickHandler(item);
      lastTouchedItem = null;
    } else {
      // 첫 번째 터치 시 설명 표시
      showTooltip({ target: item });
      lastTouchedItem = item;
    }
  } else {
    // PC에서는 바로 선택
    itemClickHandler(item);
  }
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function moveTalentWithFeedback(item, move, direction) {
  const origin = item.parentElement;
  if (!move(item) || reduceMotion.matches) return;

  const trail = item.querySelector("img").cloneNode();
  trail.classList.add("talent-trail");
  trail.alt = "";
  origin.append(trail);
  const distance = direction * 11;
  const leaving = trail.animate([
    { opacity: .85, translate: "0" },
    { opacity: 0, translate: distance + "px" },
  ], { duration: 95, easing: "ease-out" });
  leaving.onfinish = leaving.oncancel = () => trail.remove();

  item.animate([
    { opacity: 0, translate: -distance + "px" },
    { opacity: 1, translate: direction * 2 + "px", offset: .78 },
    { opacity: 1, translate: "0" },
  ], { duration: 135, easing: "ease-out" });
}

function itemClickHandler(item) {
  const tr = item.closest("tr");
  const row = tr.dataset.row;
  if (!row) return;

  if (row === "4") {
    if (item.closest(".right-col")) {
      moveTalentWithFeedback(item, melodyMoveRightToLeft, -1);
    } else {
      moveTalentWithFeedback(item, melodyMoveLeftToRight, 1);
    }
    updateMelodyState();
  } else if (row === "5") {
    if (item.closest(".right-col")) {
      magicalObjectMoveRightToLeft(item);
    } else {
      magicalObjectMoveLeftToRight(item, true);
    }
  } else {
    if (item.closest(".right-col")) {
      if (row === "2") {
        const ultimateTalentsItems = document.querySelectorAll(
          "#ultimate-talents-row .right-col .item",
        );
        ultimateTalentsItems.forEach((talent) => moveTalentWithFeedback(talent, moveRightToLeft, -1));
      }
      moveTalentWithFeedback(item, moveRightToLeft, -1);
    } else {
      moveTalentWithFeedback(item, moveLeftToRight, 1);
    }

    if (row === "2") {
      updateUltimateTalentsState();
    }
  }
}

function getUserColorTheme() {
  const savedColorTheme = localStorage.getItem("color-theme");
  if (savedColorTheme) return savedColorTheme;
  const osColorTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
    ? COLOR_THEME.DARK.name
    : COLOR_THEME.LIGHT.name;
  return osColorTheme;
}

function applyColorTheme(theme) {
  document.documentElement.setAttribute("color-theme", theme);
  darkModeToggleIcon.textContent = theme === COLOR_THEME.DARK.name ? "☾" : "✵";
}

function createCharacterImage(character) {
  const img = document.createElement("img");
  img.id = character.id;
  img.classList.add("character-portrait");
  img.setAttribute("data-character", character.id);
  img.setAttribute("src", `/assets/${character.id}/portrait.webp`);
  img.setAttribute("alt", getLocalizedName(character));
  characterButtonsContainer.appendChild(img);
}

function setRobotsMeta(content) {
  let meta = document.querySelector('meta[name="robots"]');
  if (!content) {
    if (meta) meta.remove();
    return;
  }
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "robots";
    document.head.appendChild(meta);
  }
  meta.content = content;
}

function updatePageSeo(title, description) {
  document.title = title;
  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta && description) {
    descMeta.setAttribute("content", description);
  }
}

function showPage(pageId, characterId) {
  const notFoundPage = document.getElementById("not-found-page");
  if (notFoundPage) {
    notFoundPage.hidden = true;
    notFoundPage.innerHTML = "";
  }
  setRobotsMeta(null);

  if (pageId === "main") {
    mainPage.style.display = "block";
    detailPage.style.display = "none";
    updatePageSeo(
      "Ravenswatcher | Ravenswatch 빌더 & 특성 도감",
      "Ravenswatch 13명 영웅의 특성, 궁극기, 멜로디, 마법 물체 빌드를 설계하고 저장·공유할 수 있는 빌더 및 도감입니다."
    );
    refreshPublicBuilds();
  } else if (pageId === "detail") {
    const character = characters.find((char) => char.id === characterId);
    if (character) {
      updatePageSeo(
        `${getLocalizedName(character)} 빌더 | Ravenswatcher`,
        `Ravenswatch ${character.name}의 시작 특성, 일반 특성, 궁극기, 멜로디, 마법 물체 빌드를 조합하고 공유하세요.`
      );
    }
    showCharacterPage(characterId, routeVersion);
    mainPage.style.display = "none";
    detailPage.style.display = "block";
  }
}

function show404Page() {
  mainPage.style.display = "none";
  detailPage.style.display = "none";
  setRobotsMeta("noindex, nofollow");
  updatePageSeo(
    "페이지를 찾을 수 없습니다 | Ravenswatcher",
    "요청하신 페이지를 찾을 수 없습니다."
  );

  const notFoundPage = document.getElementById("not-found-page");
  if (!notFoundPage) return;
  notFoundPage.hidden = false;
  notFoundPage.innerHTML = `
    <section class="not-found-box" role="alert">
      <h2>페이지를 찾을 수 없습니다 (404)</h2>
      <p>요청하신 영웅이나 페이지 주소가 올바르지 않거나 삭제되었습니다.<br />아래 버튼을 통해 빌더 또는 특성 도감으로 이동해 주세요.</p>
      <div class="not-found-actions">
        <a class="fancy-link" href="/"><fancy-button background-color="blue"><span slot="text">빌더 홈으로</span></fancy-button></a>
        <a class="fancy-link" href="/guides/"><fancy-button><span slot="text">도감 보기</span></fancy-button></a>
      </div>
    </section>
  `;
}

function handleRouteChange() {
  routeVersion += 1;
  resetPublicBuildDetail();
  const path = window.location.pathname;
  if (path === "/") {
    showPage("main");
  } else if (path.startsWith("/characters/")) {
    const characterId = path.split("/")[2];
    const character = characters.find((char) => char.id === characterId);
    if (character) {
      showPage("detail", characterId);
    } else {
      show404Page();
    }
  } else {
    show404Page();
  }
}

// history.pushState() 호출 시 라우팅 처리
function navigateTo(path) {
  history.pushState(null, "", path);
  handleRouteChange();
}

// 캐릭터 페이지 표시
async function showCharacterPage(characterId, version) {
  const params = new URLSearchParams(window.location.search);
  const publicId = params.get("build");
  try {
    const [characterResponse, magicalObjectsResponse, melodiesResponse] =
      await Promise.all([
        fetch(`/assets/${characterId}/talents.json`),
        fetch(`/assets/magical_objects/magicalObjects.json`),
        fetch(`/assets/melodies/melodies.json`),
      ]);

    const resources = await Promise.all([characterResponse.json(), magicalObjectsResponse.json(), melodiesResponse.json()]);
    if (version !== routeVersion) return;
    [originalCharacterTalents, originalMagicalObjects, originalMelodies] = resources;

    if (!originalCharacterTalents) {
      throw new Error("Character talents not found");
    }

    // 페이지를 다시 로드할 때 초기화
    const character = characters.find((char) => char.id === characterId);
    if (character) {
      characterName.textContent = getLocalizedName(character);
      selectedCharacter = character;
    }

    characterImage.setAttribute("data-character", characterId);
    characterImage.setAttribute("src", `/assets/${characterId}/icon.png`);
    characterImage.setAttribute("alt", getLocalizedName(character));

    initializeTalents();
    initializePlaceholders();
    selectedTalents = { ...initialTalents, characterId };

    addTooltipEventListeners();
    updateUltimateTalentsState();
    updateMelodyState();
    updateAbilityHighlight();

    const shareData = params.get("share");

    if (shareData) {
      selectedTalents = JSON.parse(decodeURIComponent(atob(shareData)));
      applySelectedTalents();

      const url = new URL(window.location);
      url.searchParams.delete("share");
      history.replaceState(null, "", url);
    }

    if (publicId) {
      try {
        const build = await publicBuildRequest(`/api/builds/${encodeURIComponent(publicId)}`);
        if (version !== routeVersion) return;
        if (build.data.characterId !== characterId) throw new Error("not_found");
        selectedTalents = { ...initialTalents, ...build.data };
        applySelectedTalents();
        displayPublicBuild(build);
      } catch (error) {
        if (version !== routeVersion) return;
        showPublicBuildStatus(publicBuildError(error));
      }
    }
    enablePublicBuildPublishing();
  } catch (error) {
    console.error("Error fetching talents:", error);
  }
}

function initializeTalents() {
  startTalents.innerHTML = originalCharacterTalents.startTalents
    .map(makeCharacterItemBlock)
    .join("");
  talents.innerHTML = originalCharacterTalents.talents
    .map(makeCharacterItemBlock)
    .join("");
  ultimates.innerHTML = originalCharacterTalents.ultimates
    .map(makeCharacterItemBlock)
    .join("");
  ultimateTalents.innerHTML = originalCharacterTalents.ultimateTalents
    .map(makeCharacterItemBlock)
    .join("");
  melodies.innerHTML = makeMelodiesContainer();
  magicalObjects.innerHTML = originalMagicalObjects
    .map(makeObjectItemBlock)
    .join("");
}

function makeMelodiesContainer() {
  const noteCounts = [4, 5, 6];
  return `<div class="melody-row-container">
    ${noteCounts
      .map((notes) => {
        const filtered = originalMelodies.filter((m) => m.notes === notes);
        return `<div class="musical-staff">
          <div class="staff-rows">
            <div></div><div></div><div></div><div></div>
          </div>
          <div class="measures">
            ${filtered
              .map(
                (m) => `<div class="measure">${makeMelodyItemBlock(m)}</div>`,
              )
              .join("")}
          </div>
        </div>`;
      })
      .join("")}
  </div>`;
}

function makeMelodyItemBlock(itemObject) {
  const { id: itemId } = itemObject;
  const itemIcon = `${itemId}.png`;
  const itemBlock = createItemBlock(itemId, itemObject, itemIcon, "melodies");
  return itemBlock.outerHTML;
}

function initializePlaceholders() {
  // 오른쪽 열의 아이템 초기화
  const rightCols = document.querySelectorAll("#detail-page .right-col");
  rightCols.forEach((col) => (col.innerHTML = ""));

  const rows = document.querySelectorAll("#detail-page table tr");
  const placeholdersCount = [1, 7, 1, 1, 3, 1]; // 각 줄에 필요한 placeholder 개수

  rows.forEach((row, index) => {
    const rightCol = row.querySelector(".right-col");
    const count = placeholdersCount[index];
    rightCol.innerHTML = null;

    if (row.id === "melodies-row") {
      const staff = document.createElement("div");
      staff.classList.add("musical-staff");

      const staffRows = document.createElement("div");
      staffRows.classList.add("staff-rows");
      for (let i = 0; i < 4; i++) {
        staffRows.appendChild(document.createElement("div"));
      }
      staff.appendChild(staffRows);

      const measures = document.createElement("div");
      measures.classList.add("measures");
      for (let i = 0; i < count; i++) {
        const measure = document.createElement("div");
        measure.classList.add("measure");
        measure.appendChild(createPlaceholder());
        measures.appendChild(measure);
      }
      staff.appendChild(measures);
      rightCol.appendChild(staff);
    } else {
      for (let i = 0; i < count; i++) {
        rightCol.appendChild(createPlaceholder());
      }
    }
  });
}

function createPlaceholder() {
  const placeholder = document.createElement("div");
  placeholder.classList.add("item-block");
  placeholder.dataset.itemId = "";

  const placeholderInner = document.createElement("div");
  placeholderInner.classList.add("placeholder");
  placeholder.appendChild(placeholderInner);

  return placeholder;
}

function addTooltipEventListeners() {
  const items = document.querySelectorAll(".item");
  items.forEach((item) => {
    item.addEventListener("mouseover", showTooltip);
    item.addEventListener("mouseout", hideTooltip);
  });
}

function makeCharacterItemBlock(itemObject) {
  try {
    const { id: itemId, icon: itemIcon, tags = [] } = itemObject;
    const itemBlock = createItemBlock(
      itemId,
      itemObject,
      itemIcon,
      selectedCharacter.id,
      tags,
    );
    if (
      itemBlock.parentElement &&
      itemBlock.parentElement.id === "ultimate-talents"
    ) {
      itemBlock.classList.add("disabled");
    }
    return itemBlock.outerHTML;
  } catch (error) {
    console.error("Error making item block:", error);
  }
}

function makeObjectItemBlock(itemObject) {
  try {
    const {
      id: itemId,
      icon: itemIcon,
      rarity: itemRarity,
      tags = [],
    } = itemObject;
    const itemBlock = createItemBlock(
      itemId,
      itemObject,
      itemIcon,
      "magical_objects",
      tags,
    );
    const item = itemBlock.querySelector(".item");
    if (item) {
      item.dataset.rarity = itemRarity;
    }
    if (
      itemBlock.parentElement &&
      itemBlock.parentElement.classList.contains("right-col")
    ) {
      const countSpan = document.createElement("span");
      countSpan.classList.add("item-count");
      countSpan.textContent = "1";
      itemBlock.appendChild(countSpan);
    }
    return itemBlock.outerHTML;
  } catch (error) {
    console.error("Error making item block:", error);
  }
}

function createItemBlock(itemId, itemObject, itemIcon, characterId, tags = []) {
  const itemBlock = document.createElement("div");
  const item = document.createElement("div");
  const img = document.createElement("img");

  itemBlock.classList.add("item-block");
  itemBlock.dataset.itemId = itemId;

  item.classList.add("item");
  item.dataset.itemId = itemId;
  if (tags && tags.length > 0) {
    item.dataset.tags = tags.join(",");
  }
  img.src = `/assets/${characterId}/${itemIcon}`;
  setImageName(img, itemObject);
  img.classList.add("item-icon");

  item.appendChild(img);
  itemBlock.appendChild(item);

  return itemBlock;
}

function melodyMoveLeftToRight(item) {
  const tr = item.closest("tr");
  const rightCol = tr.querySelector(".right-col");
  const itemData = originalMelodies.find(
    (m) => m.id === item.dataset.itemId,
  );
  if (!itemData) return false;

  const measures = rightCol.querySelectorAll(".measure");
  for (let i = 0; i < measures.length; i++) {
    const measure = measures[i];
    const placeholder = measure.querySelector(".placeholder");

    if (itemData.slot[i] && placeholder) {
      const itemBlock = item.parentElement;
      const placeholderBlock = placeholder.parentElement;

      placeholderBlock.dataset.itemId = item.dataset.itemId;
      placeholder.replaceWith(item);
      itemBlock.appendChild(placeholder);
      hideTooltip();
      syncSelectedData();
      return true;
    }
  }
  return false;
}

function melodyMoveRightToLeft(item) {
  const tr = item.closest("tr");
  const leftCol = tr.querySelector(".left-col");
  const originalItemBlock = leftCol.querySelector(
    `[data-item-id="${item.dataset.itemId}"]`,
  );

  if (!originalItemBlock) {
    return false;
  }

  const itemBlock = item.parentElement;
  const placeholder = originalItemBlock.querySelector(".placeholder");

  if (placeholder) {
    placeholder.replaceWith(item);
    itemBlock.appendChild(placeholder);
  } else {
    originalItemBlock.appendChild(item);
  }

  hideTooltip();
  syncSelectedData();
  return true;
}

function magicalObjectMoveLeftToRight(item, animateEntry = false) {
  const itemBlock = item.parentElement;
  const itemData = originalMagicalObjects.find(
    (obj) => obj.id === itemBlock.dataset.itemId,
  );

  const rowElement = itemBlock.parentElement.parentElement;
  const rightCol = rowElement.querySelector(".right-col");
  const existingItemBlock = rightCol.querySelector(
    `[data-item-id="${item.dataset.itemId}"]`,
  );

  if (existingItemBlock && stackableRarities.includes(itemData?.rarity)) {
    // 이미 존재하는 아이템 블록이 있으면 개수만 증가
    const countSpan = existingItemBlock.querySelector(".item-count");
    countSpan.textContent = parseInt(countSpan.textContent) + 1;
  } else {
    if (existingItemBlock && !stackableRarities.includes(itemData?.rarity)) {
      return false;
    }

    // 존재하지 않으면 새로운 아이템 블록 추가
    const newItemBlock = itemBlock.cloneNode(true);
    if (["LEGENDARY", "CURSED"].includes(itemData.rarity)) {
      itemBlock.classList.add("unique-selected");
      itemBlock.inert = true;
      hideTooltip();
    }

    if (stackableRarities.includes(itemData?.rarity)) {
      const countSpan = newItemBlock.querySelector(".item-count");
      if (countSpan) {
        countSpan.textContent = "1";
      } else {
        const newCountSpan = document.createElement("span");
        newCountSpan.classList.add("item-count");
        newCountSpan.textContent = "1";
        newItemBlock.appendChild(newCountSpan);
      }
    }

    const placeholderInner = rightCol.querySelector(".placeholder");
    if (placeholderInner) {
      const placeholderBlock = placeholderInner.parentElement;
      rightCol.insertBefore(newItemBlock, placeholderBlock);
    } else {
      rightCol.appendChild(newItemBlock);
      rightCol.appendChild(createPlaceholder());
    }
    if (animateEntry && !reduceMotion.matches) {
      newItemBlock.animate([
        { opacity: 0, transform: "scale(.55)" },
        { opacity: 1, transform: "scale(1.14)", offset: .6 },
        { transform: "scale(.98)", offset: .84 },
        { transform: "scale(1)" },
      ], { duration: 205, easing: "ease-out" });
    }
    newItemBlock.addEventListener("mouseover", showTooltip);
    newItemBlock.addEventListener("mouseout", hideTooltip);
  }

  syncSelectedData();
  const tooltip = document.getElementById("tooltip");
  if (tooltip && tooltip.classList.contains("show")) {
    tooltip.innerHTML = makeTooltipInnerHTML(itemData);
  }
  return true;
}

function magicalObjectMoveRightToLeft(item) {
  const itemBlock = item.parentElement;

  const itemData = originalMagicalObjects.find(
    (obj) => obj.id === itemBlock.dataset.itemId,
  );

  let shouldUpdateTooltip = false;

  if (stackableRarities.includes(itemData.rarity)) {
    // 오른쪽 열의 아이템 클릭 시 개수 감소
    const countSpan = itemBlock.querySelector(".item-count");
    let count = parseInt(countSpan.textContent);
    countSpan.textContent = --count;

    if (count === 0) {
      // 개수가 0이 되면 아이템 블록 제거
      itemBlock.remove();
      hideTooltip();
    } else {
      shouldUpdateTooltip = true;
    }
  } else {
    // 중첩 불가능한 아이템 제거
    if (["LEGENDARY", "CURSED"].includes(itemData.rarity)) {
      const source = magicalObjects.querySelector('[data-item-id="' + itemData.id + '"]');
      if (source) {
        source.classList.remove("unique-selected");
        source.inert = false;
      }
    }
    itemBlock.remove();
    hideTooltip();
  }

  syncSelectedData();
  if (shouldUpdateTooltip) {
    const tooltip = document.getElementById("tooltip");
    tooltip.innerHTML = makeTooltipInnerHTML(itemData);
  }

  return true;
}

function moveRightToLeft(item) {
  const itemBlock = item.parentElement;
  const rowElement = itemBlock.parentElement.parentElement;
  const leftCol = rowElement.querySelector(".left-col");
  const originalItemBlock = leftCol.querySelector(
    `[data-item-id="${item.dataset.itemId}"]`,
  );

  if (!originalItemBlock) {
    return false;
  }

  const placeholder = originalItemBlock.querySelector(".placeholder");
  if (placeholder) {
    placeholder.replaceWith(item);
    itemBlock.appendChild(placeholder);
  } else {
    originalItemBlock.appendChild(item);
  }

  hideTooltip();
  syncSelectedData();
  return true;
}

function moveLeftToRight(item) {
  const itemBlock = item.parentElement;
  const rowElement = itemBlock.parentElement.parentElement;
  const rightCol = rowElement.querySelector(".right-col");
  const placeholder = rightCol.querySelector(".placeholder");

  if (!placeholder) {
    return false;
  }

  placeholder.parentElement.dataset.itemId = item.dataset.itemId;
  placeholder.replaceWith(item);
  itemBlock.appendChild(placeholder);
  hideTooltip();
  syncSelectedData();
  return true;
}

function syncSelectedData() {
  const newTalents = {
    characterId: selectedCharacter.id,
    startTalents: [],
    talents: [],
    ultimates: [],
    ultimateTalents: [],
    melodies: [],
    magicalObjects: [],
  };

  const rows = document.querySelectorAll("#detail-page table tr");
  rows.forEach((row) => {
    const rightCol = row.querySelector(".right-col");
    const itemBlocks = rightCol.querySelectorAll(
      ".item-block:not(.placeholder)",
    );

    itemBlocks.forEach((itemBlock) => {
      const itemId = itemBlock.dataset.itemId;
      const item = itemBlock.querySelector(".item");

      if (item) {
        const itemType = row.dataset.row;
        switch (itemType) {
          case "0":
            newTalents.startTalents.push({ id: itemId });
            break;
          case "1":
            newTalents.talents.push({ id: itemId });
            break;
          case "2":
            newTalents.ultimates.push({ id: itemId });
            break;
          case "3":
            newTalents.ultimateTalents.push({ id: itemId });
            break;
          case "4":
            newTalents.melodies.push({ id: itemId });
            break;
          case "5":
            const countSpan = itemBlock.querySelector(".item-count");
            const count = countSpan ? parseInt(countSpan.textContent) : 1;
            const existingObject = newTalents.magicalObjects.find(
              (obj) => obj.id === itemId,
            );
            if (existingObject) {
              existingObject.count += count;
            } else {
              newTalents.magicalObjects.push({ id: itemId, count });
            }
            break;
        }
      }
    });

    selectedTalents = newTalents;
  });
}

function showTooltip(event) {
  const itemElement = event.target.closest(".item");
  if (!itemElement) return;
  const itemId = itemElement.dataset.itemId;
  const item =
    originalCharacterTalents.startTalents.find((item) => item.id === itemId) ||
    originalCharacterTalents.talents.find((item) => item.id === itemId) ||
    originalCharacterTalents.ultimates.find((item) => item.id === itemId) ||
    originalCharacterTalents.ultimateTalents.find(
      (item) => item.id === itemId,
    ) ||
    originalMelodies.find((item) => item.id === itemId) ||
    originalMagicalObjects.find((item) => item.id === itemId);
  const tooltip = itemElement.closest("dialog") ? document.getElementById("preview-tooltip") : document.getElementById("tooltip");
  tooltip.innerHTML = makeTooltipInnerHTML(item);

  tooltip.classList.add("show"); // show 클래스 추가
  const rect = itemElement.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  const left = Math.max(4, Math.min(rect.left, window.innerWidth - tooltipRect.width - 4));
  const top = rect.bottom + tooltipRect.height + 5 <= window.innerHeight
    ? rect.bottom + 5 : Math.max(4, rect.top - tooltipRect.height - 5);
  tooltip.style.left = left + "px";
  tooltip.style.top = top + "px";

  clearTimeout(tooltipTimer);
  tooltipTimer = null;
}

function makeTooltipInnerHTML(item) {
  if (!item) return "";
  const t = I18N[currentLang] || I18N.ko;
  const itemId = item.id;
  const itemName = getLocalizedName(item) || "Unknown Item";
  let itemDescription = getLocalizedDescription(item) || "Description not found";
  let innerHTML = `<strong style="font-size: 1.2em;">${itemName}</strong>`;

  if (item && item.rarityValue) {
    item.rarityValue.forEach((values, index) => {
      let coloredValues;
      if (selectedRarityIndex === "all") {
        coloredValues = values
          .map((value, i) => {
            return `<span style="color: ${rarityColors[i]}">${value}</span>`;
          })
          .join("/");
      } else {
        const idx = Math.min(
          parseInt(selectedRarityIndex, 10),
          values.length - 1,
        );
        coloredValues = `<span style="color: ${rarityColors[idx]}; font-weight: bold;">${values[idx]}</span>`;
      }
      itemDescription = itemDescription.replace(`{${index}}`, coloredValues);
    });
  }

  // magicalObject의 경우 rarity와 setEffect 추가
  if (originalMagicalObjects.find((i) => i.id === itemId)) {
    const rarity = t.rarities[item.rarity] || "Unknown";
    const rarityColor =
      {
        COMMON: "#fff",
        RARE: "#88f",
        EPIC: "#d8bfd8",
        LEGENDARY: "#ff0",
        CURSED: "#f00",
      }[item.rarity] || "#fff";
    innerHTML += ` <span class="inline-box" style="color: ${rarityColor}; border-color: ${rarityColor}">${rarity}</span>`;
  }

  // melody의 경우 음표 개수 추가
  if (originalMelodies.find((i) => i.id === itemId)) {
    innerHTML += ` <span class="inline-box" style="color: #ff0; border-color: #ff0">${t.notes(item.notes)}</span>`;
  }

  // 능력 태그 배지 표시
  if (item.tags && item.tags.length > 0) {
    const badges = item.tags
      .map((tag) => `<span class="tooltip-tag-badge">${t.abilities[tag] || tag}</span>`)
      .join("");
    innerHTML += ` ${badges}`;
  }

  innerHTML += `<br>${itemDescription}`;

  // melody의 경우 slot 표시 추가
  if (originalMelodies.find((i) => i.id === itemId)) {
    const slots = item.slot || [false, false, false];
    innerHTML += `<div class="melody-slots">
      ${slots
        .map(
          (isActive) =>
            `<div class="melody-slot ${isActive ? "active" : ""}">♪</div>`,
        )
        .join("")}
    </div>`;
  }

  if (originalMagicalObjects.find((i) => i.id === itemId)) {
    const rarity = item.rarity;
    if (["COMMON", "RARE", "EPIC"].includes(rarity)) {
      const set = item.set;
      const setEffect = getLocalizedSetEffect(item);
      const selectedObj = selectedTalents.magicalObjects.find(
        (obj) => obj.id === itemId,
      );
      const selectedCount = selectedObj ? selectedObj.count : 0;
      const setColor = selectedCount >= set ? "#ff0" : "#888";

      innerHTML += `<br><span class="inline-box">x${set}</span> <span style="color: ${setColor};">${setEffect}</span>`;
    }
  }

  return innerHTML;
}

function hideTooltip() {
  document.querySelectorAll(".tooltip.show").forEach((tooltip) => tooltip.classList.remove("show"));
}

function backButtonClickHandler() {
  detailPage.style.display = "none";
  mainPage.style.display = "block";
  navigateTo("/");
}

function updateUltimateTalentsState() {
  const selectedUltimate = selectedTalents.ultimates[0];
  const ultimateTalentsItems = document.querySelectorAll(
    "#ultimate-talents .item-block",
  );

  ultimateTalentsItems.forEach((itemBlock) => {
    const itemId = itemBlock.dataset.itemId;
    if (!selectedUltimate) {
      itemBlock.classList.add("disabled");
    } else {
      if (itemId.startsWith(selectedUltimate.id)) {
        itemBlock.classList.remove("disabled");
      } else {
        itemBlock.classList.add("disabled");
      }
    }
  });
}

function updateMelodyState() {
  const rightCol = document.querySelector("#melodies-row .right-col");
  if (!rightCol) return;

  const measures = rightCol.querySelectorAll(".measure");
  const slotAvailability = Array.from(measures).map(
    (measure) => !!measure.querySelector(".placeholder"),
  );

  const melodyItems = document.querySelectorAll("#melodies .item-block");
  melodyItems.forEach((itemBlock) => {
    const melodyId = itemBlock.dataset.itemId;
    const itemData = originalMelodies.find((m) => m.id === melodyId);

    if (itemData) {
      const canBePlaced = itemData.slot.some(
        (isAllowed, index) => isAllowed && slotAvailability[index],
      );
      if (canBePlaced) {
        itemBlock.classList.remove("disabled");
      } else {
        itemBlock.classList.add("disabled");
      }
    }
  });
}

function applySelectedTalents() {
  // 선택된 talents를 페이지에 반영하는 로직
  const {
    startTalents,
    talents,
    ultimates,
    ultimateTalents,
    melodies,
    magicalObjects,
  } = selectedTalents;

  // 각 섹션을 초기화
  initializeTalents();
  initializePlaceholders();
  addTooltipEventListeners();

  // startTalents 반영
  startTalents.forEach((talent) => {
    const item = document.querySelector(
      `#start-talents [data-item-id="${talent.id}"] .item`,
    );
    if (item) moveLeftToRight(item);
  });

  // talents 반영
  talents.forEach((talent) => {
    const item = document.querySelector(
      `#talents [data-item-id="${talent.id}"] .item`,
    );
    if (item) moveLeftToRight(item);
  });

  // ultimates 반영
  ultimates.forEach((talent) => {
    const item = document.querySelector(
      `#ultimates [data-item-id="${talent.id}"] .item`,
    );
    if (item) moveLeftToRight(item);
  });

  // ultimateTalents 반영
  ultimateTalents.forEach((talent) => {
    const item = document.querySelector(
      `#ultimate-talents [data-item-id="${talent.id}"] .item`,
    );
    if (item) moveLeftToRight(item);
  });

  // melodies 반영
  if (melodies) {
    melodies.forEach((melody) => {
      const item = document.querySelector(
        `#melodies [data-item-id="${melody.id}"] .item`,
      );
      if (item) melodyMoveLeftToRight(item);
    });
  }

  // magicalObjects 반영
  magicalObjects.forEach((object) => {
    for (let i = 0; i < object.count; i++) {
      const item = document.querySelector(
        `#magical-objects [data-item-id="${object.id}"] .item`,
      );
      if (item) magicalObjectMoveLeftToRight(item);
    }
  });

  updateUltimateTalentsState();
  updateMelodyState();
  updateAbilityHighlight();
}
