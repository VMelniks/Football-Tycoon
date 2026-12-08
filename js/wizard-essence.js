// Presentation only: resource exchange belongs exclusively to createMagicEssence().
const WIZARD_ESSENCE_ANIMATION = {
  gemIcon: "💎", // Reuse the game's existing gem symbol (there is no separate gem PNG).
  gems: { count: 5, from: { x: 11, y: 71 }, to: { x: 20, y: 56 }, size: 2.5, flightMs: 520, staggerMs: 135 },
  mix: { durationMs: 600, vibrationPx: 1.5, glowPx: 7 },
  particles: { offsets: [[-3,-4],[2,-6],[-1,-8],[4,-3],[-4,-7]], size: .35, durationMs: 650 },
  bottle: { fillMs: 650, sealMs: 150, riseMs: 800, risePx: 24 },
  message: { x: 25, y: 44, durationMs: 800, risePx: 16 },
};
let wizardEssenceBusy = false;
let wizardPlayerArrivalTime = 0;

async function animateWizardEssenceCreation(amount = 1) {
  if (isWizardBusy()) return false;
  const dialog = document.getElementById("wizard-dialog");
  if (!dialog?.open) return false;
  // Atomic validation/payment happens once, before any visual work.
  wizardEssenceBusy = true;
  let success;
  try { success = createMagicEssence(amount); }
  catch (error) { wizardEssenceBusy = false; updateWizardUI(); throw error; }
  if (!success) { wizardEssenceBusy = false; updateWizardUI(); return false; }

  const controls = [...dialog.querySelectorAll("button, select")].map(element => [element, element.disabled]);
  controls.forEach(([element]) => { element.disabled = true; });
  dialog.setAttribute("aria-busy", "true");
  dialog.querySelectorAll("[data-wizard-panel]").forEach(panel => { panel.hidden = true; });
  const room = document.getElementById("wizard-room");
  const mortar = document.querySelector("#wizard-mortar img");
  const bottle = document.getElementById("wizard-bottle");
  const config = WIZARD_ESSENCE_ANIMATION;
  const animations = [], temporary = [];
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const play = (element, frames, options) => {
    const animation = element.animate(frames, { easing: "ease-in-out", fill: "forwards", ...options });
    animations.push(animation);
    return animation.finished;
  };
  const effect = (className, x, y) => {
    const element = document.createElement("span");
    element.className = className;
    element.style.left = `${x}%`; element.style.top = `${y}%`;
    element.setAttribute("aria-hidden", "true");
    room.appendChild(element); temporary.push(element);
    return element;
  };
  try {
    await wait(Math.max(0, wizardPlayerArrivalTime - performance.now()));
    setWizardBottleState("empty");
    const { gems, mix, particles } = config;
    await Promise.all(Array.from({length: gems.count}, (_, i) => {
      const gem = effect("wizard-flying-gem", gems.to.x, gems.to.y);
      gem.textContent = config.gemIcon;
      gem.style.fontSize = `${gems.size}cqw`;
      const dx = (gems.from.x - gems.to.x) * room.clientWidth / 100;
      const dy = (gems.from.y - gems.to.y) * room.clientHeight / 100;
      return play(gem, [
        { transform: `translate(${dx}px, ${dy}px) scale(.6)`, opacity: 0 },
        { transform: `translate(${dx * .45}px, ${-room.clientHeight * .09}px) scale(1)`, opacity: 1, offset: .5 },
        { transform: "translate(0, 0) scale(.2)", opacity: 0 },
      ], { duration: gems.flightMs, delay: i * gems.staggerMs, fill: "both" });
    }));
    const glow = `drop-shadow(0 0 ${mix.glowPx}px #76cfff99)`;
    const mixing = play(mortar, [
      { transform: "translateX(0)", filter: glow },
      { transform: `translateX(-${mix.vibrationPx}px)`, filter: glow },
      { transform: `translateX(${mix.vibrationPx}px)`, filter: glow },
      { transform: "translateX(0)", filter: glow },
    ], { duration: mix.durationMs / 4, iterations: 4 });
    await Promise.all([mixing, ...particles.offsets.map(([x, y]) => {
      const particle = effect("wizard-magic-particle", gems.to.x, gems.to.y);
      particle.style.width = particle.style.height = `${particles.size}cqw`;
      return play(particle, [{opacity: 0, transform: "translate(0,0)"}, {opacity: 1, offset: .25},
        {opacity: 0, transform: `translate(${x * room.clientWidth / 100}px,${y * room.clientHeight / 100}px)`}], {duration: particles.durationMs});
    })]);
    const filling = bottle.cloneNode();
    filling.removeAttribute("id"); filling.src = WIZARD_SCENE.bottle.images.open; filling.hidden = false;
    room.appendChild(filling); temporary.push(filling);
    await play(filling, [{clipPath: "inset(100% 0 0 0)", opacity: .4}, {clipPath: "inset(0% 0 0 0)", opacity: 1}], {duration: config.bottle.fillMs});
    setWizardBottleState("open"); filling.remove();
    await wait(config.bottle.sealMs);
    setWizardBottleState("closed");
    const message = effect("wizard-essence-message", config.message.x, config.message.y);
    message.textContent = amount === 1 ? "+1 магическая эссенция" : `+${amount} магических эссенций`;
    await Promise.all([
      play(bottle, [{transform: "translate(-50%,-100%)", opacity: 1, filter: glow},
        {transform: `translate(-50%,calc(-100% - ${config.bottle.risePx}px))`, opacity: 0, filter: glow}], {duration: config.bottle.riseMs}),
      play(message, [{opacity: 0, transform: "translate(-50%,0)"}, {opacity: 1, offset: .2},
        {opacity: 0, transform: `translate(-50%,-${config.message.risePx}px)`}], {duration: config.message.durationMs}),
    ]);
  } catch (error) {
    // Payment already succeeded: presentation failure must never retry/refund it.
    console.error("Wizard essence presentation failed", error);
  } finally {
    animations.forEach(animation => animation.cancel());
    temporary.forEach(element => element.remove());
    setWizardBottleState();
    controls.forEach(([element, disabled]) => { element.disabled = disabled; });
    wizardEssenceBusy = false;
    dialog.removeAttribute("aria-busy");
    updateWizardUI();
    setWizardAction("essence");
    document.getElementById("wizard-create-essence").focus();
  }
  return true;
}
