import * as THREE from 'three';
import { createMissionManager } from './mission.js';
import { startAudio, updateAudio, playSuccess, playFail, playPickup } from './audio.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a2438);
scene.fog = new THREE.FogExp2(0x1a2438, 0.0012);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.5, 15000);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const sun = new THREE.DirectionalLight(0xffc8a0, 1.8);
sun.position.set(120, 40, -60);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 500;
sun.shadow.camera.left = sun.shadow.camera.bottom = -120;
sun.shadow.camera.right = sun.shadow.camera.top = 120;
scene.add(sun);
scene.add(new THREE.HemisphereLight(0x6ab0e0, 0x3a4a30, 0.65));
scene.add(new THREE.AmbientLight(0x203040, 0.4));

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(9000, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      top: { value: new THREE.Color(0x0b1220) },
      bot: { value: new THREE.Color(0x4a3020) },
      exp: { value: 0.55 }
    },
    vertexShader: `varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top,bot; uniform float exp; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(bot,top,pow(max(h,0.0),exp)),1.0); }`
  })
);
scene.add(sky);

function noise(x, z) {
  return Math.sin(x * 0.018) * Math.cos(z * 0.014) * 22 +
         Math.sin(x * 0.06 + z * 0.04) * 7 +
         Math.sin(z * 0.1) * 5;
}
const tSize = 5000, tSeg = 140;
const tGeo = new THREE.PlaneGeometry(tSize, tSize, tSeg, tSeg);
const posAttr = tGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i), z = posAttr.getZ(i);
  let h = noise(x, z);
  const d = Math.hypot(x + 300, z - 50);
  if (d < 1100) h = Math.min(h, -1.5 + (d / 1100) * 6);
  if (h < 0.8) h = -0.3;
  posAttr.setY(i, h);
}
tGeo.computeVertexNormals();
const terrain = new THREE.Mesh(tGeo, new THREE.MeshStandardMaterial({ color: 0x4a5a40, roughness: 0.88, metalness: 0.04 }));
terrain.rotation.x = -Math.PI / 2;
terrain.receiveShadow = true;
scene.add(terrain);

const water = new THREE.Mesh(
  new THREE.PlaneGeometry(6000, 6000, 100, 100),
  new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      time: { value: 0 },
      color: { value: new THREE.Color(0x0a3a4a) },
      sun: { value: sun.position.clone().normalize() }
    },
    vertexShader: `uniform float time; varying vec3 vN,vW; void main(){ vec3 p=position; p.y += sin(p.x*0.035+time*0.55)*0.9 + sin(p.z*0.05+time*0.7)*0.55 + sin((p.x+p.z)*0.025+time*0.35)*0.4; vN=normalize(normalMatrix*normal); vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 color,sun; varying vec3 vN,vW; void main(){ vec3 vd=normalize(cameraPosition-vW); float f=pow(1.0-max(dot(vN,vd),0.0),2.8); vec3 c=mix(color, vec3(0.55,0.7,0.95), f*0.55); float s=pow(max(dot(reflect(sun,vN),vd),0.0),28.0); gl_FragColor=vec4(c+s*0.45, 0.82); }`
  })
);
water.rotation.x = -Math.PI / 2;
water.position.y = 0.15;
scene.add(water);

const pad = new THREE.Group();
pad.add(new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.5, 40), new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.6 })));
const ring = new THREE.Mesh(new THREE.RingGeometry(11.5, 13.2, 40), new THREE.MeshStandardMaterial({ color: 0xd4a84a, emissive: 0x5a4010, emissiveIntensity: 0.6 }));
ring.rotation.x = -Math.PI / 2;
ring.position.y = 0.35;
pad.add(ring);
pad.position.set(0, 0.25, 0);
scene.add(pad);

function makeBoat(x, y, z) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.BoxGeometry(9, 1.4, 3.4), new THREE.MeshStandardMaterial({ color: 0x5a4a38 })));
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 2.2), new THREE.MeshStandardMaterial({ color: 0x7a6a58 }));
  cab.position.set(-1.2, 1.3, 0);
  g.add(cab);
  g.position.set(x, y, z);
  scene.add(g);
  return g;
}
makeBoat(-320, 1.4, 220);
makeBoat(180, 2.5, -280);
makeBoat(-520, 1.4, 410);

