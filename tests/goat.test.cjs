const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function setup(){
  let now=0, timer=null;
  const context=vm.createContext({
    document:{getElementById:()=>null},
    currentMode:'competition',data:{competition:{selected:'unknown'}},competitionState:{},
    updateCompetitionHud(){},stopCompetitionEnemy(){timer=null},
    setInterval(fn,ms){timer={fn,ms,next:now+ms};return 1},
    tryTriggerEnemyAbility(){},tryTriggerGermanyBerserk(){},tryTriggerBrazilCarnival(){},
    tryTriggerCameroonClaw(){},tryTriggerCameroonRoar(){},tryTriggerFranceMarseilleTurn(){},
  });
  const game=fs.readFileSync(path.join(root,'js/game.js'),'utf8');
  vm.runInContext(game.slice(game.indexOf('const competitionLevels = ['),game.indexOf('let currentNormalFieldType')),context);
  const source=fs.readFileSync(path.join(root,'js/competition.js'),'utf8');
  vm.runInContext(source.slice(source.indexOf('function getCompetitionEnemyPower('),source.indexOf('function getCompetitionIndexByKey(')),context);
  return {run:s=>vm.runInContext(s,context),advance(ms){const end=now+ms;while(timer&&timer.next<=end){now=timer.next;timer.next+=timer.ms;timer.fn()}now=end}};
}
test('GOAT first strike is delayed 1000ms; damage doubles once per second',()=>{
  const {run,advance}=setup();
  run('Math.random=()=>{throw Error("GOAT must not roll criticals")};startCompetitionEnemy()');
  advance(999);assert.equal(run('competitionState.enemyScore'),0);
  advance(1);assert.equal(run('competitionState.enemyScore'),1);
  assert.equal(run('competitionState.goatNextPower'),2);
  advance(1000);assert.equal(run('competitionState.enemyScore'),3);
  advance(4000);assert.equal(run('competitionState.enemyScore'),63);
  advance(4000);assert.equal(run('competitionState.enemyScore'),1023);
  advance(10000);assert.equal(run('competitionState.enemyScore'),1048575);
  advance(16000);assert.equal(run('competitionState.enemyScore'),68719476735);
  assert.equal(run('competitionState.goatNextPower'),68719476736);
});
test('every new match resets power; zero initial power stays zero',()=>{
  const {run,advance}=setup();run('startCompetitionEnemy()');advance(3000);
  run('startCompetitionEnemy()');assert.equal(run('competitionState.enemyScore'),0);
  assert.equal(run('competitionState.goatNextPower'),1);
  advance(1000);assert.equal(run('competitionState.enemyScore'),1);
  run("competitionLevels.find(level=>level.key==='unknown').special.initialPower=0;startCompetitionEnemy()");
  advance(18000);assert.equal(run('competitionState.enemyScore'),0);
  assert.equal(run('competitionState.goatNextPower'),0);
});
test('ordinary opponent keeps fixed damage, criticals and interval',()=>{
  const {run,advance}=setup();
  run("data.competition.selected='spain';const enemy=competitionLevels[0];enemy.stats={power:7,critChance:1,critMult:3,speed:.5};Math.random=()=>0;startCompetitionEnemy()");
  advance(1500);assert.equal(run('competitionState.enemyScore'),63);
  assert.equal(run('competitionState.goatNextPower'),null);
});

test('equipped Hex weakens ordinary hits before crits and makes GOAT zero without changing its interval',()=>{
  const {run,advance}=setup();
  run('function getActiveAmuletBonuses(){return {enemyPowerReduction:1}};startCompetitionEnemy()');
  advance(36000);
  assert.equal(run('competitionState.enemyScore'),0);
  assert.equal(run('competitionState.goatNextPower'),0);
  run("data.competition.selected='spain';const enemy=competitionLevels[0];enemy.stats={power:7,critChance:1,critMult:3,speed:.5};Math.random=()=>0;startCompetitionEnemy()");
  advance(1500);assert.equal(run('competitionState.enemyScore'),54);
  run('getActiveAmuletBonuses=()=>({});startCompetitionEnemy()');
  advance(1500);assert.equal(run('competitionState.enemyScore'),63);
});
