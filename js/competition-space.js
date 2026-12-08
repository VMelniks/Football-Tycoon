// Logical one-point attacks; visual streams always show individual units.
let spaceCombatState = null;
const SPACE_VISUALS = {shipLeft:58, shipTop:4, shipWidth:22, flightMs:500, numberIntervalMs:32, numbersPerBurst:3, numberLifetimeMs:650, numberSpread:48};
function isSpaceFriendAbducted() {
 return currentMode === "competition" && data.competition.selected === "space" && !!spaceCombatState?.friendAbducted && data.lvls.friend > 0;
}
function advanceSpaceSegment(state, until) {
 const event=state.event, ability=state.enemy.special;
 if (event?.type !== "attack") return;
 const hits=Math.floor(Math.max(0,Math.min(until,event.end)-event.start)/ability.laserStepMs);
 const drained=Math.min((hits-event.hits)*ability.laserPower,Math.floor(getCompetitionPlayerScore()));
 sCompetitionDrain+=drained; state.pendingDrain+=drained; event.hits=hits;
}
function advanceSpaceCombat(elapsed) {
 const state=spaceCombatState;
 if (!state || currentMode!=="competition" || data.competition.selected!=="space") return;
 elapsed=Math.max(state.elapsed,elapsed);
 const enemy=state.enemy, ability=enemy.special;
 const hits=Math.floor(elapsed/(enemy.stats.speed*1000));
 const gain=(hits-state.hits)*getCompetitionEnemyPower(enemy);
 competitionState.enemyScore+=gain; state.pendingGain+=gain; state.hits=hits;
 while(state.nextCheck<=elapsed) {
  advanceSpaceSegment(state,state.nextCheck);
  if(!state.event || state.nextCheck>=state.event.end) {
   const abduct=data.lvls.friend>0 && !state.friendAbducted && Math.random()<ability.abductionChance;
   state.event={type:abduct?"abduction":"attack",start:state.nextCheck,
    end:state.nextCheck+(abduct?ability.abductionMs:ability.attackMs),hits:0};
   if(abduct) state.friendAbducted=true;
  }
  state.nextCheck+=ability.eventCheckMs;
 }
 advanceSpaceSegment(state,elapsed); state.elapsed=elapsed;
}
function settleSpaceCompetition() {
 if(spaceCombatState) advanceSpaceCombat(Math.max(0,totalEl-spaceCombatState.startedAt));
}
function spawnSpaceUnitNumber(text, x, y, drain, phase) {
 const el=document.createElement("span");
 el.className="space-unit-number"+(drain?" space-unit-drain":"");
 el.textContent=text;
 el.style.left=`${x+(phase%5-2)*SPACE_VISUALS.numberSpread/4}px`;
 el.style.top=`${y+(phase%3)*8}px`;
 el.style.setProperty("--unit-duration",`${SPACE_VISUALS.numberLifetimeMs}ms`);
 document.body.appendChild(el);
 setTimeout(()=>el.remove(),SPACE_VISUALS.numberLifetimeMs);
}
function showSpaceNumbers(state) {
 if(state.elapsed-state.lastNumbersAt<SPACE_VISUALS.numberIntervalMs) return;
 for(const [key,id,sign] of [["pendingGain","competition-opponent","+"],["pendingDrain","space-ufo","−"]]) {
  const el=document.getElementById(id);
  if(el && state[key]>=1 && !el.closest?.("[hidden]")) {
   const r=el.getBoundingClientRect();
   const count=Math.min(SPACE_VISUALS.numbersPerBurst,Math.floor(state[key]));
   for(let i=0;i<count;i++) spawnSpaceUnitNumber(sign+"1",r.left+r.width/2,r.top+20,key==="pendingDrain",state.numberPhase++);
  }
  // Visual sampling only: never queue old hits or display their summed value.
  state[key]=0;
 }
 state.lastNumbersAt=state.elapsed;
}
function startSpaceCompetition(enemy) {
 if(currentMode!=="competition" || data.competition.selected!=="space" || enemy?.key!=="space") return;
 stopSpaceCompetition();
 spaceCombatState={enemy,startedAt:totalEl,elapsed:0,hits:0,nextCheck:enemy.special.arrivalMs,event:null,
  pendingGain:0,pendingDrain:0,numberPhase:0,lastNumbersAt:0,friendAbducted:false,dogAnimation:null,dogVisualStarted:false,interval:null};
 createSpaceEffects();
 const tick=()=>{if(!spaceCombatState || currentMode!=="competition" || data.competition.selected!=="space") return;
  settleSpaceCompetition();renderSpaceEffects();showSpaceNumbers(spaceCombatState);updateCompetitionHud();};
 spaceCombatState.interval=setInterval(tick,enemy.special.updateMs);tick();
}
function createSpaceEffects() {
 const field=document.getElementById("game-screen");if(!field) return;
 field.insertAdjacentHTML("beforeend",`<div id="space-ufo-scene" aria-hidden="true" hidden><img id="space-ufo" src="competition/ufo.png" alt=""></div>
 <div id="space-ability-status" aria-live="off"><span id="space-laser-status"></span><span id="space-dog-status"></span></div>`);
 const ship=document.getElementById("space-ufo-scene");
 ship.style.left=`${SPACE_VISUALS.shipLeft}%`;ship.style.top=`${SPACE_VISUALS.shipTop}%`;ship.style.width=`${SPACE_VISUALS.shipWidth}%`;
 ship.style.setProperty("--space-flight",`${SPACE_VISUALS.flightMs}ms`);
 document.body.insertAdjacentHTML("beforeend",`<svg id="space-ufo-beams" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><polygon id="space-abduction-beam" hidden></polygon><line id="space-score-laser" hidden></line></svg>`);
 document.getElementById("competition-opponent")?.classList.add("space-alien-firing");
}
function renderSpaceEffects() {
 const state=spaceCombatState,root=document.getElementById("space-ufo-scene");if(!state || !root) return;
 const ability=state.enemy.special,event=state.event,elapsed=state.elapsed;
 const active=!!event && elapsed<event.end,attacking=active && event.type==="attack",abducting=active && event.type==="abduction";
 root.hidden=!active;root.classList.toggle("space-ufo-arriving",active);
 const laser=document.getElementById("space-score-laser"),cone=document.getElementById("space-abduction-beam");
 const score=document.getElementById("competition-player-score"),dog=document.getElementById("friend-animation");
 laser.toggleAttribute("hidden",!attacking);cone.toggleAttribute("hidden",!abducting);
 score?.classList.toggle("space-score-under-fire",attacking);
 document.getElementById("space-laser-status").textContent=attacking?`${ability.name} -${ability.laserPower*1000/ability.laserStepMs} XP/с`:`${ability.name} · перерыв`;
 document.getElementById("space-dog-status").textContent=state.friendAbducted?`${ability.abductionName} · друг похищен`:`${ability.abductionName}`;
 if(dog && state.friendAbducted && !abducting) dog.classList.add("space-friend-abducted");
 if(!active) return;
 const craft=document.getElementById("space-ufo").getBoundingClientRect(),x=craft.left+craft.width/2,y=craft.top+craft.height*.8;
 if(score && attacking) {const r=score.getBoundingClientRect();laser.setAttribute("x1",x);laser.setAttribute("y1",y);laser.setAttribute("x2",r.left+r.width/2);laser.setAttribute("y2",r.top+r.height/2);}
 if(dog && abducting && !state.dogVisualStarted) {
  state.dogVisualStarted=true;const r=dog.getBoundingClientRect();
  try {state.dogAnimation=dog.animate([{translate:"0px 0px",scale:"1",opacity:1},{translate:`${x-r.left-r.width/2}px ${y-r.top-r.height/2}px`,scale:".15",opacity:0}],{duration:Math.max(1,event.end-elapsed),fill:"forwards",easing:"ease-in"});}
  catch {dog.classList.add("space-friend-abducted");}
 }
 if(dog && abducting) {const r=dog.getBoundingClientRect();cone.setAttribute("points",`${x-8},${y} ${x+8},${y} ${r.right+8},${r.bottom} ${r.left-8},${r.bottom}`);}
}
function stopSpaceCompetition() {
 document.querySelectorAll?.(".space-unit-number").forEach(el=>el.remove());
 const state=spaceCombatState;spaceCombatState=null;
 if(state){clearInterval(state.interval);state.dogAnimation?.cancel();}
 ["space-ufo-scene","space-ufo-beams","space-ability-status"].forEach(id=>document.getElementById(id)?.remove());
 document.getElementById("friend-animation")?.classList.remove("space-friend-abducted");
 document.getElementById("competition-opponent")?.classList.remove("space-alien-firing");
 document.getElementById("competition-player-score")?.classList.remove("space-score-under-fire");
}
