const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function setup(){
  const context=vm.createContext({document:{getElementById:()=>null,addEventListener(){}},data:{gems:0},updateUI(){}});
  for(const file of ['js/amulets-config.js','js/amulets.js','js/inventory.js','js/wizard-smelting-ui.js'])
    vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
  vm.runInContext('updateWizardFusionUI=()=>{}',context);
  return code=>vm.runInContext(code,context);
}
test('three clicks fill matching recipe without spending or reserving real resources',()=>{
  const run=setup();run("grantAmulet('professional_small',5);amuletData.essence=3");
  const before=run('JSON.stringify(amuletData)');
  for(let i=0;i<4;i++)run("selectWizardSmeltingAmulet('professional_small')");
  assert.equal(run('wizardSmeltingSelection.count'),3);
  assert.equal(run('JSON.stringify(amuletData)'),before);
});
test('switching type starts a fresh recipe, legendary items cannot be selected',()=>{
  const run=setup();run("grantAmulet('professional_small',3);grantAmulet('sage_small',3);grantAmulet('sage_legendary');selectWizardSmeltingAmulet('professional_small');selectWizardSmeltingAmulet('professional_small');selectWizardSmeltingAmulet('sage_small')");
  assert.equal(run('wizardSmeltingSelection.id'),'sage_small');
  assert.equal(run('wizardSmeltingSelection.count'),1);
  assert.equal(run("selectWizardSmeltingAmulet('sage_legendary')"),false);
});
test('equipped copy cannot fill recipe until removed in the same room',()=>{
  const run=setup();run("grantAmulet('sage_small',3);equipAmulet('sage_small')");
  for(let i=0;i<3;i++)run("selectWizardSmeltingAmulet('sage_small')");
  assert.equal(run('wizardSmeltingSelection.count'),2);
  assert.equal(run("fuseAmulet('sage_small')"),false);
  run("unequipAmulet(0);selectWizardSmeltingAmulet('sage_small');amuletData.essence=1");
  assert.equal(run('wizardSmeltingSelection.count'),3);
  assert.equal(run("fuseAmulet('sage_small')"),true);
  assert.equal(run('amuletData.inventory.sage_normal'),1);
  assert.equal(run('amuletData.essence'),0);
});
test('recipe selection is blocked during animation or story',()=>{
  const run=setup();run("grantAmulet('sage_small',3);let wizardSmeltingBusy=true");
  assert.equal(run("selectWizardSmeltingAmulet('sage_small')"),false);
  assert.equal(run('wizardSmeltingSelection.count'),0);
});

