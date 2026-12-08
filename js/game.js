// =============================================
// Audio & Music
// =============================================
const audioSettings = {
  masterVolume: 0.8,
  menuMusicVolume: 0.4,
  matchMusicVolume: 0.3,
  soundVolume: 0.8,
  musicEnabled: true,
  soundEnabled: true,
};

const music = {
  menu: [
    new Audio("match/music/menu1.mp3"),
    new Audio("match/music/menu2.mp3"),
    new Audio("match/music/menu3.mp3"),
    new Audio("match/music/menu4.mp3"),
  ],

  game: new Audio("match/music/game.mp3"),
  rain: new Audio("match/music/rain.mp3"),
  night: new Audio("match/music/night.mp3"),

  competition: {
    spain: new Audio("match/music/spain.mp3"),
    england: new Audio("match/music/england.mp3"),
    germany: new Audio("match/music/germany.mp3"),
    netherlands: new Audio("match/music/netherlands.mp3"),
    cameroon: new Audio("match/music/cameroon.mp3"),
    norway: new Audio("match/music/norway.mp3"),
    brazil: new Audio("match/music/brazil.mp3"),
    italy: new Audio("match/music/italy.mp3"),
    france: new Audio("match/music/france.mp3"),
  },
};

const sounds = {
  reborn: new Audio("match/sound/reborn.mp3"),
  kick: [new Audio("match/sound/kick.mp3"), new Audio("match/sound/kick.mp3")],

  gold: [new Audio("match/sound/gold.mp3"), new Audio("match/sound/gold.mp3")],

  fire: [new Audio("match/sound/fire.mp3"), new Audio("match/sound/fire.mp3")],

  combo: [
    new Audio("match/sound/combo.mp3"),
    new Audio("match/sound/combo.mp3"),
  ],

  crystal: [
    new Audio("match/sound/crystal.mp3"),
    new Audio("match/sound/crystal.mp3"),
  ],

  piggyHit: [
    new Audio("match/sound/piggy_hit.mp3"),
    new Audio("match/sound/piggy_hit.mp3"),
  ],

  telekinesis: [
    new Audio("match/sound/tele.mp3"),
    new Audio("match/sound/tele.mp3"),
  ],

  piggyBreak: new Audio("match/sound/piggy_break.mp3"),
  shockwave: new Audio("match/sound/shockwave.mp3"),
  freeze: new Audio("match/sound/freeze.mp3"),
  roar: new Audio("match/sound/roar.mp3"),
  claw: new Audio("match/sound/claw.mp3"),
  icePrison: new Audio("match/sound/ice_prison.mp3"),
  iceHit: new Audio("match/sound/ice_hit.mp3"),
  iceBreak: new Audio("match/sound/ice_break.mp3"),
};

const menuPlaylist = music.menu;
const matchMusicTracks = [music.game, music.rain, music.night];
let currentMusic = null;
let currentMusicType = null;
let currentMenuTrackIndex = 0;

menuPlaylist.forEach((track) => {
  track.preload = "auto";
  track.loop = false;

  track.addEventListener("ended", () => {
    if (currentMusicType !== "menu") return;
    playNextMenuTrack();
  });
});

matchMusicTracks.forEach((track) => {
  track.preload = "auto";
  track.loop = true;
});
Object.values(music.competition).forEach((track) => {
  track.preload = "auto";
  track.loop = true;
});

Object.values(sounds).forEach((sound) => {
  sound.preload = "auto";
});

function getMusicVolume(type) {
  if (!audioSettings.musicEnabled) return 0;
  const volume = type === "menu" ? audioSettings.menuMusicVolume : audioSettings.matchMusicVolume;
  return Math.pow(volume * audioSettings.masterVolume, 2);
}
function applyMusicVolume() {
  menuPlaylist.forEach((track) => { track.volume = getMusicVolume("menu"); });
  matchMusicTracks.forEach((track) => { track.volume = getMusicVolume("game"); });
  Object.values(music.competition).forEach((track) => { track.volume = getMusicVolume("game"); });
}
function setMusicVolume(value) {
  const volume = Math.max(0, Math.min(1, Number(value) || 0));
  audioSettings.menuMusicVolume = volume;
  audioSettings.matchMusicVolume = volume;
  applyMusicVolume();
}

function setSoundVolume(value) {
  audioSettings.soundVolume = Math.max(0, Math.min(1, Number(value) || 0));
}

function setMusicEnabled(enabled) {
  audioSettings.musicEnabled = !!enabled;
  applyMusicVolume();

  if (!audioSettings.musicEnabled) {
    if (currentMusic) {
      currentMusic.pause();
    }
    return;
  }

  if (currentMusic) {
    currentMusic.play().catch(() => {});
  }
}

function setSoundEnabled(enabled) {
  audioSettings.soundEnabled = !!enabled;
}
const soundPools = new Map();

const soundIndexes = new WeakMap();

function playSound(sound, volume = 0.2, randomPitch = true) {
  if (!sound || !audioSettings.soundEnabled) return;

  try {
    let audio = sound;

    // Если это массив звуков → чередуем
    if (Array.isArray(sound)) {
      let index = soundIndexes.get(sound) || 0;

      audio = sound[index];

      index++;
      if (index >= sound.length) index = 0;

      soundIndexes.set(sound, index);
    }

    audio.pause();
    audio.currentTime = 0;

    audio.volume = Math.max(0, Math.min(1, volume * Math.pow(audioSettings.soundVolume * audioSettings.masterVolume, 2)));

    if (randomPitch) {
      audio.playbackRate = 0.9 + Math.random() * 0.2;
    } else {
      audio.playbackRate = 1;
    }

    audio.play();
  } catch (e) {}
}

function stopAllMusic() {
  menuPlaylist.forEach((track) => {
    track.pause();
    track.currentTime = 0;
  });

  matchMusicTracks.forEach((track) => {
    track.pause();
    track.currentTime = 0;
  });
  Object.values(music.competition).forEach((track) => {
    track.pause();
    track.currentTime = 0;
  });

  currentMusic = null;
  currentMusicType = null;
}

function playMenuTrack(index) {
  if (!audioSettings.musicEnabled) return;
  if (!menuPlaylist.length) return;

  stopAllMusic();

  currentMenuTrackIndex = index;
  currentMusicType = "menu";
  currentMusic = menuPlaylist[currentMenuTrackIndex];
  currentMusic.volume = getMusicVolume(currentMusicType);
  currentMusic.muted = false;

  applyMusicVolume();
  currentMusic.play().catch(() => {});
}

function playNextMenuTrack() {
  if (!menuPlaylist.length) return;

  let nextIndex = currentMenuTrackIndex;

  while (menuPlaylist.length > 1 && nextIndex === currentMenuTrackIndex) {
    nextIndex = Math.floor(Math.random() * menuPlaylist.length);
  }

  playMenuTrack(nextIndex);
}

function playMusic(type) {
  if (!audioSettings.musicEnabled) return;

  if (type === "menu") {
    if (currentMusicType === "menu" && currentMusic && !currentMusic.paused) {
      return;
    }

    if (currentMusicType !== "menu" || !currentMusic || currentMusic.paused) {
      currentMenuTrackIndex = Math.floor(Math.random() * menuPlaylist.length);
    }

    playMenuTrack(currentMenuTrackIndex);
    return;
  }

  if (type === "game") {
    const track = isRainMatch() ? music.rain : isNightMatch() ? music.night : music.game;
    if (currentMusicType === "game" && currentMusic === track) {
      applyMusicVolume();
      return;
    }

    stopAllMusic();

    currentMusicType = "game";
    currentMusic = track;
    currentMusic.volume = getMusicVolume(currentMusicType);
    currentMusic.muted = false;

    applyMusicVolume();
    currentMusic.play().catch(() => {});
  }
}

function unlockAudio() {
  if (audioUnlocked) return Promise.resolve();

  const silentSounds = [];

  menuPlaylist.forEach((track) => {
    track.muted = true;
    track.currentTime = 0;
    silentSounds.push(
      track
        .play()
        .then(() => {
          track.pause();
          track.currentTime = 0;
          track.muted = false;
        })
        .catch(() => {
          track.muted = false;
        }),
    );
  });

  matchMusicTracks.forEach((track) => {
    track.muted = true;
    track.currentTime = 0;
    silentSounds.push(
      track
      .play()
      .then(() => {
        track.pause();
        track.currentTime = 0;
        track.muted = false;
      })
      .catch(() => {
        track.muted = false;
      }),
    );
  });

  audioUnlocked = true;
  return Promise.allSettled(silentSounds);
}

function playCompetitionMusic(opponentKey) {
  if (!audioSettings.musicEnabled) return;

  const track = music.competition[opponentKey] || music.competition.england;
  if (!track) return;

  if (currentMusicType === "competition" && currentMusic === track) {
    applyMusicVolume();
    return;
  }

  stopAllMusic();

  currentMusicType = "competition";
  currentMusic = track;
  currentMusic.volume = getMusicVolume(currentMusicType);
  currentMusic.muted = false;

  applyMusicVolume();
  currentMusic.play().catch(() => {});
}

function stopMusic() {
  stopAllMusic();
}

applyMusicVolume();

// =============================================
// Friend & Viewer Animation
// =============================================

let friendAtlasData = null;
let friendAnimationInterval = null;
let currentFriendFrame = 0;
let viewerAtlasData = null;
let viewerFrames = [];

// Функция загрузки JSON (Атласа)
async function loadFriendAtlas() {
  try {
    const response = await fetch("match/friend.json");
    const text = await response.text();
    friendAtlasData = JSON.parse(text);
    console.log("Данные друга загружены");
  } catch (e) {
    console.log("Ошибка загрузки JSON:", e);
  }
}
async function loadViewerAtlas() {
  try {
    const response = await fetch("match/viewer.json");
    const text = await response.text();
    viewerAtlasData = JSON.parse(text);
    viewerFrames = Object.values(viewerAtlasData.frames);
    console.log("Данные зрителя загружены");
  } catch (e) {
    console.log("Ошибка загрузки viewer.json:", e);
  }
}

// Функция смены кадров
function playFriendFrame() {
  if (!friendAtlasData) return;
  const friend = document.getElementById("friend-animation");

  const div = document.getElementById("friend-animation");
  const frames = Object.keys(friendAtlasData.frames);

  if (currentFriendFrame >= frames.length) currentFriendFrame = 0;

  const data = friendAtlasData.frames[frames[currentFriendFrame]].frame;

  const scale = 0.4;

  div.style.backgroundImage = "url('match/friend.png')";

  // 🔥 масштабируем позицию
  div.style.backgroundPosition = `-${data.x * scale}px -${data.y * scale}px`;

  // 🔥 масштабируем весь atlas
  div.style.backgroundSize = `${friendAtlasData.meta.size.w * scale}px ${friendAtlasData.meta.size.h * scale}px`;

  // 🔥 размер кадра
  div.style.width = `${data.w * scale}px`;
  div.style.height = `${data.h * scale}px`;

  // 🔥 зеркалим
  if (currentMode === "competition") {
    div.style.transform = "translate(-50%, -50%) scaleX(1)";
  } else {
    div.style.transform = "translate(-50%, -50%) scaleX(-1)";
  }

  currentFriendFrame++;
}
function updateViewersDisplay() {
  if (currentMode === "competition") return;

  const container = document.getElementById("viewers-container");
  if (!container) return;

  container.innerHTML = "";

  let count = Math.min(actualViewerCount || 0, 5);

  const viewerPositions = [
    { left: "5%", top: "55%" },
    { left: "9%", top: "55%" },
    { left: "-5%", top: "65%" },
    { left: "1%", top: "55%" },
    { left: "-1%", top: "65%" },
  ];

  for (let i = 0; i < count; i++) {
    const vDiv = document.createElement("div");
    vDiv.className = "viewer-sprite";
    vDiv.style.backgroundImage = "url('match/viewer.png')";

    const pos = viewerPositions[i] || { left: "8%", top: "18%" };
    vDiv.style.left = pos.left;
    vDiv.style.top = pos.top;

    const randomOffset = Math.floor(Math.random() * (viewerFrames.length || 1));

    container.appendChild(vDiv);
    animateSingleViewer(vDiv, randomOffset);
  }
}
function animateSingleViewer(el, frameIndex) {
  setInterval(
    () => {
      if (currentMode === "competition") return;
      if (viewerFrames.length === 0 || !viewerAtlasData) return;

      frameIndex = (frameIndex + 1) % viewerFrames.length;
      const frame = viewerFrames[frameIndex].frame;

      const scale = 0.2;

      // ВОТ ЭТА СТРОКА ГЛАВНАЯ — она переключает кадр
      el.style.backgroundPosition = `-${frame.x * scale}px -${frame.y * scale}px`;

      el.style.width = `${frame.w * scale}px`;
      el.style.height = `${frame.h * scale}px`;

      el.style.backgroundSize = `${viewerAtlasData.meta.size.w * scale}px ${viewerAtlasData.meta.size.h * scale}px`;
      el.style.backgroundRepeat = "no-repeat";
    },
    800 + Math.random() * 200,
  ); // скорость анимации
}

// Функция запуска (вызывай её при покупке навыка)
function startFriend() {
  console.log("Пытаюсь запустить Друга...");

  const div = document.getElementById("friend-animation");

  // 1. Проверяем, есть ли вообще такой DIV на странице
  if (!div) {
    console.error("Ошибка: DIV #friend-animation не найден в HTML!");
    return;
  }

  // 2. Проверяем, загрузился ли JSON
  if (!friendAtlasData) {
    console.warn("Данные атласа еще не загружены. Пробую загрузить еще раз...");
    loadFriendAtlas(); // Пытаемся загрузить снова
    return;
  }

  // 3. Если всё ок — показываем и запускаем
  div.style.display = "block";

  if (!friendAnimationInterval) {
    friendAnimationInterval = setInterval(playFriendFrame, 100);
    console.log("Анимация запущена успешно!");
  }
}

// Сразу запускаем загрузку данных
loadFriendAtlas();
loadViewerAtlas();

// =============================================
// Balls
// ============================================
const ballPositions = [
  { left: "18%", top: "24%" },
  { left: "32%", top: "24%" },
  { left: "46%", top: "24%" },
  { left: "60%", top: "24%" },
  { left: "74%", top: "24%" },
  { left: "18%", top: "38%" },
  { left: "32%", top: "38%" },
  { left: "46%", top: "38%" },
  { left: "60%", top: "38%" },
  { left: "74%", top: "38%" },
  { left: "18%", top: "52%" },
  { left: "32%", top: "52%" },
  { left: "46%", top: "52%" },
  { left: "60%", top: "52%" },
  { left: "74%", top: "52%" },
  { left: "18%", top: "66%" },
  { left: "32%", top: "66%" },
  { left: "46%", top: "66%" },
  { left: "60%", top: "66%" },
  { left: "74%", top: "66%" },
  { left: "18%", top: "80%" },
  { left: "32%", top: "80%" },
  { left: "46%", top: "80%" },
  { left: "60%", top: "80%" },
  { left: "74%", top: "80%" },
];

function moveBallToRandomPosition(usedIndexes = [], expiredMainBallIndex = -1) {
  const ballContainer = document.getElementById("ball-container");
  if (!ballContainer) return;

  const hasThroughBall = footballSchoolData.skills.throughBall > 0;
  const canRepeatPosition = expiredMainBallIndex >= 0 &&
    expiredMainBallIndex < ballPositions.length && !usedIndexes.includes(expiredMainBallIndex);
  const repeatPosition = canRepeatPosition && hasThroughBall &&
    Math.random() < 0.2;
  const newIndex = repeatPosition ? expiredMainBallIndex
    : getRandomFreeBallIndex(usedIndexes, [currentMainBallIndex]);
  if (newIndex === -1) return;

  const pos = ballPositions[newIndex];
  ballContainer.style.left = pos.left;
  ballContainer.style.top = pos.top;
  ballContainer.style.transform = "translate(-50%, -50%)";

  const mainBall = document.getElementById("ball");
  if (mainBall) delete mainBall.dataset.lastPlayerHitXP;
  currentMainBallIndex = newIndex;
  usedIndexes.push(newIndex);
}
function getRandomFreeBallIndex(usedIndexes = [], forbiddenIndexes = []) {
  const freeIndexes = ballPositions
    .map((_, index) => index)
    .filter(
      (index) =>
        !usedIndexes.includes(index) && !forbiddenIndexes.includes(index),
    );

  if (freeIndexes.length === 0) return -1;

  return freeIndexes[Math.floor(Math.random() * freeIndexes.length)];
}
function rollBallType() {
  if (currentMode === "competition") {
    return "normal";
  }

  if (isAutumnMatch()) {
    return "gold";
  }
  let comboChance = [0, 0.5, 1, 1.5][data.lvls.synergy || 0] || 0;
  let fireChance = [0, 3, 6, 9][data.lvls.fireBall || 0] || 0;
  let goldChance = [0, 2, 4, 6][data.lvls.goldBall || 0] || 0;
  let crystalChance = [0, 1, 2, 3][data.lvls.crystalBall || 0] || 0;

  if (isNightMatch()) {
    comboChance *= 2;
    crystalChance *= 2;
    fireChance *= 2;
    goldChance *= 2;
  }

  if (data.lvls.synergy > 0 && Math.random() * 100 < comboChance) {
    return "combo";
  }

  if (data.lvls.crystalBall > 0 && Math.random() * 100 < crystalChance) {
    return "crystal";
  }

  if (data.lvls.fireBall > 0 && Math.random() * 100 < fireChance) {
    return "fire";
  }

  if (data.lvls.goldBall > 0 && Math.random() * 100 < goldChance) {
    return "gold";
  }

  return "normal";
}

function applyBallType(ball, type) {
  if (!ball) return;

  ball.dataset.ballType = type;
  ball.classList.remove("gold-ball", "fire-ball", "combo-ball", "crystal-ball");

  if (type === "gold") {
    ball.src = "match/golden_ball.png";
    ball.classList.add("gold-ball");
  } else if (type === "fire") {
    ball.src = "match/fire_ball.png";
    ball.classList.add("fire-ball");
  } else if (type === "combo") {
    ball.src = "match/combo_ball.png";
    ball.classList.add("combo-ball");
  } else if (type === "crystal") {
    ball.src = "match/crystal_ball.png";
    ball.classList.add("crystal-ball");
  } else {
    ball.src = "match/ball.png";
  }
}

function createExtraBall() {
  const field = document.getElementById("game-screen");
  if (!field) return null;

  const ball = document.createElement("img");
  ball.src = "match/ball.png";
  ball.className = "extra-ball";
  ball.dataset.ballType = "normal";
  ball.dataset.spawnTime = "0";
  ball.dataset.lifeTime = "0";
  ball.style.display = "none";
  ball.style.setProperty("--angle", "0deg");
  ball.draggable = false;
  ball.onclick = handleKick;
  ball.dataset.ballIndex = "-1";

  ball.style.position = "absolute";
  ball.style.cursor = "pointer";
  ball.style.imageRendering = "pixelated";

  field.appendChild(ball);
  return ball;
}

function isNightMatch() {
  return currentMode === "normal" && currentNormalFieldType === "night";
}
function isClosedNightMatch() {
  return isNightMatch();
}

function isRainMatch() {
  return currentMode === "normal" && currentNormalFieldType === "rain";
}

function rollRainMiss() {
  return isRainMatch() && Math.random() * 100 < 15;
}

function rollPlayerMiss() {
  let missChance = 0;

  if (isRainMatch()) {
    missChance += 15;
  }

  if (typeof isCameroonRoarActive === "function" && isCameroonRoarActive()) {
    missChance += getCameroonRoarMissChance();
  }

  return missChance > 0 && Math.random() * 100 < missChance;
}

function isSnowMatch() {
  return currentMode === "normal" && currentNormalFieldType === "snow";
}

function isAutumnMatch() {
  return currentMode === "normal" && currentNormalFieldType === "autumn";
}

const DIFFICULTY_SETTINGS_KEY = "footballJourney.difficulty";
const difficultyBallLifeTimes = { easy: 1000, normal: 750, hard: 500 };
let gameDifficulty = "normal";

function getBaseBallLifeTime() {
  return currentMode === "competition" ? 500 : difficultyBallLifeTimes[gameDifficulty];
}

function getExtraBallLifeTime() {
  const prestigeSkills =
    typeof prestigeData !== "undefined" && prestigeData.skills
      ? prestigeData.skills
      : {};

  const baseTime = getBaseBallLifeTime();

  const specialReactionBonus = (data.lvls.specialReaction || 0) * 250;
  const prestigeBonus = (prestigeSkills.superReaction || 0) * 250;
  const snowBonus = isSnowMatch() ? 500 : 0;

  const amuletBonus = typeof getActiveAmuletBonuses === "function" ? (getActiveAmuletBonuses().ballLifeMs || 0) : 0;
  return baseTime + specialReactionBonus + prestigeBonus + snowBonus + amuletBonus;
}
function applySnowFreezeVisual(target) {
  if (!target) return;

  playSound(sounds.freeze, 0.12, false);

  const pos = getElementCenter(target);
  if (pos) {
    spawnFloatingText("❄️", pos.x, pos.y - 25, "freeze");
  }

  target.classList.add("freeze-effect");

  setTimeout(() => {
    target.classList.remove("freeze-effect");
  }, 200);
}

function updateMultiBalls() {
  const maxExtraBalls = data.lvls.multiBall || 0;

  while (extraBalls.length < maxExtraBalls) {
    const newBall = createExtraBall();
    if (newBall) {
      extraBalls.push(newBall);
      currentExtraBallIndexes.push(-1);
    }
  }

  while (extraBalls.length > maxExtraBalls) {
    const ball = extraBalls.pop();
    currentExtraBallIndexes.pop();
    if (ball) ball.remove();
  }

  moveAllBallsToRandomPositions();
}

function moveAllBallsToRandomPositions(expiredMainBallIndex = -1) {
  const usedIndexes = [];

  extraBalls.forEach((extraBall) => {
    if (extraBall.style.display === "block") {
      const idx = parseInt(extraBall.dataset.ballIndex || "-1", 10);
      if (idx !== -1 && !usedIndexes.includes(idx)) {
        usedIndexes.push(idx);
      }
    }
  });

  moveBallToRandomPosition(usedIndexes, expiredMainBallIndex);

  const mainBall = document.getElementById("ball");
  if (mainBall) {
    applyBallType(mainBall, isAutumnMatch() ? "gold" : "normal");
  }
}

function awardFinishingXP(ball) {
  if (!ball || (ball.id !== "ball" && !ball.classList.contains("extra-ball"))) return;
  const lastHit = Number(ball.dataset.lastPlayerHitXP || 0);
  delete ball.dataset.lastPlayerHitXP;
  if (!footballSchoolData.skills.finishing || !Number.isFinite(lastHit) || lastHit <= 0) return;
  const bonus = lastHit;
  sFinishingXP += bonus;
  const pos = getElementCenter(ball);
  if (pos) spawnFloatingText("+" + bonus, pos.x, pos.y, "finishing");
  refreshMatchRuntimeUI();
}

function updateExtraBallLife() {
  const now = Date.now();

  extraBalls.forEach((ball, index) => {
    if (ball.style.display !== "block") return;

    const spawnTime = parseInt(ball.dataset.spawnTime || "0", 10);
    const lifeTime = parseInt(ball.dataset.lifeTime || "0", 10);

    if (spawnTime <= 0 || lifeTime <= 0) return;

    if (now - spawnTime >= lifeTime) {
      awardFinishingXP(ball);
      tryDefectiveBallExplosion(ball);

      ball.style.display = "none";
      ball.dataset.spawnTime = "0";
      ball.dataset.lifeTime = "0";
      currentExtraBallIndexes[index] = -1;
      ball.dataset.ballIndex = "-1";
    }
  });
}

function getMainBallLifeTime() {
  const prestigeSkills =
    typeof prestigeData !== "undefined" && prestigeData.skills
      ? prestigeData.skills
      : {};

  const baseTime = getBaseBallLifeTime();

  const reactionBonus = (data.lvls.reaction || 0) * 250;
  const prestigeBonus = (prestigeSkills.superReaction || 0) * 250;
  const snowBonus = isSnowMatch() ? 500 : 0;

  const amuletBonus = typeof getActiveAmuletBonuses === "function" ? (getActiveAmuletBonuses().ballLifeMs || 0) : 0;
  return baseTime + reactionBonus + prestigeBonus + snowBonus + amuletBonus;
}

function scheduleMainBallMove(delay = null) {
  clearTimeout(mainBallMoveTimeout);

  const time = delay ?? getMainBallLifeTime();

  mainBallMoveDelay = time;
  mainBallMoveStartedAt = Date.now();

  mainBallMoveTimeout = setTimeout(() => {
    const mainBall = document.getElementById("ball");

    awardFinishingXP(mainBall);
    if (mainBall) delete mainBall.dataset.rehearsedMove;
    const expiredMainBallIndex = currentMainBallIndex;
    tryDefectiveBallExplosion(mainBall);

    moveAllBallsToRandomPositions(expiredMainBallIndex);

    if (isSnowMatch()) {
      applySnowFreezeVisual(mainBall);
    }

    scheduleMainBallMove(getMainBallLifeTime());
  }, time);
}

function trySpawnExtraBall() {
  let spawnChance = 0.1;

  if (isNightMatch()) {
    spawnChance *= 2;
  }

  // Ищем первый скрытый доп. мяч
  const hiddenBallIndex = extraBalls.findIndex(
    (ball) => ball.style.display !== "block",
  );
  if (hiddenBallIndex === -1) return;

  if (Math.random() >= spawnChance) return;

  const ball = extraBalls[hiddenBallIndex];
  if (!ball) return;

  const usedIndexes = [];

  if (currentMainBallIndex !== -1) {
    usedIndexes.push(currentMainBallIndex);
  }

  extraBalls.forEach((extraBall) => {
    if (extraBall.style.display === "block") {
      const idx = parseInt(extraBall.dataset.ballIndex || "-1", 10);
      if (idx !== -1 && !usedIndexes.includes(idx)) {
        usedIndexes.push(idx);
      }
    }
  });

  const newIndex = getRandomFreeBallIndex(usedIndexes);
  if (newIndex === -1) return;

  const pos = ballPositions[newIndex];
  const ballType = rollBallType();

  ball.style.display = "block";
  ball.style.left = pos.left;
  ball.style.top = pos.top;
  ball.style.setProperty("--angle", "0deg");

  delete ball.dataset.lastPlayerHitXP;
  ball.dataset.spawnTime = Date.now().toString();
  ball.dataset.lifeTime = getExtraBallLifeTime().toString();

  applyBallType(ball, ballType);

  if (isSnowMatch()) {
    playSound(sounds.freeze, 0.12, false);

    const pos = getElementCenter(ball);
    if (pos) {
      spawnFloatingText("❄️", pos.x, pos.y - 25, "freeze");
    }

    ball.classList.add("freeze-effect");

    setTimeout(() => {
      ball.classList.remove("freeze-effect");
    }, 250);
  }

  currentExtraBallIndexes[hiddenBallIndex] = newIndex;
  ball.dataset.ballIndex = newIndex.toString();
}

// =============================================
// Piggies
// ============================================

const piggyPositions = [
  { left: "18%", top: "30%" },
  { left: "30%", top: "30%" },
  { left: "42%", top: "30%" },
  { left: "54%", top: "30%" },
  { left: "66%", top: "30%" },
  { left: "78%", top: "30%" },

  { left: "18%", top: "45%" },
  { left: "30%", top: "45%" },
  { left: "42%", top: "45%" },
  { left: "54%", top: "45%" },
  { left: "66%", top: "45%" },
  { left: "78%", top: "45%" },

  { left: "18%", top: "60%" },
  { left: "30%", top: "60%" },
  { left: "42%", top: "60%" },
  { left: "54%", top: "60%" },
  { left: "66%", top: "60%" },
  { left: "78%", top: "60%" },
];

function getFreePiggyPosition() {
  const usedPositions = [];

  const piggy = document.getElementById("piggy");
  const surprisePiggy = document.getElementById("surprise-piggy");

  if (piggyState.active && piggy && piggy.style.left && piggy.style.top) {
    usedPositions.push(`${piggy.style.left}|${piggy.style.top}`);
  }

  if (
    surprisePiggyState.active &&
    surprisePiggy &&
    surprisePiggy.style.left &&
    surprisePiggy.style.top
  ) {
    usedPositions.push(
      `${surprisePiggy.style.left}|${surprisePiggy.style.top}`,
    );
  }

  const freePositions = piggyPositions.filter(
    (pos) => !usedPositions.includes(`${pos.left}|${pos.top}`),
  );

  if (freePositions.length === 0) return null;

  return freePositions[Math.floor(Math.random() * freePositions.length)];
}

function getPiggyData() {
  const lvl = data.lvls.piggy || 0;

  if (lvl === 1) {
    const variants = [
      { hp: 75, reward: 7 },
      { hp: 100, reward: 10 },
      { hp: 125, reward: 13 },
    ];
    return variants[Math.floor(Math.random() * variants.length)];
  }

  if (lvl === 2) {
    const variants = [
      { hp: 100, reward: 10 },
      { hp: 150, reward: 15 },
      { hp: 200, reward: 20 },
    ];
    return variants[Math.floor(Math.random() * variants.length)];
  }

  const variants = [
    { hp: 200, reward: 20 },
    { hp: 250, reward: 25 },
    { hp: 300, reward: 30 },
  ];
  return variants[Math.floor(Math.random() * variants.length)];
}

function getSurprisePiggyData() {
  const lvl = data.lvls.surprisePiggy || 0;

  if (lvl === 1) {
    const variants = [
      { hp: 150, coinReward: 15, gemReward: 1 },
      { hp: 200, coinReward: 20, gemReward: 2 },
      { hp: 250, coinReward: 25, gemReward: 2 },
    ];
    return variants[Math.floor(Math.random() * variants.length)];
  }

  if (lvl === 2) {
    const variants = [
      { hp: 250, coinReward: 25, gemReward: 2 },
      { hp: 300, coinReward: 30, gemReward: 2 },
      { hp: 350, coinReward: 40, gemReward: 3 },
    ];
    return variants[Math.floor(Math.random() * variants.length)];
  }

  const variants = [
    { hp: 350, coinReward: 40, gemReward: 3 },
    { hp: 400, coinReward: 55, gemReward: 3 },
    { hp: 450, coinReward: 70, gemReward: 4 },
  ];
  return variants[Math.floor(Math.random() * variants.length)];
}

function updatePiggySprite() {
  const piggy = document.getElementById("piggy");
  if (!piggy) return;

  if (!piggyState.active || piggyState.maxHp <= 0) {
    piggy.src = "match/piggy.png";
    return;
  }

  const hpPercent = (piggyState.hp / piggyState.maxHp) * 100;

  if (hpPercent <= 35) {
    piggy.src = "match/piggy_crack.png";
  } else {
    piggy.src = "match/piggy.png";
  }
}

function updatePiggyHpBar() {
  const piggy = document.getElementById("piggy");
  const bar = document.getElementById("piggy-hp-bar");
  const fill = document.getElementById("piggy-hp-fill");

  if (!piggy || !bar || !fill) return;

  if (!piggyState.active || piggyState.maxHp <= 0) {
    bar.style.display = "none";
    return;
  }

  bar.style.display = "block";
  bar.style.left = piggy.style.left;
  bar.style.top = `calc(${piggy.style.top} - 55px)`;

  const percent = Math.max(0, (piggyState.hp / piggyState.maxHp) * 100);
  fill.style.width = percent + "%";
}

