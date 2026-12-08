let amuletTooltipTarget = null;
function hideAmuletTooltip() {
  const tooltip = document.getElementById("amulet-tooltip");
  if (!tooltip) return;
  if (tooltip.matches(":popover-open")) tooltip.hidePopover();
  tooltip.hidden = true;
  amuletTooltipTarget?.removeAttribute("aria-describedby");
  amuletTooltipTarget = null;
}
function positionAmuletTooltip(x, y) {
  const tooltip = document.getElementById("amulet-tooltip");
  if (!tooltip || tooltip.hidden) return;
  const gap = 12, edge = 8;
  const rect = tooltip.getBoundingClientRect();
  const left = Math.max(edge, Math.min(x + gap, innerWidth - rect.width - edge));
  const preferredTop = y + gap + rect.height > innerHeight - edge ? y - rect.height - gap : y + gap;
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${Math.max(edge, Math.min(preferredTop, innerHeight - rect.height - edge))}px`;
}
function showAmuletTooltip(target, x, y) {
  const item = AMULET_ITEMS[target.dataset.amuletTooltip];
  if (!item) return;
  hideAmuletTooltip();
  const tooltip = document.getElementById("amulet-tooltip");
  tooltip.dataset.quality = item.quality;
  tooltip.querySelector(".amulet-tooltip-name").textContent = item.name;
  tooltip.querySelector(".amulet-tooltip-quality").textContent = item.qualityName;
  tooltip.querySelector(".amulet-tooltip-bonuses").textContent = item.description;
  amuletTooltipTarget = target;
  target.setAttribute("aria-describedby", tooltip.id);
  tooltip.hidden = false;
  tooltip.showPopover();
  positionAmuletTooltip(x, y);
}
document.addEventListener("DOMContentLoaded", () => {
  // A manual popover belongs to the top layer, including above native dialogs.
  document.body.insertAdjacentHTML("beforeend", '<div id="amulet-tooltip" role="tooltip" popover="manual" hidden><div class="amulet-tooltip-name"></div><div class="amulet-tooltip-quality"></div><div class="amulet-tooltip-bonuses"></div></div>');
  document.addEventListener("pointerover", event => {
    if (event.pointerType === "touch") return;
    const target = event.target.closest("[data-amulet-tooltip]");
    if (target && target !== amuletTooltipTarget) showAmuletTooltip(target, event.clientX, event.clientY);
  });
  document.addEventListener("pointermove", event => {
    if (amuletTooltipTarget) positionAmuletTooltip(event.clientX, event.clientY);
  });
  document.addEventListener("pointerout", event => {
    if (amuletTooltipTarget && !amuletTooltipTarget.contains(event.relatedTarget)) hideAmuletTooltip();
  });
  document.addEventListener("focusin", event => {
    const target = event.target.closest("[data-amulet-tooltip]");
    if (!target) return;
    const rect = target.getBoundingClientRect();
    showAmuletTooltip(target, rect.left, rect.bottom);
  });
  document.addEventListener("focusout", hideAmuletTooltip);
  document.addEventListener("dragstart", hideAmuletTooltip);
  document.addEventListener("close", hideAmuletTooltip, true);
  document.addEventListener("scroll", hideAmuletTooltip, true);
  document.addEventListener("keydown", event => { if (event.key === "Escape") hideAmuletTooltip(); });
  window.addEventListener("resize", hideAmuletTooltip);
});
