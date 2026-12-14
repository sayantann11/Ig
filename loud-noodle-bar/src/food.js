// Everything edible (and the crockery), modelled in code. No downloaded models or images.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
// Small seeded random so every visit looks the same.
let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rr = (a, b) => a + (b - a) * rnd();

export function canvasTex(w, h, draw, { srgb = true, repeat = false } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const gloss = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.18, envMapIntensity: 1, ...o });

// Tube whose radius changes along its length.
export function taperTube(curve, segs, radial, rFn) {
  const g = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    curve.getPointAt(i / segs, c);
    const r = rFn(i / segs);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/* ---------- bowl ---------- */
export const BROTH_Y = -0.3;
function profile(pts, n) {
  return new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal").getSpacedPoints(n).map(p => new THREE.Vector2(Math.max(0.0001, p.x), p.y));
}
export function makeBowl() {
  const g = new THREE.Group();
  // The mask holds the sound-wave bars; colours are uniforms so the glaze can change live.
  const mask = canvasTex(4096, 512, (x, w, h) => {
    x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
    x.fillStyle = "#fff";
    const n = 96, s = w / n;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU;
      const amp = 0.2 + 0.8 * Math.abs(Math.sin(a * 3) * 0.55 + Math.sin(a * 7 + 1) * 0.3 + Math.sin(a * 16) * 0.28);
      const bh = 30 + amp * 118;
      x.beginPath(); x.roundRect(i * s + s * 0.24, h * 0.27 - bh / 2, s * 0.52, bh, s * 0.26); x.fill();
    }
    x.fillRect(0, h * 0.055, w, 12);
    x.fillRect(0, h * 0.5, w, 9);
  }, { srgb: false });
  mask.wrapS = THREE.RepeatWrapping;
  const U = { uGlaze: { value: new THREE.Color("#1f3df0") }, uMark: { value: new THREE.Color("#fff1da") } };
  const outer = gloss({ color: "#fff", map: mask, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 });
  outer.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uGlaze, uMark;")
      .replace("#include <map_fragment>", "diffuseColor.rgb = mix(uGlaze, uMark, texture2D(map, vMapUv).r);");
  };
  const o = new THREE.LatheGeometry(profile([[0.001, -1.2], [0.66, -1.2], [0.7, -1.3], [0.8, -1.3], [0.82, -1.12], [1.12, -0.98], [1.5, -0.66], [1.8, -0.26], [1.97, 0.02]], 90), 160);
  const om = new THREE.Mesh(o, outer);
  const lipMat = gloss({ color: "#fff1da", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide });
  const i = new THREE.LatheGeometry(profile([[1.97, 0.02], [1.975, 0.055], [1.945, 0.08], [1.905, 0.06], [1.86, -0.02], [1.7, -0.28], [1.38, -0.66], [0.9, -0.93], [0.001, -1.0]], 80), 160);
  const im = new THREE.Mesh(i, lipMat);
  om.castShadow = im.receiveShadow = om.receiveShadow = true; im.castShadow = true;
  g.add(om, im);
  g.userData.U = U;
  return g;
}

/* ---------- broth ---------- */
export function makeBroth() {
  const map = canvasTex(1024, 1024, (x, w) => {
    const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "#9a9a9a"); gr.addColorStop(0.7, "#b9b9b9"); gr.addColorStop(0.93, "#efefef"); gr.addColorStop(1, "#ffffff");
    x.fillStyle = gr; x.fillRect(0, 0, w, w);
    for (let k = 0; k < 420; k++) {              // oil droplets
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * w * 0.48, r = Math.pow(rnd(), 3) * 34 + 3;
      const px = w / 2 + Math.cos(a) * d, py = w / 2 + Math.sin(a) * d;
      const q = x.createRadialGradient(px, py, r * 0.5, px, py, r);
      q.addColorStop(0, "rgba(255,255,255,.20)"); q.addColorStop(0.8, "rgba(255,255,255,.34)"); q.addColorStop(0.94, "rgba(255,255,255,.85)"); q.addColorStop(1, "rgba(60,60,60,.28)");
      x.fillStyle = q; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
    }
  });
  const mat = new THREE.MeshPhysicalMaterial({ color: "#d9761c", map, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 });
  const uT = { value: 0 }, uRip = { value: 0 };
  mat.onBeforeCompile = s => {
    s.uniforms.uT = uT; s.uniforms.uRip = uRip;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position.xz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vP; uniform float uT,uRip;")
      .replace("#include <normal_fragment_maps>", `
        float rr=length(vP);
        vec2 gw=vec2(cos(vP.x*5.+uT*1.3)+cos(vP.y*7.-uT+vP.x*3.),sin(vP.y*6.+uT*1.1)+cos(vP.x*8.+uT*.7))*.022;
        gw+=normalize(vP+.0001)*cos(rr*16.-uT*9.)*uRip*.3*exp(-rr*.8);
        normal=normalize(normal+(viewMatrix*vec4(gw.x,0.,gw.y,0.)).xyz);`)
      .replace("#include <clearcoat_normal_fragment_begin>", "#include <clearcoat_normal_fragment_begin>\nclearcoatNormal=normal;");
  };
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 128).rotateX(-Math.PI / 2), mat);
  m.receiveShadow = true;
  m.userData = { uT, uRip };
  return m;
}

