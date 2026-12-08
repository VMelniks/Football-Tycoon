// A view over amuletData; ownership and equipment stay in the existing save format.
let inventorySelection = null;

function updateInventoryAccess() {
  const button = document.getElementById("open-inventory-btn");
  if (!button) return;
  // Access is permanent after the first item, including after fusion/Prestige.
  const unlocked = amuletData.wizardUnlocked || (amuletData.discoveredTypes?.length || 0) > 0 ||
    Object.values(amuletData.inventory).some((count) => count > 0);
  button.hidden = !unlocked;
}

function amuletItemVisual(id) {
  const item = AMULET_ITEMS[id];
  const imageScale = AMULET_CONFIG.imageScales?.[item.typeId] || 1;
  const icons = { professional: "🏅", trickster: "🎭", assassin: "🗡", berserker: "⚔", wealth: "💰", seeker: "🔎", sage: "📖", strong_frost: "❄", beast: "🐾", thought: "🧠" };
  return item.imageAvailable
    ? `<img src="${item.image}" data-amulet-type="${item.typeId}"${imageScale !== 1 ? ` class="amulet-scaled-image" style="--amulet-image-scale:${imageScale}"` : ""} alt="" draggable="false" onerror="this.replaceWith('◆')">`
    : `<span class="inventory-placeholder" aria-hidden="true">${icons[item.typeId] || "◆"}</span>`;
}
function amuletTooltip(id) {
  const item = AMULET_ITEMS[id];
  return `${item.name}\n${item.qualityName}\n${item.description}`;
}
function inventoryItemCell(id, attributes, count = null) {
  const item = AMULET_ITEMS[id];
  return `<button type="button" draggable="true" class="inventory-cell quality-${item.quality}" ${attributes} data-amulet-tooltip="${id}" aria-label="${amuletDisplayName(id)}${count === null ? "" : `, количество ${count}`}">${amuletItemVisual(id)}${count === null ? "" : `<span class="inventory-count">${count}</span>`}</button>`;
}
function updateInventoryUI() {
  if (typeof hideAmuletTooltip === "function") hideAmuletTooltip();
  updateInventoryAccess();
  const dialog = document.getElementById("inventory-dialog");
  if (!dialog) return;
  const equipment = document.getElementById("inventory-equipment");
  equipment.innerHTML = Array.from({ length: AMULET_CONFIG.equipmentSlots }, (_, slot) => {
    const id = amuletData.equipped[slot];
    return id ? inventoryItemCell(id, `data-inventory-slot="${slot}"`)
      : `<button type="button" class="inventory-cell inventory-empty-slot" data-inventory-slot="${slot}" aria-label="Пустой слот экипировки ${slot + 1}"></button>`;
  }).join("");
  document.getElementById("inventory-grid").innerHTML = syncAmuletInventorySlots().map((id, index) => {
    const count = amuletData.slotCounts[index];
    return count > 0 ? inventoryItemCell(id, `data-backpack-index="${index}" data-inventory-item="${id}"`, count)
      : `<button type="button" class="inventory-cell inventory-empty" data-backpack-index="${index}" aria-label="Пустая ячейка ${index + 1}"></button>`;
  }).join("");
  updateInventorySelection();
}
function updateInventorySelection() {
  const equipment = document.getElementById("inventory-equipment");
  document.querySelectorAll?.(".inventory-selected").forEach(cell => cell.classList.remove("inventory-selected"));
  const selection = inventorySelection;
  if (selection && (selection.slot !== undefined
    ? amuletData.equipped[selection.slot] !== selection.id
    : getFreeAmuletCount(selection.id) < 1 || (selection.index !== undefined && amuletData.slots[selection.index] !== selection.id))) inventorySelection = null;
  const details = document.getElementById("inventory-selection");
  const action = document.getElementById("inventory-action");
  if (!inventorySelection) {
    details.textContent = "Перетаскивание — 1 амулет, Shift — весь стак. Двойной клик — надеть / снять.";
    action.textContent = "Экипировать";
    action.disabled = true;
    return;
  }
  const { id, slot, index } = inventorySelection;
  const isEquipped = slot !== undefined;
  const duplicateType = amuletData.equipped.some((equipped) => AMULET_ITEMS[equipped]?.typeId === AMULET_ITEMS[id].typeId);
  const full = amuletData.equipped.filter(Boolean).length >= AMULET_CONFIG.equipmentSlots;
  details.textContent = `${amuletTooltip(id)}${!isEquipped && duplicateType ? "\nАмулет этого типа уже экипирован." : !isEquipped && full ? "\nСначала освободите слот экипировки." : ""}`;
  action.textContent = isEquipped ? "Снять" : "Экипировать";
  action.disabled = !isEquipped && (duplicateType || full);
  const selected = isEquipped ? equipment.querySelector(`[data-inventory-slot="${slot}"]`)
    : document.querySelector(`[data-inventory-item="${id}"]${index !== undefined ? `[data-backpack-index="${index}"]` : ""}`);
  selected?.classList.add("inventory-selected");
}
function openInventoryMenu() {
  inventorySelection = null;
  updateInventoryUI();
  const dialog = document.getElementById("inventory-dialog");
  if (!dialog.open) dialog.showModal();
}
// Backpack indices are persistent and independent of item type/quality.
function quickEquipAmulet(id, index) {
  const empty = Array.from({length: AMULET_CONFIG.equipmentSlots}, (_, i) => i).find(i => !amuletData.equipped[i]);
  return equipAmuletToSlot(id, empty ?? 0, index);
}
function moveBackpackStack(id, index, fromIndex, count = 1) {
  const slots = syncAmuletInventorySlots(), counts = amuletData.slotCounts;
  if (!AMULET_ITEMS[id] || !Number.isInteger(index) || index < 0 || index >= slots.length) return false;
  const from = fromIndex === undefined ? slots.indexOf(id) : fromIndex;
  if (!Number.isInteger(from) || slots[from] !== id || !counts[from]) return false;
  if (from === index) return true;
  if (slots[index] && slots[index] !== id) {
    [slots[from], slots[index]] = [slots[index], slots[from]];
    [counts[from], counts[index]] = [counts[index], counts[from]];
  } else {
    const amount = Math.min(counts[from], Number.isSafeInteger(count) && count > 0 ? count : 1);
    slots[index] = id; counts[index] += amount; counts[from] -= amount;
    if (!counts[from]) slots[from] = null;
  }
  updateWizardUI();
  return true;
}
function moveInventoryAmulet(source, target) {
  if (!source || !target) return false;
  const slots = syncAmuletInventorySlots();
  if (source.index !== undefined && slots[source.index] !== source.id) return false;
  if (target.index !== undefined && (!Number.isInteger(target.index) || target.index < 0 || target.index >= slots.length)) return false;
  const targetId = target.index !== undefined ? slots[target.index] : target.id;
  if (source.slot !== undefined) {
    if (!Number.isInteger(source.slot) || amuletData.equipped[source.slot] !== source.id) return false;
    if (target.slot !== undefined) {
      if (!Number.isInteger(target.slot) || target.slot < 0 || target.slot >= AMULET_CONFIG.equipmentSlots) return false;
      const displaced = amuletData.equipped[target.slot] || null;
      amuletData.equipped[target.slot] = source.id;
      amuletData.equipped[source.slot] = displaced;
      updateWizardUI(); return true;
    }
    if (targetId && targetId !== source.id && getFreeAmuletCount(targetId) > 0)
      return equipAmuletToSlot(targetId, source.slot, target.index);
    return unequipAmulet(source.slot, target.index);
  }
  if (getFreeAmuletCount(source.id) < 1) return false;
  if (target.slot !== undefined) return equipAmuletToSlot(source.id, target.slot, source.index);
  return target.index !== undefined ? moveBackpackStack(source.id, target.index, source.index, source.count) : false;
}
function initInventoryMenu() {
  document.documentElement.style.setProperty("--inventory-slot-image", `url("${new URL(AMULET_CONFIG.inventorySlotBackground, document.baseURI).href}")`);
  document.body.insertAdjacentHTML("beforeend", `<dialog id="inventory-dialog" aria-labelledby="inventory-title">
    <header><h1 id="inventory-title">ИНВЕНТАРЬ</h1><button id="inventory-close" type="button">НАЗАД</button></header>
    <h2>Амулеты</h2><div id="inventory-equipment" aria-label="Экипированные амулеты"></div>
    <div id="inventory-grid" aria-label="Рюкзак: 36 ячеек, 6 столбцов и 6 рядов"></div>
    <div class="inventory-controls"><p id="inventory-selection" aria-live="polite"></p><button id="inventory-action" type="button" disabled>Экипировать</button></div>
  </dialog>`);
  document.getElementById("open-inventory-btn").addEventListener("click", openInventoryMenu);
  document.getElementById("inventory-close").addEventListener("click", () => document.getElementById("inventory-dialog").close());
  document.getElementById("inventory-dialog").addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button?.dataset.inventoryItem) inventorySelection = { id: button.dataset.inventoryItem, index: Number(button.dataset.backpackIndex) };
    else if (button?.dataset.inventorySlot !== undefined) {
      const slot = Number(button.dataset.inventorySlot);
      inventorySelection = amuletData.equipped[slot] ? { id: amuletData.equipped[slot], slot } : null;
    } else return;
    updateInventorySelection();
  });
  const dialog = document.getElementById("inventory-dialog");
  dialog.addEventListener("dblclick", event => {
    const equipped = event.target.closest("[data-inventory-slot]");
    if (equipped) {
      event.preventDefault();
      unequipAmulet(Number(equipped.dataset.inventorySlot));
      return;
    }
    const cell = event.target.closest("[data-inventory-item]");
    if (cell) { event.preventDefault(); quickEquipAmulet(cell.dataset.inventoryItem, Number(cell.dataset.backpackIndex)); }
  });
  let draggedAmulet = null;
  dialog.addEventListener("dragstart", event => {
    const cell = event.target.closest('[draggable="true"]');
    if (!cell) return;
    draggedAmulet = cell.dataset.inventorySlot !== undefined
      ? {id: amuletData.equipped[Number(cell.dataset.inventorySlot)], slot: Number(cell.dataset.inventorySlot)}
      : {id: cell.dataset.inventoryItem, index: Number(cell.dataset.backpackIndex), count: event.shiftKey ? amuletData.slotCounts[Number(cell.dataset.backpackIndex)] : 1};
    event.dataTransfer.setData("text/plain", draggedAmulet.id);
    event.dataTransfer.effectAllowed = "move";
  });
  dialog.addEventListener("dragover", event => {
    if (draggedAmulet && event.target.closest(".inventory-cell")) event.preventDefault();
  });
  dialog.addEventListener("drop", event => {
    const cell = event.target.closest(".inventory-cell");
    if (!cell || !draggedAmulet) return;
    event.preventDefault();
    const target = cell.dataset.inventorySlot !== undefined
      ? {slot: Number(cell.dataset.inventorySlot)} : {index: Number(cell.dataset.backpackIndex)};
    moveInventoryAmulet(draggedAmulet, target);
    draggedAmulet = null;
  });
  dialog.addEventListener("dragend", () => { draggedAmulet = null; });
  document.getElementById("inventory-action").addEventListener("click", () => {
    if (!inventorySelection) return;
    if (inventorySelection.slot !== undefined) unequipAmulet(inventorySelection.slot);
    else {
      const empty = Array.from({length: AMULET_CONFIG.equipmentSlots}, (_, i) => i).find(i => !amuletData.equipped[i]);
      if (empty !== undefined) equipAmuletToSlot(inventorySelection.id, empty, inventorySelection.index);
    }
  });
  updateInventoryUI();
}
document.addEventListener("DOMContentLoaded", initInventoryMenu);
