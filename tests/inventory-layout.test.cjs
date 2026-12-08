const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function setup(){
 const c=vm.createContext({document:{getElementById:()=>null,addEventListener(){}},data:{gems:0},updateUI(){}});
 for(const file of ['amulets-config','amulets','inventory','wizard-smelting-ui'])vm.runInContext(fs.readFileSync(`js/${file}.js`,'utf8'),c);
 vm.runInContext('updateWizardUI=()=>{};updateWizardFusionUI=()=>{}',c);
 return s=>vm.runInContext(s,c);
}
test('old inventory migrates into 36 slots without revealing unowned variants or duplicating stacks',()=>{
 const r=setup();r("amuletData=normalizeAmuletData({inventory:{professional_small:5,professional_normal:2,hex:1},equipped:['professional_small']})");
 assert.equal(r('amuletData.slots.length'),36);
 assert.equal(r('amuletData.slots.filter(Boolean).length'),7);
 assert.equal(r("getFreeAmuletCount('professional_small')"),4);
});
test('arbitrary empty cell moves, occupied stack swaps and JSON preserve order and counts',()=>{
 const r=setup();r("amuletData=normalizeAmuletData({inventory:{professional_small:5,professional_normal:2},slots:['professional_small','professional_normal'],wizardUnlocked:true})");
 assert.equal(r("moveInventoryAmulet({id:'professional_small',index:0,count:5},{index:35})"),true);
 assert.equal(r('amuletData.slots[35]'),'professional_small');
 assert.equal(r("moveInventoryAmulet({id:'professional_normal',index:1,count:2},{index:35})"),true);
 assert.equal(r('amuletData.slots[1]'),'professional_small');
 assert.equal(r('amuletData.slots[35]'),'professional_normal');
 r("grantAmulet('professional_small',3)");
 assert.equal(r("amuletData.slots.filter(id=>id==='professional_small').length"),4);
 assert.equal(r("getFreeAmuletCount('professional_small')"),8);
 const before=r('JSON.stringify(amuletData)');r('amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))');
 assert.equal(r('JSON.stringify(amuletData)'),before);
});
test('equipment keeps quick-equip, duplicate-type guard, swaps and targeted unequip',()=>{
 const r=setup();r("grantAmulet('professional_small');grantAmulet('professional_normal');grantAmulet('sage_small');grantAmulet('wealth_small')");
 assert.equal(r("quickEquipAmulet('professional_small')"),true);
 assert.equal(r("quickEquipAmulet('sage_small')"),true);
 assert.equal(r("quickEquipAmulet('professional_normal')"),true); // full: replaces slot 0
 assert.equal(r("moveInventoryAmulet({id:'professional_normal',slot:0},{slot:1})"),true);
 assert.equal(r("moveInventoryAmulet({id:'professional_small'},{slot:0})"),false);
 assert.equal(r("moveInventoryAmulet({id:'professional_normal',slot:1},{index:35})"),true);
 assert.equal(r('amuletData.slots[35]'),'professional_normal');
 assert.equal(r('amuletData.equipped[1] || null'),null);
 assert.equal(r("moveInventoryAmulet({id:'sage_small',slot:0},{index:amuletData.slots.indexOf('wealth_small')})"),true);
 assert.equal(r('amuletData.equipped[0]'),'wealth_small');
 assert.equal(r('Object.values(amuletData.inventory).reduce((a,b)=>a+b,0)'),4);
});
test('smelting reservations can return to any cell; fusion clears spent stack and places output once',()=>{
 const r=setup();r("grantAmulet('professional_small',3);amuletData.essence=1;selectWizardSmeltingAmulet('professional_small');selectWizardSmeltingAmulet('professional_small')");
 assert.equal(r("moveWizardSmeltingAmulet({id:'professional_small',origin:'recipe'},{index:30,origin:'backpack'})"),true);
 assert.equal(r('wizardSmeltingSelection.count'),1);
 assert.equal(r('amuletData.slots[30]'),'professional_small');
 r("selectWizardSmeltingAmulet('professional_small');selectWizardSmeltingAmulet('professional_small')");
 assert.equal(r("fuseAmulet('professional_small')"),true);
 assert.equal(r('amuletData.slots.includes("professional_small")'),false);
 assert.equal(r('amuletData.slots.filter(id=>id==="professional_normal").length'),1);
 assert.equal(r('amuletData.slots.length'),36);
});
test('corrupt layout drops duplicate/unknown IDs while preserving every owned stack',()=>{
 const r=setup();r("amuletData=normalizeAmuletData({inventory:{professional_small:2,sage_small:1},slots:['professional_small','professional_small','fake','hex']})");
 assert.equal(r('amuletData.slots.filter(Boolean).length'),2);
 assert.equal(r('amuletData.inventory.professional_small'),2);
 assert.equal(r("moveInventoryAmulet({id:'professional_small'},{index:36})"),false);
 assert.equal(r("moveInventoryAmulet({id:'professional_small',index:9},{index:5})"),false);
});