const osprey = new THREE.Group();
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x9aa8b0, roughness: 0.55, metalness: 0.35 });
const dark = new THREE.MeshStandardMaterial({ color: 0x2e343c, roughness: 0.45, metalness: 0.2 });
osprey.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 15), bodyMat).translateZ(1.2));
const nose = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 3.2, 16), bodyMat);
nose.rotation.x = Math.PI / 2;
nose.position.set(0, 0.15, 9.2);
osprey.add(nose);
osprey.add(new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.45, 2.4), bodyMat).translateY(1.3));
const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 1.4), bodyMat);
tail.position.set(0, 2.0, -7);
osprey.add(tail);
osprey.add(new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 0.9), bodyMat).translateY(2.8).translateZ(-7.2));

const lightL = new THREE.PointLight(0xfff0c0, 0, 40, 2);
lightL.position.set(-1.2, -0.6, 8.5);
osprey.add(lightL);
const lightR = new THREE.PointLight(0xfff0c0, 0, 40, 2);
lightR.position.set(1.2, -0.6, 8.5);
osprey.add(lightR);

function makeNacelle(side) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.4, 16), dark);
  body.rotation.z = Math.PI / 2;
  g.add(body);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), dark).translateX(side * 1.3));
  g.userData.blades = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 6.2), dark);
    b.position.z = 3.2;
    const p = new THREE.Group();
    p.add(b);
    p.rotation.x = (i / 3) * Math.PI * 2;
    g.add(p);
    g.userData.blades.push(p);
  }
  g.position.set(side * 8.6, 1.3, 0);
  return g;
}
const nacL = makeNacelle(-1), nacR = makeNacelle(1);
osprey.add(nacL, nacR);
[[-1.4, -1.3, 3.5], [1.4, -1.3, 3.5], [0, -1.3, -4.5]].forEach(p => {
  const g = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 8), dark);
  g.position.set(...p);
  osprey.add(g);
});
osprey.position.set(0, 4, 0);
osprey.castShadow = true;
scene.add(osprey);

const hoist = new THREE.Group();
const cable = new THREE.Mesh(
  new THREE.CylinderGeometry(0.04, 0.04, 1, 6),
  new THREE.MeshStandardMaterial({ color: 0x888888, metalness: 0.6, roughness: 0.4 })
);
cable.position.y = -0.5;
hoist.add(cable);
const hook = new THREE.Mesh(
  new THREE.SphereGeometry(0.25, 8, 8),
  new THREE.MeshStandardMaterial({ color: 0xd4a84a, emissive: 0x5a4010, emissiveIntensity: 0.4 })
);
hook.position.y = -1;
hoist.add(hook);
hoist.visible = false;
osprey.add(hoist);

const dustCount = 80;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(dustCount * 3);
const dustVel = [];
for (let i = 0; i < dustCount; i++) {
  dustPos[i * 3] = 0; dustPos[i * 3 + 1] = -10; dustPos[i * 3 + 2] = 0;
  dustVel.push(new THREE.Vector3());
}
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  color: 0xc2b280, size: 1.8, transparent: true, opacity: 0.55, depthWrite: false
}));
scene.add(dust);

const rainCount = 400;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(rainCount * 3);
for (let i = 0; i < rainCount; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 200;
  rainPos[i * 3 + 1] = Math.random() * 80;
  rainPos[i * 3 + 2] = (Math.random() - 0.5) * 200;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({
  color: 0xa0c0d0, size: 0.35, transparent: true, opacity: 0.35, depthWrite: false
}));
scene.add(rain);

const wind = new THREE.Vector3(1.2, 0, 0.6);
let windTimer = 0;

const state = {
  pos: new THREE.Vector3(0, 4, 0),
  vel: new THREE.Vector3(),
  pitch: 0, roll: 0, yaw: 0,
  nacelle: Math.PI / 2,
  collective: 0,
  rotorRpm: 0,
  fuel: 1,
  damage: 0,
  onGround: true,
  survivorAboard: false
};

// Controls (no tilt)
let stickX = 0, stickY = 0;
let thrInput = 0; // -1..1 self-centering throttle axis
let yawPadL = false, yawPadR = false;
let camDist = 22, camOffset = new THREE.Vector2(), camMode = 0;
let lastPinch = 0, touches = [];
const btnState = { nacup: false, nacdn: false };
const keys = {};
const clock = new THREE.Clock();
let lastVy = 0;
let failed = false;

