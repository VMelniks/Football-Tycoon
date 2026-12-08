// Content is separate from discovery and navigation so further sections can be added.
const ALMANAC_WEATHER = [
  { key: "normal", name: "Лето", icon: "☀️", bonus: "Отсутствует.", player: "Без изменений.", friend: "Без изменений.", penalties: "Отсутствуют." },
  { key: "rain", name: "Дождь", icon: "🌧️", bonus: "Отсутствует.", player: "Множитель обычного крита ×2.", friend: "Скорость ударов ×2.", penalties: "15% шанс промаха игрока." },
  { key: "autumn", name: "Осень", icon: "🍂", bonus: "Все мячи золотые.", player: "Без изменений.", friend: "Без изменений.", penalties: "Не появляются другие объекты." },
  { key: "snow", name: "Зима", icon: "❄️", bonus: "+0,5 с к жизни мячей.", player: "100% шанс обычного крита.", friend: "Без изменений.", penalties: "+0,2 с к интервалу Reflex и Speed Demon." },
  { key: "night", name: "Ночь", icon: "🌙", bonus: "×2 шанс появления дополнительных объектов.", player: "Без изменений.", friend: "Сила ×2, 100% шанс крита, скорость ударов ×2.", penalties: "Нет зрителей, фанатов, VIP и Удара на технику." },
];
const ALMANAC_COMPETITIONS = [
  { key: "spain", name: "Испания", features: "Ricito отвечает контратаками.", bonuses: "Нет особых бонусов.", penalties: "16% шанс контратаки: ваш удар не приносит очков, а соперник получает удвоенную силу этого удара." },
  { key: "england", name: "Англия", features: "Jimmy может ускоряться на 1 секунду.", bonuses: "Нет особых бонусов.", penalties: "Во время ускорения соперник бьёт вдвое чаще." },
  { key: "netherlands", name: "Нидерланды", features: "Pitbull отнимает 200 очков каждые 0,75 с. С шансом 1% укус отнимает 1000 очков.", bonuses: "Нет особых бонусов.", penalties: "Награда и Личная награда рассчитываются от оставшегося итогового счёта." },
  { key: "germany", name: "Германия", features: "При отставании от вас на 500 очков Hans может усилиться на 2 секунды.", bonuses: "Нет особых бонусов.", penalties: "Во время усиления сила и скорость ударов соперника ×2." },
  { key: "cameroon", name: "Камерун", features: "Sam использует когти и рёв.", bonuses: "Нет особых бонусов.", penalties: "Когти отнимают до 1100 очков за 2 с. Рёв на 3 с даёт 25% промаха игрока и замедляет Reflex, Speed Demon и собаку вдвое." },
  { key: "norway", name: "Норвегия", features: "Alfinssen может заключить игрока в ледяную тюрьму.", bonuses: "Друг продолжает приносить XP даже в ледяной тюрьме.", penalties: "Удары игрока заблокированы, пока вы не нажмёте на лёд 10 раз." },
  { key: "italy", name: "Италия", features: "Difensoni защищается стеной.", bonuses: "Нет особых бонусов.", penalties: "80% шанс заблокировать удар игрока. Криты соперника ×50." },
  { key: "brazil", name: "Бразилия", features: "Ronny может устроить карнавал на 3 секунды.", bonuses: "Карнавал создаёт дополнительные особые мячи с XP, монетами и гемами.", penalties: "Карнавальные мячи исчезают через 0,75 с." },
  { key: "france", name: "Франция", features: "Когда Zizou проигрывает, он может выполнить «Марсельский разворот».", bonuses: "Нет особых бонусов.", penalties: "Меняет ваш прирост очков за последние 3 с со своим, если вы за это время заработали больше него." },
  { key: "space", name: "Космос", features: "Инопланетянин наносит быстрые удары по 1 очку — 500 в секунду.", bonuses: "Нет особых бонусов.", penalties: "Каждые 3 с свободное НЛО выбирает одно действие: обстрел на 4 с (−500 очков/с) или похищение друга до конца матча. Одновременно они не происходят." },
  { key: "unknown", name: "Неопознанная местность", features: "Безграничная сила: после каждого удара сила следующего удваивается.", bonuses: "Нет особых бонусов.", penalties: "Нет особых штрафов." },
];
const ALMANAC_SECTIONS = [
  { id: "weather", name: "Погода", render: renderAlmanacWeather },
  { id: "competition", name: "Соревнования", render: renderAlmanacCompetitions },
];

