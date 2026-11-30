const buildMessages = {
  vote: { ko: "추천", en: "Upvote" },
  voted: { ko: "오늘 추천한 빌드", en: "Already upvoted today" },
  voteCount: { ko: "추천 수", en: "Upvote count" },
  help: { ko: "빌더 사용법", en: "How to use the builder" },
  guide: { ko: "캐릭터를 고르고 특성과 마법 물체를 눌러 빌드를 만들어 보세요. 완성한 빌드는 메모와 함께 저장하고 공유할 수 있습니다.", en: "Choose a hero, then select talents and magical objects. Save your build with a note and share it with other players." },
  buildList: { ko: "빌드 목록", en: "Public builds" },
  heroFilter: { ko: "캐릭터 필터", en: "Filter by hero" },
  sort: { ko: "빌드 정렬", en: "Sort builds" },
  recent: { ko: "최신순", en: "Newest" },
  popular: { ko: "추천순", en: "Most upvoted" },
  name: { ko: "빌드 이름", en: "Build name" },
  memo: { ko: "빌드 메모", en: "Build notes" },
  optionalMemo: { ko: "빌드 메모 (선택)", en: "Build notes (optional)" },
  noteHint: { ko: "추천 특성이나 플레이 방법을 적어 보세요.", en: "Share your talent picks or tips for playing this build." },
  saveBuild: { ko: "빌드 저장", en: "Save build" },
  editBuild: { ko: "빌드 수정", en: "Update build" },
  deleteBuild: { ko: "빌드 삭제", en: "Delete build" },
  preview: { ko: "빌드 미리보기", en: "Build preview" },
  cancel: { ko: "취소", en: "Cancel" },
  save: { ko: "저장", en: "Save" },
  delete: { ko: "삭제", en: "Delete" },
  confirmDelete: { ko: "이 빌드를 삭제할까요?", en: "Delete this build?" },
  loading: { ko: "공개 빌드를 불러오는 중입니다.", en: "Loading builds\u2026" },
  loadingMore: { ko: "이전 빌드를 불러오는 중입니다.", en: "Loading more builds\u2026" },
  retry: { ko: "다시 시도", en: "Try again" },
  emptyList: { ko: "아직 공개된 빌드가 없습니다.", en: "No public builds yet." },
  emptyPreview: { ko: "아직 선택한 항목이 없습니다.", en: "No items selected yet." },
  saving: { ko: "저장 중입니다.", en: "Saving\u2026" },
  saved: { ko: "빌드를 저장했습니다.", en: "Build saved." },
  updated: { ko: "빌드를 수정했습니다.", en: "Build updated." },
  deleted: { ko: "빌드를 삭제했습니다.", en: "Build deleted." },
  daily_limit: { ko: "같은 IP에서는 하루에 빌드를 30개까지 공개할 수 있습니다.", en: "You can publish up to 30 builds per day from this IP address." },
  ip_limit: { ko: "같은 IP에서 공개할 수 있는 빌드 1,000개를 모두 사용했습니다.", en: "This IP address has reached its limit of 1,000 published builds." },
  empty_build: { ko: "특성이나 마법 물체를 하나 이상 골라 주세요.", en: "Select at least one talent or item." },
  invalid_text: { ko: "이름은 40자, 메모는 300자까지 입력할 수 있습니다.", en: "Use up to 40 characters for the name and 300 for the notes." },
  invalid_build: { ko: "빌드 이름과 선택한 특성을 확인해 주세요.", en: "Check the build name and selected talents." },
  not_owner: { ko: "이 브라우저에는 빌드를 관리할 권한이 없습니다.", en: "This browser does not have permission to manage this build." },
  not_found: { ko: "공개 빌드를 찾을 수 없습니다.", en: "Build not found." },
  already_voted: { ko: "오늘 이미 추천한 빌드입니다.", en: "You already upvoted this build today." },
  unavailable: { ko: "공개 빌드 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", en: "The build server is unavailable. Try again shortly." },
};

function setBuildMessage(element, key) {
  if (key) element.dataset.msg = key;
  else delete element.dataset.msg;
  element.textContent = key ? buildMessages[key][currentLang] : "";
}

function localizeBuildUI(root = document) {
  const fields = { msg: "textContent", msgTitle: "title", msgAria: "aria-label", msgPlaceholder: "placeholder" };
  for (const element of root.querySelectorAll("[data-msg], [data-msg-title], [data-msg-aria], [data-msg-placeholder]")) {
    for (const [field, target] of Object.entries(fields)) {
      const key = element.dataset[field];
      if (!key) continue;
      const value = buildMessages[key][currentLang];
      if (target === "textContent") element.textContent = value;
      else element.setAttribute(target, value);
    }
  }
  for (const image of root.querySelectorAll("img[data-name-ko]")) updateImageLanguage(image);
}

