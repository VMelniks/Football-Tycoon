const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const game=fs.readFileSync('js/game.js','utf8'),competition=fs.readFileSync('js/competition.js','utf8');
function setup(){
 const timers=[];
 const c=vm.createContext({document:{getElementById:()=>null},currentMode:'competition',
  data:{competition:{selected:'space'},lvls:{friend:1}},competitionState:{enemyScore:0},
  sClick:100000,sFriend:0,sFooty:0,sFinishingXP:0,sCompetitionDrain:0,totalEl:0,
  setInterval:fn=>{timers.push(fn);return timers.length},clearInterval:id=>{timers[id-1]=null},updateCompetitionHud(){}});
 const r=s=>vm.runInContext(s,c);
 r(game.slice(game.indexOf('const competitionLevels = ['),game.indexOf('let currentNormalFieldType')));
 r(competition.slice(competition.indexOf('function getCompetitionPlayerScore()'),competition.indexOf('function isPitbullCompetitionMatch()')));
 r(competition.slice(competition.indexOf('function getCompetitionEnemyPower('),competition.indexOf('function startCompetitionEnemy(')));
 r(fs.readFileSync('js/competition-space.js','utf8'));
 r("Math.random=()=>0.9;startSpaceCompetition(competitionLevels.find(level=>level.key==='space'))");
 return {r,timers};
}
test('eleven stages insert Space before GOAT without changing GOAT stable ID',()=>{
 const {r}=setup();
 assert.equal(r('competitionLevels.length'),11);
 assert.equal(r('competitionLevels[8].key'),'france');
 assert.equal(r('competitionLevels[9].key'),'space');
 assert.equal(r('competitionLevels[10].key'),'unknown');
 assert.equal(r('competitionLevels[10].id'),9);
});
test('alien advances by one every 2ms, no crits, no double processing and exact final settlement',()=>{
 const {r}=setup();r('Math.random=()=>0.9;advanceSpaceCombat(2)');
 assert.equal(r('competitionState.enemyScore'),1);
 r('advanceSpaceCombat(1000)');assert.equal(r('competitionState.enemyScore'),500);
 r('advanceSpaceCombat(1000);advanceSpaceCombat(999)');assert.equal(r('competitionState.enemyScore'),500);
 r('totalEl=18000;settleSpaceCompetition()');assert.equal(r('competitionState.enemyScore'),9000);
});
test('laser steps are one point/2ms after 3s; exclusive four-second attacks checked every three seconds',()=>{
 const {r}=setup();
 for(const [ms,drain] of [[3000,0],[3002,1],[3004,2],[4000,500],[7000,2000],[11000,3000],[12000,3500],[15000,4000],[18000,5500]]){
  r(`advanceSpaceCombat(${ms})`);assert.equal(r('sCompetitionDrain'),drain,`${ms}ms`);
 }
});
test('laser cannot create negative score or debt against future XP',()=>{
 const {r}=setup();r('sClick=3;advanceSpaceCombat(4000)');
 assert.equal(r('sCompetitionDrain'),3);assert.equal(r('getCompetitionPlayerScore()'),0);
 r('sClick+=10;advanceSpaceCombat(4002)');
 assert.equal(r('getCompetitionPlayerScore()'),9);
});
test('abduction suspends Friend at arrival, never changes levels and resets on stop/new match',()=>{
 const {r,timers}=setup();r('Math.random=()=>0.1;totalEl=2999');assert.equal(r('isSpaceFriendAbducted()'),false);
 r('totalEl=3000;advanceSpaceCombat(3000)');assert.equal(r('isSpaceFriendAbducted()'),true);
 r('advanceSpaceCombat(3000);stopSpaceCompetition()');
 assert.equal(r('data.lvls.friend'),1);assert.equal(r('isSpaceFriendAbducted()'),false);
 assert.equal(timers.filter(Boolean).length,0);
 r("totalEl=0;competitionState.enemyScore=0;startSpaceCompetition(competitionLevels.find(x=>x.key==='space'))");
 assert.equal(r('isSpaceFriendAbducted()'),false);
 assert.equal(timers.filter(Boolean).length,1);
});
test('no dog is safe; Hex reduces alien base hits only, leaving UFO ability rate unchanged',()=>{
 const {r}=setup();r('data.lvls.friend=0;function getActiveAmuletBonuses(){return {enemyPowerReduction:1}};advanceSpaceCombat(4000)');
 assert.equal(r('competitionState.enemyScore'),0);assert.equal(r('sCompetitionDrain'),500);
 assert.equal(r('isSpaceFriendAbducted()'),false);
});
test('ordinary matches and other opponents do not start UFO mechanics',()=>{
 const {r,timers}=setup();
 r("stopSpaceCompetition();currentMode='normal';startSpaceCompetition(competitionLevels.find(x=>x.key==='space'))");
 assert.equal(r('spaceCombatState'),null);assert.equal(timers.filter(Boolean).length,0);
 r("currentMode='competition';data.competition.selected='france';startSpaceCompetition(competitionLevels.find(x=>x.key==='space'))");
 assert.equal(r('spaceCombatState'),null);assert.equal(timers.filter(Boolean).length,0);
});
test('old GOAT access and selection migrate by stable key; Space is not falsely marked played/cleared',()=>{
 const c=vm.createContext({});const r=s=>vm.runInContext(s,c);
 r(game.slice(game.indexOf('let data = {'),game.indexOf('const extraCosts')));
 r(game.slice(game.indexOf('const competitionLevels = ['),game.indexOf('let currentNormalFieldType')));
 r(game.slice(game.indexOf('function mergeSaveData('),game.indexOf('function updateUI()')));
 r("let old=mergeSaveData(data,{competition:{selected:'unknown',currentLevel:9,unlocked:{unknown:true},firstClear:{france:true}}})");
 assert.equal(r('old.competition.currentLevel'),10);
 assert.equal(r('old.competition.unlocked.space&&old.competition.unlocked.unknown'),true);
 assert.equal(r('old.competition.firstClear.space'),false);
 r("let fresh=mergeSaveData(data,{competition:{selected:'space',currentLevel:9,unlocked:{space:true,unknown:false},firstClear:{france:true}}})");
 assert.equal(r('fresh.competition.currentLevel'),9);
 assert.equal(r('fresh.competition.unlocked.unknown'),false);
 r('let indexOnly=mergeSaveData(data,{competition:{currentLevel:9}})');
 assert.equal(r('indexOnly.competition.selected'),'unknown');
});