function normalizeAlmanacData(saved, history, legacyWeather, savedGameData) {
  const discovered = {};
  const viewed = {};
  const valid = (key) => ALMANAC_WEATHER.some((entry) => entry.key === key);
  ALMANAC_WEATHER.forEach(({ key }) => {
    if (saved?.discovered?.[key] === true) discovered[key] = true;
  });
  // registerMatchResults records normal matches only. Totals prove a match,
  // but cannot prove any particular weather without explicit metadata.
  const normalHistory = history?.last?.mode !== "competition" &&
    (Number(history?.last?.timeMs) > 0 || Number(history?.total?.timeMs) > 0);
  const explicitWeather = history?.last?.mode !== "competition" && Number(history?.last?.timeMs) > 0
    ? history.last.weather : null;
  if (valid(explicitWeather)) discovered[explicitWeather] = true;
  if (normalHistory && valid(legacyWeather)) discovered[legacyWeather] = true;
  ALMANAC_WEATHER.forEach(({ key }) => {
    if (discovered[key] && saved?.viewed?.[key] === true) viewed[key] = true;
  });
  const competitionPlayed = {};
  const competitionViewed = {};
  const competitionWon = {};
  ALMANAC_COMPETITIONS.forEach(({ key }) => {
    // A selected or unlocked country does not prove a completed match.
    const won = saved?.competitionWon?.[key] === true || savedGameData?.competition?.firstClear?.[key] === true;
    if (won) competitionWon[key] = true;
    if (won || saved?.competitionPlayed?.[key] === true) competitionPlayed[key] = true;
    if (competitionPlayed[key] && saved?.competitionViewed?.[key] === true) competitionViewed[key] = true;
  });
  return {
    unlocked: saved?.unlocked === true || normalHistory || Object.keys(discovered).length > 0,
    visited: saved?.visited === true,
    discovered, viewed,
    unlockNoticeSeen: saved?.unlockNoticeSeen === true,
    competitionUnlocked: saved?.competitionUnlocked === true || (savedGameData?.lvls?.competition || 0) > 0 || Object.keys(competitionPlayed).length > 0,
    competitionPlayed, competitionViewed, competitionWon,
  };
}
let almanacData = normalizeAlmanacData();
let almanacSelectedWeather = null;
let almanacSelectedSection = "weather";
let almanacSelectedCompetition = null;
let almanacNoticeScheduled = false;

