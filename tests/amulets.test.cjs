const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
test('quick equip, targeted drag exchanges and empty slot persistence preserve all copies', () => {
  const run = setup();
  run(fs.readFileSync(path.join(root, 'js/inventory.js'), 'utf8'));
  run("updateWizardUI=()=>{};grantAmulet('professional_small');grantAmulet('sage_small');grantAmulet('wealth_small');grantAmulet('sage_normal')");
  assert.equal(run("quickEquipAmulet('professional_small')"), true);
  assert.equal(run("quickEquipAmulet('sage_small')"), true);
  assert.equal(run("quickEquipAmulet('wealth_small')"), true);
  assert.equal(run('JSON.stringify(amuletData.equipped)'), '["wealth_small","sage_small"]');
  assert.equal(run("quickEquipAmulet('sage_normal')"), false);
  assert.equal(run("moveInventoryAmulet({id:'sage_small',slot:1},{slot:0})"), true);
  assert.equal(run('JSON.stringify(amuletData.equipped)'), '["sage_small","wealth_small"]');
  assert.equal(run("moveInventoryAmulet({id:'sage_small',slot:0},{id:'professional_small'})"), true);
  assert.equal(run('JSON.stringify(amuletData.equipped)'), '["professional_small","wealth_small"]');
  assert.equal(run("moveInventoryAmulet({id:'professional_small',slot:0},{id:'thought_small'})"), true);
  run('amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))');
  assert.equal(run('JSON.stringify(amuletData.equipped)'), '[null,"wealth_small"]');
  assert.equal(run("moveInventoryAmulet({id:'sage_small'},{slot:0})"), true);
  assert.equal(run("moveInventoryAmulet({id:'sage_normal'},{slot:1})"), false);
  assert.equal(run("moveInventoryAmulet({id:'sage_normal'},{slot:0})"), true);
  assert.equal(run("getFreeAmuletCount('sage_small')"), 1);
  assert.equal(run("getFreeAmuletCount('sage_normal')"), 0);
  assert.equal(run('Object.values(amuletData.inventory).reduce((a,b)=>a+b,0)'), 4);
});
test('all ten equipped amulet types have identical bonuses in both match modes at every quality', () => {
  const run = setup();
  for (const type of run('AMULET_CONFIG.types.map(type=>type.id)')) {
    for (const quality of ['small','normal','legendary']) {
      run(`amuletData=normalizeAmuletData();grantAmulet('${type}_${quality}');equipAmulet('${type}_${quality}')`);
      assert.equal(run("JSON.stringify(getActiveAmuletBonuses('competition'))"), run("JSON.stringify(getActiveAmuletBonuses('normal'))"));
      run('unequipAmulet(0)');
      assert.equal(run("JSON.stringify(getActiveAmuletBonuses('competition'))"), '{"finalXpPercent":0,"finalCoinPercent":0,"dropMultiplier":1}');
    }
  }
});
function setup() {
  const context = vm.createContext({
    document: { getElementById: () => null, addEventListener() {} },
    data: { gems: 1000 }, updateUI() {}, showGameMessage() {},
  });
  for (const file of ['js/amulets-config.js', 'js/amulets.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
  }
  return (code) => vm.runInContext(code, context);
}

for (const friend of [0, 1, 5]) {
  for (const [quality, seeker] of [[null, 1], ['small', 2], ['normal', 3], ['legendary', 4]]) {
    test(`Friend ${friend}, Seeker ${quality}: independent multiplicative drops for every weather`, () => {
      const run = setup();
      run(`data.lvls={friend:${friend}};AMULET_CONFIG.dropChances={standard:0.01,rare:0.0001};AMULET_CONFIG.dropChanceOverrides={}`);
      if (quality) run(`grantAmulet('seeker_${quality}');equipAmulet('seeker_${quality}')`);
      const multiplier = (friend ? 2 : 1) * seeker;
      for (const weather of ['normal', 'rain', 'autumn', 'snow', 'night']) {
        assert.equal(run(`{let rolls=[${0.01*multiplier-1e-10},${0.0001*multiplier-1e-10}];rollMatchAmulets('normal','${weather}',()=>rolls.shift()).length}`), 2);
        assert.equal(run(`{let rolls=[${0.01*multiplier},${0.0001*multiplier}];rollMatchAmulets('normal','${weather}',()=>rolls.shift()).length}`), 0);
        assert.equal(run(`{let rolls=[1,0];rollMatchAmulets('normal','${weather}',()=>rolls.shift()).length}`), 1);
      }
      assert.equal(run("rollMatchAmulets('competition','normal',()=>{throw Error('must not roll')}).length"), 0);
    });
  }
}

test('temporary drop rates saturate at 100%; removing Friend restores the original probabilities', () => {
  const run = setup();
  run('data.lvls={friend:1}');
  assert.equal(run("rollMatchAmulets('normal','normal',()=>0.599999).length"), 2);
  assert.equal(run("rollMatchAmulets('normal','normal',()=>0.6).length"), 1);
  run("grantAmulet('seeker_small');equipAmulet('seeker_small')");
  assert.equal(run("rollMatchAmulets('normal','normal',()=>0.999999).length"), 2);
  run('unequipAmulet(0);data.lvls.friend=0');
  assert.equal(run("rollMatchAmulets('normal','normal',()=>0.5).length"), 0);
});
test('30 ordinary definitions plus a unique quest item, editable defaults and old-save compatibility', () => {
  const run = setup();
  assert.equal(run('Object.keys(AMULET_ITEMS).length'), 31);
  assert.equal(run('AMULET_CONFIG.equipmentSlots'), 2);
  assert.equal(run('AMULET_CONFIG.essenceGemCost'), 10);
  assert.equal(run('JSON.stringify((({slots, slotCounts, ...rest})=>rest)(amuletData))'), '{"inventory":{},"equipped":[],"essence":0,"discoveredTypes":[],"wizardUnlocked":false,"welcomeSeen":false,"hexQuest":{"unlocked":false,"invitationSeen":false,"explanationSeen":false,"crafted":false}}');
  assert.equal(run('JSON.stringify(normalizeAmuletData(null))'), run('JSON.stringify(amuletData)'));
});
for (const weather of ['normal', 'rain', 'autumn', 'snow', 'night']) {
  test(`independent drops for ${weather}, small quality only`, () => {
    const run = setup();
    assert.equal(run(`rollMatchAmulets('normal', '${weather}', () => 0).length`), 2);
    assert.equal(run(`rollMatchAmulets('normal', '${weather}', () => 0).every(id => AMULET_ITEMS[id].weather === '${weather}' && AMULET_ITEMS[id].quality === 'small')`), true);
    assert.equal(run(`rollMatchAmulets('normal', '${weather}', () => 0.005).length`), run(`['standard','rare'].filter(rarity=>0.005 < (AMULET_CONFIG.dropChanceOverrides[AMULET_CONFIG.types.find(t=>t.weather==='${weather}'&&t.rarity===rarity).id] ?? AMULET_CONFIG.dropChances[rarity])).length`));
    assert.equal(run(`rollMatchAmulets('normal', '${weather}', () => 0.5).length`), 0);
    assert.equal(run(`{ let rolls=[0.5,0]; rollMatchAmulets('normal','${weather}',()=>rolls.shift())[0] === AMULET_CONFIG.types.find(t=>t.weather==='${weather}' && t.rarity==='rare').id+'_small'; }`), true);
  });
}
test('strict probability boundaries and no normal drops in Competition', () => {
  const run = setup();
  assert.equal(run("{let r=[AMULET_CONFIG.dropChances.standard,AMULET_CONFIG.dropChances.rare];rollMatchAmulets('normal','rain',()=>r.shift()).length;}"), 0);
  assert.equal(run("{ let r=[1,AMULET_CONFIG.dropChances.rare]; rollMatchAmulets('normal','rain',()=>r.shift()).length; }"), 0);
  assert.equal(run("rollMatchAmulets('competition','rain',()=>{throw Error('must not roll')}).length"), 0);
});
test('stacking, opening Wizard, slots and unequipping', () => {
  const run = setup();
  run("grantAmulet('sage_small', 4)");
  assert.equal(run('amuletData.wizardUnlocked'), true);
  assert.equal(run("equipAmulet('sage_small')"), true);
  assert.equal(run("getFreeAmuletCount('sage_small')"), 3);
  assert.equal(run("equipAmulet('sage_small')"), false);
  assert.equal(run("equipAmulet('toString')"), false);
  assert.equal(run('unequipAmulet(-1)'), false);
  assert.equal(run('unequipAmulet(0)'), true);
  assert.equal(run("amuletData.inventory.sage_small"), 4);
});
test('fusion spends only free copies and is atomic on failures', () => {
  const run = setup();
  run("grantAmulet('sage_small',3); equipAmulet('sage_small'); amuletData.essence=2;");
  const before = run('JSON.stringify(amuletData)');
  assert.equal(run("fuseAmulet('sage_small')"), false);
  assert.equal(run('JSON.stringify(amuletData)'), before);
  run("grantAmulet('sage_small')");
  assert.equal(run("fuseAmulet('sage_small')"), true);
  assert.equal(run('amuletData.inventory.sage_small'), 1);
  assert.equal(run('amuletData.inventory.sage_normal'), 1);
  assert.equal(run('amuletData.equipped[0]'), 'sage_small');
  assert.equal(run('amuletData.essence'), 1);
  run("grantAmulet('sage_normal',2)");
  assert.equal(run("fuseAmulet('sage_normal')"), true);
  assert.equal(run('amuletData.inventory.sage_legendary'), 1);
  assert.equal(run('amuletData.essence'), 0);
  assert.equal(run("fuseAmulet('sage_legendary')"), false);
});
test('different types/qualities cannot substitute missing ingredients', () => {
  const run = setup();
  run("grantAmulet('sage_small',2); grantAmulet('sage_normal',1); grantAmulet('beast_small',10); amuletData.essence=10");
  const before = run('JSON.stringify(amuletData)');
  assert.equal(run("fuseAmulet('sage_small')"), false);
  assert.equal(run('JSON.stringify(amuletData)'), before);
});
test('missing essence spends neither copies nor gems', () => {
  const run = setup();
  run("grantAmulet('berserker_small',3)");
  const before = run('JSON.stringify(amuletData)');
  assert.equal(run("fuseAmulet('berserker_small')"), false);
  assert.equal(run('JSON.stringify(amuletData)'), before);
  assert.equal(run('data.gems'), 1000);
});
test('two slots accept different types but reject duplicate types across qualities', () => {
  const run = setup();
  run("grantAmulet('wealth_small',2); grantAmulet('wealth_normal'); grantAmulet('sage_small'); grantAmulet('beast_small')");
  assert.equal(run("equipAmulet('wealth_small')"), true);
  assert.equal(run("equipAmulet('wealth_small')"), false);
  assert.equal(run("equipAmulet('wealth_normal')"), false);
  assert.equal(run("equipAmulet('sage_small')"), true);
  assert.equal(run("equipAmulet('beast_small')"), false);
  assert.equal(run("getFreeAmuletCount('wealth_small')"), 1);
  run('amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))');
  assert.equal(run('amuletData.equipped.length'), 2);
  assert.equal(run('unequipAmulet(1)'), true);
  assert.equal(run("equipAmulet('beast_small')"), true);
  assert.equal(run('unequipAmulet(0)'), true);
  assert.equal(run("equipAmulet('wealth_normal')"), true);
});
test('loading duplicate equipped types preserves their ownership and keeps one equipped', () => {
  const run = setup();
  run("amuletData=normalizeAmuletData({inventory:{wealth_small:2,wealth_normal:1,sage_small:1},equipped:['wealth_small','wealth_normal','sage_small']})");
  assert.equal(run("JSON.stringify(amuletData.equipped)"), '["wealth_small","sage_small"]');
  assert.equal(run('amuletData.inventory.wealth_normal'), 1);
  assert.equal(run('amuletData.inventory.wealth_small'), 2);
});
test('essence conversion and resource shortage/overflow safeguards', () => {
  const run = setup();
  assert.equal(run('createMagicEssence()'), false);
  run("grantAmulet('professional_small'); data.gems=10");
  assert.equal(run('createMagicEssence()'), true);
  assert.equal(run('data.gems'), 0);
  assert.equal(run('amuletData.essence'), 1);
  assert.equal(run('createMagicEssence()'), false);
  assert.equal(run("fuseAmulet('professional_small')"), false);
  for (const value of ['-1','0','1.5','NaN','Infinity']) assert.equal(run(`grantAmulet('professional_small',${value})`), false);
  assert.equal(run("grantAmulet('unknown_small')"), false);
  run('data.gems=1000; amuletData.essence=Number.MAX_SAFE_INTEGER');
  assert.equal(run('createMagicEssence()'), false);
  assert.equal(run('data.gems'), 1000);
});
test('save roundtrip retains all state, malformed counts/equipment are sanitized', () => {
  const run = setup();
  run("grantAmulet('thought_legendary',2); equipAmulet('thought_legendary'); amuletData.essence=4; amuletData.welcomeSeen=true;");
  const before = run('JSON.stringify(amuletData)');
  run('amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))');
  assert.equal(run('JSON.stringify(amuletData)'), before);
  run("amuletData=normalizeAmuletData({inventory:{sage_small:1,beast_small:-2,unknown:50},equipped:['unknown','sage_small','sage_small'],essence:-1})");
  assert.equal(run('amuletData.equipped.length'), 1);
  assert.equal(run('amuletData.essence'), 0);
  assert.equal(run('Object.keys(amuletData.inventory).length'), 1);
});
test('five essence batch costs fifty crystals and validates before spending', () => {
  const run=setup();run("grantAmulet('sage_small');data.gems=49");
  assert.equal(run('createMagicEssence(5)'),false);
  assert.equal(run('data.gems'),49);
  assert.equal(run('amuletData.essence'),0);
  run('data.gems=50');
  assert.equal(run('createMagicEssence(5)'),true);
  assert.equal(run('data.gems'),0);
  assert.equal(run('amuletData.essence'),5);
  assert.equal(run('createMagicEssence(5)'),false);
  run('data.gems=100');
  for(const amount of [0,-1,2,1.5,NaN,Infinity])assert.equal(run(`createMagicEssence(${amount})`),false);
  assert.equal(run('data.gems'),100);
  assert.equal(run('amuletData.essence'),5);
  run('amuletData.essence=Number.MAX_SAFE_INTEGER-3');
  assert.equal(run('createMagicEssence(5)'),false);
  assert.equal(run('data.gems'),100);
});
test('match payout is granted once; no drops in Competition', () => {
  const run = setup();
  run('Math.random=()=>0');
  assert.equal(run("awardMatchAmulets('competition','normal').length"), 0);
  run('resetAmuletMatchRewards()');
  assert.equal(run("awardMatchAmulets('normal','normal').length"), 2);
  assert.equal(run("awardMatchAmulets('normal','normal').length"), 0);
  assert.equal(run('amuletData.inventory.professional_small'), 1);
});
test('welcome delegates to the menu story queue without showing a legacy popup', () => {
  const run=setup();
  run('let scheduled=0;let messages=0;function scheduleWizardStory(){scheduled++}showGameMessage=()=>messages++;maybeShowWizardWelcome()');
  assert.equal(run('scheduled'),1);
  assert.equal(run('messages'),0);
});

test('actual Prestige reset preserves inventory, equipment, essence and Wizard flags', () => {
  const run = setup();
  run("grantAmulet('professional_legendary',2); equipAmulet('professional_legendary'); grantAmulet('seeker_legendary'); equipAmulet('seeker_legendary'); amuletData.essence=5; amuletData.welcomeSeen=true;");
  const before = run('JSON.stringify(amuletData)');
  const activeBefore = run("JSON.stringify(getActiveAmuletBonuses('normal'))");
  run(`data.lvls={}; let footballSchoolData={skills:{}}; let footballerAppearances=[]; let matchHistory={}; let prestigeData={totalPrestiges:0}; let prestigeResetRequired=true;
    function syncFootballerAppearances(){} function restoreGraduateFootballers(){} function createFreshDataAfterPrestige(gems){return {gems,lvls:{}}} function updatePrestigeExitState(){} function closePrestigeMenu(){}`);
  const source = fs.readFileSync(path.join(root, 'js/prestige.js'), 'utf8');
  run(source.slice(source.indexOf('function resetProgressForPrestige()'), source.indexOf('document.addEventListener("DOMContentLoaded", () => {', source.indexOf('function resetProgressForPrestige()'))));
  run('resetProgressForPrestige()');
  assert.equal(run('JSON.stringify(amuletData)'), before);
  assert.equal(run("JSON.stringify(getActiveAmuletBonuses('normal'))"), activeBefore);
});

for (const [quality, percent, multiplier] of [['small',10,2], ['normal',20,3], ['legendary',30,4]]) {
  test(`${quality}: final XP and coin bonuses round down, work together, and never mutate base rewards`, () => {
    const run = setup();
    run(`grantAmulet('professional_${quality}');grantAmulet('wealth_${quality}');equipAmulet('professional_${quality}');equipAmulet('wealth_${quality}')`);
    const expected = JSON.stringify({ xp: Math.floor(109 * percent / 100), coins: Math.floor(59 * percent / 100) });
    assert.equal(run("JSON.stringify(getAmuletMatchRewardBonus(109,59,'normal'))"), expected);
    assert.equal(run("JSON.stringify(getAmuletMatchRewardBonus(109,59,'normal'))"), expected);
    assert.equal(run("JSON.stringify(getAmuletMatchRewardBonus(109,59,'competition'))"), expected);
    run('unequipAmulet(0)');
    assert.equal(run("getActiveAmuletBonuses('normal').finalXpPercent"), 0);
    assert.equal(run("getActiveAmuletBonuses('normal').finalCoinPercent"), percent);
  });
  test(`${quality}: Seeker multiplies both independent checks, including its own drop`, () => {
    const run = setup();
    run(`grantAmulet('seeker_${quality}');equipAmulet('seeker_${quality}')`);
    assert.equal(run("getActiveAmuletBonuses('normal').dropMultiplier"), multiplier);
    for (const weather of ['normal','rain','autumn','snow','night']) {
      const standardChance = run(`AMULET_CONFIG.dropChanceOverrides[AMULET_CONFIG.types.find(type=>type.weather==='${weather}'&&type.rarity==='standard').id] ?? AMULET_CONFIG.dropChances.standard`);
      const rareChance = run(`AMULET_CONFIG.dropChanceOverrides[AMULET_CONFIG.types.find(type=>type.weather==='${weather}'&&type.rarity==='rare').id] ?? AMULET_CONFIG.dropChances.rare`);
      assert.equal(run(`{let rolls=[Math.min(1,${standardChance}*${multiplier})-1e-10,Math.min(1,${rareChance}*${multiplier})-1e-10];rollMatchAmulets('normal','${weather}',()=>rolls.shift()).length}`), 2);
      assert.equal(run(`{let rolls=[${standardChance}*${multiplier},${rareChance}*${multiplier}];rollMatchAmulets('normal','${weather}',()=>rolls.shift()).length}`), 0);
      assert.equal(run(`{let rolls=[Math.max(1,${standardChance}*${multiplier}),0];rollMatchAmulets('normal','${weather}',()=>rolls.shift()).length}`), 1);
    }
    assert.equal(run("rollMatchAmulets('normal','autumn',()=>0).includes('seeker_small')"), true);
    assert.equal(run("getActiveAmuletBonuses('competition').dropMultiplier"), multiplier);
    assert.equal(run("rollMatchAmulets('competition','autumn',()=>0).length"), 0);
    run('unequipAmulet(0)');
    assert.equal(run("getActiveAmuletBonuses('normal').dropMultiplier"), 1);
  });
}
test('ownership without equipment grants no bonuses', () => {
  const run = setup();
  run("grantAmulet('professional_legendary');grantAmulet('wealth_legendary');grantAmulet('seeker_legendary')");
  const neutral = '{"finalXpPercent":0,"finalCoinPercent":0,"dropMultiplier":1}';
  assert.equal(run("JSON.stringify(getActiveAmuletBonuses('normal'))"), neutral);
});
test('fusion protects equipped effects; upgraded effect survives save roundtrip', () => {
  const run = setup();
  run("grantAmulet('professional_small',4);equipAmulet('professional_small');amuletData.essence=1;fuseAmulet('professional_small')");
  assert.equal(run("getActiveAmuletBonuses('normal').finalXpPercent"), 10);
  run("unequipAmulet(0);equipAmulet('professional_normal');grantAmulet('seeker_legendary');equipAmulet('seeker_legendary')");
  const before = run("JSON.stringify(getActiveAmuletBonuses('normal'))");
  run('amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))');
  assert.equal(run("JSON.stringify(getActiveAmuletBonuses('normal'))"), before);
  assert.equal(run("getActiveAmuletBonuses('normal').finalXpPercent"), 20);
  assert.equal(run("getActiveAmuletBonuses('normal').dropMultiplier"), 4);
});

function setupPlayerCrit() {
  const run = setup();
  run(`data.lvls={crit:0,specialCrit:0}; let currentMode='normal'; let currentNormalFieldType='normal';
    let prestigeData={skills:{playerCritChance:3,playerCritPower:3}};
    function isSnowMatch(){return currentMode==='normal'&&currentNormalFieldType==='snow'}
    function isRainMatch(){return currentMode==='normal'&&currentNormalFieldType==='rain'}`);
  const source = fs.readFileSync(path.join(root, 'js/game.js'), 'utf8');
  run(source.slice(source.indexOf('function getPlayerCritStats()'), source.indexOf('function getPlayerKickPower()')));
  return run;
}
for (const [quality, value] of [['small',1],['normal',2],['legendary',3]]) {
  test(`${quality}: Assassin has independent crit chances without enabling gated Prestige`, () => {
    const run = setupPlayerCrit();
    run(`grantAmulet('assassin_${quality}');equipAmulet('assassin_${quality}')`);
    assert.equal(run('getPlayerCritStats().chance'), value);
    assert.equal(run('getPlayerCritStats().specialChance'), value * 2.5);
    assert.equal(run('getPlayerCritStats().multiplier'), 3);
    run('data.lvls.crit=3;data.lvls.specialCrit=3');
    assert.equal(run('getPlayerCritStats().chance'), 12 + value);
    assert.equal(run('getPlayerCritStats().specialChance'), 30 + value * 2.5);
    assert.equal(run('getPlayerCritStats().multiplier'), 6);
    run("currentMode='competition'");
    assert.equal(run('JSON.stringify(getPlayerCritStats())'), JSON.stringify({chance:12+value,multiplier:run("amuletData.equipped.some(id=>id.startsWith('berserker'))")?6+value:6,specialChance:30+value*2.5}));
  });
  test(`${quality}: Berserker and Assassin combine, rain doubles the complete multiplier, snow stays at 100%`, () => {
    const run = setupPlayerCrit();
    run(`grantAmulet('assassin_${quality}');grantAmulet('berserker_${quality}');equipAmulet('assassin_${quality}');equipAmulet('berserker_${quality}')`);
    assert.equal(run('getPlayerCritStats().multiplier'), 3 + value);
    assert.equal(run('getPlayerCritStats().chance'), value);
    run("currentNormalFieldType='rain'");
    assert.equal(run('getPlayerCritStats().multiplier'), (3 + value) * 2);
    run("currentNormalFieldType='snow'");
    assert.equal(run('getPlayerCritStats().chance'), 100);
    assert.equal(run('getPlayerCritStats().multiplier'), 6 + value);
    assert.equal(run('getPlayerCritStats().specialChance'), value * 2.5);
    run("data.lvls.crit=3;data.lvls.specialCrit=3;currentNormalFieldType='rain'");
    assert.equal(run('getPlayerCritStats().multiplier'), (6 + value) * 2);
    run("currentMode='competition'");
    assert.equal(run('JSON.stringify(getPlayerCritStats())'), JSON.stringify({chance:12+value,multiplier:run("amuletData.equipped.some(id=>id.startsWith('berserker'))")?6+value:6,specialChance:30+value*2.5}));
    run("currentMode='normal';currentNormalFieldType='normal';unequipAmulet(1);unequipAmulet(0)");
    assert.equal(run('getPlayerCritStats().multiplier'), 6);
    assert.equal(run('getPlayerCritStats().chance'), 12);
    assert.equal(run('getPlayerCritStats().specialChance'), 30);
  });
}

function setupTimeBonuses() {
  const run = setup();
  run(`data.lvls={delay:0,reaction:0,specialReaction:0,piggy:3,surprisePiggy:3};
    let currentMode='normal';let currentNormalFieldType='normal';let gameDifficulty='normal';
    const difficultyBallLifeTimes={easy:1000,normal:750,hard:500};
    let prestigeData={skills:{superReaction:0}};
    function isSnowMatch(){return currentMode==='normal'&&currentNormalFieldType==='snow'}`);
  const source = fs.readFileSync(path.join(root, 'js/game.js'), 'utf8');
  for (const [start, end] of [
    ['function getBaseBallLifeTime()', 'function applySnowFreezeVisual('],
    ['function getMainBallLifeTime()', 'function scheduleMainBallMove('],
    ['function getPlayerDelayChance()', 'function getPlayerCritStats()'],
    ['function getPiggyLifeTime()', 'function updateKiosks()'],
  ]) run(source.slice(source.indexOf(start), source.indexOf(end)));
  return run;
}
for (const [quality, value] of [['small',1],['normal',2],['legendary',3]]) {
  test(`${quality}: Trickster adds its own chance and works in Competition`, () => {
    const run = setupTimeBonuses();
    run(`grantAmulet('trickster_${quality}');equipAmulet('trickster_${quality}')`);
    assert.equal(run('getPlayerDelayChance()'), value);
    for (const weather of ['normal','rain','autumn','snow','night']) {
      run(`currentNormalFieldType='${weather}';data.lvls.delay=3`);
      assert.equal(run('getPlayerDelayChance()'), 1.5 + value);
    }
    run("currentMode='competition'");
    assert.equal(run('getPlayerDelayChance()'), 1.5 + value);
    run('data.lvls.delay=0');
    assert.equal(run('getPlayerDelayChance()'), value);
    run("currentMode='normal';unequipAmulet(0)");
    assert.equal(run('getPlayerDelayChance()'), 0);
  });
  test(`${quality}: Sage stacks on every difficulty/weather, independent of reaction skills`, () => {
    const run = setupTimeBonuses();
    run(`grantAmulet('sage_${quality}');grantAmulet('trickster_${quality}');equipAmulet('sage_${quality}');equipAmulet('trickster_${quality}')`);
    for (const [difficulty, base] of [['easy',1000],['normal',750],['hard',500]]) {
      for (const weather of ['normal','rain','autumn','snow','night']) {
        run(`gameDifficulty='${difficulty}';currentNormalFieldType='${weather}';data.lvls.reaction=0;data.lvls.specialReaction=0;prestigeData.skills.superReaction=0`);
        const expected = base + value * 100 + (weather === 'snow' ? 500 : 0);
        assert.equal(run('getMainBallLifeTime()'), expected);
        assert.equal(run('getExtraBallLifeTime()'), expected);
        run('data.lvls.reaction=3;data.lvls.specialReaction=2;prestigeData.skills.superReaction=2');
        assert.equal(run('getMainBallLifeTime()'), expected + 750 + 500);
        assert.equal(run('getExtraBallLifeTime()'), expected + 500 + 500);
      }
      run("currentMode='competition'");
      assert.equal(run('getMainBallLifeTime()'), 500 + 750 + 500 + value * 100);
      assert.equal(run('getExtraBallLifeTime()'), 500 + 500 + 500 + value * 100);
      run("currentMode='normal'");
    }
    assert.equal(run('getPlayerDelayChance()'), value);
    assert.equal(run('getPiggyLifeTime()'), 3000);
    assert.equal(run('getSurprisePiggyLifeTime()'), 3200);
    run("currentNormalFieldType='normal';gameDifficulty='normal';unequipAmulet(0)");
    assert.equal(run('getMainBallLifeTime()'), 750 + 750 + 500);
    assert.equal(run('getExtraBallLifeTime()'), 750 + 500 + 500);
  });
}
test('Trickster and Sage restore active effects after save/load and real Prestige reset', () => {
  const run = setupTimeBonuses();
  run("grantAmulet('trickster_legendary');grantAmulet('sage_legendary');equipAmulet('trickster_legendary');equipAmulet('sage_legendary')");
  const before = run('JSON.stringify(amuletData)');
  run('amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))');
  assert.equal(run('JSON.stringify(amuletData)'), before);
  assert.equal(run('getPlayerDelayChance()'), 3);
  assert.equal(run('getMainBallLifeTime()'), 1050);
  run(`let footballSchoolData={skills:{}};let footballerAppearances=[];let matchHistory={};prestigeData.totalPrestiges=0;let prestigeResetRequired=true;
    function syncFootballerAppearances(){} function restoreGraduateFootballers(){}
    function createFreshDataAfterPrestige(gems){return {gems,lvls:{delay:0,reaction:0,specialReaction:0}}}
    function updatePrestigeExitState(){} function closePrestigeMenu(){}`);
  const source = fs.readFileSync(path.join(root, 'js/prestige.js'), 'utf8');
  run(source.slice(source.indexOf('function resetProgressForPrestige()'), source.indexOf('document.addEventListener("DOMContentLoaded", () => {', source.indexOf('function resetProgressForPrestige()'))));
  run('resetProgressForPrestige()');
  assert.equal(run('JSON.stringify(amuletData)'), before);
  assert.equal(run('getPlayerDelayChance()'), 3);
  assert.equal(run('getMainBallLifeTime()'), 1050);
});

function setupIceMind() {
  const run = setup();
  run(`data.lvls={freezing:0,freezingTime:0,telekinesis:0};let currentMode='normal';
    let prestigeData={skills:{hemisphere:0}};function getPlayerKickPower(){return 10}`);
  const source = fs.readFileSync(path.join(root, 'js/game.js'), 'utf8');
  for (const [start, end] of [
    ['function getFreezingChance()', 'function applyFreezing('],
    ['function getTelekinesisChance()', 'function getTelekinesisTargets('],
    ['function getHemisphereChance()', 'function applyTelekinesisHitToTarget('],
  ]) run(source.slice(source.indexOf(start), source.indexOf(end)));
  run(`const targets=[{id:1},{id:2}];let hits=[];function getTelekinesisTargets(){return targets}
    function applyTelekinesisHitToTarget(target){hits.push({target:target.id,power:getTelekinesisPower()})} Math.random=()=>0`);
  return run;
}
for (const [quality, chance, percent, extraTime] of [['small',1,30,0],['normal',2,60,0],['legendary',3,100,250]]) {
  test(`${quality}: Ice Heart enables freezing and stacks with ordinary levels`, () => {
    const run = setupIceMind();
    run(`grantAmulet('strong_frost_${quality}');equipAmulet('strong_frost_${quality}')`);
    assert.equal(run('getFreezingChance()'), chance);
    assert.equal(run('getFreezingTimeBonus()'), 250 + extraTime);
    run('data.lvls.freezingTime=3');
    assert.equal(run('getFreezingTimeBonus()'), 250 + extraTime);
    run('data.lvls.freezing=3');
    assert.equal(run('getFreezingChance()'), 3 + chance);
    assert.equal(run('getFreezingTimeBonus()'), 1000 + extraTime);
    run("currentMode='competition'");
    assert.equal(run('getFreezingChance()'), 3 + chance);
    assert.equal(run('getFreezingTimeBonus()'), 1000 + extraTime);
    run('data.lvls.freezing=0');
    assert.equal(run('getFreezingChance()'), chance);
    run("currentMode='normal';unequipAmulet(0)");
    assert.equal(run('getFreezingChance()'), 0);
    assert.equal(run('getFreezingTimeBonus()'), 250);
  });
  test(`${quality}: Power of Thought strengthens both abilities without unlocking them`, () => {
    const run = setupIceMind();
    run(`grantAmulet('thought_${quality}');grantAmulet('strong_frost_${quality}');equipAmulet('thought_${quality}');equipAmulet('strong_frost_${quality}')`);
    const power = 10 * (100 + percent) / 100;
    assert.equal(run('getTelekinesisPower()'), power);
    run('applyTelekinesis(null,{})');
    assert.equal(run('hits.length'), 0);
    run('data.lvls.telekinesis=3;applyTelekinesis(null,{})');
    assert.equal(run('getTelekinesisChance()'), 30);
    assert.equal(run('hits.length'), 1);
    assert.equal(run('hits[0].power'), power);
    run('hits=[];data.lvls.telekinesis=0;prestigeData.skills.hemisphere=2;applyTelekinesis(null,{})');
    assert.equal(run('getHemisphereChance()'), 30);
    assert.equal(run('hits.length'), 1);
    assert.equal(run('hits[0].power'), power);
    run('hits=[];data.lvls.telekinesis=3;applyTelekinesis(null,{})');
    assert.equal(run('hits.length'), 2);
    assert.notEqual(run('hits[0].target'), run('hits[1].target'));
    run("currentMode='competition'");
    assert.equal(run('getTelekinesisPower()'), power);
    run("currentMode='normal';unequipAmulet(0)");
    assert.equal(run('getTelekinesisPower()'), 10);
  });
}
test('old strong_frost/thought IDs retain items, equipment and effects after save roundtrip', () => {
  const run = setupIceMind();
  run("amuletData=normalizeAmuletData({inventory:{strong_frost_legendary:2,thought_normal:4},equipped:['strong_frost_legendary','thought_normal'],essence:3,wizardUnlocked:true,welcomeSeen:true})");
  const before = run('JSON.stringify(amuletData)');
  run('amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))');
  assert.equal(run('JSON.stringify(amuletData)'), before);
  assert.equal(run('getFreezingChance()'), 3);
  assert.equal(run('getFreezingTimeBonus()'), 500);
  assert.equal(run('getTelekinesisPower()'), 16);
  assert.equal(run('AMULET_ITEMS.strong_frost_legendary.typeId'), 'strong_frost');
  assert.equal(run('AMULET_ITEMS.thought_normal.typeId'), 'thought');
});

function setupDog() {
  const run = setup();
  run(`data.lvls={friend:1,friendPower:0,friendSpeed:0,fCrit:0};
    let currentMode='normal';let currentNormalFieldType='normal';let roar=false;
    let prestigeData={skills:{dogPower:0,dogCritChance:3,dogCritPower:3,madDog:0}};
    function isNightMatch(){return currentMode==='normal'&&currentNormalFieldType==='night'}
    function isRainMatch(){return currentMode==='normal'&&currentNormalFieldType==='rain'}
    function isCameroonRoarActive(){return currentMode==='competition'&&roar}`);
  const source = fs.readFileSync(path.join(root, 'js/game.js'), 'utf8');
  run(source.slice(source.indexOf('function getFriendCombatStats()'), source.indexOf('function getPlayerCritStats()')));
  return run;
}
for (const [quality, multBonus, faster] of [['small',0,0],['normal',3,0],['legendary',3,100]]) {
  test(`${quality}: Beast gives an independent crit, does not unlock Prestige, and requires a dog`, () => {
    const run = setupDog();
    run(`grantAmulet('beast_${quality}');equipAmulet('beast_${quality}')`);
    assert.equal(run('getFriendCombatStats().critChance'), 15);
    assert.equal(run('getFriendCombatStats().critMultiplier'), 3 + multBonus);
    assert.equal(run('getFriendCombatStats().intervalMs'), 1000 - faster);
    const equippedStats = run('JSON.stringify(getFriendCombatStats())');
    run('amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))');
    assert.equal(run('JSON.stringify(getFriendCombatStats())'), equippedStats);
    run('unequipAmulet(0)');
    assert.equal(run('getFriendCombatStats().critChance'), 0);
    assert.equal(run('getFriendCombatStats().critMultiplier'), 3);
    assert.equal(run('getFriendCombatStats().intervalMs'), 1000);
    run(`equipAmulet('beast_${quality}')`);
    run('data.lvls.friend=0');
    assert.equal(run('JSON.stringify(getFriendCombatStats())'), '{"power":0,"critChance":0,"critMultiplier":3,"intervalMs":0}');
    run("data.lvls.friend=1;currentMode='competition'");
    assert.equal(run('getFriendCombatStats().critChance'), 15);
    assert.equal(run('getFriendCombatStats().critMultiplier'), 3 + multBonus);
    assert.equal(run('getFriendCombatStats().intervalMs'), 1000 - faster);
  });
  test(`${quality}: max skills, rain, night, interval order and 100ms minimum`, () => {
    const run = setupDog();
    run(`grantAmulet('beast_${quality}');equipAmulet('beast_${quality}');data.lvls.friend=5;data.lvls.friendPower=3;data.lvls.friendSpeed=5;data.lvls.fCrit=3;prestigeData.skills.dogPower=3;prestigeData.skills.madDog=1`);
    assert.equal(run('getFriendCombatStats().power'), 23);
    assert.equal(run('getFriendCombatStats().critChance'), 45);
    assert.equal(run('getFriendCombatStats().critMultiplier'), 6 + multBonus);
    assert.equal(run('getFriendCombatStats().intervalMs'), 300 - faster);
    run("currentNormalFieldType='rain'");
    assert.equal(run('getFriendCombatStats().intervalMs'), Math.max(100, 200 - faster));
    run("currentNormalFieldType='night';data.lvls.fCrit=0");
    assert.equal(run('getFriendCombatStats().power'), 46);
    assert.equal(run('getFriendCombatStats().critChance'), 100);
    assert.equal(run('getFriendCombatStats().critMultiplier'), 6 + multBonus);
    assert.equal(run('getFriendCombatStats().intervalMs'), Math.max(100, 200 - faster));
    run("currentMode='competition';data.lvls.fCrit=3;roar=true");
    assert.equal(run('getFriendCombatStats().critChance'), 45);
    assert.equal(run('getFriendCombatStats().critMultiplier'), 6 + multBonus);
    assert.equal(run('getFriendCombatStats().intervalMs'), 600 - faster);
  });
}
test('without Beast, all legacy speed levels and weather retain their exact intervals', () => {
  const run = setupDog();
  for (let speed=0; speed<=5; speed++) for (let mad=0; mad<=1; mad++) {
    for (const weather of ['normal','rain','autumn','snow','night']) {
      run(`data.lvls.friendSpeed=${speed};prestigeData.skills.madDog=${mad};currentNormalFieldType='${weather}'`);
      let ticks=10-speed-2*mad;
      if (weather==='rain'||weather==='night') ticks=Math.ceil(ticks/2);
      assert.equal(run('getFriendCombatStats().intervalMs'), Math.max(1,ticks)*100);
    }
  }
});
test('Beast effects survive save/load and real Prestige; removal restores neutral dog stats', () => {
  const run = setupDog();
  run("grantAmulet('beast_legendary');equipAmulet('beast_legendary');amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))");
  assert.equal(run('getFriendCombatStats().intervalMs'), 900);
  const before = run('JSON.stringify(amuletData)');
  run(`let footballSchoolData={skills:{}};let footballerAppearances=[];let matchHistory={};prestigeData.totalPrestiges=0;let prestigeResetRequired=true;
    function syncFootballerAppearances(){} function restoreGraduateFootballers(){}
    function createFreshDataAfterPrestige(gems){return {gems,lvls:{friend:0}}}
    function updatePrestigeExitState(){} function closePrestigeMenu(){}`);
  const source = fs.readFileSync(path.join(root, 'js/prestige.js'), 'utf8');
  run(source.slice(source.indexOf('function resetProgressForPrestige()'), source.indexOf('document.addEventListener("DOMContentLoaded", () => {', source.indexOf('function resetProgressForPrestige()'))));
  run('resetProgressForPrestige()');
  assert.equal(run('JSON.stringify(amuletData)'), before);
  assert.equal(run('getFriendCombatStats().power'), 0);
  run('data.lvls.friend=1');
  assert.equal(run('getFriendCombatStats().critChance'), 15);
  assert.equal(run('getFriendCombatStats().intervalMs'), 900);
  run('unequipAmulet(0)');
  assert.equal(run('getFriendCombatStats().critChance'), 0);
  assert.equal(run('getFriendCombatStats().critMultiplier'), 3);
  assert.equal(run('getFriendCombatStats().intervalMs'), 1000);
});

function setupDiscovery() {
  const run = setup();
  run(fs.readFileSync(path.join(root, 'js/amulet-discovery.js'), 'utf8'));
  run(`const discoveryNodes={};for(const id of ['amulet-found-dialog','review-match-amulets','amulet-found-title','amulet-found-counter','amulet-found-image','amulet-found-name','amulet-found-quality','amulet-found-details','amulet-found-description','amulet-reveal-trigger','amulet-found-ok']){
    const classes=new Set();discoveryNodes[id]={open:false,hidden:true,dataset:{},textContent:'',innerHTML:'',focus(){},showModal(){this.open=true},close(){this.open=false},classList:{add(c){classes.add(c)},remove(c){classes.delete(c)},toggle(c,on){if(on)classes.add(c);else classes.delete(c)},contains(c){return classes.has(c)}}};
  }document.getElementById=id=>discoveryNodes[id]||null;function amuletItemVisual(){return ':)'}`);
  return run;
}
test('discovery migration infers owned types and preserves spent history independently of quantities', () => {
  const run = setup();
  run("amuletData=normalizeAmuletData({inventory:{sage_normal:2,thought_legendary:1},discoveredTypes:['wealth','wealth','invalid']})");
  assert.equal(run('JSON.stringify(amuletData.discoveredTypes)'), '["wealth","sage","thought"]');
  run("amuletData.inventory={};amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))");
  assert.equal(run('JSON.stringify(amuletData.discoveredTypes)'), '["wealth","sage","thought"]');
  assert.equal(run('amuletData.wizardUnlocked'), true);
});
test('two new match items reveal sequentially; welcome waits and reviews have no celebration', () => {
  const run = setupDiscovery();
  run("Math.random=()=>0;awardMatchAmulets('normal','normal')");
  assert.equal(run('currentAmuletDiscovery.id'), 'professional_small');
  assert.equal(run('currentAmuletDiscovery.revealed'), false);
  assert.equal(run('pendingNewAmulets.length'), 1);
  run('let welcomes=0;function scheduleWizardStory(){if(!isAmuletDiscoveryOpen())welcomes++}maybeShowWizardWelcome()');
  assert.equal(run('welcomes'), 0);
  run('acknowledgeAmuletDiscovery()');
  assert.equal(run('currentAmuletDiscovery.id'), 'professional_small');
  run('revealAmuletDiscovery();acknowledgeAmuletDiscovery()');
  assert.equal(run('currentAmuletDiscovery.id'), 'trickster_small');
  assert.equal(run('currentAmuletDiscovery.revealed'), false);
  run('revealAmuletDiscovery();acknowledgeAmuletDiscovery()');
  assert.equal(run("discoveryNodes['amulet-found-dialog'].open"), false);
  run('reviewMatchAmulets()');
  assert.equal(run('currentAmuletDiscovery.celebrate'), false);
  assert.equal(run('currentAmuletDiscovery.revealed'), true);
  assert.equal(run("discoveryNodes['amulet-found-dialog'].classList.contains('amulet-found-new')"), false);
  run('acknowledgeAmuletDiscovery()');
  assert.equal(run('currentAmuletDiscovery.id'), 'trickster_small');
  run('acknowledgeAmuletDiscovery();maybeShowWizardWelcome()');
  assert.equal(run('welcomes'), 1);
});
test('repeat drops after fusion do not open automatically and keep both items available for review', () => {
  const run = setupDiscovery();
  run("grantAmulet('professional_small',3);grantAmulet('trickster_small');amuletData.essence=1;fuseAmulet('professional_small')");
  assert.equal(run('amuletData.inventory.professional_small'), undefined);
  run("Math.random=()=>0;awardMatchAmulets('normal','normal')");
  assert.equal(run('currentAmuletDiscovery'), null);
  assert.equal(run("discoveryNodes['review-match-amulets'].hidden"), false);
  assert.equal(run('matchAmuletDiscoveries.every(entry=>!entry.isNew)'), true);
  run('reviewMatchAmulets()');
  assert.equal(run('currentAmuletDiscovery.id'), 'professional_small');
  assert.equal(run('currentAmuletDiscovery.celebrate'), false);
  run('acknowledgeAmuletDiscovery()');
  assert.equal(run('currentAmuletDiscovery.id'), 'trickster_small');
});
test('mixed drop only auto-reveals new type, reset clears transient viewers but not discovery history', () => {
  const run = setupDiscovery();
  run("grantAmulet('professional_normal');Math.random=()=>0;awardMatchAmulets('normal','normal')");
  assert.equal(run('currentAmuletDiscovery.id'), 'trickster_small');
  assert.equal(run('pendingNewAmulets.length'), 0);
  assert.equal(run('matchAmuletDiscoveries[0].isNew'), false);
  const before = run('JSON.stringify(amuletData.discoveredTypes)');
  run('resetAmuletMatchRewards()');
  assert.equal(run('currentAmuletDiscovery'), null);
  assert.equal(run('matchAmuletDiscoveries.length'), 0);
  assert.equal(run("discoveryNodes['review-match-amulets'].hidden"), true);
  assert.equal(run('JSON.stringify(amuletData.discoveredTypes)'), before);
});

test('standalone smelting preview confirms without navigating or altering match discoveries', () => {
  const run = setupDiscovery();
  run("matchAmuletDiscoveries=[{id:'sage_small',isNew:false},{id:'thought_small',isNew:false}];amuletReviewIndex=0");
  const before = run('JSON.stringify(matchAmuletDiscoveries)');
  run("showAmuletDiscovery({id:'professional_normal',standalone:true},false)");
  assert.equal(run('currentAmuletDiscovery.id'), 'professional_normal');
  assert.equal(run("document.getElementById('amulet-found-ok').textContent"), '\u041e\u041a');
  run('acknowledgeAmuletDiscovery()');
  assert.equal(run("document.getElementById('amulet-found-dialog').open"), false);
  assert.equal(run('currentAmuletDiscovery'), null);
  assert.equal(run('JSON.stringify(matchAmuletDiscoveries)'), before);
});
test('smelting and essence animation share mutually exclusive operation guards', async () => {
  const run = setup();
  run(fs.readFileSync(path.join(root,'js/wizard-essence.js'),'utf8'));
  run(fs.readFileSync(path.join(root,'js/wizard-smelting.js'),'utf8'));
  run('wizardEssenceBusy=true');
  assert.equal(await run('animateWizardSmelting()'), false);
  run('wizardEssenceBusy=false;wizardSmeltingBusy=true');
  assert.equal(await run('animateWizardEssenceCreation()'), false);
  assert.equal(await run('animateWizardSmelting()'), false);
});
