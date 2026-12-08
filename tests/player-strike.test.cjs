const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
function fixture(){const c=vm.createContext({});vm.runInContext(fs.readFileSync('js/player-movement.js','utf8'),c);return s=>vm.runInContext(s,c);}
test('four ball heights map to foot, volley, header and jumping header',()=>{
 const r=fixture();
 for(const [y,type] of [[480,'foot'],[380,'volley'],[280,'head'],[180,'jump-header']])assert.equal(r(`getPlayerStrikeGeometry(${y},700,250).type`),type);
});
test('foot strike stands on ground, elevated strikes return to same ground without affecting power',()=>{
 const r=fixture();assert.equal(r('getPlayerStrikeGeometry(480,700,250).contact'),574);
 for(const y of [180,280,380]){
  assert.equal(r(`getPlayerStrikeGeometry(${y},700,250).ground`),574);
  assert.ok(r(`getPlayerStrikeGeometry(${y},700,250).contact`)<=574);
 }
 assert.equal(r('getPlayerStrikeGeometry(200,700,250).power'),undefined);
});
test('ground and contact stay within field, threshold boundaries are deterministic',()=>{
 const r=fixture();for(const height of [350,700,1000])for(const y of [0,height/2,height]){
  assert.ok(r(`getPlayerStrikeGeometry(${y},${height},250).contact`)<=height-18);
 }
 assert.equal(r('getPlayerStrikeType(59)'), 'foot');
 assert.equal(r('getPlayerStrikeType(58.9)'), 'volley');
});

function animationFixture(reduced=false){
 class Part {
  constructor(name=''){this.className=name;this.children=[];this.style={};this.dataset={};this.parent=null;this.calls=[];this.classList={add:n=>this.className+=' '+n};}
  appendChild(p){if(p.parent)p.remove();this.children.push(p);p.parent=this;return p;}
  get firstChild(){return this.children[0];}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}
  cloneNode(){return new Part(this.className);}
  removeAttribute(){} setAttribute(){}
  querySelector(q){for(const p of this.children){if(p.className.split(' ').includes(q.slice(1)))return p;const found=p.querySelector(q);if(found)return found;}return null;}
  animate(frames,options){const a={frames,options,cancelled:false,cancel(){this.cancelled=true}};this.calls.push(a);return a;}
 }
 const hero=new Part();for(const n of ['p-socks','p-shorts','p-shirt','p-head'])hero.appendChild(new Part(n));
 const timers=[];const c=vm.createContext({document:{createElement:()=>new Part()},window:{matchMedia:()=>({matches:reduced})},setTimeout:f=>{timers.push(f);return timers.length},clearTimeout(){},hero});
 const r=s=>vm.runInContext(s,c);r(fs.readFileSync('js/player-movement.js','utf8'));r('playerMovementState={player:hero,sequence:1,kickAnimations:[]}');
 return {r,hero,timers};
}
test('volley tilts connected upper body backwards and extends a single leg horizontally',()=>{
 const {r,hero}=animationFixture();r('animatePlayerFootKick(playerMovementState,1,true)');
 const upper=hero.querySelector('.player-strike-upper'),leg=hero.querySelector('.player-kick-leg');
 assert.equal(upper.children.length,3);assert.equal(hero.children.length,3);
 assert.equal(upper.calls[0].frames[1].transform,'rotate(-22deg)');
 assert.equal(leg.calls[0].frames[1].transform,'translateX(32px) rotate(-88deg)');
 assert.equal(leg.calls[0].options.duration,180);
 r('clearPlayerStrike(playerMovementState)');assert.equal(hero.children.length,4);
 assert.ok(leg.calls[0].cancelled&&upper.calls[0].cancelled);
 assert.equal(hero.querySelector('.player-strike-upper'),null);
});
test('rapid volley to foot transition removes old parts, cancels old animation and keeps original foot parameters',()=>{
 const {r,hero}=animationFixture();r('animatePlayerFootKick(playerMovementState,1,true);clearPlayerStrike(playerMovementState);playerMovementState.sequence++;animatePlayerFootKick(playerMovementState,2)');
 assert.equal(hero.querySelector('.player-strike-upper'),null);
 const kick=hero.querySelector('.player-kick-leg').calls[0];assert.equal(kick.options.duration,150);
 assert.equal(kick.frames[1].transform,'translateX(25px) rotate(-58deg)');
 r('clearPlayerStrike(playerMovementState)');assert.equal(hero.children.length,4);
});
test('old completion callback cannot clear the new volley; reduced motion still cleans up',()=>{
 const {r,hero,timers}=animationFixture(true);r('animatePlayerFootKick(playerMovementState,1,true);clearPlayerStrike(playerMovementState);playerMovementState.sequence++;animatePlayerFootKick(playerMovementState,2,true)');
 timers[0]();assert.ok(hero.querySelector('.player-strike-upper'));
 assert.equal(hero.querySelector('.player-kick-leg').calls.length,0);
 timers[1]();assert.equal(hero.children.length,4);
});

