// Recipe slots reserve copies visually; only fuseAmulet() spends inventory.
let wizardSmeltingSelection = { id: null, count: 0 };
function clearWizardSmeltingRecipe() {
  wizardSmeltingSelection = { id: null, count: 0 };
}
function removeWizardSmeltingAmulet(index) {
  if (isWizardBusy() || !Number.isInteger(index) || index < 0 || index >= wizardSmeltingSelection.count) return false;
  wizardSmeltingSelection.count--;
  updateWizardFusionUI();
  return true;
}

function selectWizardSmeltingAmulet(id) {
  if (isWizardBusy() || !AMULET_ITEMS[id]) return false;
  const item = AMULET_ITEMS[id];
  const recipe = AMULET_CONFIG.fusion[item.quality];
  const free = getFreeAmuletCount(id);
  if (!recipe || free < 1) return false;
  const count = wizardSmeltingSelection.id === id ? wizardSmeltingSelection.count + 1 : 1;
  wizardSmeltingSelection = {id, count: Math.min(count, recipe.required, free)};
  updateWizardFusionUI();
  return true;
}
function wizardSmeltingCell(id, attributes, count = null) {
  const item = AMULET_ITEMS[id];
  if (count === 0) return `<button type="button" draggable="false" class="inventory-cell inventory-empty" ${attributes} aria-disabled="true" aria-label="Пустая ячейка"></button>`;
  return `<button type="button" draggable="true" class="inventory-cell quality-${item.quality}" ${attributes} data-amulet-tooltip="${id}" aria-label="${amuletDisplayName(id)}${count === null ? "" : `, свободно ${count}`}">${amuletItemVisual(id)}${count === null ? "" : `<span class="inventory-count">${count}</span>`}</button>`;
}
function syncWizardSmeltingUI() {
  const inventory = document.getElementById("wizard-smelting-inventory");
  if (!inventory) return;
  const selection = wizardSmeltingSelection;
  const recipe = AMULET_CONFIG.fusion[AMULET_ITEMS[selection.id]?.quality];
  selection.count = recipe ? Math.max(0, Math.min(selection.count, recipe.required, getFreeAmuletCount(selection.id))) : 0;
  if (!selection.count) selection.id = null;
  document.getElementById("wizard-fusion-item").value = selection.id || "";
  document.getElementById("wizard-smelting-equipment").innerHTML = Array.from({length: AMULET_CONFIG.equipmentSlots}, (_, slot) => {
    const id = amuletData.equipped[slot];
    return id ? wizardSmeltingCell(id, `data-wizard-unequip="${slot}" data-wizard-equipment-slot="${slot}"`)
      : `<button type="button" class="inventory-cell inventory-empty-slot" data-wizard-equipment-slot="${slot}" aria-label="Пустой слот экипировки"></button>`;
  }).join("");
  inventory.innerHTML = syncAmuletInventorySlots().map((id, index) => {
    const available = getBackpackCellCount(index, selection.id, selection.count);
    return id ? wizardSmeltingCell(id, `data-backpack-index="${index}" data-wizard-select-amulet="${id}"`, available)
      : `<button type="button" class="inventory-cell inventory-empty" data-backpack-index="${index}" aria-label="Пустая ячейка ${index + 1}"></button>`;
  }).join("");
  document.getElementById("wizard-smelting-amulet-slots").innerHTML = Array.from({length: 3}, (_, index) => {
    const filled = selection.id && index < selection.count;
    return `<button type="button" class="wizard-recipe-slot${filled ? ` quality-${AMULET_ITEMS[selection.id].quality}` : " wizard-amulet-silhouette"}" data-wizard-remove-amulet="${index}" draggable="${!!filled}" aria-label="${filled ? "Убрать амулет из рецепта" : "Пустой слот амулета"}"${filled ? ` data-amulet-tooltip="${selection.id}"` : ""}>${filled ? amuletItemVisual(selection.id) : ""}</button>`;
  }).join("");
  const cost = recipe?.essenceCost ?? AMULET_CONFIG.fusion.small.essenceCost;
  const enough = amuletData.essence >= cost;
  document.getElementById("wizard-smelting-essence-slot").innerHTML = `<div class="wizard-recipe-slot${enough ? "" : " wizard-bottle-silhouette"}" aria-label="Магическая эссенция">${enough ? `<img src="${WIZARD_SCENE.bottle.images.closed}" alt="Магическая эссенция">` : ""}</div><small class="${enough ? "" : "wizard-resource-missing"}">${cost} / ${amuletData.essence}</small>`;
  const details = document.getElementById("wizard-smelting-selected");
  details.textContent = selection.id ? `${amuletDisplayName(selection.id)}\n${selection.count} / 3` : "Перетащите три одинаковых амулета в слоты справа.";
  if (typeof hideAmuletTooltip === "function") hideAmuletTooltip();
}
function moveWizardSmeltingAmulet(source, target) {
  if (isWizardBusy() || !source || !target) return false;
  if (source.origin === "recipe" && (!wizardSmeltingSelection.count || wizardSmeltingSelection.id !== source.id)) return false;
  if (target.origin === "recipe") {
    if (source.origin === "recipe") return true;
    if (!AMULET_CONFIG.fusion[AMULET_ITEMS[source.id]?.quality] ||
        (wizardSmeltingSelection.count && wizardSmeltingSelection.id !== source.id)) return false;
    if (source.slot !== undefined) {
      if (amuletData.equipped[source.slot] !== source.id || !unequipAmulet(source.slot)) return false;
    }
    return selectWizardSmeltingAmulet(source.id);
  }
  if (source.origin === "recipe") {
    wizardSmeltingSelection.count--;
    if (target.slot !== undefined) {
      const result = moveInventoryAmulet({id: source.id}, {slot: target.slot});
      if (!result) wizardSmeltingSelection.count++;
      updateWizardFusionUI();
      return result;
    }
    if (target.index !== undefined) moveBackpackStack(source.id, target.index, undefined, 1);
    updateWizardFusionUI();
    return true;
  }
  return moveInventoryAmulet(source, target);
}
document.addEventListener("DOMContentLoaded", () => {
  const dialog = document.getElementById("wizard-dialog");
  dialog.addEventListener("dblclick", event => {
    if (isWizardBusy()) return;
    const recipe = event.target.closest("[data-wizard-remove-amulet]");
    if (recipe) { event.preventDefault(); removeWizardSmeltingAmulet(Number(recipe.dataset.wizardRemoveAmulet)); return; }
    const equipped = event.target.closest("[data-wizard-unequip]");
    if (equipped) { event.preventDefault(); unequipAmulet(Number(equipped.dataset.wizardUnequip)); return; }
    const item = event.target.closest("[data-wizard-select-amulet]");
    if (item && item.getAttribute("aria-disabled") !== "true") { event.preventDefault(); quickEquipAmulet(item.dataset.wizardSelectAmulet, Number(item.dataset.backpackIndex)); }
  });
  let source = null;
  const dropTarget = event => event.target.closest("[data-wizard-equipment-slot], [data-backpack-index], [data-wizard-remove-amulet], #wizard-smelting-inventory");
  const clearHighlight = () => dialog.querySelectorAll(".wizard-drop-target").forEach(element => element.classList.remove("wizard-drop-target"));
  dialog.addEventListener("dragstart", event => {
    if (isWizardBusy()) { event.preventDefault(); return; }
    const equipped = event.target.closest("[data-wizard-unequip]");
    const item = event.target.closest("[data-wizard-select-amulet]");
    const recipe = event.target.closest("[data-wizard-remove-amulet]");
    source = equipped ? {id: amuletData.equipped[Number(equipped.dataset.wizardUnequip)], slot: Number(equipped.dataset.wizardUnequip), origin: "equipment"}
      : item && item.getAttribute("aria-disabled") !== "true" ? {id: item.dataset.wizardSelectAmulet, index: Number(item.dataset.backpackIndex), count: event.shiftKey ? getBackpackCellCount(Number(item.dataset.backpackIndex), wizardSmeltingSelection.id, wizardSmeltingSelection.count) : 1, origin: "backpack"}
      : recipe && Number(recipe.dataset.wizardRemoveAmulet) < wizardSmeltingSelection.count ? {id: wizardSmeltingSelection.id, origin: "recipe"} : null;
    if (!source) { event.preventDefault(); return; }
    event.dataTransfer.setData("text/plain", source.id);
    event.dataTransfer.effectAllowed = "move";
  });
  dialog.addEventListener("dragover", event => {
    const target = dropTarget(event);
    if (!source || !target || isWizardBusy()) return;
    event.preventDefault(); clearHighlight(); target.classList.add("wizard-drop-target");
    event.dataTransfer.dropEffect = "move";
  });
  dialog.addEventListener("drop", event => {
    const cell = dropTarget(event);
    if (!source || !cell) return;
    event.preventDefault(); clearHighlight();
    const target = cell.dataset.wizardEquipmentSlot !== undefined ? {slot: Number(cell.dataset.wizardEquipmentSlot), origin: "equipment"}
      : cell.dataset.wizardRemoveAmulet !== undefined ? {origin: "recipe"}
      : {id: cell.dataset.wizardSelectAmulet, ...(cell.dataset.backpackIndex !== undefined ? {index: Number(cell.dataset.backpackIndex)} : {}), origin: "backpack"};
    moveWizardSmeltingAmulet(source, target);
    source = null;
  });
  dialog.addEventListener("dragend", () => { source = null; clearHighlight(); });
});
