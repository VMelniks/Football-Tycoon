// Visual orchestration only. fuseAmulet() remains the sole inventory transaction.
const WIZARD_SMELTING_ANIMATION = {
  amulets: { from: { x: 70, y: 73 }, to: { x: 82, y: 71 }, size: 5, arcHeight: 12, flightMs: 600, staggerMs: 180 },
  bottle: { x: 89, y: 69, height: 15, liftPercent: 12, liftMs: 350, openMs: 100, pourMs: 650, tiltDegrees: -55, fadeMs: 250 },
  liquid: { from: { x: 86, y: 49 }, to: { x: 82, y: 71 }, width: .45 },
  particles: { size: .35, radius: 9, rise: 14 },
  result: { x: 82, y: 71, risePercent: 22, size: 8 },
  qualities: {
    small: { color: "#79cfff", glowPx: 8, particles: 8, mixMs: 700, riseMs: 900, vibrationPx: 1.5, flash: false },
    normal: { color: "#ffdc78", glowPx: 13, particles: 16, mixMs: 1100, riseMs: 1500, vibrationPx: 2, flash: true },
  },
};
let wizardSmeltingBusy = false;

function showSmeltedAmulet(id, sourceLabel = "Результат переплавки") {
  const dialog = document.getElementById("amulet-found-dialog");
  if (!dialog || isAmuletDiscoveryOpen()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const closed = () => resolve();
    dialog.addEventListener("close", closed, { once: true });
    try { showAmuletDiscovery({id, standalone: true, sourceLabel}, false); }
    catch (error) { dialog.removeEventListener("close", closed); reject(error); }
  });
}