test('equip/unequip keeps identical copies separate while empty cells exist',()=>{
 const r=setup();r("grantAmulet('professional_small',4)");
 assert.equal(r("amuletData.slots.filter(id=>id==='professional_small').length"),4);
 r("quickEquipAmulet('professional_small',2)");
 assert.equal(r('amuletData.slots[2]'),null);
 assert.equal(r('amuletData.slotCounts.reduce((a,b)=>a+b,0)'),3);
 r('unequipAmulet(0)');
 assert.equal(r("amuletData.slots.filter(id=>id==='professional_small').length"),4);
 assert.equal(r('amuletData.slotCounts.every(count=>count<=1)'),true);
});

test('a legacy stack splits one at a time; explicit whole-stack drag and manual merging remain available',()=>{
 const r=setup();r("amuletData=normalizeAmuletData({inventory:{professional_small:4},slots:['professional_small'],wizardUnlocked:true})");
 assert.equal(r('amuletData.slotCounts[0]'),4);
 r("moveInventoryAmulet({id:'professional_small',index:0},{index:10})");
 assert.equal(r('amuletData.slotCounts[0]'),3);
 assert.equal(r('amuletData.slotCounts[10]'),1);
 r("moveInventoryAmulet({id:'professional_small',index:0,count:3},{index:11})");
 assert.equal(r('amuletData.slotCounts[11]'),3);
 r("moveInventoryAmulet({id:'professional_small',index:10},{index:11})");
 assert.equal(r('amuletData.slotCounts[11]'),4);
 assert.equal(r('amuletData.slots[10]'),null);
});

test('full bag stacks equal variants and consolidates duplicates to admit a different variant',()=>{
 const r=setup();r("grantAmulet('professional_small',36);grantAmulet('professional_small',2)");
 assert.equal(r('amuletData.slots.filter(Boolean).length'),36);
 assert.equal(r('amuletData.slotCounts.reduce((a,b)=>a+b,0)'),38);
 r("grantAmulet('professional_normal')");
 assert.equal(r('amuletData.slots.filter(Boolean).length'),36);
 assert.equal(r('amuletData.slots.includes("professional_normal")'),true);
 assert.equal(r('amuletData.slotCounts.reduce((a,b)=>a+b,0)'),39);
 assert.equal(r('amuletData.inventory.professional_small'),38);
});

test('separated cells survive loading, fusion and repeated equipment operations without losing copies',()=>{
 const r=setup();r("grantAmulet('professional_small',8);grantAmulet('sage_small',3);amuletData.essence=1");
 for(let i=0;i<20;i++)r("quickEquipAmulet('sage_small');unequipAmulet(0)");
 assert.equal(r('amuletData.slotCounts.reduce((a,b)=>a+b,0)'),11);
 r("fuseAmulet('professional_small');amuletData=normalizeAmuletData(JSON.parse(JSON.stringify(amuletData)))");
 assert.equal(r('amuletData.slotCounts.reduce((a,b)=>a+b,0)'),9);
 assert.equal(r('amuletData.inventory.professional_small'),5);
 assert.equal(r('amuletData.inventory.professional_normal'),1);
 assert.equal(r('amuletData.slotCounts.every(count=>count>=0)'),true);
});

test('recipe reservation is counted across cells, not subtracted repeatedly from every copy',()=>{
 const r=setup();r("grantAmulet('professional_small',4);selectWizardSmeltingAmulet('professional_small');selectWizardSmeltingAmulet('professional_small');selectWizardSmeltingAmulet('professional_small')");
 assert.equal(r("amuletData.slots.reduce((sum,id,i)=>sum+getBackpackCellCount(i,wizardSmeltingSelection.id,wizardSmeltingSelection.count),0)"),1);
 assert.equal(r("moveWizardSmeltingAmulet({id:'professional_small',origin:'recipe'},{index:35,origin:'backpack'})"),true);
 assert.equal(r('wizardSmeltingSelection.count'),2);
 assert.equal(r("amuletData.slots.reduce((sum,id,i)=>sum+getBackpackCellCount(i,wizardSmeltingSelection.id,wizardSmeltingSelection.count),0)"),2);
});
