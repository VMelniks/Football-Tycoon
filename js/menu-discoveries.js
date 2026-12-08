const SECTION_DISCOVERIES = [
  {key: "wizard", button: "open-wizard-btn", unlocked: () => amuletData.wizardUnlocked},
  {key: "jewelry", button: "open-jewelry-btn", unlocked: () => data.lvls.jewelry > 0},
  {key: "school", button: "open-football-school-btn", unlocked: () => data.lvls.footballSchool > 0},
  {key: "weather", button: "open-hydrometcenter-btn", unlocked: () => data.lvls.hydrometcenter > 0},
  {key: "competition", button: "start-competition-btn", unlocked: () => data.lvls.competition > 0},
];
function normalizeSectionVisitData(saved, legacy = {}) {
  return {
    wizard: saved?.wizard === true || legacy.wizardStoryData?.firstVisitSeen === true,
    jewelry: saved?.jewelry === true,
    school: saved?.school === true || Object.values(legacy.footballSchoolData?.skills || {}).some(value => value > 0),
    weather: saved?.weather === true || legacy.hydrometcenterData?.tutorialSeen === true ||
      Object.values(legacy.hydrometcenterData?.customized || {}).some(Boolean) ||
      ["autumn", "snow", "night"].some(key => legacy.hydrometcenterData?.unlocked?.[key] === true),
    competition: saved?.competition === true || Object.values(legacy.almanacData?.competitionPlayed || {}).some(Boolean) ||
      Object.values(legacy.data?.competition?.firstClear || {}).some(value => value === true),
  };
}
// First visits survive ordinary skill resets; visibility still follows the tree.
let sectionVisitData = normalizeSectionVisitData();
function updateSectionBadges() {
  SECTION_DISCOVERIES.forEach(({key, button: id, unlocked}) => {
    const button = document.getElementById(id);
    if (!button) return;
    const wizardStory = key === "wizard" && button.classList.contains("wizard-unvisited");
    button.classList.toggle("menu-section-new", !!unlocked() && (!sectionVisitData[key] || wizardStory));
  });
}
function markSectionVisited(key) {
  if (!Object.hasOwn(sectionVisitData, key)) return;
  sectionVisitData[key] = true;
  updateSectionBadges();
}
document.addEventListener("DOMContentLoaded", updateSectionBadges);
