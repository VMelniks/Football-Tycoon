const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const root=path.resolve(__dirname,'..');
function setup() {
  const competitionTab={hidden:true,dataset:{almanacSection:'competition'},setAttribute(){}};
  const weatherTab={dataset:{almanacSection:'weather'},setAttribute(){}};
  const nodes=Object.fromEntries(['almanac-weather-list','almanac-weather-content','almanac-weather-count','almanac-progress-label'].map(id=>[id,{innerHTML:'',textContent:'',scrollTop:0,setAttribute(){}}]));
  const context=vm.createContext({document:{addEventListener(){},getElementById:id=>nodes[id]||null,querySelector:()=>competitionTab,querySelectorAll:()=>[weatherTab,competitionTab]},requestAnimationFrame(){},competitionTab,nodes});
  const run=code=>vm.runInContext(code,context);
  const game=fs.readFileSync(path.join(root,'js/game.js'),'utf8');
  run(game.slice(game.indexOf('const competitionLevels = ['),game.indexOf('let currentNormalFieldType')));
  run(game.slice(game.indexOf('const COMPETITION_FIRST_CLEAR_REWARDS'),game.indexOf('const NORMAL_FIELD_TYPES')));
  run("let data={xp:0,coins:0,gems:0,lvls:{competition:0},competition:{unlocked:{spain:true},firstClear:{}}}");
  run(fs.readFileSync(path.join(root,'js/amulets-config.js'),'utf8'));
  run(fs.readFileSync(path.join(root,'js/almanac.js'),'utf8'));
  run("recordAlmanacMatch('normal','normal');almanacData.visited=true;almanacData.viewed.normal=true");
  return run;
}
test('Competition tab waits for unlock; mere access never marks a country played',()=>{
  const run=setup();
  run('updateAlmanacMenu()');assert.equal(run('competitionTab.hidden'),true);
  assert.equal(run("selectAlmanacSection('competition')"),false);
  run('data.lvls.competition=1;updateAlmanacMenu()');assert.equal(run('competitionTab.hidden'),false);
  assert.equal(run('Object.keys(almanacData.competitionPlayed).length'),0);
});
test('locked countries reveal no names, flags, backgrounds or details; available preview stays unknown',()=>{
  const run=setup();run("data.lvls.competition=1;updateAlmanacMenu();selectAlmanacSection('competition')");
  assert.equal(run("nodes['almanac-weather-count'].textContent"),'0/11');
  const list=run("nodes['almanac-weather-list'].innerHTML");
  assert.equal((list.match(/disabled/g)||[]).length,10);
  for(const key of ['england','netherlands','germany','cameroon','norway','italy','brazil','france','space','unknown']){
    assert(!list.includes(run(`ALMANAC_COMPETITIONS.find(entry=>entry.key==='${key}').name`)));
    assert(!list.includes(run(`competitionLevels.find(entry=>entry.key==='${key}').flag`)));
  }
  const content=run("nodes['almanac-weather-content'].innerHTML");
  assert(content.includes('competition/Spain.png'));
  assert(content.includes('Пока неизвестно'));
  assert(!content.includes('Ricito'));
  assert(!content.includes('600'));
  assert.equal(run('almanacData.competitionViewed.spain'),undefined);
});
test('first loss opens full information, sets New and book highlight, view clears New',()=>{
  const run=setup();run('data.lvls.competition=1;updateAlmanacMenu()');
  assert.equal(run("recordAlmanacCompetition('spain',false)"),true);
  assert.equal(run('hasUnreadAlmanac()'),true);
  run("almanacSelectedCompetition='spain';renderAlmanacCompetitions()");
  assert(run("nodes['almanac-weather-list'].innerHTML").includes('Новое'));
  assert(run("nodes['almanac-weather-content'].innerHTML").includes('Ricito'));
  assert.equal(run('almanacData.competitionWon.spain'),undefined);
  run("viewAlmanacCompetition('spain')");
  assert.equal(run('almanacData.competitionViewed.spain'),true);
  assert.equal(run('hasUnreadAlmanac()'),false);
});
test('first victory adds check; next unlocked country remains only a preview',()=>{
  const run=setup();run("data.lvls.competition=1;recordAlmanacCompetition('spain',true);data.competition.unlocked.england=true;viewAlmanacCompetition('spain')");
  assert(run("nodes['almanac-weather-list'].innerHTML").includes('almanac-win-check'));
  const full=run("nodes['almanac-weather-content'].innerHTML");assert(full.includes('600'));assert(full.includes('60'));
  run("viewAlmanacCompetition('england')");
  assert(run("nodes['almanac-weather-content'].innerHTML").includes('Пока неизвестно'));
  assert.equal(run('almanacData.competitionPlayed.england'),undefined);
  assert.equal(run("nodes['almanac-weather-count'].textContent"),'1/11');
  run("recordAlmanacCompetition('spain',false)");assert.equal(run('almanacData.competitionWon.spain'),true);
});
test('eleven played stages use the existing order, backgrounds and first-win rewards',()=>{
  const run=setup();
  assert.equal(run('JSON.stringify(ALMANAC_COMPETITIONS.map(entry=>entry.key))'),run('JSON.stringify(competitionLevels.map(entry=>entry.key))'));
  for(const key of ['spain','england','netherlands','germany','cameroon','norway','italy','brazil','france','space','unknown']){
    run(`recordAlmanacCompetition('${key}',false);viewAlmanacCompetition('${key}')`);
    const html=run("nodes['almanac-weather-content'].innerHTML");
    assert(html.includes(run(`competitionLevels.find(entry=>entry.key==='${key}').bg`)));
    assert(html.includes(String(run(`COMPETITION_FIRST_CLEAR_REWARDS['${key}'].coins`))));
    assert(html.includes(run(`ALMANAC_COMPETITIONS.find(entry=>entry.key==='${key}').features`)));
  }
  assert.equal(run("nodes['almanac-weather-count'].textContent"),'11/11');
});
test('old saves migrate only proven wins, not unlocked, selected or firstClear=false entries',()=>{
  const run=setup();
  run("almanacData=normalizeAlmanacData(null,null,null,{lvls:{competition:1},competition:{unlocked:{spain:true,england:true,netherlands:true},selected:'netherlands',firstClear:{spain:true,england:false}}})");
  assert.equal(run('JSON.stringify(almanacData.competitionPlayed)'),'{"spain":true}');
  assert.equal(run('JSON.stringify(almanacData.competitionWon)'),'{"spain":true}');
  assert.equal(run('Object.keys(almanacData.competitionViewed).length'),0);
});
test('roundtrip and real Prestige preserve played/viewed/won countries independently of current availability',()=>{
  const run=setup();
  run("recordAlmanacCompetition('spain',true);recordAlmanacCompetition('england',false);viewAlmanacCompetition('spain');almanacData=normalizeAlmanacData(JSON.parse(JSON.stringify(almanacData)))");
  const before=run('JSON.stringify(almanacData)');
  run(`data.gems=0;let footballSchoolData={skills:{}};let footballerAppearances=[];let matchHistory={};let prestigeData={totalPrestiges:0};let prestigeResetRequired=true;
    function syncFootballerAppearances(){} function restoreGraduateFootballers(){} function createFreshDataAfterPrestige(gems){return{gems,lvls:{competition:0},competition:{unlocked:{spain:true},firstClear:{spain:false}}}}
    function updatePrestigeExitState(){} function closePrestigeMenu(){}`);
  const source=fs.readFileSync(path.join(root,'js/prestige.js'),'utf8');
  run(source.slice(source.indexOf('function resetProgressForPrestige()'),source.indexOf('document.addEventListener("DOMContentLoaded", () => {',source.indexOf('function resetProgressForPrestige()'))));
  run('resetProgressForPrestige();updateAlmanacMenu()');
  assert.equal(run('JSON.stringify(almanacData)'),before);
  assert.equal(run('competitionTab.hidden'),false);
  assert.equal(run("isAlmanacCompetitionAvailable('england')"),true);
  assert.equal(run('almanacData.competitionViewed.spain'),true);
  assert.equal(run('almanacData.competitionViewed.england'),undefined);
});
test('Almanac reads do not alter game unlocks, balances, first-win flags or reward values',()=>{
  const run=setup();
  const before=run('JSON.stringify(data)');const rewards=run('JSON.stringify(COMPETITION_FIRST_CLEAR_REWARDS)');
  run("recordAlmanacCompetition('spain',true);viewAlmanacCompetition('spain')");
  assert.equal(run('JSON.stringify(data)'),before);
  assert.equal(run('JSON.stringify(COMPETITION_FIRST_CLEAR_REWARDS)'),rewards);
  assert.equal(run("recordAlmanacCompetition('invalid',true)"),false);
});
