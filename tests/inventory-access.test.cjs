const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
function setup() {
  const button = { hidden: true };
  const context = vm.createContext({ document: { addEventListener() {}, getElementById: id => id === 'open-inventory-btn' ? button : null } });
  for (const file of ['amulets-config.js','amulets.js','inventory.js']) {
    vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../js',file),'utf8'),context);
  }
  return { button, run: code => vm.runInContext(code,context) };
}
test('backpack is hidden before a drop and becomes visible on first grant',()=>{
  const { button, run }=setup();
  run('updateInventoryUI()');
  assert.equal(button.hidden,true);
  run("grantAmulet('professional_small')");
  assert.equal(button.hidden,false);
});
test('menu access update does not depend on Wizard rendering',()=>{
  const { button, run }=setup();
  run("updateWizardUI=()=>{};grantAmulet('professional_small');updateInventoryAccess()");
  assert.equal(button.hidden,false);
  run('amuletData.inventory={};updateInventoryAccess()');
  assert.equal(button.hidden,false);
});
test('loaded inventory and discovered history independently restore backpack access',()=>{
  const { button, run }=setup();
  run("amuletData=normalizeAmuletData({inventory:{sage_small:1}});updateInventoryAccess()");
  assert.equal(button.hidden,false);
  run("amuletData=normalizeAmuletData({inventory:{},discoveredTypes:['sage']});updateInventoryAccess()");
  assert.equal(button.hidden,false);
  run('amuletData=normalizeAmuletData();updateInventoryAccess()');
  assert.equal(button.hidden,true);
});