test('abduction and attack never overlap; an abducted dog cannot be targeted again',()=>{
 const {r}=setup();r('Math.random=()=>0;advanceSpaceCombat(3000)');
 assert.equal(r('spaceCombatState.event.type'),'abduction');
 r('advanceSpaceCombat(4000)');assert.equal(r('sCompetitionDrain'),0);
 r('advanceSpaceCombat(6000)');assert.equal(r('spaceCombatState.event.type'),'attack');
 r('advanceSpaceCombat(9000)');assert.equal(r('spaceCombatState.event.start'),6000);
 assert.equal(r('sCompetitionDrain'),1500);
 r('advanceSpaceCombat(12000)');assert.equal(r('spaceCombatState.event.type'),'attack');
 assert.equal(r('data.lvls.friend'),1);
});
test('laser visual streams show individual units without changing totals',()=>{
 const {r}=setup();r(`let labels=[];spawnSpaceUnitNumber=(...args)=>labels.push(args);
 document.getElementById=id=>['competition-opponent','space-ufo'].includes(id)?{getBoundingClientRect:()=>({left:0,top:0,width:100})}:null;
 advanceSpaceCombat(3250);showSpaceNumbers(spaceCombatState);showSpaceNumbers(spaceCombatState);`);
 assert.equal(r('labels.length'),6);assert.equal(r('labels.slice(0,3).every(x=>x[0]==="+1")'),true);assert.equal(r('labels.slice(3).every(x=>x[0]==="−1")'),true);
 assert.equal(r('competitionState.enemyScore'),1625);assert.equal(r('sCompetitionDrain'),125);
});
