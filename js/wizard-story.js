const WIZARD_STORY = {
  portrait: null, // A future dedicated face portrait can replace the cropped sprite.
  sprite: "match/wizard/Wizard.png",
  roomSprite: "match/wizard/Wizard1.png",
  revealMs: 500, transitionMs: 200, fadeMs: 300, letterMs: 28, giftEssence: 3,
  introduction: "О! Что это у тебя? Неужели магический амулет?\n\nДавненько я не встречал подобных вещиц. Загляни ко мне в гости, когда будет время. Думаю, мне есть чем тебя удивить!",
  firstVisit: "Три одинаковых амулета можно объединить в один более могущественный. Правда, для этого понадобится магическая эссенция.\n\nВот, возьми немного из моих запасов. Считай это подарком в честь знакомства!",
  crystals: "А вот и магические кристаллы! Из них можно приготовить эссенцию. Я как раз достал свою старую ступку. Заглядывай!",
};
function normalizeWizardStoryData(saved, legacySave) {
  const legacyWizard = !saved && !!legacySave && (
    legacySave.amuletData?.wizardUnlocked === true || legacySave.amuletData?.welcomeSeen === true ||
    (legacySave.amuletData?.discoveredTypes?.length || 0) > 0 ||
    Object.values(legacySave.amuletData?.inventory || {}).some(count => count > 0));
  const gemHistory = !saved && !!legacySave && [legacySave.data?.gems,
    legacySave.matchHistory?.total?.gems, legacySave.matchHistory?.records?.gems,
    legacySave.matchHistory?.last?.gems].some(value => Number(value) > 0);
  const gemReceived = saved?.gemReceived === true || gemHistory;
  return {
    introductionSeen: saved?.introductionSeen === true || legacyWizard,
    firstVisitSeen: saved?.firstVisitSeen === true || legacyWizard,
    giftGranted: saved?.giftGranted === true || legacyWizard,
    gemReceived,
    essenceUnlocked: saved?.essenceUnlocked === true || gemReceived || legacyWizard,
    essenceNoticeSeen: saved?.essenceNoticeSeen === true || legacyWizard,
    smeltingUnlocked: saved?.smeltingUnlocked === true || legacyWizard,
  };
}
let wizardStoryData = normalizeWizardStoryData();
let wizardStoryActive = false;
let wizardStoryScheduled = false;

