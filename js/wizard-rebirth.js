// Story access is separate from prestigeData and its unchanged skill economy.
const WIZARD_REBIRTH_DIALOGUES = {
  defeat: "Не получилось победить? Чувствуешь, что тебе не хватает сил? У меня есть кое-какие идеи. Загляни ко мне, когда будет время",
  crystals: "О, я смотрю, ты накопил уже немало кристаллов! Кажется, я знаю, как их можно использовать. Приходи ко мне",
  jewelry: "Так-так, теперь у тебя есть доступ к торговле кристаллами. Это открывает перед нами новые возможности. Загляни ко мне, нам есть о чём поговорить",
  training: "Вижу, ты многому научился с нашей последней встречи. Но у каждого таланта есть свои пределы.\n\nЯ знаю древний ритуал, который позволит тебе преодолеть их. Ты потеряешь часть того, чего достиг, но обретёшь силу, о которой прежде мог только мечтать.\n\nЭтот ритуал называется Перерождением",
};
const WIZARD_REBIRTH_RITUAL = {
  firstMs: 5000, repeatMs: 2500, whiteFraction: .2, completionMs: 1200,
  particles: 18, radiusPx: 90, risePx: 110, glowPx: 22, color: "#79cfff", soundVolume: .5,
};
function normalizeWizardRebirthData(saved, legacySave) {
  const oldSkills = legacySave?.data?.lvls || {};
  const legacy = !saved && !!legacySave && (
    (legacySave.prestigeData?.totalPrestiges || 0) > 0 ||
    Object.values(legacySave.prestigeData?.skills || {}).some(level => level > 0) ||
    ["crystalBall", "synergy", "personalReward", "crystalTime", "vip", "surprisePiggy"].some(key => oldSkills[key] > 0) ||
    legacySave.wizardStoryData?.gemReceived === true || (legacySave.data?.gems || 0) > 0 ||
    (legacySave.matchHistory?.total?.gems || 0) > 0);
  const trainingSeen = saved?.trainingSeen === true || saved?.pendingReset === true || legacy;
  const unlocked = saved?.unlocked === true || trainingSeen;
  return {
    unlocked,
    reason: unlocked ? (["defeat", "crystals", "jewelry", "legacy"].includes(saved?.reason) ? saved.reason : legacy ? "legacy" : "crystals") : null,
    invitationSeen: saved?.invitationSeen === true || trainingSeen,
    trainingSeen,
    pendingReset: saved?.pendingReset === true,
    basementWelcomeSeen: saved?.basementWelcomeSeen === true,
    purchaseNoticeSeen: saved?.purchaseNoticeSeen === true,
    ritualCount: Math.max(amuletInteger(saved?.ritualCount), amuletInteger(legacySave?.prestigeData?.totalPrestiges)),
  };
}
let wizardRebirthData = normalizeWizardRebirthData();
let wizardRebirthBusy = false;
let wizardRebirthRitualCommitting = false;