function updateSurprisePiggySprite() {
  const piggy = document.getElementById("surprise-piggy");
  if (!piggy) return;

  if (!surprisePiggyState.active || surprisePiggyState.maxHp <= 0) {
    piggy.src = "match/surprisePiggy.png";
    return;
  }

  const hpPercent = (surprisePiggyState.hp / surprisePiggyState.maxHp) * 100;

  if (hpPercent <= 35) {
    piggy.src = "match/surprisePiggy_crack.png";
  } else {
    piggy.src = "match/surprisePiggy.png";
  }
}
function updateSurprisePiggyHpBar() {
  const piggy = document.getElementById("surprise-piggy");
  const bar = document.getElementById("surprise-piggy-hp-bar");
  const fill = document.getElementById("surprise-piggy-hp-fill");

  if (!piggy || !bar || !fill) return;

  if (!surprisePiggyState.active || surprisePiggyState.maxHp <= 0) {
    bar.style.display = "none";
    return;
  }

  bar.style.display = "block";
  bar.style.left = piggy.style.left;
  bar.style.top = `calc(${piggy.style.top} - 55px)`;

  const percent = Math.max(
    0,
    (surprisePiggyState.hp / surprisePiggyState.maxHp) * 100,
  );
  fill.style.width = percent + "%";
}
function getFreeClonePosition() {
  const used = [];

  if (currentMainBallIndex !== -1) {
    used.push(currentMainBallIndex);
  }

  currentExtraBallIndexes.forEach((idx) => {
    if (idx !== -1 && !used.includes(idx)) {
      used.push(idx);
    }
  });

  clonePiggies.forEach((piggy) => {
    if (piggy.style.display === "block") {
      const idx = parseInt(piggy.dataset.ballIndex || "-1", 10);
      if (idx !== -1 && !used.includes(idx)) used.push(idx);
    }
  });

  cloneSurprisePiggies.forEach((piggy) => {
    if (piggy.style.display === "block") {
      const idx = parseInt(piggy.dataset.ballIndex || "-1", 10);
      if (idx !== -1 && !used.includes(idx)) used.push(idx);
    }
  });

  const piggy = document.getElementById("piggy");
  if (piggyState.active && piggy) {
    const posKey = `${piggy.style.left}|${piggy.style.top}`;
    const idx = ballPositions.findIndex((p) => `${p.left}|${p.top}` === posKey);
    if (idx !== -1 && !used.includes(idx)) used.push(idx);
  }

  const surprisePiggy = document.getElementById("surprise-piggy");
  if (surprisePiggyState.active && surprisePiggy) {
    const posKey = `${surprisePiggy.style.left}|${surprisePiggy.style.top}`;
    const idx = ballPositions.findIndex((p) => `${p.left}|${p.top}` === posKey);
    if (idx !== -1 && !used.includes(idx)) used.push(idx);
  }

  return getRandomFreeBallIndex(used);
}

function createClonePiggy() {
  const field = document.getElementById("game-screen");
  if (!field) return null;

  const piggy = document.createElement("img");
  piggy.src = "match/piggy.png";
  piggy.className = "clone-piggy";
  piggy.style.display = "none";
  piggy.draggable = false;
  piggy.onclick = handleKick;

  piggy.dataset.isClone = "1";
  piggy.dataset.ballIndex = "-1";
  piggy.dataset.spawnTime = "0";
  piggy.dataset.lifeTime = "0";
  piggy.dataset.hp = "0";
  piggy.dataset.maxHp = "0";
  piggy.dataset.reward = "0";

  field.appendChild(piggy);
  return piggy;
}

function createCloneSurprisePiggy() {
  const field = document.getElementById("game-screen");
  if (!field) return null;

  const piggy = document.createElement("img");
  piggy.src = "match/surprisePiggy.png";
  piggy.className = "clone-surprise-piggy";
  piggy.style.display = "none";
  piggy.draggable = false;
  piggy.onclick = handleKick;

  piggy.dataset.isClone = "1";
  piggy.dataset.ballIndex = "-1";
  piggy.dataset.spawnTime = "0";
  piggy.dataset.lifeTime = "0";
  piggy.dataset.hp = "0";
  piggy.dataset.maxHp = "0";
  piggy.dataset.coinReward = "0";
  piggy.dataset.gemReward = "0";

  field.appendChild(piggy);
  return piggy;
}

// =============================================
// CLONES
// =============================================

function tryCloneTarget(target) {
  if (!target) return;
  if ((data.lvls.clone || 0) <= 0) return;
  if (target.dataset?.isClone === "1") return;

  const chance = getCloneChance();
  if (Math.random() * 100 >= chance) return;

  const freeIndex = getFreeClonePosition();
  if (freeIndex === -1) return;

  const pos = ballPositions[freeIndex];
  if (!pos) return;

  const now = Date.now();

  // Клон обычного мяча / special мяча
  if (target.id === "ball" || target.classList.contains("extra-ball")) {
    const clone = createExtraBall();
    if (!clone) return;

    clone.style.display = "block";
    clone.style.left = pos.left;
    clone.style.top = pos.top;
    clone.style.setProperty("--angle", "0deg");
    clone.dataset.ballIndex = freeIndex.toString();
    clone.dataset.spawnTime = now.toString();

    let lifeTime;

    if (target.id === "ball") {
      lifeTime = getMainBallLifeTime();
    } else {
      lifeTime = getExtraBallLifeTime();
    }

    clone.dataset.lifeTime = lifeTime.toString();
    clone.dataset.isClone = "1";

    const type = target.dataset.ballType || "normal";
    applyBallType(clone, type);
    clone.classList.add("clone");

    extraBalls.push(clone);
    currentExtraBallIndexes.push(freeIndex);

    const center = getElementCenter(clone);
    if (center) {
      spawnFloatingText("CLONE!", center.x, center.y - 20, "tele");
    }
    return;
  }

  // Клон обычной свинки
  if (target.id === "piggy" && piggyState.active) {
    const clone = createClonePiggy();
    if (!clone) return;
    clone.classList.add("clone");

    clone.style.display = "block";
    clone.style.left = pos.left;
    clone.style.top = pos.top;
    clone.dataset.ballIndex = freeIndex.toString();
    clone.dataset.spawnTime = now.toString();
    clone.dataset.lifeTime = getPiggyLifeTime().toString();
    clone.dataset.hp = piggyState.maxHp.toString();
    clone.dataset.maxHp = piggyState.maxHp.toString();
    clone.dataset.reward = piggyState.reward.toString();

    clonePiggies.push(clone);

    const center = getElementCenter(clone);
    if (center) {
      spawnFloatingText("CLONE!", center.x, center.y - 20, "tele");
    }
    return;
  }

  // Клон surprise-свинки
  if (target.id === "surprise-piggy" && surprisePiggyState.active) {
    const clone = createCloneSurprisePiggy();
    if (!clone) return;
    clone.classList.add("clone");

    clone.style.display = "block";
    clone.style.left = pos.left;
    clone.style.top = pos.top;
    clone.dataset.ballIndex = freeIndex.toString();
    clone.dataset.spawnTime = now.toString();
    clone.dataset.lifeTime = getSurprisePiggyLifeTime().toString();
    clone.dataset.hp = surprisePiggyState.maxHp.toString();
    clone.dataset.maxHp = surprisePiggyState.maxHp.toString();
    clone.dataset.coinReward = surprisePiggyState.coinReward.toString();
    clone.dataset.gemReward = surprisePiggyState.gemReward.toString();

    cloneSurprisePiggies.push(clone);

    const center = getElementCenter(clone);
    if (center) {
      spawnFloatingText("CLONE!", center.x, center.y - 20, "tele");
    }
  }
}
function updateClonePiggiesLife() {
  const now = Date.now();

  clonePiggies.forEach((piggy) => {
    if (piggy.style.display !== "block") return;

    const spawnTime = parseInt(piggy.dataset.spawnTime || "0", 10);
    const lifeTime = parseInt(piggy.dataset.lifeTime || "0", 10);

    if (spawnTime <= 0 || lifeTime <= 0) return;

    if (now - spawnTime >= lifeTime) {
      piggy.style.display = "none";
      piggy.dataset.ballIndex = "-1";
    }
  });

  cloneSurprisePiggies.forEach((piggy) => {
    if (piggy.style.display !== "block") return;

    const spawnTime = parseInt(piggy.dataset.spawnTime || "0", 10);
    const lifeTime = parseInt(piggy.dataset.lifeTime || "0", 10);

    if (spawnTime <= 0 || lifeTime <= 0) return;

    if (now - spawnTime >= lifeTime) {
      piggy.style.display = "none";
      piggy.dataset.ballIndex = "-1";
    }
  });
}

function getPiggyLifeTime() {
  return [0, 1000, 2000, 3000][data.lvls.piggy || 0] || 1000;
}

function getSurprisePiggyLifeTime() {
  return [0, 1200, 2200, 3200][data.lvls.surprisePiggy || 0] || 1200;
}

function updateKiosks() {
  const drinksKiosk = document.getElementById("kiosk-drinks");
  const attrKiosk = document.getElementById("kiosk-attr");

  // ❗ СОСТЯЗАНИЯ — ВСЕГДА СКРЫТО
  if (currentMode === "competition") {
    if (drinksKiosk) drinksKiosk.style.display = "none";
    if (attrKiosk) attrKiosk.style.display = "none";
    return;
  }

  // ✅ ОБЫЧНЫЙ РЕЖИМ
  if (drinksKiosk) {
    drinksKiosk.style.display = data.lvls.drink > 0 ? "block" : "none";
  }

  if (attrKiosk) {
    attrKiosk.style.display = data.lvls.attr > 0 ? "block" : "none";
  }
}

function trySpawnPiggy() {
  if (isAutumnMatch()) return;
  if (data.lvls.piggy <= 0) return;
  if (piggyState.active) return;

  let piggyChance = [0, 1, 2, 3][data.lvls.piggy || 0] || 0;

  if (isNightMatch()) {
    piggyChance *= 2;
  }

  if (Math.random() * 100 >= piggyChance) return;

  // дальше твой старый код появления обычной piggy

  const piggy = document.getElementById("piggy");
  if (!piggy) return;

  const piggyData = getPiggyData();
  const pos = getFreePiggyPosition();
  if (!pos) return;

  piggy.style.left = pos.left;
  piggy.style.top = pos.top;
  piggy.style.display = "block";

  piggyState.active = true;
  piggyState.hp = piggyData.hp;
  piggyState.maxHp = piggyData.hp;
  piggyState.reward = piggyData.reward;
  piggyState.spawnTime = Date.now();
  piggyState.lifeTime = getPiggyLifeTime();

  updatePiggySprite();
  updatePiggyHpBar();
}

function trySpawnSurprisePiggy() {
  if (isAutumnMatch()) return;
  if (data.lvls.surprisePiggy <= 0) return;
  if (surprisePiggyState.active) return;

  let surpriseChance = [0, 0.5, 1, 1.5][data.lvls.surprisePiggy || 0] || 0;

  if (isNightMatch()) {
    surpriseChance *= 2;
  }

  if (Math.random() * 100 >= surpriseChance) return;

  // дальше твой старый код появления surprise piggy

  const piggy = document.getElementById("surprise-piggy");
  if (!piggy) return;

  const piggyData = getSurprisePiggyData();
  const pos = getFreePiggyPosition();
  if (!pos) return;

  piggy.style.left = pos.left;
  piggy.style.top = pos.top;
  piggy.style.display = "block";

  surprisePiggyState.active = true;
  surprisePiggyState.hp = piggyData.hp;
  surprisePiggyState.maxHp = piggyData.hp;
  surprisePiggyState.coinReward = piggyData.coinReward;
  surprisePiggyState.gemReward = piggyData.gemReward;
  surprisePiggyState.spawnTime = Date.now();
  surprisePiggyState.lifeTime = getSurprisePiggyLifeTime();

  updateSurprisePiggySprite();
  updateSurprisePiggyHpBar();
}

function updatePiggyLife() {
  if (!piggyState.active) return;

  const piggy = document.getElementById("piggy");
  if (!piggy) return;

  const now = Date.now();

  if (now - piggyState.spawnTime >= piggyState.lifeTime) {
    piggy.style.display = "none";

    piggyState.active = false;
    piggyState.hp = 0;
    piggyState.maxHp = 0;
    piggyState.reward = 0;
    piggyState.spawnTime = 0;
    piggyState.lifeTime = 0;

    updatePiggySprite();
    updatePiggyHpBar();
  }
}
function updateSurprisePiggyLife() {
  if (!surprisePiggyState.active) return;

  const piggy = document.getElementById("surprise-piggy");
  if (!piggy) return;

  const now = Date.now();

  if (now - surprisePiggyState.spawnTime >= surprisePiggyState.lifeTime) {
    piggy.style.display = "none";

    surprisePiggyState.active = false;
    surprisePiggyState.hp = 0;
    surprisePiggyState.maxHp = 0;
    surprisePiggyState.coinReward = 0;
    surprisePiggyState.gemReward = 0;
    surprisePiggyState.spawnTime = 0;
    surprisePiggyState.lifeTime = 0;

    updateSurprisePiggySprite();
    updateSurprisePiggyHpBar();
  }
}
function updatePiggySprite() {
  const piggy = document.getElementById("piggy");
  if (!piggy) return;

  if (!piggyState.active || piggyState.maxHp <= 0) {
    piggy.src = "match/piggy.png";
    return;
  }

  const hpPercent = (piggyState.hp / piggyState.maxHp) * 100;

  if (hpPercent <= 35) {
    piggy.src = "match/piggy_crack.png";
  } else {
    piggy.src = "match/piggy.png";
  }
}

function updateSurprisePiggySprite() {
  const piggy = document.getElementById("surprise-piggy");
  if (!piggy) return;

  if (!surprisePiggyState.active || surprisePiggyState.maxHp <= 0) {
    piggy.src = "match/surprisePiggy.png";
    return;
  }

  const hpPercent = (surprisePiggyState.hp / surprisePiggyState.maxHp) * 100;

  if (hpPercent <= 35) {
    piggy.src = "match/surprisePiggy_crack.png";
  } else {
    piggy.src = "match/surprisePiggy.png";
  }
}
// =============================================
// ... FLOATING TEXT ...
// =============================================
function spawnFloatingText(text, x, y, type = "xp") {
  const el = document.createElement("div");

  // SUPER CRIT — отдельная логика
  if (text === "SUPER CRIT!") {
    el.className = "floating-xp";
    el.innerHTML = text;
    el.style.color = "#ff00ff";
    el.style.fontSize = "2.5rem";
    el.style.scale = "1.4";
    el.style.textShadow = "0 0 10px #ff00ff";
  } else if (text === "SPECIAL CRIT!") {
    el.className = "floating-xp";
    el.innerHTML = text;
    el.style.color = "#00ffff";
    el.style.fontSize = "2.2rem";
    el.style.scale = "1.3";
    el.style.textShadow = "0 0 10px #00ffff";
  } else if (type === "ultra" || text === "ULTRA CRIT!") {
    el.className = "floating-xp";
    el.innerHTML = text;

    el.style.color = "#ffd700"; // золотой
    el.style.fontSize = "3rem"; // БОЛЬШЕ всех
    el.style.scale = "1.6";
    el.style.fontWeight = "bold";
    el.style.textShadow = `
    0 0 10px #ffd700,
    0 0 20px #ff8c00,
    0 0 30px #ff4500
  `;
  } else if (type === "drain") {
    el.className = "floating-xp";
    el.innerHTML = text;

    el.style.color = "#b266ff";
    el.style.fontSize = "2rem";
    el.style.fontWeight = "bold";

    el.style.textShadow = `
    0 0 8px #b266ff,
    0 0 16px #7a00ff,
    0 0 24px #4b0082
  `;
  } else if (type === "technique") {
    el.className = "floating-xp";
    el.innerHTML = text;

    el.style.color = "#ffd700";
    el.style.fontSize = "0.85rem";
    el.style.fontWeight = "bold";

    el.style.textShadow = `
    0 0 4px #ffd700,
    0 0 8px #ff8c00
  `;
  } else if (type === "ultraSmall") {
    el.className = "floating-xp";
    el.innerHTML = text;

    el.style.color = "#ffd700";
    el.style.fontSize = "2rem";
    el.style.scale = "1.2";
    el.style.fontWeight = "bold";

    el.style.textShadow = `
    0 0 10px #ffd700,
    0 0 20px #ff8c00,
    0 0 30px #ff4500
  `;
  } else if (type === "piggyCoin") {
    el.className = "floating-coin";
    el.innerHTML = text;
    el.style.color = "#ffd700";
    el.style.fontSize = "2.4rem";
    el.style.fontWeight = "bold";
    el.style.textShadow = "0 0 12px #ffd700, 0 0 24px #ffae00";
  } else if (type === "piggyGem") {
    el.className = "floating-xp";
    el.innerHTML = text;
    el.style.color = "#6ee7ff";
    el.style.fontSize = "2.4rem";
    el.style.fontWeight = "bold";
    el.style.textShadow = "0 0 12px #6ee7ff, 0 0 24px #00e5ff";
  } else if (type === "shockwave") {
    el.className = "floating-xp";
    el.innerHTML = text;
    el.style.color = "#ffb347";
    el.style.fontSize = "1.5rem";
    el.style.fontWeight = "bold";
    el.style.textShadow = "0 0 8px #ffb347, 0 0 16px #ff6a00";
  } else if (type === "freeze") {
    el.className = "floating-xp";
    el.innerHTML = text;
    el.style.color = "#ffffff";
    el.style.fontSize = "1.4rem";
    el.style.fontWeight = "bold";
    el.style.textShadow = `
    0 0 6px #bfefff,
    0 0 12px #8fdfff,
    0 0 20px #dff9ff
  `;
  }

  // Монеты
  else if (type === "coin") {
    el.className = "floating-coin";
    el.innerHTML = text + " 🟡";
  }
  // Мидас
  else if (type === "midas") {
    el.className = "floating-coin";
    el.innerHTML = text + " ✨";
    el.style.color = "#ffd700";
    el.style.fontSize = "1.8rem";
    el.style.textShadow = "0 0 10px #ffd700";
  } else if (type === "tele") {
    el.className = "floating-xp";
    el.innerHTML = text;
    el.style.color = "#7ddfff";
    el.style.fontSize = "1.2rem";
    el.style.fontWeight = "bold";
    el.style.textShadow = "0 0 8px #7ddfff, 0 0 16px #3aa7ff";
  }
  // Время
  else if (type === "time") {
    el.className = "floating-xp";
    el.innerHTML = text + " ⏱";
    el.style.color = "#135713";
    el.style.fontSize = "1.6rem";
  }
  else if (type === "finishing") {
    el.className = "floating-xp";
    el.textContent = text;
    el.style.fontSize = "2.7rem";
    el.style.fontWeight = "900";
    el.style.webkitTextStroke = "0.6px #3498db";
  }
  // XP / крит
  else {
    el.className = "floating-xp";
    el.innerHTML = text + " 🔹";

    if (type === "crit") {
      el.style.color = "#e74c3c";
      el.style.fontSize = "2rem";
      el.style.scale = "1.2";
    }
  }

  el.style.left = x - 20 + "px";
  el.style.top = y - 20 + "px";

  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

// =============================================
// DATA & UPGRADES & NODES
// =============================================

let data = {
  xp: 0,
  coins: 0,
  gems: 0,

  competition: {
    currentLevel: 0,

    unlocked: {
      spain: true,
      england: false,
      germany: false,
      netherlands: false,
      cameroon: false,
      norway: false,
      brazil: false,
      italy: false,
      france: false,
      space: false,
      unknown: false,
    },

    firstClear: { spain: false, england: false, netherlands: false, germany: false, cameroon: false, norway: false, italy: false, brazil: false, france: false, space: false, unknown: false },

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
  max: {
    click: 10,
    friend: 5,
    footy: 5,
    fCrit: 3,
    fCoin: 3,
    crit: 3,
    cCoin: 3,
    delay: 3,
    time: 3,
    viewer: 5,
    friendPower: 3,
    friendSpeed: 5,
    vStand: 5,
    fSec: 5,
    fan: 5,
    attr: 3,
    drink: 3,
    techniqueShot: 3,
    midas: 3,
    midasCrit: 3,
    reward: 5,
    bigReward: 3,
    specialCrit: 3,
    equip: 3,
    timeCoin: 3,
    footballSchool: 1,
    hydrometcenter: 1,
    reaction: 3,
    multiBall: 3,
    goldBall: 3,
    fireBall: 3,
    specialReaction: 3,
    crystalBall: 3,
    synergy: 3,
    piggy: 3,
    surprisePiggy: 3,
    personalReward: 3,
    adCampaign: 3,
    crystalTime: 3,
    vip: 3,
    reflex: 5,
    telekinesis: 3,
    clone: 3,
    shockwave: 3,
    defectiveBalls: 3,
    freezing: 3,
    freezingTime: 3,
    competition: 1,
    jewelry: 1,
    record: 3,
  },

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
    attr: 50,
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

const extraCosts = {
  competition: 100000,
};
const reflexCosts = [1000, 3000, 9000, 20000, 50000];

const nodeData = [
  {
    id: "node-click",
    k: "click",
    name: "СИЛА УДАРА",
    cur: "xp",
    desc: "Увеличивает количество 🔹 за клик",
  },
  {
    id: "node-friend",
    k: "friend",
    name: "ДРУГ",
    cur: "xp",
    desc: "Автоматически приносит +1🔹 каждые 1с. При наличии друга шанс выпадения амулетов ×2",
  },
  {
    id: "node-footy",
    k: "footy",
    name: "ФУТБОЛИСТ",
    cur: "coin",
    desc: "Каждый футболист приносит 10🔹 + 10% от силы твоего удара каждую секунду",
  },
  {
    id: "node-footballSchool",
    k: "footballSchool",
    name: "ФУТБОЛЬНАЯ ШКОЛА",
    cur: "coin",
    desc: "Позволяет изучать новые футбольные навыки и улучшать их",
  },
  {
    id: "node-fCrit",
    k: "fCrit",
    name: "КРИТ ДРУГА",
    cur: "xp",
    desc: "Шанс друга нанести удар x3 🔹",
  },
  {
    id: "node-fCoin",
    k: "fCoin",
    name: "МОНЕТА ДРУГА",
    cur: "xp",
    desc: "Шанс друга получить 🟡 при крите",
  },
  {
    id: "node-delay",
    k: "delay",
    name: "ЗАТЯЖКА",
    cur: "xp",
    desc: "Шанс получить доп. 1 секунду",
  },
  {
    id: "node-time",
    k: "time",
    name: "ВРЕМЯ",
    cur: "coin",
    desc: "Увеличивает таймер на 1 секунду",
  },
  {
    id: "node-crit",
    k: "crit",
    name: "ШАНС КРИТА",
    cur: "xp",
    desc: "Шанс нанести удар x3 🔹",
  },
  {
    id: "node-cCoin",
    k: "cCoin",
    name: "КРИТ-МОНЕТА",
    cur: "xp",
    desc: "Шанс получить 🟡 при крите",
  },
  {
    id: "node-midas",
    k: "midas",
    name: "УДАР МИДАСА",
    cur: "coin",
    desc: "Шанс получить 🟡 за клик",
  },
  {
    id: "node-specialCrit",
    k: "specialCrit",
    name: "ОСОБЫЙ КРИТ",
    cur: "coin",
    desc: "Шанс нанести крит по особым мячам",
  },
  {
    id: "node-midasCrit",
    k: "midasCrit",
    name: "БОГАТСТВО МИДАСА",
    cur: "coin",
    desc: "Увеличивает количество монет от Мидаса на 1, 2 и 3🟡",
  },
  {
    id: "node-viewer",
    k: "viewer",
    name: "ЗРИТЕЛЬ",
    cur: "xp",
    desc: "30% шанс, что на игру придёт зритель и принесёт доход - 2🟡",
  },
  {
    id: "node-v-stand",
    k: "vStand",
    name: "ТРИБУНА",
    cur: "coin",
    desc: "Зрителей +10",
  },
  {
    id: "node-techniqueShot",
    k: "techniqueShot",
    name: "УДАР НА ТЕХНИКУ",
    cur: "coin",
    desc: "Шанс 5, 10, 15%, что зритель выбежит и пробьёт 'на технику' с силой х20 от силы игрока",
  },
  {
    id: "node-adCampaign",
    k: "adCampaign",
    name: "РЕКЛАМА",
    cur: "coin",
    desc: "Повышает шанс прихода зрителей на 10/20/30%",
  },
  {
    id: "node-f-sec",
    k: "fSec",
    name: "ФАН-СЕКТОР",
    cur: "coin",
    desc: "Фанатов +10",
  },
  {
    id: "node-vip",
    k: "vip",
    name: "VIP ЛОЖА",
    cur: "coin",
    desc: "Шанс 30/60/90%, что придёт VIP-фанат и принесёт 5💎",
  },
  {
    id: "node-timeCoin",
    k: "timeCoin",
    name: "ВРЕМЯ - ДЕНЬГИ",
    cur: "xp",
    desc: "Даёт +1🟡 за каждую секунду от 'Затяжки'",
  },
  {
    id: "node-crystalTime",
    k: "crystalTime",
    name: "КРИСТАЛЬНОЕ ВРЕМЯ",
    cur: "coin",
    desc: "Даёт 💎 за каждую секунду матча: с 18 / 17 / 16 секунды",
  },

  {
    id: "node-friendPower",
    k: "friendPower",
    name: "СОСИСКИ",
    cur: "coin",
    desc: "Покормите друга и увеличте его силу удара на +2, +4, +6🔹",
  },

  {
    id: "node-friendSpeed",
    k: "friendSpeed",
    name: "ОХОТНИЧЬЯ ПОРОДА",
    cur: "coin",
    desc: "Уменьшает интервал между ударами друга на 0.1с,0.2с, 0.3с, 0.4с и 0.5с",
  },

  {
    id: "node-fan",
    k: "fan",
    name: "ФАНАТ",
    cur: "xp",
    desc: "Ходит на каждую игру и приносит доход 2🟡",
  },
  {
    id: "node-drink",
    k: "drink",
    name: "НАПИТКИ",
    cur: "coin",
    desc: "Шанс 30/60/90%, что каждый зритель купит напиток (+1🟡)",
  },
  {
    id: "node-attr",
    k: "attr",
    name: "АТРИБУТИКА",
    cur: "coin",
    desc: "Шанс 10/20/30%, что каждый фанат купит шарф (+3🟡)",
  },
  {
    id: "node-reward",
    k: "reward",
    name: "НАГРАДА",
    cur: "coin",
    desc: "Даёт 3 бонусные монеты за каждые заработаные 900, 800, 700, 600, 500 XP",
  },
  {
    id: "node-bigReward",
    k: "bigReward",
    name: "БОЛЬШОЙ КУШ",
    cur: "coin",
    desc: "Усиливает навык 'Награды' на 2, 4 и 6 монет",
  },
  {
    id: "node-equip",
    k: "equip",
    name: "ЭКИПИРОВКА",
    cur: "coin", // будет покупаться за монеты, так как это снаряжение
    desc: "Увеличивает базовую силу удара на +2, +3, +5",
  },
  {
    id: "node-reaction",
    k: "reaction",
    name: "РЕАКЦИЯ",
    cur: "xp",
    desc: "Мяч дольше остаётся на месте (+0.25с)",
  },
  {
    id: "node-multiBall",
    k: "multiBall",
    name: "БОЛЬШЕ МЯЧЕЙ",
    cur: "xp",
    desc: "На поле появляется больше мячей",
  },
  {
    id: "node-piggy",
    k: "piggy",
    name: "СВИНКА-КОПИЛКА",
    cur: "coin",
    desc: "Шанс 1%,2%,3% появления копилки, которую нужно разбить для получения монет. С каждым уровнем копилка становится крепче, но и награда растёт",
  },
  {
    id: "node-surprisePiggy",
    k: "surprisePiggy",
    name: "КОПИЛКА С СЮРПРИЗОМ",
    cur: "coin",
    desc: "Шанс 0.5%, 1%, 1.5% появления копилки с особой наградой. С каждым уровнем копилка становится крепче, но и награда растёт",
  },
  {
    id: "node-shockwave",
    k: "shockwave",
    name: "ВЗРЫВНАЯ ВОЛНА",
    cur: "coin",
    desc: "После того, как свинка-копилка разбита, появляется волна, которая ударяет по соседним объектам, нанося им урон",
  },
  {
    id: "node-defectiveBalls",
    k: "defectiveBalls",
    name: "БРАКОВАННЫЕ МЯЧИ",
    cur: "coin",
    desc: "Обычные мячи при окончании времени жизни имеют 15% / 30% / 45% шанс взорваться и вызвать Взрывную волну",
  },
  {
    id: "node-specialReaction",
    k: "specialReaction",
    name: "ОСОБАЯ РЕАКЦИЯ",
    cur: "xp",
    desc: "Увеличивает время жизни только доп. мячей (+0.25с)",
  },
  {
    id: "node-freezing",
    k: "freezing",
    name: "МОРОЗНОЕ КОСАНИЕ",
    cur: "coin",
    desc: "Шанс заморозить объект и увеличить время его жизни (+0.25с)",
  },
  {
    id: "node-freezingTime",
    k: "freezingTime",
    name: "СИЛЬНЫЙ МОРОЗ",
    cur: "coin",
    desc: "Увеличивает время заморозки объектов на 0.25с, 0.5с и 0.75с",
  },
  {
    id: "node-hydrometcenter",
    k: "hydrometcenter",
    name: "ГИДРОМЕТЦЕНТР",
    cur: "coin",
    desc: "Открывает Гидрометцентр после первого уровня «Сильного мороза»: постоянные улучшения и настройка вероятностей погоды.",
  },
  {
    id: "node-goldBall",
    k: "goldBall",
    name: "ЗОЛОТОЙ МЯЧ",
    cur: "coin",
    desc: "Шанс, что на поле появится золотой мяч, каждый удар по которому даёт 🟡",
  },
  {
    id: "node-fireBall",
    k: "fireBall",
    name: "ОГНЕННЫЙ МЯЧ",
    cur: "xp",
    desc: "Шанс, что на поле появится огненный мяч, каждый удар по которому - критический x3",
  },
  {
    id: "node-crystalBall",
    k: "crystalBall",
    name: "КРИСТАЛЬНЫЙ МЯЧ",
    cur: "coin",
    desc: "Шанс, что на поле появится кристальный мяч, каждый удар по которому даёт 💎",
  },
  {
    id: "node-synergy",
    k: "synergy",
    name: "СИНЕРГИЯ",
    cur: "coin",
    desc: "Шанс на появление специального мяча, который даёт (XP x3 + 🟡 + 💎)",
  },
  {
    id: "node-reflex",
    k: "reflex",
    name: "УСЛОВНЫЙ РЕФЛЕКС",
    cur: "xp",
    desc: "Автоклик с интервалом 0.30 / 0.25 / 0.20 / 0.15 / 0.10 секунды",
  },
  {
    id: "node-telekinesis",
    k: "telekinesis",
    name: "ТЕЛЕКИНЕЗ",
    cur: "coin",
    desc: "10%,20%,30% шанс, ударить по соседнему объекту при ударе.",
  },
  {
    id: "node-clone",
    k: "clone",
    name: "КЛОН",
    cur: "coin",
    desc: "1%,2%,3% шанс создать клон объекта при ударе, который повторяет все его свойства",
  },
  {
    id: "node-personalReward",
    k: "personalReward",
    name: "ИНД. НАГРАДА",
    cur: "coin",
    desc: "Даёт 💎 за личный XP: 1500 / 1250 / 1000",
  },
  {
    id: "node-record",
    k: "record",
    name: "РЕКОРДСМЕН",
    cur: "coin",
    desc: "Даёт бонусные монеты за новый рекорд опыта:20🟡/ 40🟡 / 60🟡",
  },
  {
    id: "node-jewelry",
    k: "jewelry",
    name: "ЮВЕЛИРНЫЙ МАГАЗИН",
    cur: "coin",
    desc: "Открывает обмен валют: купить 1💎 за 200🟡 или продать 1💎 за 50🟡",
  },

  {
    id: "node-competition",
    k: "competition",
    name: "СОСТЯЗАНИЕ",
    cur: "multi",
    desc: "Открывает режим состязаний",
  },
];

// 1. Храним текущие настройки игрока
// 1. В объекте теперь храним НАЗВАНИЕ цвета, а не код
let playerCreated = false;

let playerSettings = {
  name: "PLAYER",
  country: "ru",
  head: 1,
  shirtColor: "white",
  shortsColor: "white",
  socksColor: "white",
};

const MAX_HEADS = 18;
const FOOTBALLER_KIT_COLORS = ["white", "red", "blue", "black"];
let footballerAppearances = [];

function createFootballerAppearance() {
  const randomColor = () => FOOTBALLER_KIT_COLORS[Math.floor(Math.random() * FOOTBALLER_KIT_COLORS.length)];
  return {
    head: 1 + Math.floor(Math.random() * MAX_HEADS),
    shirtColor: randomColor(),
    shortsColor: randomColor(),
    socksColor: randomColor(),
  };
}

// Fill missing/invalid appearances once; retain valid identities across redraws.
function syncFootballerAppearances() {
  const count = Math.min(5, Math.max(0, Math.floor(data.lvls.footy || 0)));
  let changed = footballerAppearances.length !== count;
  footballerAppearances.length = count;
  for (let index = 0; index < count; index++) {
    const appearance = footballerAppearances[index];
    const valid = appearance && Number.isInteger(appearance.head) &&
      appearance.head >= 1 && appearance.head <= MAX_HEADS &&
      [appearance.shirtColor, appearance.shortsColor, appearance.socksColor]
        .every((color) => FOOTBALLER_KIT_COLORS.includes(color));
    if (!valid) {
      footballerAppearances[index] = createFootballerAppearance();
      changed = true;
    }
  }
  return changed;
}

const AVAILABLE_FLAGS = [
  "ar", // Аргентина (первая)

  "al",
  "am",
  "be",
  "bg",
  "br",
  "by",
  "cm",
  "co",
  "cr",
  "cz",
  "de",
  "dk",
  "eng",
  "es",
  "fr",
  "ge",
  "hr",
  "it",
  "jp",
  "kz",
  "lt",
  "lv",
  "ma",
  "mx",
  "nl",
  "pl",
  "pt",
  "rs",
  "ru",
  "sn",
  "tr",
  "ua",
  "us",
  "uy",
  "uz",
];

let currentFlagIndex = 0;
playerSettings.country = AVAILABLE_FLAGS[0];

function normalizePlayerName(name) {
  const cleanName = (name || "").trim().replace(/\s+/g, " ");

  if (!cleanName) return "PLAYER";

  return cleanName.slice(0, 12).toUpperCase();
}

window.onload = function () {
  playMusic("menu");
  renderPlayerPreview();
  updatePlayerCard();
  initPlayerNameInput();
  initFlagControls();
  updateMenuHistoryPanels();
};
function updatePlayerCardName() {
  const nameEl = document.getElementById("player-card-name");
  if (!nameEl) return;

  nameEl.innerText = normalizePlayerName(playerSettings.name);
}
function renderFlagPreview() {
  const flagImg = document.getElementById("selected-flag-preview");
  const flagCode = document.getElementById("selected-flag-code");

  if (flagImg) {
    flagImg.src = `flags/${playerSettings.country}.png`;
  }

  if (flagCode) {
    flagCode.innerText = playerSettings.country.toUpperCase();
  }
}

function changeFlag(step) {
  currentFlagIndex += step;

  if (currentFlagIndex >= AVAILABLE_FLAGS.length) currentFlagIndex = 0;
  if (currentFlagIndex < 0) currentFlagIndex = AVAILABLE_FLAGS.length - 1;

  playerSettings.country = AVAILABLE_FLAGS[currentFlagIndex];

  renderFlagPreview();
  updatePlayerFlag();
}
function initFlagControls() {
  const flagButtons = document.querySelectorAll(".js-change-flag");

  flagButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const step = Number(button.dataset.step);
      changeFlag(step);
    });
  });

  renderFlagPreview();
}