// Sensitivity: LO / MED / HI
const SENS = { LO: 0.55, MED: 1.0, HI: 1.45 };
let sensKey = 'MED';
let sensMul = SENS.MED;

function setSens(key) {
  sensKey = key;
  sensMul = SENS[key];
  document.getElementById('sens').textContent = key;
  ['Lo', 'Med', 'Hi'].forEach(s => {
    document.getElementById('sens' + s).classList.toggle('on', s.toUpperCase() === key);
  });
}
document.getElementById('sensLo').onclick = () => setSens('LO');
document.getElementById('sensMed').onclick = () => setSens('MED');
document.getElementById('sensHi').onclick = () => setSens('HI');

const setMissionText = (t) => { document.getElementById('mission').textContent = t; };
const mission = createMissionManager(setMissionText);

function resetAircraft() {
  state.pos.set(0, 4, 0);
  state.vel.set(0, 0, 0);
  state.pitch = state.roll = state.yaw = 0;
  state.nacelle = Math.PI / 2;
  state.collective = 0;
  state.rotorRpm = 0;
  state.fuel = 1;
  state.damage = 0;
  state.onGround = true;
  state.survivorAboard = false;
  thrInput = 0;
  failed = false;
  hoist.visible = false;
  document.getElementById('thrKnob').style.top = '54px';
}

function unlockAudio() {
  startAudio();
  document.body.removeEventListener('touchstart', unlockAudio);
  document.body.removeEventListener('click', unlockAudio);
}
document.body.addEventListener('touchstart', unlockAudio, { once: true });
document.body.addEventListener('click', unlockAudio, { once: true });

// Cyclic stick
const stick = document.getElementById('stick'), knob = document.getElementById('stick-knob');
function setStick(x, y) {
  const r = stick.getBoundingClientRect();
  stickX = THREE.MathUtils.clamp((x - r.left - 55) / 45, -1, 1);
  stickY = THREE.MathUtils.clamp((y - r.top - 55) / 45, -1, 1);
  knob.style.left = (35 + stickX * 35) + 'px';
  knob.style.top = (35 + stickY * 35) + 'px';
}
stick.addEventListener('touchstart', e => { e.preventDefault(); setStick(e.touches[0].clientX, e.touches[0].clientY); });
stick.addEventListener('touchmove', e => { e.preventDefault(); setStick(e.touches[0].clientX, e.touches[0].clientY); });
stick.addEventListener('touchend', () => { stickX = stickY = 0; knob.style.left = '35px'; knob.style.top = '35px'; });
stick.addEventListener('touchcancel', () => { stickX = stickY = 0; knob.style.left = '35px'; knob.style.top = '35px'; });

// Self-centering throttle track
const thrTrack = document.getElementById('thrTrack');
const thrKnob = document.getElementById('thrKnob');
function setThr(clientY) {
  const r = thrTrack.getBoundingClientRect();
  const mid = r.top + r.height / 2;
  const half = r.height / 2 - 16;
  thrInput = THREE.MathUtils.clamp((mid - clientY) / half, -1, 1);
  thrKnob.style.top = (54 - thrInput * 50) + 'px';
}
function centerThr() {
  thrInput = 0;
  thrKnob.style.top = '54px';
}
thrTrack.addEventListener('touchstart', e => { e.preventDefault(); setThr(e.touches[0].clientY); });
thrTrack.addEventListener('touchmove', e => { e.preventDefault(); setThr(e.touches[0].clientY); });
thrTrack.addEventListener('touchend', centerThr);
thrTrack.addEventListener('touchcancel', centerThr);

// Edge yaw paddles
function bindPad(el, on, off) {
  el.addEventListener('touchstart', e => { e.preventDefault(); on(); el.classList.add('active'); });
  el.addEventListener('touchend', e => { e.preventDefault(); off(); el.classList.remove('active'); });
  el.addEventListener('touchcancel', e => { e.preventDefault(); off(); el.classList.remove('active'); });
}
bindPad(document.getElementById('yawL'), () => { yawPadL = true; }, () => { yawPadL = false; });
bindPad(document.getElementById('yawR'), () => { yawPadR = true; }, () => { yawPadR = false; });