function requestWizardRebirthUnlock(reason) {
  if (wizardRebirthData.unlocked || !["defeat", "crystals", "jewelry"].includes(reason)) return false;
  wizardRebirthData.unlocked = true;
  wizardRebirthData.reason = reason;
  scheduleWizardStory();
  return true;
}
function checkWizardRebirthUnlocks() {
  if (wizardRebirthData.unlocked) return false;
  if ((data.gems || 0) >= 100) return requestWizardRebirthUnlock("crystals");
  if ((data.lvls.jewelry || 0) > 0) return requestWizardRebirthUnlock("jewelry");
  return false;
}
function updateWizardRebirthUI() {
  document.querySelectorAll?.('[data-wizard-action="rebirth"]').forEach(button => {
    button.classList.toggle("wizard-feature-locked", !wizardRebirthData.trainingSeen);
    button.setAttribute("aria-hidden", String(!wizardRebirthData.trainingSeen));
  });
  updateRebirthSceneUI();
}
async function beginWizardRebirthTraining() {
  if (!wizardRebirthData.unlocked || !wizardRebirthData.invitationSeen || wizardRebirthData.trainingSeen) return;
  await showWizardStoryDialogue(WIZARD_REBIRTH_DIALOGUES.training);
  wizardRebirthData.trainingSeen = true;
  updateWizardUI();
  updatePrestigeButton();
}
// A purchase in the current cycle, not old permanent talents, is the admission ticket.
function hasPendingRebirthPurchase() {
  return wizardRebirthData.pendingReset || prestigeResetRequired;
}
const WIZARD_REBIRTH_SCENE = {
  background: "match/wizard/ritual.png",
  player: {x: 15.4, y: 70, height: 39},
  dog: {x: 84.7, y: 67.5, height: 25},
  wizard: {x: 50, y: 91, height: 56},
};
let pendingRebirthSceneScheduled = false;
function schedulePendingRebirthScene() {
  if (pendingRebirthSceneScheduled || !hasPendingRebirthPurchase() || wizardRebirthBusy) return;
  pendingRebirthSceneScheduled = true;
  requestAnimationFrame(() => {
    pendingRebirthSceneScheduled = false;
    if (hasPendingRebirthPurchase() && document.getElementById("menu-screen")?.classList.contains("active") &&
        !document.getElementById("boot-screen")?.classList.contains("active") &&
        !document.getElementById("rebirth-scene-dialog")?.open && !isWizardBusy()) openRebirthScene();
  });
}
function canBuyRebirthSkill() {
  return wizardRebirthData.trainingSeen && !isWizardBusy() &&
    !!document.getElementById("rebirth-scene-dialog")?.open && !!document.getElementById("prestige-screen")?.open;
}
function updateRebirthSceneUI() {
  const scene = document.getElementById("rebirth-scene-dialog");
  if (!scene) return;
  const pending = hasPendingRebirthPurchase();
  document.getElementById("rebirth-scene-gems").textContent = Math.floor(data.gems || 0);
  document.getElementById("rebirth-scene-back").disabled = pending || wizardRebirthBusy;
  document.getElementById("wizard-rebirth-confirm").disabled = !pending || wizardRebirthBusy;
  document.getElementById("rebirth-scene-warning").textContent = pending
    ? "Ритуал начат: навык куплен. Вернуться в игру можно только после Перерождения. Можно выбрать ещё навыки и сохранить прогресс."
    : "Сначала выберите хотя бы один навык. Покупки сохраняются сразу: после первой покупки выйти без Перерождения уже нельзя.";
}
function renderRebirthScene() {
  const room = document.getElementById("rebirth-room");
  room.style.backgroundImage = `url("${WIZARD_REBIRTH_SCENE.background}")`;
  document.getElementById("rebirth-player").innerHTML = getWizardPlayerMarkup();
  document.getElementById("rebirth-wizard").src = WIZARD_STORY.roomSprite;
  const dog = document.getElementById("rebirth-dog");
  dog.classList.toggle("rebirth-dog-absent", !(data.lvls.friend > 0));
  dog.setAttribute("aria-label", data.lvls.friend > 0 ? "Друг — выбрать навыки" : "Пьедестал друга — выбрать навыки");
  for (const key of ["player", "dog", "wizard"]) {
    const element = document.getElementById(`rebirth-${key}`), point = WIZARD_REBIRTH_SCENE[key];
    element.style.left = `${point.x}%`; element.style.top = `${point.y}%`; element.style.height = `${point.height}%`;
  }
}
function openRebirthScene() {
  if (!wizardRebirthData.trainingSeen || isWizardBusy()) return false;
  const scene = document.getElementById("rebirth-scene-dialog");
  if (!scene) return false;
  if (typeof hideAlmanacNotice === "function") hideAlmanacNotice();
  cancelWizardPanelOpening();
  const room = document.getElementById("wizard-dialog");
  if (room?.open) room.close();
  renderRebirthScene();
  updateRebirthSceneUI();
  const firstOpen = !scene.open;
  if (firstOpen) {
    scene.showModal();
    beginRebirthVisitDialogue().catch(error => console.error("Basement dialogue failed", error));
  }
  return true;
}
function closeRebirthScene() {
  if (hasPendingRebirthPurchase() || wizardRebirthBusy) return false;
  closePrestigeMenu();
  document.getElementById("rebirth-scene-dialog")?.close();
  return true;
}
function openRebirthSkills() {
  if (!document.getElementById("rebirth-scene-dialog")?.open || isWizardBusy()) return false;
  const tree = document.getElementById("prestige-screen");
  renderPrestigeTree(); updatePrestigeExitState();
  if (!tree.open) tree.showModal();
  return true;
}
let rebirthVisitDialogueRunning = false;
let rebirthPurchasePromptBusy = false;
async function acknowledgeRebirthPurchase() {
  if (!hasPendingRebirthPurchase() || wizardRebirthData.purchaseNoticeSeen) return;
  await showWizardStoryDialogue(GAME_DIALOGUES.rebirth.accepted);
  wizardRebirthData.purchaseNoticeSeen = true;
  persistStoryProgress();
}
async function beginRebirthVisitDialogue() {
  if (rebirthVisitDialogueRunning) return;
  rebirthVisitDialogueRunning = true;
  try {
    const welcome = !wizardRebirthData.basementWelcomeSeen;
    if (welcome) {
      await showWizardStoryDialogue(GAME_DIALOGUES.rebirth.welcome);
      wizardRebirthData.basementWelcomeSeen = true;
      persistStoryProgress();
    }
    if (hasPendingRebirthPurchase()) await acknowledgeRebirthPurchase();
    else if (!welcome) {
      const lines = GAME_DIALOGUES.rebirth.greetings;
      showStoryBubble(document.getElementById("rebirth-wizard"), lines[Math.floor(Math.random() * lines.length)]);
    }
  } finally { rebirthVisitDialogueRunning = false; }
}
async function confirmFirstRebirthPurchase(skillKey) {
  if (rebirthPurchasePromptBusy || !canBuyRebirthSkill()) return false;
  rebirthPurchasePromptBusy = true;
  try {
    const experienced = Math.max(prestigeData.totalPrestiges || 0, wizardRebirthData.ritualCount || 0) > 0;
    const ready = experienced || await showWizardStoryDialogue(GAME_DIALOGUES.rebirth.warning, false, false, {choices: [
      {label: GAME_DIALOGUES.rebirth.ready, value: true},
      {label: GAME_DIALOGUES.rebirth.cancel, value: false},
    ]});
    if (!ready) return false;
    buyPrestigeSkill(skillKey, true);
    if (!hasPendingRebirthPurchase()) return false;
    await acknowledgeRebirthPurchase();
    return true;
  } finally { rebirthPurchasePromptBusy = false; }
}
async function performWizardRebirth() {
  const roomDialog = document.getElementById("rebirth-scene-dialog");
  if (isWizardBusy() || !wizardRebirthData.trainingSeen || !roomDialog?.open ||
      document.getElementById("prestige-screen")?.open || !hasPendingRebirthPurchase()) return false;
  wizardRebirthBusy = true;
  cancelWizardPanelOpening();
  const controls = [...roomDialog.querySelectorAll("button, select")].map(element => [element, element.disabled]);
  controls.forEach(([element]) => { element.disabled = true; });

  const overlay = document.getElementById("wizard-rebirth-effect");
  const light = document.getElementById("wizard-rebirth-light");
  const message = document.getElementById("wizard-rebirth-complete");
  const player = document.getElementById("rebirth-player");
  const room = document.getElementById("rebirth-room");
  const temporary = [], animations = [];
  const config = WIZARD_REBIRTH_RITUAL;
  const play = (element, frames, options) => {
    const animation = element.animate(frames, {easing: "ease-in-out", fill: "forwards", ...options});
    animations.push(animation); return animation.finished;
  };
  let completed = false;
  const beforeCount = prestigeData.totalPrestiges || 0;
  try {
    await showWizardStoryDialogue(GAME_DIALOGUES.rebirth.beforeRitual);
    message.hidden = true;
    light.style.opacity = "0";
    overlay.showModal();
    const duration = Math.max(prestigeData.totalPrestiges || 0, wizardRebirthData.ritualCount) === 0 ? config.firstMs : config.repeatMs;
    const buildup = duration * (1 - config.whiteFraction);
    const rect = player.getBoundingClientRect(), scene = room.getBoundingClientRect();
    const particles = Array.from({length: config.particles}, (_, index) => {
      const particle = document.createElement("i");
      particle.className = "wizard-rebirth-particle";
      particle.style.background = config.color;
      particle.style.boxShadow = `0 0 7px ${config.color}`;
      particle.style.left = `${rect.x - scene.x + rect.width / 2}px`;
      particle.style.top = `${rect.y - scene.y + rect.height * .7}px`;
      room.appendChild(particle); temporary.push(particle);
      const angle = index * Math.PI * 2 / config.particles;
      return play(particle, [{opacity: 0, transform: "translate(0,0)"}, {opacity: 1, offset: .3},
        {opacity: 0, transform: `translate(${Math.cos(angle) * config.radiusPx}px,${Math.sin(angle) * config.radiusPx - config.risePx}px)`}],
        {duration: buildup / 2, delay: index * buildup / (config.particles * 3), iterations: 1, fill: "both"});
    });
    await Promise.all([...particles, play(player, [{filter: "drop-shadow(0 0 0 transparent)"},
      {filter: `drop-shadow(0 0 ${config.glowPx}px ${config.color})`}], {duration: buildup})]);
    // Cue begins with the player's fade and white transition, not the dialogue/glow.
    if (typeof playSound === "function" && typeof sounds !== "undefined") playSound(sounds.reborn, config.soundVolume, false);
    await Promise.all([
      play(light, [{opacity: 0}, {opacity: 1}], {duration: duration * config.whiteFraction}),
      play(player, [{opacity: 1}, {opacity: 0}], {duration: duration * config.whiteFraction}),
    ]);
    // The original function alone preserves gems/talents, resets the ordinary tree,
    // and increments totalPrestiges. No resource formula is duplicated here.
    wizardRebirthRitualCommitting = true;
    resetProgressForPrestige();
    if ((prestigeData.totalPrestiges || 0) !== beforeCount + 1) throw Error("Rebirth was not committed");
    wizardRebirthRitualCommitting = false;
    completed = true;
    wizardRebirthData.ritualCount = prestigeData.totalPrestiges;
    if (typeof saveGame === "function") saveGame(false);
    roomDialog.close();
    message.hidden = false;
    await play(light, [{opacity: 1}, {opacity: 0}], {duration: config.completionMs / 2});
    await play(message, [{opacity: 1}, {opacity: 1, offset: .6}, {opacity: 0}], {duration: config.completionMs});
  } catch (error) {
    console.error("Wizard rebirth presentation failed", error);
    if ((prestigeData.totalPrestiges || 0) > beforeCount) {
      completed = true;
      wizardRebirthData.ritualCount = prestigeData.totalPrestiges;
    }
    if (completed) roomDialog.close();
  } finally {
    wizardRebirthRitualCommitting = false;
    animations.forEach(animation => animation.cancel());
    temporary.forEach(element => element.remove());
    if (overlay.open) overlay.close();
    controls.forEach(([element, disabled]) => { element.disabled = disabled; });
    wizardRebirthBusy = false;
    updateUI();
    if (!completed && roomDialog.open) updateRebirthSceneUI();
  }
  return completed;
}
document.addEventListener("DOMContentLoaded", () => {
  // The room shortcut enters the same basement; it has no independent reset panel.
  document.querySelector(".wizard-actions").insertAdjacentHTML("beforeend", '<button type="button" data-wizard-action="rebirth" class="wizard-feature-locked" aria-hidden="true">Перерождение</button>');
  document.body.insertAdjacentHTML("beforeend", `<dialog id="rebirth-scene-dialog" aria-labelledby="rebirth-scene-title">
    <header class="rebirth-scene-header"><h1 id="rebirth-scene-title">ПЕРЕРОЖДЕНИЕ</h1><p>💎 <span id="rebirth-scene-gems">0</span></p><button id="rebirth-scene-save" type="button">СОХРАНИТЬ</button><button id="rebirth-scene-back" type="button">НАЗАД</button></header>
    <div class="rebirth-stage"><div id="rebirth-room">
      <button class="rebirth-pedestal rebirth-pedestal-player" data-rebirth-skills type="button" aria-label="Пьедестал игрока — выбрать навыки"></button>
      <button class="rebirth-pedestal rebirth-pedestal-dog" data-rebirth-skills type="button" aria-label="Пьедестал друга — выбрать навыки"></button>
      <button id="rebirth-player" class="rebirth-actor" data-rebirth-skills type="button" aria-label="Игрок — выбрать навыки"></button>
      <img id="rebirth-wizard" class="rebirth-actor" alt="Волшебник" draggable="false">
      <button id="rebirth-dog" class="rebirth-actor" data-rebirth-skills type="button"><img src="match/dog1.png" alt="Друг" draggable="false"></button>
    </div></div>
    <footer class="rebirth-scene-footer"><div class="rebirth-scene-details"><p id="rebirth-scene-warning" role="status"></p><p>Сброс: XP, монеты, обычные навыки и соревнования. Сохраняются: оставшиеся кристаллы, навыки перерождения, школа, Гидрометцентр, амулеты, Альманах и сюжет. Выпускник сохраняет первого футболиста.</p></div><div class="rebirth-scene-actions"><button id="rebirth-open-skills" type="button">ВЫБРАТЬ НАВЫКИ</button><button id="wizard-rebirth-confirm" type="button" disabled>ПОДТВЕРДИТЬ ПЕРЕРОЖДЕНИЕ</button></div></footer>
  </dialog><dialog id="wizard-rebirth-effect" aria-label="Ритуал Перерождения"><div id="wizard-rebirth-light"></div><p id="wizard-rebirth-complete" hidden>ПЕРЕРОЖДЕНИЕ ЗАВЕРШЕНО</p></dialog>`);
  const scene = document.getElementById("rebirth-scene-dialog");
  scene.addEventListener("cancel", event => { if (hasPendingRebirthPurchase() || wizardRebirthBusy) event.preventDefault(); });
  scene.addEventListener("click", event => { if (event.target.closest("[data-rebirth-skills]")) openRebirthSkills(); });
  document.getElementById("rebirth-open-skills").addEventListener("click", openRebirthSkills);
  document.getElementById("rebirth-scene-back").addEventListener("click", closeRebirthScene);
  document.getElementById("rebirth-scene-save").addEventListener("click", () => {
    const saved = saveGame(false);
    const button = document.getElementById("rebirth-scene-save"); button.textContent = saved === false ? "ОШИБКА" : "СОХРАНЕНО";
    setTimeout(() => {button.textContent = "СОХРАНИТЬ";}, 1500);
  });
  document.getElementById("prestige-screen").addEventListener("cancel", event => { if (wizardRebirthBusy) event.preventDefault(); });
  document.getElementById("wizard-rebirth-effect").addEventListener("cancel", event => event.preventDefault());
  document.getElementById("wizard-rebirth-confirm").addEventListener("click", performWizardRebirth);
  updateWizardRebirthUI();
});