function renderPlayerCardPreview() {
  const headEl = document.getElementById("card-head");
  const shirtEl = document.getElementById("card-shirt");

  if (!headEl || !shirtEl) return;

  headEl.style.backgroundImage = `url('players/head${playerSettings.head}.png')`;
  shirtEl.style.backgroundImage = `url('players/shirt_${playerSettings.shirtColor}.png')`;
}

function calculateOVR() {
  const lvls = data?.lvls || {};

  const prestigeSkills =
    typeof prestigeData !== "undefined" && prestigeData.skills
      ? prestigeData.skills
      : {};

  const equipBonuses = [0, 2, 5, 10];
  const clickPower = (lvls.click || 0) + (equipBonuses[lvls.equip || 0] || 0);

  const footyTotal = getFootballerPowerPerSecond();

  const friendBase = lvls.friend || 0;
  const friendBonus = (lvls.friendPower || 0) * 2;
  const teamVal = friendBase + friendBonus + footyTotal;

  const prestigePowerBonuses = [0, 4, 9, 15];
  const prestigeDogPowerBonuses = [0, 3, 7, 12];

  let ovr =
    clickPower +
    Math.floor(teamVal / 3) +
    (lvls.crit || 0) * 2 +
    (lvls.reaction || 0) * 2 +
    (lvls.specialReaction || 0) * 1 +
    (lvls.reflex || 0) * 4;

  // обычные бонусы
  if ((lvls.fCrit || 0) === 3) ovr += 1;
  if ((lvls.specialCrit || 0) === 3) ovr += 1;
  if ((lvls.delay || 0) === 3) ovr += 1;
  if ((lvls.friendSpeed || 0) === 5) ovr += 2;

  // престиж игрока
  ovr += Math.floor(
    (prestigePowerBonuses[prestigeSkills.playerPower || 0] || 0) / 2,
  );
  ovr += (prestigeSkills.playerCritChance || 0) * 2;
  ovr += Math.floor((prestigeSkills.playerCritPower || 0) / 3);
  ovr += (prestigeSkills.superReaction || 0) * 3;
  ovr += (prestigeSkills.speedDemon || 0) * 5;

  // престиж друга
  ovr += Math.floor(
    (prestigeDogPowerBonuses[prestigeSkills.dogPower || 0] || 0) / 3,
  );
  ovr += (prestigeSkills.madDog || 0) * 2;

  return Math.floor(ovr);
}

function updatePlayerCardOVR() {
  const ovrEl = document.getElementById("card-ovr");
  const card = document.getElementById("menu-player-card");
  if (!ovrEl) return;

  const ovr = calculateOVR();
  ovrEl.innerText = ovr;

  if (card) {
    card.classList.toggle("ovr-big", ovr >= 100);
  }

  updateCardStyle(ovr);
}

function getCardTier(ovr) {
  if (ovr >= 110) return "legend";
  if (ovr >= 100) return "icon";
  if (ovr >= 95) return "diamond";
  if (ovr >= 85) return "platinum";
  if (ovr >= 75) return "gold";
  if (ovr >= 65) return "silver";
  if (ovr >= 50) return "bronze";
  return "base";
}

function getCardBorderTier(ovr) {
  if (ovr >= 110) return "legend";
  if (ovr >= 100) return "icon";
  if (ovr >= 95) return "diamond";
  if (ovr >= 85) return "platinum";
  if (ovr >= 75) return "gold";
  if (ovr >= 65) return "silver";
  if (ovr >= 50) return "bronze";

  if (ovr >= 40) return "early-gold";
  if (ovr >= 30) return "early-silver";
  if (ovr >= 20) return "early-bronze";
  return "early-base";
}

function updateCardStyle(ovr) {
  const card = document.getElementById("menu-player-card");
  if (!card) return;

  const tier = getCardTier(ovr);
  const borderTier = getCardBorderTier(ovr);

  card.classList.remove(
    "card-base",
    "card-bronze",
    "card-silver",
    "card-gold",
    "card-platinum",
    "card-diamond",
    "card-icon",
    "card-legend",

    "border-early-base",
    "border-early-bronze",
    "border-early-silver",
    "border-early-gold",
    "border-bronze",
    "border-silver",
    "border-gold",
    "border-platinum",
    "border-diamond",
    "border-icon",
    "border-legend",
  );

  card.classList.add("card-" + tier);
  card.classList.add("border-" + borderTier);
}

function updatePlayerFlag() {
  const flagEl = document.getElementById("card-flag");
  if (!flagEl) return;

  flagEl.src = `flags/${playerSettings.country}.png`;
}
function formatDisplayNumber(value) {
  return String(Number(Number(value).toFixed(1)));
}

function updatePlayerCardStats() {
  const clickStat = document.getElementById("card-stat-click");
  const critStat = document.getElementById("card-stat-crit");
  const teamStat = document.getElementById("card-stat-team");
  const reactionStat = document.getElementById("card-stat-reaction");
  const specialReactionStat = document.getElementById(
    "card-stat-special-reaction",
  );
  const reflexStat = document.getElementById("card-stat-reflex");

  const lvls = data?.lvls || {};
  const prestigeSkills =
    typeof prestigeData !== "undefined" && prestigeData.skills
      ? prestigeData.skills
      : {};

  const damageVal =
    typeof getPlayerKickPower === "function"
      ? getPlayerKickPower()
      : lvls.click || 0;

  const critStats = getPlayerCritStats();
  const critVal = critStats.chance;

  const footyTotal = getFootballerPowerPerSecond();

  const dogPowerBonuses = [0, 3, 7, 12];
  const prestigeDogPower = dogPowerBonuses[prestigeSkills.dogPower || 0] || 0;

  const friendBase = lvls.friend || 0;
  const friendBonus = (lvls.friendPower || 0) * 2;
  const teamVal = friendBase + friendBonus + prestigeDogPower + footyTotal;

  const reactionVal = (getMainBallLifeTime() / 1000).toFixed(2) + "с";
  const specialReactionVal = (getExtraBallLifeTime() / 1000).toFixed(2) + "с";

  let reflexVal = "0";

  const hasReflex = (lvls.reflex || 0) > 0;
  const hasSpeedDemon = (prestigeSkills.speedDemon || 0) > 0;

  if (hasReflex || hasSpeedDemon) {
    const reflexMs = getReflexInterval();

    if (reflexMs > 0) {
      reflexVal = (reflexMs / 1000).toFixed(2) + "с";
    }
  }

  if (clickStat) clickStat.innerText = formatDisplayNumber(damageVal);
  if (critStat) critStat.innerText = `${critVal}%`;
  if (teamStat) teamStat.innerText = formatDisplayNumber(teamVal);
  if (reactionStat) reactionStat.innerText = reactionVal;
  if (specialReactionStat) specialReactionStat.innerText = specialReactionVal;
  if (reflexStat) reflexStat.innerText = reflexVal;
}

function updatePlayerCard() {
  updatePlayerCardName();
  renderPlayerCardPreview();
  updatePlayerCardStats();
  updatePlayerCardOVR();
  updatePlayerFlag();
}

function showCompetitionPlayerCardClone() {
  const sourceCard = document.getElementById("menu-player-card");
  const wrap = document.getElementById("competition-player-card-clone-wrap");

  if (!sourceCard || !wrap) return;

  // Refresh for the current mode before copying, so Competition never shows amulet bonuses.
  updatePlayerCardStats();
  wrap.innerHTML = "";

  const clone = sourceCard.cloneNode(true);
  clone.id = "competition-player-card-clone";

  // убираем повторяющиеся id внутри клона, чтобы не конфликтовали с меню
  clone.querySelectorAll("[id]").forEach((el) => {
    el.removeAttribute("id");
  });

  wrap.appendChild(clone);
  wrap.style.display = "block";
}

function hideCompetitionPlayerCardClone() {
  const wrap = document.getElementById("competition-player-card-clone-wrap");
  if (!wrap) return;

  wrap.innerHTML = "";
  wrap.style.display = "none";
}

function initPlayerNameInput() {
  const input = document.getElementById("player-name-input");
  if (!input) return;

  input.addEventListener("input", () => {
    input.value = input.value
      .replace(/\n/g, "")
      .replace(/\s+/g, " ")
      .toUpperCase()
      .slice(0, 12);

    updatePlayerName();
    updatePlayerCardName();
  });

  input.value = normalizePlayerName(input.value);
}

function updatePlayerName() {
  const input = document.getElementById("player-name-input");
  if (!input) return;

  playerSettings.name = normalizePlayerName(input.value);
}

function renderPlayerPreview() {
  const box = document.getElementById("player-preview");
  if (!box) return;

  box.innerHTML = `
    <div class="player-part p-socks" style="background-image: url('players/socks_${playerSettings.socksColor}.png');"></div>
    <div class="player-part p-shorts" style="background-image: url('players/shorts_${playerSettings.shortsColor}.png');"></div>
    <div class="player-part p-shirt" style="background-image: url('players/shirt_${playerSettings.shirtColor}.png');"></div>
    <div class="player-part p-head" style="background-image: url('players/head${playerSettings.head}.png');"></div>
  `;

  renderPlayerCardPreview();
}

function formatMenuRunTime(ms) {
  const totalSeconds = Math.floor((ms || 0) / 1000);
  return totalSeconds + "с";
}

function updateMenuHistoryPanels() {
  const recordXpEl = document.getElementById("record-xp");
  const recordCoinsEl = document.getElementById("record-coins");
  const recordGemsEl = document.getElementById("record-gems");
  const recordTimeEl = document.getElementById("record-time");
  const lifeRecordXpEl = document.getElementById("life-record-xp");
  const lifeRecordCoinsEl = document.getElementById("life-record-coins");
  const lifeRecordGemsEl = document.getElementById("life-record-gems");
  const lifeRecordTimeEl = document.getElementById("life-record-time");

  const lastXpEl = document.getElementById("last-xp");
  const lastCoinsEl = document.getElementById("last-coins");
  const lastGemsEl = document.getElementById("last-gems");
  const lastTimeEl = document.getElementById("last-time");

  const totalXpEl = document.getElementById("total-earned-xp");
  const totalCoinsEl = document.getElementById("total-earned-coins");
  const totalGemsEl = document.getElementById("total-earned-gems");
  const totalTimeEl = document.getElementById("total-earned-time");

  const recordCoinsRow = document.getElementById("record-coins-row");
  const recordGemsRow = document.getElementById("record-gems-row");
  const lifeRecordCoinsRow = document.getElementById("life-record-coins-row");

  const lifeRecordGemsRow = document.getElementById("life-record-gems-row");
  const lastCoinsRow = document.getElementById("last-coins-row");
  const lastGemsRow = document.getElementById("last-gems-row");
  const totalCoinsRow = document.getElementById("total-earned-coins-row");
  const totalGemsRow = document.getElementById("total-earned-gems-row");

  if (recordXpEl)
    recordXpEl.innerText = Math.floor(matchHistory.records.xp || 0);
  if (recordCoinsEl)
    recordCoinsEl.innerText = Math.floor(matchHistory.records.coins || 0);
  if (recordGemsEl)
    recordGemsEl.innerText = Math.floor(matchHistory.records.gems || 0);
  if (recordTimeEl)
    recordTimeEl.innerText = formatMenuRunTime(matchHistory.records.timeMs);
  if (lifeRecordXpEl)
    lifeRecordXpEl.innerText = Math.floor(matchHistory.lifeRecords.xp || 0);

  if (lifeRecordCoinsEl)
    lifeRecordCoinsEl.innerText = Math.floor(
      matchHistory.lifeRecords.coins || 0,
    );

  if (lifeRecordGemsEl)
    lifeRecordGemsEl.innerText = Math.floor(matchHistory.lifeRecords.gems || 0);

  if (lifeRecordTimeEl)
    lifeRecordTimeEl.innerText = formatMenuRunTime(
      matchHistory.lifeRecords.timeMs,
    );

  if (lastXpEl) lastXpEl.innerText = Math.floor(matchHistory.last.xp || 0);
  if (lastCoinsEl)
    lastCoinsEl.innerText = Math.floor(matchHistory.last.coins || 0);
  if (lastGemsEl)
    lastGemsEl.innerText = Math.floor(matchHistory.last.gems || 0);
  if (lastTimeEl)
    lastTimeEl.innerText = formatMenuRunTime(matchHistory.last.timeMs);

  if (totalXpEl) totalXpEl.innerText = Math.floor(matchHistory.total.xp || 0);
  if (totalCoinsEl)
    totalCoinsEl.innerText = Math.floor(matchHistory.total.coins || 0);
  if (totalGemsEl)
    totalGemsEl.innerText = Math.floor(matchHistory.total.gems || 0);
  if (totalTimeEl)
    totalTimeEl.innerText = formatMenuRunTime(matchHistory.total.timeMs);

  const showCoins =
    (data?.lvls?.viewer || 0) > 0 ||
    (data?.lvls?.fan || 0) > 0 ||
    (data?.lvls?.vStand || 0) > 0 ||
    (data?.lvls?.fSec || 0) > 0 ||
    (data?.lvls?.drink || 0) > 0 ||
    (data?.lvls?.attr || 0) > 0 ||
    (data?.lvls?.adCampaign || 0) > 0 ||
    (data?.lvls?.reward || 0) > 0 ||
    (data?.lvls?.midas || 0) > 0 ||
    (data?.lvls?.goldBall || 0) > 0 ||
    (data?.lvls?.cCoin || 0) > 0 ||
    (data?.lvls?.timeCoin || 0) > 0 ||
    (data?.lvls?.piggy || 0) > 0 ||
    (data?.lvls?.surprisePiggy || 0) > 0 ||
    (matchHistory.records.coins || 0) > 0 ||
    (matchHistory.last.coins || 0) > 0 ||
    (matchHistory.total.coins || 0) > 0;

  const showGems =
    (data?.lvls?.crystalBall || 0) > 0 ||
    (data?.lvls?.synergy || 0) > 0 ||
    (data?.lvls?.personalReward || 0) > 0 ||
    (data?.lvls?.crystalTime || 0) > 0 ||
    (data?.lvls?.vip || 0) > 0 ||
    (data?.lvls?.surprisePiggy || 0) > 0 ||
    (matchHistory.records.gems || 0) > 0 ||
    (matchHistory.last.gems || 0) > 0 ||
    (matchHistory.total.gems || 0) > 0;

  if (recordCoinsRow)
    recordCoinsRow.style.display = showCoins ? "flex" : "none";
  if (lifeRecordCoinsRow)
    lifeRecordCoinsRow.style.display = showCoins ? "flex" : "none";
  if (lastCoinsRow) lastCoinsRow.style.display = showCoins ? "flex" : "none";
  if (totalCoinsRow) totalCoinsRow.style.display = showCoins ? "flex" : "none";

  if (recordGemsRow) recordGemsRow.style.display = showGems ? "flex" : "none";
  if (lifeRecordGemsRow)
    lifeRecordGemsRow.style.display = showGems ? "flex" : "none";
  if (lastGemsRow) lastGemsRow.style.display = showGems ? "flex" : "none";
  if (totalGemsRow) totalGemsRow.style.display = showGems ? "flex" : "none";
}
function registerMatchResults() {
  const xpEl = document.getElementById("res-xp-total");
  const coinsEl = document.getElementById("res-coin-total");
  const gemsEl = document.getElementById("res-gem-total");

  const totalXp = xpEl
    ? parseInt(xpEl.innerText.replace(/[^\d]/g, ""), 10) || 0
    : 0;
  const totalCoins = coinsEl
    ? parseInt(coinsEl.innerText.replace(/[^\d]/g, ""), 10) || 0
    : 0;
  const totalGems = gemsEl
    ? parseInt(gemsEl.innerText.replace(/[^\d]/g, ""), 10) || 0
    : 0;
  const totalTime = totalEl || 0;

  matchHistory.last.xp = totalXp;
  matchHistory.last.coins = totalCoins;
  matchHistory.last.gems = totalGems;
  matchHistory.last.timeMs = totalTime;
  matchHistory.last.mode = "normal";
  matchHistory.last.weather = currentNormalFieldType;

  matchHistory.total.xp += totalXp;
  matchHistory.total.coins += totalCoins;
  matchHistory.total.gems += totalGems;
  matchHistory.total.timeMs += totalTime;

  if (totalXp > (matchHistory.records.xp || 0)) {
    matchHistory.records.xp = totalXp;
  }

  if (totalCoins > (matchHistory.records.coins || 0)) {
    matchHistory.records.coins = totalCoins;
  }

  if (totalGems > (matchHistory.records.gems || 0)) {
    matchHistory.records.gems = totalGems;
  }

  if (totalTime > (matchHistory.records.timeMs || 0)) {
    matchHistory.records.timeMs = totalTime;
  }
  if (totalXp > (matchHistory.lifeRecords.xp || 0)) {
    matchHistory.lifeRecords.xp = totalXp;
  }

  if (totalCoins > (matchHistory.lifeRecords.coins || 0)) {
    matchHistory.lifeRecords.coins = totalCoins;
  }

  if (totalGems > (matchHistory.lifeRecords.gems || 0)) {
    matchHistory.lifeRecords.gems = totalGems;
  }

  if (totalTime > (matchHistory.lifeRecords.timeMs || 0)) {
    matchHistory.lifeRecords.timeMs = totalTime;
  }

  updateMenuHistoryPanels();
}

function addRes(type, amt) {
  // Проверяем, существует ли объект data, чтобы не было ошибок
  if (typeof data !== "undefined") {
    data[type] += amt;
    if (type === "gems" && typeof recordWizardGemReceipt === "function") recordWizardGemReceipt(amt);

    // Обновляем текст на экране (золото, опыт и т.д.)
    if (typeof updateUI === "function") {
      updateUI();
    }
  } else {
    console.error(
      "Объект 'data' не найден! Проверь, как он объявлен в начале скрипта.",
    );
  }
}

function updateCompetitionHud() {
  if (currentMode !== "competition") return;

  const timerEl = document.getElementById("competition-timer-text");
  const playerScoreEl = document.getElementById("competition-player-score");
  const enemyScoreEl = document.getElementById("competition-enemy-score");
  const goatPower = document.getElementById("competition-goat-power");
  const isGoat = data.competition.selected === "unknown";
  document.getElementById("competition-enemy-card")?.classList.toggle("competition-goat-card", isGoat);
  if (goatPower) {
    goatPower.hidden = !isGoat;
    const power = competitionState.goatNextPower ?? 1;
    const value = document.getElementById("competition-goat-power-value");
    if (value) {
      value.textContent = power >= 1e12 ? power.toExponential(3) : String(power);
      value.title = String(power);
    }
  }

  if (timerEl) {
    timerEl.innerText = fmt(curMs);
  }

  if (playerScoreEl) {
    const totalNow = Math.floor(getCompetitionPlayerScore());
    playerScoreEl.innerText = totalNow;
  }

  if (enemyScoreEl) {
    const score = Math.floor(competitionState.enemyScore || 0);
    enemyScoreEl.innerText = isGoat && score >= 1e12 ? score.toExponential(3) : score;
  }
}

function updatePartColor(part, colorName) {
  // part может быть 'shirtColor', 'shortsColor' или 'socksColor'
  playerSettings[part] = colorName;
  renderPlayerPreview();
}

// 2. Функция для стрелочек
function changeHead(step) {
  playerSettings.head += step;
  if (playerSettings.head > MAX_HEADS) playerSettings.head = 1;
  if (playerSettings.head < 1) playerSettings.head = MAX_HEADS;
  renderPlayerPreview();
}

// 4. ГЛАВНАЯ КНОПКА: Сохранить и перейти в игру
function savePlayerAndStart() {
  const customScreen = document.getElementById("custom-screen");
  const menuScreen = document.getElementById("menu-screen");
  const adminUI = document.getElementById("admin-ui");

  updatePlayerName();

  playerCreated = true;

  if (customScreen) customScreen.classList.remove("active");
  if (adminUI) adminUI.style.display = "flex";
  if (menuScreen) menuScreen.classList.add("active");

  updatePlayerCard();

  createVisualPlayer(
    32,
    73,
    playerSettings.head,
    playerSettings.shirtColor,
    playerSettings.shortsColor,
    playerSettings.socksColor,
  );
}

// Normalized field coordinates; nearest player first, then the surrounding group.
const FOOTBALLER_POSITIONS = [
  { x: 0.79, y: 0.58, scale: 0.44, flip: false },
  { x: 0.82, y: 0.48, scale: 0.37, flip: false },
  { x: 0.90, y: 0.48, scale: 0.37, flip: true },
  { x: 0.93, y: 0.58, scale: 0.41, flip: true },
  { x: 0.87, y: 0.66, scale: 0.43, flip: true },
];

function renderFootballers() {
  syncFootballerAppearances();
  document.querySelectorAll(".field-footballer").forEach((footballer) => footballer.remove());
  if (currentMode === "competition") return;

  const count = Math.min(FOOTBALLER_POSITIONS.length, Math.max(0, data.lvls.footy || 0));
  FOOTBALLER_POSITIONS.slice(0, count).forEach(({ x, y, scale, flip }, index) => {
    const appearance = footballerAppearances[index];
    const footballer = createVisualPlayer(x * 100, y * 100, appearance.head,
      appearance.shirtColor, appearance.shortsColor, appearance.socksColor);
    if (!footballer) return;
    footballer.classList.add("field-footballer");
    footballer.setAttribute("aria-hidden", "true");
    footballer.style.transform = `translate(-50%, -50%) scale(${scale}) scaleX(${flip ? -1 : 1})`;
    footballer.style.zIndex = String(2 + FOOTBALLER_POSITIONS.filter((point) => point.y < y).length);
    const idle = document.createElement("div");
    idle.className = "footballer-idle";
    idle.style.setProperty("--idle-duration", `${1.8 + index * 0.13}s`);
    idle.style.setProperty("--idle-delay", `${-index * 0.37}s`);
    while (footballer.firstChild) idle.appendChild(footballer.firstChild);
    footballer.appendChild(idle);
  });
}

function showFootballerIncome(amounts, combination) {
  if (currentMode !== "normal") return;
  const field = document.getElementById("game-screen");
  if (!field || !field.classList.contains("active")) return;
  const fieldRect = field.getBoundingClientRect();
  if (!fieldRect.width || !fieldRect.height) return;
  const heads = [...field.querySelectorAll(".field-footballer .p-head")];
  const positions = heads.map((head) => {
    const rect = head.getBoundingClientRect();
    return {
      x: (rect.left + rect.width / 2 - fieldRect.left) * field.clientWidth / fieldRect.width,
      y: (rect.top - fieldRect.top) * field.clientHeight / fieldRect.height,
    };
  });
  function show(text, x, y, extraClass = "", delayMs = 0) {
    const label = document.createElement("div");
    label.className = `footballer-income ${combination ? "footballer-income-combination" : ""} ${extraClass}`;
    label.textContent = text;
    label.style.left = `${x}px`;
    label.style.top = `${y}px`;
    label.style.animationDelay = `${delayMs}ms`;
    field.appendChild(label);
    setTimeout(() => label.remove(), 1100 + delayMs);
  }
  const staggerMs = combination ? 110 : 80;
  positions.forEach(({ x, y }, index) => {
    if (amounts[index] > 0) show(`+${Math.round(amounts[index])}`, x, y - 4, "", index * staggerMs);
  });
  if (combination && positions.length) {
    const x = positions.reduce((sum, position) => sum + position.x, 0) / positions.length;
    const y = Math.min(...positions.map((position) => position.y)) - 30;
    show("КОМБИНАЦИЯ!", x, y, "footballer-income-title");
  }
}

// 5. Отрисовка игрока на поле
function createVisualPlayer(
  percentX,
  percentY,
  headNum,
  sShirt,
  sShorts,
  sSocks,
) {
  const field = document.getElementById("game-screen");
  if (!field) return;

  const player = document.createElement("div");
  player.className = "player-container";
  player.style.left = percentX + "%";
  player.style.top = percentY + "%";
  player.style.position = "absolute";

  player.innerHTML = `
        <div class="player-part p-socks" style="background-image: url('players/socks_${sSocks}.png');"></div>
        <div class="player-part p-shorts" style="background-image: url('players/shorts_${sShorts}.png');"></div>
        <div class="player-part p-shirt" style="background-image: url('players/shirt_${sShirt}.png');"></div>
        <div class="player-part p-head" style="background-image: url('players/head${headNum}.png');"></div>
    `;

  field.appendChild(player);
  return player;
}

// Твой код для дерева навыков ниже (оставил без изменений)
function initTree() {
  const tree = document.getElementById("tree");
  if (!tree) return;
  nodeData.forEach((n) => {
    const div = document.createElement("div");
    div.id = n.id;
    div.className = "skill-node";
    div.title = n.desc;
    div.onclick = () => buy(n.k, n.cur);
    div.innerHTML = `<small>${n.name}</small><span id="lvl-${n.k}">0/0</span><b class="price-${n.cur}" id="c-${n.k}">0</b>`;
    tree.appendChild(div);
  });
}

function updateCompetitionButton() {
  const btn = document.getElementById("start-competition-btn");
  if (!btn) return;

  btn.style.display = data.lvls.competition > 0 ? "inline-flex" : "none";
}
// Football School levels are permanent; match effects are added separately.
const footballSchoolSkills = [
  { k: "leaderPlay", name: "Игра на лидера", group: "bronze", desc: "Каждый текущий футболист даёт игроку +1 к силе удара." },
  { k: "combinationPlay", name: "Комбинационная игра", group: "bronze", desc: "Шанс, что команда проведём комбинацию, где каждый следующий ударит вдвое больше предыдущего." },
  { k: "teamwork", name: "Командная игра", group: "bronze", desc: "Каждый футболист получает 10 XP + 20% итоговой силы игрока в секунду вместо базовых 10%. В соревнованиях футболисты не работают." },
  { k: "graduates", name: "Выпускник", group: "silver", desc: "Сохраняет 1 футболиста после перерождения." },
  { k: "throughBall", name: "Пас под удар", group: "silver", desc: "После окончания жизни основного мяча следующий основной мяч с шансом 20% появляется на той же свободной позиции." },
  { k: "finishing", name: "Завершение", group: "silver", desc: "При окончании жизни основного или дополнительного мяча начисляет ещё 100% XP последнего удара игрока по этому мячу." },
  { k: "star", name: "Звезда", group: "gold", desc: "Удваивает количество зрителей и фанатов." },
  { k: "followUp", name: "Добивание", group: "gold", desc: "После случайного крита следующий удар игрока гарантированно критический. Повторную цепочку не запускает." },
  { k: "rehearsedMove", name: "Домашняя заготовка", group: "gold", desc: "Удары игрока по самому первому мячу матча получают ×2 до конца жизни этого мяча." },
];
const footballSchoolPrices = {
  bronze: 100000,
  silver: 250000,
  gold: 500000,
};
function getFootballSchoolSkillPrice(skill) {
  return footballSchoolPrices[skill.group];
}
function getAudienceMultiplier() {
  return (footballSchoolData.skills.star || 0) > 0 ? 2 : 1;
}
function getViewerCapacity() {
  return ((data.lvls.viewer || 0) + (data.lvls.vStand || 0) * 10) * getAudienceMultiplier();
}
function getFanCount() {
  return ((data.lvls.fan || 0) + (data.lvls.fSec || 0) * 10) * getAudienceMultiplier();
}

function normalizeFootballSchoolData(saved) {
  const skills = {};
  footballSchoolSkills.forEach((skill) => {
    skills[skill.k] = saved?.skills?.[skill.k] > 0 ? 1 : 0;
  });
  const unlocked = saved?.unlocked === true || Object.values(skills).some((learned) => learned === 1);
  return { skills, unlocked };
}
let footballSchoolData = normalizeFootballSchoolData();
let footballSchoolReturnFocus = null;