/* ---------- noodles ---------- */
export const noodleMat = () => gloss({ color: "#ffd35c", roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.22, sheen: 0.4, sheenColor: new THREE.Color("#fff0b8") });

export function makeNest(n = 84) {
  const geos = [];
  for (let k = 0; k < n; k++) {
    const b = k % 4, dir = [0.35, 1.5, 2.55, -0.5][b] + rr(-0.16, 0.16);
    const off = rr(-1.2, 1.2), amp = rr(0.1, 0.26), ph = rr(0, 0.9) + b * 1.7, hi = rr(0.02, 0.17) + (1 - Math.abs(off)) * 0.1;
    const half = Math.sqrt(Math.max(0.1, 1.5 * 1.5 - off * off)) * rr(0.8, 1);
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12 * 2 - 1, u = t * half, v = off + Math.sin(t * 4.2 + ph) * amp;
      const y = hi * (1 - Math.pow(Math.abs(t), 3)) - Math.pow(Math.abs(t), 6) * 0.13 + Math.sin(t * 5 + ph * 2) * 0.03;
      pts.push(new THREE.Vector3(Math.cos(dir) * u - Math.sin(dir) * v, y, Math.sin(dir) * u + Math.cos(dir) * v));
    }
    geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, 0.043, 7));
  }
  const m = new THREE.Mesh(mergeGeometries(geos), noodleMat());
  m.castShadow = m.receiveShadow = true;
  return m;
}

