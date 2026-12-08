let prestigeResetRequired = false;
let prestigeData = {
  totalPrestiges: 0,

  skills: {
    playerPower: 0,
    playerCritChance: 0,
    playerCritPower: 0,
    superReaction: 0,
    hemisphere: 0,
    speedDemon: 0,

    dogPower: 0,
    dogCritChance: 0,
    dogCritPower: 0,
    searchDog: 0,
    midasDog: 0,
    madDog: 0,
  },
};
const prestigeSkills = [
  // ИГРОК — 1 ряд
  {
    k: "playerPower",
    name: "МОЩНЫЙ УДАР",
    desc: "+4 / +5/ +6 к силе удара",
    group: "basic",
    max: 3,
  },
  {
    k: "playerCritChance",
    name: "ГОЛЕВОЕ ЧУТЬЁ",
    desc: "+2% шанс крита за уровень",
    group: "basic",
    max: 3,
  },
  {
    k: "playerCritPower",
    name: "УДАР С ЛЕТУ",
    desc: "+1x сила крита за уровень",
    group: "basic",
    max: 3,
  },
  {
    k: "superReaction",
    name: "КОНЦЕНТРАЦИЯ",
    desc: "Все мячи остаются дольше на 0.25с",
    group: "advanced",
    max: 2,
  },
  {
    k: "hemisphere",
    name: "ВТОРОЕ ПОЛУШАРИЕ",
    desc: "Телекинез может поразить вторую цель с шансом 15% и 30% на втором уровне",
    group: "advanced",
    max: 2,
  },
  {
    k: "speedDemon",
    name: "ДЕМОН СКОРОСТИ",
    desc: "Рефлекс работает в 2 раза быстрее. Даёт автоудар с интервалом 0.3с без прокаченого рефлекса",
    group: "ultimate",
    max: 1,
  },

  // ПЁС — 1 ряд
  {
    k: "dogPower",
    name: "КОРМ С ПРОТЕИНОМ",
    desc: "+3, +4, +5 к силе друга",
    group: "basic",
    max: 3,
  },
  {
    k: "dogCritChance",
    name: "ОСТРЫЙ НЮХ",
    desc: "+5% к шансу крита друга за уровень",
    group: "basic",
    max: 3,
  },
  {
    k: "dogCritPower",
    name: "ОСТРЫЕ КЛЫКИ",
    desc: "+1x к силе крита друга",
    group: "basic",
    max: 3,
  },

  // ПЁС — 2 ряд
  {
    k: "searchDog",
    name: "ПОИСКОВЫЙ ПЁС",
    desc: "Даёт 1💎 за каждые 500 / 250 XP друга",
    group: "advanced",
    max: 2,
  },
  {
    k: "midasDog",
    name: "ПЁС МИДАСА",
    desc: "50% шанс получить 1, 2🟡 при ударе друга",
    group: "advanced",
    max: 2,
  },

  // ПЁС — финальный
  {
    k: "madDog",
    name: "БЕШЕНЫЙ ПЁС",
    desc: "Уменьшает интервал ударов друга на 0,2 с до погодных модификаторов",
    group: "ultimate",
    max: 1,
  },
];

function getPrestigeSkillCost(skill) {
  const lvl = prestigeData.skills[skill.k] || 0;

  if (skill.group === "basic") {
    return [100, 200, 300][lvl] || 999999;
  }

  if (skill.group === "advanced") {
    return [200, 400][lvl] || 999999;
  }

  if (skill.group === "ultimate") {
    return 2000;
  }

  return 999999;
}

function isPrestigeSkillUnlocked(skill) {
  const s = prestigeData.skills;

  // Первый ряд всегда виден
  if (skill.group === "basic") return true;

  // Второй ряд игрока
  // Второй ряд игрока — Концентрация
  if (skill.k === "superReaction") {
    return (s.playerPower || 0) > 0 || (s.playerCritChance || 0) > 0;
  }

  // Второй ряд игрока — Второе полушарие
  if (skill.k === "hemisphere") {
    return (s.playerCritChance || 0) > 0 || (s.playerCritPower || 0) > 0;
  }

  // Третий ряд игрока
  if (skill.k === "speedDemon") {
    return (s.superReaction || 0) > 0 || (s.hemisphere || 0) > 0;
  }

  // Второй ряд пса
  if (skill.k === "midasDog") {
    return (s.dogPower || 0) > 0 || (s.dogCritChance || 0) > 0;
  }

  if (skill.k === "searchDog") {
    return (s.dogCritChance || 0) > 0 || (s.dogCritPower || 0) > 0;
  }

  // Третий ряд пса
  if (skill.k === "madDog") {
    return (s.searchDog || 0) > 0 || (s.midasDog || 0) > 0;
  }

  return true;
}

// Compatibility entry point now opens the unified ritual, never a standalone tree.
function openPrestigeMenu() {
  if (typeof openRebirthScene === "function") openRebirthScene();
}
function closePrestigeMenu() {
  const tree = document.getElementById("prestige-screen");
  if (tree?.open) tree.close();
}