function updateFootballSchoolButton() {
  const button = document.getElementById("open-football-school-btn");
  const unlocked = (data.lvls.footballSchool || 0) > 0 && !!document.getElementById("football-school-dialog");
  if (button) button.style.display = unlocked ? "inline-flex" : "none";
  if (!unlocked) closeFootballSchoolMenu();
}
function updateFootballSchoolMenu() {
  const wallet = document.getElementById("football-school-xp");
  if (wallet) wallet.textContent = Math.floor(data.xp).toLocaleString("ru-RU");
  footballSchoolSkills.forEach((skill) => {
    const learned = footballSchoolData.skills[skill.k] === 1;
    const price = getFootballSchoolSkillPrice(skill);
    const statusEl = document.getElementById(`school-status-${skill.k}`);
    const button = document.getElementById(`school-buy-${skill.k}`);
    if (!statusEl || !button) return;
    const card = button.closest(".school-skill-card");
    card?.classList.toggle("is-learned", learned);
    card?.classList.toggle("is-maxed", learned);
    statusEl.textContent = learned ? "Изучено" : "Не изучено";
    button.textContent = learned ? "MAX" : `Изучить · ${price.toLocaleString("ru-RU")} XP`;
    const needsFootballer = skill.k === "graduates" && (data.lvls.footy || 0) < 1;
    if (!learned && needsFootballer) button.textContent = "Нужен хотя бы 1 футболист";
    button.disabled = learned || data.xp < price || needsFootballer;
  });
}
function initFootballSchoolMenu() {
  // Pages sharing game.js may predate the school markup.
  if (!document.getElementById("football-school-dialog")) {
    document.body.insertAdjacentHTML("beforeend", `<dialog id="football-school-dialog" aria-labelledby="football-school-title">
      <div class="school-header">
        <h1 id="football-school-title">ФУТБОЛЬНАЯ ШКОЛА</h1>
        <button type="button" id="close-football-school-btn">НАЗАД</button>
      </div>
      <p class="school-wallet">Текущий XP: <b id="football-school-xp">0</b></p>
      <p class="school-notice">Прогресс школы сохраняется после перерождения. Все 9 навыков изучаются один раз. Используйте «СОХРАНИТЬ» в меню для записи прогресса.</p>
      <div class="school-groups">
        <section class="school-group school-bronze"><h2>BRONZE</h2><div id="school-bronze-skills"></div></section>
        <section class="school-group school-silver"><h2>SILVER</h2><div id="school-silver-skills"></div></section>
        <section class="school-group school-gold"><h2>GOLD</h2><div id="school-gold-skills"></div></section>
      </div>
    </dialog>`);
  }
  if (!document.getElementById("open-football-school-btn")) {
    const sidebar = document.querySelector(".save-game-wrap");
    if (!sidebar) return;
    sidebar.insertAdjacentHTML("beforeend", '<button id="open-football-school-btn" class="start-match-btn school-menu-btn" style="display: none">ФУТБОЛЬНАЯ ШКОЛА</button>');
  }
  ["bronze", "silver", "gold"].forEach((group) => {
    const container = document.getElementById(`school-${group}-skills`);
    container.innerHTML = footballSchoolSkills.filter((skill) => skill.group === group)
      .map((skill) => `<article class="school-skill-card">
        <h3>${skill.name}</h3><p>${skill.desc}</p>
        <span id="school-status-${skill.k}"></span>
        <button type="button" id="school-buy-${skill.k}"></button>
      </article>`).join("");
  });
  footballSchoolSkills.forEach((skill) => {
    document.getElementById(`school-buy-${skill.k}`).addEventListener("click", () => buyFootballSchoolSkill(skill.k));
  });
  document.getElementById("open-football-school-btn").addEventListener("click", openFootballSchoolMenu);
  document.getElementById("close-football-school-btn").addEventListener("click", closeFootballSchoolMenu);
  document.getElementById("football-school-dialog").addEventListener("cancel", (event) => {
    event.preventDefault();
    closeFootballSchoolMenu();
  });
  updateFootballSchoolButton();
  updateFootballSchoolMenu();
}
function openFootballSchoolMenu() {
  if ((data.lvls.footballSchool || 0) <= 0) return;
  const dialog = document.getElementById("football-school-dialog");
  if (!dialog || dialog.open) return;
  footballSchoolReturnFocus = document.activeElement;
  updateFootballSchoolMenu();
  dialog.showModal();
  if (typeof markSectionVisited === "function") markSectionVisited("school");
  document.getElementById("close-football-school-btn").focus();
}
function closeFootballSchoolMenu() {
  const dialog = document.getElementById("football-school-dialog");
  if (!dialog?.open) return;
  dialog.close();
  if (footballSchoolReturnFocus?.getClientRects().length) footballSchoolReturnFocus.focus();
}
function buyFootballSchoolSkill(key) {
  if ((data.lvls.footballSchool || 0) <= 0) return;
  const skill = footballSchoolSkills.find((item) => item.k === key);
  if (!skill) return;
  if (footballSchoolData.skills[key] === 1) return;
  if (key === "graduates" && (data.lvls.footy || 0) < 1) return;
  const price = getFootballSchoolSkillPrice(skill);
  if (data.xp < price) return;
  data.xp -= price;
  footballSchoolData.skills[key] = 1;
  updateUI();
  updateFootballSchoolMenu();
}

const HYDROMETCENTER_DIRECTIONS = [
  { key: "rain", name: "Дождь / Весна" },
  { key: "autumn", name: "Осень" },
  { key: "snow", name: "Снег / Зима" },
  { key: "night", name: "Ночь" },
];
const HYDROMETCENTER_UNLOCK_COST = 250000;
const HYDROMETCENTER_MAX_CHANCE = 33;
const HYDROMETCENTER_MIN_CHANCE = 1;
const HYDROMETCENTER_TOTAL_LIMIT = 99;
const HYDROMETCENTER_BASE_CHANCES = { rain: 10, autumn: 1, snow: 1, night: 1 };
const HYDROMETCENTER_PRESENTER_IMAGES = {
  normal: "match/girl/girl_summer.png",
  rain: "match/girl/girl_rain.png",
  autumn: "match/girl/girl_fall.png",
  snow: "match/girl/girl_winter.png",
  night: "match/girl/girl_night.png",
};
let hydrometcenterPresenterWeather = "normal";

function updateHydrometcenterPresenter() {
  const image = document.getElementById("hydrometcenter-presenter-image");
  if (!image) return;
  const chances = { normal: 100 - getHydrometcenterTotalChance(), ...hydrometcenterData.chances };
  const maximum = Math.max(...Object.values(chances));
  const leaders = Object.keys(chances).filter((key) => chances[key] === maximum);
  if (leaders.length === 1) hydrometcenterPresenterWeather = leaders[0];
  const source = HYDROMETCENTER_PRESENTER_IMAGES[hydrometcenterPresenterWeather] || HYDROMETCENTER_PRESENTER_IMAGES.normal;
  if (image.getAttribute("src") !== source) image.src = source;
}

function normalizeHydrometcenterData(saved) {
  const unlocked = {};
  const chances = {};
  const customized = {};
  let remaining = HYDROMETCENTER_TOTAL_LIMIT;
  HYDROMETCENTER_DIRECTIONS.forEach(({ key }) => {
    const previouslyUnlocked = typeof saved?.unlocked?.[key] === "boolean"
      ? saved.unlocked[key] : saved?.levels?.[key] > 0;
    unlocked[key] = key === "rain" || previouslyUnlocked;
    const chance = saved?.chances?.[key];
    // Legacy saves with an explicit percentage retain it for unlocked directions.
    customized[key] = unlocked[key] && Number.isFinite(chance) &&
      (saved?.customized ? saved.customized[key] === true : previouslyUnlocked);
    if (!customized[key]) {
      chances[key] = HYDROMETCENTER_BASE_CHANCES[key];
      remaining -= chances[key];
    } else {
      // Reserve the minimum for every custom direction before distributing the rest.
      chances[key] = HYDROMETCENTER_MIN_CHANCE;
      remaining -= HYDROMETCENTER_MIN_CHANCE;
    }
  });
  // Reserve every untouched natural chance before clamping custom values.
  HYDROMETCENTER_DIRECTIONS.forEach(({ key }) => {
    if (!customized[key]) return;
    const extra = Math.max(0, Math.min(
      Math.floor(saved.chances[key]) - HYDROMETCENTER_MIN_CHANCE,
      HYDROMETCENTER_MAX_CHANCE - HYDROMETCENTER_MIN_CHANCE,
      remaining,
    ));
    chances[key] += extra;
    remaining -= extra;
  });
  return { unlocked, chances, customized, tutorialSeen: saved?.tutorialSeen === true };
}

let hydrometcenterData = normalizeHydrometcenterData();
let hydrometcenterReturnFocus = null;

function canUnlockHydrometcenter() {
  return (data.lvls.freezingTime || 0) >= 1;
}

function getHydrometcenterTotalChance() {
  return HYDROMETCENTER_DIRECTIONS.reduce((sum, { key }) => sum + hydrometcenterData.chances[key], 0);
}

function setHydrometcenterChance(key, value) {
  if (!(data.lvls.hydrometcenter > 0) || !HYDROMETCENTER_DIRECTIONS.some((direction) => direction.key === key)) return;
  if (!hydrometcenterData.unlocked[key]) return;
  const requested = Number(value);
  if (!Number.isFinite(requested)) return;
  const otherTotal = getHydrometcenterTotalChance() - hydrometcenterData.chances[key];
  hydrometcenterData.chances[key] = Math.max(HYDROMETCENTER_MIN_CHANCE, Math.min(
    Math.floor(requested),
    HYDROMETCENTER_MAX_CHANCE,
    HYDROMETCENTER_TOTAL_LIMIT - otherTotal,
  ));
  hydrometcenterData.customized[key] = true;
  updateHydrometcenterMenu();
}

function unlockHydrometcenterDirection(key) {
  if (!(data.lvls.hydrometcenter > 0) || !HYDROMETCENTER_DIRECTIONS.some((direction) => direction.key === key)) return;
  if (hydrometcenterData.unlocked[key] || data.xp < HYDROMETCENTER_UNLOCK_COST) return;
  data.xp -= HYDROMETCENTER_UNLOCK_COST;
  hydrometcenterData.unlocked[key] = true;
  updateUI();
}

function updateHydrometcenterMenu() {
  updateHydrometcenterPresenter();
  const total = getHydrometcenterTotalChance();
  const remaining = HYDROMETCENTER_TOTAL_LIMIT - total;
  const unlocked = (data.lvls.hydrometcenter || 0) > 0;
  const button = document.getElementById("open-hydrometcenter-btn");
  if (button) button.style.display = unlocked ? "inline-flex" : "none";
  const dialog = document.getElementById("hydrometcenter-dialog");
  if (!unlocked && dialog?.open) closeHydrometcenterMenu();
  HYDROMETCENTER_DIRECTIONS.forEach(({ key }) => {
    const directionUnlocked = hydrometcenterData.unlocked[key];
    const maximum = directionUnlocked ? HYDROMETCENTER_MAX_CHANCE : 0;
    const available = Math.min(maximum, hydrometcenterData.chances[key] + remaining);
    const status = document.getElementById(`hydrometcenter-status-${key}`);
    if (status) status.textContent = directionUnlocked ? "Открыто" : "Закрыто";
    const sector = document.getElementById(`hydrometcenter-sector-${key}`);
    if (sector) sector.classList.toggle("hydrometcenter-sector-locked", !directionUnlocked);
    const selected = document.getElementById(`hydrometcenter-chance-${key}`);
    if (selected) selected.textContent = `${hydrometcenterData.chances[key]}%`;
    const source = document.getElementById(`hydrometcenter-source-${key}`);
    if (source) source.textContent = hydrometcenterData.customized[key] ? "Выбрано" : "Естественный шанс";
    const cap = document.getElementById(`hydrometcenter-max-${key}`);
    if (cap) cap.textContent = `${maximum}%`;
    const availableStatus = document.getElementById(`hydrometcenter-available-${key}`);
    if (availableStatus) availableStatus.textContent = `${available}%`;
    const slider = document.getElementById(`hydrometcenter-slider-${key}`);
    if (slider) {
      slider.min = HYDROMETCENTER_MIN_CHANCE;
      slider.max = directionUnlocked ? available : HYDROMETCENTER_BASE_CHANCES[key];
      slider.value = hydrometcenterData.chances[key];
      slider.disabled = !unlocked || !directionUnlocked;
      slider.setAttribute("aria-valuetext", !directionUnlocked
        ? `Естественный шанс ${HYDROMETCENTER_BASE_CHANCES[key]}%. Откройте направление для настройки.`
        : `${hydrometcenterData.chances[key]}%`);
    }
    const buyButton = document.getElementById(`hydrometcenter-buy-${key}`);
    if (buyButton) {
      buyButton.hidden = directionUnlocked;
      buyButton.textContent = `Открыть · ${HYDROMETCENTER_UNLOCK_COST.toLocaleString("ru-RU")} XP`;
      buyButton.disabled = !unlocked || directionUnlocked || data.xp < HYDROMETCENTER_UNLOCK_COST;
    }
  });
  const normal = document.getElementById("hydrometcenter-normal-chance");
  if (normal) normal.textContent = `${100 - total}%`;
  ["normal", "rain", "snow", "autumn", "night"].forEach((key) => {
    const forecast = document.getElementById(`hydrometcenter-forecast-${key}`);
    if (forecast) forecast.textContent = `${key === "normal" ? 100 - total : hydrometcenterData.chances[key]}%`;
  });
  const totalStatus = document.getElementById("hydrometcenter-total-chance");
  if (totalStatus) totalStatus.textContent = `${total}% / ${HYDROMETCENTER_TOTAL_LIMIT}%`;
  const wallet = document.getElementById("hydrometcenter-xp");
  if (wallet) wallet.textContent = Math.floor(data.xp).toLocaleString("ru-RU");
  const normalSummary = document.getElementById("hydrometcenter-normal-summary");
  if (normalSummary) normalSummary.textContent = `${100 - total}%`;
  const free = document.getElementById("hydrometcenter-free-chance");
  if (free) free.textContent = `${remaining}%`;
  const budgetStatus = document.getElementById("hydrometcenter-budget-status");
  if (budgetStatus) {
    budgetStatus.textContent = remaining === 0 ? "Лимит исчерпан" : "\u00a0";
    budgetStatus.style.visibility = remaining === 0 ? "visible" : "hidden";
  }
  if (dialog) dialog.classList.toggle("hydrometcenter-limit-full", remaining === 0);
}

function openHydrometcenterMenu() {
  if (!(data.lvls.hydrometcenter > 0)) return;
  const dialog = document.getElementById("hydrometcenter-dialog");
  if (!dialog || dialog.open) return;
  hydrometcenterReturnFocus = document.activeElement;
  updateHydrometcenterMenu();
  dialog.showModal();
  if (typeof markSectionVisited === "function") markSectionVisited("weather");
  if (typeof beginHydrometcenterTutorial === "function") beginHydrometcenterTutorial().catch(error => console.error("Weather tutorial failed", error));
}

function closeHydrometcenterMenu() {
  const dialog = document.getElementById("hydrometcenter-dialog");
  if (dialog?.open) dialog.close();
  if (hydrometcenterReturnFocus?.getClientRects().length) hydrometcenterReturnFocus.focus();
}

function initHydrometcenterMenu() {
  if (!document.getElementById("open-hydrometcenter-btn")) {
    document.querySelector(".save-game-wrap")?.insertAdjacentHTML("beforeend",
      '<button type="button" id="open-hydrometcenter-btn" class="start-match-btn hydrometcenter-menu-btn" style="display: none">ГИДРОМЕТЦЕНТР</button>');
  }
  if (!document.getElementById("hydrometcenter-dialog")) {
    document.body.insertAdjacentHTML("beforeend", `<dialog id="hydrometcenter-dialog" aria-labelledby="hydrometcenter-title">
      <div class="hydrometcenter-compass" aria-label="Регулятор погоды">
      <header class="hydrometcenter-header">
        <div><h1 id="hydrometcenter-title">ГИДРОМЕТЦЕНТР</h1><span class="hydrometcenter-eyebrow">ПРОГНОЗ НА ВАШИХ УСЛОВИЯХ</span></div>
      </header>
      <div class="hydrometcenter-summary" aria-live="polite">
        <div><span>Текущий XP</span><b id="hydrometcenter-xp">0</b></div>
        <div><span>Обычная погода</span><b id="hydrometcenter-normal-summary">100%</b></div>
        <div><span>Спецпогода</span><b id="hydrometcenter-total-chance">0% / 99%</b></div>
        <div><span>Свободно</span><b id="hydrometcenter-free-chance">99%</b></div>
      </div>
        <section class="hydrometcenter-sun" aria-label="Обычная погода">
          <span class="hydrometcenter-sun-icon" aria-hidden="true">☀</span>
          <h2>Обычная погода</h2>
          <strong id="hydrometcenter-normal-chance">100%</strong>
          <span class="hydrometcenter-auto">Рассчитывается автоматически</span>
          <p id="hydrometcenter-budget-status" role="status">Свободный запас для направлений</p>
        </section>
        ${HYDROMETCENTER_DIRECTIONS.map(({ key, name }) => `<section id="hydrometcenter-sector-${key}" class="hydrometcenter-sector hydrometcenter-${key}" aria-labelledby="hydrometcenter-name-${key}">
          <div class="hydrometcenter-sector-heading"><h2 id="hydrometcenter-name-${key}"><span aria-hidden="true">${{ rain: "☂", autumn: "❧", snow: "❄", night: "☾" }[key]}</span> ${name}</h2><span id="hydrometcenter-status-${key}" class="hydrometcenter-status">Закрыто</span></div>
          <div class="hydrometcenter-selection"><span id="hydrometcenter-source-${key}">Естественный шанс</span><output id="hydrometcenter-chance-${key}" for="hydrometcenter-slider-${key}">${HYDROMETCENTER_BASE_CHANCES[key]}%</output></div>
          <p id="hydrometcenter-details-${key}" class="hydrometcenter-caps">База: ${HYDROMETCENTER_BASE_CHANCES[key]}%<br>Предел настройки: <b id="hydrometcenter-max-${key}">0%</b><br>Доступно до: <b id="hydrometcenter-available-${key}">0%</b></p>
          <input id="hydrometcenter-slider-${key}" type="range" min="1" max="${HYDROMETCENTER_BASE_CHANCES[key]}" step="1" value="${HYDROMETCENTER_BASE_CHANCES[key]}" disabled aria-orientation="${key === "night" || key === "snow" ? "vertical" : "horizontal"}" aria-label="Вероятность: ${name}" aria-describedby="hydrometcenter-details-${key}" />
          <div class="hydrometcenter-purchase-slot"><button type="button" id="hydrometcenter-buy-${key}">Открыть · 250 000 XP</button></div>
        </section>`).join("")}
      <figure class="hydrometcenter-presenter">
        <div class="hydrometcenter-forecast-board">
          ${[
            ["normal", "☀️", "Солнце"],
            ["rain", "🌧️", "Дождь"],
            ["snow", "🌨️", "Снег"],
            ["autumn", "🍂", "Осень"],
            ["night", "🌙", "Ночь"],
          ].map(([key, icon, name]) => `<div class="hydrometcenter-forecast-row"><span class="hydrometcenter-forecast-icon">${icon}</span><span>${name}</span><b id="hydrometcenter-forecast-${key}"></b></div>`).join("")}
        </div>
        <button id="hydrometcenter-presenter-button" type="button" aria-label="Поговорить с прогнозисткой"><img id="hydrometcenter-presenter-image" class="hydrometcenter-presenter-image" src="match/girl/girl_summer.png" alt="Прогнозистка" draggable="false" /></button>
      </figure>
      <div class="hydrometcenter-actions">
      <button type="button" id="close-hydrometcenter-btn">НАЗАД</button>
      </div>
      </div>
    </dialog>`);
  }
  document.getElementById("open-hydrometcenter-btn")?.addEventListener("click", openHydrometcenterMenu);
  document.getElementById("close-hydrometcenter-btn").addEventListener("click", closeHydrometcenterMenu);
  HYDROMETCENTER_DIRECTIONS.forEach(({ key }) => {
    document.getElementById(`hydrometcenter-slider-${key}`).addEventListener("input", (event) => setHydrometcenterChance(key, event.target.value));
    document.getElementById(`hydrometcenter-buy-${key}`).addEventListener("click", () => unlockHydrometcenterDirection(key));
  });
  document.getElementById("hydrometcenter-dialog").addEventListener("close", () => {
    if (hydrometcenterReturnFocus?.getClientRects().length) hydrometcenterReturnFocus.focus();
  });
  updateHydrometcenterMenu();
}

function updateJewelryButton() {
  const btn = document.getElementById("open-jewelry-btn");
  if (!btn) return;

  btn.style.display = (data.lvls.jewelry || 0) > 0 ? "inline-flex" : "none";
}
function updateJewelryMenu() {
  const coinsEl = document.getElementById("jewelry-coins");
  const gemsEl = document.getElementById("jewelry-gems");

  if (coinsEl) coinsEl.innerText = Math.floor(data.coins || 0);
  if (gemsEl) gemsEl.innerText = Math.floor(data.gems || 0);
}

function openJewelryMenu() {
  if ((data.lvls.jewelry || 0) <= 0) return;

  const overlay = document.getElementById("jewelry-menu-overlay");
  if (!overlay) return;

  updateJewelryMenu();
  overlay.style.display = "flex";
  if (typeof markSectionVisited === "function") markSectionVisited("jewelry");
}

function closeJewelryMenu() {
  const overlay = document.getElementById("jewelry-menu-overlay");
  if (!overlay) return;

  overlay.style.display = "none";
  if (typeof scheduleWizardStory === "function") scheduleWizardStory();
}

function buyJewelryGems(amount) {
  if ((data.lvls.jewelry || 0) <= 0) return;

  const pricePerGem = 200;

  let gemAmount;

  if (amount === "max") {
    gemAmount = Math.floor((data.coins || 0) / pricePerGem);
  } else {
    gemAmount = Number(amount);
  }

  if (!gemAmount || gemAmount <= 0) {
    showGameMessage("❌ НЕДОСТАТОЧНО МОНЕТ", "Для покупки 1💎 нужно 200🟡.");
    return;
  }

  const totalPrice = gemAmount * pricePerGem;

  if (data.coins < totalPrice) {
    showGameMessage(
      "❌ НЕДОСТАТОЧНО МОНЕТ",
      `Для покупки ${gemAmount}💎 нужно ${totalPrice}🟡.`,
    );
    return;
  }

  data.coins -= totalPrice;
  data.gems += gemAmount;
  if (typeof recordWizardGemReceipt === "function") recordWizardGemReceipt(gemAmount);

  updateUI();
  updateJewelryMenu();
}
function sellJewelryGems(amount) {
  if ((data.lvls.jewelry || 0) <= 0) return;

  const coinsPerGem = 50;

  let gemAmount;

  if (amount === "max") {
    gemAmount = Math.floor(data.gems || 0);
  } else {
    gemAmount = Number(amount);
  }

  if (!gemAmount || gemAmount <= 0) {
    showGameMessage("❌ НЕТ КРИСТАЛЛОВ", "У вас нет кристаллов для продажи.");
    return;
  }

  if (data.gems < gemAmount) {
    showGameMessage(
      "❌ НЕДОСТАТОЧНО КРИСТАЛЛОВ",
      `Для этой продажи нужно ${gemAmount}💎.`,
    );
    return;
  }

  const totalCoins = gemAmount * coinsPerGem;

  data.gems -= gemAmount;
  data.coins += totalCoins;

  updateUI();
  updateJewelryMenu();
}

function showCompetitionEnemyCard() {
  const wrap = document.getElementById("competition-enemy-card-wrap");
  if (!wrap) return;

  const enemy =
    competitionLevels.find((lvl) => lvl.key === data.competition.selected) ||
    competitionLevels[0];

  let cardClass = "card-base";

  if (enemy.ovr >= 110) {
    cardClass = "card-legend";
  } else if (enemy.ovr >= 100) {
    cardClass = "card-icon";
  } else if (enemy.ovr >= 94) {
    cardClass = "card-diamond";
  } else if (enemy.ovr >= 85) {
    cardClass = "card-platinum";
  } else if (enemy.ovr >= 75) {
    cardClass = "card-gold";
  } else if (enemy.ovr >= 65) {
    cardClass = "card-silver";
  } else if (enemy.ovr >= 50) {
    cardClass = "card-bronze";
  }

  wrap.innerHTML = `
    <div class="player-card ${cardClass}" id="competition-enemy-card-ui">
      <div class="player-card-top-left">
        <div class="player-card-ovr">${enemy.ovr}</div>
        <img class="player-card-flag" src="${enemy.flag}" alt="flag" />
      </div>

      <div class="player-card-avatar">
        <div class="player-card-preview-manual">
          <img
            src="${enemy.opponent}"
            alt="${enemy.name}"
            class="competition-enemy-portrait"
          />
        </div>
      </div>

      <div class="player-card-header">${enemy.name}</div>

      <div class="player-card-stats">
        <div class="player-stat-row">
          <span>Сила удара</span>
          <b>${getCompetitionEnemyPower(enemy)}</b>
        </div>

        <div class="player-stat-row">
          <span>Шанс крита</span>
          <b>${Math.round(enemy.stats.critChance * 100)}%</b>
        </div>

        <div class="player-stat-row">
          <span>Сила крита</span>
          <b>x${enemy.stats.critMult}</b>
        </div>

        <div class="player-stat-row">
          <span>Скорость</span>
          <b>${enemy.stats.speed}с</b>
        </div>

        <div class="player-stat-row">
          <span>Special</span>
          <b>${enemy.special?.chance ? Math.round(enemy.special.chance * 100) + "%" : "—"}</b>
        </div>
      </div>
    </div>
  `;

  wrap.style.display = "block";
}

function hideCompetitionEnemyCard() {
  const wrap = document.getElementById("competition-enemy-card-wrap");
  if (!wrap) return;

  wrap.innerHTML = "";
  wrap.style.display = "none";
}

const SAVE_KEY = "footballJourneySave_v1";

function saveGame(notify = true) {
  try {
    syncAmuletInventorySlots();
    syncFootballerAppearances();
    const saveData = {
      data,
      playerSettings,
      matchHistory,
      playerCreated,
      prestigeData,
      footballSchoolData,
      footballerAppearances,
      hydrometcenterData,
      hydrometcenterPresenterWeather,
      amuletData,
      wizardStoryData,
      wizardRebirthData,
      ...(typeof sectionVisitData !== "undefined" ? {sectionVisitData} : {}),
      almanacData,
      savedAt: Date.now(),
    };

    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));

    if (notify !== false) showGameMessage?.(
      "✅ ИГРА СОХРАНЕНА",
      "Прогресс, игрок и рекорды успешно сохранены.",
    );

    console.log("Игра сохранена");
    return true;
  } catch (e) {
    console.error("Ошибка сохранения:", e);
    return false;
  }
}

function hasSaveGame() {
  return localStorage.getItem(SAVE_KEY) !== null;
}

function loadGame() {
  try {
    const rawSave = localStorage.getItem(SAVE_KEY);
    if (!rawSave) return false;

    const saveData = JSON.parse(rawSave);
    if (!saveData) return false;

    if (saveData.data) {
      data = mergeSaveData(data, saveData.data);
    }

    if (saveData.playerSettings) {
      playerSettings = {
        ...playerSettings,
        ...saveData.playerSettings,
      };
    }
    if (saveData.matchHistory) {
      matchHistory = {
        records: {
          ...matchHistory.records,
          ...(saveData.matchHistory.records || {}),
        },

        lifeRecords: {
          ...matchHistory.lifeRecords,
          ...(saveData.matchHistory.lifeRecords || {}),
        },

        last: {
          ...matchHistory.last,
          ...(saveData.matchHistory.last || {}),
        },

        total: {
          ...matchHistory.total,
          ...(saveData.matchHistory.total || {}),
        },
      };
    }

    if (saveData.prestigeData && typeof prestigeData !== "undefined") {
      prestigeData = {
        ...prestigeData,
        ...saveData.prestigeData,

        skills: {
          ...prestigeData.skills,
          ...(saveData.prestigeData.skills || {}),
        },
      };
    }
    footballSchoolData = normalizeFootballSchoolData(saveData.footballSchoolData);
    hydrometcenterData = normalizeHydrometcenterData(saveData.hydrometcenterData);
    amuletData = normalizeAmuletData(saveData.amuletData);
    wizardStoryData = normalizeWizardStoryData(saveData.wizardStoryData, saveData);
    wizardRebirthData = normalizeWizardRebirthData(saveData.wizardRebirthData, saveData);
    if (typeof normalizeSectionVisitData === "function") sectionVisitData = normalizeSectionVisitData(saveData.sectionVisitData, saveData);
    prestigeResetRequired = wizardRebirthData.pendingReset;
    if (wizardRebirthData.trainingSeen) {
      amuletData.wizardUnlocked = true;
      if (wizardRebirthData.reason === "legacy") {
        wizardStoryData.introductionSeen = true;
        amuletData.welcomeSeen = true;
      }
    }
    almanacData = normalizeAlmanacData(saveData.almanacData, saveData.matchHistory, saveData.lastNormalMatchWeather, saveData.data);
    const almanacNotice = document.getElementById("almanac-notice");
    if (almanacNotice) almanacNotice.hidden = true;
    if (typeof resetAmuletDiscovery === "function") resetAmuletDiscovery();
    hydrometcenterPresenterWeather = Object.hasOwn(HYDROMETCENTER_PRESENTER_IMAGES, saveData.hydrometcenterPresenterWeather)
      ? saveData.hydrometcenterPresenterWeather : "normal";
    if ((data.lvls.footballSchool || 0) > 0) footballSchoolData.unlocked = true;
    footballerAppearances = Array.isArray(saveData.footballerAppearances)
      ? saveData.footballerAppearances.slice(0, 5) : [];
    restoreGraduateFootballers();
    if (syncFootballerAppearances()) {
      // Persist legacy-save migration without changing its progression or showing a save dialog.
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({ ...saveData, footballerAppearances }));
      } catch (error) {
        console.warn("Не удалось сохранить внешность футболистов", error);
      }
    }
    playerCreated = !!saveData.playerCreated;

    currentFlagIndex = AVAILABLE_FLAGS.indexOf(playerSettings.country);
    if (currentFlagIndex < 0) currentFlagIndex = 0;

    renderPlayerPreview();
    renderFlagPreview();
    updatePlayerCard();
    updateUI();
    updateMenuHistoryPanels();

    createVisualPlayer(
      32,
      73,
      playerSettings.head,
      playerSettings.shirtColor,
      playerSettings.shortsColor,
      playerSettings.socksColor,
    );

    console.log("Игра загружена");
    return true;
  } catch (e) {
    console.error("Ошибка загрузки:", e);
    return false;
  }
}

function mergeSaveData(defaultData, savedData) {
  const previous = savedData.competition || {};
  const legacyOrder = !Object.hasOwn(previous.unlocked || {}, "space");
  const selected = competitionLevels.some(level => level.key === previous.selected) ? previous.selected
    : legacyOrder && previous.currentLevel === 9 ? "unknown"
    : competitionLevels[previous.currentLevel]?.key || "spain";
  return {
    ...defaultData,
    ...savedData,

    competition: {
      ...defaultData.competition,
      ...(savedData.competition || {}),
      selected,
      currentLevel: competitionLevels.findIndex(level => level.key === selected),

      unlocked: {
        ...defaultData.competition.unlocked,
        ...(savedData.competition?.unlocked || {}),
        space: previous.unlocked?.space === true || previous.firstClear?.france === true || previous.unlocked?.unknown === true,
        unknown: previous.unlocked?.unknown === true || (legacyOrder && previous.firstClear?.france === true),
      },

      firstClear: Object.fromEntries(competitionLevels.map(({key}) =>
        [key, savedData.competition?.firstClear?.[key] === true])),
    },

    lvls: {
      ...defaultData.lvls,
      ...(savedData.lvls || {}),
    },

    max: {
      ...defaultData.max,
      ...(savedData.max || {}),
    },

    costs: {
      ...defaultData.costs,
      ...(savedData.costs || {}),
    },
  };
}