// The lifted strands: every vertex is placed in the vertex shader, so the pull, twist and sway are free.
export function makeLift(n = 54, segs = 84) {
  const RAD = 7, pos = [], aP = [], aS = [], idx = [];
  for (let k = 0; k < n; k++) {
    const s = [rnd(), Math.sqrt(rnd()), (k + 0.5) / n, rnd()], base = pos.length / 3;
    for (let i = 0; i <= segs; i++) for (let j = 0; j <= RAD; j++) { pos.push(0, 0, 0); aP.push(i / segs, j / RAD * TAU); aS.push(...s); }
    for (let i = 0; i < segs; i++) for (let j = 0; j < RAD; j++) { const a = base + i * (RAD + 1) + j, b = a + RAD + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g.setAttribute("aP", new THREE.Float32BufferAttribute(aP, 2));
  g.setAttribute("aS", new THREE.Float32BufferAttribute(aS, 4));
  g.setIndex(idx);
  const U = { uT: { value: 0 }, uTop: { value: 3 }, uPull: { value: 0 }, uTwist: { value: 1 }, uSway: { value: 1 }, uThick: { value: 1 } };
  const head = `
    attribute vec2 aP; attribute vec4 aS;
    uniform float uT,uTop,uPull,uTwist,uSway,uThick;
    vec3 strand(float s){
      float cut=.68; vec3 p;
      vec3 top=vec3((aS.z-.5)*1.02, uTop+(aS.z-.5)*.24, (aS.y-.5)*.1);
      if(s<cut){
        float k=s/cut;
        float e=smoothstep(0.,.8,k);
        float a=aS.x*6.2831+uTwist*(1.-k)*2.3+sin(uT*.6)*.12;
        float r=(.2+aS.y*.78)*(1.-.45*k);
        vec3 b=vec3(cos(a)*r,0.,sin(a)*r);
        p=mix(b,top,e*e*(1.4-.4*e));
        p.y=mix(-.5+uPull*uTop*.96,uTop+(aS.z-.5)*.24,k);
        float mid=sin(k*3.14159);
        p.x+=sin(p.y*2.1+aS.w*5.+uT*1.5)*.085*mid*uSway;
        p.z+=cos(p.y*1.8+aS.x*6.+uT*1.2)*.085*mid*uSway;
      } else {
        float q=(s-cut)/(1.-cut);
        float L=mix(.5,1.9,aS.w)*(1.-uPull*.55);
        float bend=min(q*6.,1.);
        float an=bend*3.14159;
        p=top+vec3(0.,sin(an)*.13,(1.-cos(an))*.13*(aS.x>.4?1.:-1.));
        float d=max(q-1./6.,0.)*1.2;
        p.y-=d*L;
        p.x+=sin(d*4.+aS.x*6.+uT*1.7)*.09*d*uSway;
        p.z+=(aS.x>.4?1.:-1.)*sin(d*3.)*.07;
      }
      return p;
    }`;
  const body = `
    vec3 c0=strand(aP.x), c1=strand(min(aP.x+.006,1.)), c2=strand(max(aP.x-.006,0.));
    vec3 tg=normalize(c1-c2+vec3(0.,.00001,0.));
    vec3 n1=normalize(cross(tg,vec3(.31,.11,.94))), n2=cross(tg,n1);
    vec3 nn=cos(aP.y)*n1+sin(aP.y)*n2;`;
  const inject = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + head)
      .replace("#include <begin_vertex>", "vec3 transformed = c0 + nn*.043*uThick;");
    s.vertexShader = s.vertexShader.includes("#include <beginnormal_vertex>") && !s.isDepth
      ? s.vertexShader.replace("#include <beginnormal_vertex>", body + "\nvec3 objectNormal = nn;")
      : s.vertexShader.replace("void main() {", "void main() {\n" + body);
  };
  const mat = noodleMat(); mat.onBeforeCompile = inject;
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = s => { s.isDepth = true; inject(s); s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", ""); };
  const m = new THREE.Mesh(g, mat);
  m.customDepthMaterial = depth; m.frustumCulled = false; m.castShadow = m.receiveShadow = true;
  m.userData.U = U;
  return m;
}

/* ---------- toppings (all built facing +Z, about 1 unit in radius) ---------- */
const eggWarp = (x, y) => [x * (0.86 - 0.13 * y), y * 1.08];
export function makeEgg() {
  const g = new THREE.Group();
  const dome = new THREE.SphereGeometry(1, 64, 32, 0, TAU, 0, Math.PI / 2).rotateX(-Math.PI / 2);
  const p = dome.attributes.position;
  for (let i = 0; i < p.count; i++) { const [a, b] = eggWarp(p.getX(i), p.getY(i)); p.setXYZ(i, a, b, p.getZ(i) * 0.86); }
  dome.computeVertexNormals();
  const back = new THREE.Mesh(dome, gloss({ color: "#eec08a", roughness: 0.3 }));
  // Cut face: a shallow dish so it catches a soft highlight at the rim
  const face = new THREE.RingGeometry(0.0001, 1, 72, 24), f = face.attributes.position;
  for (let i = 0; i < f.count; i++) { const x = f.getX(i), y = f.getY(i), r = Math.hypot(x, y), [a, b] = eggWarp(x, y); f.setXYZ(i, a, b, r > 0.9 ? -Math.pow((r - 0.9) * 10, 2) * 0.05 : 0); }
  face.computeVertexNormals();
  const white = new THREE.Mesh(face, gloss({ color: "#fff6e6", roughness: 0.28, sheen: 1, sheenColor: new THREE.Color("#ffe9c9"), side: THREE.DoubleSide }));
  const yt = canvasTex(512, 512, (x, w) => {
    const q = x.createRadialGradient(w * 0.5, w * 0.52, 10, w / 2, w / 2, w / 2);
    q.addColorStop(0, "#f25a00"); q.addColorStop(0.55, "#ff7a00"); q.addColorStop(0.86, "#ffa412"); q.addColorStop(1, "#ffcf54");
    x.fillStyle = q; x.fillRect(0, 0, w, w);
  });
  const yg = new THREE.SphereGeometry(0.58, 48, 24, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), y = yg.attributes.position, uv = yg.attributes.uv;
  for (let i = 0; i < y.count; i++) { uv.setXY(i, y.getX(i) / 1.16 + 0.5, y.getY(i) / 1.16 + 0.5); y.setXYZ(i, y.getX(i), y.getY(i) - 0.1, y.getZ(i) * 0.2); }
  yg.computeVertexNormals();
  const yolk = new THREE.Mesh(yg, new THREE.MeshPhysicalMaterial({ map: yt, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#ff6a00", emissiveIntensity: 0.16 }));
  g.add(back, white, yolk);
  return shadow(g);
}

function coin(outline, depth, faceTex, sideMat, bevel = 0.05, faceOpt = {}) {
  const s = new THREE.Shape(outline);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 12 });
  geo.translate(0, 0, -depth / 2);
  faceTex.wrapS = faceTex.wrapT = THREE.ClampToEdgeWrapping;
  faceTex.repeat.set(0.46, 0.46); faceTex.offset.set(0.5, 0.5);
  return shadow(new THREE.Mesh(geo, [gloss({ map: faceTex, ...faceOpt }), sideMat]));
}
export function makePork() {
  const tex = canvasTex(1024, 1024, (x, w) => {
    const c = w / 2;
    x.fillStyle = "#cf8465"; x.fillRect(0, 0, w, w);
    x.lineCap = "round";
    const spiral = (t, j) => { const a = t * TAU * 2.35 + 0.6, r = 40 + t * 430 + j; return [c + Math.cos(a) * r * 1.02, c + Math.sin(a) * r * 0.97]; };
    for (let k = 0; k < 2600; k++) {        // muscle fibres follow the roll
      const t = rnd(), j = rr(-70, 70), [a, b] = spiral(t, j), [d, e] = spiral(Math.min(1.05, t + rr(0.008, 0.03)), j + rr(-5, 5));
      x.strokeStyle = ["rgba(150,70,48,.28)", "rgba(240,180,150,.3)", "rgba(186,98,74,.32)", "rgba(255,214,186,.2)"][k % 4];
      x.lineWidth = rr(2, 8); x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke();
    }
    for (const [off, wd, col] of [[0, 46, "#ffe7cb"], [38, 15, "#ffe1c2"], [-40, 11, "#fbd5b3"]]) {
      x.strokeStyle = col;
      for (let i = 0; i < 260; i++) {
        const t = i / 260, [a, b] = spiral(t, off + Math.sin(t * 40) * 9), [d, e] = spiral(t + 1 / 200, off + Math.sin(t * 40 + 0.2) * 9);
        x.lineWidth = wd * (0.55 + 0.45 * Math.sin(t * 27 + off)) * (0.6 + t * 0.6); x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke();
      }
    }
    const q = x.createRadialGradient(c, c, w * 0.36, c, c, w * 0.49);
    q.addColorStop(0, "rgba(120,44,16,0)"); q.addColorStop(0.55, "rgba(140,56,20,.55)"); q.addColorStop(1, "rgba(62,20,8,1)");
    x.fillStyle = q; x.fillRect(0, 0, w, w);
  });
  const pts = []; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, r = 1 + Math.sin(a * 3 + 1) * 0.035 + Math.sin(a * 5) * 0.025; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * 0.95)); }
  return coin(pts, 0.1, tex, gloss({ color: "#6b2a12", roughness: 0.3 }), 0.05, { roughness: 0.3 });
}
export function makeNaruto() {
  const tex = canvasTex(1024, 1024, (x, w) => {
    x.fillStyle = "#fffaf2"; x.fillRect(0, 0, w, w);
    x.strokeStyle = "#ff3f86"; x.lineCap = "round"; x.lineJoin = "round"; x.lineWidth = 62; x.beginPath();
    for (let i = 0; i <= 240; i++) { const t = i / 240, a = t * TAU * 2.1, r = 14 + t * 320; x.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); }
    x.stroke();
  });
  const pts = []; for (let i = 0; i < 240; i++) { const a = i / 240 * TAU, r = 0.95 + 0.085 * Math.pow(Math.abs(Math.cos(a * 7)), 0.7); pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
  return coin(pts, 0.3, tex, gloss({ color: "#fffaf2", roughness: 0.4 }), 0.06, { roughness: 0.4, clearcoat: 0.5 });
}
export function makeNori() {
  const draw = (bg, a, b) => (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 5200; k++) { x.strokeStyle = k % 2 ? a : b; x.lineWidth = rr(0.6, 3); const p = rnd() * w, q = rnd() * h, t = rr(-0.5, 0.5) + (k % 5 ? 0 : 1.5), l = rr(8, 46); x.beginPath(); x.moveTo(p, q); x.quadraticCurveTo(p + l * 0.5, q + rr(-8, 8), p + Math.cos(t) * l, q + Math.sin(t) * l); x.stroke(); }
  };
  const map = canvasTex(1024, 1024, draw("#12291c", "rgba(52,98,58,.35)", "rgba(4,14,9,.5)"));
  const bump = canvasTex(1024, 1024, draw("#777", "rgba(255,255,255,.25)", "rgba(0,0,0,.3)"), { srgb: false });
  const geo = new THREE.BoxGeometry(1.5, 2, 0.022, 30, 40, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + Math.sin(x * 1.5 + 0.5) * 0.16 + Math.cos(y * 1.7) * 0.1 + Math.sin(x * 5 + y * 4) * 0.018); p.setX(i, x + Math.sin(y * 9) * 0.012); }
  geo.computeVertexNormals();
  return shadow(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, sheen: 0.6, sheenColor: new THREE.Color("#5fae6a") })));
}
export function makeChilli() {
  const g = new THREE.Group();
  const V = (a) => new THREE.CatmullRomCurve3(a.map(p => new THREE.Vector3(...p)));
  const body = taperTube(V([[-0.95, 0.42, 0], [-0.45, 0.3, 0.05], [0.15, 0.02, 0.08], [0.62, -0.1, 0], [1.05, 0.1, -0.06]]), 70, 24, t => 0.005 + 0.235 * Math.pow(Math.min(1, t * 9), 0.45) * Math.pow(1 - t, 0.62) * (1 + 0.06 * Math.sin(t * 22)));
  const stem = taperTube(V([[-0.9, 0.41, 0], [-1.08, 0.46, 0], [-1.24, 0.62, 0.02]]), 20, 12, t => 0.085 - t * 0.04);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 16).scale(0.5, 1, 1), gloss({ color: "#3f8f2c" }));
  cap.position.set(-0.93, 0.415, 0); cap.rotation.z = -0.25;
  g.add(new THREE.Mesh(body, gloss({ color: "#e0140a", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04 })), new THREE.Mesh(stem, gloss({ color: "#4c9b34" })), cap);
  return shadow(g);
}
export function scallionGeo() {
  const g = new THREE.LatheGeometry([[0.1, -0.07], [0.155, -0.08], [0.2, -0.06], [0.205, 0.05], [0.16, 0.08], [0.11, 0.07], [0.1, -0.07]].map(([x, y]) => new THREE.Vector2(x, y)), 26);
  const p = g.attributes.position, c = [], A = new THREE.Color("#dff58a"), B = new THREE.Color("#3fae2e"), C = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); C.lerpColors(A, B, THREE.MathUtils.smoothstep(r, 0.12, 0.2)); c.push(C.r, C.g, C.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  return g;
}
export function makeSticks() {
  const g = new THREE.Group();
  const lac = gloss({ color: "#1b0d12", roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }), band = gloss({ color: "#ffc21a", roughness: 0.25 });
  for (const z of [-0.075, 0.075]) {
    const s = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.05, 6.2, 28), lac); m.position.y = 3.1 - 0.75;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1005, 0.094, 0.5, 28), band); b.position.y = 4.4;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.1025, 0.12, 28), band); b2.position.y = 4.95;
    s.add(m, b, b2); s.position.z = z; s.rotation.x = z * 0.9;
    g.add(s);
  }
  return shadow(g);
}
export function shadow(o) { o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; }
