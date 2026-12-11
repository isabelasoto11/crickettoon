import * as THREE from "three";

const container = document.getElementById("game");
const socket = io();
const $ = id => document.getElementById(id);
let scene, camera, renderer, clock, player, bat, ball, ballActive=false, ballProgress=0;
let cameraMode=0, roomCode=null, multiplayer=false, score=0, wickets=0, overBalls=0;
const keys = new Set(), remotePlayers = new Map();
const playerColor = 0xffd94b;
const mat = (color, roughness=0.85) => new THREE.MeshStandardMaterial({color, roughness});
const materials = {
  grass:mat(0x8fba62), pitch:mat(0xd6b88e), line:mat(0xf8e8c7),
  yellow:mat(0xffd94b), orange:mat(0xf39a35), brown:mat(0x93613a),
  dark:mat(0x273d2d), white:mat(0xffffff), green:mat(0x4c944f),
  blue:mat(0x438fbd), black:mat(0x202020)
};
function mesh(geo, material, parent, x=0,y=0,z=0){
  const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function makeDuck(color=playerColor){
  const g=new THREE.Group();
  const yellow=mat(color), orange=materials.orange;
  mesh(new THREE.SphereGeometry(.48,24,18),yellow,g,0,.78,0).scale.set(1,.95,.9);
  mesh(new THREE.SphereGeometry(.32,20,16),yellow,g,.02,1.2,.02);
  mesh(new THREE.SphereGeometry(.22,20,14),orange,g,.31,1.12,.23).scale.set(1.35,.55,.55);
  mesh(new THREE.SphereGeometry(.13,20,16),materials.white,g,.13,1.26,.27);
  mesh(new THREE.SphereGeometry(.075,16,12),materials.dark,g,.17,1.26,.38);
  mesh(new THREE.SphereGeometry(.035,12,8),materials.white,g,.19,1.29,.43);
  const brow=mesh(new THREE.TorusGeometry(.15,.035,8,18,Math.PI),materials.dark,g,.12,1.46,.26);brow.rotation.z=.4;
  for(let i=-1;i<=1;i+=2){
    mesh(new THREE.CylinderGeometry(.035,.045,.32,8),materials.dark,g,i*.18,.2,0);
    mesh(new THREE.SphereGeometry(.08,12,8),orange,g,i*.18,.04,.08).scale.set(1.4,.45,1);
  }
  const wing=mesh(new THREE.SphereGeometry(.22,16,12),yellow,g,-.36,.72,.08);wing.scale.set(.45,1,.6);wing.rotation.z=-.4;
  const batGroup=new THREE.Group();
  mesh(new THREE.CylinderGeometry(.035,.05,.85,10),materials.brown,batGroup,0,.3,0).rotation.z=-.2;
  mesh(new THREE.BoxGeometry(.19,.32,.045),mat(0x9a713d),batGroup,0,.83,0);
  batGroup.position.set(.45,.45,.18);g.add(batGroup);g.userData.bat=batGroup;
  return g;
}
function init(){
  scene=new THREE.Scene();scene.background=new THREE.Color(0x58c1dc);scene.fog=new THREE.Fog(0x9bcf9a,35,100);
  camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,180);
  renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;container.appendChild(renderer.domElement);
  clock=new THREE.Clock();
  scene.add(new THREE.HemisphereLight(0xe7faff,0x688a43,2));
  const sun=new THREE.DirectionalLight(0xfff2c9,2.5);sun.position.set(-10,18,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
  buildStadium();player=makeDuck();player.position.set(0,0,5);scene.add(player);
  makeBowler();makeBall();for(let i=0;i<10;i++)makeSnail();
  camera.position.set(0,12,22);camera.lookAt(0,0,0);
  window.addEventListener("resize",resize);animate();$("loading").classList.add("hidden");
}
function buildStadium(){
  mesh(new THREE.PlaneGeometry(100,100),materials.grass,scene,0,-.18,0).rotation.x=-Math.PI/2;
  const pitch=mesh(new THREE.PlaneGeometry(5.6,24),materials.pitch,scene,0,-.08,0);pitch.rotation.x=-Math.PI/2;
  for(let z=-11;z<=11;z+=5.5){const line=mesh(new THREE.BoxGeometry(5.7,.035,.12),materials.line,scene,0,.01,z);}
  for(let x of [-2.3,2.3])mesh(new THREE.BoxGeometry(.12,.035,23),materials.line,scene,x,.01,0);
  // boundary ring
  const ring=new THREE.Mesh(new THREE.TorusGeometry(24,.12,8,120),materials.line);ring.rotation.x=Math.PI/2;ring.position.y=.02;scene.add(ring);
  // stands and colourful cartoon crowd
  for(let row=0;row<3;row++){
    const z=-18-row*.9;
    mesh(new THREE.BoxGeometry(42,.6,.8),mat(row%2?0x4c944f:0x75a84e),scene,0,.4,z);
    for(let i=0;i<42;i++){
      const x=-20+i*0.98+(Math.random()-.5)*.25;
      const colors=[0x4b8f44,0xffd94b,0xf39a35,0x202020,0x68a94e];
      const c=colors[Math.floor(Math.random()*colors.length)];
      const body=mesh(new THREE.SphereGeometry(.34,10,8),mat(c),scene,x,.95,z+(Math.random()-.5)*.3);
      body.scale.y=1.1;
      for(let e of [-.12,.12]){
        mesh(new THREE.SphereGeometry(.075,8,6),materials.white,scene,x+e,.99,z+.27);
        mesh(new THREE.SphereGeometry(.035,8,6),materials.black,scene,x+e,.99,z+.34);
      }
    }
  }
  // scoreboard structure
  mesh(new THREE.BoxGeometry(7,.3,.3),mat(0x5d7b57),scene,0,7,-20);
  for(let x of [-3.3,3.3])mesh(new THREE.BoxGeometry(.25,6,.25),mat(0x5d7b57),scene,x,4,-20);
  const board=mesh(new THREE.BoxGeometry(5.6,3.1,.35),mat(0x438fbd),scene,0,7,-20.1);
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext("2d");ctx.fillStyle="#438fbd";ctx.fillRect(0,0,512,256);
  ctx.fillStyle="white";ctx.font="bold 100px Arial";ctx.textAlign="center";ctx.fillText("CRICKET",256,105);
  ctx.font="bold 72px Arial";ctx.fillText("TOON",256,195);
  const tex=new THREE.CanvasTexture(canvas);mesh(new THREE.PlaneGeometry(5.4,2.9),new THREE.MeshBasicMaterial({map:tex}),scene,0,7,-19.89);
  // wheat-like plants along the far boundary
  for(let i=0;i<65;i++){
    const x=-32+i;
    const stem=mesh(new THREE.CylinderGeometry(.018,.025,2.4,5),mat(0xb6ce64),scene,x,1.1,-23);
    for(let j=0;j<4;j++){
      const leaf=mesh(new THREE.SphereGeometry(.17,8,6),mat(0xf1df39),scene,x+(j%2?-.15:.15),.55+j*.42,-23);
      leaf.scale.set(.45,1.5,.35);
    }
  }
  // clouds
  for(const [x,y,z] of [[-12,13,-24],[13,14,-26],[4,16,-31]]){
    const cloud=new THREE.Group();scene.add(cloud);
    for(let i=0;i<4;i++)mesh(new THREE.SphereGeometry(1.2,12,8),materials.white,cloud,x+i*1.5,y+(i%2)*.5,z).scale.set(1.2,.7,.6);
  }
}
function makeBowler(){
  const b=makeDuck(0x70a84d);b.scale.set(.68,.68,.68);b.position.set(0,0,-10);b.rotation.y=Math.PI;scene.add(b);
  for(let x of [-.45,0,.45]){mesh(new THREE.CylinderGeometry(.045,.045,.8,8),materials.brown,scene,x,.45,-11);}
}
function makeBall(){
  ball=mesh(new THREE.SphereGeometry(.19,16,12),mat(0xffffff),scene,0,.5,-9);
  ball.visible=false;
}
function makeSnail(){
  const g=new THREE.Group();scene.add(g);
  const shell=mesh(new THREE.SphereGeometry(.38,14,12),mat(0x9b6336),g,-.15,.28,0);shell.scale.set(1,.85,1);
  const body=mesh(new THREE.CapsuleGeometry(.16,.45,4,8),mat(0xc28a50),g,.2,.2,0);body.rotation.z=Math.PI/2;
  for(let x of [.18,.4]){
    mesh(new THREE.CylinderGeometry(.025,.03,.38,6),mat(0x9b6336),g,x,.62,0);
    mesh(new THREE.SphereGeometry(.12,10,8),materials.white,g,x,.82,.03);
    mesh(new THREE.SphereGeometry(.06,8,6),materials.black,g,x+.02,.82,.13);
  }
  const spiral=mesh(new THREE.TorusGeometry(.14,.025,6,16),mat(0x4d3424),g,-.15,.3,.36);spiral.rotation.x=.2;
  g.position.set((Math.random()-.5)*34,0,-2+Math.random()*13);g.scale.setScalar(.65+Math.random()*.5);
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
function animate(){
  requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);
  movePlayer(dt);if(ballActive){ballProgress+=dt*5.4;ball.position.z=-9+ballProgress*14;ball.position.y=.5+Math.abs(Math.sin(ballProgress*2))*1.1;if(ballProgress>1.15){ballActive=false;ball.visible=false;$("toast").textContent="A bola passou! Tente novamente.";}}
  const target=new THREE.Vector3(player.position.x,0,player.position.z);
  if(cameraMode===0){camera.position.lerp(new THREE.Vector3(player.position.x,11,player.position.z+18),.06);camera.lookAt(target.x,0,target.z-5);}
  else {const behind=new THREE.Vector3(0,4.4,8).applyAxisAngle(new THREE.Vector3(0,1,0),player.rotation.y);camera.position.lerp(player.position.clone().add(behind),.12);camera.lookAt(player.position.x,1.1,player.position.z-5);}
  player.rotation.y=THREE.MathUtils.lerp(player.rotation.y,player.userData.targetRotation||0,.12);
  renderer.render(scene,camera);
}
let lastMoveEmit=0;
function movePlayer(dt){
  let dx=0,dz=0;if(keys.has("ArrowLeft")||keys.has("a"))dx--;if(keys.has("ArrowRight")||keys.has("d"))dx++;if(keys.has("ArrowUp")||keys.has("w"))dz--;if(keys.has("ArrowDown")||keys.has("s"))dz++;
  if(dx||dz){const len=Math.hypot(dx,dz);dx/=len;dz/=len;player.position.x=THREE.MathUtils.clamp(player.position.x+dx*dt*5,-4.4,4.4);player.position.z=THREE.MathUtils.clamp(player.position.z+dz*dt*5,2,8);player.userData.targetRotation=Math.atan2(dx,dz);if(multiplayer&&Date.now()-lastMoveEmit>70){socket.emit("player:move",{x:player.position.x,z:player.position.z,rotation:player.rotation.y});lastMoveEmit=Date.now();}}
}
function hit(){
  if(ballActive){$("toast").textContent="Espere a próxima bola!";return;}
  ballActive=true;ballProgress=0;ball.visible=true;ball.position.set(0,.55,-9);
  const timing=Math.random();let runs=timing>.78?6:timing>.55?4:timing>.3?2:timing>.12?1:0;
  const label=runs===6?"SEIS! Incrível!":runs===4?"QUATRO! Mandou bem!":runs>0?`${runs} corrida(s)!`:"Defendida! Tente de novo.";
  $("toast").textContent="Rebatendo...";
  setTimeout(()=>{
    score+=runs;overBalls++;if(runs===0&&Math.random()<.14)wickets++;
    updateScore();
    if(multiplayer)socket.emit("game:hit");
    $("toast").textContent=label;
    ballActive=false;ball.visible=false;
  },420);
}
function updateScore(){ $("score").textContent=String(score).padStart(3,"0");$("wickets").textContent=wickets;$("overs").textContent=`${Math.floor(overBalls/6)}.${overBalls%6}`; }
function setMessage(msg){$("menuMessage").textContent=msg;}
function showRoom(room){
  roomCode=room.code;multiplayer=true;$("roomPanel").classList.remove("hidden");$("roomCodeLabel").textContent=room.code;
  $("playersList").innerHTML=room.players.map(p=>`<div>● ${escapeHtml(p.nickname)}</div>`).join("");
  $("score").textContent=String(room.score).padStart(3,"0");$("wickets").textContent=room.wickets;$("overs").textContent=room.overs;
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("playBtn").onclick=()=>{$("menu").classList.add("hidden");$("toast").textContent="Boa partida! A bola está vindo.";};
$("createBtn").onclick=()=>{socket.emit("room:create",{nickname:$("nickname").value||"Jogador",color:"#ffd94b"},res=>{if(!res.ok)return setMessage(res.message);showRoom(res.room);$("menu").classList.add("hidden");});};
$("joinBtn").onclick=()=>{socket.emit("room:join",{code:$("roomCode").value,nickname:$("nickname").value||"Jogador",color:"#78c65d"},res=>{if(!res.ok)return setMessage(res.message);showRoom(res.room);$("menu").classList.add("hidden");});};
$("hitBtn").onclick=hit;
$("cameraBtn").onclick=()=>{cameraMode=1-cameraMode;$("cameraBtn").innerHTML=cameraMode?"◉ <span>Isométrica</span>":"◉ <span>3ª pessoa</span>";};
$("leaveBtn").onclick=()=>{socket.emit("room:leave");multiplayer=false;roomCode=null;$("roomPanel").classList.add("hidden");$("menu").classList.remove("hidden");};
$("copyCodeBtn").onclick=()=>{if(roomCode)navigator.clipboard?.writeText(roomCode).then(()=>setMessage("Código copiado!"));};
socket.on("room:update",room=>{if(room.code===roomCode)showRoom(room);});
socket.on("game:result",data=>{score=data.snapshot.score;wickets=data.snapshot.wickets;$("score").textContent=String(score).padStart(3,"0");$("wickets").textContent=wickets;$("overs").textContent=data.snapshot.overs;$("toast").textContent=`${data.runs} corrida(s) — ${data.timing}`;});
socket.on("player:moved",data=>{
  let obj=remotePlayers.get(data.id);
  if(!obj){obj=makeDuck(0x72c85d);scene.add(obj);remotePlayers.set(data.id,obj);}
  obj.position.set(data.x,0,data.z);obj.rotation.y=data.rotation;
});
socket.on("disconnect",()=>{if(multiplayer)$("toast").textContent="Conexão perdida. Tentando reconectar...";});
window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();keys.add(k);if(e.code==="Space"){e.preventDefault();hit();}if(k==="c"){$("cameraBtn").click();}});
window.addEventListener("keyup",e=>keys.delete(e.key.toLowerCase()));
document.querySelectorAll(".mobile-pad button").forEach(btn=>{
  const k=btn.dataset.key;
  btn.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(k);});
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>btn.addEventListener(ev,()=>keys.delete(k)));
});
init();