function updateStandVisibility() {
  const stand = document.querySelector(".field-stand-left");
  const fanStand = document.querySelector(".field-stand-right");
  if (stand) stand.hidden = currentMode === "competition" || !(data.lvls.vStand > 0);
  if (fanStand) {
    fanStand.hidden = currentMode === "competition" || !(data.lvls.fSec > 0);
    fanStand.src = isNightMatch() ? "match/fan_stand_night.png" : "match/fan_stand.png";
  }
}

function updateUI() {
  updateStandVisibility();
  renderFootballers();
  document.getElementById("total-xp").innerText = Math.floor(data.xp);
  document.getElementById("total-coins").innerText = Math.floor(data.coins);
  document.getElementById("total-gems").innerText = Math.floor(data.gems || 0);

  if (typeof updatePlayerCardStats === "function") {
    updatePlayerCardStats();
  }

  if (typeof updatePlayerCard === "function") {
    updatePlayerCard();
  }
  if (typeof updateMenuHistoryPanels === "function") {
    updateMenuHistoryPanels();
  }

  nodeData.forEach((n) => {
    const el = document.getElementById(n.id);
    const isMax = data.lvls[n.k] >= data.max[n.k];
    let canSee = false;

    // ЛОГИКА ВИДИМОСТИ
    if (n.k === "click") canSee = true;

    // От Силы удара
    if (n.k === "friend" || n.k === "reaction" || n.k === "crit") {
      canSee = data.lvls.click >= 2;
    }

    // Левая ветка друга
    if (n.k === "fCrit" || n.k === "viewer") canSee = data.lvls.friend >= 1;
    if (n.k === "fCoin" || n.k === "friendPower") canSee = data.lvls.fCrit >= 1;
    if (n.k === "friendSpeed") canSee = data.lvls.friendPower >= 1;

    // Ветка зрителей
    if (n.k === "vStand" || n.k === "fan") canSee = data.lvls.viewer >= 1;
    if (n.k === "adCampaign") canSee = data.lvls.vStand >= 1;
    if (n.k === "record") canSee = data.lvls.adCampaign >= 1;
    if (n.k === "attr" || n.k === "drink" || n.k === "fSec")
      canSee = data.lvls.fan >= 1;
    if (n.k === "techniqueShot") canSee = data.lvls.drink >= 1;
    if (n.k === "vip") canSee = data.lvls.fSec >= 1;
    if (n.k === "jewelry") {
      canSee = (data.lvls.vip || 0) >= 1 || (data.lvls.competition || 0) >= 1;
    }

    // Правая верхняя ветка от Реакции
    if (n.k === "reflex" || n.k === "delay" || n.k === "multiBall")
      canSee = data.lvls.reaction >= 1;

    if (n.k === "footy") canSee = data.lvls.equip >= 1 || data.lvls.footy > 0;

    if (n.k === "time") canSee = data.lvls.delay >= 1;
    if (n.k === "timeCoin") canSee = data.lvls.delay >= 1;
    if (n.k === "crystalTime") canSee = data.lvls.time >= 1;

    // Правая ветка профессии
    if (n.k === "reward") canSee = data.lvls.footy >= 1;
    if (n.k === "footballSchool") canSee = data.lvls.footy >= 1 || data.lvls.footballSchool > 0;

    if (n.k === "bigReward" || n.k === "personalReward")
      canSee = data.lvls.reward >= 1;
    if (n.k === "defectiveBalls") canSee = data.lvls.shockwave >= 1;
    if (n.k === "telekinesis") canSee = data.lvls.reflex >= 1;
    if (n.k === "clone") canSee = data.lvls.telekinesis >= 1;
    if (n.k === "competition") canSee = data.lvls.personalReward >= 1;

    // Нижняя ветка критов
    if (n.k === "cCoin") canSee = data.lvls.crit >= 1;
    if (n.k === "midas") canSee = data.lvls.cCoin >= 1;

    // Ветка Мидаса
    if (n.k === "midasCrit") canSee = data.lvls.midas >= 1;

    // Новая ветка мячей
    if (n.k === "specialReaction" || n.k === "fireBall" || n.k === "equip")
      canSee = data.lvls.multiBall >= 1;

    if (n.k === "specialCrit" || n.k === "freezing")
      canSee = data.lvls.specialReaction >= 1;
    if (n.k === "freezingTime") canSee = data.lvls.freezing >= 1;
    if (n.k === "hydrometcenter") canSee = canUnlockHydrometcenter() || data.lvls.hydrometcenter > 0;

    if (n.k === "goldBall" || n.k === "piggy") canSee = data.lvls.fireBall >= 1;
    if (n.k === "surprisePiggy" || n.k === "shockwave")
      canSee = data.lvls.piggy >= 1;

    if (n.k === "crystalBall") canSee = data.lvls.goldBall >= 1;

    if (n.k === "synergy") canSee = data.lvls.crystalBall >= 1;

    el.classList.toggle("visible", canSee);
    el.classList.toggle("maxed", isMax);
    document.getElementById(`lvl-${n.k}`).innerText = isMax
      ? "MAX"
      : `${data.lvls[n.k]}/${data.max[n.k]}`;

    let icon = n.cur === "xp" ? "🔹" : "🟡";
    document.getElementById(`c-${n.k}`).innerHTML = isMax
      ? "✓"
      : n.k === "competition"
        ? `🟡 1k<br>🔹100k`
        : `${icon} ${data.costs[n.k]}`;

    if (!isMax) {
      let afford = (n.cur === "xp" ? data.xp : data.coins) >= data.costs[n.k];
      el.classList.toggle("disabled", !afford);
    }
  });
  updateLiveStats();
  updatePlayerCardStats();
  updateCompetitionButton();
  updateJewelryButton();
  updateFootballSchoolButton();
  updateFootballSchoolMenu();

  updateHydrometcenterMenu();

  if (typeof checkWizardRebirthUnlocks === "function") checkWizardRebirthUnlocks();
  if (typeof checkWizardHexUnlock === "function") checkWizardHexUnlock();
  if (typeof updatePrestigeButton === "function") {
    updatePrestigeButton();
  }
  if (typeof updateWizardUI === "function") updateWizardUI();
  if (typeof updateInventoryAccess === "function") updateInventoryAccess();
  if (typeof updateAlmanacMenu === "function") updateAlmanacMenu();
  if (typeof updateSectionBadges === "function") updateSectionBadges();
}

function centerTreeOnClickNode() {
  const viewport = document.getElementById("tree-viewport");
  const clickNode = document.getElementById("node-click");

  if (!viewport || !clickNode) return;

  const targetLeft =
    clickNode.offsetLeft - viewport.clientWidth / 2 + clickNode.offsetWidth / 2;
  const targetTop =
    clickNode.offsetTop -
    viewport.clientHeight / 2 +
    clickNode.offsetHeight / 2;

  viewport.scrollLeft = Math.max(0, targetLeft);
  viewport.scrollTop = Math.max(0, targetTop);
}

// Reuse the ordinary per-level cost growth when restoring permanent footballers.
function getNextOrdinarySkillCost(cost) {
  return Math.ceil(cost * 1.8);
}
function restoreGraduateFootballers() {
  if (footballSchoolData.unlocked || Object.values(footballSchoolData.skills).some((learned) => learned === 1)) {
    footballSchoolData.unlocked = true;
    data.lvls.footballSchool = 1;
  }
  if (footballSchoolData.skills.graduates > 0 && (data.lvls.footy || 0) < 1) {
    data.lvls.footy++;
    data.costs.footy = getNextOrdinarySkillCost(data.costs.footy);
  }
}

function buy(type, cur) {
  if (type === "hydrometcenter" && !canUnlockHydrometcenter()) return;
  // 1. Проверка на макс. уровень
  if (data.lvls[type] >= data.max[type]) return;

  if (type === "competition") {
    const costCoin = 1000;
    const costXP = 100000;

    if (data.coins >= costCoin && data.xp >= costXP) {
      data.coins -= costCoin;
      data.xp -= costXP;
      data.lvls[type]++;
      updateUI();

      // Всплывающее окно
      showGameMessage(
        "🏆 СОСТЯЗАНИЯ ОТКРЫТЫ!",
        "Вы открыли режим состязаний.<br>Теперь вам доступны новые испытания и новые способы прогресса.",
      );
    } else {
      showGameMessage(
        "❌ Недостаточно ресурсов!",
        `Чтобы открыть состязания, нужно накопить:\n🟡 ${costCoin} монет и 🔹 ${costXP} опыта!`,
      );
    }
    return;
    // Выходим из функции
  }

  // 3. Стандартная логика для остальных навыков
  let currencyKey = cur === "xp" ? "xp" : "coins";

  if (data[currencyKey] >= data.costs[type]) {
    data[currencyKey] -= data.costs[type];
    data.lvls[type]++;
    if (type === "jewelry" && typeof requestWizardRebirthUnlock === "function") requestWizardRebirthUnlock("jewelry");
    if (type === "footballSchool") footballSchoolData.unlocked = true;
    if (type === "footy") syncFootballerAppearances();

    // Особый рост цены для Реакции
    if (type === "reaction") {
      if (data.lvls[type] === 1) {
        data.costs[type] = 1000;
      } else if (data.lvls[type] === 2) {
        data.costs[type] = 5000;
      }
    }
    // Особая цена для Рефлекса
    else if (type === "reflex") {
      const nextIndex = data.lvls[type];
      if (nextIndex < reflexCosts.length) {
        data.costs[type] = reflexCosts[nextIndex];
      }
    } else {
      data.costs[type] = getNextOrdinarySkillCost(data.costs[type]);
    }

    updateUI();
    updateKiosks();

    if (
      type === "multiBall" &&
      document.getElementById("game-screen").classList.contains("active")
    ) {
      updateMultiBalls();
    }
  }
}

function showGameMessage(title, text, buttons = null) {
  const box = document.createElement("div");
  box.className = "game-message-overlay";

  let buttonsHTML = "";

  if (buttons && buttons.length > 0) {
    buttonsHTML = `
      <div class="game-message-buttons">
        ${buttons
          .map(
            (btn, i) => `
          <button class="${btn.className || "menu-btn"}" data-btn-index="${i}">
            ${btn.text}
          </button>
        `,
          )
          .join("")}
      </div>
    `;
  } else {
    buttonsHTML = `
      <button class="menu-btn game-message-ok">
        OK
      </button>
    `;
  }

  box.innerHTML = `
    <div class="game-message-card">
      <h2>${title}</h2>
      <p>${text}</p>

      ${buttonsHTML}
    </div>
  `;

  document.body.appendChild(box);

  // ОБЫЧНЫЙ OK
  const okBtn = box.querySelector(".game-message-ok");

  if (okBtn) {
    okBtn.addEventListener("click", () => {
      box.remove();
    });
  }

  // КАСТОМНЫЕ КНОПКИ
  if (buttons && buttons.length > 0) {
    buttons.forEach((btn, index) => {
      const el = box.querySelector(`[data-btn-index="${index}"]`);

      if (!el) return;

      el.addEventListener("click", () => {
        if (btn.onClick) {
          btn.onClick();
        }

        box.remove();
      });
    });
  }
}

let gInt,
  aInt,
  ballMoveInterval,
  extraBallLifeInterval,
  extraBallSpawnInterval,
  curMs,
  totalEl,
  sCoins,
  sGems,
  sClick,
  sFriend,
  sFooty,
  xpForCoin,
  personalXpForGem,
  sSpecialCritXP,
  sBallXP,
  sBallCoins,
  sBallGems,
  sLuckCoins,
  sPiggyCoins,
  sPiggyGems,
  sFireXP,
  sComboXP,
  sGoldCoins,
  sComboCoins,
  sCrystalGems,
  sComboGems,
  sTeleXP,
  sTeleCoins,
  sTeleGems,
  sPersonalRewardGems,
  sRewardCoins,
  sMidasCoins,
  sVipGems,
  sCrystalTimeGems,
  sDogCoins,
  sDogGems,
  actualViewerCount;

let sTeleFireXP = 0;
let sTeleComboXP = 0;

let sTeleGoldCoins = 0;
let sTeleComboCoins = 0;

let sTeleCrystalGems = 0;
let sTeleComboGems = 0;

let techniqueShotInterval = null;
let techniqueShotActive = false;
let sTechniqueXP = 0;
let sFinishingXP = 0;
let followUpCritPending = false;
const techniqueShotSpawnPoints = [
  { x: 0.22, y: 0.45, scale: 0.8 },
  { x: 0.29, y: 0.45, scale: 0.8 },
  { x: 0.72, y: 0.45, scale: 0.8 },
  { x: 0.81, y: 0.45, scale: 0.8 },

  { x: 0.12, y: 0.55, scale: 0.95 },
  { x: 0.22, y: 0.55, scale: 0.95 },

  { x: 0.08, y: 0.65, scale: 1.05 },
  { x: 0.15, y: 0.65, scale: 1.05 },
  { x: 0.25, y: 0.65, scale: 1.05 },
  { x: 0.8, y: 0.65, scale: 1.05 },
];

let sShockXP = 0;
let sShockCoins = 0;
let sShockGems = 0;

let sShockFireXP = 0;
let sShockComboXP = 0;

let sShockGoldCoins = 0;
let sShockComboCoins = 0;

let sShockCrystalGems = 0;
let sShockComboGems = 0;

let extraBalls = [];
let clonePiggies = [];
let cloneSurprisePiggies = [];
let currentMainBallIndex = -1;
let currentExtraBallIndexes = [];
let mainBallMoveTimeout;
let mainBallMoveDelay = 0;
let mainBallMoveStartedAt = 0;
let sCompetitionDrain = 0;

let matchHistory = {
  records: {
    xp: 0,
    coins: 0,
    gems: 0,
    timeMs: 0,
    hits: 0,
  },

  lifeRecords: {
    xp: 0,
    coins: 0,
    gems: 0,
    timeMs: 0,
    hits: 0,
  },

  last: {
    xp: 0,
    coins: 0,
    gems: 0,
    timeMs: 0,
    hits: 0,
  },

  total: {
    xp: 0,
    coins: 0,
    gems: 0,
    timeMs: 0,
    hits: 0,
  },
};

let currentMode = "normal"; // normal | competition
let enemyScore = 0;
let enemyInt = null;

let cloneLifeInterval;
let piggySpawnInterval;
let piggyLifeInterval;
let reflexInterval;
let mouseX = 0;
let mouseY = 0;
let shockwaveTimeouts = [];
let piggyState = {
  active: false,
  hp: 0,
  maxHp: 0,
  reward: 0,
  spawnTime: 0,
  lifeTime: 0,
};
let surprisePiggySpawnInterval;
let surprisePiggyLifeInterval;
let surprisePiggyState = {
  active: false,
  hp: 0,
  maxHp: 0,
  coinReward: 0,
  gemReward: 0,
  spawnTime: 0,
  lifeTime: 0,
};
let competitionState = {
  level: 0,
  enemyScore: 0,
  enemyInterval: null,
  currentEnemy: null,
};
const competitionLevels = [
  {
    id: 0,
    key: "spain",
    country: "Spain",
    name: "Ricito",
    ovr: 80,
    bg: "competition/Spain.png",
    opponent: "competition/opponent_spa.png",
    flag: "flags/es.png",

    position: {
      right: 240,
      bottom: 120,
      scale: 0.6,
    },

    stats: {
      power: 25,
      critChance: 0.05,
      critMult: 4,
      speed: 0.25,
    },

    special: {
      name: "Counter Attack",
      chance: 0.16,
    },
  },

  {
    id: 1,
    key: "england",
    country: "England",
    name: "Jimmy",
    ovr: 82,
    bg: "competition/England.png",
    opponent: "competition/opponent_eng.png",
    flag: "flags/eng.png",

    position: {
      right: 260,
      bottom: 100,
      scale: 0.75,
    },

    stats: {
      power: 50,
      critChance: 0.1,
      critMult: 5,
      speed: 0.2,
    },

    special: {
      name: "Energy Rush",
      chance: 0.05,
      speedMultiplier: 2,
      duration: 1000,
    },
  },
  {
    id: 2,
    key: "netherlands",
    country: "Netherlands",
    name: "Pitbull",
    ovr: 84,
    bg: "competition/Netherlands.png",
    opponent: "competition/opponent_ned.png",
    flag: "flags/nl.png",

    position: {
      right: 210,
      bottom: 120,
      scale: 0.7,
    },

    stats: {
      power: 30,
      critChance: 0.01,
      critMult: 10,
      speed: 0.2,
    },

    special: {
      name: "Pitbull Bite",
      chance: 1,
      bitePower: 200,
      biteSpeed: 0.75,
      biteCritChance: 0.01,
      biteCritMult: 5,
    },
  },
  {
    id: 3,
    key: "germany",
    country: "Germany",
    name: "Hans",
    ovr: 86,
    bg: "competition/Germany.png",
    opponent: "competition/opponent_ger.png",
    flag: "flags/de.png",

    position: {
      right: 240,
      bottom: 120,
      scale: 0.78,
    },

    stats: {
      power: 50,
      critChance: 0.05,
      critMult: 5,
      speed: 0.25,
    },

    special: {
      name: "Deutsche Maschine",
      chance: 0.2,
      triggerBehind: 500,
      duration: 2000,
      cooldown: 3000,
      powerMultiplier: 2,
      speedMultiplier: 2,
    },
  },
  {
    id: 4,
    key: "cameroon",
    country: "Cameroon",
    name: "Sam",
    ovr: 88,
    bg: "competition/Cameroon.png",
    opponent: "competition/opponent_cam.png",
    flag: "flags/cm.png",

    position: {
      right: 240,
      bottom: 120,
      scale: 0.78,
    },

    stats: {
      power: 90,
      critChance: 0.1,
      critMult: 3,
      speed: 0.2,
    },

    special: {
      name: "Cameroon Lion",

      chance: 0.03,

      clawChance: 0.03,
      clawTickInterval: 200,
      clawDamageSteps: [20, 40, 60, 80, 100, 120, 140, 160, 180, 200],

      roarChance: 0.03,
      roarDuration: 3000,
      roarMissChance: 25,
    },
  },
  {
    id: 5,
    key: "norway",
    country: "Norway",
    name: "Alfinssen",
    ovr: 90,
    bg: "competition/Norway.png",
    opponent: "competition/opponent_nor.png",
    flag: "flags/no.png",

    position: {
      right: 250,
      bottom: 150,
      scale: 0.86,
    },

    stats: {
      power: 100,
      critChance: 0.1,
      critMult: 10,
      speed: 0.3,
    },

    special: {
      name: "Ice Prison",
      chance: 0.07,
      clicksNeeded: 10,
      checkInterval: 1000,
    },
  },
  {
    id: 6,
    key: "italy",
    country: "Italy",
    name: "Difensoni",
    ovr: 92,
    bg: "competition/Italy.png",
    opponent: "competition/opponent_ita.png",
    flag: "flags/it.png",

    position: {
      right: 250,
      bottom: 150,
      scale: 0.82,
    },

    stats: {
      power: 20,
      critChance: 0.05,
      critMult: 50,
      speed: 0.15,
    },

    special: {
      name: "Italian Wall",
      chance: 0.8,
    },
  },
  {
    id: 7,
    key: "brazil",
    country: "Brazil",
    name: "Ronny",
    ovr: 94,
    bg: "competition/Brazil.png",
    opponent: "competition/opponent_bra.png",
    flag: "flags/br.png",

    position: {
      right: 250,
      bottom: 150,
      scale: 0.72,
    },

    stats: {
      power: 20,
      critChance: 0.05,
      critMult: 50,
      speed: 0.05,
    },

    special: {
      name: "CARNIVAL!",
      chance: 0.03,
      duration: 3000,
      spawnSpeed: 200,
      cooldown: 4000,
    },
  },
  {
    id: 8,
    key: "france",
    country: "France",
    name: "Zizou",
    ovr: 100,
    bg: "competition/France.png",
    opponent: "competition/opponent_fra.png",
    flag: "flags/fr.png",

    position: {
      right: 220,
      bottom: 130,
      scale: 0.72,
    },

    stats: {
      power: 100,
      critChance: 0.01,
      critMult: 100,
      speed: 0.2,
    },

    special: {
      name: "Marseille Turn",
      chance: 0.03,
      window: 3000,
      turnDuration: 350,
      cooldown: 3000,
    },
  },
  {
    id: 10,
    key: "space",
    country: "Космос",
    name: "Alien",
    ovr: 105,
    bg: "competition/space.png",
    opponent: "competition/alien.png",
    flag: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='20'%3E%3Crect width='30' height='20' fill='%23271a48'/%3E%3Ccircle cx='15' cy='10' r='6' fill='%2395baff'/%3E%3C/svg%3E",
    position: {right: 235, bottom: 115, scale: .72},
    stats: {power: 1, critChance: 0, critMult: 1, speed: .002},
    special: {name: "UFO atack", abductionName: "UFO abduction", chance: 1,
      arrivalMs: 3000, eventCheckMs: 3000, abductionChance: 0.5, attackMs: 4000, laserStepMs: 2, laserPower: 1,
      updateMs: 16, abductionMs: 1000},
  },
  {
    id: 9,
    key: "unknown",
    country: "Неопознанная местность",
    name: "GOAT",
    ovr: 110,
    bg: "competition/UnknowLocation.png",
    opponent: "competition/Goat.png",
    flag: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='30' height='20'%3E%3Crect width='30' height='20' fill='%23586662'/%3E%3Ctext x='15' y='15' text-anchor='middle' fill='white' font-size='15'%3E?%3C/text%3E%3C/svg%3E",
    position: { right: 230, bottom: 180, scale: 1.56 },
    stats: { power: 1, critChance: 0, critMult: 1, speed: 1 },
    special: { name: "Безграничная сила", chance: 0, initialPower: 1 },
  },
];
let currentNormalFieldType = "normal";

// Shared read-only reward data for match settlement and the Almanac.
const COMPETITION_FIRST_CLEAR_REWARDS = {
  spain: { coins: 600, gems: 60 },
  england: { coins: 800, gems: 80 },
  netherlands: { coins: 1000, gems: 100 },
  germany: { coins: 1200, gems: 120 },
  cameroon: { coins: 1350, gems: 135 },
  norway: { coins: 1500, gems: 150 },
  italy: { coins: 2000, gems: 200 },
  brazil: { coins: 2500, gems: 250 },
  france: { coins: 3000, gems: 300 },
  space: { coins: 3500, gems: 350 },
  unknown: { coins: 0, gems: 0 },
};
function claimCompetitionFirstClear(key, isWin) {
  const reward = COMPETITION_FIRST_CLEAR_REWARDS[key];
  if (!isWin || !reward || data.competition.firstClear[key] !== false) return {coins: 0, gems: 0};
  data.competition.firstClear[key] = true;
  return {coins: reward.coins, gems: reward.gems};
}

const NORMAL_FIELD_TYPES = {
  normal: {
    key: "normal",
    className: "field-normal",
    bg: "match/pole.png",
  },
  rain: {
    key: "rain",
    className: "field-rain",
    bg: "match/rain.png",
  },
  night: {
    key: "night",
    className: "field-night",
    bg: "match/night.png",
  },
  snow: {
    key: "snow",
    className: "field-snow",
    bg: "match/snow.png",
  },
  autumn: {
    key: "autumn",
    className: "field-autumn",
    bg: "match/autumn.png",
  },
};

function rollNormalFieldType() {
  if (currentMode === "competition") return "normal";
  const r = Math.random() * 100;
  let threshold = 100 - getHydrometcenterTotalChance();
  if (r < threshold) return "normal";
  for (const { key } of HYDROMETCENTER_DIRECTIONS) {
    threshold += hydrometcenterData.chances[key];
    if (r < threshold) return key;
  }
  return "normal";
}

function clearNormalFieldClasses(gameScreen) {
  gameScreen.classList.remove(
    "field-normal",
    "field-rain",
    "field-night",
    "field-snow",
    "field-autumn",
  );
}

function applyMatchModeView() {
  updateStandVisibility();
  renderFootballers();
  const gameScreen = document.getElementById("game-screen");
  if (!gameScreen) return;

  clearNormalFieldClasses(gameScreen);

  if (currentMode === "competition") {
    const lvl =
      competitionLevels[data.competition.currentLevel] || competitionLevels[0];

    gameScreen.classList.add("competition-mode");
    gameScreen.style.backgroundImage = `url("${lvl.bg}")`;
    return;
  }

  gameScreen.classList.remove("competition-mode");

  const field =
    NORMAL_FIELD_TYPES[currentNormalFieldType] || NORMAL_FIELD_TYPES.normal;

  gameScreen.classList.add(field.className);
  gameScreen.style.backgroundImage = `url("${field.bg}")`;
}
function getReflexInterval() {
  const reflexLevel = data.lvls.reflex || 0;
  const hasSpeedDemon = (prestigeData?.skills?.speedDemon || 0) > 0;

  let interval = [0, 300, 250, 200, 150, 100][reflexLevel] || 0;

  // Демон скорости сам по себе даёт базовый автоклик 0.3 сек
  if (reflexLevel === 0 && hasSpeedDemon) {
    interval = 300;
  }

  // Если Рефлекс уже прокачан — Демон скорости ускоряет его в 2 раза
  if (reflexLevel > 0 && hasSpeedDemon) {
    interval = Math.floor(interval / 2);
  }

  // Зима: рефлексы медленнее на 200 мс
  if (interval > 0 && isSnowMatch()) {
    interval += 200;
  }

  if (
    interval > 0 &&
    typeof isCameroonRoarActive === "function" &&
    isCameroonRoarActive()
  ) {
    interval *= 2;
  }

  return interval;
}

function refreshMatchRuntimeUI() {
  const scoreEl = document.getElementById("current-score");
  const coinsEl = document.getElementById("game-coins");

  let totalNow = sClick + sFriend + sFooty + sTechniqueXP + sFinishingXP;

  if (scoreEl) scoreEl.innerText = Math.floor(totalNow);
  if (coinsEl) coinsEl.innerText = `🟡 ${Math.floor(sCoins)}`;
}

// sClick already includes fire/combo/special-crit XP and tele/shock hits.
// Those extra counters are presentation breakdowns, not additional income.
function getMatchXPBreakdown() {
  const fire = Math.max(0, sFireXP - sTeleFireXP - sShockFireXP);
  const combo = Math.max(0, sComboXP - sTeleComboXP - sShockComboXP);
  return {
    player: Math.max(0, sClick - sTeleXP - sShockXP - fire - combo),
    fire, combo,
    total: sClick + sFriend + sFooty + sTechniqueXP + sFinishingXP,
  };
}

function getAutoClickTarget() {
  if (!mouseX && !mouseY) return null;

  const el = document.elementFromPoint(mouseX, mouseY);
  if (!el) return null;

  if (
    el.id === "ball" ||
    el.id === "piggy" ||
    el.id === "surprise-piggy" ||
    el.classList.contains("extra-ball") ||
    el.classList.contains("clone-piggy") ||
    el.classList.contains("clone-surprise-piggy")
  ) {
    return el;
  }

  return null;
}
let audioUnlocked = false;

function showMenuAfterBoot() {
  const bootScreen = document.getElementById("boot-screen");
  const menuScreen = document.getElementById("menu-screen");
  const customScreen = document.getElementById("custom-screen");
  const adminUI = document.getElementById("admin-ui");

  if (bootScreen) bootScreen.classList.remove("active");

  if (playerCreated) {
    if (customScreen) customScreen.classList.remove("active");
    if (menuScreen) menuScreen.classList.add("active");
    if (adminUI) adminUI.style.display = "flex";
  } else {
    if (menuScreen) menuScreen.classList.remove("active");
    if (customScreen) customScreen.classList.add("active");
    if (adminUI) adminUI.style.display = "none";
  }

  if (playerCreated && typeof hasPendingRebirthPurchase === "function" && hasPendingRebirthPurchase()) openRebirthScene();
  if (playerCreated) maybeShowWizardWelcome();
  playMusic("menu");
}

const AUDIO_SETTINGS_KEY = "footballJourney.audioSettings";
function initSettingsMenu() {
  try {
    const savedDifficulty = localStorage.getItem(DIFFICULTY_SETTINGS_KEY);
    if (Object.hasOwn(difficultyBallLifeTimes, savedDifficulty)) gameDifficulty = savedDifficulty;
  } catch (error) { console.warn("Сложность не загружена", error); }
  updatePlayerCardStats();
  updateLiveStats();
  try {
    const saved = JSON.parse(localStorage.getItem(AUDIO_SETTINGS_KEY) || "null");
    if (saved) {
      // Older settings used one music slider for both contexts.
      if (typeof saved.musicVolume === "number" && Number.isFinite(saved.musicVolume)) {
        audioSettings.menuMusicVolume = audioSettings.matchMusicVolume = Math.max(0, Math.min(1, saved.musicVolume));
      }
      ["masterVolume", "menuMusicVolume", "matchMusicVolume", "soundVolume"].forEach((key) => {
        if (typeof saved[key] === "number" && Number.isFinite(saved[key])) audioSettings[key] = Math.max(0, Math.min(1, saved[key]));
      });
      ["musicEnabled", "soundEnabled"].forEach((key) => {
        if (typeof saved[key] === "boolean") audioSettings[key] = saved[key];
      });
    }
  } catch (error) { console.warn("Настройки звука не загружены", error); }
  applyMusicVolume();
  const dialog = document.getElementById("settings-dialog");
  const openButton = document.getElementById("boot-settings-btn");
  if (!dialog || !openButton) return;
  const settingsTabs = dialog.querySelectorAll("[data-settings-panel]");
  settingsTabs.forEach((button) => {
    button.addEventListener("click", () => {
      settingsTabs.forEach((tab) => {
        const active = tab === button;
        tab.setAttribute("aria-pressed", String(active));
        document.getElementById(tab.dataset.settingsPanel).hidden = !active;
      });
    });
  });
  const difficultyButtons = dialog.querySelectorAll("[data-difficulty]");
  function updateDifficultyButtons() {
    difficultyButtons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.difficulty === gameDifficulty));
    });
  }
  updateDifficultyButtons();
  difficultyButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (!Object.hasOwn(difficultyBallLifeTimes, button.dataset.difficulty)) return;
      gameDifficulty = button.dataset.difficulty;
      updateDifficultyButtons();
      updatePlayerCardStats();
      updateLiveStats();
      try { localStorage.setItem(DIFFICULTY_SETTINGS_KEY, gameDifficulty); }
      catch (error) { console.warn("Сложность не сохранена", error); }
    });
  });
  function persist() {
    try { localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(audioSettings)); }
    catch (error) { console.warn("Настройки звука не сохранены", error); }
  }
  ["master", "menuMusic", "matchMusic", "sound"].forEach((name) => {
    const input = document.getElementById(`settings-${name}`);
    const output = document.getElementById(`settings-${name}-value`);
    input.value = Math.round(audioSettings[`${name}Volume`] * 10);
    audioSettings[`${name}Volume`] = Number(input.value) / 10;
    output.textContent = `${input.value} / 10`;
    input.addEventListener("input", () => {
      audioSettings[`${name}Volume`] = Number(input.value) / 10;
      output.textContent = `${input.value} / 10`;
      applyMusicVolume();
      persist();
    });
  });
  applyMusicVolume();
  ["music", "sound"].forEach((name) => {
    const input = document.getElementById(`settings-${name}-enabled`);
    input.checked = audioSettings[`${name}Enabled`];
    input.addEventListener("change", () => {
      if (name === "music") setMusicEnabled(input.checked);
      else setSoundEnabled(input.checked);
      persist();
    });
  });
  openButton.addEventListener("click", () => dialog.showModal());
  document.getElementById("menu-settings-btn")?.addEventListener("click", () => dialog.showModal());
  document.getElementById("close-settings-btn").addEventListener("click", () => dialog.close());
}