async function animateWizardSmelting() {
  if (isWizardBusy()) return false;
  const dialog = document.getElementById("wizard-dialog");
  if (!dialog?.open || isAmuletDiscoveryOpen()) return false;
  const id = document.getElementById("wizard-fusion-item").value;
  const item = AMULET_ITEMS[id];
  const recipe = item && AMULET_CONFIG.fusion[item.quality];
  if (!recipe) return false;
  const resultId = `${item.typeId}_${recipe.result}`;
  wizardSmeltingBusy = true;
  let success;
  try { success = fuseAmulet(id); }
  catch (error) { wizardSmeltingBusy = false; updateWizardUI(); throw error; }
  if (!success) { wizardSmeltingBusy = false; updateWizardUI(); return false; }

  const controls = [...dialog.querySelectorAll("button, select")].map(element => [element, element.disabled]);
  const temporary = [], animations = [];
  controls.forEach(([element]) => { element.disabled = true; });
  dialog.setAttribute("aria-busy", "true");
  dialog.querySelectorAll("[data-wizard-panel]").forEach(panel => { panel.hidden = true; });
  const config = WIZARD_SMELTING_ANIMATION;
  const quality = config.qualities[item.quality];
  const room = document.getElementById("wizard-room");
  const cauldron = document.querySelector("#wizard-cauldron img");
  const baseTransform = "translate(-50%, -100%)";
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const play = (element, frames, options) => {
    const animation = element.animate(frames, {easing: "ease-in-out", fill: "forwards", ...options});
    animations.push(animation);
    return animation.finished;
  };
  const effect = (className, x, y, size) => {
    const element = document.createElement("div");
    element.className = className;
    element.style.left = `${x}%`; element.style.top = `${y}%`;
    if (size) element.style.width = `${size}%`;
    element.style.setProperty("--smelting-color", quality.color);
    element.setAttribute("aria-hidden", "true");
    room.appendChild(element); temporary.push(element);
    return element;
  };
  try {
    await wait(Math.max(0, wizardPlayerArrivalTime - performance.now()));
    const a = config.amulets;
    await Promise.all(Array.from({length: recipe.required}, (_, index) => {
      const amulet = effect("wizard-smelting-amulet", a.to.x, a.to.y, a.size);
      amulet.innerHTML = amuletItemVisual(id);
      const dx = (a.from.x - a.to.x) * room.clientWidth / 100;
      const dy = (a.from.y - a.to.y) * room.clientHeight / 100;
      return play(amulet, [
        {opacity: 0, transform: `${baseTransform} translate(${dx}px,${dy}px) scale(.7)`},
        {opacity: 1, transform: `${baseTransform} translate(${dx * .5}px,${-a.arcHeight * room.clientHeight / 100}px) scale(1)`, offset: .5},
        {opacity: 0, transform: `${baseTransform} scale(.2)`},
      ], {duration: a.flightMs, delay: index * a.staggerMs, fill: "both"});
    }));
    const b = config.bottle;
    const bottle = document.createElement("img");
    bottle.className = "wizard-smelting-bottle"; bottle.alt = "";
    bottle.style.left = `${b.x}%`; bottle.style.top = `${b.y}%`; bottle.style.height = `${b.height}%`;
    bottle.src = WIZARD_SCENE.bottle.images.closed;
    room.appendChild(bottle); temporary.push(bottle);
    const lift = b.liftPercent * room.clientHeight / 100;
    const lifted = `${baseTransform} translateY(-${lift}px)`;
    await play(bottle, [{transform: baseTransform, opacity: 0}, {transform: lifted, opacity: 1}], {duration: b.liftMs});
    bottle.src = WIZARD_SCENE.bottle.images.open;
    await wait(b.openMs);
    const liquid = config.liquid;
    const stream = effect("wizard-smelting-stream", liquid.from.x, liquid.from.y);
    const lx = (liquid.to.x - liquid.from.x) * room.clientWidth / 100;
    const ly = (liquid.to.y - liquid.from.y) * room.clientHeight / 100;
    stream.style.width = `${liquid.width}cqw`; stream.style.height = `${Math.hypot(lx,ly)}px`;
    stream.style.transform = `rotate(${Math.atan2(-lx,ly)}rad)`;
    await Promise.all([
      play(bottle, [{transform: lifted}, {transform: `${lifted} rotate(${b.tiltDegrees}deg)`}], {duration: b.pourMs}),
      play(stream, [{opacity: 0, clipPath: "inset(0 0 100% 0)"}, {opacity: 1, clipPath: "inset(0 0 0% 0)", offset: .45}, {opacity: 0}], {duration: b.pourMs}),
    ]);
    bottle.src = WIZARD_SCENE.bottle.images.empty;
    await play(bottle, [{opacity: 1}, {opacity: 0}], {duration: b.fadeMs});
    const glow = `drop-shadow(0 0 ${quality.glowPx}px ${quality.color})`;
    const mixing = play(cauldron, [
      {transform: "translateX(0)", filter: glow},
      {transform: `translateX(-${quality.vibrationPx}px)`, filter: glow},
      {transform: `translateX(${quality.vibrationPx}px)`, filter: glow},
      {transform: "translateX(0)", filter: glow},
    ], {duration: quality.mixMs / 5, iterations: 5});
    const particles = Array.from({length: quality.particles}, (_, i) => {
      const particle = effect("wizard-smelting-particle", a.to.x, a.to.y);
      particle.style.width = particle.style.height = `${config.particles.size}cqw`;
      const angle = i * Math.PI * 2 / quality.particles;
      return play(particle, [{opacity: 0, transform: "translate(0,0)"}, {opacity: 1, offset: .2},
        {opacity: 0, transform: `translate(${Math.cos(angle) * config.particles.radius * room.clientWidth / 100}px,${-(config.particles.rise + Math.sin(angle) * 4) * room.clientHeight / 100}px)`}], {duration: quality.mixMs});
    });
    if (quality.flash) {
      const flash = effect("wizard-smelting-flash", a.to.x, a.to.y, config.result.size * 2);
      particles.push(play(flash, [{opacity: 0, transform: "translate(-50%,-50%) scale(.4)"}, {opacity: .65, offset: .4}, {opacity: 0, transform: "translate(-50%,-50%) scale(1.5)"}], {duration: quality.mixMs}));
    }
    await Promise.all([mixing, ...particles]);
    const result = config.result;
    const improved = effect("wizard-smelting-amulet wizard-smelting-result", result.x, result.y, result.size);
    improved.innerHTML = amuletItemVisual(resultId);
    await play(improved, [{opacity: 0, transform: `${baseTransform} scale(.5)`},
      {opacity: 1, transform: `${baseTransform} translateY(-${result.risePercent * room.clientHeight / 100}px) scale(1)`}], {duration: quality.riseMs});
    await showSmeltedAmulet(resultId);
  } catch (error) {
    console.error("Wizard smelting presentation failed", error);
  } finally {
    animations.forEach(animation => animation.cancel());
    temporary.forEach(element => element.remove());
    controls.forEach(([element, disabled]) => { element.disabled = disabled; });
    wizardSmeltingBusy = false;
    dialog.removeAttribute("aria-busy");
    updateWizardUI();
    setWizardAction("fusion");
    document.getElementById("wizard-fusion-item").focus();
  }
  return true;
}
