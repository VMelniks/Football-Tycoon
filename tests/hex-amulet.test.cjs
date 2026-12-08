const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function setup(){
  const context=vm.createContext({document:{getElementById:()=>null,querySelectorAll:()=>[],addEventListener(){}},
    requestAnimationFrame(){},data:{lvls:{competition:0},gems:0},updateUI(){},console});
  for(const file of ['amulets-config','amulets','wizard-story','wizard-hex'])
    vm.runInContext(fs.readFileSync(path.join(root,`js/${file}.js`),'utf8'),context);
  vm.runInContext('updateWizardUI=()=>{};scheduleWizardStory=()=>{}',context);
  return code=>vm.runInContext(code,context);
}
function prepare(run){
  run("amuletData.hexQuest={unlocked:true,invitationSeen:true,explanationSeen:true,crafted:false};amuletData.wizardUnlocked=true");
}
test('unique PNG item has no drop/fusion quality and uses an ordinary equipment slot',()=>{
  const run=setup();
  assert.equal(run('AMULET_ITEMS.hex.image'),'match/amulets/HexAmulet.png');
  assert.equal(run('AMULET_CONFIG.types.length'),10);
  assert.equal(run("AMULET_CONFIG.fusion[AMULET_ITEMS.hex.quality]"),undefined);
  for(const weather of ['normal','rain','autumn','snow','night'])
    assert.equal(run(`rollMatchAmulets('normal','${weather}',()=>0).includes('hex')`),false);
  assert.equal(run("grantAmulet('hex');equipAmulet('hex')"),true);
  assert.equal(run("getActiveAmuletBonuses('competition').enemyPowerReduction"),1);
  run("grantAmulet('professional_small');equipAmulet('professional_small')");
  assert.equal(run("getActiveAmuletBonuses('competition').finalXpPercent"),10);
  assert.equal(run("grantAmulet('hex')"),false);
  run('unequipAmulet(0)');
  assert.equal(run("getActiveAmuletBonuses('competition').enemyPowerReduction || 0"),0);
});
test('competition unlock queues an invitation once, even before the first dropped amulet',()=>{
  const run=setup();
  assert.equal(run('checkWizardHexUnlock()'),false);
  run('data.lvls.competition=1');
  assert.equal(run('checkWizardHexUnlock()'),true);
  assert.equal(run('amuletData.wizardUnlocked && hasPendingWizardHexInvitation()'),true);
  assert.equal(run('wizardStoryData.introductionSeen'),true);
  assert.equal(run('checkWizardHexUnlock()'),false);
  run('amuletData.hexQuest.invitationSeen=true');
  assert.equal(run('hasPendingWizardHexInvitation()'),false);
});
test('room explanation is once only and grants no item or ingredients automatically',async()=>{
  const run=setup();prepare(run);
  run('amuletData.hexQuest.explanationSeen=false;let dialogues=[];showWizardStoryDialogue=async text=>{dialogues.push(text)}');
  await run('beginWizardHexTraining()');await run('beginWizardHexTraining()');
  assert.equal(run('dialogues.length'),1);
  assert.equal(run('amuletData.hexQuest.explanationSeen'),true);
  assert.equal(run('Object.keys(amuletData.inventory).length'),0);
});
test('ritual consumes ten free mixed-quality ingredients, prefers lower quality, and is one-time',()=>{
  const run=setup();prepare(run);
  run("AMULET_CONFIG.types.forEach((type,i)=>grantAmulet(type.id+'_'+AMULET_CONFIG.hex.qualityOrder[i%3]));grantAmulet('professional_normal');amuletData.essence=7");
  assert.equal(run('createHexAmulet()'),true);
  assert.equal(run('amuletData.inventory.hex'),1);
  assert.equal(run('amuletData.inventory.professional_normal'),1);
  assert.equal(run('amuletData.essence'),7);
  assert.equal(run('Object.values(amuletData.inventory).reduce((a,b)=>a+b,0)'),2);
  const after=run('JSON.stringify(amuletData)');
  assert.equal(run('createHexAmulet()'),false);
  assert.equal(run('JSON.stringify(amuletData)'),after);
});
test('missing or equipped-only ingredient rejects atomically; removing it allows ritual',()=>{
  const run=setup();prepare(run);
  run("AMULET_CONFIG.types.forEach(type=>grantAmulet(type.id+'_small'));equipAmulet('professional_small')");
  const before=run('JSON.stringify(amuletData)');
  assert.equal(run('createHexAmulet()'),false);
  assert.equal(run('JSON.stringify(amuletData)'),before);
  run('unequipAmulet(0)');assert.equal(run('createHexAmulet()'),true);
});
test('a free higher quality may be spent while an equipped lower quality stays intact',()=>{
  const run=setup();prepare(run);
  run("AMULET_CONFIG.types.forEach(type=>grantAmulet(type.id+'_small'));equipAmulet('professional_small');grantAmulet('professional_legendary')");
  assert.equal(run('createHexAmulet()'),true);
  assert.equal(run('amuletData.inventory.professional_small'),1);
  assert.equal(run('amuletData.equipped[0]'),'professional_small');
  assert.equal(run('amuletData.inventory.professional_legendary'),undefined);
});
test('old saves normalize safely; history and equipped Hex survive JSON and real Prestige reset',()=>{
  const run=setup();
  assert.equal(run('normalizeAmuletData({inventory:{}}).hexQuest.crafted'),false);
  run("grantAmulet('hex');equipAmulet('hex');amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))");
  const before=run('JSON.stringify(amuletData)');
  run('let footballSchoolData={skills:{}};let footballerAppearances=[];let matchHistory={};let prestigeData={totalPrestiges:0};let prestigeResetRequired=true;function syncFootballerAppearances(){} function restoreGraduateFootballers(){} function createFreshDataAfterPrestige(gems){return {gems,lvls:{}}} function updatePrestigeExitState(){} function closePrestigeMenu(){}');
  const source=fs.readFileSync(path.join(root,'js/prestige.js'),'utf8');
  run(source.slice(source.indexOf('function resetProgressForPrestige()'),source.indexOf('document.addEventListener("DOMContentLoaded", () => {',source.indexOf('function resetProgressForPrestige()'))));
  run('resetProgressForPrestige()');
  assert.equal(run('JSON.stringify(amuletData)'),before);
  assert.equal(run('createHexAmulet()'),false);
  assert.equal(run('normalizeAmuletData({inventory:{hex:5},equipped:["hex"]}).inventory.hex'),1);
});
test('enemy power is reduced before critical/special multipliers; GOAT starts at zero',()=>{
  const run=setup();
  const source=fs.readFileSync(path.join(root,'js/competition.js'),'utf8');
  run(source.slice(source.indexOf('function getCompetitionEnemyPower('),source.indexOf('function startCompetitionEnemy(')));
  run('let enemy={stats:{power:7,critMult:3},special:{initialPower:1}}');
  assert.equal(run('getCompetitionEnemyPower(enemy)'),7);
  run("grantAmulet('hex');equipAmulet('hex')");
  assert.equal(run('getCompetitionEnemyPower(enemy)*enemy.stats.critMult'),18);
  assert.equal(run('getCompetitionEnemyPower(enemy)*2'),12);
  assert.equal(run('getGoatInitialPower(enemy)'),0);
  run('enemy.stats.power=0;enemy.special.initialPower=0');
  assert.equal(run('getCompetitionEnemyPower(enemy)'),0);
  assert.equal(run('getGoatInitialPower(enemy)*2**36'),0);
});