function initBootScreen() {
  initSettingsMenu();
  const bootStartBtn = document.getElementById("boot-start-btn");
  const bootLoadBtn = document.getElementById("boot-load-btn");
  const menuScreen = document.getElementById("menu-screen");

  if (menuScreen) {
    menuScreen.classList.remove("active");
  }

  if (bootLoadBtn) bootLoadBtn.style.display = hasSaveGame() ? "inline-flex" : "none";
  if (bootStartBtn) {
    bootStartBtn.addEventListener("click", async () => {
      await unlockAudio();
      showMenuAfterBoot();
    });
  }

  if (bootLoadBtn) {
    bootLoadBtn.addEventListener("click", async () => {
      await unlockAudio();

      const loaded = loadGame();

      if (loaded) {
        showMenuAfterBoot();
      } else {
        showGameMessage?.(
          "❌ Загрузка не удалась",
          "Сохранение не найдено или повреждено.",
        );
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", initBootScreen);

function getPlayerDelayChance() {
  const bonus = typeof getActiveAmuletBonuses === "function" ? (getActiveAmuletBonuses().delayChance || 0) : 0;
  return ([0, 0.5, 1, 1.5][data.lvls.delay || 0] || 0) + bonus;
}

// One source for the dog's actual attacks and displayed combat statistics.
function getFriendCombatStats() {
  if (!(data.lvls.friend > 0)) return { power: 0, critChance: 0, critMultiplier: 3, intervalMs: 0 };
  const skills = typeof prestigeData !== "undefined" ? prestigeData.skills : {};
  const amulets = typeof getActiveAmuletBonuses === "function" ? getActiveAmuletBonuses() : {};
  const night = isNightMatch();
  const hasCrit = (data.lvls.fCrit || 0) > 0;
  const power = (data.lvls.friend + (data.lvls.friendPower || 0) * 2 +
    ([0, 3, 7, 12][skills.dogPower || 0] || 0)) * (night ? 2 : 1);
  const critChance = night ? 100 :
    (hasCrit ? data.lvls.fCrit * 5 + (skills.dogCritChance || 0) * 5 : 0) + (amulets.dogCritChance || 0);
  const critMultiplier = 3 + (hasCrit || night ? (skills.dogCritPower || 0) : 0) +
    (amulets.dogCritMultiplier || 0);
  let ticks = 10 - (data.lvls.friendSpeed || 0);
  if ((skills.madDog || 0) > 0) ticks -= 2;
  if (isRainMatch()) ticks = Math.ceil(ticks / 2);
  if (night) ticks = Math.ceil(ticks / 2);
  if (typeof isCameroonRoarActive === "function" && isCameroonRoarActive()) ticks *= 2;
  const minimum = typeof AMULET_CONFIG !== "undefined" ? AMULET_CONFIG.bonuses.beast.minimumIntervalMs : 100;
  const intervalMs = Math.max(minimum, ticks * 100 - (amulets.dogIntervalReductionMs || 0));
  return { power, critChance, critMultiplier, intervalMs };
}

// Shared by player hits and UI; Перерождение gates remain tied to ordinary skills.
function getPlayerCritStats() {
  const skills = typeof prestigeData !== "undefined" ? prestigeData.skills : {};
  const amulets = typeof getActiveAmuletBonuses === "function" ? getActiveAmuletBonuses() : {};
  const hasCrit = (data.lvls.crit || 0) > 0;
  const hasSpecialCrit = (data.lvls.specialCrit || 0) > 0;
  const snow = isSnowMatch();
  const chance = snow ? 100 :
    (hasCrit ? data.lvls.crit * 2 + (skills.playerCritChance || 0) * 2 : 0) +
    (amulets.playerCritChance || 0);
  const prestigePower = hasCrit || snow ? (skills.playerCritPower || 0) : 0;
  const baseMultiplier = 3 + prestigePower + (amulets.playerCritMultiplier || 0);
  const specialChance = (hasSpecialCrit
    ? ([0, 5, 10, 15][data.lvls.specialCrit] || 0) + (skills.playerCritChance || 0) * 5 : 0) +
    (amulets.playerSpecialCritChance || 0);
  return { chance, multiplier: isRainMatch() ? baseMultiplier * 2 : baseMultiplier, specialChance };
}

function getPlayerKickPower() {
  const equipBonuses = [0, 2, 5, 10];
  const prestigeSkills =
    typeof prestigeData !== "undefined" && prestigeData.skills
      ? prestigeData.skills
      : {};

  const prestigePowerBonuses = [0, 4, 9, 15];
  const prestigePlayerPower =
    prestigePowerBonuses[prestigeSkills.playerPower || 0] || 0;

  return (
    data.lvls.click + (equipBonuses[data.lvls.equip] || 0) + prestigePlayerPower +
    (footballSchoolData.skills.leaderPlay > 0 ? (data.lvls.footy || 0) : 0)
  );
}
function getFootballerPowerPerSecond() {
  const footballers = data.lvls.footy || 0;

  if (footballers <= 0) return 0;

  const playerPower =
    typeof getPlayerKickPower === "function"
      ? getPlayerKickPower()
      : data.lvls.click || 0;

  const baseXpPerFootballer = 10;
  const playerPowerShare = footballSchoolData.skills.teamwork > 0 ? 0.2 : 0.1;

  const xpPerFootballer = baseXpPerFootballer + playerPower * playerPowerShare;

  return footballers * xpPerFootballer;
}

function startTechniqueShotEvent() {
  stopTechniqueShotEvent();

  techniqueShotInterval = setInterval(() => {
    if (currentMode !== "normal") return;
    if (isNightMatch()) return;

    if (!document.getElementById("game-screen")?.classList.contains("active")) {
      return;
    }

    const lvl = data?.lvls?.techniqueShot || 0;
    if (lvl <= 0) return;
    if (techniqueShotActive) return;

    const chances = [0, 5, 10, 15];
    const chance = chances[lvl] || 0;

    if (Math.random() * 100 >= chance) return;

    triggerTechniqueShot();
  }, 1000);
}

function stopTechniqueShotEvent() {
  if (techniqueShotInterval) {
    clearInterval(techniqueShotInterval);
    techniqueShotInterval = null;
  }

  techniqueShotActive = false;

  document
    .querySelectorAll(".technique-shot-wrap")
    .forEach((el) => el.remove());
}

function triggerTechniqueShot() {
  const field = document.getElementById("game-screen");
  if (!field) return;

  techniqueShotActive = true;

  const point =
    techniqueShotSpawnPoints[
      Math.floor(Math.random() * techniqueShotSpawnPoints.length)
    ];

  const wrap = document.createElement("div");
  wrap.className = "technique-shot-wrap";
  wrap.style.left = point.x * 100 + "%";
  wrap.style.top = point.y * 100 + "%";
  wrap.style.transform = `translate(-50%, -50%) scale(${point.scale || 1})`;

  wrap.innerHTML = `
    <div class="technique-shot-runner"></div>
    <div class="technique-shot-ball"></div>
  `;

  field.appendChild(wrap);

  const rect = field.getBoundingClientRect();
  const fx = rect.left + rect.width * point.x;
  const fy = rect.top + rect.height * point.y;

  spawnFloatingText("УДАР НА ТЕХНИКУ!", fx + 45, fy - 30, "technique");

  setTimeout(() => {
    const techniqueXP = getPlayerKickPower() * 20;
    sTechniqueXP += techniqueXP;

    refreshMatchRuntimeUI();

    spawnFloatingText("+" + techniqueXP, fx + 80, fy - 60, "xp");
  }, 420);

  setTimeout(() => {
    wrap.remove();
    techniqueShotActive = false;
  }, 950);
}

// =================================
// FREEZING, TELEKINESIS, SHOCKWAVE и связанные механики
// ================================

function getFreezingChance() {
  const bonus = typeof getActiveAmuletBonuses === "function" ? (getActiveAmuletBonuses().freezingChance || 0) : 0;
  return ([0, 1, 2, 3][data.lvls.freezing || 0] || 0) + bonus;
}
function getFreezingTimeBonus() {
  const baseTime = (data.lvls.freezing || 0) > 0
    ? ([250, 500, 750, 1000][data.lvls.freezingTime || 0] || 250) : 250;
  const bonus = typeof getActiveAmuletBonuses === "function" ? (getActiveAmuletBonuses().freezingTimeMs || 0) : 0;
  return baseTime + bonus;
}
function applyFreezing(target, event) {
  if (!target) return;

  const chance = getFreezingChance();
  if (chance <= 0) return;
  if (Math.random() * 100 >= chance) return;
  playSound(sounds.freeze, 0.18, false);

  const bonusTime = getFreezingTimeBonus();

  // 🔵 EXTRA BALL (и клоны мячей)
  if (target.classList.contains("extra-ball")) {
    let lifeTime = parseInt(target.dataset.lifeTime || "0", 10);
    if (lifeTime > 0) {
      lifeTime += bonusTime;
      target.dataset.lifeTime = lifeTime.toString();
    }
  }

  // 🔵 ОСНОВНОЙ МЯЧ (опционально)
  if (target.id === "ball") {
    const elapsed = Date.now() - mainBallMoveStartedAt;
    let remaining = mainBallMoveDelay - elapsed;

    if (remaining < 0) remaining = 0;

    remaining += bonusTime;
    scheduleMainBallMove(remaining);
  }

  // 🐷 ОБЫЧНАЯ СВИНКА
  if (target.id === "piggy" && piggyState.active) {
    piggyState.lifeTime += bonusTime;
  }

  // 🐷 SURPRISE
  if (target.id === "surprise-piggy" && surprisePiggyState.active) {
    surprisePiggyState.lifeTime += bonusTime;
  }

  // 🧬 КЛОН СВИНКИ
  if (target.classList.contains("clone-piggy")) {
    let lifeTime = parseInt(target.dataset.lifeTime || "0", 10);
    if (lifeTime > 0) {
      lifeTime += bonusTime;
      target.dataset.lifeTime = lifeTime.toString();
    }
  }

  // 🧬 КЛОН SURPRISE
  if (target.classList.contains("clone-surprise-piggy")) {
    let lifeTime = parseInt(target.dataset.lifeTime || "0", 10);
    if (lifeTime > 0) {
      lifeTime += bonusTime;
      target.dataset.lifeTime = lifeTime.toString();
    }
  }

  // ❄️ ВИЗУАЛ
  const pos = getElementCenter(target);
  if (pos) {
    spawnFloatingText("❄️", pos.x, pos.y - 25, "freeze");
  }

  // ❄️ Лёгкий freeze-эффект
  target.classList.add("freeze-effect");

  setTimeout(() => {
    target.classList.remove("freeze-effect");
  }, 200);
}

function getShockwaveHits() {
  return [0, 1, 2, 3][data.lvls.shockwave || 0] || 0;
}
function getDefectiveBallExplosionChance() {
  return [0, 0.15, 0.3, 0.45][data.lvls.defectiveBalls || 0] || 0;
}
function tryDefectiveBallExplosion(ball) {
  if (!ball) return false;

  // Только обычные матчи
  if (currentMode === "competition") return false;

  // Только обычный мяч
  const ballType = ball.dataset.ballType || "normal";
  if (ballType !== "normal") return false;

  const chance = getDefectiveBallExplosionChance();
  if (chance <= 0) return false;

  if (Math.random() >= chance) return false;

  const pos = getElementCenter(ball);
  if (!pos) return false;

  startShockwave(pos.x, pos.y, ball);

  return true;
}

function clearShockwaveTimeouts() {
  shockwaveTimeouts.forEach((id) => clearTimeout(id));
  shockwaveTimeouts = [];
}
function getShockwaveTargets(excludedElement = null) {
  const targets = [];

  const mainBall = document.getElementById("ball");
  if (mainBall && excludedElement !== mainBall) {
    targets.push(mainBall);
  }

  extraBalls.forEach((ball) => {
    if (ball && ball.style.display === "block" && excludedElement !== ball) {
      targets.push(ball);
    }
  });

  const piggy = document.getElementById("piggy");
  if (
    piggyState.active &&
    piggy &&
    piggy.style.display !== "none" &&
    excludedElement !== piggy
  ) {
    targets.push(piggy);
  }

  const surprisePiggy = document.getElementById("surprise-piggy");
  if (
    surprisePiggyState.active &&
    surprisePiggy &&
    surprisePiggy.style.display !== "none" &&
    excludedElement !== surprisePiggy
  ) {
    targets.push(surprisePiggy);
  }

  return targets;
}
function getCloneChance() {
  return [0, 1, 2, 3][data.lvls.clone || 0] || 0;
}

function getTelekinesisChance() {
  return [0, 10, 20, 30][data.lvls.telekinesis || 0] || 0;
}
function getTelekinesisPower() {
  const bonus = typeof getActiveAmuletBonuses === "function" ? (getActiveAmuletBonuses().telekinesisPowerPercent || 0) : 0;
  return getPlayerKickPower() * (100 + bonus) / 100;
}
function getTelekinesisTargets(excludedElement = null) {
  const targets = [];

  const mainBall = document.getElementById("ball");
  if (mainBall && excludedElement !== mainBall) {
    targets.push(mainBall);
  }

  extraBalls.forEach((ball) => {
    if (ball && ball.style.display === "block" && excludedElement !== ball) {
      targets.push(ball);
    }
  });

  if (typeof carnivalBalls !== "undefined") {
    carnivalBalls.forEach((ball) => {
      if (
        ball &&
        ball.isConnected &&
        ball.style.display === "block" &&
        excludedElement !== ball
      ) {
        targets.push(ball);
      }
    });
  }

  const piggy = document.getElementById("piggy");
  if (
    piggyState.active &&
    piggy &&
    piggy.style.display !== "none" &&
    excludedElement !== piggy
  ) {
    targets.push(piggy);
  }

  const surprisePiggy = document.getElementById("surprise-piggy");
  if (
    surprisePiggyState.active &&
    surprisePiggy &&
    surprisePiggy.style.display !== "none" &&
    excludedElement !== surprisePiggy
  ) {
    targets.push(surprisePiggy);
  }

  return targets;
}
function getHemisphereChance() {
  const lvl = typeof prestigeData !== "undefined" ? (prestigeData?.skills?.hemisphere || 0) : 0;
  return [0, 15, 30][lvl] || 0;
}

function applyTelekinesis(sourceElement, sourceEvent) {
  const hitTargets = [];

  // 1) Обычный телекинез
  if ((data.lvls.telekinesis || 0) > 0) {
    const chance = getTelekinesisChance();

    if (Math.random() * 100 < chance) {
      const targets = getTelekinesisTargets(sourceElement);

      if (targets.length > 0) {
        const target = targets[Math.floor(Math.random() * targets.length)];

        if (target) {
          applyTelekinesisHitToTarget(target);
          hitTargets.push(target);
        }
      }
    }
  }

  // 2) Второе полушарие — работает даже без обычного телекинеза
  const hemisphereChance = getHemisphereChance();

  if (hemisphereChance > 0 && Math.random() * 100 < hemisphereChance) {
    const targets = getTelekinesisTargets(sourceElement).filter(
      (target) => !hitTargets.includes(target),
    );

    if (targets.length > 0) {
      const secondTarget = targets[Math.floor(Math.random() * targets.length)];

      if (secondTarget) {
        applyTelekinesisHitToTarget(secondTarget);
      }
    }
  }
}

function applyTelekinesisHitToTarget(target) {
  if (!target) return;

  const targetPos = getElementCenter(target);
  if (!targetPos) return;

  playSound(sounds.telekinesis, 0.15, false);
  playTelekinesisImpact(target);

  let p = getTelekinesisPower();

  spawnFloatingText("TELE HIT", targetPos.x, targetPos.y - 25, "tele");

  if (target.id === "piggy" && piggyState.active) {
    piggyState.hp -= p;

    if (piggyState.hp <= 0) {
      const shockwavePos = targetPos;
      sCoins += piggyState.reward;
      sPiggyCoins += piggyState.reward;

      spawnFloatingText("PIGGY BROKEN!", targetPos.x, targetPos.y - 5, "crit");

      setTimeout(() => {
        spawnFloatingText(
          "🟡 +" + piggyState.reward,
          targetPos.x + 20,
          targetPos.y + 20,
          "piggyCoin",
        );
      }, 120);

      target.style.display = "none";

      piggyState.active = false;
      piggyState.hp = 0;
      piggyState.maxHp = 0;
      piggyState.reward = 0;
      piggyState.spawnTime = 0;
      piggyState.lifeTime = 0;

      updatePiggySprite();
      updatePiggyHpBar();

      if (shockwavePos) {
        startShockwave(shockwavePos.x, shockwavePos.y, target);
      }
    } else {
      updatePiggySprite();
      updatePiggyHpBar();
      spawnFloatingText("-" + p, targetPos.x + 10, targetPos.y + 5, "xp");
    }

    refreshMatchRuntimeUI();
    return;
  }

  if (target.id === "surprise-piggy" && surprisePiggyState.active) {
    surprisePiggyState.hp -= p;

    if (surprisePiggyState.hp <= 0) {
      const shockwavePos = targetPos;

      sCoins += surprisePiggyState.coinReward;
      sGems += surprisePiggyState.gemReward;

      sPiggyCoins += surprisePiggyState.coinReward;
      sPiggyGems += surprisePiggyState.gemReward;

      spawnFloatingText("SURPRISE!", targetPos.x, targetPos.y - 5, "tele");

      setTimeout(() => {
        spawnFloatingText(
          "🟡 +" + surprisePiggyState.coinReward,
          targetPos.x + 20,
          targetPos.y + 18,
          "piggyCoin",
        );
      }, 120);

      setTimeout(() => {
        spawnFloatingText(
          "💎 +" + surprisePiggyState.gemReward,
          targetPos.x + 35,
          targetPos.y + 38,
          "piggyGem",
        );
      }, 220);

      target.style.display = "none";

      surprisePiggyState.active = false;
      surprisePiggyState.hp = 0;
      surprisePiggyState.maxHp = 0;
      surprisePiggyState.coinReward = 0;
      surprisePiggyState.gemReward = 0;
      surprisePiggyState.spawnTime = 0;
      surprisePiggyState.lifeTime = 0;

      updateSurprisePiggySprite();
      updateSurprisePiggyHpBar();

      if (shockwavePos) {
        startShockwave(shockwavePos.x, shockwavePos.y, target);
      }
    } else {
      updateSurprisePiggySprite();
      updateSurprisePiggyHpBar();
      spawnFloatingText("-" + p, targetPos.x + 10, targetPos.y + 5, "xp");
    }

    refreshMatchRuntimeUI();
    return;
  }

  const ballType = target?.dataset?.ballType || "normal";

  if (ballType === "gold") {
    sClick += p;
    sTeleXP += p;

    const amount = Math.max(1, Math.round(1 + p * 0.05));

    sCoins += amount;
    sBallCoins += amount;
    sGoldCoins += amount;
    sTeleCoins += amount;
    sTeleGoldCoins += amount;

    spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");
    spawnFloatingText("+" + amount, targetPos.x + 28, targetPos.y - 6, "coin");

    refreshMatchRuntimeUI();
    return;
  }

  if (ballType === "fire") {
    const oldP = p;
    p *= 3;
    const bonusXP = p - oldP;

    sClick += p;
    sBallXP += bonusXP;
    sFireXP += bonusXP;
    sTeleFireXP += bonusXP;
    sTeleXP += p;

    spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");

    refreshMatchRuntimeUI();
    return;
  }

  if (ballType === "combo") {
    const oldP = p;
    p *= 3;
    const bonusXP = p - oldP;

    sClick += p;
    sBallXP += bonusXP;
    sComboXP += bonusXP;
    sTeleXP += p;
    sTeleComboXP += bonusXP;

    const coinAmount = Math.max(1, Math.round(1 + p * 0.05));
    const gemAmount = Math.max(1, Math.round(1 + p * 0.01));

    sCoins += coinAmount;
    sBallCoins += coinAmount;
    sComboCoins += coinAmount;
    sTeleCoins += coinAmount;
    sTeleComboCoins += coinAmount;

    sGems += gemAmount;
    sBallGems += gemAmount;
    sComboGems += gemAmount;
    sTeleGems += gemAmount;
    sTeleComboGems += gemAmount;

    spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");
    spawnFloatingText(
      "+" + coinAmount,
      targetPos.x + 28,
      targetPos.y - 6,
      "coin",
    );
    spawnFloatingText(
      "+" + gemAmount + " 💎",
      targetPos.x + 40,
      targetPos.y + 14,
      "xp",
    );

    refreshMatchRuntimeUI();
    return;
  }
  if (ballType === "crystal") {
    sClick += p;
    sTeleXP += p;

    const amount = Math.max(1, Math.round(1 + p * 0.01));

    sGems += amount;
    sBallGems += amount;
    sCrystalGems += amount;
    sTeleGems += amount;
    sTeleCrystalGems += amount;

    spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");
    spawnFloatingText(
      "+" + amount + " 💎",
      targetPos.x + 28,
      targetPos.y - 6,
      "xp",
    );

    refreshMatchRuntimeUI();
    return;
  }

  sClick += p;
  sTeleXP += p;

  spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");

  refreshMatchRuntimeUI();
}

function playShockwaveRing(x, y) {
  playSound(sounds.shockwave, 0.3, false);
  const ring = document.getElementById("shockwave-ring");
  const field = document.getElementById("game-screen");
  if (!ring || !field) return;

  const fieldRect = field.getBoundingClientRect();

  ring.style.left = x - fieldRect.left + "px";
  ring.style.top = y - fieldRect.top + "px";

  ring.classList.remove("active");
  void ring.offsetWidth; // перезапуск анимации
  ring.classList.add("active");
}
function playShockwaveImpact(target) {
  if (!target) return;

  const randomDeg = Math.floor(Math.random() * 360) - 180;
  target.style.setProperty("--angle", randomDeg + "deg");

  target.classList.add("shock-hit");

  if (target.id === "ball") {
    target.style.transform = `rotate(var(--angle, 0deg)) scale(0.88)`;
    setTimeout(() => {
      target.style.transform = `rotate(var(--angle, 0deg)) scale(1)`;
      target.classList.remove("shock-hit");
    }, 120);
    return;
  }

  if (target.classList.contains("extra-ball")) {
    target.style.transform = `translate(-50%, -50%) rotate(var(--angle, 0deg)) scale(0.88)`;
    setTimeout(() => {
      target.style.transform = `translate(-50%, -50%) rotate(var(--angle, 0deg)) scale(1)`;
      target.classList.remove("shock-hit");
    }, 120);
    return;
  }

  if (target.id === "piggy" || target.id === "surprise-piggy") {
    target.style.transform = "translate(-50%, -50%) scale(0.88)";
    setTimeout(() => {
      target.style.transform = "translate(-50%, -50%) scale(1)";
      target.classList.remove("shock-hit");
    }, 120);
    return;
  }

  setTimeout(() => {
    target.classList.remove("shock-hit");
  }, 120);
}

function applyShockwaveHitToTarget(target) {
  if (!target) return;

  const targetPos = getElementCenter(target);
  playShockwaveImpact(target);

  let p = getPlayerKickPower();

  if (target.id === "piggy" && piggyState.active) {
    piggyState.hp -= p;

    if (piggyState.hp <= 0) {
      sCoins += piggyState.reward;
      sPiggyCoins += piggyState.reward;

      if (targetPos) {
        spawnFloatingText(
          "PIGGY BROKEN!",
          targetPos.x,
          targetPos.y - 5,
          "crit",
        );

        setTimeout(() => {
          spawnFloatingText(
            "🟡 +" + piggyState.reward,
            targetPos.x + 20,
            targetPos.y + 20,
            "piggyCoin",
          );
        }, 120);
      }

      target.style.display = "none";

      piggyState.active = false;
      piggyState.hp = 0;
      piggyState.maxHp = 0;
      piggyState.reward = 0;
      piggyState.spawnTime = 0;
      piggyState.lifeTime = 0;

      updatePiggySprite();
      updatePiggyHpBar();
    } else {
      updatePiggySprite();
      updatePiggyHpBar();

      if (targetPos) {
        spawnFloatingText("-" + p, targetPos.x + 10, targetPos.y + 5, "xp");
      }
    }

    return;
  }

  if (target.id === "surprise-piggy" && surprisePiggyState.active) {
    surprisePiggyState.hp -= p;

    if (surprisePiggyState.hp <= 0) {
      sCoins += surprisePiggyState.coinReward;
      sGems += surprisePiggyState.gemReward;

      sPiggyCoins += surprisePiggyState.coinReward;
      sPiggyGems += surprisePiggyState.gemReward;

      if (targetPos) {
        spawnFloatingText(
          "SURPRISE!",
          targetPos.x,
          targetPos.y - 5,
          "shockwave",
        );

        setTimeout(() => {
          spawnFloatingText(
            "🟡 +" + surprisePiggyState.coinReward,
            targetPos.x + 20,
            targetPos.y + 18,
            "piggyCoin",
          );
        }, 120);

        setTimeout(() => {
          spawnFloatingText(
            "💎 +" + surprisePiggyState.gemReward,
            targetPos.x + 35,
            targetPos.y + 38,
            "piggyGem",
          );
        }, 220);
      }

      target.style.display = "none";

      surprisePiggyState.active = false;
      surprisePiggyState.hp = 0;
      surprisePiggyState.maxHp = 0;
      surprisePiggyState.coinReward = 0;
      surprisePiggyState.gemReward = 0;
      surprisePiggyState.spawnTime = 0;
      surprisePiggyState.lifeTime = 0;

      updateSurprisePiggySprite();
      updateSurprisePiggyHpBar();
    } else {
      updateSurprisePiggySprite();
      updateSurprisePiggyHpBar();

      if (targetPos) {
        spawnFloatingText("-" + p, targetPos.x + 10, targetPos.y + 5, "xp");
      }
    }

    return;
  }

  const ballType = target?.dataset?.ballType || "normal";

  if (ballType === "gold") {
    sClick += p;
    sShockXP += p;

    const amount = Math.max(1, Math.round(1 + p * 0.05));

    sCoins += amount;
    sBallCoins += amount;
    sGoldCoins += amount;

    sShockCoins += amount;
    sShockGoldCoins += amount;

    if (targetPos) {
      spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");

      spawnFloatingText(
        "+" + amount,
        targetPos.x + 28,
        targetPos.y - 6,
        "coin",
      );
    }

    return;
  }

  if (ballType === "fire") {
    const oldP = p;

    p *= 3;

    const bonusXP = p - oldP;

    sClick += p;
    sBallXP += bonusXP;
    sFireXP += bonusXP;

    sShockXP += p;
    sShockFireXP += bonusXP;

    if (targetPos) {
      spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");
    }

    return;
  }

  if (ballType === "combo") {
    const oldP = p;

    p *= 3;

    const bonusXP = p - oldP;

    sClick += p;
    sBallXP += bonusXP;
    sComboXP += bonusXP;

    sShockXP += p;
    sShockComboXP += bonusXP;

    const coinAmount = Math.max(1, Math.round(1 + p * 0.05));
    const gemAmount = Math.max(1, Math.round(1 + p * 0.01));

    sCoins += coinAmount;
    sBallCoins += coinAmount;
    sComboCoins += coinAmount;

    sShockCoins += coinAmount;
    sShockComboCoins += coinAmount;

    sGems += gemAmount;
    sBallGems += gemAmount;
    sComboGems += gemAmount;

    sShockGems += gemAmount;
    sShockComboGems += gemAmount;

    if (targetPos) {
      spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");

      spawnFloatingText(
        "+" + coinAmount,
        targetPos.x + 28,
        targetPos.y - 6,
        "coin",
      );

      spawnFloatingText(
        "+" + gemAmount + " 💎",
        targetPos.x + 40,
        targetPos.y + 14,
        "xp",
      );
    }

    return;
  }

  if (ballType === "crystal") {
    sClick += p;
    sShockXP += p;

    const amount = Math.max(1, Math.round(1 + p * 0.01));

    sGems += amount;
    sBallGems += amount;
    sCrystalGems += amount;

    sShockGems += amount;
    sShockCrystalGems += amount;

    if (targetPos) {
      spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");

      spawnFloatingText(
        "+" + amount + " 💎",
        targetPos.x + 28,
        targetPos.y - 6,
        "xp",
      );
    }

    return;
  }

  // Обычный мяч
  sClick += p;
  sShockXP += p;

  if (targetPos) {
    spawnFloatingText("+" + p, targetPos.x + 10, targetPos.y + 5, "xp");
  }
}

function applyShockwavePulse(excludedElement = null) {
  const targets = getShockwaveTargets(excludedElement);
  if (targets.length === 0) return;

  targets.forEach((target) => {
    applyShockwaveHitToTarget(target);
  });

  refreshMatchRuntimeUI();
}

function startShockwave(originX, originY, excludedElement = null) {
  const hits = getShockwaveHits();
  if (!hits) return;

  if (originX != null && originY != null) {
    spawnFloatingText("SHOCKWAVE!", originX, originY - 30, "shockwave");

    playShockwaveRing(originX, originY);
  }

  for (let i = 0; i < hits; i++) {
    const timeoutId = setTimeout(() => {
      applyShockwavePulse(excludedElement);
    }, i * 120);

    shockwaveTimeouts.push(timeoutId);
  }
}

function playTelekinesisImpact(target) {
  if (!target) return;

  const randomDeg = Math.floor(Math.random() * 360) - 180;
  target.style.setProperty("--angle", randomDeg + "deg");

  target.classList.add("tele-hit");

  if (target.id === "ball") {
    target.style.transform = `rotate(var(--angle, 0deg)) scale(0.92)`;
    setTimeout(() => {
      target.style.transform = `rotate(var(--angle, 0deg)) scale(1)`;
      target.classList.remove("tele-hit");
    }, 120);
    return;
  }

  if (target.classList.contains("extra-ball")) {
    target.style.transform = `translate(-50%, -50%) rotate(var(--angle, 0deg)) scale(0.92)`;
    setTimeout(() => {
      target.style.transform = `translate(-50%, -50%) rotate(var(--angle, 0deg)) scale(1)`;
      target.classList.remove("tele-hit");
    }, 120);
    return;
  }

  if (target.id === "piggy" || target.id === "surprise-piggy") {
    target.style.transform = "translate(-50%, -50%) scale(0.92)";
    setTimeout(() => {
      target.style.transform = "translate(-50%, -50%) scale(1)";
      target.classList.remove("tele-hit");
    }, 120);
    return;
  }

  setTimeout(() => {
    target.classList.remove("tele-hit");
  }, 120);
}
function getElementCenter(el) {
  if (!el) return null;

  const rect = el.getBoundingClientRect();
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function startReflex() {
  const interval = getReflexInterval();
  if (!interval) return;

  clearInterval(reflexInterval);

  reflexInterval = setInterval(() => {
    const target = getAutoClickTarget();
    if (!target) return;

    handleKick({
      currentTarget: target,
      isAutomatic: true,
      clientX: mouseX,
      clientY: mouseY,
    });
  }, interval);
}

function stopReflex() {
  clearInterval(reflexInterval);
  reflexInterval = null;
}

document.addEventListener("mousemove", (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

// =================================
// GAME START
// =================================

let matchSettlementDone = true;
function startGame(mode = "normal") {
  if (typeof prestigeResetRequired !== "undefined" && prestigeResetRequired) {
    showGameMessage("ПЕРЕРОЖДЕНИЕ", "Завершите Перерождение в подвале, чтобы продолжить игру.");
    return;
  }
  if (typeof hideAlmanacNotice === "function") hideAlmanacNotice();
  matchSettlementDone = false;
  resetAmuletMatchRewards();
  document.querySelectorAll(".footballer-income").forEach((label) => label.remove());
  followUpCritPending = false;
  const firstMainBall = document.getElementById("ball");
  if (firstMainBall) delete firstMainBall.dataset.rehearsedMove;
  if (typeof resetPlayerMovement === "function") resetPlayerMovement();
  currentMode = mode;
  if (mode === "competition") data.competition.currentLevel = getCompetitionIndexByKey(data.competition.selected || "spain");

  if (mode === "normal") {
    currentNormalFieldType = rollNormalFieldType();
  } else {
    currentNormalFieldType = "normal";
  }
  sTechniqueXP = 0;
  sFinishingXP = 0;
  if (mode === "normal") {
    startTechniqueShotEvent();
  } else {
    stopTechniqueShotEvent();
  }

  if (mode === "competition") {
    playCompetitionMusic(data.competition.selected || "spain");
  } else {
    playMusic("game");
  }

  competitionState.enemyScore = 0;

  currentMode = mode;
  competitionState.enemyScore = 0;

  if (data.lvls.friend > 0) {
    startFriend();
  }

  sClick =
    sFriend =
    sFooty =
    sCoins =
    sLuckCoins =
    sGems =
    totalEl =
    xpForCoin =
    personalXpForGem =
    sBallXP =
    sBallCoins =
    sBallGems =
    sSpecialCritXP =
    sPiggyCoins =
    sPiggyGems =
    sTeleXP =
    sTeleCoins =
    sTeleGems =
    sFireXP =
    sComboXP =
    sGoldCoins =
    sComboCoins =
    sCrystalGems =
    sComboGems =
    sPersonalRewardGems =
    sRewardCoins =
    sMidasCoins =
    sVipGems =
    sCrystalTimeGems =
    actualViewerCount =
    competitionPenalty =
    sDogCoins =
    sDogGems =
    sCompetitionDrain =
    sTeleFireXP =
    sTeleComboXP =
    sTeleGoldCoins =
    sTeleComboCoins =
    sTeleCrystalGems =
    sTeleComboGems =
    sShockXP =
    sShockCoins =
    sShockGems =
    sShockFireXP =
    sShockComboXP =
    sShockGoldCoins =
    sShockComboCoins =
    sShockCrystalGems =
    sShockComboGems =
      0;

  piggyState.active = false;
  piggyState.hp = 0;
  piggyState.maxHp = 0;
  piggyState.reward = 0;
  piggyState.spawnTime = 0;
  piggyState.lifeTime = 0;
  stopReflex();
  clearShockwaveTimeouts();
  clonePiggies.forEach((p) => p.remove());
  cloneSurprisePiggies.forEach((p) => p.remove());
  clonePiggies = [];
  cloneSurprisePiggies = [];

  const shockwaveRing = document.getElementById("shockwave-ring");
  if (shockwaveRing) {
    shockwaveRing.classList.remove("active");
  }

  const playerName =
    document.getElementById("player-card-name")?.textContent || "PLAYER";
  const playerNameHud = document.getElementById("competition-player-name");

  if (playerNameHud) {
    playerNameHud.textContent = playerName;
  }

  const enemyNameHud = document.getElementById("competition-enemy-name");

  if (enemyNameHud && currentMode === "competition") {
    const enemy =
      competitionLevels.find((lvl) => lvl.key === data.competition.selected) ||
      competitionLevels[0];

    enemyNameHud.textContent = enemy.name;
  }

  const compCard = document.getElementById("competition-player-card-side");

  if (currentMode === "competition") {
    if (compCard) compCard.style.display = "block";
  } else {
    if (compCard) compCard.style.display = "none";
  }

  let maxT;

  if (currentMode === "competition") {
    maxT = 18000; // 18 секунд
  } else {
    maxT = (11 + data.lvls.time) * 1000;
  }

  curMs = maxT;

  document.getElementById("admin-ui").style.display = "none";
  document.getElementById("menu-screen").classList.remove("active");
  document.getElementById("game-screen").classList.add("active");

  if (currentMode === "competition") {
    document.getElementById("top-stats-ui").classList.remove("active");
    document.getElementById("competition-hud").classList.add("active");
  } else {
    document.getElementById("top-stats-ui").classList.add("active");
    document.getElementById("competition-hud").classList.remove("active");
  }
  const centerScore = document.getElementById("score-container");

  if (currentMode === "competition") {
    if (centerScore) centerScore.style.display = "none";
  } else {
    if (centerScore) centerScore.style.display = "block";
  }
  const coinsEl = document.getElementById("game-coins");

  if (currentMode === "competition") {
    if (coinsEl) coinsEl.style.display = "none";
  } else {
    if (coinsEl) coinsEl.style.display = "block";
  }

  if (currentMode === "competition") {
    showCompetitionPlayerCardClone();
    showCompetitionEnemyCard();
  } else {
    hideCompetitionPlayerCardClone();
    hideCompetitionEnemyCard();
  }

  updateCompetitionHud();
  applyCompetitionVisuals();
  updatePitbullVisibility();
  applyMatchModeView();

  if (currentMode === "competition") {
    startCompetitionEnemy();
  }

  currentMainBallIndex = -1;
  currentExtraBallIndexes = [];

  let viewerCapacity = getViewerCapacity();
  let viewerChance = 30 + ([0, 10, 20, 30][data.lvls.adCampaign || 0] || 0);

  actualViewerCount = 0;
  for (let i = 0; i < viewerCapacity; i++) {
    if (Math.random() * 100 < viewerChance) {
      actualViewerCount++;
    }
  }
  if (isNightMatch()) {
    actualViewerCount = 0;
  }

  updateViewersDisplay();
  updateKiosks();

  const mainBall = document.getElementById("ball");
  if (mainBall) {
    applyBallType(mainBall, isAutumnMatch() ? "gold" : "normal");
  }

  updateMultiBalls();
  if (mainBall && (footballSchoolData.skills.rehearsedMove || 0) > 0) {
    mainBall.dataset.rehearsedMove = "1";
  }

  scheduleMainBallMove(getMainBallLifeTime());

  updatePlayerCardStats();
  updateLiveStats();

  extraBallSpawnInterval = setInterval(() => {
    trySpawnExtraBall();
  }, 300);

  extraBallLifeInterval = setInterval(() => {
    updateExtraBallLife();
  }, 100);

  if (currentMode !== "competition") {
    piggySpawnInterval = setInterval(() => {
      trySpawnPiggy();
    }, 500);

    piggyLifeInterval = setInterval(() => {
      updatePiggyLife();
    }, 100);

    surprisePiggySpawnInterval = setInterval(() => {
      trySpawnSurprisePiggy();
    }, 500);

    surprisePiggyLifeInterval = setInterval(() => {
      updateSurprisePiggyLife();
    }, 100);
  }
  if (currentMode === "competition") {
    const piggy = document.getElementById("piggy");
    const surprisePiggy = document.getElementById("surprise-piggy");

    if (piggy) piggy.style.display = "none";
    if (surprisePiggy) surprisePiggy.style.display = "none";
  }

  cloneLifeInterval = setInterval(() => {
    updateClonePiggiesLife();
  }, 100);

  startReflex();

  gInt = setInterval(() => {
    curMs -= 10;
    totalEl += 10;
    document.getElementById("timer-text").innerText = fmt(curMs);

    updateCompetitionHud();

    let angle = (curMs / maxT) * 360;
    document.getElementById("stopwatch-hand").style.transform =
      `rotate(${angle}deg)`;

    if (curMs <= 0) {
      curMs = 0;
      clearInterval(gInt);
      stopGame();
    }
  }, 10);

  let friendXpForSearchGem = 0;
  let friendTickCounter = 0;
  let footballerTickCounter = 0;
  let footballerCombinationActive = false;
  let footballerVisualXp = [];

  aInt = setInterval(() => {
    // 1. Футболисты
    if (currentMode !== "competition" && data.lvls.footy > 0) {
      if (footballerTickCounter === 0) {
        const combinationChance = footballSchoolData.skills.combinationPlay > 0 ? 0.06 : 0;
        footballerCombinationActive = combinationChance > 0 && Math.random() < combinationChance;
      }
      const footyPowerPerSecond = getFootballerPowerPerSecond();
      if (footballerCombinationActive) {
        const xpPerFootballer = footyPowerPerSecond / data.lvls.footy;
        const combinationMultiplier = 2 ** data.lvls.footy - 1;
        sFooty += xpPerFootballer * combinationMultiplier / 10;
      } else {
        sFooty += footyPowerPerSecond / 10;
      }
      // Display only: aggregate each footballer's actual tick income for one second.
      const visualCount = Math.min(data.lvls.footy, FOOTBALLER_POSITIONS.length);
      const visualXpPerTick = footyPowerPerSecond / data.lvls.footy / 10;
      for (let index = 0; index < visualCount; index++) {
        const multiplier = footballerCombinationActive ? 2 ** index : 1;
        footballerVisualXp[index] = (footballerVisualXp[index] || 0) + visualXpPerTick * multiplier;
      }
      footballerTickCounter = (footballerTickCounter + 1) % 10;
      if (footballerTickCounter === 0) {
        showFootballerIncome(footballerVisualXp, footballerCombinationActive);
        footballerVisualXp = [];
      }
    }

    // Temporary abduction suspends combat/resources without changing ownership.
    if (data.lvls.friend > 0 && !(typeof isSpaceFriendAbducted === "function" && isSpaceFriendAbducted())) {
      friendTickCounter++;

      const friendStats = getFriendCombatStats();
      const neededTicks = friendStats.intervalMs / 100;

      if (friendTickCounter >= neededTicks) {
        let fPower = friendStats.power;

        let isFriendCrit = false;
        let gotCoin = false;
        let coinAmt = 1;

        const friendCritChance = friendStats.critChance;
        const friendCritMultiplier = friendStats.critMultiplier;

        // ПРОВЕРКА КРИТА ДРУГА
        if (friendCritChance > 0 && Math.random() * 100 < friendCritChance) {
          fPower *= friendCritMultiplier;
          isFriendCrit = true;

          if (Math.random() * 100 < data.lvls.fCoin * 25) {
            sCoins += coinAmt;
            sLuckCoins += coinAmt;
            gotCoin = true;
          }
        }

        sFriend += fPower;
        // ПОИСКОВЫЙ ПЁС — гемы за XP друга
        const searchDogLvl = prestigeData?.skills?.searchDog || 0;

        if (searchDogLvl > 0) {
          const searchThreshold = searchDogLvl >= 2 ? 250 : 500;

          while (sFriend >= friendXpForSearchGem + searchThreshold) {
            sGems += 1;
            sDogGems += 1;
            friendXpForSearchGem += searchThreshold;

            const friendDiv = document.getElementById("friend-animation");
            if (friendDiv && friendDiv.style.display !== "none") {
              const rect = friendDiv.getBoundingClientRect();

              spawnFloatingText(
                "+1 💎",
                rect.left + rect.width / 2 + 30,
                rect.top - 35,
                "xp",
              );
            }
          }
        }
        // ПЁС МИДАСА — шанс монеты за удар друга
        const midasDogLvl = prestigeData?.skills?.midasDog || 0;

        if (midasDogLvl > 0) {
          const midasDogChance = 50;
          const midasDogCoins = midasDogLvl; // Lv1 = 1, Lv2 = 2

          if (Math.random() * 100 < midasDogChance) {
            sCoins += midasDogCoins;
            sDogCoins += midasDogCoins;

            const friendDiv = document.getElementById("friend-animation");
            if (friendDiv && friendDiv.style.display !== "none") {
              const rect = friendDiv.getBoundingClientRect();

              spawnFloatingText(
                "+" + midasDogCoins,
                rect.left + rect.width / 2 + 40,
                rect.top - 15,
                "coin",
              );
            }
          }
        }

        // --- ВИЗУАЛИЗАЦИЯ ---
        const friendDiv = document.getElementById("friend-animation");
        if (friendDiv && friendDiv.style.display !== "none") {
          const rect = friendDiv.getBoundingClientRect();
          const x = rect.left + rect.width / 2;
          const y = rect.top;

          spawnFloatingText("+" + fPower, x, y, isFriendCrit ? "crit" : "xp");

          if (gotCoin) {
            setTimeout(() => {
              spawnFloatingText("+" + coinAmt, x + 30, y - 20, "coin");
              document.getElementById("game-coins").innerText =
                `🟡 ${Math.floor(sCoins)}`;
            }, 200);
          }
        }

        friendTickCounter = 0;
      }
    } else {
      friendTickCounter = 0;
    }
    let totalNow = sClick + sFriend + sFooty + sTechniqueXP + sFinishingXP;
    document.getElementById("current-score").innerText = Math.floor(totalNow);
  }, 100);
  updateCompetitionHud();
}

// =================================
// handleKick - основной обработчик кликов по мячу и свинкам
// =================================

function handleKick(event) {
  if (icePrisonActive) {
    spawnFloatingText("FROZEN!", event.clientX, event.clientY - 30, "freeze");
    return;
  }
  let ball = event.currentTarget;

  if (ball) {
    let randomDeg = Math.floor(Math.random() * 360) - 180;
    ball.style.setProperty("--angle", randomDeg + "deg");
  }

  const clickedBall = event.currentTarget;
  const ballType = clickedBall?.dataset?.ballType || "normal";

  if (rollPlayerMiss()) {
    spawnFloatingText("MISS", event.clientX, event.clientY - 25, "miss");
    return;
  }

  // Movement is optional presentation; it must never block the existing hit.
  if (typeof showPlayerBallMovement === "function") {
    try { showPlayerBallMovement(clickedBall); }
    catch (error) { console.warn("Player movement visual failed", error); }
  }

  const isSpecialBall =
    ballType === "gold" ||
    ballType === "fire" ||
    ballType === "crystal" ||
    ballType === "combo";

  if (!isSpecialBall) {
    playSound(sounds.kick, 0.15);
  }

  let p = getPlayerKickPower();

  let isCrit = false;
  let isSuperCrit = false;

  const playerCritStats = getPlayerCritStats();
  const critChance = playerCritStats.chance;
  const critMultiplier = playerCritStats.multiplier;

  const hasFollowUp = (footballSchoolData.skills.followUp || 0) > 0;
  const guaranteedFollowUpCrit = hasFollowUp && followUpCritPending;
  followUpCritPending = false;
  const randomPlayerCrit = !guaranteedFollowUpCrit && critChance > 0 &&
    Math.random() * 100 < critChance;
  if (hasFollowUp && randomPlayerCrit) followUpCritPending = true;

  if (guaranteedFollowUpCrit || randomPlayerCrit) {
    p *= critMultiplier;
    isCrit = true;

    if (Math.random() * 100 < [0, 25, 50, 75][data.lvls.cCoin]) {
      let bonusAmount = 1;
      sCoins += bonusAmount;
      sLuckCoins += bonusAmount;

      spawnFloatingText(
        "+" + bonusAmount,
        event.clientX + 40,
        event.clientY - 20,
        "coin",
      );
    }
  }

  if (clickedBall && clickedBall.id === "piggy" && piggyState.active) {
    piggyState.hp -= p;

    if (piggyState.hp <= 0) {
      playSound(sounds.piggyBreak, 0.3, false);
      const shockwavePos = getElementCenter(clickedBall);

      sCoins += piggyState.reward;
      sPiggyCoins += piggyState.reward;

      spawnFloatingText(
        "PIGGY BROKEN!",
        event.clientX,
        event.clientY - 20,
        "crit",
      );

      setTimeout(() => {
        spawnFloatingText(
          "🟡 +" + piggyState.reward,
          event.clientX + 35,
          event.clientY + 15,
          "piggyCoin",
        );
      }, 120);

      clickedBall.style.display = "none";

      piggyState.active = false;
      piggyState.hp = 0;
      piggyState.maxHp = 0;
      piggyState.reward = 0;
      piggyState.spawnTime = 0;
      piggyState.lifeTime = 0;

      updatePiggySprite();
      updatePiggyHpBar();

      if (shockwavePos) {
        startShockwave(shockwavePos.x, shockwavePos.y, clickedBall);
      }
    } else {
      playSound(sounds.piggyHit, 0.2);
      updatePiggySprite();
      updatePiggyHpBar();
      spawnFloatingText(
        "-" + p,
        event.clientX,
        event.clientY - 10,
        isCrit ? "crit" : "xp",
      );

      clickedBall.style.transform = "translate(-50%, -50%) scale(0.92)";
      setTimeout(() => {
        clickedBall.style.transform = "translate(-50%, -50%) scale(1)";
      }, 90);
    }

    const scoreEl = document.getElementById("current-score");
    const coinsEl = document.getElementById("game-coins");
    let totalNow = sClick + sFriend + sFooty + sTechniqueXP + sFinishingXP;

    if (scoreEl) scoreEl.innerText = Math.floor(totalNow);
    if (coinsEl) coinsEl.innerText = `🟡 ${Math.floor(sCoins)}`;

    tryCloneTarget(clickedBall);
    applyFreezing(clickedBall, event);
    applyTelekinesis(clickedBall, event);

    return;
  }
  if (
    clickedBall &&
    clickedBall.classList.contains("clone-piggy") &&
    clickedBall.style.display === "block"
  ) {
    let hp = parseInt(clickedBall.dataset.hp || "0", 10);
    let reward = parseInt(clickedBall.dataset.reward || "0", 10);

    hp -= p;

    if (hp <= 0) {
      const shockwavePos = getElementCenter(clickedBall);
      playSound(sounds.piggyBreak, 0.3, false);
      sCoins += reward;
      sPiggyCoins += reward;

      spawnFloatingText(
        "PIGGY BROKEN!",
        event.clientX,
        event.clientY - 20,
        "crit",
      );

      setTimeout(() => {
        spawnFloatingText(
          "🟡 +" + reward,
          event.clientX + 35,
          event.clientY + 15,
          "piggyCoin",
        );
      }, 120);

      clickedBall.style.display = "none";
      clickedBall.dataset.ballIndex = "-1";
      if (shockwavePos) {
        startShockwave(shockwavePos.x, shockwavePos.y, clickedBall);
      }
    } else {
      playSound(sounds.piggyHit, 0.2);
      clickedBall.dataset.hp = hp.toString();

      spawnFloatingText(
        "-" + p,
        event.clientX,
        event.clientY - 10,
        isCrit ? "crit" : "xp",
      );

      clickedBall.style.transform = "translate(-50%, -50%) scale(0.92)";
      setTimeout(() => {
        clickedBall.style.transform = "translate(-50%, -50%) scale(1)";
      }, 90);
    }

    refreshMatchRuntimeUI();
    applyFreezing(clickedBall, event);
    applyTelekinesis(clickedBall, event);
    return;
  }

  if (
    clickedBall &&
    clickedBall.id === "surprise-piggy" &&
    surprisePiggyState.active
  ) {
    surprisePiggyState.hp -= p;

    if (surprisePiggyState.hp <= 0) {
      playSound(sounds.piggyBreak, 0.3, false);
      const shockwavePos = getElementCenter(clickedBall);
      sCoins += surprisePiggyState.coinReward;
      sGems += surprisePiggyState.gemReward;

      sPiggyCoins += surprisePiggyState.coinReward;
      sPiggyGems += surprisePiggyState.gemReward;

      spawnFloatingText(
        "SURPRISE!",
        event.clientX,
        event.clientY - 20,
        "ultra",
      );

      setTimeout(() => {
        spawnFloatingText(
          "🟡 +" + surprisePiggyState.coinReward,
          event.clientX + 35,
          event.clientY + 10,
          "piggyCoin",
        );
      }, 120);

      setTimeout(() => {
        spawnFloatingText(
          "💎 +" + surprisePiggyState.gemReward,
          event.clientX + 70,
          event.clientY + 30,
          "piggyGem",
        );
      }, 220);
      clickedBall.style.display = "none";

      surprisePiggyState.active = false;
      surprisePiggyState.hp = 0;
      surprisePiggyState.maxHp = 0;
      surprisePiggyState.coinReward = 0;
      surprisePiggyState.gemReward = 0;
      surprisePiggyState.spawnTime = 0;
      surprisePiggyState.lifeTime = 0;

      updateSurprisePiggySprite();
      updateSurprisePiggyHpBar();

      if (shockwavePos) {
        startShockwave(shockwavePos.x, shockwavePos.y, clickedBall);
      }
    } else {
      playSound(sounds.piggyHit, 0.22);
      updateSurprisePiggySprite();
      updateSurprisePiggyHpBar();

      spawnFloatingText(
        "-" + p,
        event.clientX,
        event.clientY - 10,
        isCrit ? "crit" : "xp",
      );

      clickedBall.style.transform = "translate(-50%, -50%) scale(0.92)";
      setTimeout(() => {
        clickedBall.style.transform = "translate(-50%, -50%) scale(1)";
      }, 90);
    }

    const scoreEl = document.getElementById("current-score");
    const coinsEl = document.getElementById("game-coins");
    let totalNow = sClick + sFriend + sFooty + sTechniqueXP + sFinishingXP;

    if (scoreEl) scoreEl.innerText = Math.floor(totalNow);
    if (coinsEl) coinsEl.innerText = `🟡 ${Math.floor(sCoins)}`;

    tryCloneTarget(clickedBall);
    applyFreezing(clickedBall, event);
    applyTelekinesis(clickedBall, event);
    return;
  }

  if (
    clickedBall &&
    clickedBall.classList.contains("clone-surprise-piggy") &&
    clickedBall.style.display === "block"
  ) {
    let hp = parseInt(clickedBall.dataset.hp || "0", 10);
    let coinReward = parseInt(clickedBall.dataset.coinReward || "0", 10);
    let gemReward = parseInt(clickedBall.dataset.gemReward || "0", 10);

    hp -= p;

    if (hp <= 0) {
      const shockwavePos = getElementCenter(clickedBall);
      playSound(sounds.piggyBreak, 0.3, false);
      sCoins += coinReward;
      sGems += gemReward;
      sPiggyCoins += coinReward;
      sPiggyGems += gemReward;

      spawnFloatingText("SURPRISE!", event.clientX, event.clientY - 20, "tele");

      setTimeout(() => {
        spawnFloatingText(
          "🟡 +" + coinReward,
          event.clientX + 35,
          event.clientY + 10,
          "piggyCoin",
        );
      }, 120);

      setTimeout(() => {
        spawnFloatingText(
          "💎 +" + gemReward,
          event.clientX + 70,
          event.clientY + 30,
          "piggyGem",
        );
      }, 220);

      clickedBall.style.display = "none";
      clickedBall.dataset.ballIndex = "-1";
      if (shockwavePos) {
        startShockwave(shockwavePos.x, shockwavePos.y, clickedBall);
      }
    } else {
      playSound(sounds.piggyHit, 0.22);
      clickedBall.dataset.hp = hp.toString();

      spawnFloatingText(
        "-" + p,
        event.clientX,
        event.clientY - 10,
        isCrit ? "crit" : "xp",
      );

      clickedBall.style.transform = "translate(-50%, -50%) scale(0.92)";
      setTimeout(() => {
        clickedBall.style.transform = "translate(-50%, -50%) scale(1)";
      }, 90);
    }

    refreshMatchRuntimeUI();
    applyFreezing(clickedBall, event);
    applyTelekinesis(clickedBall, event);
    return;
  }

  const rehearsedMoveHit = clickedBall?.id === "ball" &&
    clickedBall.dataset.rehearsedMove === "1";
  const xpBeforeSpecial = { ball: sBallXP, fire: sFireXP, combo: sComboXP, crit: sSpecialCritXP };
  let isSpecialCrit = false;

  if (isSpecialBall && playerCritStats.specialChance > 0) {
    const specialCritChance = playerCritStats.specialChance;
    if (Math.random() * 100 < specialCritChance) {
      const oldP = p;
      p *= 3;
      const bonusXP = p - oldP;

      sBallXP += bonusXP;
      sSpecialCritXP += bonusXP;
      isSpecialCrit = true;
    }
  }

  if (ballType === "gold") {
    playSound(sounds.gold, 0.25);

    const amount = Math.max(1, Math.round(1 + p * 0.05));

    sCoins += amount;
    sBallCoins += amount;
    sGoldCoins += amount;
    console.log("GOLD HIT", sGoldCoins);

    spawnFloatingText(
      "+" + amount,
      event.clientX + 35,
      event.clientY - 35,
      "coin",
    );
  }

  if (ballType === "fire") {
    playSound(sounds.fire, 0.2);
    const oldP = p;
    p *= 3;
    const bonusXP = p - oldP;
    sBallXP += bonusXP;
    sFireXP += bonusXP;

    if (isCrit) isSuperCrit = true;

    spawnFloatingText("FIRE!", event.clientX + 35, event.clientY - 35, "crit");
  }

  if (ballType === "combo") {
    playSound(sounds.combo, 0.25);
    const oldP = p;
    p *= 3;
    const bonusXP = p - oldP;
    sBallXP += bonusXP;
    sComboXP += bonusXP;

    if (isCrit) isSuperCrit = true;

    const coinAmount = Math.max(1, Math.round(1 + p * 0.05));
    const gemAmount = Math.max(1, Math.round(1 + p * 0.01));

    sCoins += coinAmount;
    sBallCoins += coinAmount;
    sComboCoins += coinAmount;

    sGems += gemAmount;
    sBallGems += gemAmount;
    sComboGems += gemAmount;

    spawnFloatingText("COMBO!", event.clientX + 35, event.clientY - 35, "crit");

    spawnFloatingText(
      "+" + coinAmount,
      event.clientX + 65,
      event.clientY - 10,
      "coin",
    );

    spawnFloatingText(
      "+" + gemAmount + " 💎",
      event.clientX + 90,
      event.clientY + 10,
      "xp",
    );
  }
  if (ballType === "crystal") {
    playSound(sounds.crystal, 0.25);

    const amount = Math.max(1, Math.round(1 + p * 0.01));

    sGems += amount;
    sBallGems += amount;
    sCrystalGems += amount;
    console.log("CRYSTAL HIT", sCrystalGems);

    spawnFloatingText(
      "+" + amount + " 💎",
      event.clientX + 35,
      event.clientY - 35,
      "xp",
    );
  }

  if (data.lvls.midas > 0) {
    const midasChances = [0, 3, 6, 9];
    const midasChance = midasChances[data.lvls.midas] || 0;

    if (Math.random() * 100 < midasChance) {
      const midasBonus = 1 + (data.lvls.midasCrit || 0);

      sCoins += midasBonus;
      sMidasCoins += midasBonus;

      spawnFloatingText(
        "+" + midasBonus,
        event.clientX + 45,
        event.clientY + 35,
        "midas",
      );
    }
  }

  if (Math.random() * 100 < getPlayerDelayChance()) {
    curMs += 1000;

    spawnFloatingText("+1", event.clientX + 20, event.clientY + 40, "time");

    if (data.lvls.timeCoin > 0) {
      let bonus = data.lvls.timeCoin;
      sCoins += bonus;
      sLuckCoins += bonus;

      spawnFloatingText(
        "+" + bonus,
        event.clientX + 60,
        event.clientY + 20,
        "coin",
      );
    }

    let b = document.getElementById("time-bonus");
    if (b) {
      b.classList.add("show-bonus");
      setTimeout(() => b.classList.remove("show-bonus"), 500);
    }
  }
  // XP only: reward currencies above retain the original kick power.
  if (rehearsedMoveHit) {
    p *= 2;
    sBallXP += sBallXP - xpBeforeSpecial.ball;
    sFireXP += sFireXP - xpBeforeSpecial.fire;
    sComboXP += sComboXP - xpBeforeSpecial.combo;
    sSpecialCritXP += sSpecialCritXP - xpBeforeSpecial.crit;
  }
  console.log("HIT:", ballType, "POWER:", p);

  if (typeof tryItalianBlock === "function" && tryItalianBlock(p, event)) {
    // удар заблокирован
  } else if (
    typeof trySpanishCounterAttack === "function" &&
    trySpanishCounterAttack(p, event)
  ) {
    // контратака
  } else {
    sClick += p;
    if (clickedBall && (clickedBall.id === "ball" || clickedBall.classList.contains("extra-ball"))) {
      clickedBall.dataset.lastPlayerHitXP = String(p);
    }
  }

  let totalNow = sClick + sFriend + sFooty + sTechniqueXP + sFinishingXP;

  if (totalNow < 0) totalNow = 0;

  const scoreEl = document.getElementById("current-score");
  const coinsEl = document.getElementById("game-coins");

  if (scoreEl) scoreEl.innerText = Math.floor(totalNow);
  if (coinsEl) coinsEl.innerText = `🟡 ${Math.floor(sCoins)}`;

  if (isSuperCrit && isSpecialCrit) {
    spawnFloatingText("ULTRA CRIT!", event.clientX, event.clientY, "ultra");
  } else if (isSuperCrit) {
    spawnFloatingText("SUPER CRIT!", event.clientX, event.clientY, "crit");
  } else if (isSpecialCrit) {
    spawnFloatingText("SPECIAL CRIT!", event.clientX, event.clientY, "crit");
  } else {
    spawnFloatingText(
      "+" + p,
      event.clientX,
      event.clientY,
      isCrit ? "crit" : "xp",
    );
  }

  if (!isPitbullCompetitionMatch() && data.lvls.reward > 0) {
    let threshold = 1300 - data.lvls.reward * 100;
    const bigRewardBonuses = [0, 1, 3, 6];

    while (totalNow >= xpForCoin + threshold) {
      let bonus = 3 + (bigRewardBonuses[data.lvls.bigReward] || 0);
      sCoins += bonus;
      sRewardCoins += bonus;
      xpForCoin += threshold;

      spawnFloatingText(
        "+" + bonus,
        event.clientX - 40,
        event.clientY - 40,
        "coin",
      );
    }
  }

  if (!isPitbullCompetitionMatch() && data.lvls.personalReward > 0) {
    const gemThresholds = [0, 1500, 1250, 1000];
    const threshold = gemThresholds[data.lvls.personalReward] || 0;

    while (threshold > 0 && sClick >= personalXpForGem + threshold) {
      sGems += 1;
      sPersonalRewardGems += 1;
      personalXpForGem += threshold;

      spawnFloatingText("+1 💎", event.clientX - 20, event.clientY - 60, "xp");
    }
  }

  tryCloneTarget(clickedBall);
  applyFreezing(clickedBall, event);
  applyTelekinesis(clickedBall, event);
}

function showEl(id, display = "flex") {
  const el = document.getElementById(id);
  if (el) el.style.display = display;
}

function hideEl(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = "none";
}

// =================================
// GAME END
// ================================

function stopGame() {
  if (matchSettlementDone) return;
  matchSettlementDone = true;
  if (typeof resetPlayerMovement === "function") resetPlayerMovement();
  if (typeof settleSpaceCompetition === "function") settleSpaceCompetition();
  document.querySelectorAll(".footballer-income").forEach((label) => label.remove());
  stopCompetitionEnemy();
  clearTimeout(mainBallMoveTimeout);
  clearInterval(ballMoveInterval);
  clearInterval(gInt);
  clearInterval(aInt);
  clearInterval(extraBallSpawnInterval);
  clearInterval(extraBallLifeInterval);
  clearInterval(piggySpawnInterval);
  clearInterval(piggyLifeInterval);
  clearInterval(surprisePiggySpawnInterval);
  clearInterval(surprisePiggyLifeInterval);
  stopReflex();
  clearShockwaveTimeouts();
  clearInterval(cloneLifeInterval);
  stopTechniqueShotEvent();

  clonePiggies.forEach((p) => p.remove());
  cloneSurprisePiggies.forEach((p) => p.remove());
  clonePiggies = [];
  cloneSurprisePiggies = [];

  playMusic("menu");

  const shockwaveRing = document.getElementById("shockwave-ring");
  if (shockwaveRing) shockwaveRing.classList.remove("active");

  const piggy = document.getElementById("piggy");
  if (piggy) piggy.style.display = "none";

  const surprisePiggy = document.getElementById("surprise-piggy");
  if (surprisePiggy) surprisePiggy.style.display = "none";

  piggyState.active = false;
  piggyState.hp = 0;
  piggyState.maxHp = 0;
  piggyState.reward = 0;
  piggyState.spawnTime = 0;
  piggyState.lifeTime = 0;

  surprisePiggyState.active = false;
  surprisePiggyState.hp = 0;
  surprisePiggyState.maxHp = 0;
  surprisePiggyState.coinReward = 0;
  surprisePiggyState.gemReward = 0;
  surprisePiggyState.spawnTime = 0;
  surprisePiggyState.lifeTime = 0;

  updatePiggySprite();
  updateSurprisePiggySprite();
  updatePiggyHpBar();
  updateSurprisePiggyHpBar();

  extraBalls.forEach((ball) => ball.remove());
  extraBalls = [];
  currentExtraBallIndexes = [];
  currentMainBallIndex = -1;

  const viewersContainer = document.getElementById("viewers-container");
  if (viewersContainer) viewersContainer.innerHTML = "";

  let vC = actualViewerCount || 0;
  let fC = getFanCount();
  let totalPeople = vC + fC;

  if (currentMode === "competition" || isNightMatch()) {
    vC = 0;
    fC = 0;
    totalPeople = 0;
  }

  let vipChance = 0;

  if (currentMode !== "competition" && !isNightMatch()) {
    vipChance = [0, 30, 60, 90][data.lvls.vip || 0] || 0;

    if (Math.random() * 100 < vipChance) {
      sGems += 5;
      sVipGems += 5;
    }
  }

  let cBase = totalPeople * 2;

  clearInterval(friendAnimationInterval);
  friendAnimationInterval = null;

  const friendAnim = document.getElementById("friend-animation");
  if (friendAnim) friendAnim.style.display = "none";

  let drinkMoney = 0;
  let attrMoney = 0;
  let dCh = [0, 30, 60, 90][data.lvls.drink || 0] || 0;
  let aCh = [0, 10, 20, 30][data.lvls.attr || 0] || 0;

  for (let i = 0; i < totalPeople; i++) {
    if (Math.random() * 100 < dCh) drinkMoney++;
  }

  for (let i = 0; i < fC; i++) {
    if (Math.random() * 100 < aCh) attrMoney += 5;
  }

  let cExtra = drinkMoney + attrMoney;

  let crystalTimeThresholds = [0, 18, 17, 16];
  let crystalTimeNeed = crystalTimeThresholds[data.lvls.crystalTime || 0] || 0;

  if (crystalTimeNeed > 0) {
    let totalSeconds = Math.floor(totalEl / 1000);
    let extraSeconds = totalSeconds - crystalTimeNeed;

    if (extraSeconds > 0) {
      sGems += extraSeconds;
      sCrystalTimeGems += extraSeconds;
    }
  }

  const xpBreakdown = getMatchXPBreakdown();
  let totalXP = Math.floor(xpBreakdown.total);

  if (currentMode === "competition") {
    const playerScore = Math.floor(getCompetitionPlayerScore());
    const enemyScore = Math.floor(competitionState.enemyScore || 0);

    const overlay = document.getElementById("competition-summary-overlay");
    const title = document.getElementById("competition-result-title");
    const playerScoreEl = document.getElementById(
      "competition-result-player-score",
    );
    const enemyScoreEl = document.getElementById(
      "competition-result-enemy-score",
    );

    if (playerScoreEl) playerScoreEl.innerText = playerScore;
    if (enemyScoreEl) enemyScoreEl.innerText = enemyScore;

    let rewardXP = playerScore;

    let rewardCoins = Math.floor(playerScore / 100) + Math.floor(sCoins || 0);

    let rewardGems = Math.floor(sGems || 0);

    if (isPitbullCompetitionMatch()) {
      // Обычная награда + Большой куш считаются от финального счёта
      if (data.lvls.reward > 0) {
        const threshold = 1300 - data.lvls.reward * 100;
        const bigRewardBonuses = [0, 1, 3, 6];
        const bonusPerReward = 3 + (bigRewardBonuses[data.lvls.bigReward] || 0);

        const rewardCount = Math.floor(playerScore / threshold);
        const rewardBonusCoins = rewardCount * bonusPerReward;

        rewardCoins += rewardBonusCoins;
        sRewardCoins += rewardBonusCoins;
      }

      // Личная награда тоже считается от финального счёта
      if (data.lvls.personalReward > 0) {
        const gemThresholds = [0, 1500, 1250, 1000];
        const threshold = gemThresholds[data.lvls.personalReward] || 0;

        if (threshold > 0) {
          const gemCount = Math.floor(playerScore / threshold);

          rewardGems += gemCount;
          sPersonalRewardGems += gemCount;
        }
      }
    }

    const isWin = playerScore > enemyScore;
    if (playerScore < enemyScore && typeof requestWizardRebirthUnlock === "function") requestWizardRebirthUnlock("defeat");

    let clearBonusCoins = 0;
    let clearBonusGems = 0;

    const selectedOpponent = data.competition.selected || "spain";

    const firstClearBonus = claimCompetitionFirstClear(selectedOpponent, isWin);
    clearBonusCoins = firstClearBonus.coins;
    clearBonusGems = firstClearBonus.gems;
    rewardCoins += clearBonusCoins;
    rewardGems += clearBonusGems;

    const competitionAmuletBonus = getAmuletMatchRewardBonus(rewardXP, rewardCoins, currentMode);
    rewardXP += competitionAmuletBonus.xp;
    rewardCoins += competitionAmuletBonus.coins;
    const amuletRewards = document.getElementById("competition-amulet-bonuses");
    if (amuletRewards) {
      amuletRewards.hidden = !competitionAmuletBonus.xp && !competitionAmuletBonus.coins;
      amuletRewards.textContent = [
        competitionAmuletBonus.xp ? `Амулет профессионала: +${competitionAmuletBonus.xp} XP` : "",
        competitionAmuletBonus.coins ? `Амулет богатства: +${competitionAmuletBonus.coins} монет` : "",
      ].filter(Boolean).join(" · ");
    }

    data.xp += rewardXP;
    data.coins += rewardCoins;
    data.gems += rewardGems;
  if (typeof recordWizardGemReceipt === "function") recordWizardGemReceipt(rewardGems);

    const clearBonusBlock = document.getElementById("competition-clear-bonus");

    if (clearBonusBlock) {
      if (clearBonusCoins > 0 || clearBonusGems > 0) {
        clearBonusBlock.style.display = "block";
        document.getElementById("comp-clear-coins").innerText = clearBonusCoins;
        document.getElementById("comp-clear-gems").innerText = clearBonusGems;
      } else {
        clearBonusBlock.style.display = "none";
      }
    }

    document.getElementById("comp-xp").innerText = rewardXP;
    document.getElementById("comp-coins").innerText = rewardCoins;

    console.log("=== COMP GEMS DEBUG ===");
    console.log("playerScore:", playerScore);
    console.log("sGems:", sGems);
    console.log("sCrystalTimeGems:", sCrystalTimeGems);
    console.log("sPersonalRewardGems:", sPersonalRewardGems);
    console.log("sVipGems:", sVipGems);
    console.log("sBallGems:", sBallGems);
    console.log("sPiggyGems:", sPiggyGems);
    console.log("sTeleGems:", sTeleGems);
    console.log("rewardGems:", rewardGems);

    document.getElementById("comp-gems").innerText = rewardGems;

    if (title) {
      if (playerScore > enemyScore) {
        title.innerText = "🏆 ПОБЕДА!";
        title.style.color = "#2ecc71";

        const selected = data.competition.selected;

        if (selected === "spain") {
          data.competition.unlocked.england = true;
        }

        if (selected === "england") {
          data.competition.unlocked.netherlands = true;
        }

        if (selected === "netherlands") {
          data.competition.unlocked.germany = true;
        }

        if (selected === "germany") {
          data.competition.unlocked.cameroon = true;
        }

        if (selected === "cameroon") {
          data.competition.unlocked.norway = true;
        }

        if (selected === "norway") {
          data.competition.unlocked.italy = true;
        }

        if (selected === "italy") {
          data.competition.unlocked.brazil = true;
        }

        if (selected === "brazil") {
          data.competition.unlocked.france = true;
        }
        if (selected === "france") data.competition.unlocked.space = true;
        if (selected === "space") data.competition.unlocked.unknown = true;
      } else if (playerScore < enemyScore) {
        title.innerText = "❌ ПОРАЖЕНИЕ";
        title.style.color = "#e74c3c";
      } else {
        title.innerText = "🤝 НИЧЬЯ";
        title.style.color = "#f7e708";
      }
    }

    recordAlmanacCompetition(selectedOpponent, isWin);
    if (overlay) overlay.style.display = "flex";

    updateUI();

    return;
  }

  let totalMatchCoins = sCoins + cBase + cExtra;
  let totalMatchGems = sGems;
  let recordBonusCoins = 0;

  const oldXpRecord = matchHistory.lifeRecords.xp || 0;
  const isNewXpRecord = totalXP > oldXpRecord;

  if (isNewXpRecord && (data.lvls.record || 0) > 0) {
    recordBonusCoins = [0, 20, 40, 60][data.lvls.record || 0] || 0;

    totalMatchCoins += recordBonusCoins;
  }

  const amuletRewardBonus = getAmuletMatchRewardBonus(totalXP, totalMatchCoins, currentMode);
  totalXP += amuletRewardBonus.xp;
  totalMatchCoins += amuletRewardBonus.coins;

  const pureClickXP = xpBreakdown.player;
  const pureFireXP = xpBreakdown.fire;
  const pureComboXP = xpBreakdown.combo;

  const pureGoldCoins = Math.max(
    0,
    sGoldCoins - sTeleGoldCoins - sShockGoldCoins,
  );

  const pureComboCoins = Math.max(
    0,
    sComboCoins - sTeleComboCoins - sShockComboCoins,
  );

  const pureCrystalGems = Math.max(
    0,
    sCrystalGems - sTeleCrystalGems - sShockCrystalGems,
  );

  const pureComboGems = Math.max(
    0,
    sComboGems - sTeleComboGems - sShockComboGems,
  );

  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.innerText = val;
  };

  setVal("res-time", (totalEl / 1000).toFixed(1) + "s");

  if (currentMode !== "competition") {
    setVal("res-visitors", totalPeople);
  }

  setVal("res-xp-total", totalXP);
  setVal("res-xp-amulet-professional", amuletRewardBonus.xp);
  if (amuletRewardBonus.xp > 0) showEl("row-res-amulet-professional");
  else hideEl("row-res-amulet-professional");
  setVal("res-xp-click", Math.floor(pureClickXP));
  setVal("res-xp-friend", Math.floor(sFriend));
  setVal("res-xp-footy", Math.floor(sFooty));
  setVal("res-xp-fire", Math.floor(pureFireXP));
  setVal("res-xp-combo", Math.floor(pureComboXP));
  setVal("res-xp-tele", Math.floor(sTeleXP));
  setVal("res-xp-shock", Math.floor(sShockXP));
  setVal("res-xp-technique", Math.floor(sTechniqueXP));
  setVal("res-xp-finishing", Math.floor(sFinishingXP));

  setVal("res-coin-total", totalMatchCoins);
  setVal("res-coin-amulet-wealth", amuletRewardBonus.coins);
  if (amuletRewardBonus.coins > 0) {
    showEl("row-res-amulet-wealth");
    showEl("summary-coin-col", "block");
  } else hideEl("row-res-amulet-wealth");
  setVal("res-coin-base", cBase);
  setVal("res-coin-luck", Math.floor(sLuckCoins));
  setVal("res-coin-midas", Math.floor(sMidasCoins));
  setVal("res-coin-reward", Math.floor(sRewardCoins));
  setVal("res-coin-gold", Math.floor(pureGoldCoins));
  setVal("res-coin-combo", Math.floor(pureComboCoins));
  setVal("res-coin-piggy", Math.floor(sPiggyCoins));
  setVal("res-coin-tele", Math.floor(sTeleCoins));
  setVal("res-coin-shock", Math.floor(sShockCoins));
  setVal("res-coin-drink", drinkMoney);
  setVal("res-coin-attr", attrMoney);
  setVal("res-coin-dog", Math.floor(sDogCoins));
  setVal("res-coin-record", recordBonusCoins);

  setVal("res-gem-crystal", Math.floor(pureCrystalGems));
  setVal("res-gem-combo", Math.floor(pureComboGems));
  setVal("res-gem-vip", Math.floor(sVipGems));
  setVal("res-gem-time", Math.floor(sCrystalTimeGems));
  setVal("res-gem-personal", Math.floor(sPersonalRewardGems));
  setVal("res-gem-piggy", Math.floor(sPiggyGems));
  setVal("res-gem-tele", Math.floor(sTeleGems));
  setVal("res-gem-shock", Math.floor(sShockGems));
  setVal("res-gem-dog", Math.floor(sDogGems));
  setVal("res-gem-total", Math.floor(totalMatchGems));

  data.xp += totalXP;
  data.coins += totalMatchCoins;
  data.gems += totalMatchGems;
  if (typeof recordWizardGemReceipt === "function") recordWizardGemReceipt(totalMatchGems);
  updateUI();

  if (pureFireXP > 0) showEl("row-res-fire-xp");
  if (pureComboXP > 0) showEl("row-res-combo-xp");
  if (data.lvls.friend > 0) showEl("row-res-friend-xp");
  if (data.lvls.footy > 0) showEl("row-res-footy-xp");
  if (sTeleXP > 0) showEl("row-res-tele-xp");
  if (sShockXP > 0) showEl("row-res-shock-xp");
  if (sTechniqueXP > 0) showEl("row-res-technique-xp");
  if (sFinishingXP > 0) showEl("row-res-finishing-xp");

  if (data.lvls.viewer > 0 || data.lvls.vStand > 0 || data.lvls.fan > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-base");
    showEl("row-res-visitors", "inline");
  }

  if (sLuckCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-luck");
  }

  if (sMidasCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-midas");
  }

  if (sRewardCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-reward");
  }
  if (recordBonusCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-record");
  }

  if (sDogCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-dog-coin");
  }

  if (pureGoldCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-gold-coin");
  }

  if (pureComboCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-combo-coin");
  }

  if (sPiggyCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-piggy-coin");
  }

  if (sTeleCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-tele-coin");
  }
  if (sShockCoins > 0) {
    showEl("summary-coin-col", "block");
    showEl("row-res-shock-coin");
  }

  if (data.lvls.drink > 0) showEl("row-res-drink");
  if (data.lvls.attr > 0) showEl("row-res-attr");

  if (totalMatchGems > 0) {
    showEl("summary-gem-col", "block");

    if (sPiggyGems > 0) showEl("row-res-gem-piggy");
    if (pureCrystalGems > 0) showEl("row-res-gem-crystal");
    if (pureComboGems > 0) showEl("row-res-gem-combo");
    if (sVipGems > 0) showEl("row-res-gem-vip");
    if (sCrystalTimeGems > 0) showEl("row-res-gem-time");
    if (sPersonalRewardGems > 0) showEl("row-res-gem-personal");
    if (sTeleGems > 0) showEl("row-res-tele-gem");
    if (sShockGems > 0) showEl("row-res-shock-gem");
    if (sDogGems > 0) showEl("row-res-gem-dog");

    showEl("row-res-total-gem");
  }

  if (totalMatchCoins > 0) showEl("row-res-total-coin");

  const overlay = document.getElementById("summary-overlay");
  const closeSummaryButton = document.getElementById("close-summary-btn");

  if (overlay) overlay.style.display = "flex";

  if (closeSummaryButton) {
    closeSummaryButton.disabled = true;

    setTimeout(() => {
      closeSummaryButton.disabled = false;
    }, 600);
  }

  registerMatchResults();
  recordAlmanacMatch(currentMode, currentNormalFieldType);
  awardMatchAmulets(currentMode, currentNormalFieldType);
}
function closeSummary() {
  document.getElementById("summary-overlay").style.display = "none";

  // Сбрасываем видимость всех динамических строк
  const idsToHide = [
    "row-res-amulet-professional",
    "row-res-amulet-wealth",
    "summary-coin-col",
    "summary-gem-col",
    "row-res-base",
    "row-res-luck",
    "row-res-drink",
    "row-res-attr",
    "row-res-total-coin",
    "row-res-friend-xp",
    "row-res-footy-xp",
    "row-res-gem-personal",
    "row-res-total-gem",
    "row-res-gem-vip",
    "row-res-reward",
    "row-res-midas",
    "row-res-fire-xp",
    "row-res-combo-xp",
    "row-res-gold-coin",
    "row-res-combo-coin",
    "row-res-gem-crystal",
    "row-res-gem-combo",
    "row-res-visitors",
    "row-res-gem-time",
    "row-res-piggy-coin",
    "row-res-gem-piggy",
    "row-res-tele-xp",
    "row-res-technique-xp",
    "row-res-finishing-xp",
    "row-res-tele-coin",
    "row-res-tele-gem",
    "row-res-shock-xp",
    "row-res-shock-coin",
    "row-res-shock-gem",
    "row-res-dog-coin",
    "row-res-gem-dog",
    "row-res-record",
  ];
  idsToHide.forEach((id) => {
    let el = document.getElementById(id);
    if (el) el.style.display = "none";
  });

  document.getElementById("top-stats-ui").classList.remove("active");
  document.getElementById("competition-hud").classList.remove("active");
  document.getElementById("game-screen").classList.remove("active");
  document.getElementById("menu-screen").classList.add("active");
  document.getElementById("admin-ui").style.display = "flex";

  currentMode = "normal";
  applyCompetitionVisuals();
  hideCompetitionPlayerCardClone();
  hideCompetitionEnemyCard();
  updatePitbullVisibility();
  updateUI();
  maybeShowWizardWelcome();
}

function fmt(ms) {
  let t = Math.max(0, ms);
  let m = Math.floor(t / 60000);
  let s = Math.floor((t % 60000) / 1000);
  let c = Math.floor((t % 1000) / 10);
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}:${c.toString().padStart(2, "0")}`;
}

function getExpectedIncome() {
  const viewerCapacity = getViewerCapacity();
  const viewerChance = 30 + ([0, 10, 20, 30][data.lvls.adCampaign || 0] || 0);

  const expectedViewers = viewerCapacity * (viewerChance / 100);
  const fans = getFanCount();
  const expectedPeople = fans + expectedViewers;

  // Билеты
  const expectedTickets = expectedPeople * 2;

  // Напитки
  const dCh = [0, 30, 60, 90][data.lvls.drink || 0] || 0;
  const expectedDrinks = expectedPeople * (dCh / 100);

  // Атрибутика по 5 монет
  const aCh = [0, 10, 20, 30][data.lvls.attr || 0] || 0;
  const expectedAttr = fans * (aCh / 100) * 5;

  return Math.round(expectedTickets + expectedDrinks + expectedAttr);
}

function getExpectedPeople() {
  const viewerCapacity = getViewerCapacity();
  const viewerChance = 30 + ([0, 10, 20, 30][data.lvls.adCampaign || 0] || 0);

  const expectedViewers = viewerCapacity * (viewerChance / 100);
  const fans = getFanCount();

  return Math.round(fans + expectedViewers);
}
function updateLiveStats() {
  const prestigeSkills =
    typeof prestigeData !== "undefined" && prestigeData.skills
      ? prestigeData.skills
      : {};
  const footyTotal = getFootballerPowerPerSecond();

  const dogPowerBonuses = [0, 3, 7, 12];
  const friendBase = data.lvls.friend || 0;
  const friendBonus = (data.lvls.friendPower || 0) * 2;
  const prestigeDogPower = dogPowerBonuses[prestigeSkills.dogPower || 0] || 0;

  const teamVal = friendBase + friendBonus + prestigeDogPower + footyTotal;

  const damageVal =
    typeof getPlayerKickPower === "function"
      ? getPlayerKickPower()
      : data.lvls.click;

  const ballLifeVal = (getMainBallLifeTime() / 1000).toFixed(2) + "с";
  const specialBallLifeVal = (getExtraBallLifeTime() / 1000).toFixed(2) + "с";

  const critStats = getPlayerCritStats();
  const critVal = `${critStats.chance}%`;

  const delayVal = formatDisplayNumber(getPlayerDelayChance()) + "%";

  const specialCritVal = `${critStats.specialChance}%`;

  const peopleVal = "~" + getExpectedPeople();
  const expectedIncome = getExpectedIncome();
  const incomeBonus = typeof getActiveAmuletBonuses === "function"
    ? (getActiveAmuletBonuses().finalCoinPercent || 0) : 0;
  const incomeVal = "~" + (expectedIncome + Math.floor(expectedIncome * incomeBonus / 100));

  const topBoxLeft = document.getElementById("top-box-left");
  const topBoxMiddle = document.getElementById("top-box-middle");
  const topBoxRight = document.getElementById("top-box-right");

  const rowTopDamage = document.getElementById("row-top-damage");
  const rowTopBallLife = document.getElementById("row-top-ball-life");
  const rowTopTeam = document.getElementById("row-top-team");
  const rowTopCrit = document.getElementById("row-top-crit");
  const rowTopDelay = document.getElementById("row-top-delay");
  const rowTopSpecialLife = document.getElementById("row-top-special-life");
  const rowTopPeople = document.getElementById("row-top-people");
  const rowTopIncome = document.getElementById("row-top-income");
  const rowTopSpecialCrit = document.getElementById("row-top-special-crit");
  const specialCritEl = document.getElementById("top-stat-special-crit");

  const damageEl = document.getElementById("top-stat-damage");
  const ballLifeEl = document.getElementById("top-stat-ball-life");
  const teamEl = document.getElementById("top-stat-team");
  const critEl = document.getElementById("top-stat-crit");
  const delayEl = document.getElementById("top-stat-delay");
  const specialLifeEl = document.getElementById("top-stat-special-life");
  const peopleEl = document.getElementById("top-stat-people");
  const incomeEl = document.getElementById("top-stat-income");

  if (damageEl) damageEl.innerText = formatDisplayNumber(damageVal);
  if (ballLifeEl) ballLifeEl.innerText = ballLifeVal;
  if (teamEl) teamEl.innerText = formatDisplayNumber(teamVal);
  if (critEl) critEl.innerText = critVal;
  if (delayEl) delayEl.innerText = delayVal;
  if (peopleEl) peopleEl.innerText = peopleVal;
  if (incomeEl) incomeEl.innerText = incomeVal;
  if (specialLifeEl) specialLifeEl.innerText = specialBallLifeVal;
  if (specialCritEl) specialCritEl.innerText = specialCritVal;

  // Левый блок — всегда виден
  if (topBoxLeft) topBoxLeft.style.display = "block";

  const hasTeam = data.lvls.friend > 0 || data.lvls.footy > 0;

  if (rowTopDamage) rowTopDamage.style.display = "block";
  if (rowTopBallLife) rowTopBallLife.style.display = "block";
  if (rowTopTeam) rowTopTeam.style.display = hasTeam ? "block" : "none";

  // Меняем порядок строк в левом блоке
  if (topBoxLeft && rowTopDamage && rowTopBallLife && rowTopTeam) {
    if (hasTeam) {
      // СИЛА → ПАРТНЁРЫ → ЖИЗНЬ МЯЧА
      topBoxLeft.appendChild(rowTopDamage);
      topBoxLeft.appendChild(rowTopTeam);
      topBoxLeft.appendChild(rowTopBallLife);
    } else {
      // СИЛА → ЖИЗНЬ МЯЧА
      topBoxLeft.appendChild(rowTopDamage);
      topBoxLeft.appendChild(rowTopBallLife);
    }
  }

  // Средний блок — только когда открыт крит или затяжка
  let showMiddle = false;

  if (rowTopCrit) {
    const show = critStats.chance > 0;

    rowTopCrit.style.display = show ? "block" : "none";
    if (show) showMiddle = true;
  }
  if (rowTopSpecialLife) {
    const show = data.lvls.specialReaction > 0;

    rowTopSpecialLife.style.display = show ? "block" : "none";

    if (show) showMiddle = true;
  }

  if (rowTopDelay) {
    const show = getPlayerDelayChance() > 0;
    rowTopDelay.style.display = show ? "block" : "none";
    if (show) showMiddle = true;
  }

  if (topBoxMiddle) {
    topBoxMiddle.style.display = showMiddle ? "block" : "none";
  }

  // The right block can also show an amulet's special crit without audience skills.
  const showAudience =
    data.lvls.viewer > 0 ||
    data.lvls.fan > 0 ||
    data.lvls.vStand > 0 ||
    data.lvls.fSec > 0 ||
    data.lvls.drink > 0 ||
    data.lvls.attr > 0 ||
    data.lvls.adCampaign > 0;
  const showRight = showAudience || critStats.specialChance > 0;

  if (topBoxRight) {
    topBoxRight.style.display = showRight ? "block" : "none";
  }

  if (rowTopPeople) rowTopPeople.style.display = showAudience ? "block" : "none";
  if (rowTopIncome) rowTopIncome.style.display = showAudience ? "block" : "none";
  if (rowTopSpecialCrit) {
    const show = critStats.specialChance > 0;

    rowTopSpecialCrit.style.display = show ? "block" : "none";
  }
}
initTree();
updateUI();
renderPlayerPreview();
setTimeout(centerTreeOnClickNode, 50);

function initCustomizationControls() {
  const headButtons = document.querySelectorAll(".js-change-head");

  headButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const step = Number(button.dataset.step);
      changeHead(step);
    });
  });

  const colorGrids = document.querySelectorAll(".color-grid");

  colorGrids.forEach((grid) => {
    grid.addEventListener("click", (event) => {
      const colorButton = event.target.closest(".color-opt");
      if (!colorButton) return;

      const part = grid.dataset.part;
      const color = colorButton.dataset.color;

      updatePartColor(part, color);
    });
  });

  const savePlayerButton = document.getElementById("save-player-btn");
  if (savePlayerButton) {
    savePlayerButton.addEventListener("click", savePlayerAndStart);
  }
}

function initAdminControls() {
  const adminButtons = document.querySelectorAll(".js-admin-add");
  const adminMaxAllBtn = document.getElementById("admin-max-all-btn");

  if (adminMaxAllBtn) {
    adminMaxAllBtn.addEventListener("click", () => {
      Object.keys(data.max).forEach((key) => {
        data.lvls[key] = data.max[key];
      });

      data.xp = 9999999;
      data.coins = 9999999;
      data.gems = 9999999;
      recordWizardGemReceipt(9999999);

      if (data.competition?.unlocked) {
        data.competition.unlocked.spain = true;
        data.competition.unlocked.england = true;
        data.competition.unlocked.germany = true;
        data.competition.unlocked.netherlands = true;
        data.competition.unlocked.norway = true;
        data.competition.unlocked.brazil = true;
        data.competition.unlocked.italy = true;
        data.competition.unlocked.cameroon = true;
        data.competition.unlocked.france = true;
        data.competition.unlocked.space = true;
        data.competition.unlocked.unknown = true;
      }

      updateUI();
    });
  }

  adminButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const resource = button.dataset.resource;
      const amount = Number(button.dataset.amount);

      addRes(resource, amount);
    });
  });
}

function initMainButtons() {
  const startMatchButton = document.getElementById("start-match-btn");

  if (startMatchButton) {
    startMatchButton.addEventListener("click", () => startGame("normal"));
  }

  const startCompetitionButton = document.getElementById(
    "start-competition-btn",
  );

  if (startCompetitionButton) {
    startCompetitionButton.addEventListener("click", openCompetitionMenu);
  }

  const openJewelryButton = document.getElementById("open-jewelry-btn");

  if (openJewelryButton) {
    openJewelryButton.addEventListener("click", openJewelryMenu);
  }

  const closeJewelryButton = document.getElementById("close-jewelry-btn");

  if (closeJewelryButton) {
    closeJewelryButton.addEventListener("click", closeJewelryMenu);
  }

  document.querySelectorAll(".jewelry-buy-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const amount = button.dataset.amount;

      buyJewelryGems(amount === "max" ? "max" : Number(amount));
    });
  });

  document.querySelectorAll(".jewelry-sell-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const amount = button.dataset.amount;

      sellJewelryGems(amount === "max" ? "max" : Number(amount));
    });
  });

  const closeSummaryButton = document.getElementById("close-summary-btn");

  if (closeSummaryButton) {
    closeSummaryButton.addEventListener("click", closeSummary);
  }
}

const restartCompetitionBtn = document.getElementById(
  "restart-competition-btn",
);

const saveGameBtn = document.getElementById("save-game-btn");

if (saveGameBtn) {
  saveGameBtn.addEventListener("click", saveGame);
}

if (restartCompetitionBtn) {
  restartCompetitionBtn.addEventListener("click", () => {
    const overlay = document.getElementById("competition-summary-overlay");
    if (overlay) overlay.style.display = "none";

    startGame("competition");
  });
}
const closeCompetitionSummaryButton = document.getElementById(
  "close-competition-summary-btn",
);
if (closeCompetitionSummaryButton) {
  closeCompetitionSummaryButton.addEventListener(
    "click",
    closeCompetitionSummary,
  );
}

function closeCompetitionSummary() {
  const overlay = document.getElementById("competition-summary-overlay");
  if (overlay) overlay.style.display = "none";

  document.getElementById("competition-hud").classList.remove("active");
  document.getElementById("game-screen").classList.remove("active");
  document.getElementById("menu-screen").classList.add("active");
  document.getElementById("admin-ui").style.display = "flex";

  hideCompetitionPlayerCardClone();
  hideCompetitionEnemyCard();

  currentMode = "normal";
  updatePitbullVisibility();
  applyCompetitionVisuals();
  updateUI();

  openCompetitionMenu();
  maybeShowWizardWelcome();
}

function applyCompetitionVisuals() {
  const gameScreen = document.getElementById("game-screen");
  const opponent = document.getElementById("competition-opponent");

  if (!gameScreen || !opponent) return;

  if (currentMode !== "competition") {
    gameScreen.style.backgroundImage = 'url("match/pole.png")';
    opponent.style.display = "none";
    opponent.src = "";
    return;
  }

  const level =
    competitionLevels[data.competition.currentLevel || 0] ||
    competitionLevels[0];

  gameScreen.style.backgroundImage = `url("${level.bg}")`;

  opponent.src = level.opponent;
  opponent.style.display = "block";

  if (level.position) {
    opponent.style.right = level.position.right + "px";
    opponent.style.bottom = level.position.bottom + "px";
    opponent.style.transform = `scale(${level.position.scale || 0.7})`;
    opponent.style.transformOrigin = "bottom center";
  }
}

function initGameClickTargets() {
  const ball = document.getElementById("ball");
  if (ball) {
    ball.addEventListener("click", handleKick);
  }

  const piggy = document.getElementById("piggy");
  if (piggy) {
    piggy.addEventListener("click", handleKick);
  }

  const surprisePiggy = document.getElementById("surprise-piggy");
  if (surprisePiggy) {
    surprisePiggy.addEventListener("click", handleKick);
  }
}

function initUIRefactorBindings() {
  initCustomizationControls();
  initAdminControls();
  initMainButtons();
  initFootballSchoolMenu();
  initHydrometcenterMenu();
  initGameClickTargets();
}

document.addEventListener("DOMContentLoaded", initUIRefactorBindings);
