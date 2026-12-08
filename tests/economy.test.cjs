const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const game=fs.readFileSync(path.join(root,'js/game.js'),'utf8');
const competition=fs.readFileSync(path.join(root,'js/competition.js'),'utf8');
const prestige=fs.readFileSync(path.join(root,'js/prestige.js'),'utf8');
const block=(source,start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
function xpSetup(values={}) {
  const context=vm.createContext({p:10,sClick:0,sBallXP:0,sFireXP:0,sComboXP:0,sSpecialCritXP:0,
    sTeleXP:0,sShockXP:0,sTeleFireXP:0,sShockFireXP:0,sTeleComboXP:0,sShockComboXP:0,
    sFriend:0,sFooty:0,sTechniqueXP:0,sFinishingXP:0,sCompetitionDrain:0,
    sCoins:0,sBallCoins:0,sGoldCoins:0,sComboCoins:0,sGems:0,sBallGems:0,sComboGems:0,sCrystalGems:0,
    clickedBall:{id:'extra',dataset:{},classList:{contains:()=>true}},isSpecialBall:true,
    playerCritStats:{specialChance:0},ballType:'normal',isCrit:false,isSuperCrit:false,
    sounds:{},playSound(){},spawnFloatingText(){},event:{clientX:0,clientY:0},console:{log(){}},...values});
  vm.runInContext(block(game,'function getMatchXPBreakdown()','function getAutoClickTarget()'),context);
  vm.runInContext(block(competition,'function getCompetitionPlayerScore()','function isPitbullCompetitionMatch()'),context);
  return {run:code=>vm.runInContext(code,context),hit(){
    vm.runInContext('Math.random=()=>0',context);
    vm.runInContext(block(game,'  const rehearsedMoveHit =','  if (data.lvls.midas > 0)'),context);
    vm.runInContext(block(game,'  // XP only: reward currencies','  console.log("HIT:"'),context);
    vm.runInContext(block(game,'  if (typeof tryItalianBlock ===','  let totalNow ='),context);
  }};
}
for(const type of ['fire','combo'])for(const special of [false,true])test(`${type}, specialCrit=${special}: hit and total contain each multiplier once`,()=>{
  const {run,hit}=xpSetup({ballType:type,playerCritStats:{specialChance:special?100:0}});
  hit();const expected=special?90:30;
  assert.equal(run('sClick'),expected);
  assert.equal(run('getMatchXPBreakdown().total'),expected);
  assert.equal(run('getMatchXPBreakdown().player+getMatchXPBreakdown().fire+getMatchXPBreakdown().combo'),expected);
});
test('special crit without fire is counted once',()=>{
  const {run,hit}=xpSetup({ballType:'gold',playerCritStats:{specialChance:100}});hit();
  assert.equal(run('sClick'),30);assert.equal(run('getMatchXPBreakdown().total'),30);
});
test('Home Preparation doubles XP once, including fire/special-crit breakdown',()=>{
  const {run,hit}=xpSetup({ballType:'fire',playerCritStats:{specialChance:100},clickedBall:{id:'ball',dataset:{rehearsedMove:'1'}}});hit();
  assert.equal(run('sClick'),180);assert.equal(run('getMatchXPBreakdown().total'),180);
  assert.equal(run('getMatchXPBreakdown().player+getMatchXPBreakdown().fire'),180);
});
test('telekinesis/shock bonus counters do not create extra XP or duplicate summary rows',()=>{
  const {run}=xpSetup({sClick:100,sTeleXP:30,sShockXP:20,sFireXP:30,sTeleFireXP:10,sShockFireXP:5,sComboXP:15,sShockComboXP:5,sFriend:5,sFooty:3,sTechniqueXP:2,sFinishingXP:7});
  assert.equal(run('getMatchXPBreakdown().player'),25);
  assert.equal(run('getMatchXPBreakdown().total'),117);
  assert.equal(run('getMatchXPBreakdown().player+getMatchXPBreakdown().fire+getMatchXPBreakdown().combo+sTeleXP+sShockXP+sFriend+sFooty+sTechniqueXP+sFinishingXP'),117);
});
test('competition score includes Finishing before drain and never goes negative',()=>{
  const {run}=xpSetup({sClick:12,sFriend:2,sFinishingXP:6,sCompetitionDrain:5});
  assert.equal(run('getCompetitionPlayerScore()'),15);
  run('sCompetitionDrain=100');assert.equal(run('getCompetitionPlayerScore()'),0);
});
function rewardsSetup(){
  const context=vm.createContext({});
  for(const source of [block(game,'let data = {','const extraCosts'),block(game,'const competitionLevels = [','let currentNormalFieldType'),
    block(game,'const COMPETITION_FIRST_CLEAR_REWARDS = {','const NORMAL_FIELD_TYPES'),block(game,'function mergeSaveData(','function updateUI()'),
    block(prestige,'function createFreshDataAfterPrestige(','function canShowPrestigeButton(')])vm.runInContext(source,context);
  return code=>vm.runInContext(code,context);
}
test('all eleven stages pay their configured first-win reward exactly once per life',()=>{
  const run=rewardsSetup();
  for(let life=0;life<2;life++){
    assert.equal(run('Object.keys(data.competition.firstClear).length'),11);
    for(const key of run('competitionLevels.map(level=>level.key)')){
      assert.equal(run(`data.competition.firstClear['${key}']`),false);
      assert.equal(run(`JSON.stringify(claimCompetitionFirstClear('${key}',false))`),' {"coins":0,"gems":0}'.trim());
      assert.equal(run(`JSON.stringify(claimCompetitionFirstClear('${key}',true))`),run(`JSON.stringify(COMPETITION_FIRST_CLEAR_REWARDS['${key}'])`));
      assert.equal(run(`JSON.stringify(claimCompetitionFirstClear('${key}',true))`),'{"coins":0,"gems":0}');
    }
    run('data=createFreshDataAfterPrestige(0)');
  }
});
test('legacy missing firstClear flags become false; proven paid rewards stay paid',()=>{
  const run=rewardsSetup();
  run("data=mergeSaveData(data,{competition:{firstClear:{france:true,spain:false}}})");
  assert.equal(run('data.competition.firstClear.france'),true);
  assert.equal(run('data.competition.firstClear.cameroon'),false);
  assert.equal(run("claimCompetitionFirstClear('france',true).coins"),0);
  assert.equal(run("claimCompetitionFirstClear('cameroon',true).coins"),1350);
});
