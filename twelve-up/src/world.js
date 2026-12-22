// The rooftop, all modelled in code. Units are metres. The rail and the skyline are towards -z, you arrive from +z.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

let seed = 7; export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const GLOW = "#ffb765", TAKEN = [2, 5, 9, 10];

/* id, x, z, direction the guest looks (radians, 0 = skyline, positive = left) */
export const TABLES = [
  [1, -2.75, 4.3, 0], [2, 0, 4.7, 0], [3, 2.75, 4.3, 0],
  [4, -2.75, 1.5, 0.15], [5, 0, 1.9, 0], [6, 2.75, 1.5, -0.15],
  [7, -2.6, -1.7, Math.PI / 2], [8, 0.2, -1.1, 0], [9, 2.8, -1.4, 0],
  [10, -3.0, -4.9, 0], [11, 0, -4.7, 0], [12, 3.0, -4.95, -0.12],
].map(([id, x, z, look]) => ({ id, x, z, look, taken: TAKEN.includes(id) }));
export const TOP_Y = 0.75, R = 0.47;

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const blob = (inner, outer) => canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, inner); r.addColorStop(0.35, outer); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

/* ---------- sky ---------- */
function sky() {
  return new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.7)*.08;}
      void main(){vec3 v=normalize(d);float y=v.y;
        vec3 c=mix(vec3(1.,.70,.36),vec3(.97,.44,.33),smoothstep(-.02,.075,y));
        c=mix(c,vec3(.80,.40,.46),smoothstep(.055,.14,y));
        c=mix(c,vec3(.25,.47,.55),smoothstep(.115,.27,y));
        c=mix(c,vec3(.05,.23,.31),smoothstep(.24,.72,y));
        float a=atan(v.x,-v.z);
        c+=vec3(.55,.30,.08)*exp(-pow(length(vec2(a-.16,(y-.015)*1.7))/.30,2.));
        float cl=fb(vec2(a*3.2,y*17.)+4.);
        float band=smoothstep(.05,.16,y)*smoothstep(.55,.25,y);
        c=mix(c,vec3(1.,.55,.40),smoothstep(.50,.72,cl)*band*.75);
        c=mix(c,vec3(.36,.30,.42),smoothstep(.56,.78,fb(vec2(a*3.2+.05,y*17.+.35)+4.))*band*.35);
        
        gl_FragColor=linearToOutputTexel(vec4(pow(c,vec3(2.2)),1.));}`,
  }));
}

/* ---------- city: hand-placed towers where table 12 looks, a low random city around them ---------- */
function city() {
  const g = new THREE.Group(), boxes = [], tips = [];
  const add = (x, z, w, d, top) => boxes.push([x, z, w, d, top]);
  const BASE = -62;
  // deco: steps in towards the top and ends in a spire. slab: flat. twin: two heights with a mast.
  const deco = (x, z, w, top) => { add(x, z, w * 1.5, w * 1.2, top * 0.45 - 12); add(x, z, w * 1.15, w, top * 0.72); add(x, z, w * 0.8, w * 0.75, top * 0.9); add(x, z, w * 0.5, w * 0.5, top); tips.push([x, z, w * 0.36, top, w * 1.45]); };
  const slab = (x, z, w, top) => { add(x, z, w, w * 0.6, top); add(x + w * 0.18, z, w * 0.3, w * 0.3, top + 3.5); };
  const roof = (x, z, w, top) => { add(x, z, w, w, top); tips.push([x, z, w * 0.72, top, w * 0.95]); };
  const twin = (x, z, w, top) => { add(x, z, w, w, top); add(x + w * 0.9, z + 4, w * 0.8, w, top * 0.62); add(x - w * 0.2, z, 0.8, 0.8, top + 20); };
  deco(47, -262, 19, 74); slab(72, -236, 17, 38); twin(97, -270, 15, 55); slab(23, -292, 15, 27); roof(120, -240, 16, 33);
  slab(-9, -300, 12, 9); roof(-32, -270, 14, 21); deco(-58, -300, 16, 47); slab(-82, -250, 16, 18); twin(-112, -290, 16, 36); deco(152, -290, 17, 48); roof(-150, -270, 17, 24);
  for (let row = 0; row < 3; row++) for (let i = -20; i <= 20; i++) {
    const x = i * 17 + (rnd() - 0.5) * 12, z = -215 - row * 60 - rnd() * 24, w = 10 + rnd() * 9, k = rnd(), gap = Math.abs(x - 6) < 17 ? -14 : 0;
    const top = -26 + rnd() * 19 + row * 9 + gap; k > 0.8 ? roof(x, z, w * 0.8, top) : k > 0.5 ? slab(x, z, w, top) : add(x, z, w, w, top);
  }
  const near = []; for (let i = 0; i < 80; i++) near.push([(i / 80 - 0.5) * 340, -44 - rnd() * 62, 9 + rnd() * 10, 9 + rnd() * 10, -36 + rnd() * 13]);
  const mat = new THREE.ShaderMaterial({
    vertexShader: `varying vec3 p;varying vec3 n;flat varying float id;varying float dist;
      void main(){vec4 w=instanceMatrix*vec4(position,1.);p=w.xyz;n=normalize(mat3(instanceMatrix)*normal);id=floor(instanceMatrix[3][0]*1.37+instanceMatrix[3][2]);
      dist=-w.z;gl_Position=projectionMatrix*viewMatrix*modelMatrix*w;}`,
    fragmentShader: `varying vec3 p;varying vec3 n;flat varying float id;varying float dist;
      float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
      void main(){vec3 N=abs(n);float roof=smoothstep(.2,.4,N.y);
        vec2 q=vec2(N.x>N.z?p.z:p.x,p.y)/vec2(2.1,2.9);vec2 c=floor(q),f=fract(q);
        float style=h(vec2(id,3.)),lit=step(.60+style*.22,h(c+id));
        float win=smoothstep(.16,.26,f.x)*smoothstep(.84,.74,f.x)*smoothstep(.2,.3,f.y)*smoothstep(.8,.7,f.y);
        float far=smoothstep(200.,350.,dist);
        vec3 wall=mix(vec3(.018,.070,.092),vec3(.040,.085,.10),style);
        wall+=vec3(.55,.17,.05)*smoothstep(.3,1.,-n.x*sign(p.x-6.)*-1.)*0.+vec3(.60,.20,.07)*step(.5,N.x)*step(0.,-n.x*(p.x-6.))*.55;
        vec3 l=mix(vec3(1.,.50,.15),vec3(1.,.80,.45),h(c+9.))*(.45+.7*h(c+5.));
        vec3 col=mix(wall,l,win*lit*(1.-roof));
        float low=1.-smoothstep(-60.,18.,p.y);
        col=mix(col,vec3(.72,.23,.12),low*.55*step(140.,dist)+far*.20);
        gl_FragColor=linearToOutputTexel(vec4(col,1.));}`,
  });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const lay = (list, parent) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, w, d, top], i) => m.setMatrixAt(i, M.compose(V(x, BASE, z), Q, V(w, Math.max(4, top - BASE), d)))); m.frustumCulled = false; parent.add(m); };
  const far = new THREE.Group(), all = new THREE.Group(); lay(boxes, far); lay(near, all); all.add(far, g);
  const cone = new THREE.ConeGeometry(1, 1, 4, 1); cone.rotateY(Math.PI / 4); cone.translate(0, 0.5, 0);
  const tm = new THREE.InstancedMesh(cone, mat, tips.length); tips.forEach(([x, z, w, y, hh], i) => tm.setMatrixAt(i, M.compose(V(x, y, z), Q, V(w, hh, w)))); tm.frustumCulled = false; far.add(tm); all.userData.far = far;
  // river between the near roofs and the towers, holding the sunset
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1000), new THREE.ShaderMaterial({
    vertexShader: "varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `varying vec3 p;float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float r=n(vec2(p.x*.10,p.z*.55));float s=exp(-pow((p.x+p.z*.16)/34.,2.));
      float col=n(vec2(p.x*.16,2.));vec3 c=mix(vec3(.09,.20,.25),vec3(.62,.25,.16),.35+.35*r);
      c+=vec3(1.,.55,.22)*s*smoothstep(.35,.8,r)*.9+vec3(1.,.6,.25)*smoothstep(.62,.9,col)*smoothstep(.4,.75,r)*.5;
      c=mix(c,vec3(.95,.42,.17),smoothstep(-330.,-800.,p.z));gl_FragColor=linearToOutputTexel(vec4(c,1.));}`,
  }));
  water.rotation.x = -Math.PI / 2; water.position.set(0, -58, -420); g.add(water);
  return all;
}

/* ---------- small helpers ---------- */
const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { const c = g.index ? g.toNonIndexed() : g.clone(); c.rotateX(rx); c.rotateY(ry); c.rotateZ(rz); c.translate(x, y, z); return c; };
const std = (color, roughness = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const mesh = (g, m, o = {}) => { const x = new THREE.Mesh(g, m); x.castShadow = o.cast !== false; x.receiveShadow = true; return x; };

function chairGeo() {
  const legs = [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.2], [0.19, 0.2]].map(([x, z]) => at(new THREE.CylinderGeometry(0.014, 0.011, 0.45, 10), x, 0.225, z));
  const seat = at(new THREE.CylinderGeometry(0.235, 0.225, 0.055, 40), 0, 0.47, 0);
  const back = new THREE.TorusGeometry(0.235, 0.016, 10, 40, Math.PI); // bent rail
  const slats = [-0.5, -0.25, 0, 0.25, 0.5].map((a) => at(new THREE.CylinderGeometry(0.009, 0.009, 0.33, 8), Math.sin(a * 2) * 0.225, 0.64, Math.cos(a * 2) * 0.225));
  const parts = [...legs, seat, at(back, 0, 0.8, 0, Math.PI / 2, 0, 0), ...slats].map((g) => { g.deleteAttribute("uv"); return g; });
  return mergeGeometries(parts);
}

/* ---------- tables: the top is the lamp, and the number is in the glass ---------- */
function numberTex(id, taken, seated) {
  return canvasTex(512, 512, (g) => {
    const r = g.createRadialGradient(256, 256, 20, 256, 256, 256);
    if (taken) { r.addColorStop(0, "#24474f"); r.addColorStop(1, "#17343b"); } else { r.addColorStop(0, "#fff0cf"); r.addColorStop(0.7, "#ffd592"); r.addColorStop(1, "#ffb65c"); }
    g.fillStyle = r; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = taken ? "#4a6167" : "#b4451d"; g.lineWidth = 7; g.beginPath(); g.arc(256, 256, 226, 0, 7); g.stroke();
    g.fillStyle = taken ? "#5d757b" : "#8c2a10"; g.font = seated ? "150px Limelight" : "360px Limelight"; g.textAlign = "center";
    const m = g.measureText(id); g.fillText(id, 256, (seated ? 118 : 256) + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  });
}
function placeSetting() {
  const g = new THREE.Group(), pts = [[0, 0], [0.075, 0], [0.085, 0.006], [0.118, 0.016], [0.122, 0.02], [0.116, 0.02], [0.082, 0.011], [0, 0.009]].map((p) => new THREE.Vector2(...p));
  g.add(mesh(new THREE.LatheGeometry(pts, 64), new THREE.MeshPhysicalMaterial({ color: "#1d5a61", roughness: 0.22, clearcoat: 1, side: THREE.DoubleSide })));
  const nap = mesh(box(0.075, 0.016, 0.15, 0.006), std("#f3e6d2", 0.95)); nap.position.set(0, 0.022, 0.005); nap.rotation.y = 0.25; g.add(nap);
  const steel = std("#e9ddcb", 0.22, { metalness: 1 });
  for (const s of [-1, 1]) {
    const h = mesh(box(0.011, 0.005, 0.12, 0.002), steel); h.position.set(s * 0.155, 0.004, 0.03); g.add(h);
    const e = mesh(s < 0 ? box(0.022, 0.004, 0.05, 0.003) : box(0.017, 0.003, 0.09, 0.003), steel); e.position.set(s * 0.155, 0.005, s < 0 ? -0.05 : -0.07); g.add(e);
  }
  return g;
}
function glass() {
  const p = [[0, 0.002], [0.034, 0.002], [0.034, 0.005], [0.004, 0.01], [0.0035, 0.09], [0.012, 0.1], [0.036, 0.125], [0.041, 0.155], [0.034, 0.205]].map((q) => new THREE.Vector2(...q));
  const g = new THREE.Group(), a = new THREE.Mesh(new THREE.LatheGeometry(p, 48), new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, transparent: true, opacity: 0.22, envMapIntensity: 2.4, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }));
  const w = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.1], [0.011, 0.102], [0.034, 0.126], [0.0385, 0.15], [0, 0.15]].map((q) => new THREE.Vector2(...q)), 48), new THREE.MeshPhysicalMaterial({ color: "#7d0f22", roughness: 0.08, clearcoat: 1, emissive: "#a3182c", emissiveIntensity: 0.35 }));
  g.add(w, a); return g;
}

function tables(root) {
  const metal = std("#c98b57", 0.3, { metalness: 0.9 }), cg = chairGeo(), wood = std("#e6d3b8", 0.62);
  const halo = blob("rgba(255,190,110,.75)", "rgba(255,150,70,.22)"), shade = blob("rgba(4,14,18,.75)", "rgba(4,14,18,.4)");
  const set = placeSetting(), gl = glass();
  for (const t of TABLES) {
    const g = new THREE.Group(); g.position.set(t.x, 0, t.z); root.add(g); t.group = g;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.045, 96), [std(t.taken ? "#2b4147" : "#ffcf8c", 0.4, t.taken ? {} : { emissive: GLOW, emissiveIntensity: 0.9 }), std("#ffcf8c"), std("#8a5a38", 0.6)]);
    disc.position.y = TOP_Y - 0.0225; t.disc = disc; g.add(disc);
    t.maps = [numberTex(t.id, t.taken), t.taken ? null : numberTex(t.id, false, true)];
    const face = new THREE.Mesh(new THREE.CircleGeometry(R, 96), new THREE.MeshBasicMaterial({ map: t.maps[0] }));
    face.rotation.x = -Math.PI / 2; face.position.y = TOP_Y + 0.001; g.add(face);
    if (!t.taken) { t.near = new THREE.Mesh(face.geometry, new THREE.MeshBasicMaterial({ map: t.maps[1], transparent: true, opacity: 0 })); t.near.rotation.set(-Math.PI / 2, 0, t.look); t.near.position.y = TOP_Y + 0.002; g.add(t.near); }
    const rim = mesh(new THREE.TorusGeometry(R + 0.006, 0.013, 12, 96), metal); rim.rotation.x = Math.PI / 2; rim.position.y = TOP_Y - 0.022; g.add(rim);
    const leg = mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.7, 24), metal); leg.position.y = 0.36; g.add(leg);
    const foot = mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.03, 48), std("#123f46", 0.5)); foot.position.y = 0.02; g.add(foot);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.006; g.add(sh);
    if (!t.taken) {
      const h = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5 })); h.rotation.x = -Math.PI / 2; h.position.y = 0.012; g.add(h);
      const a = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 })); a.scale.setScalar(2.2); a.position.y = TOP_Y; g.add(a); t.halo = a;
    }
    // your chair, and one beside it so nobody blocks the view
    t.dress = new THREE.Group(); g.add(t.dress);
    t.seats = [[0, 1], [t.id === 12 ? 1.75 : -1.75, 0]].map(([da], i) => {
      const a = t.look + da, c = new THREE.Mesh(cg, wood); c.castShadow = c.receiveShadow = true;
      c.position.set(Math.sin(a) * 0.74, 0, Math.cos(a) * 0.74); c.rotation.y = a; g.add(c);
      const s = set.clone(); s.position.set(Math.sin(a) * 0.325, TOP_Y + 0.002, Math.cos(a) * 0.325); s.rotation.y = a; t.dress.add(s);
      const b = a + 0.72, w = gl.clone(); w.position.set(Math.sin(b) * 0.36, TOP_Y + 0.001, Math.cos(b) * 0.36); t.dress.add(w);
      if (i === 0) t.own = c; return c;
    });
  }
}

/* ---------- the toilet ---------- */
export const DOOR = { x: -4.4, z: -1.7 };
function toilets(root) {
  const g = new THREE.Group(); g.position.set(DOOR.x, 0, DOOR.z); g.rotation.y = Math.PI / 2; root.add(g);   // local +z points at table 7
  const wall = std("#d9573a", 0.85), tile = std("#ffffff", 0.35, { map: canvasTex(256, 256, (c) => { c.fillStyle = "#eef6f3"; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#a9c6c2"; c.lineWidth = 5; for (let i = 0; i <= 4; i++) { c.strokeRect(i * 64 - 64, -9, 64, 300); c.strokeRect(-9, i * 64 - 64, 300, 64); } }) });
  tile.map.wrapS = tile.map.wrapT = THREE.RepeatWrapping; tile.map.repeat.set(2.4, 3.4); tile.emissive = new THREE.Color("#e4fff8"); tile.emissiveMap = tile.map; tile.emissiveIntensity = 0.24;
  const W = 3.3, H = 3.05, dw = 0.98, dh = 2.12, D = 1.6, put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  const side = (W - dw) / 2;
  put(mesh(box(side, H, 0.12), wall), -(dw + side) / 2, H / 2, 0); put(mesh(box(side, H, 0.12), wall), (dw + side) / 2, H / 2, 0);
  put(mesh(box(dw + 0.02, H - dh, 0.12), wall), 0, (H + dh) / 2, 0);
  put(mesh(box(0.12, H, D), wall), -W / 2 + 0.06, H / 2, -D / 2); put(mesh(box(0.12, H, D), wall), W / 2 - 0.06, H / 2, -D / 2); put(mesh(box(W + 0.1, 0.12, D + 0.3), std("#b9432b", 0.8)), 0, H, -D / 2 + 0.05);
  // inside
  put(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), tile), 0, 1.25, -1.35);
  for (const s of [-1, 1]) { const p = put(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.5), tile), s * 0.74, 1.25, -0.7); p.rotation.y = -s * Math.PI / 2; }
  const fl = put(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.35), tile), 0, 0.012, -0.7); fl.rotation.x = -Math.PI / 2;
  const cei = put(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.35), new THREE.MeshBasicMaterial({ color: "#effffb" })), 0, 2.45, -0.7); cei.rotation.x = Math.PI / 2;
  const por = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.12, clearcoat: 1, emissive: "#cfe6e2", emissiveIntensity: 0.12 });
  const bowl = put(mesh(new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.12, 0.1], [0.14, 0.2], [0.2, 0.34], [0.215, 0.4], [0.16, 0.405], [0.13, 0.33], [0, 0.26]].map((p) => new THREE.Vector2(...p)), 48), por), 0, 0, -0.78); bowl.scale.z = 1.25;
  const seat = put(mesh(new THREE.TorusGeometry(0.175, 0.034, 14, 56), por), 0, 0.425, -0.78); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.25;
  const lid = put(mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.028, 56), por), 0, 0.66, -1.1); lid.rotation.x = Math.PI / 2 - 0.12; lid.scale.z = 1.15;
  put(mesh(box(0.44, 0.38, 0.17, 0.04), por), 0, 0.68, -1.24); put(mesh(box(0.47, 0.045, 0.2, 0.015), por), 0, 0.885, -1.24);
  const roll = put(mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.11, 32), std("#fff", 1, { emissive: "#fff", emissiveIntensity: 0.25 })), 0.37, 0.82, -1.24); roll.rotation.z = Math.PI / 2;
  put(mesh(box(0.1, 0.34, 0.004, 0.001), std("#fff", 1, { emissive: "#fff", emissiveIntensity: 0.3 })), 0.37, 0.65, -1.178);
  const li = new THREE.PointLight("#e6fff9", 3.6, 4.2, 1.6); li.position.set(0, 2.0, -0.35); g.add(li);
  // spill of cold light on the deck, straight at table 7
  const spill = put(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.6), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, map: canvasTex(128, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, "rgba(200,255,240,1)"); q.addColorStop(1, "rgba(200,255,240,0)"); c.fillStyle = q; c.beginPath(); c.moveTo(34, 0); c.lineTo(94, 0); c.lineTo(128, 128); c.lineTo(0, 128); c.fill(); }) })), 0, 0.015, 1.36); spill.rotation.x = -Math.PI / 2;
  // frame and door, swung open
  const cream = std("#f6e9d3", 0.5);
  put(mesh(box(0.07, dh + 0.07, 0.17), cream), -dw / 2, dh / 2, 0); put(mesh(box(0.07, dh + 0.07, 0.17), cream), dw / 2, dh / 2, 0); put(mesh(box(dw + 0.07, 0.07, 0.17), cream), 0, dh, 0);
  const hinge = new THREE.Group(); hinge.position.set(-dw / 2 + 0.03, 0, 0.07); hinge.rotation.y = -1.72; g.add(hinge);
  const leaf = mesh(box(dw - 0.07, dh - 0.05, 0.045, 0.008), std("#1d5a61", 0.55)); leaf.position.set((dw - 0.07) / 2, dh / 2, 0); hinge.add(leaf);
  for (const [y, h] of [[1.55, 0.78], [0.6, 0.78]]) for (const s of [-1, 1]) { const p = mesh(box(dw - 0.35, h, 0.012, 0.005), std("#2a707a", 0.5)); p.position.set((dw - 0.07) / 2, y, s * 0.024); hinge.add(p); }
  const knob = mesh(new THREE.SphereGeometry(0.036, 24, 18), std("#e9c08a", 0.2, { metalness: 1 })); knob.position.set(dw - 0.17, 1.02, 0.06); hinge.add(knob);
  // sign: letters lit from inside
  const sign = put(new THREE.Mesh(box(1.42, 0.38, 0.09, 0.03), [0, 0, 0, 0, 1, 0].map((f) => f ? new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(1024, 274, (c, w, h) => { c.fillStyle = "#f4fffb"; c.fillRect(0, 0, w, h); c.fillStyle = "#0d4148"; c.font = "186px Limelight"; c.textAlign = "center"; c.fillText("TOILETS", w / 2, 203); }) }) : cream)), 0, 2.4, 0.13);
  const gl = put(new THREE.Sprite(new THREE.SpriteMaterial({ map: blob("rgba(215,255,245,.8)", "rgba(180,245,230,.2)"), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35 })), 0, 2.4, 0.3); gl.scale.set(3.4, 1.7, 1);
  sign.castShadow = false;
  // bucket and mop
  const bl = std("#ffd23f", 0.45); const bk = put(mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 40, 1, true), Object.assign(bl, { side: THREE.DoubleSide })), 0.83, 0.16, 0.33); bk.castShadow = true;
  const st = put(mesh(new THREE.CylinderGeometry(0.013, 0.013, 1.45, 12), std("#e6d3b8")), 0.86, 0.82, 0.24); st.rotation.set(-0.16, 0, -0.06);
  return { hinge };
}

/* ---------- the roof itself ---------- */
function deck(root) {
  const tex = canvasTex(1024, 1024, (c) => {
    for (let i = 0; i < 16; i++) { const l = 30 + rnd() * 9; c.fillStyle = `hsl(${14 + rnd() * 8} ${26 + rnd() * 8}% ${l}%)`; c.fillRect(i * 64, 0, 64, 1024);
      for (let k = 0; k < 26; k++) { c.fillStyle = `rgba(20,8,4,${rnd() * 0.12})`; c.fillRect(i * 64 + rnd() * 62, rnd() * 1024, 1 + rnd() * 2, 100 + rnd() * 500); }
      c.fillStyle = "rgba(10,8,8,.85)"; c.fillRect(i * 64, 0, 3, 1024); c.fillRect(i * 64, (i * 377) % 1024, 64, 3); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(4.2, 4.6);
  const f = mesh(new THREE.BoxGeometry(12, 0.3, 14.4), std("#ffffff", 0.62, { map: tex })); f.position.set(0.6, -0.15, 0.4); f.castShadow = false; root.add(f);
  const metal = std("#c98b57", 0.35, { metalness: 0.85 }), pane = new THREE.MeshPhysicalMaterial({ color: "#bfe6e4", transparent: true, opacity: 0.1, roughness: 0.02, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide });
  const rail = (x0, z0, x1, z1) => {
    const L = Math.hypot(x1 - x0, z1 - z0), a = -Math.atan2(z1 - z0, x1 - x0), g = new THREE.Group(); g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = a; root.add(g);
    const top = mesh(box(L, 0.045, 0.07, 0.02), metal); top.position.y = 0.98; g.add(top); const cu = mesh(box(L, 0.14, 0.16, 0.02), std("#1c4a50", 0.7)); cu.position.y = 0.07; g.add(cu);
    const n = Math.round(L / 1.7); for (let i = 0; i <= n; i++) { const p = mesh(box(0.03, 0.96, 0.03, 0.005), metal); p.position.set(-L / 2 + (L * i) / n, 0.49, 0); g.add(p); }
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.8), pane); gl.position.y = 0.55; g.add(gl);
  };
  rail(-5.2, -6.4, 6.4, -6.4); rail(6.4, -6.4, 6.4, 7.4); rail(-5.2, -6.4, -5.2, -3.6);
  // olive trees in tubs
  const leafG = new THREE.SphereGeometry(0.036, 6, 5); leafG.scale(1, 0.32, 0.45);
  const spots = [[-4.45, -5.6, 1.05], [5.7, -2.9, 0.95], [5.7, 3.2, 1.1], [-4.5, 2.6, 1.05], [-4.5, 5.9, 1.2], [1.5, -5.95, 0.0]].filter((s) => s[2]);
  const N = 1500, lv = new THREE.InstancedMesh(leafG, std("#7f9a72", 0.6), N * spots.length), O = new THREE.Object3D(); lv.castShadow = true; let k = 0;
  for (const [x, z, s] of spots) {
    const tub = mesh(new THREE.CylinderGeometry(0.3 * s, 0.22 * s, 0.52 * s, 40), std("#d9573a", 0.8)); tub.position.set(x, 0.26 * s, z); root.add(tub);
    const tr = mesh(new THREE.CylinderGeometry(0.025, 0.045, 1.1 * s, 10), std("#5d4335", 0.9)); tr.position.set(x, 0.95 * s, z); tr.rotation.z = 0.06; root.add(tr);
    for (let i = 0; i < N; i++) { const a = rnd() * 6.283, u = rnd() * 2 - 1, r = Math.cbrt(rnd()) * 0.55 * s * (0.8 + 0.25 * Math.sin(a * 3) + 0.15 * Math.sin(u * 7)), q = Math.sqrt(1 - u * u); O.position.set(x + Math.cos(a) * q * r, 1.72 * s + u * r * 0.85, z + Math.sin(a) * q * r); O.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); O.scale.setScalar(0.8 + rnd() * 0.7); O.updateMatrix(); lv.setMatrixAt(k++, O.matrix); }
  }
  root.add(lv);
  // strings of bulbs
  const bulbs = [], line = std("#10282d", 0.8), halo = blob("rgba(255,205,130,.95)", "rgba(255,160,80,.2)"), pos = [];
  const str = (a, b, sag, n) => { const c = new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, 0.5).add(V(0, -sag, 0)), b); root.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.007, 5), line)); for (let i = 1; i < n; i++) bulbs.push(c.getPoint(i / n).add(V(0, -0.07, 0))); };
  const P = [[-5.2, -6.4], [6.4, -6.4], [6.4, 0.4], [-5.2, 1.2], [6.4, 7.2], [-5.2, 7.2]].map(([x, z]) => { const p = mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.3, 14), metal); p.position.set(x, 1.65, z); root.add(p); return V(x, 3.25, z); });
  str(P[0], P[1], 0.75, 15); str(P[0], P[2], 0.9, 17); str(P[3], P[2], 0.75, 15); str(P[3], P[1], 0.9, 17);
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe2a8").multiplyScalar(1.7) }), bulbs.length);
  bulbs.forEach((b, i) => { O.position.copy(b); O.rotation.set(0, 0, 0); O.scale.setScalar(1); O.updateMatrix(); im.setMatrixAt(i, O.matrix); pos.push(b.x, b.y, b.z); }); root.add(im);
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  root.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: halo, size: 0.62, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })));
}

export function build(scene) {
  const town = city(); scene.add(sky(), town);
  const root = new THREE.Group(); scene.add(root);
  deck(root); tables(root); const { hinge } = toilets(root);
  return { root, hinge, far: town.userData.far };
}
