const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function setup() {
  const context = vm.createContext({
    document: { addEventListener() {}, getElementById() { return null; } },
    rafQueue: [], requestAnimationFrame(fn) { context.rafQueue.push(fn); },
  });
  for (const file of ['js/amulets-config.js','js/almanac.js']) vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
  return code => vm.runInContext(code,context);
}
test('initial state locked; Competition and invalid weather cannot unlock anything',()=>{
  const run=setup();
  assert.equal(run('almanacData.unlocked'),false);
  assert.equal(run("recordAlmanacMatch('competition','rain')"),false);
  assert.equal(run("recordAlmanacMatch('normal','invalid')"),false);
  assert.equal(run('Object.keys(almanacData.discovered).length'),0);
});
for(const weather of ['normal','rain','autumn','snow','night']) test(`first completed ${weather} match opens exactly that entry`,()=>{
  const run=setup();
  assert.equal(run(`recordAlmanacMatch('normal','${weather}')`),true);
  assert.equal(run('almanacData.unlocked'),true);
  assert.equal(run('JSON.stringify(Object.keys(almanacData.discovered))'),JSON.stringify([weather]));
  assert.equal(run(`recordAlmanacMatch('normal','${weather}')`),false);
  assert.equal(run('hasUnreadAlmanac()'),true);
});
test('all five discoveries, viewed flags, and save roundtrip retain only valid records',()=>{
  const run=setup();
  run("for(const entry of ALMANAC_WEATHER) recordAlmanacMatch('normal',entry.key);almanacData.visited=true;almanacData.unlockNoticeSeen=true");
  assert.equal(run('Object.keys(almanacData.discovered).length'),5);
  run("almanacData.viewed.rain=true;almanacData.viewed.invalid=true;almanacData=normalizeAlmanacData(JSON.parse(JSON.stringify(almanacData)))");
  assert.equal(run('almanacData.viewed.rain'),true);
  assert.equal(run('almanacData.viewed.invalid'),undefined);
  assert.equal(run('almanacData.unlockNoticeSeen'),true);
  assert.equal(run('hasUnreadAlmanac()'),true);
  run('for(const entry of ALMANAC_WEATHER)almanacData.viewed[entry.key]=true');
  assert.equal(run('hasUnreadAlmanac()'),false);
});
test('old aggregate history unlocks the book but never guesses Summer or all weather',()=>{
  const run=setup();
  run('almanacData=normalizeAlmanacData(null,{last:{timeMs:12000},total:{timeMs:50000}})');
  assert.equal(run('almanacData.unlocked'),true);
  assert.equal(run('Object.keys(almanacData.discovered).length'),0);
  run('almanacData=normalizeAlmanacData(null,{last:{timeMs:0},total:{timeMs:0}})');
  assert.equal(run('almanacData.unlocked'),false);
});
test('migration accepts explicit normal weather and legacy last normal weather, rejects Competition',()=>{
  const run=setup();
  run("almanacData=normalizeAlmanacData(null,{last:{mode:'normal',weather:'snow',timeMs:11000}})");
  assert.equal(run('JSON.stringify(Object.keys(almanacData.discovered))'),'["snow"]');
  run("almanacData=normalizeAlmanacData(null,{last:{timeMs:11000}},'night')");
  assert.equal(run('JSON.stringify(Object.keys(almanacData.discovered))'),'["night"]');
  run("almanacData=normalizeAlmanacData(null,{last:{mode:'competition',weather:'rain',timeMs:18000}},'rain')");
  assert.equal(run('almanacData.unlocked'),false);
});
test('locked entries reveal no actual names, icons, backgrounds or bonus descriptions',()=>{
  const run=setup();
  run(`const nodes={'almanac-weather-list':{},'almanac-weather-content':{},'almanac-weather-count':{}};
    document.getElementById=id=>nodes[id]||null;recordAlmanacMatch('normal','snow');renderAlmanacWeather()`);
  const list=run("nodes['almanac-weather-list'].innerHTML");
  assert.equal((list.match(/disabled/g)||[]).length,4);
  assert.equal((list.match(/\?\?\?/g)||[]).length,4);
  for(const text of ['Лето','Дождь','Осень','Ночь'])assert(!list.includes(text));
  assert.equal(run("viewAlmanacWeather('rain')"),false);
  assert.equal(run('almanacData.viewed.rain'),undefined);
  assert(!run("nodes['almanac-weather-content'].innerHTML").includes('<img'));
  assert.equal(run("nodes['almanac-weather-count'].textContent"),'1/5');
});
test('unlock notice waits for menu, item dialogs and Wizard welcome; repeats do not notify',()=>{
  const run=setup();
  run(`let menuActive=false,blocked=false,discovery=false;const notice={hidden:true};
    document.getElementById=id=>id==='menu-screen'?{classList:{contains:()=>menuActive}}:id==='almanac-notice'?notice:null;
    document.querySelector=()=>blocked?{}:null;function isAmuletDiscoveryOpen(){return discovery}
    function flush(){const queue=rafQueue.splice(0);queue.forEach(fn=>fn())}
    recordAlmanacMatch('normal','rain');flush()`);
  assert.equal(run('notice.hidden'),true);
  run('menuActive=true;discovery=true;scheduleAlmanacNotice();flush()');
  assert.equal(run('notice.hidden'),true);
  run('discovery=false;blocked=true;scheduleAlmanacNotice();flush()');
  assert.equal(run('notice.hidden'),true);
  run('blocked=false;scheduleAlmanacNotice();flush()');
  assert.equal(run('notice.hidden'),false);
  assert.equal(run('almanacData.unlockNoticeSeen'),true);
  run("hideAlmanacNotice();recordAlmanacMatch('normal','rain');flush()");
  assert.equal(run('notice.hidden'),true);
});
test('Prestige preserves unlocked weather, visits and notice status',()=>{
  const run=setup();
  run(`let data={gems:0,lvls:{}};recordAlmanacMatch('normal','rain');almanacData.visited=true;almanacData.viewed.rain=true;almanacData.unlockNoticeSeen=true;
    let footballSchoolData={skills:{}};let footballerAppearances=[];let matchHistory={};let prestigeData={totalPrestiges:0};let prestigeResetRequired=true;
    function syncFootballerAppearances(){} function restoreGraduateFootballers(){} function createFreshDataAfterPrestige(gems){return{gems,lvls:{}}}
    function updatePrestigeExitState(){} function closePrestigeMenu(){}`);
  const before=run('JSON.stringify(almanacData)');
  const source=fs.readFileSync(path.join(root,'js/prestige.js'),'utf8');
  run(source.slice(source.indexOf('function resetProgressForPrestige()'),source.indexOf('document.addEventListener("DOMContentLoaded", () => {',source.indexOf('function resetProgressForPrestige()'))));
  run('resetProgressForPrestige()');
  assert.equal(run('JSON.stringify(almanacData)'),before);
});

test('drop cards hide undiscovered items and show discovered types even with an empty inventory',()=>{
  const run=setup();
  run("let amuletData={discoveredTypes:[],inventory:{}};function amuletItemVisual(){return '<span>visible-item-symbol</span>'}");
  const unknown=run("renderAlmanacDropCard('normal','standard','1%')");
  assert(!unknown.includes(run("AMULET_CONFIG.types.find(item=>item.id==='professional').name")));
  assert(!unknown.includes('visible-item-symbol'));
  assert(unknown.includes('???'));
  run("amuletData.discoveredTypes.push('professional')");
  const known=run("renderAlmanacDropCard('normal','standard','1%')");
  assert(known.includes(run("AMULET_CONFIG.types.find(item=>item.id==='professional').name")));
  assert(known.includes('visible-item-symbol'));
  assert.equal(run('Object.keys(amuletData.inventory).length'),0);
  const rare=run("renderAlmanacDropCard('normal','rare','0,01%')");
  assert(rare.includes('0,01%'));
  assert(!rare.includes('visible-item-symbol'));
  assert(!rare.includes(run("AMULET_CONFIG.types.find(item=>item.id==='trickster').name")));
});
