const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function setup(){
  const context=vm.createContext({document:{getElementById:()=>null,querySelectorAll:()=>[],addEventListener(){}},
    requestAnimationFrame(){},data:{gems:0,lvls:{}},updateUI(){}});
  for(const file of ['js/amulets-config.js','js/amulets.js','js/prestige.js','js/wizard-story.js','js/wizard-rebirth.js'])
    vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
  return code=>vm.runInContext(code,context);
}
for(const reason of ['defeat','crystals','jewelry'])test(`${reason}: first unlock reason wins and survives spending and reload`,()=>{
  const run=setup();
  assert.equal(run(`requestWizardRebirthUnlock('${reason}')`),true);
  for(const other of ['defeat','crystals','jewelry'])assert.equal(run(`requestWizardRebirthUnlock('${other}')`),false);
  run('data.gems=0;wizardRebirthData=normalizeWizardRebirthData(JSON.parse(JSON.stringify(wizardRebirthData)))');
  assert.equal(run('wizardRebirthData.reason'),reason);
  assert.equal(run('wizardRebirthData.unlocked'),true);
  assert.equal(run('canShowPrestigeButton()'),false);
});
test('first gem opens essence but not rebirth; 100 current gems unlocks once',()=>{
  const run=setup();run('data.gems=1;recordWizardGemReceipt(1)');
  assert.equal(run('wizardStoryData.essenceUnlocked'),true);
  assert.equal(run('wizardRebirthData.unlocked'),false);
  run('data.gems=100;recordWizardGemReceipt(99)');
  assert.equal(run('wizardRebirthData.reason'),'crystals');
});
test('jewelry unlock and simultaneous balance condition keep deterministic first cause',()=>{
  const run=setup();run('data.lvls.jewelry=1;checkWizardRebirthUnlocks();data.gems=100;checkWizardRebirthUnlocks()');
  assert.equal(run('wizardRebirthData.reason'),'jewelry');
  run('wizardRebirthData=normalizeWizardRebirthData();checkWizardRebirthUnlocks()');
  assert.equal(run('wizardRebirthData.reason'),'crystals');
});
test('event before Wizard stays pending; training requires invitation and is one-time',async()=>{
  const run=setup();run("requestWizardRebirthUnlock('defeat');let dialogues=0;showWizardStoryDialogue=async()=>{dialogues++}");
  assert.equal(run('hasPendingWizardStory()'),false);
  await run('beginWizardRebirthTraining()');assert.equal(run('dialogues'),0);
  run('amuletData.wizardUnlocked=true;wizardStoryData.introductionSeen=true;wizardRebirthData.invitationSeen=true');
  await run('beginWizardRebirthTraining()');await run('beginWizardRebirthTraining()');
  assert.equal(run('dialogues'),1);
  assert.equal(run('canShowPrestigeButton()'),true);
});
test('legacy access migrates without repeated teaching, fresh saves do not infer old unlocks',()=>{
  const run=setup();
  for(const old of [{data:{lvls:{crystalBall:1}}},{prestigeData:{totalPrestiges:2}},{prestigeData:{skills:{playerPower:1}}},{wizardStoryData:{gemReceived:true}}]){
    run(`wizardRebirthData=normalizeWizardRebirthData(null,${JSON.stringify(old)})`);
    assert.equal(run('wizardRebirthData.trainingSeen&&wizardRebirthData.invitationSeen&&wizardRebirthData.unlocked'),true);
  }
  run('wizardRebirthData=normalizeWizardRebirthData({}, {data:{gems:1000}})');
  assert.equal(run('wizardRebirthData.unlocked'),false);
});
test('talent costs, pending reset persistence and original reset resources remain unchanged',()=>{
  const run=setup();
  run('canBuyRebirthSkill=()=>true;wizardRebirthData.trainingSeen=true;data=createFreshDataAfterPrestige(200);buyPrestigeSkill("playerPower",true)');
  assert.equal(run('data.gems'),100);
  assert.equal(run('prestigeData.skills.playerPower'),1);
  assert.equal(run('wizardRebirthData.pendingReset&&prestigeResetRequired'),true);
  assert.equal(run('resetProgressForPrestige()'),false);
  run('wizardRebirthData=normalizeWizardRebirthData(JSON.parse(JSON.stringify(wizardRebirthData)))');
  assert.equal(run('wizardRebirthData.pendingReset'),true);
  run('let footballSchoolData={skills:{graduates:0},unlocked:false};let footballerAppearances=[];let matchHistory={lifeRecords:{}};function syncFootballerAppearances(){}function restoreGraduateFootballers(){}');
  run('data.coins=123;wizardRebirthRitualCommitting=true;resetProgressForPrestige();wizardRebirthRitualCommitting=false');
  assert.equal(run('data.gems'),100);
  assert.equal(run('data.coins'),0);
  assert.equal(run('prestigeData.totalPrestiges'),1);
  assert.equal(run('prestigeData.skills.playerPower'),1);
  assert.equal(run('wizardRebirthData.pendingReset'),false);
  assert.equal(run('wizardRebirthData.trainingSeen'),true);
});
