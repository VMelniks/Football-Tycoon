const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const buttons=new Map();
 for(const id of ['open-wizard-btn','open-jewelry-btn','open-football-school-btn','open-hydrometcenter-btn','start-competition-btn']) {
  const classes=new Set();buttons.set(id,{classList:{contains:x=>classes.has(x),toggle(x,on){on?classes.add(x):classes.delete(x)}}});
 }
 const c=vm.createContext({document:{getElementById:id=>buttons.get(id),addEventListener(){}},
  data:{lvls:{}},amuletData:{wizardUnlocked:false}});
 vm.runInContext(fs.readFileSync('js/menu-discoveries.js','utf8'),c);
 return s=>vm.runInContext(s,c);
}
test('five locked sections have no badge; each unlocked section is marked until first visit',()=>{
 const r=setup();r('updateSectionBadges()');
 assert.equal(r('SECTION_DISCOVERIES.some(x=>document.getElementById(x.button).classList.contains("menu-section-new"))'),false);
 r('data.lvls={jewelry:1,footballSchool:1,hydrometcenter:1,competition:1};amuletData.wizardUnlocked=true;updateSectionBadges()');
 assert.equal(r('SECTION_DISCOVERIES.every(x=>document.getElementById(x.button).classList.contains("menu-section-new"))'),true);
 for(const key of ['wizard','jewelry','school','weather','competition'])r(`markSectionVisited('${key}')`);
 assert.equal(r('SECTION_DISCOVERIES.some(x=>document.getElementById(x.button).classList.contains("menu-section-new"))'),false);
});
test('visited state survives JSON, ordinary skill reset and repurchase',()=>{
 const r=setup();r("markSectionVisited('school');sectionVisitData=normalizeSectionVisitData(JSON.parse(JSON.stringify(sectionVisitData)));data.lvls={};updateSectionBadges();data.lvls.footballSchool=1;updateSectionBadges()");
 assert.equal(r('document.getElementById("open-football-school-btn").classList.contains("menu-section-new")'),false);
});
test('migration uses proven visits, never unlocks or current balances',()=>{
 const r=setup();
 assert.equal(r('Object.values(normalizeSectionVisitData(null,{data:{gems:999,lvls:{footballSchool:1,hydrometcenter:1,jewelry:1,competition:1}}})).some(Boolean)'),false);
 r('sectionVisitData=normalizeSectionVisitData(null,{wizardStoryData:{firstVisitSeen:true},footballSchoolData:{skills:{teamwork:1}},hydrometcenterData:{tutorialSeen:true},almanacData:{competitionPlayed:{spain:true}}})');
 assert.equal(r('sectionVisitData.wizard&&sectionVisitData.school&&sectionVisitData.weather&&sectionVisitData.competition'),true);
 assert.equal(r('sectionVisitData.jewelry'),false);
});
test('existing wizard story invitations retain the yellow unread mark after first visit',()=>{
 const r=setup();r("amuletData.wizardUnlocked=true;markSectionVisited('wizard');document.getElementById('open-wizard-btn').classList.toggle('wizard-unvisited',true);updateSectionBadges()");
 assert.equal(r("document.getElementById('open-wizard-btn').classList.contains('menu-section-new')"),true);
 r("document.getElementById('open-wizard-btn').classList.toggle('wizard-unvisited',false);updateSectionBadges()");
 assert.equal(r("document.getElementById('open-wizard-btn').classList.contains('menu-section-new')"),false);
});
