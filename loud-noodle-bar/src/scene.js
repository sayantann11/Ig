// One fixed canvas. Every frame is drawn from the scroll "beat" (see main.js), so scrubbing back and forth always matches.
import * as THREE from "three";
import { makeBowl, makeBroth, makeNest, makeLift, makeEgg, makePork, makeNaruto, makeNori, makeChilli, makeSticks, scallionGeo, BROTH_Y, rnd } from "./food.js";

export const S = { beat: 0, intro: 1, mx: 0, my: 0, slurp: 0, menuSpin: 0, menuMix: [1, 0, 0], drag: 0 };
export const mobile = () => innerWidth < 820;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const C = (h) => new THREE.Color(h);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let renderer, scene, camera, root, bowl, broth, nest, lift, sticks, scal, drops, pour, steam, key;
const items = [];
const COB = C("#1f3df0"), RED = C("#f0260c"), INK = C("#1c0d16"), YOLK = C("#ffbe0b");

/* Poses of the bowl: [beat, x, y, scale, tilt, spin]. Phones get their own framing. */
const POSE_D = [
  [0, 0, -1.62, 1.12, 0.36, 0], [1, 0, -2.5, 1.1, 0.42, 0], [7, 0, -2.5, 1.1, 0.42, 0],
  [7.9, 0, 0, 1.36, 1.42, 1.2], [8.8, 0, 0, 1.4, 1.46, 3.2], [9.35, 0, 0, 3.5, 1.5, 4.6], [10, 2.55, -1.1, 1.22, 0.74, 6.28], [10.4, 2.55, -1.1, 1.22, 0.74, 6.28],
  [11, 0.95, -2.15, 1.05, 0.36, 6.28], [11.4, 0.95, -2.15, 1.05, 0.36, 6.28], [12, 0.95, 4.5, 1.0, 0.3, 6.28], [12.1, 0, -9, 1, 0.5, 6.28], [12.35, 0, -9, 1, 0.5, 6.28], [13, 0, -1.1, 1.42, 0.62, 6.05]];
const POSE_M = [
  [0, 0, -0.95, 0.74, 0.4, 0], [1, 0, -2.1, 0.78, 0.46, 0], [7, 0, -2.1, 0.78, 0.46, 0],
  [7.9, 0, 0, 0.64, 1.42, 1.2], [8.8, 0, 0, 0.66, 1.46, 3.2], [9.35, 0, 0, 3.2, 1.5, 4.6], [10, 0, 1.75, 0.62, 0.8, 6.28], [10.4, 0, 1.75, 0.62, 0.8, 6.28],
  [11, 0, -0.85, 0.66, 0.38, 6.28], [11.4, 0, -0.85, 0.66, 0.38, 6.28], [12, 0, 5, 0.7, 0.3, 6.28], [12.1, 0, -9, 0.7, 0.5, 6.28], [12.35, 0, -9, 0.7, 0.5, 6.28], [13, 0, -0.6, 0.78, 0.62, 6.05]];
function pose(b) {
  const P = mobile() ? POSE_M : POSE_D;
  let i = 0; while (i < P.length - 2 && b > P[i + 1][0]) i++;
  const A = P[i], B = P[i + 1], t = ss(A[0], B[0], b);
  return [1, 2, 3, 4, 5].map(k => mix(A[k], B[k], t));
}

/* Toppings. step = which story beat they star in, f = hero float spot (desktop), m = hero float spot (phone),
   slot = resting place in the bowl, up = resting rotation, hs = hero scale, ss = slot scale, spot = spotlight offset */
function addItem(obj, o) { obj.userData.o = { seed: rnd() * 10, spot: [0, 0, 0], ...o }; items.push(obj); root.add(obj); }

function envMap() {
  const s = new THREE.Scene(); s.background = C("#6a4a44");
  const box = (c, i, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  box("#ffffff", 7, 7, 3.4, [0, 9, 3]); box("#fff2dd", 5, 2, 8, [-9, 2, 3]); box("#ffd9e4", 4, 1.6, 8, [9, 2.5, 1]);
  box("#ffffff", 3, 9, 1.2, [0, 4, -9]); box("#ffb48a", 1.6, 16, 8, [0, -9, 0]); box("#ffffff", 2.2, 1, 5, [-4, 3, 10]);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}

// Loose bits stay out of the corners where the copy sits.
function loose() { let x, y; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; } while ((Math.abs(x) > 0.42 && y < -0.35) || y > 0.82 || (mobile() && y < -0.5)); return { fx: x, fy: y, fz: rnd() }; }

