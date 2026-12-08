const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const c=vm.createContext({document:{getElementById:()=>null,querySelectorAll:()=>[],addEventListener(){}},
  requestAnimationFrame(){},data:{gems:0,lvls:{}},updateUI(){},showGameMessage(){},setTimeout,clearTimeout});
 for(const name of ['dialogue-config','amulets-config','amulets','prestige','wizard-story','wizard-rebirth','hydrometcenter-story'])
  vm.runInContext(fs.readFileSync(`js/${name}.js`,'utf8'),c);
 const run=s=>vm.runInContext(s,c);
 run(`let nodes={};document.getElementById=id=>nodes[id]||null;let writes=0;function saveGame(){writes++;return true}
  let lines=[];let answer=true;showWizardStoryDialogue=async(text,a,b,options)=>{lines.push(text);return answer};
  updateRebirthSceneUI=()=>{};renderPrestigeTree=()=>{};
  data=createFreshDataAfterPrestige(2000);wizardRebirthData.trainingSeen=true;
  nodes['rebirth-scene-dialog']={open:true,close(){this.open=false}};
  nodes['prestige-screen']={open:true,close(){this.open=false}};`);
 return run;
}
test('basement welcome runs once and persists independently of old talent levels',async()=>{
 const r=setup();r('showStoryBubble=()=>{}');
 await r('beginRebirthVisitDialogue()');
 assert.equal(r('lines.length'),1);assert.equal(r('wizardRebirthData.basementWelcomeSeen'),true);
 r('wizardRebirthData=normalizeWizardRebirthData(JSON.parse(JSON.stringify(wizardRebirthData)))');
 await r('beginRebirthVisitDialogue()');
 assert.equal(r('lines.length'),1);assert.equal(r('writes'),1);
});
test('first purchase rejection does not spend, save or lock; acceptance warns before spending and thanks once',async()=>{
 const r=setup();r('answer=false');
 assert.equal(await r("buyPrestigeSkill('playerPower')"),false);
 assert.equal(r('data.gems'),2000);assert.equal(r('wizardRebirthData.pendingReset'),false);assert.equal(r('writes'),0);
 r('answer=true;lines=[];let balances=[];showWizardStoryDialogue=async text=>{lines.push(text);balances.push(data.gems);return true}');
 assert.equal(await r("buyPrestigeSkill('playerPower')"),true);
 assert.equal(r('JSON.stringify(balances)'),'[2000,1900]');
 assert.equal(r('wizardRebirthData.purchaseNoticeSeen'),true);
 r("buyPrestigeSkill('playerPower')");
 assert.equal(r('lines.length'),2);assert.equal(r('data.gems'),1700);
});
test('warning remains before the first completed rebirth; unfinished purchase notice resumes once after reload',async()=>{
 const r=setup();
 r("buyPrestigeSkill('playerPower',true);wizardRebirthData=normalizeWizardRebirthData(JSON.parse(JSON.stringify(wizardRebirthData)));wizardRebirthData.basementWelcomeSeen=true");
 await r('acknowledgeRebirthPurchase()');await r('acknowledgeRebirthPurchase()');
 assert.equal(r('lines.length'),1);
 r('wizardRebirthData.pendingReset=false;prestigeResetRequired=false;lines=[];answer=false');
 assert.equal(await r("buyPrestigeSkill('playerCritChance')"),false);
 assert.equal(r('lines[0]===GAME_DIALOGUES.rebirth.warning'),true);
});

