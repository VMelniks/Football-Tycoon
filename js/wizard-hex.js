// One-time quest and transaction; the existing amulet save owns all its history.
const WIZARD_HEX_DIALOGUES = {
  invitation: "Собираешься испытать себя в соревнованиях? Кажется, я могу тебе помочь. Загляни ко мне!",
  explanation: "Я могу помочь тебе в соревнованиях. Принеси по одному амулету каждого из десяти типов — любого качества.\n\nЯ создам особый амулет, который будет ослаблять твоих соперников. Надетые амулеты я не трону: сначала сними те, которые хочешь отдать.",
  result: "Это ослабит твоих соперников",
};
let wizardHexBusy = false;

function checkWizardHexUnlock() {
  const quest = amuletData.hexQuest;
  if (quest.unlocked || !(data.lvls?.competition > 0)) return false;
  quest.unlocked = true;
  amuletData.wizardUnlocked = true;
  // Competition may precede any drop: do not claim the player found an amulet.
  if (!amuletData.discoveredTypes.length && typeof wizardStoryData !== "undefined") {
    wizardStoryData.introductionSeen = true;
    amuletData.welcomeSeen = true;
  }
  scheduleWizardStory();
  return true;
}
function hasPendingWizardHexInvitation() {
  return amuletData.hexQuest.unlocked && !amuletData.hexQuest.invitationSeen;
}
async function beginWizardHexTraining() {
  const quest = amuletData.hexQuest;
  if (!quest.unlocked || !quest.invitationSeen || quest.explanationSeen || wizardStoryActive) return;
  await showWizardStoryDialogue(WIZARD_HEX_DIALOGUES.explanation);
  quest.explanationSeen = true;
  updateWizardUI();
}
function getHexAmuletIngredients() {
  return AMULET_CONFIG.types.map(type => ({
    type,
    id: AMULET_CONFIG.hex.qualityOrder.map(quality => `${type.id}_${quality}`)
      .find(id => getFreeAmuletCount(id) > 0) || null,
  }));
}
function createHexAmulet() {
  const quest = amuletData.hexQuest;
  if (!quest.unlocked || !quest.explanationSeen || quest.crafted || amuletData.inventory.hex) return false;
  const ingredients = getHexAmuletIngredients();
  if (ingredients.length !== 10 || ingredients.some(entry => !entry.id)) return false;
  // All requirements checked before any mutation; equipped copies are excluded.
  for (const {id} of ingredients) {
    if (--amuletData.inventory[id] === 0) delete amuletData.inventory[id];
  }
  amuletData.inventory.hex = 1;
  if (!amuletData.discoveredTypes.includes("hex")) amuletData.discoveredTypes.push("hex");
  quest.crafted = true;
  syncAmuletInventorySlots();
  updateWizardUI();
  return true;
}
function updateWizardHexUI() {
  const quest = amuletData.hexQuest;
  document.querySelectorAll?.('[data-wizard-action="hex"]').forEach(button => {
    button.classList.toggle("wizard-feature-locked", !quest.explanationSeen || quest.crafted);
    button.setAttribute("aria-hidden", String(!quest.explanationSeen || quest.crafted));
  });
  const list = document.getElementById("wizard-hex-ingredients");
  if (!list) return;
  const ingredients = getHexAmuletIngredients();
  list.innerHTML = ingredients.map(({type, id}) => `<div class="wizard-hex-ingredient${id ? "" : " hex-missing"}">
    <div>${amuletItemVisual(id || `${type.id}_small`)}</div><span>${type.name}</span><small>${id ? `${AMULET_ITEMS[id].qualityName} · 1 / 1` : "Нет свободного · 0 / 1"}</small></div>`).join("");
  const button = document.getElementById("wizard-create-hex");
  button.disabled = quest.crafted || !quest.explanationSeen || ingredients.some(entry => !entry.id) || isWizardBusy();
  button.textContent = quest.crafted ? "Обряд уже проведён" : "Передать амулеты и провести обряд";
}
async function performWizardHexRitual() {
  const room = document.getElementById("wizard-dialog");
  const panel = document.querySelector('[data-wizard-panel="hex"]');
  if (isWizardBusy() || !room?.open || !panel || panel.hidden || isAmuletDiscoveryOpen()) return false;
  wizardHexBusy = true;
  let animation;
  const controls = [...room.querySelectorAll("button, select")].map(element => [element, element.disabled]);
  try {
    if (!createHexAmulet()) return false;
    cancelWizardPanelOpening();
    panel.hidden = true;
    controls.forEach(([element]) => { element.disabled = true; });
    const actor = document.getElementById("wizard-actor");
    try {
      animation = actor.animate([
        {filter: "drop-shadow(0 0 0 transparent)"},
        {filter: "drop-shadow(0 0 24px #bf8aff)", offset: .65},
        {filter: "drop-shadow(0 0 3px #bf8aff)"},
      ], {duration: AMULET_CONFIG.hex.ritualMs, easing: "ease-in-out"});
      await animation.finished;
    } catch (error) { console.warn("Hex ritual visual skipped", error); }
    await showWizardStoryDialogue(WIZARD_HEX_DIALOGUES.result);
    await showSmeltedAmulet("hex", "Обряд Волшебника");
    return true;
  } finally {
    animation?.cancel();
    controls.forEach(([element, disabled]) => { element.disabled = disabled; });
    wizardHexBusy = false;
    setWizardAction();
    updateWizardUI();
  }
}
document.addEventListener("DOMContentLoaded", () => {
  document.querySelector("#wizard-dialog .wizard-stage").insertAdjacentHTML("beforeend", `
    <section class="wizard-action-panel wizard-hex-panel" data-wizard-panel="hex" hidden>
      <button class="wizard-panel-close" type="button" aria-label="Закрыть панель">×</button>
      <h2>ОСОБЫЙ АМУЛЕТ</h2><p>По одному свободному амулету каждого типа. Сначала используются малые, затем обычные и легендарные. Эссенция не требуется.</p>
      <div id="wizard-hex-ingredients"></div><button id="wizard-create-hex" type="button">Провести обряд</button>
    </section>`);
  document.querySelector("#wizard-dialog .wizard-actions").insertAdjacentHTML("beforeend",
    '<button data-wizard-action="hex" class="wizard-feature-locked" type="button">Особый амулет</button>');
  document.getElementById("wizard-create-hex").addEventListener("click", () => {
    performWizardHexRitual().catch(error => { console.error("Hex ritual failed", error); showGameMessage("Не удалось показать обряд. Проверьте инвентарь."); });
  });
  checkWizardHexUnlock();
  updateWizardHexUI();
});
