const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function setup(){
 const c=vm.createContext({document:{getElementById:()=>null,querySelectorAll:()=>[],addEventListener(){}},
  requestAnimationFrame(){},data:{gems:0,lvls:{}},updateUI(){},showGameMessage(){}});
 for(const name of ['dialogue-config','amulets-config','amulets','prestige','wizard-story','wizard-rebirth'])
  vm.runInContext(fs.readFileSync(`js/${name}.js`,'utf8'),c);
 vm.runInContext(`let nodes={};document.getElementById=id=>nodes[id]||null;
  updateRebirthSceneUI=()=>{};renderPrestigeTree=()=>{};showWizardStoryDialogue=async()=>true;
  data=createFreshDataAfterPrestige(2000);wizardRebirthData.trainingSeen=true;
  nodes['rebirth-scene-dialog']={open:true,close(){this.open=false}};
  nodes['prestige-screen']={open:true,close(){this.open=false}};`,c);
 return s=>vm.runInContext(s,c);
}
test('purchases require both the basement and the tree; old permanent talents do not authorize a reset',async()=>{
 const r=setup();
 r("nodes['rebirth-scene-dialog'].open=false;buyPrestigeSkill('playerPower',true)");
 assert.equal(r('data.gems'),2000);
 r("nodes['rebirth-scene-dialog'].open=true;nodes['prestige-screen'].open=false;buyPrestigeSkill('playerPower',true)");
 assert.equal(r('data.gems'),2000);
 r('prestigeData.skills.playerPower=3');
 assert.equal(r('hasPendingRebirthPurchase()'),false);
 assert.equal(await r('performWizardRebirth()'),false);
 assert.equal(r('prestigeData.totalPrestiges'),0);
});
test('before buying the basement can close; after buying it cannot, while the tree can still close',()=>{
 const r=setup();
 assert.equal(r('closeRebirthScene()'),true);
 assert.equal(r("nodes['rebirth-scene-dialog'].open"),false);
 r("nodes['rebirth-scene-dialog'].open=true;nodes['prestige-screen'].open=true;buyPrestigeSkill('playerPower',true)");
 assert.equal(r('data.gems'),1900);
 assert.equal(r('hasPendingRebirthPurchase()'),true);
 assert.equal(r('closeRebirthScene()'),false);
 r('closePrestigeMenu()');
 assert.equal(r("nodes['prestige-screen'].open"),false);
 assert.equal(r("nodes['rebirth-scene-dialog'].open"),true);
});
test('purchase checkpoints preserve paid gems and pending state; write failure rolls back only the attempted purchase',()=>{
 const r=setup();
 r("let checkpoints=[];function saveGame(notify){checkpoints.push([notify,data.gems,prestigeData.skills.playerPower,wizardRebirthData.pendingReset]);return true};buyPrestigeSkill('playerPower',true)");
 assert.equal(r('JSON.stringify(checkpoints)'), '[[false,1900,1,true]]');
 r("saveGame=()=>false;buyPrestigeSkill('playerPower',true)");
 assert.equal(r('data.gems'),1900);
 assert.equal(r('prestigeData.skills.playerPower'),1);
 assert.equal(r('wizardRebirthData.pendingReset'),true);
 r('wizardRebirthData=normalizeWizardRebirthData(JSON.parse(JSON.stringify(wizardRebirthData)))');
 assert.equal(r('hasPendingRebirthPurchase()'),true);
});
test('failed first checkpoint leaves no purchase and does not lock the player',()=>{
 const r=setup();r("function saveGame(){return false};buyPrestigeSkill('playerPower',true)");
 assert.equal(r('data.gems'),2000);
 assert.equal(r('prestigeData.skills.playerPower'),0);
 assert.equal(r('hasPendingRebirthPurchase()'),false);
 assert.equal(r('closeRebirthScene()'),true);
});
test('reset needs pending purchase plus ritual commit; purchased talents and remaining gems survive once',()=>{
 const r=setup();r('wizardRebirthRitualCommitting=true');
 assert.equal(r('resetProgressForPrestige()'),false);
 r("wizardRebirthRitualCommitting=false;buyPrestigeSkill('playerPower',true)");
 assert.equal(r('resetProgressForPrestige()'),false);
 r(`let footballSchoolData={skills:{graduates:0},unlocked:false},footballerAppearances=[],matchHistory={lifeRecords:{}};
  function syncFootballerAppearances(){} function restoreGraduateFootballers(){}
  wizardRebirthRitualCommitting=true;data.coins=777;resetProgressForPrestige();`);
 assert.equal(r('prestigeData.totalPrestiges'),1);
 assert.equal(r('prestigeData.skills.playerPower'),1);
 assert.equal(r('data.gems'),1900);
 assert.equal(r('data.coins'),0);
 assert.equal(r('wizardRebirthData.pendingReset'),false);
 assert.equal(r('resetProgressForPrestige()'),false);
 assert.equal(r('prestigeData.totalPrestiges'),1);
});
test('legacy completed skills stay unlocked without forcing a new ritual; a legacy pending choice retains access',()=>{
 const r=setup();
 r('wizardRebirthData=normalizeWizardRebirthData(null,{prestigeData:{skills:{playerPower:2},totalPrestiges:1}})');
 assert.equal(r('wizardRebirthData.trainingSeen'),true);
 assert.equal(r('wizardRebirthData.pendingReset'),false);
 r('wizardRebirthData=normalizeWizardRebirthData({pendingReset:true})');
 assert.equal(r('wizardRebirthData.trainingSeen&&wizardRebirthData.pendingReset'),true);
});

test('a visual failure leaves the paid choice pending and unlocks controls for retry without another payment',async()=>{
 const r=setup();
 r(`buyPrestigeSkill('playerPower',true);nodes['prestige-screen'].open=false;
 nodes['rebirth-scene-dialog'].querySelectorAll=()=>[];
 nodes['wizard-rebirth-effect']={open:false,showModal(){this.open=true},close(){this.open=false}};
 nodes['wizard-rebirth-light']={};nodes['wizard-rebirth-complete']={};
 nodes['rebirth-player']={getBoundingClientRect:()=>({x:0,y:0,width:10,height:20})};
 nodes['rebirth-room']={getBoundingClientRect:()=>({x:0,y:0})};
 document.createElement=()=>{throw Error('test animation failure')};`);
 assert.equal(await r('performWizardRebirth()'),false);
 assert.equal(r('wizardRebirthBusy'),false);
 assert.equal(r('wizardRebirthData.pendingReset'),true);
 assert.equal(r('prestigeData.totalPrestiges'),0);
 assert.equal(r('data.gems'),1900);
 assert.equal(r("nodes['wizard-rebirth-effect'].open"),false);
 assert.equal(r('closeRebirthScene()'),false);
});

test('active ritual rejects repeated confirmation before any resource or progress mutation',async()=>{
 const r=setup();r("buyPrestigeSkill('playerPower',true);wizardRebirthBusy=true;nodes['prestige-screen'].open=false");
 assert.equal(await r('performWizardRebirth()'),false);
 assert.equal(r('data.gems'),1900);
 assert.equal(r('prestigeData.totalPrestiges'),0);
 assert.equal(r('wizardRebirthData.pendingReset'),true);
});
