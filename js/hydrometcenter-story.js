let hydrometcenterTutorialRunning = false;
function getHydrometcenterRemarks() {
  return GAME_DIALOGUES.hydrometcenter.remarks.filter(line => !line.weather ||
    (typeof almanacData !== "undefined" && almanacData.discovered[line.weather] && almanacData.viewed[line.weather]));
}
async function beginHydrometcenterTutorial() {
  if (hydrometcenterData.tutorialSeen || hydrometcenterTutorialRunning) return false;
  const dialog = document.getElementById("hydrometcenter-dialog");
  if (!dialog?.open) return false;
  hydrometcenterTutorialRunning = true;
  try {
    const image = document.getElementById("hydrometcenter-presenter-image").getAttribute("src");
    await showWizardStoryDialogue(GAME_DIALOGUES.hydrometcenter.tutorial, false, false, {
      name: GAME_DIALOGUES.hydrometcenter.name, image,
      onPage(index) {
        dialog.querySelectorAll(".hydrometcenter-sector, .hydrometcenter-sun").forEach(element =>
          element.classList.toggle("story-tutorial-highlight", index === 1));
      },
    });
    hydrometcenterData.tutorialSeen = true;
    persistStoryProgress();
    return true;
  } finally {
    dialog.querySelectorAll(".story-tutorial-highlight").forEach(element => element.classList.remove("story-tutorial-highlight"));
    hydrometcenterTutorialRunning = false;
  }
}
function speakHydrometcenterPresenter() {
  if (!hydrometcenterData.tutorialSeen || hydrometcenterTutorialRunning) return;
  const pool = getHydrometcenterRemarks();
  if (pool.length) showStoryBubble(document.getElementById("hydrometcenter-presenter-button"),
    pool[Math.floor(Math.random() * pool.length)].text);
}
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("hydrometcenter-presenter-button").addEventListener("click", speakHydrometcenterPresenter);
});