function updateImageLanguage(image) {
  image.alt = currentLang === "en" ? image.dataset.nameEn : image.dataset.nameKo;
  if (image.hasAttribute("title")) image.title = image.alt;
  if (image.parentElement?.matches("#build-character-filters button")) image.parentElement.title = image.alt;
}

function setImageName(image, item) {
  image.dataset.nameKo = item.name;
  image.dataset.nameEn = item.name_en || item.name;
  updateImageLanguage(image);
}

const buildOrder = document.getElementById("public-build-order");
const publicList = document.getElementById("public-build-list");
const listStatus = document.getElementById("public-build-list-status");
const listMoreLoader = document.getElementById("public-build-more-loader");
const listMoreStatus = document.getElementById("public-build-more-status");
const listRetryButton = document.getElementById("public-build-retry");
const listSentinel = document.getElementById("public-build-sentinel");
const publicDialog = document.getElementById("public-build-dialog");
const publicForm = document.getElementById("public-build-form");
const publishButton = document.getElementById("open-public-build-dialog");
const publicName = document.getElementById("public-build-name");
const publicNote = document.getElementById("public-build-note");
const formStatus = document.getElementById("public-build-form-status");
const detailStatus = document.getElementById("public-build-detail-status");
const publicMemo = document.getElementById("public-build-memo");
const buildTitle = document.getElementById("detail-build-title");
const deleteBuild = document.getElementById("delete-public-build");
const submitBuild = document.getElementById("submit-public-build");
const editName = document.getElementById("edit-build-name");
const editMemo = document.getElementById("edit-build-memo");
const detailVote = document.getElementById("detail-build-vote");
let openedBuild = null;
let selectedBuildCharacter = "";
let toastTimer;
const deleteDialog = document.getElementById("delete-build-dialog");
function showBuildToast(message) {
  const toast = document.getElementById("build-toast");
  clearTimeout(toastTimer);
  setBuildMessage(toast, message);
  toastTimer = setTimeout(() => { setBuildMessage(toast, ""); }, 3200);
}

function setupBuildFilters() {
  const group = document.getElementById("build-character-filters");
  for (const character of characters) {
    const button = document.createElement("button");
    button.type = "button";
    button.title = getLocalizedName(character);
    button.setAttribute("aria-pressed", "false");
    const image = document.createElement("img");
    image.src = "/assets/" + character.id + "/icon.png";
    setImageName(image, character);
    button.append(image);
    button.addEventListener("click", () => {
      selectedBuildCharacter = selectedBuildCharacter === character.id ? "" : character.id;
      for (const other of group.children) {
        other.setAttribute("aria-pressed", String(other === button && Boolean(selectedBuildCharacter)));
      }
      refreshPublicBuilds();
    });
    group.append(button);
  }
}
document.addEventListener("DOMContentLoaded", setupBuildFilters);
let listVersion = 0;
let nextBuildCursor = null;
let loadingMoreBuilds = false;
const loadedBuildIds = new Set();
let publishing = false;
let detailReady = false;

const buildListObserver = typeof IntersectionObserver === "function"
  ? new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    if (!listRetryButton.hidden) return;
    loadMorePublicBuilds();
  }, { rootMargin: "200px 0px" })
  : null;

function observeBuildSentinel() {
  if (!buildListObserver || !listSentinel) return;
  buildListObserver.unobserve(listSentinel);
  if (nextBuildCursor) buildListObserver.observe(listSentinel);
}

function publicBuildListPath(cursor = "") {
  const params = new URLSearchParams({
    sort: buildOrder.value,
    character: selectedBuildCharacter,
  });
  if (cursor) params.set("cursor", cursor);
  return `/api/builds?${params}`;
}

async function publicBuildRequest(path, data) {
  const options = data === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
  const response = await fetch(path, options);
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("unavailable");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function publicBuildError(error) {
  return Object.hasOwn(buildMessages, error.message) ? error.message : "unavailable";
}

function publicBuildLink(id, characterId) {
  return `/characters/${encodeURIComponent(characterId)}?build=${id}`;
}

function createPublicBuildRow(build) {
  const row = document.createElement("li");
  const link = document.createElement("a");
  const character = characters.find(({ id }) => id === build.characterId);
  link.href = publicBuildLink(build.id, build.characterId);
  const face = document.createElement("img");
  face.className = "build-face";
  face.src = "/assets/" + build.characterId + "/icon.png";
  if (character) setImageName(face, character);
  else face.alt = build.characterId;
  const summary = document.createElement("div");
  const icons = document.createElement("div");
  icons.className = "build-talent-icons";
  for (const talent of build.talents ?? []) {
    const image = document.createElement("img");
    image.src = "/assets/" + build.characterId + "/" + talent.icon;
    image.title = getLocalizedName(talent);
    setImageName(image, talent);
    icons.append(image);
  }
  const title = document.createElement("strong");
  title.textContent = build.name;
  summary.append(icons, title);
  link.append(face, summary);
  link.addEventListener("click", (event) => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateTo(link.pathname + link.search);
  });
  row.append(link, createVoteButton(build, listStatus));
  return row;
}