test('completed rebirths skip the ready/cancel question but retain purchase and one acknowledgement',async()=>{
 for(const field of ['prestigeData.totalPrestiges','wizardRebirthData.ritualCount']) {
  const r=setup();r(`${field}=1`);
  assert.equal(await r("buyPrestigeSkill('playerPower')"),true);
  assert.equal(r('data.gems'),1900);
  assert.equal(r('lines.length'),1);
  assert.equal(r('lines[0]===GAME_DIALOGUES.rebirth.accepted'),true);
  assert.equal(r('wizardRebirthData.pendingReset'),true);
 }
});
test('weather remarks reveal only read weather entries, general remarks remain available',()=>{
 const r=setup();r('let almanacData={discovered:{rain:true},viewed:{}}');
 assert.equal(r('getHydrometcenterRemarks().some(line=>line.weather)'),false);
 r('almanacData.viewed.rain=true');
 assert.equal(r('getHydrometcenterRemarks().filter(line=>line.weather).length'),1);
 assert.equal(r('getHydrometcenterRemarks().filter(line=>line.weather)[0].weather'),'rain');
 assert.equal(r('getHydrometcenterRemarks().some(line=>!line.weather)'),true);
});
test('weather tutorial uses three shared pages, current image and one persistent completion flag',async()=>{
 const r=setup();
 const game=fs.readFileSync('js/game.js','utf8');
 r(game.slice(game.indexOf('const HYDROMETCENTER_DIRECTIONS ='),game.indexOf('let hydrometcenterReturnFocus')));
 r(`nodes['hydrometcenter-dialog']={open:true,querySelectorAll:()=>[]};
 nodes['hydrometcenter-presenter-image']={getAttribute:()=> 'match/girl/girl_winter.png'};
 let optionsUsed;showWizardStoryDialogue=async(text,a,b,options)=>{lines.push(text);optionsUsed=options;return true}`);
 const before=r('JSON.stringify([hydrometcenterData.chances,hydrometcenterData.unlocked])');
 assert.equal(await r('beginHydrometcenterTutorial()'),true);
 assert.equal(r('lines[0].length'),3);
 assert.equal(r('optionsUsed.image'),'match/girl/girl_winter.png');
 assert.equal(r('optionsUsed.name'),'ПРОГНОЗИСТКА');
 r('hydrometcenterData=normalizeHydrometcenterData(JSON.parse(JSON.stringify(hydrometcenterData)))');
 assert.equal(await r('beginHydrometcenterTutorial()'),false);
 assert.equal(r('JSON.stringify([hydrometcenterData.chances,hydrometcenterData.unlocked])'),before);
 assert.equal(r('writes'),1);
});
test('shared FIFO keeps pages of one lesson together and serializes characters',async()=>{
 const c=vm.createContext({document:{getElementById:()=>null,addEventListener(){}},setTimeout,clearTimeout});
 vm.runInContext(fs.readFileSync('js/wizard-story.js','utf8'),c);
 const r=s=>vm.runInContext(s,c);
 r('let order=[];renderStoryDialogue=async text=>{order.push(text);return true};let first=showWizardStoryDialogue(["forecaster1","forecaster2","forecaster3"]);let second=showWizardStoryDialogue("wizard")');
 await r('Promise.all([first,second])');
 assert.equal(r('JSON.stringify(order)'),'["forecaster1","forecaster2","forecaster3","wizard"]');
 assert.equal(r('queuedStoryDialogues'),0);assert.equal(r('wizardStoryActive'),false);
});

test('completed introductions survive the real Prestige reset and normalization of old saves',()=>{
 const r=setup(),game=fs.readFileSync('js/game.js','utf8');
 r(game.slice(game.indexOf('const HYDROMETCENTER_DIRECTIONS ='),game.indexOf('let hydrometcenterReturnFocus')));
 assert.equal(r('normalizeHydrometcenterData(null).tutorialSeen'),false);
 r(`hydrometcenterData.tutorialSeen=true;wizardRebirthData.basementWelcomeSeen=true;
 buyPrestigeSkill('playerPower',true);wizardRebirthData.purchaseNoticeSeen=true;
 let footballSchoolData={skills:{graduates:0}},footballerAppearances=[],matchHistory={lifeRecords:{}};
 function syncFootballerAppearances(){} function restoreGraduateFootballers(){}
 wizardRebirthRitualCommitting=true;resetProgressForPrestige();wizardRebirthRitualCommitting=false;`);
 assert.equal(r('hydrometcenterData.tutorialSeen'),true);
 assert.equal(r('wizardRebirthData.basementWelcomeSeen'),true);
 assert.equal(r('wizardRebirthData.pendingReset'),false);
 assert.equal(r('prestigeData.totalPrestiges'),1);
});

test('a failed dialogue does not break the shared queue for the next character',async()=>{
 const c=vm.createContext({document:{getElementById:()=>null,addEventListener(){}},setTimeout,clearTimeout});
 vm.runInContext(fs.readFileSync('js/wizard-story.js','utf8'),c);
 const r=s=>vm.runInContext(s,c);
 r('let order=[];renderStoryDialogue=async text=>{order.push(text);if(text==="bad")throw Error("test");return true};let failed=showWizardStoryDialogue("bad").catch(()=>false);let next=showWizardStoryDialogue("next")');
 assert.equal(await r('failed'),false);assert.equal(await r('next'),true);
 assert.equal(r('queuedStoryDialogues'),0);assert.equal(r('wizardStoryActive'),false);
});