['btnNacUp', 'btnNacDn'].forEach(id => {
  const k = id.replace('btn', '').toLowerCase(), el = document.getElementById(id);
  el.addEventListener('touchstart', e => { e.preventDefault(); btnState[k] = true; });
  el.addEventListener('touchend', e => { e.preventDefault(); btnState[k] = false; });
  el.addEventListener('touchcancel', e => { e.preventDefault(); btnState[k] = false; });
});

document.getElementById('btnNext').addEventListener('click', () => {
  if (mission.done || failed) { resetAircraft(); mission.next(); }
});
document.getElementById('btnRestart').addEventListener('click', () => {
  resetAircraft();
  mission.restart();
});

renderer.domElement.addEventListener('touchstart', e => {
  touches = Array.from(e.touches);
  if (touches.length === 2) lastPinch = Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
});
renderer.domElement.addEventListener('touchmove', e => {
  e.preventDefault();
  touches = Array.from(e.touches);
  if (touches.length === 1 && !e.target.closest('#ui,#stick,#thrTrack,#endBtns,#opts,.yaw-pad')) {
    const dx = touches[0].clientX - (touches.prevX || touches[0].clientX);
    const dy = touches[0].clientY - (touches.prevY || touches[0].clientY);
    camOffset.x -= dx * 0.004;
    camOffset.y = THREE.MathUtils.clamp(camOffset.y - dy * 0.004, -0.45, 0.7);
    touches.prevX = touches[0].clientX;
    touches.prevY = touches[0].clientY;
  }
  if (touches.length === 2) {
    const d = Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    camDist = THREE.MathUtils.clamp(camDist + (lastPinch - d) * 0.12, 10, 55);
    lastPinch = d;
    document.getElementById('zoom').textContent = 'Zoom ' + camDist.toFixed(0);
  }
});
renderer.domElement.addEventListener('touchend', () => touches = []);
addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
addEventListener('keydown', e => { if (e.key === 'c') camMode = (camMode + 1) % 3; });