function recordWizardGemReceipt(amount) {
  if (!(Number(amount) > 0)) return;
  wizardStoryData.gemReceived = true;
  wizardStoryData.essenceUnlocked = true;
  if (typeof checkWizardRebirthUnlocks === "function") checkWizardRebirthUnlocks();
  updateWizardStoryUI();
  scheduleWizardStory();
}
function hasPendingWizardStory() {
  return wizardStoryActive || (typeof queuedStoryDialogues !== "undefined" && queuedStoryDialogues > 0) || (amuletData.wizardUnlocked && (!wizardStoryData.introductionSeen ||
    (wizardStoryData.gemReceived && !wizardStoryData.essenceNoticeSeen) ||
    (typeof wizardRebirthData !== "undefined" && wizardRebirthData.unlocked && !wizardRebirthData.invitationSeen) ||
    (typeof hasPendingWizardHexInvitation === "function" && hasPendingWizardHexInvitation())));
}
function wizardStoryAllowsAction(action) {
  if (action === "hex") return amuletData.hexQuest.explanationSeen && !amuletData.hexQuest.crafted;
  if (action === "rebirth") return typeof wizardRebirthData !== "undefined" && wizardRebirthData.trainingSeen;
  if (action === "fusion") return wizardStoryData.smeltingUnlocked;
  if (action === "essence" || action === "ingredients") return wizardStoryData.essenceUnlocked;
  return true;
}
function updateWizardStoryUI() {
  const button = document.getElementById("open-wizard-btn");
  button?.classList.toggle("wizard-unvisited", amuletData.wizardUnlocked && (!wizardStoryData.firstVisitSeen ||
    (typeof wizardRebirthData !== "undefined" && wizardRebirthData.invitationSeen && !wizardRebirthData.trainingSeen) ||
    (amuletData.hexQuest.invitationSeen && !amuletData.hexQuest.explanationSeen)));
  if (typeof updateWizardRebirthUI === "function") updateWizardRebirthUI();
  if (typeof updateSectionBadges === "function") updateSectionBadges();
  const mortar = document.getElementById("wizard-mortar");
  if (mortar) mortar.hidden = !wizardStoryData.essenceUnlocked;
  document.querySelectorAll?.('[data-wizard-action="essence"]').forEach(element => {
    if (element.id === "wizard-mortar") return;
    element.classList.toggle("wizard-feature-locked", !wizardStoryData.essenceUnlocked);
    element.setAttribute("aria-hidden", String(!wizardStoryData.essenceUnlocked));
  });
  document.querySelectorAll?.('[data-wizard-action="fusion"]').forEach(element => {
    element.disabled = !wizardStoryData.smeltingUnlocked;
  });
}
function canShowWizardMenuStory() {
  return document.getElementById("menu-screen")?.classList.contains("active") &&
    !document.getElementById("boot-screen")?.classList.contains("active") &&
    !document.getElementById("custom-screen")?.classList.contains("active") &&
    !document.querySelector('dialog[open], .game-message-overlay') &&
    !["summary-overlay", "competition-summary-overlay", "competition-menu-overlay", "jewelry-menu-overlay"].some(id =>
      document.getElementById(id)?.style.display === "flex") &&
    !isAmuletDiscoveryOpen();
}
function scheduleWizardStory() {
  if (wizardStoryScheduled || wizardStoryActive) return;
  wizardStoryScheduled = true;
  requestAnimationFrame(async () => {
    wizardStoryScheduled = false;
    if (!hasPendingWizardStory() || !canShowWizardMenuStory()) return;
    if (typeof hideAlmanacNotice === "function") hideAlmanacNotice();
    if (!wizardStoryData.introductionSeen) {
      await showWizardStoryDialogue(WIZARD_STORY.introduction, true);
      wizardStoryData.introductionSeen = true;
      amuletData.welcomeSeen = true;
    } else if (wizardStoryData.gemReceived && !wizardStoryData.essenceNoticeSeen) {
      await showWizardStoryDialogue(WIZARD_STORY.crystals);
      wizardStoryData.essenceNoticeSeen = true;
    } else if (typeof wizardRebirthData !== "undefined" && wizardRebirthData.unlocked && !wizardRebirthData.invitationSeen) {
      await showWizardStoryDialogue(WIZARD_REBIRTH_DIALOGUES[wizardRebirthData.reason]);
      wizardRebirthData.invitationSeen = true;
    } else if (typeof hasPendingWizardHexInvitation === "function" && hasPendingWizardHexInvitation()) {
      await showWizardStoryDialogue(WIZARD_HEX_DIALOGUES.invitation);
      amuletData.hexQuest.invitationSeen = true;
    }
    updateWizardUI();
    scheduleWizardStory();
    if (typeof scheduleAlmanacNotice === "function") scheduleAlmanacNotice();
  });
}
function claimWizardFirstVisitGift() {
  if (wizardStoryData.giftGranted) return false;
  const total = amuletData.essence + WIZARD_STORY.giftEssence;
  if (!Number.isSafeInteger(total)) return false;
  // Mark receipt with the inventory change, never at the start of a dialogue.
  amuletData.essence = total;
  wizardStoryData.giftGranted = true;
  wizardStoryData.firstVisitSeen = true;
  wizardStoryData.smeltingUnlocked = true;
  return true;
}
async function beginWizardFirstVisit() {
  updateWizardStoryUI();
  if (wizardStoryActive) return;
  if (!wizardStoryData.firstVisitSeen) {
    await showWizardStoryDialogue(WIZARD_STORY.firstVisit, false, true);
    claimWizardFirstVisitGift();
    updateWizardUI();
  }
  if (typeof beginWizardRebirthTraining === "function") await beginWizardRebirthTraining();
  if (typeof beginWizardHexTraining === "function") await beginWizardHexTraining();
}
// All characters and multi-page lessons share this FIFO and the same renderer.
let storyDialogueQueue = Promise.resolve();
let queuedStoryDialogues = 0;
function showWizardStoryDialogue(text, introduction = false, gift = false, options = {}) {
  queuedStoryDialogues++;
  wizardStoryActive = true;
  hideStoryBubble();
  const job = storyDialogueQueue.then(async () => {
    const pages = Array.isArray(text) ? text : [text];
    let answer = true;
    for (let index = 0; index < pages.length; index++) {
      options.onPage?.(index);
      answer = await renderStoryDialogue(pages[index], introduction && index === 0, gift, options);
    }
    return answer;
  });
  storyDialogueQueue = job.catch(error => console.error("Story dialogue failed", error));
  return job.finally(() => {
    queuedStoryDialogues--;
    wizardStoryActive = queuedStoryDialogues > 0;
  });
}
function persistStoryProgress() {
  if (typeof saveGame === "function") saveGame(false);
}
let storyBubbleTimer = null;
function hideStoryBubble() {
  clearTimeout(storyBubbleTimer);
  document.getElementById("story-bubble")?.remove();
}
function showStoryBubble(anchor, text) {
  if (!anchor?.getBoundingClientRect || wizardStoryActive || queuedStoryDialogues > 0) return;
  hideStoryBubble();
  const bubble = document.createElement("aside");
  bubble.id = "story-bubble"; bubble.className = "story-bubble"; bubble.setAttribute("role", "status");
  bubble.textContent = text;
  (anchor.closest("dialog") || document.body).appendChild(bubble);
  const rect = anchor.getBoundingClientRect(), box = bubble.getBoundingClientRect();
  bubble.style.left = `${Math.max(8, Math.min(rect.left + rect.width / 2 - box.width / 2, innerWidth - box.width - 8))}px`;
  bubble.style.top = `${Math.max(8, Math.min(rect.top - box.height - 10, innerHeight - box.height - 8))}px`;
  storyBubbleTimer = setTimeout(hideStoryBubble, GAME_DIALOGUES.bubbleMs);
}
function renderStoryDialogue(text, introduction = false, gift = false, options = {}) {
  const dialog = document.getElementById("wizard-story-dialog");
  if (typeof hideAlmanacNotice === "function") hideAlmanacNotice();
  wizardStoryActive = true;
  wizardWelcomeVisible = true;
  dialog.setAttribute("aria-label", options.name || "Волшебник");
  dialog.querySelector(".wizard-story-dialogue h2").textContent = options.name || "ВОЛШЕБНИК";
  const choices = document.getElementById("wizard-story-choices");
  choices.innerHTML = (options.choices || []).map((choice,index) => `<button type="button" data-story-choice="${index}">${choice.label}</button>`).join("");
  choices.hidden = true;
  const paragraph = document.getElementById("wizard-story-text");
  const hint = document.getElementById("wizard-story-next");
  const image = document.getElementById("wizard-story-image");
  image.alt = options.name || "Волшебник";
  image.src = options.image || (introduction ? (WIZARD_STORY.portrait || WIZARD_STORY.sprite) : WIZARD_STORY.roomSprite);
  dialog.classList.toggle("wizard-story-introduction", introduction);
  dialog.classList.toggle("wizard-story-portrait", introduction && !WIZARD_STORY.portrait);
  dialog.classList.remove("wizard-story-ready", "wizard-story-leaving");
  dialog.style.setProperty("--wizard-face-duration", `${WIZARD_STORY.revealMs}ms`);
  dialog.style.setProperty("--wizard-dialogue-duration", `${WIZARD_STORY.transitionMs}ms`);
  dialog.classList.toggle("wizard-story-with-gift", gift);
  const giftDisplay = document.getElementById("wizard-story-gift");
  giftDisplay.hidden = !gift;
  giftDisplay.style.visibility = "hidden";
  giftDisplay.setAttribute("aria-hidden", "true");
  if (gift) giftDisplay.innerHTML = `<span>Подарок</span><div>${Array.from({length: WIZARD_STORY.giftEssence}, () => `<img src="${WIZARD_SCENE.bottle.images.closed}" alt="Магическая эссенция">`).join("")}</div>`;
  paragraph.textContent = "";
  hint.textContent = "Нажмите, чтобы продолжить";
  hint.hidden = !!options.choices;
  hint.style.visibility = "hidden";
  hint.disabled = true;
  dialog.showModal();
  return new Promise(resolve => {
    let typing = null, position = 0, ready = false, leaving = false;
    const giftPhrase = "Вот, возьми немного из моих запасов.";
    const giftAt = text.includes(giftPhrase) ? text.indexOf(giftPhrase) + giftPhrase.length : text.length;
    const renderProgress = () => {
      paragraph.textContent = text.slice(0, position);
      const giftVisible = gift && position >= giftAt;
      giftDisplay.style.visibility = giftVisible ? "visible" : "hidden";
      giftDisplay.setAttribute("aria-hidden", String(!giftVisible));
      const wasHidden = choices.hidden;
      choices.hidden = !options.choices || position < text.length;
      if (wasHidden && !choices.hidden) choices.firstElementChild?.focus({preventScroll: true});
      hint.hidden = !!options.choices;
      hint.style.visibility = position >= text.length ? "visible" : "hidden";
      hint.disabled = position < text.length;
    };
    const startTyping = () => {
      ready = true;
      dialog.classList.add("wizard-story-ready");
      hint.textContent = "Нажмите, чтобы продолжить";
      typing = setInterval(() => {
        position++;
        renderProgress();
        if (position >= text.length) clearInterval(typing);
      }, WIZARD_STORY.letterMs);
    };
    const transition = setTimeout(() => {
      image.src = options.image || WIZARD_STORY.roomSprite;
      dialog.classList.remove("wizard-story-portrait");
      startTyping();
    }, introduction ? WIZARD_STORY.revealMs : 0);
    const advance = event => {
      if (!ready || leaving) return;
      if (position < text.length) {
        clearInterval(typing); position = text.length; renderProgress(); return;
      }
      const choice = event?.target?.closest?.("[data-story-choice]");
      if (options.choices && !choice) return;
      const answer = options.choices ? options.choices[Number(choice.dataset.storyChoice)].value : true;
      leaving = true;
      clearInterval(typing); clearTimeout(transition);
      dialog.classList.add("wizard-story-leaving");
      setTimeout(() => {
        dialog.close(); dialog.removeEventListener("click", advance);
        dialog.removeEventListener("keydown", keydown);
        wizardStoryActive = false; wizardWelcomeVisible = false;
        resolve(answer);
      }, WIZARD_STORY.fadeMs);
    };
    const keydown = event => {
      if (["Enter", " ", "Escape"].includes(event.key)) {
        event.preventDefault();
        if (options.choices && event.key === "Escape" && position >= text.length)
          advance({target: choices.lastElementChild});
        else advance(event);
      }
    };
    dialog.addEventListener("click", advance);
    dialog.addEventListener("keydown", keydown);
  });
}
document.addEventListener("DOMContentLoaded", () => {
  document.body.insertAdjacentHTML("beforeend", `<dialog id="wizard-story-dialog" aria-label="Волшебник">
    <div class="wizard-story-flash" aria-hidden="true"></div>
    <div class="wizard-story-character"><img id="wizard-story-image" alt="Волшебник" draggable="false"></div>
    <div class="wizard-story-dialogue"><h2>ВОЛШЕБНИК</h2><p id="wizard-story-text"></p><div id="wizard-story-gift" hidden></div><div class="story-dialogue-controls"><button id="wizard-story-next" type="button"></button><div id="wizard-story-choices" hidden></div></div></div>
  </dialog>`);
  document.getElementById("wizard-story-dialog").addEventListener("cancel", event => event.preventDefault());
  document.addEventListener("close", hideStoryBubble, true);
  if (typeof window !== "undefined") window.addEventListener("resize", hideStoryBubble);
  document.addEventListener("close", scheduleWizardStory, true);
  new MutationObserver(scheduleWizardStory).observe(document.body, {childList: true});
  updateWizardStoryUI();
});