function appendPublicBuilds(builds) {
  for (const build of builds) {
    if (loadedBuildIds.has(build.id)) continue;
    loadedBuildIds.add(build.id);
    publicList.append(createPublicBuildRow(build));
  }
}

async function refreshPublicBuilds() {
  const version = ++listVersion;
  nextBuildCursor = null;
  loadingMoreBuilds = false;
  loadedBuildIds.clear();
  observeBuildSentinel();
  listMoreLoader.hidden = true;
  listRetryButton.hidden = true;
  setBuildMessage(listMoreStatus, "");
  setBuildMessage(listStatus, "loading");
  publicList.replaceChildren();
  try {
    const result = await publicBuildRequest(publicBuildListPath());
    if (version !== listVersion) return;
    const builds = result.builds ?? [];
    nextBuildCursor = result.nextCursor ?? null;
    setBuildMessage(listStatus, builds.length ? "" : "emptyList");
    appendPublicBuilds(builds);
    observeBuildSentinel();
  } catch (error) {
    if (version === listVersion) setBuildMessage(listStatus, publicBuildError(error));
  }
}

async function loadMorePublicBuilds() {
  if (loadingMoreBuilds || !nextBuildCursor || location.pathname !== "/") return;
  const version = listVersion;
  const cursor = nextBuildCursor;
  loadingMoreBuilds = true;
  listMoreLoader.hidden = false;
  listRetryButton.hidden = true;
  setBuildMessage(listMoreStatus, "");
  let failed = false;
  try {
    const result = await publicBuildRequest(publicBuildListPath(cursor));
    if (version !== listVersion) return;
    const builds = result.builds ?? [];
    nextBuildCursor = result.nextCursor ?? null;
    appendPublicBuilds(builds);
  } catch (error) {
    failed = true;
    if (version === listVersion) {
      setBuildMessage(listMoreStatus, publicBuildError(error));
      listRetryButton.hidden = false;
    }
  } finally {
    if (version === listVersion) {
      loadingMoreBuilds = false;
      listMoreLoader.hidden = true;
      if (!failed) observeBuildSentinel();
    }
  }
}

listRetryButton.addEventListener("click", loadMorePublicBuilds);

function createVoteButton(build, status) {
  const control = document.getElementById("vote-control").content.firstElementChild.cloneNode(true);
  const button = control.querySelector("button");
  const count = control.querySelector(".vote-count");
  const update = () => {
    count.textContent = build.votes;
    button.dataset.msgTitle = button.dataset.msgAria = build.voted ? "voted" : "vote";
    localizeBuildUI(control);
    button.disabled = Boolean(build.voted);
    button.setAttribute("aria-disabled", String(button.disabled));
  };
  update();
  button.addEventListener("click", async () => {
    if (button.disabled) return;
    button.disabled = true;
    try {
      const result = await publicBuildRequest(`/api/builds/${build.id}/vote`, {});
      build.votes = result.votes;
      build.voted = true;
      if (location.pathname === "/" && buildOrder.value === "popular") await refreshPublicBuilds();
    } catch (error) {
      build.voted = error.message === "already_voted";
      if (button.isConnected) setBuildMessage(status, publicBuildError(error));
    } finally {
      update();
    }
  });
  return control;
}

window.addEventListener("pageshow", (event) => {
  if (event.persisted && location.pathname === "/") refreshPublicBuilds();
});

function resetPublicBuildDetail() {
  openedBuild = null;
  detailVote.replaceChildren();
  editName.hidden = editMemo.hidden = deleteBuild.hidden = true;
  setBuildMessage(publishButton.querySelector("span"), "saveBuild");
  buildTitle.hidden = true;
  detailReady = false;
  publishButton.inert = true;
  publicDialog.close();
  deleteDialog.close();
  publicMemo.hidden = true;
  publicMemo.textContent = "";
  setBuildMessage(detailStatus, "");
}

