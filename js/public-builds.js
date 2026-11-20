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
let openedBuild = null;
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
    const builds = await publicBuildRequest(`/api/builds?sort=${buildOrder.value}`);
    if (version !== listVersion) return;
    listStatus.textContent = builds.length ? "" : "아직 공개된 빌드가 없습니다.";
    for (const build of builds) {
      const row = document.createElement("li");
      const link = document.createElement("a");
      const character = characters.find(({ id }) => id === build.characterId);
      link.href = publicBuildLink(build.id, build.characterId);
      link.textContent = `${build.name} · ${character ? getLocalizedName(character) : build.characterId}`;
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = `추천 ${build.votes}`;
      button.disabled = build.voted;
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          await publicBuildRequest(`/api/builds/${build.id}/vote`, {});
          await refreshPublicBuilds();
        } catch (error) {
          listStatus.textContent = publicBuildError(error);
          button.disabled = error.message === "already_voted";
        }
      });
      row.append(link, button);
      publicList.append(row);
    }
  } catch (error) {
    if (version === listVersion) listStatus.textContent = publicBuildError(error);
  }
}

function resetPublicBuildDetail() {
  openedBuild = null;
  buildTitle.hidden = true;
  detailReady = false;
  publishButton.inert = true;
  publicDialog.close();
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
  buildTitle.hidden = false;
  buildTitle.textContent = build.name;
  const memo = build.memo;
  publicMemo.textContent = memo;
  publicMemo.hidden = !memo;
}

buildOrder.addEventListener("change", refreshPublicBuilds);
publishButton.addEventListener("click", () => {
  if (!detailReady || publishing) return;
  publicName.value = openedBuild?.name ?? "";
  deleteBuild.hidden = !openedBuild?.owned;
  document.getElementById("build-dialog-title").textContent = openedBuild?.owned ? "빌드 수정" : "빌드 저장";
  document.getElementById("preview-character").textContent = getLocalizedName(selectedCharacter);
  const preview = document.getElementById("preview-items");
  preview.replaceChildren();
  for (const icon of document.querySelectorAll("#character-table .right-col .item img")) {
    const item = document.createElement("li");
    const image = icon.cloneNode();
    image.alt = "";
    const count = icon.closest(".item-block").querySelector(".item-count")?.textContent;
    item.append(image, count && count !== "1" ? icon.alt + " ×" + count : icon.alt);
    preview.append(item);
  }
  if (!preview.childElementCount) preview.textContent = "아직 선택한 항목이 없습니다.";
  publicNote.value = publicMemo.textContent;
  formStatus.textContent = "";
  publicDialog.showModal();
});
document.getElementById("cancel-public-build").addEventListener("click", () => publicDialog.close());
publicDialog.addEventListener("cancel", (event) => {
  if (publishing) event.preventDefault();
});

submitBuild.addEventListener("click", () => publicForm.requestSubmit());
deleteBuild.addEventListener("click", async () => {
  if (publishing || !openedBuild?.owned || !window.confirm("이 빌드를 삭제할까요?")) return;
  publishing = true;
  publicForm.inert = true;
  const version = routeVersion;
  try {
    await publicBuildRequest('/api/builds/' + openedBuild.id + '/delete', {});
    if (version === routeVersion) navigateTo("/");
  } catch (error) {
    formStatus.textContent = publicBuildError(error);
  } finally {
    publishing = false;
    publicForm.inert = false;
    publishButton.inert = !detailReady;
  }
});

publicForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (publishing) return;
  const version = routeVersion;
  const { characterId } = selectedTalents;
  publishing = true;
  publicForm.inert = true;
  formStatus.textContent = "저장 중입니다.";
  try {
    const endpoint = openedBuild?.owned ? "/api/builds/" + openedBuild.id + "/edit" : "/api/builds";
    const build = await publicBuildRequest(endpoint, {
      name: publicName.value,
      memo: publicNote.value,
      data: selectedTalents,
    });
    if (version !== routeVersion) return;
    publicDialog.close();
    history.replaceState(null, "", publicBuildLink(build.id, characterId));
    displayPublicBuild({ id: build.id, owned: true, name: publicName.value.trim(), memo: publicNote.value.trim() });
    detailStatus.textContent = "빌드를 저장했습니다.";
  } catch (error) {
    if (version === routeVersion) formStatus.textContent = publicBuildError(error);
  } finally {
    publishing = false;
    publicForm.inert = false;
    publishButton.inert = !detailReady;
  }
});