function update(dt) {
  if (failed) {
    document.getElementById('endBtns').style.display = 'block';
    return;
  }

  let cycP = stickY;
  let cycR = stickX;
  let yawIn = 0;
  if (keys.w || keys.arrowup) cycP += 1;
  if (keys.s || keys.arrowdown) cycP -= 1;
  if (keys.a || keys.arrowleft) cycR -= 1;
  if (keys.d || keys.arrowright) cycR += 1;
  if (keys.q || yawPadL) yawIn -= 1;
  if (keys.e || yawPadR) yawIn += 1;

  // Self-centering throttle → rate into collective
  if (keys.shift) thrInput = Math.min(1, thrInput + dt * 3);
  if (keys.control) thrInput = Math.max(-1, thrInput - dt * 3);
  state.collective = THREE.MathUtils.clamp(state.collective + thrInput * dt * 1.35, 0, 1);

  if (keys.z || btnState.nacup) state.nacelle = Math.min(Math.PI / 2, state.nacelle + dt * 1.0);
  if (keys.x || btnState.nacdn) state.nacelle = Math.max(0, state.nacelle - dt * 1.0);
  cycP = THREE.MathUtils.clamp(cycP, -1, 1);
  cycR = THREE.MathUtils.clamp(cycR, -1, 1);

  const hel = Math.sin(state.nacelle);
  const apl = Math.cos(state.nacelle);
  const dmgFactor = 1 - state.damage * 0.55;

  const pitchRate = (0.55 + hel * 0.45) * sensMul;
  const rollRate = (0.75 + hel * 0.35) * sensMul;
  const yawRate = (1.6 - apl * 0.9) * sensMul;

  state.pitch += cycP * pitchRate * dt;
  state.roll += cycR * rollRate * dt;
  state.yaw += yawIn * yawRate * dt;

  state.pitch = THREE.MathUtils.clamp(state.pitch, -0.7, 0.7);
  state.roll = THREE.MathUtils.clamp(state.roll, -0.85, 0.85);

  const stab = hel * 0.12;
  state.pitch *= Math.pow(0.93 - stab, dt * 60);
  state.roll *= Math.pow(0.86 - stab * 0.8, dt * 60);

  state.rotorRpm = Math.min(1, state.rotorRpm + dt * 0.7);

  if (state.collective > 0.05) {
    const burn = (0.005 + state.collective * 0.006 + apl * 0.004) * (1 + state.damage * 0.4);
    state.fuel = Math.max(0, state.fuel - dt * burn);
  }

  windTimer += dt;
  if (windTimer > 8) {
    windTimer = 0;
    wind.x = 0.4 + Math.random() * 1.6;
    wind.z = (Math.random() - 0.5) * 1.4;
  }

  let groundEffect = 0;
  if (state.pos.y < 12 && state.collective > 0.2) {
    groundEffect = (1 - state.pos.y / 12) * state.collective * hel * 8;
  }

  const thrustMag = (state.collective * 42 * state.rotorRpm + groundEffect) * dmgFactor * (state.fuel > 0 ? 1 : 0.15);

  const forward = new THREE.Vector3(
    Math.sin(state.yaw) * Math.cos(state.pitch),
    Math.sin(state.pitch),
    Math.cos(state.yaw) * Math.cos(state.pitch)
  );
  const up = new THREE.Vector3(
    Math.sin(state.roll) * Math.cos(state.yaw),
    Math.cos(state.roll),
    -Math.sin(state.roll) * Math.sin(state.yaw)
  );

  const thrustDir = new THREE.Vector3()
    .addScaledVector(up, hel)
    .addScaledVector(forward, apl)
    .normalize();

  const acc = thrustDir.multiplyScalar(thrustMag);
  acc.y -= 9.8;
  acc.addScaledVector(wind, 0.9);

  const right = new THREE.Vector3().crossVectors(forward, up).normalize();
  const sideVel = state.vel.dot(right);
  acc.addScaledVector(right, -sideVel * (2.8 + apl * 3.5));

  state.yaw += state.roll * (0.9 + apl * 1.4) * dt * 0.55;

  acc.sub(state.vel.clone().multiplyScalar(0.32 + apl * 0.22));

  state.vel.add(acc.multiplyScalar(dt));
  state.vel.multiplyScalar(0.988);
  state.pos.add(state.vel.clone().multiplyScalar(dt));

  const wasAirborne = !state.onGround;
  if (state.pos.y < 2.8) {
    const impact = -lastVy;
    state.pos.y = 2.8;
    state.vel.y = Math.max(0, state.vel.y * -0.25);
    state.onGround = true;
    if (wasAirborne && impact > 8) {
      const hit = Math.min(0.45, (impact - 8) * 0.04);
      state.damage = Math.min(1, state.damage + hit);
      if (state.damage >= 1) {
        failed = true;
        setMissionText('Aircraft destroyed\nRestart or Next Mission');
        playFail();
      }
    }
    if (state.collective < 0.25) { state.vel.x *= 0.92; state.vel.z *= 0.92; }
  } else state.onGround = false;
  lastVy = state.vel.y;

  const lightPower = (state.pos.y < 18 || state.onGround) ? 12 : 0;
  lightL.intensity = lightPower;
  lightR.intensity = lightPower;

  const distToTarget = state.pos.distanceTo(mission.target);
  const showHoist = mission.phase === 'goto' && distToTarget < 45 && state.pos.y < 14;
  hoist.visible = showHoist || state.survivorAboard;
  if (showHoist) {
    const len = Math.max(1, state.pos.y - 2);
    cable.scale.y = len;
    cable.position.y = -len / 2;
    hook.position.y = -len;
  } else if (state.survivorAboard) {
    cable.scale.y = 1;
    cable.position.y = -0.5;
    hook.position.y = -1;
  }

  if (mission.phase === 'return' && !state.survivorAboard) {
    state.survivorAboard = true;
    playPickup();
  }
  if (mission.phase === 'complete' && state.survivorAboard) {
    playSuccess();
    state.survivorAboard = false;
  }

  const dustAttr = dust.geometry.attributes.position;
  const nearGround = state.pos.y < 14 && state.collective > 0.25 && state.rotorRpm > 0.4;
  for (let i = 0; i < dustCount; i++) {
    if (nearGround && Math.random() < 0.08) {
      dustAttr.array[i * 3] = state.pos.x + (Math.random() - 0.5) * 18;
      dustAttr.array[i * 3 + 1] = 0.4 + Math.random() * 1.2;
      dustAttr.array[i * 3 + 2] = state.pos.z + (Math.random() - 0.5) * 18;
      dustVel[i].set((Math.random() - 0.5) * 6, 1 + Math.random() * 4, (Math.random() - 0.5) * 6);
    } else {
      dustAttr.array[i * 3] += dustVel[i].x * dt;
      dustAttr.array[i * 3 + 1] += dustVel[i].y * dt;
      dustAttr.array[i * 3 + 2] += dustVel[i].z * dt;
      dustVel[i].y -= 6 * dt;
      if (dustAttr.array[i * 3 + 1] < 0.2) dustAttr.array[i * 3 + 1] = -20;
    }
  }
  dustAttr.needsUpdate = true;
  dust.material.opacity = nearGround ? 0.55 : 0.05;

  const rainAttr = rain.geometry.attributes.position;
  for (let i = 0; i < rainCount; i++) {
    rainAttr.array[i * 3 + 1] -= (18 + Math.random() * 12) * dt;
    rainAttr.array[i * 3] += wind.x * 2 * dt;
    rainAttr.array[i * 3 + 2] += wind.z * 2 * dt;
    if (rainAttr.array[i * 3 + 1] < 0) {
      rainAttr.array[i * 3] = state.pos.x + (Math.random() - 0.5) * 160;
      rainAttr.array[i * 3 + 1] = 40 + Math.random() * 40;
      rainAttr.array[i * 3 + 2] = state.pos.z + (Math.random() - 0.5) * 160;
    }
  }
  rainAttr.needsUpdate = true;

  osprey.position.copy(state.pos);
  osprey.rotation.set(state.pitch, state.yaw, state.roll, 'YXZ');
  nacL.rotation.x = nacR.rotation.x = state.nacelle - Math.PI / 2;
  const spin = state.rotorRpm * 45 * dt;
  [...nacL.userData.blades, ...nacR.userData.blades].forEach(b => b.rotation.x += spin);

  mission.update(state.pos, state.onGround, state.fuel);

  const dx = mission.target.x - state.pos.x;
  const dz = mission.target.z - state.pos.z;
  const bearing = Math.atan2(dx, dz);
  const rel = bearing - state.yaw;
  document.getElementById('compass-needle').style.transform =
    `translateX(-50%) rotate(${THREE.MathUtils.radToDeg(rel)}deg)`;

  const look = state.pos.clone();
  if (camMode === 0) {
    const back = new THREE.Vector3(Math.sin(state.yaw + camOffset.x), 0.35 + camOffset.y, Math.cos(state.yaw + camOffset.x)).multiplyScalar(-camDist);
    camera.position.lerp(state.pos.clone().add(back).add(new THREE.Vector3(0, 7, 0)), 0.14);
    camera.lookAt(look.add(new THREE.Vector3(0, 1.2, 0)));
  } else if (camMode === 1) {
    camera.position.lerp(state.pos.clone().add(new THREE.Vector3(camOffset.x * 12, 32 + camDist * 0.35, 18 + camOffset.y * 10)), 0.1);
    camera.lookAt(look);
  } else {
    camera.position.lerp(state.pos.clone().add(new THREE.Vector3(9 + camOffset.x * 4, 5 + camOffset.y * 3, -7)), 0.18);
    camera.lookAt(look);
  }

  document.getElementById('alt').textContent = Math.round(state.pos.y * 3.28);
  document.getElementById('spd').textContent = Math.round(state.vel.length() * 1.94);
  document.getElementById('nac').textContent = Math.round(THREE.MathUtils.radToDeg(state.nacelle)) + '°';
  document.getElementById('mode').textContent = state.nacelle > 1.15 ? 'HELI' : state.nacelle > 0.35 ? 'CONV' : 'PLANE';
  document.getElementById('fuel').textContent = Math.round(state.fuel * 100);
  document.getElementById('dmg').textContent = Math.round(state.damage * 100);

  document.getElementById('endBtns').style.display = (mission.done || failed) ? 'block' : 'none';

  updateAudio(state.rotorRpm, state.vel.length(), state.collective);
}

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  water.material.uniforms.time.value += dt;
  update(dt);
  renderer.render(scene, camera);
}
loop();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