test('room drag uses shared equipment swaps and removes into own catalog cell even with spare copies',()=>{
  const run=setup();run("grantAmulet('sage_small',3);grantAmulet('wealth_small',3)");
  assert.equal(run("moveWizardSmeltingAmulet({id:'sage_small',origin:'backpack'},{slot:1,origin:'equipment'})"),true);
  assert.equal(run("amuletData.equipped[1]"),'sage_small');
  assert.equal(run("moveWizardSmeltingAmulet({id:'sage_small',slot:1,origin:'equipment'},{slot:0,origin:'equipment'})"),true);
  assert.equal(run("moveWizardSmeltingAmulet({id:'wealth_small',origin:'backpack'},{slot:1,origin:'equipment'})"),true);
  assert.equal(run("moveWizardSmeltingAmulet({id:'sage_small',slot:0,origin:'equipment'},{slot:1,origin:'equipment'})"),true);
  assert.equal(run('JSON.stringify(amuletData.equipped)'),'["wealth_small","sage_small"]');
  assert.equal(run("moveWizardSmeltingAmulet({id:'sage_small',slot:1,origin:'equipment'},{id:'sage_small',origin:'backpack'})"),true);
  assert.equal(run('amuletData.equipped[1]'),undefined);
  assert.equal(run("getFreeAmuletCount('sage_small')"),3);
});
test('recipe drops reject mixed types and can return a reserved copy into equipment',()=>{
  const run=setup();run("grantAmulet('sage_small',3);grantAmulet('wealth_small',3)");
  for(let i=0;i<3;i++)assert.equal(run("moveWizardSmeltingAmulet({id:'sage_small',origin:'backpack'},{origin:'recipe'})"),true);
  assert.equal(run("moveWizardSmeltingAmulet({id:'wealth_small',origin:'backpack'},{origin:'recipe'})"),false);
  assert.equal(run("moveWizardSmeltingAmulet({id:'sage_small',origin:'recipe'},{slot:0,origin:'equipment'})"),true);
  assert.equal(run('wizardSmeltingSelection.count'),2);
  assert.equal(run('amuletData.equipped[0]'),'sage_small');
  assert.equal(run('amuletData.inventory.sage_small'),3);
});
test('legendary items can be equipped in room but never enter recipe slots',()=>{
  const run=setup();run("grantAmulet('sage_legendary')");
  assert.equal(run("quickEquipAmulet('sage_legendary')"),true);
  assert.equal(run("moveWizardSmeltingAmulet({id:'sage_legendary',slot:0,origin:'equipment'},{origin:'recipe'})"),false);
  assert.equal(run('amuletData.equipped[0]'),'sage_legendary');
});
test('successful smelting of three out of nine clears recipe instead of filling it with remaining copies',()=>{
  const run=setup();run("grantAmulet('sage_small',9);amuletData.essence=2");
  for(let i=0;i<3;i++)run("selectWizardSmeltingAmulet('sage_small')");
  assert.equal(run("fuseAmulet('sage_small')"),true);
  assert.equal(run('wizardSmeltingSelection.count'),0);
  assert.equal(run('wizardSmeltingSelection.id'),null);
  assert.equal(run('amuletData.inventory.sage_small'),6);
  assert.equal(run('amuletData.inventory.sage_normal'),1);
});
test('failed smelting preserves manually filled recipe; removing slots never spends inventory',()=>{
  const run=setup();run("grantAmulet('sage_small',3)");
  for(let i=0;i<3;i++)run("selectWizardSmeltingAmulet('sage_small')");
  assert.equal(run("fuseAmulet('sage_small')"),false);
  assert.equal(run('wizardSmeltingSelection.count'),3);
  assert.equal(run('removeWizardSmeltingAmulet(2)'),true);
  assert.equal(run('removeWizardSmeltingAmulet(1)'),true);
  assert.equal(run('removeWizardSmeltingAmulet(0)'),true);
  assert.equal(run('removeWizardSmeltingAmulet(0)'),false);
  assert.equal(run('amuletData.inventory.sage_small'),3);
});
test('fusion panel waits for approach and a newer action cancels the pending opening',()=>{
  const run=setup();
  run(`let now=0,queued=null;let wizardPlayerArrivalTime=0;
    globalThis.performance={now:()=>now};globalThis.setTimeout=(fn,ms)=>{queued={fn,ms};return 1};globalThis.clearTimeout=()=>{queued=null};
    const panels=[{dataset:{wizardPanel:'fusion'},hidden:true},{dataset:{wizardPanel:'talk'},hidden:true}];
    const roomDialog={open:true,dataset:{},querySelectorAll:selector=>selector==='[data-wizard-panel]'?panels:[]};
    const player={style:{left:'32%',top:'95%'}};
    document.getElementById=id=>id==='wizard-dialog'?roomDialog:id==='wizard-player'?player:null;
    setWizardAction('fusion')`);
  assert.equal(run('panels[0].hidden'),true);
  assert.equal(run('queued.ms'),730);
  run('now=730;queued.fn()');
  assert.equal(run('panels[0].hidden'),false);
  run("setWizardAction();setWizardAction('fusion');setWizardAction('talk')");
  assert.equal(run('queued'),null);
  assert.equal(run('panels[0].hidden'),true);
  assert.equal(run('panels[1].hidden'),false);
});