function recordAlmanacMatch(mode, weather) {
  if (mode !== "normal" || !ALMANAC_WEATHER.some((entry) => entry.key === weather)) return false;
  const isNew = !almanacData.discovered[weather];
  almanacData.unlocked = true;
  almanacData.discovered[weather] = true;
  updateAlmanacMenu();
  return isNew;
}
function hasUnreadAlmanac() {
  return almanacData.unlocked && (!almanacData.visited ||
    ALMANAC_WEATHER.some(({ key }) => almanacData.discovered[key] && !almanacData.viewed[key]) ||
    ALMANAC_COMPETITIONS.some(({ key }) => almanacData.competitionPlayed[key] && !almanacData.competitionViewed[key]));
}
function syncAlmanacCompetitions() {
  if (typeof data === "undefined") return;
  if ((data.lvls?.competition || 0) > 0) almanacData.competitionUnlocked = true;
  ALMANAC_COMPETITIONS.forEach(({ key }) => {
    if (data.competition?.firstClear?.[key] === true) {
      almanacData.competitionUnlocked = true;
      almanacData.competitionPlayed[key] = true;
      almanacData.competitionWon[key] = true;
    }
  });
}
function isAlmanacCompetitionAvailable(key) {
  return almanacData.competitionUnlocked && (almanacData.competitionPlayed[key] === true ||
    (typeof data !== "undefined" && data.competition?.unlocked?.[key] === true));
}
function recordAlmanacCompetition(key, won) {
  if (!ALMANAC_COMPETITIONS.some((entry) => entry.key === key)) return false;
  const isNew = !almanacData.competitionPlayed[key];
  almanacData.competitionUnlocked = true;
  almanacData.competitionPlayed[key] = true;
  if (won === true) almanacData.competitionWon[key] = true;
  updateAlmanacMenu();
  return isNew;
}
function updateAlmanacSections() {
  const tab = document.querySelector?.('[data-almanac-section="competition"]');
  if (tab) tab.hidden = !almanacData.competitionUnlocked;
  document.querySelectorAll?.('[data-almanac-section]').forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.almanacSection === almanacSelectedSection));
  });
}
function hideAlmanacNotice() {
  const notice = document.getElementById("almanac-notice");
  if (notice) notice.hidden = true;
}
function positionAlmanacNotice() {
  const notice = document.getElementById("almanac-notice");
  const button = document.getElementById("open-almanac-btn");
  if (!notice || notice.hidden || !button?.getBoundingClientRect) return;
  const rect = button.getBoundingClientRect(), edge = 10, gap = 12;
  const beside = rect.left - gap - edge >= 220;
  const width = Math.min(460, beside ? rect.left - gap - edge : innerWidth - edge * 2);
  notice.style.width = `${width}px`;
  const height = notice.getBoundingClientRect().height;
  const left = beside ? rect.left - gap - width : Math.max(edge, Math.min(rect.right - width, innerWidth - width - edge));
  const top = beside ? rect.top + (rect.height - height) / 2 : rect.bottom + gap;
  notice.style.left = `${left}px`;
  notice.style.top = `${Math.max(edge, Math.min(top, innerHeight - height - edge))}px`;
  notice.dataset.placement = beside ? "left" : "below";
}
function scheduleAlmanacNotice() {
  if (typeof hasPendingWizardStory === "function" && hasPendingWizardStory()) return;
  if (almanacNoticeScheduled || !almanacData.unlocked || almanacData.unlockNoticeSeen) return;
  almanacNoticeScheduled = true;
  requestAnimationFrame(() => {
    almanacNoticeScheduled = false;
    const notice = document.getElementById("almanac-notice");
    if (typeof hasPendingWizardStory === "function" && hasPendingWizardStory()) return;
    if (!notice || !almanacData.unlocked || almanacData.unlockNoticeSeen) return;
    if (!document.getElementById("menu-screen")?.classList.contains("active") ||
        document.getElementById("boot-screen")?.classList.contains("active") ||
        document.getElementById("custom-screen")?.classList.contains("active") ||
        document.querySelector("dialog[open], .game-message-overlay") ||
        document.getElementById("summary-overlay")?.style.display === "flex" ||
        (typeof isAmuletDiscoveryOpen === "function" && isAmuletDiscoveryOpen())) return;
    notice.hidden = false;
    positionAlmanacNotice();
    almanacData.unlockNoticeSeen = true;
  });
}
function updateAlmanacMenu() {
  syncAlmanacCompetitions();
  updateAlmanacSections();
  const button = document.getElementById("open-almanac-btn");
  if (button) {
    button.hidden = !almanacData.unlocked;
    button.disabled = !almanacData.unlocked;
    button.classList.toggle("almanac-unread", hasUnreadAlmanac());
    button.title = almanacData.unlocked ? (hasUnreadAlmanac() ? "Альманах: новые записи" : "Альманах")
      : "Альманах откроется после первого обычного матча";
  }
  scheduleAlmanacNotice();
  positionAlmanacNotice();
}
function renderAlmanacDropCard(weather, rarity, chance) {
  const type = AMULET_CONFIG.types.find((item) => item.weather === weather && item.rarity === rarity);
  const discovered = typeof amuletData !== "undefined" && amuletData.discoveredTypes.includes(type.id);
  const icon = discovered ? amuletItemVisual(`${type.id}_small`) : '<span class="almanac-unknown-icon" aria-hidden="true">?</span>';
  return `<div class="almanac-drop-card"><b>${rarity === "standard" ? "Обычный предмет" : "Редкий предмет"} — ${chance}</b><div class="almanac-drop-icon">${icon}</div><span class="almanac-drop-name">${discovered ? type.name : "???"}</span></div>`;
}
function renderAlmanacWeather() {
  const list = document.getElementById("almanac-weather-list");
  const content = document.getElementById("almanac-weather-content");
  if (!list || !content) return;
  const label = document.getElementById("almanac-progress-label");
  if (label) label.textContent = "Открыто погодных условий:";
  list.setAttribute?.("aria-label", "Погодные условия");
  document.getElementById("almanac-weather-count").textContent = `${Object.keys(almanacData.discovered).length}/5`;
  list.innerHTML = ALMANAC_WEATHER.map((entry) => almanacData.discovered[entry.key]
    ? `<button type="button" data-almanac-weather="${entry.key}" aria-pressed="${almanacSelectedWeather === entry.key}"><span>${entry.icon} ${entry.name}</span>${!almanacData.viewed[entry.key] ? '<small>Новое</small>' : ""}</button>`
    : '<button type="button" disabled aria-label="Неоткрытая запись"><span>🔒 ???</span></button>').join("");
  const entry = ALMANAC_WEATHER.find(({ key }) => key === almanacSelectedWeather && almanacData.discovered[key]);
  if (!entry) {
    content.innerHTML = '<p class="almanac-empty">Завершайте обычные матчи, чтобы открывать записи о погоде. Подтверждённые погодные записи пока отсутствуют.</p>';
    return;
  }
  content.innerHTML = `<div class="almanac-visual"><img class="almanac-weather-image" src="${NORMAL_FIELD_TYPES[entry.key].bg}" alt="${entry.name}" draggable="false"><section class="almanac-drop-panel" aria-label="Шансы выпадения предметов"><p class="almanac-note">Базовые шансы выпадения</p><div class="almanac-drop-cards">${renderAlmanacDropCard(entry.key, "standard", "1%")}${renderAlmanacDropCard(entry.key, "rare", "0,01%")}</div></section></div><article class="almanac-description"><h2>${entry.icon} ${entry.name}</h2><dl>${[
    ["Бонус погоды", entry.bonus], ["Бонус игрока", entry.player], ["Бонус друга", entry.friend], ["Штрафы", entry.penalties],
  ].map(([title, text]) => `<dt>${title}</dt><dd>${text}</dd>`).join("")}</dl></article>`;
}
function viewAlmanacWeather(key) {
  if (!almanacData.unlocked || !almanacData.discovered[key]) return false;
  almanacSelectedWeather = key;
  almanacSelectedSection = "weather";
  almanacData.viewed[key] = true;
  renderAlmanacWeather();
  updateAlmanacMenu();
  return true;
}
function renderAlmanacCompetitions() {
  const list = document.getElementById("almanac-weather-list");
  const content = document.getElementById("almanac-weather-content");
  if (!list || !content) return;
  const label = document.getElementById("almanac-progress-label");
  if (label) label.textContent = "Изучено соревнований:";
  document.getElementById("almanac-weather-count").textContent = `${Object.keys(almanacData.competitionPlayed).length}/${ALMANAC_COMPETITIONS.length}`;
  list.setAttribute?.("aria-label", "Соревнования");
  list.innerHTML = ALMANAC_COMPETITIONS.map((entry) => {
    if (!isAlmanacCompetitionAvailable(entry.key)) return '<button type="button" disabled aria-label="Недоступное соревнование"><span>🔒 ???</span></button>';
    const level = competitionLevels.find((item) => item.key === entry.key);
    const won = almanacData.competitionWon[entry.key];
    const isNew = almanacData.competitionPlayed[entry.key] && !almanacData.competitionViewed[entry.key];
    return `<button type="button" data-almanac-competition="${entry.key}" aria-pressed="${almanacSelectedCompetition === entry.key}"><span class="almanac-country-label"><img src="${level.flag}" alt=""><span>${entry.name}</span></span>${won ? '<span class="almanac-win-check" aria-label="Победа">✓</span>' : ""}${isNew ? '<small>Новое</small>' : ""}</button>`;
  }).join("");
  const entry = ALMANAC_COMPETITIONS.find((item) => item.key === almanacSelectedCompetition && isAlmanacCompetitionAvailable(item.key));
  if (!entry) {
    content.innerHTML = '<p class="almanac-empty">Выберите доступное соревнование.</p>';
    return;
  }
  const level = competitionLevels.find((item) => item.key === entry.key);
  const played = almanacData.competitionPlayed[entry.key] === true;
  const reward = COMPETITION_FIRST_CLEAR_REWARDS[entry.key];
  content.innerHTML = `<div class="almanac-visual"><img class="almanac-weather-image" src="${level.bg}" alt="${entry.name}" draggable="false"><section class="almanac-competition-rewards"><p class="almanac-win-condition"><b>Для победы</b><span>${played ? "Наберите больше очков, чем соперник. Ничья не считается победой." : "Пока неизвестно"}</span></p><div class="almanac-competition-prizes"><p>Награда за первую победу</p><div><span>🟡 ${played ? reward.coins : "???"}</span><span>💎 ${played ? reward.gems : "???"}</span></div></div></section></div><article class="almanac-description"><h2 class="almanac-competition-name"><img src="${level.flag}" alt=""> ${entry.name}${almanacData.competitionWon[entry.key] ? ' <span class="almanac-win-check" aria-label="Победа">✓</span>' : ""}</h2>${played ? `<dl>${[
    ["Особенности соревнования", entry.features], ["Бонусы", entry.bonuses], ["Штрафы", entry.penalties],
  ].map(([title, text]) => `<dt>${title}</dt><dd>${text}</dd>`).join("")}</dl><p class="almanac-note">Стартовое время — 18 с. Погодные бонусы отключены. Амулеты действуют.</p>` : '<p class="almanac-unknown-description">Пока неизвестно</p><p class="almanac-note">Сыграйте первый матч в этом соревновании, чтобы узнать его особенности</p>'}</article>`;
}
function viewAlmanacCompetition(key) {
  if (!almanacData.unlocked || !isAlmanacCompetitionAvailable(key)) return false;
  almanacSelectedSection = "competition";
  almanacSelectedCompetition = key;
  if (almanacData.competitionPlayed[key]) almanacData.competitionViewed[key] = true;
  renderAlmanacCompetitions();
  updateAlmanacMenu();
  return true;
}
function selectAlmanacSection(id) {
  if (!almanacData.unlocked) return false;
  if (id === "competition") {
    if (!almanacData.competitionUnlocked) return false;
    const first = ALMANAC_COMPETITIONS.find(({ key }) => almanacData.competitionPlayed[key] && !almanacData.competitionViewed[key]) ||
      ALMANAC_COMPETITIONS.find(({ key }) => key === almanacSelectedCompetition && isAlmanacCompetitionAvailable(key)) ||
      ALMANAC_COMPETITIONS.find(({ key }) => isAlmanacCompetitionAvailable(key));
    almanacSelectedSection = id;
    if (first) viewAlmanacCompetition(first.key);
    else renderAlmanacCompetitions();
  } else if (id === "weather") {
    almanacSelectedSection = id;
    const first = ALMANAC_WEATHER.find(({ key }) => key === almanacSelectedWeather && almanacData.discovered[key]) ||
      ALMANAC_WEATHER.find(({ key }) => almanacData.discovered[key]);
    if (first) viewAlmanacWeather(first.key);
    else renderAlmanacWeather();
  } else return false;
  document.getElementById("almanac-weather-list").scrollTop = 0;
  document.getElementById("almanac-weather-content").scrollTop = 0;
  updateAlmanacSections();
  return true;
}
function openAlmanacMenu() {
  if (!almanacData.unlocked) return;
  almanacData.visited = true;
  almanacData.unlockNoticeSeen = true;
  hideAlmanacNotice();
  almanacSelectedSection = "weather";
  const first = ALMANAC_WEATHER.find(({ key }) => almanacData.discovered[key] && !almanacData.viewed[key]) ||
    ALMANAC_WEATHER.find(({ key }) => almanacData.discovered[key]);
  if (first) viewAlmanacWeather(first.key);
  else { almanacSelectedWeather = null; renderAlmanacWeather(); updateAlmanacMenu(); }
  const dialog = document.getElementById("almanac-dialog");
  if (!dialog.open) dialog.showModal();
}
function initAlmanac() {
  document.body.insertAdjacentHTML("beforeend", `<dialog id="almanac-dialog" aria-labelledby="almanac-title">
    <header><h1 id="almanac-title">АЛЬМАНАХ</h1><button id="close-almanac-btn" type="button">НАЗАД</button></header>
    <nav class="almanac-sections" aria-label="Разделы Альманаха">${ALMANAC_SECTIONS.map((section) => `<button type="button" data-almanac-section="${section.id}" aria-pressed="${section.id === "weather"}" ${section.id === "competition" ? "hidden" : ""}>${section.name}</button>`).join("")}</nav>
    <p class="almanac-progress"><span id="almanac-progress-label">Открыто погодных условий:</span> <b id="almanac-weather-count">0/5</b></p>
    <div class="almanac-weather-layout"><nav id="almanac-weather-list" aria-label="Погодные условия"></nav><div id="almanac-weather-content"></div></div>
  </dialog>
  <aside id="almanac-notice" role="status" hidden><span>Открыт Альманах! Здесь вы можете узнать больше о погодных условиях и особенностях игрового мира</span><button type="button" id="dismiss-almanac-notice" aria-label="Закрыть уведомление">×</button></aside>`);
  document.getElementById("open-almanac-btn").addEventListener("click", openAlmanacMenu);
  document.getElementById("close-almanac-btn").addEventListener("click", () => document.getElementById("almanac-dialog").close());
  document.getElementById("dismiss-almanac-notice").addEventListener("click", () => { document.getElementById("almanac-notice").hidden = true; });
  document.getElementById("almanac-weather-list").addEventListener("click", (event) => {
    const competitionButton = event.target.closest("[data-almanac-competition]");
    if (competitionButton) { viewAlmanacCompetition(competitionButton.dataset.almanacCompetition); return; }
    const button = event.target.closest("[data-almanac-weather]");
    if (button) viewAlmanacWeather(button.dataset.almanacWeather);
  });
  document.querySelector(".almanac-sections").addEventListener("click", (event) => {
    const button = event.target.closest("[data-almanac-section]");
    if (button) selectAlmanacSection(button.dataset.almanacSection);
  });
  if (typeof window !== "undefined") window.addEventListener("resize", positionAlmanacNotice);
  document.addEventListener("scroll", positionAlmanacNotice, true);
  document.addEventListener("close", scheduleAlmanacNotice, true);
  document.addEventListener("click", () => {
    if (!document.getElementById("almanac-notice").hidden && document.querySelector("dialog[open], .game-message-overlay")) hideAlmanacNotice();
  });
  // Wizard messages are direct children of body. Wait for their removal, without
  // watching the constantly changing match DOM or creating another modal queue.
  new MutationObserver(() => {
    if (document.querySelector(".game-message-overlay")) hideAlmanacNotice();
    scheduleAlmanacNotice();
  }).observe(document.body, { childList: true });
  renderAlmanacWeather();
  updateAlmanacMenu();
}
document.addEventListener("DOMContentLoaded", initAlmanac);
