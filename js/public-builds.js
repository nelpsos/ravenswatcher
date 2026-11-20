const buildOrder = document.getElementById("public-build-order");
const publicList = document.getElementById("public-build-list");
const listStatus = document.getElementById("public-build-list-status");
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
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ""; }, 3200);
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
    image.alt = button.title;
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
let publishing = false;
let detailReady = false;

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
  const messages = {
    daily_limit: "같은 IP에서는 하루에 빌드를 30개까지 공개할 수 있습니다.",
    ip_limit: "같은 IP에서 공개할 수 있는 빌드 1,000개를 모두 사용했습니다.",
    empty_build: "특성이나 마법 물체를 하나 이상 골라 주세요.",
    invalid_text: "이름은 40자, 메모는 300자까지 입력할 수 있습니다.",
    invalid_build: "빌드 이름과 선택한 특성을 확인해 주세요.",
    not_owner: "이 브라우저에는 빌드를 관리할 권한이 없습니다.",
    not_found: "공개 빌드를 찾을 수 없습니다.",
    already_voted: "오늘 이미 추천한 빌드입니다.",
  };
  return messages[error.message] || "공개 빌드 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.";
}

function publicBuildLink(id, characterId) {
  return `/characters/${encodeURIComponent(characterId)}?build=${id}`;
}

async function refreshPublicBuilds() {
  const version = ++listVersion;
  listStatus.textContent = "공개 빌드를 불러오는 중입니다.";
  publicList.replaceChildren();
  try {
    const builds = await publicBuildRequest(`/api/builds?sort=${buildOrder.value}&character=${encodeURIComponent(selectedBuildCharacter)}`);
    if (version !== listVersion) return;
    listStatus.textContent = builds.length ? "" : "아직 공개된 빌드가 없습니다.";
    for (const build of builds) {
      const row = document.createElement("li");
      const link = document.createElement("a");
      const character = characters.find(({ id }) => id === build.characterId);
      link.href = publicBuildLink(build.id, build.characterId);
      const face = document.createElement("img");
      face.className = "build-face";
      face.src = "/assets/" + build.characterId + "/icon.png";
      face.alt = character ? getLocalizedName(character) : build.characterId;
      const summary = document.createElement("div");
      const icons = document.createElement("div");
      icons.className = "build-talent-icons";
      for (const talent of build.talents ?? []) {
        const image = document.createElement("img");
        image.src = "/assets/" + build.characterId + "/" + talent.icon;
        image.title = getLocalizedName(talent);
        image.alt = image.title;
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
      publicList.append(row);
    }
  } catch (error) {
    if (version === listVersion) listStatus.textContent = publicBuildError(error);
  }
}

function createVoteButton(build, status) {
  const control = document.getElementById("vote-control").content.firstElementChild.cloneNode(true);
  const button = control.querySelector("fancy-button");
  const count = control.querySelector(".vote-count");
  const update = () => {
    count.textContent = build.votes;
    button.title = build.voted ? "오늘 추천한 빌드" : "추천";
    button.inert = Boolean(build.voted);
    button.setAttribute("aria-disabled", String(button.inert));
  };
  update();
  button.addEventListener("click", async () => {
    if (button.inert) return;
    button.inert = true;
    try {
      const result = await publicBuildRequest(`/api/builds/${build.id}/vote`, {});
      build.votes = result.votes;
      build.voted = true;
      if (location.pathname === "/" && buildOrder.value === "popular") await refreshPublicBuilds();
    } catch (error) {
      build.voted = error.message === "already_voted";
      if (button.isConnected) status.textContent = publicBuildError(error);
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
  publishButton.querySelector("span").textContent = "빌드 저장";
  buildTitle.hidden = true;
  detailReady = false;
  publishButton.inert = true;
  publicDialog.close();
  deleteDialog.close();
  publicMemo.hidden = true;
  publicMemo.textContent = "";
  detailStatus.textContent = "";
}

function enablePublicBuildPublishing() {
  detailReady = true;
  publishButton.inert = publishing;
}

function showPublicBuildStatus(message) {
  detailStatus.textContent = message;
}

function displayPublicBuild(build) {
  openedBuild = build;
  editName.hidden = editMemo.hidden = deleteBuild.hidden = !build.owned;
  editName.value = build.name;
  editMemo.value = build.memo;
  publishButton.querySelector("span").textContent = build.owned ? "빌드 수정" : "빌드 저장";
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
  if (!preview.childElementCount) preview.textContent = "아직 선택한 항목이 없습니다.";
  publicNote.value = publicMemo.textContent;
  formStatus.textContent = "";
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
      showBuildToast("빌드를 삭제했습니다.");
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
  status.textContent = "저장 중입니다.";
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
    detailStatus.textContent = "";
    showBuildToast(editing ? "빌드를 수정했습니다." : "빌드를 저장했습니다.");
  } catch (error) {
    if (version === routeVersion) {
      status.textContent = publicBuildError(error);
      if (editing) showBuildToast(status.textContent);
    }
  } finally {
    publishing = false;
    editName.readOnly = editMemo.readOnly = false;
    publicForm.inert = false;
    publishButton.inert = !detailReady;
  }
}
