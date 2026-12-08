const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function setup(){
  const context=vm.createContext({document:{getElementById:()=>null,querySelectorAll:()=>[],addEventListener(){}},requestAnimationFrame(){}});
  for(const file of ['js/amulets-config.js','js/amulets.js','js/wizard-story.js'])
    vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
  return code=>vm.runInContext(code,context);
}
test('new game starts without gift, gem history or room features',()=>{
  const run=setup();
  assert.equal(run('Object.values(wizardStoryData).every(value=>value===false)'),true);
  assert.equal(run("wizardStoryAllowsAction('fusion')"),false);
  assert.equal(run("wizardStoryAllowsAction('essence')"),false);
});
test('first gem receipt persists independently of current wallet and before Wizard discovery',()=>{
  const run=setup();run('recordWizardGemReceipt(0)');
  assert.equal(run('wizardStoryData.gemReceived'),false);
  run('recordWizardGemReceipt(1)');
  assert.equal(run('wizardStoryData.gemReceived'),true);
  assert.equal(run('hasPendingWizardStory()'),false);
  run('amuletData.wizardUnlocked=true');
  assert.equal(run('hasPendingWizardStory()'),true);
  run('wizardStoryData=normalizeWizardStoryData(JSON.parse(JSON.stringify(wizardStoryData)))');
  assert.equal(run('wizardStoryData.essenceUnlocked'),true);
});
test('first-visit gift is exactly three essence and cannot repeat after reload',()=>{
  const run=setup();run('amuletData.essence=7');
  assert.equal(run('claimWizardFirstVisitGift()'),true);
  assert.equal(run('amuletData.essence'),10);
  assert.equal(run("wizardStoryAllowsAction('fusion')"),true);
  assert.equal(run('claimWizardFirstVisitGift()'),false);
  run('wizardStoryData=normalizeWizardStoryData(JSON.parse(JSON.stringify(wizardStoryData)))');
  assert.equal(run('claimWizardFirstVisitGift()'),false);
  assert.equal(run('amuletData.essence'),10);
});
test('legacy Wizard saves retain existing features without replaying introduction or gift',()=>{
  const run=setup();
  run('wizardStoryData=normalizeWizardStoryData(null,{amuletData:{wizardUnlocked:true,welcomeSeen:false,inventory:{}},data:{gems:0}})');
  assert.equal(run('wizardStoryData.introductionSeen&&wizardStoryData.firstVisitSeen&&wizardStoryData.giftGranted&&wizardStoryData.smeltingUnlocked&&wizardStoryData.essenceUnlocked&&wizardStoryData.essenceNoticeSeen'),true);
  assert.equal(run('claimWizardFirstVisitGift()'),false);
  assert.equal(run('amuletData.essence'),0);
});
test('legacy spent gems can be inferred from match history without unlocking Wizard',()=>{
  const run=setup();
  run('wizardStoryData=normalizeWizardStoryData(null,{data:{gems:0},matchHistory:{total:{gems:4}}})');
  assert.equal(run('wizardStoryData.gemReceived'),true);
  assert.equal(run('wizardStoryData.introductionSeen'),false);
  assert.equal(run('wizardStoryData.giftGranted'),false);
});
test('actual Prestige reset leaves story flags and gift intact',()=>{
  const run=setup();
  run('recordWizardGemReceipt(1);claimWizardFirstVisitGift();wizardStoryData.introductionSeen=true;wizardStoryData.essenceNoticeSeen=true;let data={lvls:{},gems:0};let footballSchoolData={skills:{}};let footballerAppearances=[];let matchHistory={};let prestigeData={totalPrestiges:0};let prestigeResetRequired=true;function syncFootballerAppearances(){} function restoreGraduateFootballers(){} function createFreshDataAfterPrestige(gems){return {gems,lvls:{}}} function updatePrestigeExitState(){} function closePrestigeMenu(){} function updateUI(){}');
  const before=run('JSON.stringify(wizardStoryData)');
  const source=fs.readFileSync(path.join(root,'js/prestige.js'),'utf8');
  run(source.slice(source.indexOf('function resetProgressForPrestige()'),source.indexOf('document.addEventListener("DOMContentLoaded", () => {',source.indexOf('function resetProgressForPrestige()'))));
  run('resetProgressForPrestige()');
  assert.equal(run('JSON.stringify(wizardStoryData)'),before);
  assert.equal(run('amuletData.essence'),3);
  assert.equal(run('claimWizardFirstVisitGift()'),false);
});
test('menu story waits for summaries, item windows and secondary menus',()=>{
  const run=setup();
  run(`let menuActive=true,modal=false,items=false;
    const nodes={'menu-screen':{classList:{contains:()=>menuActive}},
      'summary-overlay':{style:{display:'none'}},'competition-summary-overlay':{style:{display:'none'}},
      'competition-menu-overlay':{style:{display:'none'}}};
    document.getElementById=id=>nodes[id]||null;
    document.querySelector=()=>modal?{}:null;
    function isAmuletDiscoveryOpen(){return items}`);
  assert.equal(run('canShowWizardMenuStory()'),true);
  for(const id of ['summary-overlay','competition-summary-overlay','competition-menu-overlay']){
    run(`nodes['${id}'].style.display='flex'`);
    assert.equal(run('canShowWizardMenuStory()'),false);
    run(`nodes['${id}'].style.display='none'`);
  }
  run('modal=true');assert.equal(run('canShowWizardMenuStory()'),false);
  run('modal=false;items=true');assert.equal(run('canShowWizardMenuStory()'),false);
  run('items=false;menuActive=false');assert.equal(run('canShowWizardMenuStory()'),false);
});
