// Persistent collection is deliberately separate from data.lvls and Prestige resets.
function amuletInteger(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
// Counts remain in inventory; layout partitions the free copies into visible stacks.
function normalizeAmuletInventorySlots(savedSlots, inventory, equipped = [], savedCounts) {
  const slots = Array(AMULET_CONFIG.inventorySlots).fill(null), slotCounts = slots.map(() => 0);
  const remaining = Object.fromEntries(Object.keys(inventory).map(id => [id, Math.max(0, inventory[id] - equipped.filter(item => item === id).length)]));
  if (Array.isArray(savedSlots)) savedSlots.slice(0, slots.length).forEach((id, index) => {
    if (!AMULET_ITEMS[id] || !(remaining[id] > 0)) return;
    // Legacy layouts had exactly one whole stack per ID.
    const count = Array.isArray(savedCounts) ? Math.min(amuletInteger(savedCounts[index]), remaining[id]) : remaining[id];
    if (count) { slots[index] = id; slotCounts[index] = count; remaining[id] -= count; }
  });
  for (const id of Object.keys(AMULET_ITEMS)) {
    let count = remaining[id] || 0;
    while (count > 0) {
      let empty = slots.indexOf(null);
      if (empty < 0 && !slots.includes(id)) {
        // Make room for a different item by consolidating two equal stacks.
        const duplicate = slots.findIndex((item, index) => item && slots.indexOf(item) !== index);
        if (duplicate >= 0) {
          slotCounts[slots.indexOf(slots[duplicate])] += slotCounts[duplicate];
          slots[duplicate] = null; slotCounts[duplicate] = 0; empty = duplicate;
        }
      }
      if (empty >= 0) { slots[empty] = id; slotCounts[empty] = 1; count--; }
      else {
        const stack = slots.indexOf(id);
        if (stack >= 0) slotCounts[stack] += count;
        break;
      }
    }
  }
  return {slots, slotCounts};
}
function syncAmuletInventorySlots() {
  Object.assign(amuletData, normalizeAmuletInventorySlots(amuletData.slots, amuletData.inventory, amuletData.equipped, amuletData.slotCounts));
  return amuletData.slots;
}
function takeBackpackCopy(id, preferredIndex) {
  syncAmuletInventorySlots();
  const index = Number.isInteger(preferredIndex) && amuletData.slots[preferredIndex] === id
    ? preferredIndex : amuletData.slots.indexOf(id);
  if (index < 0 || !amuletData.slotCounts[index]) return false;
  if (--amuletData.slotCounts[index] === 0) amuletData.slots[index] = null;
  return true;
}
function getBackpackCellCount(index, reservedId = null, reservedCount = 0) {
  if (amuletData.slots[index] !== reservedId) return amuletData.slotCounts[index] || 0;
  const earlier = amuletData.slotCounts.slice(0,index).reduce((sum,count,i) => sum + (amuletData.slots[i] === reservedId ? count : 0), 0);
  return Math.max(0, amuletData.slotCounts[index] - Math.max(0, reservedCount - earlier));
}
function normalizeAmuletData(saved) {
  const inventory = {};
  Object.keys(AMULET_ITEMS).forEach((id) => {
    const count = amuletInteger(saved?.inventory?.[id]);
    if (count > 0) inventory[id] = AMULET_ITEMS[id].unique ? 1 : count;
  });
  const equipped = [];
  if (Array.isArray(saved?.equipped)) {
    saved.equipped.forEach((id) => {
      if (equipped.length >= AMULET_CONFIG.equipmentSlots) return;
      if (id === null) { equipped.push(null); return; }
      if (Object.hasOwn(inventory, id) &&
          !equipped.some((item) => AMULET_ITEMS[item]?.typeId === AMULET_ITEMS[id].typeId)) equipped.push(id);
    });
  }
  const validTypes = new Set(Object.values(AMULET_ITEMS).map((item) => item.typeId));
  const discoveredTypes = [...new Set([
    ...(Array.isArray(saved?.discoveredTypes) ? saved.discoveredTypes.filter((id) => validTypes.has(id)) : []),
    ...Object.keys(inventory).map((id) => AMULET_ITEMS[id].typeId),
  ])];
  return {
    ...normalizeAmuletInventorySlots(saved?.slots, inventory, equipped, saved?.slotCounts),
    inventory, equipped: Array.from(equipped, id => id || null), essence: amuletInteger(saved?.essence),
    discoveredTypes,
    wizardUnlocked: saved?.wizardUnlocked === true || discoveredTypes.length > 0,
    welcomeSeen: saved?.welcomeSeen === true,
    hexQuest: {
      unlocked: saved?.hexQuest?.unlocked === true || !!inventory.hex,
      invitationSeen: saved?.hexQuest?.invitationSeen === true || !!inventory.hex,
      explanationSeen: saved?.hexQuest?.explanationSeen === true || !!inventory.hex,
      crafted: saved?.hexQuest?.crafted === true || !!inventory.hex,
    },
  };
}
let amuletData = normalizeAmuletData();
let wizardWelcomeVisible = false;
let amuletMatchRewarded = false;

// Shared read-only equipment helper for current and future amulet effects.
function getActiveAmuletBonuses(mode = typeof currentMode === "undefined" ? "normal" : currentMode) {
  const bonuses = { finalXpPercent: 0, finalCoinPercent: 0, dropMultiplier: 1 };
  if (mode !== "normal" && mode !== "competition") return bonuses;
  const seenTypes = new Set();
  amuletData.equipped.forEach((id) => {
    const item = AMULET_ITEMS[id];
    if (!item || !amuletData.inventory[id] || seenTypes.has(item.typeId)) return;
    seenTypes.add(item.typeId);
    const bonus = item.bonus;
    if (!bonus.enabled) return;
    [bonus, ...bonus.additionalEffects].forEach((effect) => {
      const initial = effect.operation === "multiply" ? 1 : 0;
      bonuses[effect.effect] = effect.operation === "multiply"
        ? (bonuses[effect.effect] ?? initial) * effect.value
        : (bonuses[effect.effect] ?? initial) + effect.value;
    });
  });
  return bonuses;
}

// Calculate once from final base rewards; never touch per-hit counters/thresholds.
function getAmuletMatchRewardBonus(xp, coins, mode) {
  const bonuses = getActiveAmuletBonuses(mode);
  return {
    xp: Math.floor(xp * bonuses.finalXpPercent / 100),
    coins: Math.floor(coins * bonuses.finalCoinPercent / 100),
  };
}

function resetAmuletMatchRewards() {
  amuletMatchRewarded = false;
  if (typeof resetAmuletDiscovery === "function") resetAmuletDiscovery();
}

function getFreeAmuletCount(id) {
  return (amuletData.inventory[id] || 0) - amuletData.equipped.filter((item) => item === id).length;
}
function grantAmulet(id, count = 1) {
  if (!Object.hasOwn(AMULET_ITEMS, id) || !Number.isSafeInteger(count) || count < 1) return false;
  if (AMULET_ITEMS[id].unique && (count !== 1 || amuletData.inventory[id] || amuletData.hexQuest.crafted)) return false;
  const total = (amuletData.inventory[id] || 0) + count;
  if (!Number.isSafeInteger(total)) return false;
  amuletData.inventory[id] = total;
  if (id === "hex") amuletData.hexQuest = {unlocked: true, invitationSeen: true, explanationSeen: true, crafted: true};
  const typeId = AMULET_ITEMS[id].typeId;
  if (!amuletData.discoveredTypes.includes(typeId)) amuletData.discoveredTypes.push(typeId);
  amuletData.wizardUnlocked = true;
  syncAmuletInventorySlots();
  updateWizardUI();
  return true;
}
function equipAmulet(id) {
  const slot = Array.from({length: AMULET_CONFIG.equipmentSlots}, (_, i) => i).find(i => !amuletData.equipped[i]);
  if (slot === undefined) return false;
  return equipAmuletToSlot(id, slot);
}
function equipAmuletToSlot(id, slot, backpackIndex) {
  if (!Object.hasOwn(AMULET_ITEMS, id) || !amuletData.wizardUnlocked ||
      !Number.isInteger(slot) || slot < 0 || slot >= AMULET_CONFIG.equipmentSlots ||
      getFreeAmuletCount(id) < 1 || amuletData.equipped.some((item, index) => index !== slot && AMULET_ITEMS[item]?.typeId === AMULET_ITEMS[id].typeId)) return false;
  if (!takeBackpackCopy(id, backpackIndex)) return false;
  amuletData.equipped[slot] = id;
  syncAmuletInventorySlots();
  updateWizardUI();
  return true;
}
function unequipAmulet(slot, backpackIndex) {
  if (!Number.isInteger(slot) || slot < 0 || !amuletData.equipped[slot]) return false;
  syncAmuletInventorySlots();
  const id = amuletData.equipped[slot];
  amuletData.equipped[slot] = null;
  if (Number.isInteger(backpackIndex) && backpackIndex >= 0 && backpackIndex < AMULET_CONFIG.inventorySlots &&
      (!amuletData.slots[backpackIndex] || amuletData.slots[backpackIndex] === id)) {
    amuletData.slots[backpackIndex] = id;
    amuletData.slotCounts[backpackIndex]++;
  }
  syncAmuletInventorySlots();
  while (amuletData.equipped.length && !amuletData.equipped.at(-1)) amuletData.equipped.pop();
  updateWizardUI();
  return true;
}
function createMagicEssence(amount = 1) {
  if (!AMULET_CONFIG.essenceBatchSizes.includes(amount)) return false;
  const cost = AMULET_CONFIG.essenceGemCost * amount;
  if ((typeof wizardStoryData !== "undefined" && !wizardStoryData.essenceUnlocked) ||
      !amuletData.wizardUnlocked || !Number.isSafeInteger(cost) || cost <= 0 ||
      !Number.isFinite(data.gems) || data.gems < cost ||
      !Number.isSafeInteger(amuletData.essence + amount)) return false;
  data.gems -= cost;
  amuletData.essence += amount;
  updateUI();
  return true;
}
function fuseAmulet(id) {
  const item = AMULET_ITEMS[id];
  const recipe = item && AMULET_CONFIG.fusion[item.quality];
  if ((typeof wizardStoryData !== "undefined" && !wizardStoryData.smeltingUnlocked) ||
      !amuletData.wizardUnlocked || !recipe ||
      !Number.isSafeInteger(recipe.required) || recipe.required < 1 ||
      !Number.isSafeInteger(recipe.essenceCost) || recipe.essenceCost < 0 ||
      getFreeAmuletCount(id) < recipe.required || amuletData.essence < recipe.essenceCost) return false;
  const result = `${item.typeId}_${recipe.result}`;
  const resultCount = (amuletData.inventory[result] || 0) + 1;
  if (!Object.hasOwn(AMULET_ITEMS, result) || !Number.isSafeInteger(resultCount)) return false;
  // Validate first; no resources are spent on a rejected operation.
  amuletData.inventory[id] -= recipe.required;
  if (amuletData.inventory[id] === 0) delete amuletData.inventory[id];
  amuletData.essence -= recipe.essenceCost;
  amuletData.inventory[result] = resultCount;
  syncAmuletInventorySlots();
  if (typeof clearWizardSmeltingRecipe === "function") clearWizardSmeltingRecipe();
  updateWizardUI();
  return true;
}
function rollMatchAmulets(mode, weather, random = Math.random) {
  if (mode !== "normal") return [];
  const drops = [];
  const { dropMultiplier } = getActiveAmuletBonuses(mode);
  const dogMultiplier = (data.lvls?.friend || 0) > 0 ? AMULET_CONFIG.dogDropMultiplier : 1;
  for (const rarity of ["standard", "rare"]) {
    const type = AMULET_CONFIG.types.find((entry) => entry.weather === weather && entry.rarity === rarity);
    const chance = type && (AMULET_CONFIG.dropChanceOverrides[type.id] ?? AMULET_CONFIG.dropChances[rarity]);
    if (type && random() < Math.min(1, chance * dropMultiplier * dogMultiplier)) drops.push(`${type.id}_small`);
  }
  return drops;
}
function awardMatchAmulets(mode, weather) {
  if (mode !== "normal" || amuletMatchRewarded) return [];
  amuletMatchRewarded = true;
  const drops = rollMatchAmulets(mode, weather);
  const discoveries = drops.map((id) => ({ id, isNew: !amuletData.discoveredTypes.includes(AMULET_ITEMS[id].typeId) }));
  drops.forEach((id) => grantAmulet(id));
  if (typeof presentAmuletDiscoveries === "function") presentAmuletDiscoveries(discoveries);
  return drops;
}
function maybeShowWizardWelcome() {
  if (typeof scheduleWizardStory === "function") scheduleWizardStory();
}
function amuletDisplayName(id) {
  return `${AMULET_ITEMS[id].name} · ${AMULET_ITEMS[id].qualityName}`;
}
function updateWizardUI() {
  syncAmuletInventorySlots();
  if (typeof updateWizardHexUI === "function") updateWizardHexUI();
  if (typeof updatePlayerCardStats === "function") updatePlayerCardStats();
  if (typeof updateLiveStats === "function") updateLiveStats();
  if (typeof updateInventoryUI === "function") updateInventoryUI();
  if (typeof updateWizardStoryUI === "function") updateWizardStoryUI();
  const button = document.getElementById("open-wizard-btn");
  if (button) button.hidden = !amuletData.wizardUnlocked;
  const dialog = document.getElementById("wizard-dialog");
  if (!dialog) return;
  if (!amuletData.wizardUnlocked && dialog.open) dialog.close();
  const wallet = document.getElementById("wizard-wallet");
  wallet.innerHTML = `${typeof wizardStoryData === "undefined" || wizardStoryData.gemReceived ? `<span>💎 ${Math.floor(data.gems)}</span>` : ""}<span class="wizard-wallet-essence"><img src="${WIZARD_SCENE.bottle.images.closed}" alt="Эссенция"> ${amuletData.essence}</span>`;
  for (const amount of AMULET_CONFIG.essenceBatchSizes) {
    const essenceButton = document.getElementById(amount === 1 ? "wizard-create-essence" : "wizard-create-essence-five");
    if (!essenceButton) continue;
    const cost = AMULET_CONFIG.essenceGemCost * amount;
    essenceButton.textContent = `${cost} кристаллов → ${amount} ${amount === 1 ? "эссенция" : "эссенций"}`;
    essenceButton.disabled = data.gems < cost || isWizardBusy() ||
      (typeof wizardStoryData !== "undefined" && !wizardStoryData.essenceUnlocked);
  }
  const entries = Object.entries(amuletData.inventory);
  const select = document.getElementById("wizard-fusion-item");
  const selected = select.value;
  select.innerHTML = entries.filter(([id]) => AMULET_CONFIG.fusion[AMULET_ITEMS[id].quality])
    .map(([id]) => `<option value="${id}">${amuletDisplayName(id)} · свободно ${getFreeAmuletCount(id)}</option>`).join("");
  if (Array.from(select.options).some((option) => option.value === selected)) select.value = selected;
  updateWizardFusionUI();
}
function updateWizardFusionUI() {
  if (typeof syncWizardSmeltingUI === "function") syncWizardSmeltingUI();
  const id = document.getElementById("wizard-fusion-item").value;
  const recipe = AMULET_CONFIG.fusion[AMULET_ITEMS[id]?.quality];
  document.getElementById("wizard-fusion-recipe").textContent = recipe
    ? `${recipe.required} одинаковых + ${recipe.essenceCost} эссенции → 1 ${AMULET_CONFIG.qualities[recipe.result].toLowerCase()} амулет`
    : id ? "Легендарные амулеты не переплавляются." : "Выберите амулеты для переплавки.";
  document.getElementById("wizard-fuse").disabled = isWizardBusy() ||
    (typeof wizardStoryData !== "undefined" && !wizardStoryData.smeltingUnlocked) ||
    !recipe || getFreeAmuletCount(id) < recipe.required || amuletData.essence < recipe.essenceCost ||
    (typeof wizardSmeltingSelection !== "undefined" && wizardSmeltingSelection.count < recipe.required);
}
function isWizardBusy() {
  return (typeof wizardEssenceBusy !== "undefined" && wizardEssenceBusy) ||
    (typeof wizardSmeltingBusy !== "undefined" && wizardSmeltingBusy) ||
    (typeof wizardStoryActive !== "undefined" && wizardStoryActive) ||
    (typeof wizardRebirthBusy !== "undefined" && wizardRebirthBusy) ||
    (typeof wizardHexBusy !== "undefined" && wizardHexBusy);
}
// Scene coordinates are percentages of the undistorted room image.
const WIZARD_SCENE = {
  background: "match/wizard/newWizardRoom.png",
  player: { home: { x: 32, y: 95 }, talk: { x: 41, y: 95 }, fusion: { x: 70, y: 95 }, ingredients: { x: 11, y: 95 }, height: 40, layer: 4 },
  wizard: { x: 57, y: 90, height: 51.15, layer: 3 },
  cauldron: { x: 82, y: 93, height: 36, layer: 3 },
  mortar: { x: 20, y: 64, height: 16, layer: 2 },
  bottle: { x: 26, y: 64, height: 14, layer: 2, images: {
    closed: "match/wizard/magicEssence(1).png",
    open: "match/wizard/magicEssenceOpen.png",
    empty: "match/wizard/magicEssenceEmpty.png",
  } },
  moveMs: 650,
  panelDelayMs: 80,
};
let wizardActionTimer = null;
function cancelWizardPanelOpening() {
  if (wizardActionTimer !== null) clearTimeout(wizardActionTimer);
  wizardActionTimer = null;
}
// Reserved visual layer only; no bottle is shown or consumed by current actions.
function setWizardBottleState(state = null) {
  const bottle = document.getElementById("wizard-bottle");
  const image = WIZARD_SCENE.bottle.images[state];
  bottle.hidden = !image;
  if (image) { bottle.src = image; bottle.dataset.state = state; }
  else { bottle.removeAttribute("src"); bottle.dataset.state = "hidden"; }
}
function setWizardAction(action = null) {
  if (isWizardBusy()) return;
  if (typeof wizardStoryAllowsAction === "function" && !wizardStoryAllowsAction(action)) return;
  if (action === "rebirth") { openRebirthScene(); return; }
  if (action === "ingredients") action = "essence";
  const dialog = document.getElementById("wizard-dialog");
  if (!dialog) return;
  cancelWizardPanelOpening();
  dialog.dataset.wizardAction = action || "";
  const point = WIZARD_SCENE.player[action === "essence" ? "ingredients" : action === "fusion" ? "fusion" : action ? "talk" : "home"];
  const player = document.getElementById("wizard-player");
  const moving = player.style.left !== `${point.x}%` || player.style.top !== `${point.y}%`;
  player.style.left = `${point.x}%`;
  player.style.top = `${point.y}%`;
  if (moving) wizardPlayerArrivalTime = performance.now() + WIZARD_SCENE.moveMs;
  const remaining = Math.max(0, wizardPlayerArrivalTime - performance.now());
  const delay = (action === "fusion" || action === "hex") && remaining > 0 ? remaining + WIZARD_SCENE.panelDelayMs : 0;
  const showPanel = () => {
    dialog.querySelectorAll("[data-wizard-panel]").forEach(panel => { panel.hidden = panel.dataset.wizardPanel !== action; });
  };
  if (delay) {
    dialog.querySelectorAll("[data-wizard-panel]").forEach(panel => { panel.hidden = true; });
    wizardActionTimer = setTimeout(() => {
      wizardActionTimer = null;
      if (dialog.open && dialog.dataset.wizardAction === action && !isWizardBusy()) showPanel();
    }, delay);
  } else showPanel();
  dialog.querySelectorAll("[data-wizard-action]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.wizardAction === action)));
}
function getWizardPlayerMarkup() {
  return `<div class="wizard-player-sprite">${[
    ["socks", `socks_${playerSettings.socksColor}`], ["shorts", `shorts_${playerSettings.shortsColor}`],
    ["shirt", `shirt_${playerSettings.shirtColor}`], ["head", `head${playerSettings.head}`],
  ].map(([part, image]) => `<div class="wizard-player-part wizard-player-${part}" style="background-image:url('players/${image}.png')"></div>`).join("")}</div>`;
}
function renderWizardScene() {
  const room = document.getElementById("wizard-room");
  room.style.backgroundImage = `url('${WIZARD_SCENE.background}')`;
  room.style.setProperty("--wizard-move", `${WIZARD_SCENE.moveMs}ms`);
  for (const key of ["wizard", "cauldron", "mortar", "bottle"]) {
    const element = document.getElementById(`wizard-${key === "wizard" ? "actor" : key}`);
    const position = WIZARD_SCENE[key];
    element.style.left = `${position.x}%`;
    element.style.top = `${position.y}%`;
    element.style.height = `${position.height}%`;
    element.style.zIndex = position.layer;
  }
  const player = document.getElementById("wizard-player");
  player.style.height = `${WIZARD_SCENE.player.height}%`;
  player.style.zIndex = WIZARD_SCENE.player.layer;
  player.innerHTML = getWizardPlayerMarkup();
}
function openWizardMenu() {
  if (isWizardBusy()) return;
  if (!amuletData.wizardUnlocked) return;
  if (typeof wizardStoryData !== "undefined" && !wizardStoryData.introductionSeen) {
    scheduleWizardStory();
    return;
  }
  updateWizardUI();
  renderWizardScene();
  setWizardBottleState();
  setWizardAction();
  const dialog = document.getElementById("wizard-dialog");
  if (!dialog.open) dialog.showModal();
  if (typeof markSectionVisited === "function") markSectionVisited("wizard");
  if (typeof beginWizardFirstVisit === "function") beginWizardFirstVisit();
}
function initWizardMenu() {
  document.querySelector(".save-game-wrap").insertAdjacentHTML("beforeend", '<button id="open-wizard-btn" class="start-match-btn" type="button" hidden>ВОЛШЕБНИК</button>');
  document.body.insertAdjacentHTML("beforeend", `<dialog id="wizard-dialog" aria-labelledby="wizard-title">
    <header><h1 id="wizard-title">ВОЛШЕБНИК</h1><p id="wizard-wallet"></p><button id="wizard-close" type="button">НАЗАД</button></header>
    <div class="wizard-stage">
      <div id="wizard-room">
        <div id="wizard-player" aria-label="Ваш персонаж"></div>
        <button id="wizard-actor" class="wizard-scene-object" data-wizard-action="talk" type="button" aria-label="Поговорить с Волшебником"><img src="match/wizard/Wizard1.png" alt="Волшебник" draggable="false"></button>
        <button id="wizard-cauldron" class="wizard-scene-object" data-wizard-action="fusion" type="button" aria-label="Переплавить амулеты"><img src="match/wizard/cauldron.png" alt="Магический котёл" draggable="false"></button>
        <button id="wizard-mortar" class="wizard-scene-object" data-wizard-action="essence" type="button" aria-label="Создать магическую эссенцию"><img src="match/wizard/mortarAndPestle.png" alt="Ступка и пестик" draggable="false"></button>
        <img id="wizard-bottle" class="wizard-bottle" alt="" hidden draggable="false" data-state="empty">
      </div>
      <aside class="wizard-action-panel" data-wizard-panel="talk" hidden><button class="wizard-panel-close" type="button" aria-label="Закрыть панель">×</button><h2>Волшебник</h2><p>Амулеты хранят магическую силу. Экипируй их в инвентаре, а три одинаковых принеси к котлу — я помогу повысить их качество.</p></aside>
      <section class="wizard-action-panel wizard-smelting-panel" data-wizard-panel="fusion" hidden><button class="wizard-panel-close" type="button" aria-label="Закрыть панель">×</button><h2>Переплавка амулетов</h2>
        <div class="wizard-smelting-columns">
          <section class="wizard-smelting-backpack"><h3>ИНВЕНТАРЬ</h3><div id="wizard-smelting-equipment" aria-label="Экипировка — нажмите, чтобы снять"></div><p class="wizard-smelting-hint">Двойной клик — надеть / снять. Можно перетаскивать.</p><div id="wizard-smelting-inventory" aria-label="Амулеты в рюкзаке"></div></section>
          <section id="wizard-fusion"><h3>КОТЁЛ</h3><select id="wizard-fusion-item" aria-label="Выбранный амулет" hidden></select><p class="wizard-smelting-hint">Перетащите три одинаковых амулета в слоты.</p><div id="wizard-smelting-recipe-slots"><div id="wizard-smelting-amulet-slots"></div><span class="wizard-smelting-plus">+</span><div id="wizard-smelting-essence-slot"></div></div><p id="wizard-smelting-selected" aria-live="polite"></p><p id="wizard-fusion-recipe"></p><button id="wizard-fuse" type="button">Переплавить</button></section>
        </div>
      </section>
      <section class="wizard-action-panel" data-wizard-panel="essence" hidden><button class="wizard-panel-close" type="button" aria-label="Закрыть панель">×</button><h2>Магическая эссенция</h2><p>Измельчите кристаллы в магическую эссенцию</p><div class="wizard-essence-exchanges"><button id="wizard-create-essence" type="button"></button><button id="wizard-create-essence-five" type="button"></button></div></section>
    </div>
    <nav class="wizard-actions" aria-label="Действия"><button data-wizard-action="talk" type="button">Поговорить</button><button data-wizard-action="fusion" type="button">Переплавить амулеты</button><button data-wizard-action="essence" type="button">Создать эссенцию</button></nav>
  </dialog>`);
  document.getElementById("open-wizard-btn").addEventListener("click", openWizardMenu);
  document.getElementById("wizard-close").addEventListener("click", () => { if (!isWizardBusy()) document.getElementById("wizard-dialog").close(); });
  document.getElementById("wizard-dialog").addEventListener("cancel", event => { if (isWizardBusy()) event.preventDefault(); });
  document.getElementById("wizard-dialog").addEventListener("close", cancelWizardPanelOpening);
  document.getElementById("wizard-dialog").addEventListener("click", event => {
    // The dialog also has data-wizard-action; never treat it as a clicked control.
    if (event.target.closest(".wizard-panel-close")) { setWizardAction(); return; }
    const action = event.target.closest("button[data-wizard-action]");
    if (action) setWizardAction(action.dataset.wizardAction);
  });
  document.getElementById("wizard-create-essence").addEventListener("click", () => animateWizardEssenceCreation(1));
  document.getElementById("wizard-create-essence-five").addEventListener("click", () => animateWizardEssenceCreation(5));
  document.getElementById("wizard-fusion-item").addEventListener("change", updateWizardFusionUI);
  document.getElementById("wizard-fuse").addEventListener("click", animateWizardSmelting);
  // Use the existing admin panel's visibility; no extra public unlock path.
  document.getElementById("admin-ui").insertAdjacentHTML("beforeend", `<details class="wizard-admin"><summary>Амулеты · тест</summary><label>Предмет <select id="admin-amulet-item">${Object.values(AMULET_ITEMS).map((item) => `<option value="${item.id}">${amuletDisplayName(item.id)}</option>`).join("")}</select></label><label>Количество <input id="admin-amulet-count" type="number" min="1" max="1000000" step="1" value="1"></label><button id="admin-amulet-grant" type="button">Выдать амулет</button><button id="admin-amulet-grant-all" type="button">Выдать все амулеты</button><button id="admin-essence-grant" type="button">Выдать эссенцию</button></details>`);
  document.getElementById("admin-amulet-grant").addEventListener("click", () => {
    if (grantAmulet(document.getElementById("admin-amulet-item").value, Number(document.getElementById("admin-amulet-count").value))) maybeShowWizardWelcome();
  });
  document.getElementById("admin-amulet-grant-all").addEventListener("click", () => {
    Object.keys(AMULET_ITEMS).forEach(id => grantAmulet(id));
    maybeShowWizardWelcome();
  });
  document.getElementById("admin-essence-grant").addEventListener("click", () => {
    const count = Number(document.getElementById("admin-amulet-count").value);
    if (Number.isSafeInteger(count) && count > 0 && Number.isSafeInteger(amuletData.essence + count)) {
      amuletData.essence += count;
      updateWizardUI();
    }
  });
  updateWizardUI();
}
document.addEventListener("DOMContentLoaded", initWizardMenu);