function renderPrestigeTree() {
  const gemsEl = document.getElementById("prestige-gems");

  if (gemsEl) {
    gemsEl.innerText = Math.floor(data.gems || 0);
  }

  prestigeSkills.forEach((skill) => {
    const el = document.getElementById(`prestige-${skill.k}`);
    if (!el) return;

    const lvl = prestigeData.skills[skill.k] || 0;
    const isMax = lvl >= skill.max;
    const unlocked = isPrestigeSkillUnlocked(skill);
    const cost = getPrestigeSkillCost(skill);
    const canBuy = unlocked && (data.gems || 0) >= cost;

    el.style.display = "block";

    el.title = `${unlocked ? "" : "Сначала прокачайте предыдущий навык.\n\n"}${skill.name}\n\n${skill.desc}\n\nСтоимость: ${cost} 💎\nУровень: ${lvl}/${skill.max}`;

    el.innerHTML = `
      <div class="prestige-node-title">
        ${skill.name}
      </div>

      <div class="prestige-node-bottom">
        ${
          isMax
            ? `<span class="prestige-max">MAX</span>`
            : `<span>💎 ${cost}</span>`
        }

        <span class="prestige-level">
          ${lvl}/${skill.max}
        </span>
      </div>
    `;

    el.classList.toggle("locked", !canBuy && !isMax);
    el.classList.toggle("maxed", isMax);

    el.onclick = () => buyPrestigeSkill(skill.k);
  });
}
function prestigePurchaseMessage(title, text) {
  const notice = document.getElementById("prestige-reset-notice");
  if (notice && document.getElementById("prestige-screen")?.open) {
    notice.textContent = `${title}. ${text} ${prestigeResetRequired ? "Ритуал уже начат: для выхода завершите Перерождение." : "До первой покупки можно выйти без последствий."}`;
  } else if (typeof showGameMessage === "function") showGameMessage(title, text);
}
function buyPrestigeSkill(skillKey, confirmed = false) {
  if (typeof canBuyRebirthSkill === "function" && !canBuyRebirthSkill()) return;
  const skill = prestigeSkills.find((s) => s.k === skillKey);
  if (!skill) return;

  if (!isPrestigeSkillUnlocked(skill)) return;

  const currentLevel = prestigeData.skills[skillKey] || 0;

  if (currentLevel >= skill.max) return;

  const cost = getPrestigeSkillCost(skill);

  if ((data.gems || 0) < cost) {
    prestigePurchaseMessage(
      "❌ НЕДОСТАТОЧНО ГЕМОВ",
      `Для покупки таланта нужно 💎 ${cost}.`,
    );
    return;
  }

  if (!prestigeResetRequired && !confirmed && typeof confirmFirstRebirthPurchase === "function")
    return confirmFirstRebirthPurchase(skillKey);

  const previousGems = data.gems;
  const previousPending = prestigeResetRequired;
  const previousStoryPending = typeof wizardRebirthData !== "undefined" && wizardRebirthData.pendingReset;
  const previousNotice = typeof wizardRebirthData !== "undefined" && wizardRebirthData.purchaseNoticeSeen;
  data.gems -= cost;
  prestigeData.skills[skillKey]++;

  prestigeResetRequired = true;
  if (typeof wizardRebirthData !== "undefined") {
    wizardRebirthData.pendingReset = true;
    if (!previousPending) wizardRebirthData.purchaseNoticeSeen = false;
  }
  // Irrevocable choices use the existing save format, including the paid gems.
  if (typeof saveGame === "function" && saveGame(false) === false) {
    data.gems = previousGems;
    prestigeData.skills[skillKey] = currentLevel;
    prestigeResetRequired = previousPending;
    if (typeof wizardRebirthData !== "undefined") {
      wizardRebirthData.pendingReset = previousStoryPending;
      wizardRebirthData.purchaseNoticeSeen = previousNotice;
    }
    prestigePurchaseMessage("НЕ УДАЛОСЬ СОХРАНИТЬ", "Покупка не выполнена. Освободите место для сохранения и попробуйте снова.");
    return;
  }
  updatePrestigeExitState();

  renderPrestigeTree();

  if (typeof updateUI === "function") {
    updateUI();
  }
}

function updatePrestigeExitState() {
  const notice = document.getElementById("prestige-reset-notice");
  if (notice) {
    notice.style.visibility = "visible";
    notice.textContent = prestigeResetRequired
      ? "Навык куплен. Выход из подвала заблокирован: завершите Перерождение, чтобы продолжить игру."
      : "Покупки сохраняются сразу. Первая покупка запускает обязательный ритуал: вернуться в игру можно только через Перерождение.";
  }
  if (typeof updateRebirthSceneUI === "function") updateRebirthSceneUI();
}