function enablePublicBuildPublishing() {
  detailReady = true;
  publishButton.inert = publishing;
}

function showPublicBuildStatus(message) {
  setBuildMessage(detailStatus, message);
}

function displayPublicBuild(build) {
  openedBuild = build;
  editName.hidden = editMemo.hidden = deleteBuild.hidden = !build.owned;
  editName.value = build.name;
  editMemo.value = build.memo;
  setBuildMessage(publishButton.querySelector("span"), build.owned ? "editBuild" : "saveBuild");
  detailVote.replaceChildren(createVoteButton(build, detailStatus));
  buildTitle.hidden = build.owned;
  buildTitle.textContent = build.name;
  const memo = build.memo;
  publicMemo.textContent = memo;
  publicMemo.hidden = build.owned || !memo;
}

buildOrder.addEventListener("change", refreshPublicBuilds);
publishButton.addEventListener("click", () => {
  if (!detailReady || publishing) return;
  if (openedBuild?.owned) {
    if (editName.reportValidity() && editMemo.reportValidity()) saveBuildChanges();
    return;
  }
  publicName.value = openedBuild?.name ?? "";
  const preview = document.getElementById("preview-items");
  delete preview.dataset.msg;
  preview.replaceChildren();
  for (const selected of document.querySelectorAll("#character-table .right-col .item")) {
    const item = document.createElement("li");
    const icon = selected.cloneNode(true);
    icon.tabIndex = 0;
    icon.addEventListener("mouseenter", showTooltip);
    icon.addEventListener("focus", showTooltip);
    icon.addEventListener("mouseleave", hideTooltip);
    icon.addEventListener("blur", hideTooltip);
    item.append(icon);
    preview.append(item);
  }
  if (!preview.childElementCount) setBuildMessage(preview, "emptyPreview");
  publicNote.value = publicMemo.textContent;
  setBuildMessage(formStatus, "");
  hideTooltip();
  publicDialog.showModal();
});
document.getElementById("cancel-public-build").addEventListener("click", () => publicDialog.close());
publicDialog.addEventListener("close", () => hideTooltip());
publicDialog.addEventListener("cancel", (event) => {
  if (publishing) event.preventDefault();
});

submitBuild.addEventListener("click", () => publicForm.requestSubmit());
deleteBuild.addEventListener("click", () => {
  if (!publishing && openedBuild?.owned) deleteDialog.showModal();
});
document.getElementById("cancel-delete-build").addEventListener("click", () => deleteDialog.close());
document.getElementById("confirm-delete-build").addEventListener("click", async () => {
  if (publishing || !openedBuild?.owned) return;
  deleteDialog.close();
  publishing = true;
  publicForm.inert = true;
  const version = routeVersion;
  try {
    await publicBuildRequest('/api/builds/' + openedBuild.id + '/delete', {});
    if (version === routeVersion) {
      navigateTo("/");
      showBuildToast("deleted");
    }
  } catch (error) {
    if (version === routeVersion) showBuildToast(publicBuildError(error));
  } finally {
    publishing = false;
    publicForm.inert = false;
    publishButton.inert = !detailReady;
  }
});

publicForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  saveBuildChanges();
});

async function saveBuildChanges() {
  if (publishing) return;
  const version = routeVersion;
  const { characterId } = selectedTalents;
  publishing = true;
  publicForm.inert = true;
  const editing = Boolean(openedBuild?.owned);
  const status = editing ? detailStatus : formStatus;
  const name = (editing ? editName : publicName).value.trim();
  const memo = (editing ? editMemo : publicNote).value.trim();
  editName.readOnly = editMemo.readOnly = true;
  setBuildMessage(status, "saving");
  try {
    const endpoint = openedBuild?.owned ? "/api/builds/" + openedBuild.id + "/edit" : "/api/builds";
    const build = await publicBuildRequest(endpoint, {
      name, memo,
      data: selectedTalents,
    });
    if (version !== routeVersion) return;
    publicDialog.close();
    history.replaceState(null, "", publicBuildLink(build.id, characterId));
    displayPublicBuild({ id: build.id, owned: true, name, memo, votes: editing ? openedBuild.votes : 0, voted: editing && openedBuild.voted });
    setBuildMessage(detailStatus, "");
    showBuildToast(editing ? "updated" : "saved");
  } catch (error) {
    if (version === routeVersion) {
      setBuildMessage(status, publicBuildError(error));
      if (editing) showBuildToast(publicBuildError(error));
    }
  } finally {
    publishing = false;
    editName.readOnly = editMemo.readOnly = false;
    publicForm.inert = false;
    publishButton.inert = !detailReady;
  }
}
