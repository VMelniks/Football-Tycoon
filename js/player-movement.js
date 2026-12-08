// Visual-only prototype: never delays or calculates a hit.
const PLAYER_MOVEMENT = Object.freeze({
 enabled: true, scale: 0.8, sideOffset: 68, directionDeadZone: 12,
 groundY: 0.82, edgePadding: 18, contactHoldMs: 40, landingMs: 190,
 ballRows: Object.freeze([
  Object.freeze({y:80,type:"foot"}), Object.freeze({y:66,type:"foot"}),
  Object.freeze({y:52,type:"volley"}), Object.freeze({y:38,type:"head"}),
  Object.freeze({y:24,type:"jump-header"}),
 ]),
 piggyRows: Object.freeze([
  Object.freeze({y:60,type:"foot"}), Object.freeze({y:45,type:"volley"}),
  Object.freeze({y:30,type:"head"}),
 ]),
 volleyContactOffset: 78, headContactOffset: 155,
 footKickMs: 150, legRotation: -58, legReach: 25, bodyLean: 5,
 volleyKickMs: 180, volleyLegRotation: -88, volleyLegReach: 32,
 volleyBodyLean: -22, volleyHipOrigin: "50% 68%",
 headerSideOffset: 102, headerKickMs: 170, headerLean: 14, headerReach: 8, headerNod: 8,
 jumpHeaderMs: 200, jumpPeakFraction: 0.32, jumpRise: 28,
 jumpCrownOffset: 180, jumpHeadNod: -4,
 trailCount: 4, trailLifetimeMs: 160, trailOpacity: 0.28,
 minTrailDistance: 24, maxTrails: 12, iceFootPadding: 8,
});
let playerMovementState = null;
let playerIcePositionBackup = null;
function syncPlayerIcePrison() {
 if(currentMode !== "competition") return;
 const field=document.getElementById("game-screen"), ice=document.getElementById("ice-prison-overlay");
 const player=field?.querySelector(".player-container:not(.field-footballer):not(.player-movement-trail)");
 if(!field || !ice || !player) return;
 const state=playerMovementState;
 if(state) {
  const top=getComputedStyle(player).top;
  clearTimeout(state.timer); state.landing?.cancel(); state.landing=null;
  clearPlayerStrike(state); player.style.top=top;
 }
 const bounds=field.getBoundingClientRect(), target=player.getBoundingClientRect();
 if(!bounds.width || !bounds.height) return;
 if(!playerIcePositionBackup) playerIcePositionBackup={ice,left:ice.style.left,top:ice.style.top,bottom:ice.style.bottom};
 ice.style.left=`${(target.left+target.width/2-bounds.left)*field.clientWidth/bounds.width-ice.offsetWidth/2}px`;
 ice.style.top="auto";
 ice.style.bottom=`${field.clientHeight-(target.bottom-bounds.top)*field.clientHeight/bounds.height-PLAYER_MOVEMENT.iceFootPadding}px`;
}
function restorePlayerIcePosition() {
 if(!playerIcePositionBackup) return;
 const {ice,left,top,bottom}=playerIcePositionBackup;
 Object.assign(ice.style,{left,top,bottom});playerIcePositionBackup=null;
}
function getPlayerStrikePlacement(fromX, ballX, fieldWidth, halfWidth, strikeType, previousFacing = 1) {
 const cfg=PLAYER_MOVEMENT;
 const delta=ballX-fromX;
 let facing=Math.abs(delta)<=cfg.directionDeadZone?(previousFacing === -1?-1:1):(delta>0?1:-1);
 const margin=Math.min(halfWidth+cfg.edgePadding,fieldWidth/2);
 const minX=margin,maxX=fieldWidth-margin;
 if(strikeType === "jump-header") return {x:Math.max(minX,Math.min(maxX,ballX)),facing};
 const offset=strikeType === "head"?cfg.headerSideOffset:cfg.sideOffset;
 const fits=direction=>ballX-direction*offset>=minX && ballX-direction*offset<=maxX;
 if(!fits(facing) && fits(-facing)) facing=-facing;
 return {x:Math.max(minX,Math.min(maxX,ballX-facing*offset)),facing};
}
function isPlayerPiggyTarget(target) {
 return target?.id === "piggy" || target?.id === "surprise-piggy" ||
  !!target?.classList?.contains("clone-piggy") || !!target?.classList?.contains("clone-surprise-piggy");
}
function getPlayerStrikeType(rowPercent, piggy = false) {
 const rows=piggy?PLAYER_MOVEMENT.piggyRows:PLAYER_MOVEMENT.ballRows;
 return rows.reduce((closest,row)=>Math.abs(row.y-rowPercent)<Math.abs(closest.y-rowPercent)?row:closest).type;
}
function getPlayerTargetStrikeType(target, fallbackPercent) {
 const anchor=target.id === "ball" && target.parentElement?.id === "ball-container" ? target.parentElement : target;
 const top=anchor.style.top;
 // Use the spawn row, not the image's bobbing/rotated bounding box.
 const row=top?.endsWith("%")?parseFloat(top):fallbackPercent;
 return getPlayerStrikeType(Number.isFinite(row)?row:fallbackPercent,isPlayerPiggyTarget(target));
}
function getPlayerStrikeGeometry(ballY, fieldHeight, playerHeight, strikeType = getPlayerStrikeType(ballY/fieldHeight*100), ballRadius = 0) {
 const cfg = PLAYER_MOVEMENT;
 const ground = Math.min(fieldHeight-cfg.edgePadding, fieldHeight*cfg.groundY);
 const type = strikeType;
 const offset = type === "jump-header" ? cfg.jumpCrownOffset + ballRadius : type === "volley" ? cfg.volleyContactOffset : cfg.headContactOffset;
 const contact = type === "foot" ? ground : Math.min(ground,Math.max(playerHeight*cfg.scale,ballY+offset));
 return {type, contact, ground};
}
function clearPlayerStrike(state) {
 clearTimeout(state.poseTimer);
 state.kickAnimations?.forEach(animation=>animation.cancel());
 state.kickAnimations = [];
 delete state.player.dataset.strikeType;
 state.player.querySelector(".player-kick-leg")?.remove();
 const upper=state.player.querySelector(".player-strike-upper");
 if(upper) { while(upper.firstChild) state.player.appendChild(upper.firstChild); upper.remove(); }
}
function createPlayerStrikeUpper(player, wholeBody = false) {
 const upper=document.createElement("div");upper.className="player-strike-upper";
 upper.style.transformOrigin=PLAYER_MOVEMENT.volleyHipOrigin;
 const names=wholeBody?[".p-head",".p-shirt",".p-shorts",".p-socks"]:[".p-head",".p-shirt",".p-shorts"];
 for(const name of names) {const part=player.querySelector(name);if(part) upper.appendChild(part);}
 player.appendChild(upper);
 return upper;
}
function animatePlayerHeader(state, sequence, jumping = false) {
 const player=state.player, cfg=PLAYER_MOVEMENT;
 const upper=createPlayerStrikeUpper(player,jumping), head=upper.querySelector(".p-head");
 const duration=jumping?cfg.jumpHeaderMs:cfg.headerKickMs;
 const peak=jumping?cfg.jumpPeakFraction:.3;
 if(player.animate && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
  const bodyFrames=jumping?
   [{transform:`translateY(${cfg.jumpRise}px)`},{transform:"translateY(0px)",offset:peak},{transform:"none"}]:
   [{transform:"rotate(-4deg)"},{transform:`translateX(${cfg.headerReach}px) rotate(${cfg.headerLean}deg)`,offset:peak},{transform:"none"}];
  const motions=[[upper,bodyFrames],[head,[{transform:"none"},{transform:`rotate(${jumping?cfg.jumpHeadNod:cfg.headerNod}deg)`,offset:peak},{transform:"none"}]]];
  for(const [part,frames] of motions) if(part) state.kickAnimations.push(part.animate(frames,{duration,easing:"ease-out"}));
 }
 state.poseTimer=setTimeout(()=>{
  if(playerMovementState===state && state.sequence===sequence) clearPlayerStrike(state);
 },duration);
}
function animatePlayerFootKick(state, sequence, volley = false) {
 const player=state.player, cfg=PLAYER_MOVEMENT;
 const socks=player.querySelector(".p-socks");
 if(!socks) return;
 const leg=socks.cloneNode(true);
 leg.removeAttribute("id");leg.classList.add("player-kick-leg");leg.setAttribute("aria-hidden","true");
 player.appendChild(leg);
 let upper=player.querySelector(".p-shirt");
 if(volley) {
  upper=createPlayerStrikeUpper(player);
 }
 const duration=volley?cfg.volleyKickMs:cfg.footKickMs;
 const reach=volley?cfg.volleyLegReach:cfg.legReach;
 const rotation=volley?cfg.volleyLegRotation:cfg.legRotation;
 const lean=volley?cfg.volleyBodyLean:cfg.bodyLean;
 if(player.animate && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
  const motions=[
   [leg, [{transform:"translateX(-4px) rotate(12deg)"},{transform:`translateX(${reach}px) rotate(${rotation}deg)`,offset:.3},{transform:"none"}]],
   [upper, [{transform:"none"},{transform:`rotate(${lean}deg)`,offset:.3},{transform:"none"}]],
  ];
  for(const [part,frames] of motions) if(part) state.kickAnimations.push(part.animate(frames,{duration,easing:"ease-out"}));
 }
 state.poseTimer=setTimeout(()=>{
  if(playerMovementState===state && state.sequence===sequence) clearPlayerStrike(state);
 },duration);
}
function resetPlayerMovement() {
 restorePlayerIcePosition();
 const state = playerMovementState;
 playerMovementState = null;
 if (state) {
  clearTimeout(state.timer); state.landing?.cancel();
  clearPlayerStrike(state);
  state.player.classList.remove("moving-field-player");
  state.player.style.cssText = state.originalStyle;
 }
 document.querySelectorAll(".player-movement-trail").forEach(el => el.remove());
}
function showPlayerBallMovement(ball) {
 if (!PLAYER_MOVEMENT.enabled || (currentMode !== "normal" && currentMode !== "competition") || !ball ||
   (ball.id !== "ball" && !ball.classList.contains("extra-ball") && !isPlayerPiggyTarget(ball))) return;
 const field = document.getElementById("game-screen");
 if (!field?.classList.contains("active") || ball.style.display === "none") return;
 const player = field.querySelector(".player-container:not(.field-footballer):not(.player-movement-trail)");
 if (!player) return;
 const bounds = field.getBoundingClientRect(), target = ball.getBoundingClientRect();
 if (!bounds.width || !bounds.height || !target.width || !target.height) return;
 const sx = field.clientWidth / bounds.width, sy = field.clientHeight / bounds.height;
 const before = player.getBoundingClientRect();
 const from = {x:(before.left + before.width/2 - bounds.left)*sx, y:(before.bottom - bounds.top)*sy};
 if (!playerMovementState || playerMovementState.player !== player) {
  resetPlayerMovement();
  playerMovementState = {player, originalStyle:player.style.cssText, timer:null, landing:null, sequence:0, facing:1};
 }
 const state = playerMovementState, cfg = PLAYER_MOVEMENT;
 clearTimeout(state.timer); state.landing?.cancel(); state.landing = null;
 clearPlayerStrike(state);
 const sequence = ++state.sequence;
 const cx = (target.left + target.width/2 - bounds.left)*sx;
 const cy = (target.top + target.height/2 - bounds.top)*sy;
 const strikeType=getPlayerTargetStrikeType(ball,cy/field.clientHeight*100);
 const {x,facing}=getPlayerStrikePlacement(from.x,cx,field.clientWidth,player.offsetWidth*cfg.scale/2,strikeType,state.facing);
 state.facing=facing;
 const strike = getPlayerStrikeGeometry(cy,field.clientHeight,player.offsetHeight,strikeType,target.height*sy/2);
 const foot = strike.contact, landing = strike.ground;
 const transform = `translate(-50%, -100%) scale(${cfg.scale}) scaleX(${facing})`;
 player.classList.add("moving-field-player");
 player.style.transformOrigin = "50% 100%";
 player.style.transform = transform;
 if (Math.hypot(x-from.x,foot-from.y) >= cfg.minTrailDistance) {
  for(let i=0;i<cfg.trailCount;i++) {
   const t=i/cfg.trailCount, shadow=player.cloneNode(true);
   shadow.removeAttribute("id");shadow.querySelectorAll("[id]").forEach(el=>el.removeAttribute("id"));
   shadow.classList.add("player-movement-trail");shadow.setAttribute("aria-hidden","true");
   shadow.style.left=`${(from.x+(x-from.x)*t)/field.clientWidth*100}%`;
   shadow.style.top=`${(from.y+(foot-from.y)*t)/field.clientHeight*100}%`;
   shadow.style.setProperty("--trail-opacity",cfg.trailOpacity*(i+1)/cfg.trailCount);
   shadow.style.setProperty("--trail-life",`${cfg.trailLifetimeMs}ms`);
   field.appendChild(shadow);
   setTimeout(()=>shadow.remove(),cfg.trailLifetimeMs);
  }
  const trails=[...field.querySelectorAll(".player-movement-trail")];
  trails.slice(0,Math.max(0,trails.length-cfg.maxTrails)).forEach(el=>el.remove());
 }
 player.style.left=`${x/field.clientWidth*100}%`;
 player.style.top=`${foot/field.clientHeight*100}%`;
 player.dataset.strikeType=strike.type;
 if(strike.type === "foot" || strike.type === "volley") animatePlayerFootKick(state,sequence,strike.type === "volley");
 else animatePlayerHeader(state,sequence,strike.type === "jump-header");
 state.timer=setTimeout(()=>{
  if(playerMovementState!==state || state.sequence!==sequence) return;
  player.style.top=`${landing/field.clientHeight*100}%`;
  if(landing!==foot && player.animate && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
   state.landing=player.animate([{top:`${foot/field.clientHeight*100}%`},{top:player.style.top}],
    {duration:cfg.landingMs,easing:"cubic-bezier(.45,0,1,1)"});
  }
 },strike.type === "jump-header"?cfg.jumpHeaderMs*cfg.jumpPeakFraction:cfg.contactHoldMs);
}