function createFreshDataAfterPrestige(keepGems) {
  return {
    xp: 0,
    coins: 0,
    gems: keepGems,

    competition: {
      currentLevel: 0,
      unlocked: {
        space: false,
        unknown: false,
        cameroon: false,
        france: false,
        spain: true,
        england: false,
        germany: false,
        netherlands: false,
        norway: false,
        brazil: false,
        italy: false,
      },
      firstClear: {
        space: false,
        unknown: false,
        cameroon: false,
        france: false,
        spain: false,
        england: false,
        germany: false,
        netherlands: false,
        norway: false,
        brazil: false,
        italy: false,
      },
      selected: "spain",
    },

    lvls: {
      click: 1,
      friend: 0,
      footy: 0,
      fCrit: 0,
      fCoin: 0,
      crit: 0,
      cCoin: 0,
      delay: 0,
      time: 0,
      viewer: 0,
      friendPower: 0,
      friendSpeed: 0,
      vStand: 0,
      fSec: 0,
      fan: 0,
      attr: 0,
      drink: 0,
      techniqueShot: 0,
      midas: 0,
      midasCrit: 0,
      reward: 0,
      bigReward: 0,
      specialCrit: 0,
      equip: 0,
      timeCoin: 0,
      footballSchool: 0,
      hydrometcenter: 0,
      reaction: 0,
      multiBall: 0,
      goldBall: 0,
      fireBall: 0,
      specialReaction: 0,
      crystalBall: 0,
      synergy: 0,
      piggy: 0,
      surprisePiggy: 0,
      personalReward: 0,
      adCampaign: 0,
      crystalTime: 0,
      vip: 0,
      reflex: 0,
      telekinesis: 0,
      clone: 0,
      shockwave: 0,
      defectiveBalls: 0,
      freezing: 0,
      freezingTime: 0,
      competition: 0,
      jewelry: 0,
      record: 0,
    },

    max: { ...data.max },

    costs: {
      click: 10,
      friend: 20,
      footy: 20,
      fCrit: 120,
      fCoin: 400,
      crit: 100,
      cCoin: 500,
      delay: 150,
      time: 50,
      viewer: 150,
      friendPower: 10,
      friendSpeed: 20,
      vStand: 20,
      fSec: 100,
      fan: 1200,
      attr: 100,
      drink: 50,
      techniqueShot: 80,
      midas: 50,
      midasCrit: 200,
      reward: 50,
      bigReward: 100,
      specialCrit: 50,
      equip: 10,
      timeCoin: 300,
      footballSchool: 100,
      hydrometcenter: 10000,
      reaction: 100,
      multiBall: 300,
      goldBall: 50,
      fireBall: 600,
      specialReaction: 2000,
      crystalBall: 100,
      synergy: 180,
      piggy: 50,
      surprisePiggy: 100,
      personalReward: 150,
      adCampaign: 30,
      crystalTime: 80,
      vip: 150,
      reflex: 1000,
      telekinesis: 200,
      clone: 400,
      shockwave: 100,
      defectiveBalls: 150,
      freezing: 100,
      freezingTime: 200,
      competition: 1000,
      jewelry: 500,
      record: 100,
    },
  };
}

function canShowPrestigeButton() {
  return typeof wizardRebirthData !== "undefined" && wizardRebirthData.trainingSeen;
}

function updatePrestigeButton() {
  const btn = document.getElementById("open-prestige-btn");
  if (!btn) return;

  btn.style.display = canShowPrestigeButton() ? "inline-block" : "none";
  if (typeof schedulePendingRebirthScene === "function") schedulePendingRebirthScene();
}
function resetProgressForPrestige() {
  if (typeof wizardRebirthData !== "undefined" && (!wizardRebirthRitualCommitting || !wizardRebirthData.pendingReset)) return false;
  const keepGems = data.gems || 0;
  if ((data.lvls.footballSchool || 0) > 0) footballSchoolData.unlocked = true;

  syncFootballerAppearances();
  footballerAppearances = footballSchoolData.skills.graduates > 0
    ? footballerAppearances.slice(0, 1) : [];
  data = createFreshDataAfterPrestige(keepGems);
  restoreGraduateFootballers();
  syncFootballerAppearances();

  matchHistory.lifeRecords = {
    xp: 0,
    coins: 0,
    gems: 0,
    timeMs: 0,
    hits: 0,
  };

  if (typeof updateMenuHistoryPanels === "function") {
    updateMenuHistoryPanels();
  }

  prestigeData.totalPrestiges++;

  prestigeResetRequired = false;
  if (typeof wizardRebirthData !== "undefined") wizardRebirthData.pendingReset = false;

  if (typeof updateUI === "function") {
    updateUI();
  }

  if (typeof updatePlayerCard === "function") {
    updatePlayerCard();
  }

  if (typeof updateCompetitionButton === "function") {
    updateCompetitionButton();
  }

  updatePrestigeExitState();

  closePrestigeMenu();
}
document.addEventListener("DOMContentLoaded", () => {
  const openBtn = document.getElementById("open-prestige-btn");
  const closeBtn = document.getElementById("close-prestige-btn");
  const resetBtn = document.getElementById("prestige-reset-btn");

  if (openBtn) {
    openBtn.addEventListener("click", openPrestigeMenu);
  }

  if (closeBtn) {
    closeBtn.addEventListener("click", closePrestigeMenu);
  }

  if (resetBtn) resetBtn.addEventListener("click", closePrestigeMenu);

  updatePrestigeButton();
});