export function init(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.environment = envMap(); scene.environmentIntensity = 1.05;
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60); camera.position.z = 14;
  key = new THREE.DirectionalLight("#fff3e2", 2.5); key.position.set(-4.5, 9, 6.5); key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile() ? 1024 : 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 24 });
  const rim = new THREE.DirectionalLight("#ffc9d9", 1.5); rim.position.set(6, 3, -5);
  const fill = new THREE.DirectionalLight("#ffe9e0", 1.1); fill.position.set(1.5, -2.5, 9);
  scene.add(key, rim, fill);

  root = new THREE.Group(); scene.add(root);
  bowl = makeBowl(); broth = makeBroth(); nest = makeNest(); lift = makeLift(mobile() ? 40 : 58); sticks = makeSticks();
  lift.position.y = BROTH_Y;
  root.add(bowl, broth, nest, lift, sticks);

  const flat = (x, z, s = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + x, 0, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, z, s)));
  const egg = makeEgg(), pork = makePork(), nar = makeNaruto(), nori = makeNori(), chi = makeChilli();
  addItem(egg, { step: 2, f: [-3.75, 1.55, 1.6], m: [-1.15, 1.75, 1], slot: [-0.82, 0.1, 0.72], up: flat(0.32, -0.14, 0.5), hs: 0.72, sl: 0.44, rot: [0.25, 0.5, 0.25] });
  addItem(egg.clone(), { step: 2, f: [2.75, -0.75, 3.2], m: [1.25, -1.45, 1.6], slot: [-0.2, 0.12, 1.05], up: flat(0.42, 0.1, -0.3), hs: 0.5, sl: 0.44, rot: [-0.3, -0.5, -0.4], spot: [1.55, -0.45, -1] });
  addItem(pork, { step: 3, f: [4.15, 1.75, 0.6], m: [1.22, 2.1, 0.2], slot: [0.72, 0.12, 0.62], up: flat(0.3, 0.16, 0.4), hs: 0.82, sl: 0.6, rot: [0.15, -0.55, 0.2] });
  addItem(pork.clone(), { step: 3, f: [-5.3, -1.3, -0.5], m: [-1.75, -1.35, 0], slot: [1.02, 0.2, 0.0], up: flat(0.12, 0.3, 1.6), hs: 0.6, sl: 0.6, rot: [0.5, 0.6, 1], spot: [1.5, -0.55, -1.2] });
  addItem(pork.clone(), { step: 3, f: [1.9, 3.55, -2.5], m: [0.6, 3.6, -2], slot: [0.92, 0.28, -0.6], up: flat(-0.12, 0.34, 2.9), hs: 0.5, sl: 0.56, rot: [-0.6, 0.3, 2], spot: [-1.5, 0.5, -1.4] });
  addItem(nar, { on: [0, 1, 0], step: 2, f: [-2.35, -0.55, 3.4], m: [-1.1, -0.35, 2.4], slot: [0.2, 0.22, 0.32], up: flat(0.24, -0.1, 0.2), hs: 0.5, sl: 0.36, rot: [-0.2, 0.55, 0.1], spot: [-1.75, -0.7, -0.6] });
  addItem(nar.clone(), { on: [0, 1, 0], step: 2, f: [4.9, -1.15, -0.4], m: [1.65, 0.35, -1], slot: [-0.32, 0.2, -0.05], up: flat(0.1, 0.2, 1.2), hs: 0.48, sl: 0.36, rot: [0.5, -0.5, 0.7], spot: [1.7, 1.0, -2] });
  addItem(nori, { on: [1, 0, 0], step: 4, f: [-4.9, 2.7, -2.2], m: [-1.5, 3.3, -1.6], slot: [-0.72, 0.72, -1.05], up: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.22, 0.42, 0.16)), hs: 0.75, sl: 0.74, rot: [0.4, 0.5, 0.5] });
  addItem(nori.clone(), { on: [1, 0, 0], step: 4, f: [5.2, 3.3, -3], m: [1.9, 1.2, -3], slot: [-0.2, 0.78, -1.28], up: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0.12, -0.06)), hs: 0.6, sl: 0.74, rot: [-0.4, -0.4, -0.6], spot: [1.45, 0.2, -1.6] });
  addItem(chi, { on: [0, 0, 1], step: 5, f: [3.05, 0.65, 2.6], m: [1.05, 0.95, 1.8], slot: [0.05, 0.46, -0.28], up: flat(0.15, -0.1, 0.5), hs: 0.52, sl: 0.42, rot: [0.2, 0.3, -0.5] });
  addItem(chi.clone(), { on: [0, 0, 1], step: 5, f: [-3.2, 3.05, -0.6], m: [-0.75, 2.85, -0.4], slot: [0.3, 0.42, 0.02], up: flat(0.1, 0.2, 2.5), hs: 0.42, sl: 0.4, rot: [0.4, -0.4, 1.9], spot: [1.5, 0.7, -1.2] });

  const NS = 70;
  scal = new THREE.InstancedMesh(scallionGeo(), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.35, clearcoat: 0.6, side: THREE.DoubleSide }), NS);
  scal.castShadow = true; scal.frustumCulled = false;
  scal.userData.d = Array.from({ length: NS }, () => { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.5; return { x: -0.05 + Math.cos(a) * r * 1.3, z: -0.42 + Math.sin(a) * r * 0.8, h: 0.2 + rnd() * 0.2, a: rnd() * 6, b: rnd() * 6, s: 0.5 + rnd() * 0.5, ...loose(), p: rnd() * 6 }; });
  root.add(scal);
  const ND = 64;
  drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ color: "#ff9a1f", roughness: 0.02, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: 0.82, emissive: "#ff5a00", emissiveIntensity: 0.1, envMapIntensity: 1.5 }), ND);
  drops.frustumCulled = false;
  drops.userData.d = Array.from({ length: ND }, () => ({ a: rnd() * 6.283, v: 0.5 + rnd(), u: 0.5 + rnd(), s: 0.02 + Math.pow(rnd(), 3) * 0.1, ...loose(), p: rnd() * 6 }));
  root.add(drops);

  const pm = broth.material.clone(); pm.map = null; pm.normalMap = null;
  pm.onBeforeCompile = s => {
    s.uniforms.uT = broth.userData.uT;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uT;").replace("#include <begin_vertex>", "vec3 transformed=position; float w=.82+.2*sin(position.y*3.+uT*9.)+.1*sin(position.y*7.+uT*14.); transformed.xz*=w*(1.+.9*smoothstep(-3.2,-4.,position.y)); transformed.x+=.04*sin(position.y*2.+uT*6.);");
  };
  pour = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 8, 40, 90, true), pm); pour.castShadow = true; root.add(pour);

  steam = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 5), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: broth.userData.uT, uA: { value: 0 } },
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;uniform float uT,uA;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 p=v;p.x+=.1*sin(v.y*5.+uT*.8)*v.y;float f=n(vec2(p.x*5.,p.y*2.6-uT*.55))*.6+n(vec2(p.x*10.,p.y*5.-uT*.9))*.4;
      float m=smoothstep(0.,.3,p.x)*smoothstep(1.,.7,p.x)*smoothstep(0.,.2,v.y)*smoothstep(1.,.35,v.y);
      gl_FragColor=vec4(1.,.97,.92,smoothstep(.42,.85,f)*m*uA);}` }));
  steam.position.set(0, 1.9, 0.4); root.add(steam);
  resize();
}

export function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.75 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}

const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), rootQ = new THREE.Quaternion(), M = new THREE.Matrix4(), D = new THREE.Object3D();
const w = V(), l = V(), glaze = new THREE.Color(), mark = new THREE.Color(), soup = new THREE.Color();
const SOUP = [C("#b5560f"), C("#e58f2a"), C("#e02c08")], GL = [COB, RED, INK];
const DROP_AT = 0.72;      // when, inside a story beat, a topping hits the soup
export const splashAt = (i) => 1 + i + DROP_AT;

export function render(time) {
  const b = S.beat, m = mobile(), I = S.intro;
  const [px, py, sc, tilt, spin] = pose(b);
  const hero = 1 - ss(0.1, 0.75, b), foot = ss(12.2, 12.9, b), slurpB = ss(10.45, 10.95, b) * (1 - ss(11.35, 11.8, b));
  const menuB = ss(9.6, 10, b) * (1 - ss(10.4, 10.9, b));
  broth.userData.uT.value = lift.userData.U.uT.value = time;

  const shake = S.slurp > 0.6 ? (S.slurp - 0.6) * 0.16 : 0;
  root.position.set(px + Math.sin(time * 61) * shake, py + Math.sin(time * 0.9) * 0.05 + Math.cos(time * 53) * shake - (1 - I) * 1.4, 0);
  root.scale.setScalar(sc);
  root.rotation.set(tilt + S.my * 0.07, spin + S.mx * 0.22 + S.menuSpin * menuB + Math.sin(time * 0.35) * 0.06 + (1 - I) * -1.6, Math.sin(time * 0.7) * 0.018 - S.mx * 0.03);
  root.updateMatrixWorld(true); rootQ.copy(root.quaternion).invert();

  /* colours */
  const red = Math.max(ss(2.72, 2.92, b) * (1 - ss(3.72, 3.92, b)), 0);
  glaze.copy(COB).lerp(RED, red).lerp(RED, slurpB);
  const mm = S.menuMix;
  if (menuB > 0) { const g = new THREE.Color(0, 0, 0); GL.forEach((c, i) => { g.r += c.r * mm[i]; g.g += c.g * mm[i]; g.b += c.b * mm[i]; }); glaze.lerp(g, menuB); }
  soup.set("#d9761c");
  if (menuB > 0) { const g = new THREE.Color(0, 0, 0); SOUP.forEach((c, i) => { g.r += c.r * mm[i]; g.g += c.g * mm[i]; g.b += c.b * mm[i]; }); soup.lerp(g, menuB); }
  soup.lerp(SOUP[2], ss(6.7, 6.95, b) * (1 - ss(9.3, 9.9, b)) * 0.75);
  bowl.userData.U.uGlaze.value.copy(glaze); bowl.userData.U.uMark.value.copy(mark.set("#fff1da"));
  broth.material.color.copy(soup); drops.material.color.copy(soup).lerp(YOLK, 0.35);

  /* broth: full in the hero, drained for the story, poured back in step 0, empty again in the footer */
  const level = clamp(Math.max(1 - ss(0.25, 0.8, b), ss(1.2, 1.85, b)) - foot);
  const by = mix(-0.97, BROTH_Y, level);
  broth.position.y = by; broth.visible = level > 0.02;
  const br = mix(0.72, 1.675, Math.pow(level, 0.62)); broth.scale.set(br, 1, br);
  const pr = ss(1.02, 1.2, b), pe = ss(1.72, 1.92, b);
  pour.visible = pr > 0 && pe < 1; pour.material.color.copy(soup);
  pour.position.y = by + 4 + (1 - pr) * 8; pour.scale.set(1 - pe * 0.9, 1, 1 - pe * 0.9);
  broth.userData.uRip.value = pr * (1 - pe) + S.slurp * 0.8;

  /* noodles */
  const nIn = ss(2.05, 2.72, b), nestOn = Math.max(1 - ss(0.2, 0.6, b), b > 2 ? 1 : 0) * (1 - foot);
  nest.visible = nestOn > 0.01 && (b < 1 || b > 2);
  nest.position.y = BROTH_Y + 0.02 + (b > 1 && b < 3 ? (1 - nIn) * 5.2 : 0) - (b < 1 ? ss(0.2, 0.6, b) * 0.6 : 0) - foot * 0.8;
  nest.rotation.y = b > 1 && b < 3 ? (1 - nIn) * 3 : 0;
  nest.scale.set(1, b > 1 && b < 3 ? mix(2.2, 1, ss(2.5, 2.8, b)) : 1, 1);

  const LU = lift.userData.U;
  const gone = ss(0.08, 0.72, b), topY = m ? 4.05 : 3.35;
  const hang = Math.max(hero, slurpB);
  const base = slurpB > 0 ? (m ? 3.5 : 3.45) : topY;
  lift.visible = hang > 0.01;
  LU.uTop.value = slurpB > 0 ? mix(0.2, base, slurpB) : mix(0.3, base, I) + gone * 3.4;
  LU.uPull.value = slurpB > 0 ? S.slurp : gone * 0.92;
  LU.uSway.value = 1 + S.slurp * 1.6; LU.uTwist.value = 1 + (1 - I) * 2 + S.slurp * 2;
  const liftOff = slurpB > 0 ? S.slurp * 1.2 : 0;
  lift.position.y = BROTH_Y + liftOff;

  sticks.visible = hang > 0.01 || foot > 0.01;
  if (foot > 0.01) {
    sticks.position.set(-1.9, 0.2, 0.35); sticks.rotation.set(0, 0.16, -Math.PI / 2 + 0.02); sticks.scale.setScalar(0.86);
    sticks.position.x -= (1 - foot) * 5;
  } else {
    sticks.position.set(0, lift.position.y + LU.uTop.value + 0.02, 0); sticks.rotation.set(0.34, 0, -1.3); sticks.scale.setScalar(1);
  }

  /* toppings: hero float -> spotlight -> splash into the bowl */
  for (const it of items) {
    const o = it.userData.o, t = b - 1 - o.step, main = o.spot[0] === 0 && o.spot[2] === 0;
    const bob = Math.sin(time * 0.8 + o.seed) * 0.12, F = m ? o.m : o.f;
    const inn = ss(-0.3, 0.12, t), drop = clamp((t - 0.5) / (DROP_AT - 0.5)), d2 = drop * drop;
    const out = ss(0.05, 0.7, b);
    it.visible = true;
    if (t < -0.3) {                                              // floating around the hero, then drifting off
      const boom = mix(0.12, 1, I) * (1 + out * 1.7);
      w.set(F[0] * boom - S.mx * F[2] * 0.12, (F[1] + 0.3) * boom - 0.3 + bob + S.my * F[2] * 0.08, F[2] * (1 + out * 0.5));
      e.set(o.rot[0] + Math.sin(time * 0.5 + o.seed) * 0.25 + out * 2 + (1 - I) * 4, o.rot[1] + Math.cos(time * 0.42 + o.seed) * 0.3 + (1 - I) * 3, o.rot[2] + Math.sin(time * 0.3 + o.seed) * 0.15);
      q.setFromEuler(e);
      it.visible = b < 0.9;
      it.scale.setScalar(o.hs * (m ? 0.62 : 1) * mix(0.3, 1, I) / sc);
      it.position.copy(root.worldToLocal(w)); it.quaternion.copy(rootQ).multiply(q);
      continue;
    }
    const k = m ? 0.62 : 1, big = (main ? 1.5 : 0.74) * k;
    const side = o.spot[0] >= 0 ? 1 : -1;
    w.set(o.spot[0] * (m ? 0.72 : 1.55) + (1 - inn) * side * 9, (m ? 0.35 : 0.95) + o.spot[1] * k + bob * 0.7 + (1 - inn) * -1.5, 2 + o.spot[2]);
    l.set(...o.slot); l.y += BROTH_Y + 0.12;
    const on = o.on ? 1 - menuB * (1 - clamp(o.on[0] * mm[0] + o.on[1] * mm[1] + o.on[2] * mm[2])) : 1;
    const from = root.worldToLocal(w);
    it.position.lerpVectors(from, l, ss(0, 1, drop)); it.position.y = mix(from.y, l.y, d2) + Math.sin(drop * Math.PI) * 0.7;
    const post = clamp((t - DROP_AT) / 0.16); it.position.y -= Math.sin(post * Math.PI) * 0.16;   // bob in the soup
    e.set(o.rot[0] * 0.5 + S.my * 0.2, (1 - inn) * 5 * side + (t - 0.1) * 1.5 + S.mx * 0.4 + (main ? -0.35 : 0.2), o.rot[2] * 0.5);
    q.setFromEuler(e); q2.copy(rootQ).multiply(q); it.quaternion.slerpQuaternions(q2, o.up, ss(0.1, 0.95, drop));
    it.scale.setScalar(Math.max(0.001, mix(big / sc, o.sl, ss(0, 0.9, drop)) * on));
    if (foot > 0.01) it.visible = false;
    if (slurpB > 0 && o.slot[2] < 0.5) it.position.y -= 0.05;
  }

  /* spring onion: loose in the hero, sprinkled with the chilli */
  const sp = ss(5.9, 6.75, b);
  scal.visible = (b < 0.95 || b > 5.85) && foot < 0.01;
  scal.userData.d.forEach((d, i) => {
    if (b < 1) {
      const out = ss(0.05, 0.75, b), R = mix(0.1, 1, I) * (1 + out * 1.5);
      w.set(d.fx * (m ? 2.1 : 6.2) * R, d.fy * 3.6 * R + 0.5 + Math.sin(time * 0.6 + d.p) * 0.12, mix(-3, 4, d.fz));
      D.position.copy(root.worldToLocal(w)); D.rotation.set(d.a + time * 0.2, d.b + time * 0.16, 0); D.scale.setScalar(d.s * (m ? 0.62 : 0.85));
      if (i > 34) D.scale.setScalar(0);
    } else {
      const t = clamp(sp * 1.6 - (i / NSC) * 0.6), y = BROTH_Y + 0.16 + d.h * 0.8;
      D.position.set(d.x * mix(2.2, 1, t), mix(y + 6, y, t * t), d.z); D.rotation.set(d.a * (1 - t) * 3 + d.a * 0.25, d.b, d.a * 0.12); D.scale.setScalar(d.s * 0.62);
    }
    D.updateMatrix(); scal.setMatrixAt(i, D.matrix);
  });
  scal.instanceMatrix.needsUpdate = true;

  /* soup droplets: hero mist, then a crown splash every time something lands */
  let sT = -1, sp2 = 1;
  for (let i = 1; i < 6; i++) { const t = (b - splashAt(i)) / 0.3; if (t > 0 && t < 1) sT = t; }
  if (S.slurp > 0.15) { sT = (time * 1.4) % 1; sp2 = S.slurp; }
  drops.visible = b < 0.95 || sT >= 0;
  if (drops.visible) {
    drops.userData.d.forEach((d, i) => {
      if (b < 0.95) {
        const out = ss(0.05, 0.75, b), R = mix(0.05, 1, I) * (1 + out * 2);
        w.set(d.fx * (m ? 2 : 5) * R, d.fy * 3.2 * R + 0.3 + Math.sin(time * 0.7 + d.p) * 0.14, mix(-2, 4, d.fz));
        D.position.copy(root.worldToLocal(w)); D.scale.setScalar(d.s * 1.1 * (m ? 0.7 : 1));
      } else {
        const t = S.slurp > 0.15 ? (sT + d.p) % 1 : sT, r = 0.35 + d.v * 1.7 * t * sp2;
        D.position.set(Math.cos(d.a) * r, BROTH_Y + (d.u * 4.4 * t - 5.4 * t * t) * sp2, Math.sin(d.a) * r);
        D.scale.setScalar(d.s * 1.1 * (1 - t * t) * sp2);
      }
      D.rotation.set(0, 0, 0); D.updateMatrix(); drops.setMatrixAt(i, D.matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
  }

  steam.material.uniforms.uA.value = 0.5 * Math.max(slurpB * 0.45, hero * I * 0.8, ss(6.9, 7.1, b) * (1 - ss(7.2, 7.5, b)));
  steam.visible = steam.material.uniforms.uA.value > 0.01;
  steam.quaternion.copy(rootQ);
  const off = b > 11.95 && b < 12.4;
  canvasHidden(off);
  if (!off) renderer.render(scene, camera);
}
const NSC = 70;
let hid = null;
function canvasHidden(h) { if (h !== hid) { hid = h; renderer.domElement.style.visibility = h ? "hidden" : "visible"; } }