test('all five ball rows and three piggy rows have explicit fixed strike types',()=>{
 const r=fixture();
 for(const [row,type] of [[80,'foot'],[66,'foot'],[52,'volley'],[38,'head'],[24,'jump-header']])assert.equal(r(`getPlayerStrikeType(${row})`),type);
 for(const [row,type] of [[60,'foot'],[45,'volley'],[30,'head']])assert.equal(r(`getPlayerStrikeType(${row},true)`),type);
});
test('main ball uses container row; extra balls use own row despite visual offsets',()=>{
 const r=fixture();
 assert.equal(r(`getPlayerTargetStrikeType({id:'ball',style:{top:''},parentElement:{id:'ball-container',style:{top:'38%'}},classList:{contains:()=>false}},70)`),'head');
 assert.equal(r(`getPlayerTargetStrikeType({id:'',style:{top:'52%'},classList:{contains:()=>false}},80)`),'volley');
});
test('piggy and surprise piggy use their own three-row table; clones keep the same three strike types',()=>{
 const r=fixture();
 for(const id of ['piggy','surprise-piggy'])assert.equal(r(`getPlayerTargetStrikeType({id:'${id}',style:{top:'30%'},classList:{contains:()=>false}},80)`),'head');
 for(const cls of ['clone-piggy','clone-surprise-piggy'])assert.equal(r(`getPlayerTargetStrikeType({id:'',style:{top:'80%'},classList:{contains:x=>x==='${cls}'}},24)`),'foot');
});

test('side header moves connected torso and head toward the ball without kicking legs',()=>{
 const {r,hero,timers}=animationFixture();r('animatePlayerHeader(playerMovementState,1)');
 const body=hero.querySelector('.player-strike-upper');assert.equal(body.children.length,3);
 assert.equal(body.calls[0].frames[1].transform,'translateX(8px) rotate(14deg)');
 assert.equal(body.calls[0].options.duration,170);assert.equal(hero.querySelector('.player-kick-leg'),null);
 const animation=body.calls[0];timers[0]();assert.equal(hero.children.length,4);assert.ok(animation.cancelled);
});
test('jump header raises whole character from below and contacts underside of ball',()=>{
 const {r,hero}=animationFixture();r('animatePlayerHeader(playerMovementState,1,true)');
 const body=hero.querySelector('.player-strike-upper');assert.equal(body.children.length,4);
 assert.equal(body.calls[0].frames[0].transform,'translateY(28px)');
 assert.equal(body.calls[0].frames[1].transform,'translateY(0px)');
 assert.equal(body.calls[0].options.duration,200);
 assert.equal(r('getPlayerStrikeGeometry(168,700,250,"jump-header",45).contact'),393);
 r('clearPlayerStrike(playerMovementState)');assert.equal(hero.children.length,4);
});
test('jump to header to foot cancels old poses; reduced motion uses no header animations',()=>{
 const {r,hero,timers}=animationFixture(true);
 r('animatePlayerHeader(playerMovementState,1,true);clearPlayerStrike(playerMovementState);playerMovementState.sequence++;animatePlayerHeader(playerMovementState,2)');
 timers[0]();assert.equal(hero.querySelector('.player-strike-upper').children.length,3);
 assert.equal(hero.querySelector('.player-strike-upper').calls.length,0);
 r('clearPlayerStrike(playerMovementState);playerMovementState.sequence++;animatePlayerFootKick(playerMovementState,3)');
 assert.equal(hero.querySelector('.player-strike-upper'),null);assert.ok(hero.querySelector('.player-kick-leg'));
 r('clearPlayerStrike(playerMovementState)');assert.equal(hero.children.length,4);
});

test('strike side follows previous player position for foot, volley and headers',()=>{
 const r=fixture();for(const type of ['foot','volley','head']){
  assert.equal(r(`getPlayerStrikePlacement(200,800,1200,64,'${type}').facing`),1);
  assert.equal(r(`getPlayerStrikePlacement(900,400,1200,64,'${type}').facing`),-1);
  assert.ok(r(`getPlayerStrikePlacement(200,800,1200,64,'${type}').x`)<800);
  assert.ok(r(`getPlayerStrikePlacement(900,400,1200,64,'${type}').x`)>400);
 }
});
test('direction dead zone keeps last facing while larger displacement changes it',()=>{
 const r=fixture();assert.equal(r('getPlayerStrikePlacement(500,512,1200,64,"foot",-1).facing'),-1);
 assert.equal(r('getPlayerStrikePlacement(500,488,1200,64,"foot",1).facing'),1);
 assert.equal(r('getPlayerStrikePlacement(500,513,1200,64,"foot",-1).facing'),1);
 assert.equal(r('getPlayerStrikePlacement(500,487,1200,64,"foot",1).facing'),-1);
});
test('edges switch approach only when opposite side fits; all destinations remain bounded',()=>{
 const r=fixture();assert.equal(r('getPlayerStrikePlacement(50,90,1200,64,"head",1).facing'),-1);
 assert.equal(r('getPlayerStrikePlacement(1180,1110,1200,64,"head",-1).facing'),1);
 for(const x of [0,50,400,1180,1200])assert.ok(r(`(()=>{const p=getPlayerStrikePlacement(600,${x},1200,64,'head');return p.x>=82&&p.x<=1118})()`));
});
test('Mario header stays centered below ball and previous side never creates an offset',()=>{
 const r=fixture();for(const from of [100,900])assert.equal(r(`getPlayerStrikePlacement(${from},600,1200,64,'jump-header',-1).x`),600);
 assert.equal(r('getPlayerStrikePlacement(600,600,1200,64,"jump-header",-1).facing'),-1);
});

test('ice prison blocks actual hit handler before movement or XP in both match modes',()=>{
 const source=fs.readFileSync('js/game.js','utf8');
 const handler=source.slice(source.indexOf('function handleKick(event)'),source.indexOf('function showEl('));
 for(const mode of ['normal','competition']) {
  const calls=[];const c=vm.createContext({currentMode:mode,icePrisonActive:true,sClick:42,
   spawnFloatingText:(...args)=>calls.push(args),showPlayerBallMovement:()=>{throw Error('frozen player moved')}});
  vm.runInContext(handler,c);vm.runInContext('handleKick({clientX:10,clientY:20})',c);
  assert.equal(c.sClick,42);assert.equal(calls.length,1);assert.equal(calls[0][0],'FROZEN!');
 }
});
