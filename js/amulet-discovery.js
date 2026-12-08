// Presentation-only match rewards. Persistent discovery is in amuletData.discoveredTypes.
let matchAmuletDiscoveries = [];
let pendingNewAmulets = [];
let currentAmuletDiscovery = null;
let amuletReviewIndex = 0;

function isAmuletDiscoveryOpen() {
  return !!currentAmuletDiscovery || pendingNewAmulets.length > 0;
}
function resetAmuletDiscovery() {
  pendingNewAmulets = [];
  matchAmuletDiscoveries = [];
  currentAmuletDiscovery = null;
  const dialog = document.getElementById("amulet-found-dialog");
  if (dialog?.open) dialog.close();
  const button = document.getElementById("review-match-amulets");
  if (button) button.hidden = true;
}
function presentAmuletDiscoveries(entries) {
  resetAmuletDiscovery();
  matchAmuletDiscoveries = entries;
  pendingNewAmulets = entries.filter((entry) => entry.isNew);
  const button = document.getElementById("review-match-amulets");
  if (button) {
    const summary = document.querySelector?.(typeof currentMode !== "undefined" && currentMode === "competition"
      ? "#competition-summary-overlay .competition-summary-card" : "#summary-overlay .summary-card");
    if (summary) summary.prepend(button);
    button.hidden = entries.length === 0;
    const count = document.getElementById("review-match-amulets-count");
    if (count) count.textContent = entries.length > 1 ? `×${entries.length}` : "";
  }
  if (pendingNewAmulets.length) showAmuletDiscovery(pendingNewAmulets.shift(), true);
}
function showAmuletDiscovery(entry, celebrate) {
  const dialog = document.getElementById("amulet-found-dialog");
  if (!dialog) return;
  currentAmuletDiscovery = { ...entry, celebrate, revealed: !celebrate };
  dialog.classList.toggle("amulet-found-new", celebrate);
  dialog.classList.remove("amulet-found-revealed");
  document.getElementById("amulet-found-title").textContent = celebrate ? "ВЫ НАШЛИ НОВЫЙ ПРЕДМЕТ!" : "ПОЛУЧЕН ПРЕДМЕТ";
  const counter = document.getElementById("amulet-found-counter");
  counter.textContent = entry.standalone ? (entry.sourceLabel || "Результат переплавки") : celebrate ? "Новая находка" : `${amuletReviewIndex + 1} / ${matchAmuletDiscoveries.length}`;
  const item = AMULET_ITEMS[entry.id];
  document.getElementById("amulet-found-image").innerHTML = amuletItemVisual(entry.id);
  document.getElementById("amulet-found-name").textContent = item.name;
  document.getElementById("amulet-found-quality").textContent = item.qualityName;
  document.getElementById("amulet-found-details").dataset.quality = item.quality;
  document.getElementById("amulet-found-description").textContent = item.description;
  document.getElementById("amulet-reveal-trigger").hidden = !celebrate;
  document.getElementById("amulet-found-details").hidden = celebrate;
  const ok = document.getElementById("amulet-found-ok");
  ok.hidden = celebrate;
  ok.textContent = !entry.standalone && !celebrate && amuletReviewIndex < matchAmuletDiscoveries.length - 1 ? "ДАЛЕЕ" : "ОК";
  if (!dialog.open) dialog.showModal();
  if (celebrate) document.getElementById("amulet-reveal-trigger").focus();
  else ok.focus();
}
function revealAmuletDiscovery() {
  if (!currentAmuletDiscovery?.celebrate || currentAmuletDiscovery.revealed) return;
  currentAmuletDiscovery.revealed = true;
  document.getElementById("amulet-reveal-trigger").hidden = true;
  document.getElementById("amulet-found-details").hidden = false;
  document.getElementById("amulet-found-ok").hidden = false;
  document.getElementById("amulet-found-dialog").classList.add("amulet-found-revealed");
  document.getElementById("amulet-found-ok").focus();
}
function acknowledgeAmuletDiscovery() {
  if (!currentAmuletDiscovery?.revealed) return;
  if (currentAmuletDiscovery.standalone) {
    currentAmuletDiscovery = null;
    document.getElementById("amulet-found-dialog").close();
    return;
  }
  const celebrate = currentAmuletDiscovery.celebrate;
  currentAmuletDiscovery = null;
  if (celebrate && pendingNewAmulets.length) {
    showAmuletDiscovery(pendingNewAmulets.shift(), true);
  } else if (!celebrate && amuletReviewIndex < matchAmuletDiscoveries.length - 1) {
    amuletReviewIndex++;
    showAmuletDiscovery(matchAmuletDiscoveries[amuletReviewIndex], false);
  } else {
    document.getElementById("amulet-found-dialog").close();
    document.getElementById("review-match-amulets").focus();
  }
}
function reviewMatchAmulets() {
  if (!matchAmuletDiscoveries.length || isAmuletDiscoveryOpen()) return;
  amuletReviewIndex = 0;
  showAmuletDiscovery(matchAmuletDiscoveries[0], false);
}
function initAmuletDiscovery() {
  document.querySelector("#summary-overlay .summary-card").insertAdjacentHTML("afterbegin", '<button id="review-match-amulets" type="button" hidden><span class="match-item-icon" aria-hidden="true">📿</span><span>ПОЛУЧЕН ПРЕДМЕТ</span><span id="review-match-amulets-count"></span></button>');
  document.body.insertAdjacentHTML("beforeend", `<dialog id="amulet-found-dialog" aria-labelledby="amulet-found-title">
    <h1 id="amulet-found-title">ВЫ НАШЛИ НОВЫЙ ПРЕДМЕТ!</h1><p id="amulet-found-counter"></p>
    <button type="button" id="amulet-reveal-trigger"><span aria-hidden="true">✦</span><b>Нажмите, чтобы раскрыть</b></button>
    <section id="amulet-found-details" hidden><div id="amulet-found-image" aria-hidden="true"></div><h2 id="amulet-found-name"></h2><p id="amulet-found-quality"></p><p id="amulet-found-description"></p></section>
    <button type="button" id="amulet-found-ok" hidden>ОК</button>
  </dialog>`);
  document.getElementById("review-match-amulets").addEventListener("click", reviewMatchAmulets);
  document.getElementById("amulet-found-dialog").addEventListener("click", (event) => {
    if (event.target.closest("#amulet-found-ok")) acknowledgeAmuletDiscovery();
    else revealAmuletDiscovery();
  });
  document.getElementById("amulet-found-dialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    if (!currentAmuletDiscovery?.celebrate) {
      currentAmuletDiscovery = null;
      document.getElementById("amulet-found-dialog").close();
    }
  });
}
document.addEventListener("DOMContentLoaded", initAmuletDiscovery);
