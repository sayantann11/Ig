// The hallway. The pictures in img/ were rendered in Blender from two camera spots and are projected back onto simple walls and floors,
// so the light is real. The sofa is a real mesh, lit by light samples taken along the hallway and the room.
import META from "./img/meshes.json";
import LIGHT from "./img/light.json";
const files = import.meta.glob("./img/*.{webp,bin}", { eager: true, query: "?url", import: "default" }), url = (n) => files[`./img/${n}`];
/* ---- small maths ---- */
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function camera({ p, l, f }, aspect) {
  const z = unit(sub(p, l)), x = unit(cross([0, 0, 1], z)), y = cross(z, x), t = 1 / Math.tan((f * Math.PI) / 360), n = 0.03, far = 30;
  return mul([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, (2 * far * n) / (n - far), 0], [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, p), -dot(y, p), -dot(z, p), 1]);
}
export const V1 = { p: [0.95, -5.75, 2.45], l: [-0.05, -0.62, 0.74], f: 35 }, V2 = { p: [0, 0.25, 1.55], l: [0, 3.9, 0.82], f: 56 }, ASPECT = 1500 / 1650;
const mix = (a, b, t) => a + (b - a) * t, mixV = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
/* ---- the building, in metres, for an 85 x 205 door. layer: 0 hallway, 1 door wall (moves with the door size), 2 room ---- */
const DW = 0.425, HW = 1.35, HH = 2.7, CT = 0.09, DH = 2.05, RX = 2.35, RY = 5, B = [];
const box = (layer, x0, x1, y0, y1, z0, z1) => B.push([layer, Math.min(x0, x1), Math.max(x0, x1), y0, y1, z0, z1]);
box(0, -HW, HW, -6.2, 0.07, -0.02, 0); for (const s of [-1, 1]) { box(0, s * HW, s * (HW + 0.1), -6.2, 0.06, 0, HH); box(0, s * HW, s * (HW - 0.02), -6.2, 0, 0, 0.17); box(0, s * HW, s * (HW - 0.03), -6.2, 0, 2.28, 2.32); } box(0, -HW, HW, -6.2, 0, HH, HH + 0.1);
box(2, -RX, RX, 0.07, RY, -0.02, 0); box(2, -RX, RX, RY, RY + 0.1, 0, HH); for (const s of [-1, 1]) box(2, s * RX, s * (RX + 0.1), 0.14, RY, 0, HH); box(2, -RX, RX, 0.14, RY, HH, HH + 0.1);
for (const s of [-1, 1]) { box(1, s * (DW + 0.008), s * (HW + 0.03), 0, 0.14, 0, HH + 0.03); box(1, s * (DW + CT), s * (HW + 0.03), -0.02, 0, 0, 0.17); box(1, s * (DW + CT - 0.005), s * (HW + 0.03), -0.03, 0, 2.28, 2.32); box(1, s * DW, s * (DW + CT), -0.028, 0, 0, DH + CT); box(1, s * (DW + CT - 0.022), s * (DW + CT), -0.042, 0, 0, DH + CT); box(1, s * DW, s * (DW + 0.02), -0.027, 0.168, 0, DH); }
box(1, -DW - 0.012, DW + 0.012, 0, 0.14, DH + 0.01, HH + 0.03); box(1, -DW - CT, DW + CT, -0.0285, 0, DH, DH + CT); box(1, -DW - CT, DW + CT, -0.043, 0, DH + CT - 0.022, DH + CT); box(1, -DW, DW, -0.026, 0.167, DH, DH + 0.02); box(1, -DW - CT, DW + CT, -0.03, 0, 2.28, 2.32);

const COMMON = `#version 300 es
precision highp float;
uniform mat4 iM;uniform vec3 half1;uniform float seatH,backD;
vec3 tone(vec3 c){c=c*(1.+c*.12)/(1.+c*.62);return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
// rough shape of the sofa, for the shade it throws: seat block and back block
float sofa(vec3 w){vec3 p=(iM*vec4(w,1.)).xyz;float lg=.12;return min(bx(p-vec3(0.,0.,(seatH+lg)*.5),vec3(half1.x,half1.y,(seatH-lg)*.5),.05),bx(p-vec3(-half1.x+backD*.5,0.,half1.z+lg*.5),vec3(backD*.5,half1.y-.03,half1.z-lg*.5),.05));}
`;
const VS = `#version 300 es
in vec3 p;in vec4 n;uniform mat4 VP;uniform vec2 door;out vec3 w,r;flat out vec4 N;
float warp(float x,float a,float b,float d0,float d1,float far){float s=sign(x);x=abs(x);return s*(x<=d0+1e-4?x/d0*d1:x<=d0+a+1e-4?x-d0+d1:mix(d1+a,far,(x-d0-a)/(far-d0-a)));}
void main(){r=p;w=p;N=n;if(n.w==1.){w.x=warp(p.x,.09,0.,.425,door.x*.5,1.38);w.z=warp(p.z,.09,0.,2.05,door.y,2.73);}gl_Position=VP*vec4(w,1.);}`;
const FS = COMMON + `in vec3 w,r;flat in vec4 N;out vec4 o;uniform sampler2D t1,tw,t2;uniform mat4 P1,P2;uniform vec3 K,eye,clash;uniform float k,hot,time,aoK;
vec3 look(sampler2D t,mat4 P,vec3 p,float g,out float ok){vec4 c=P*vec4(p,1.);vec2 u=c.xy/c.w*.5+.5;vec2 e=min(u,1.-u);ok=c.w>.0?smoothstep(0.,.02,min(e.x,e.y)):0.;u.y=1.-u.y;vec3 a=texture(t,clamp(u,.001,.999)).rgb;return a*a*g;}
void main(){float a,b;vec3 c;
  if(N.w==1.){vec3 q=r;if(N.x<-.5&&r.x>0.)q.x=-q.x;q.x=clamp(q.x,-1.318,1.318);c=look(tw,P1,q,K.y,a);}
  else{vec3 q=r;if(N.w==0.&&abs(N.x)>.5)q.y=min(q.y,-.11);c=look(t1,P1,q,K.x,a);if(N.w==2.){vec3 d=look(t2,P2,r,K.z,b);float m=b*smoothstep(.15,.75,k);if(a<.01)m=max(m,step(.01,b));c=mix(c,d,m);}}
  if(aoK>0.){float occ=0.,s=1.;for(int i=1;i<=5;i++){float h=float(i)*float(i)*.021;occ+=max(0.,h-sofa(w+N.xyz*h))*s;s*=.62;}float ao=clamp(1.-occ*3.1,0.,1.);
    // soft shadow towards the main light of whichever side we are on
    vec3 L=w.y<.05?vec3(.2,-1.5,2.68):vec3(-2.35,3.25,1.7);vec3 d=L-w;float D=length(d);d/=D;float sh=1.,t=.03;for(int i=0;i<16;i++){float h=sofa(w+N.xyz*.012+d*t);sh=min(sh,.5+.5*h/(.13*t+.004));t+=clamp(h,.03,.22);if(sh<0.||t>D)break;}sh=smoothstep(0.,1.,max(sh,0.));
    c*=mix(1.,.1+.9*ao*sqrt(ao),aoK)*mix(1.,mix(w.y<.05?.52:.6,1.,sh),aoK);}
  if(hot>0.&&N.w==1.&&N.y<-.5){float in1=step(clash.x*.5,abs(w.x))*step(abs(w.x),clash.y*.5+.045)*step(w.z,clash.z);float st=smoothstep(.35,.45,abs(fract((w.x+w.z)*16.-time*1.2)-.5)*2.);c=mix(c,mix(vec3(1.3,.05,.03),vec3(1.6,.5,.35),st*.6),in1*hot);}
  o=vec4(tone(c),1.);}`;
const SV = `#version 300 es
in vec3 p;in vec4 n;in vec2 uv;uniform mat4 VP,M;uniform vec3 size;uniform float mirror;out vec3 w,l;out vec3 N;out vec2 u;flat out int kind;
void main(){l=p*size;vec4 q=M*vec4(l,1.);q.z*=mirror;w=q.xyz;N=mat3(M)*normalize(n.xyz/size);u=vec2(uv.x,1.-uv.y);kind=int(n.w*127.+.5);gl_Position=VP*vec4(w,1.);}`;
const SF = COMMON + `in vec3 w,l,N;in vec2 u;flat in int kind;out vec4 o;uniform sampler2D ao;uniform vec3 eye,fab,cus;uniform float mirror;uniform vec3 sh[72];uniform float ys[8];
float hs(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5);}
float vn(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 one(int i,vec3 n){int b=i*9;return max(sh[b]+sh[b+1]*n.y+sh[b+2]*n.z+sh[b+3]*n.x+sh[b+4]*n.x*n.y+sh[b+5]*n.y*n.z+sh[b+6]*(3.*n.z*n.z-1.)+sh[b+7]*n.x*n.z+sh[b+8]*(n.x*n.x-n.y*n.y),0.);}
vec3 irr(float y,vec3 n){for(int i=0;i<7;i++)if(y<ys[i+1]||i==6)return mix(one(i,n),one(i+1,n),clamp((y-ys[i])/(ys[i+1]-ys[i]),0.,1.));return vec3(0);}
void main(){
  float z=w.z*mirror;vec3 W=vec3(w.xy,z);float alpha=1.;vec3 v=normalize(eye-w);
  if(mirror<0.){vec3 h=mix(eye,w,eye.z/(eye.z-w.z));if(abs(h.x)>1.35||h.y>5.||h.z>.01)discard;bool wood=h.y>.07;float f=pow(1.-clamp(v.z,0.,1.),4.);alpha=(wood?.03+.25*f:.10+.62*f)*exp(-z*(wood?3.4:1.7));}
  vec3 n=normalize(N);float g=vn(l*330.)*.6+vn(l*vec3(150.,170.,160.))*.4,big=vn(l*9.);
  vec3 bump=vec3(vn(l*300.+3.),vn(l*300.+17.),vn(l*300.+41.))-.5;n=normalize(n+bump*(kind==1?.0:.24));
  vec3 V=normalize(eye-W);float nv=clamp(dot(n,V),0.,1.);
  vec3 c=kind==0?fab:kind==1?vec3(.34,.17,.07):kind==2?cus:kind==3?vec3(.018,.016,.015):fab*.6;
  if(kind!=1&&kind!=3)c*=.80+.30*g+.12*(big-.5);
  float A=texture(ao,u).r;A=kind==1?1.:mix(.06,1.,A);
  float fl=mix(1.,smoothstep(-.06,.55,z),.62*(1.-max(n.z,0.)));                       // the floor hides some light low down
  vec3 E=irr(w.y,n);vec3 col=c*E*A*fl;col+=irr(w.y,reflect(-V,n))*pow(1.-nv,3.5)*(kind==1?.35:.30)*A*fl*(kind==0||kind==2?c+.05:vec3(.2));
  o=vec4(tone(col),alpha);}`;

export async function makeScene(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const prog = (v, f) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(P, x); } gl.linkProgram(P); const m = {}; return { P, u: (n) => (m[n] ??= gl.getUniformLocation(P, n)), a: (n) => gl.getAttribLocation(P, n) }; };
  const A = prog(VS, FS), Z = prog(SV, SF);
  const texture = async (n) => { const im = new Image(); im.src = url(n); await im.decode(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); return t; };
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  /* walls and floors: split finely in x and z so the door wall can stretch */
  const vert = [], range = [];
  const F = [[0, -1], [0, 1], [1, -1], [1, 1], [2, -1], [2, 1]];
  for (const layer of [0, 2, 1]) {
    const start = vert.length / 7;
    for (const [L, x0, x1, y0, y1, z0, z1] of B) { if (L !== layer) continue; const lo = [x0, y0, z0], hi = [x1, y1, z1];
      const cut = (a) => { if (L !== 1 || a === 1) return [lo[a], hi[a]]; const marks = a === 0 ? [-DW - CT, -DW, DW, DW + CT] : [DH, DH + CT]; return [lo[a], ...marks.filter((m) => m > lo[a] + 1e-5 && m < hi[a] - 1e-5), hi[a]]; };
      for (const [ax, s] of F) { const b = (ax + 1) % 3, c = (ax + 2) % 3, cb = cut(b), cc = cut(c); for (let i = 0; i < cb.length - 1; i++) for (let j = 0; j < cc.length - 1; j++) { const q = (u, v) => { const p = [0, 0, 0], n = [0, 0, 0, L]; p[ax] = s > 0 ? hi[ax] : lo[ax]; p[b] = u; p[c] = v; n[ax] = s; return [...p, ...n]; }; const a0 = q(cb[i], cc[j]), a1 = q(cb[i + 1], cc[j]), a2 = q(cb[i + 1], cc[j + 1]), a3 = q(cb[i], cc[j + 1]); vert.push(...a0, ...a1, ...a2, ...a0, ...a2, ...a3); } } }
    range.push([layer, start, vert.length / 7 - start]);
  }
  const room = gl.createVertexArray(); gl.bindVertexArray(room); buf(new Float32Array(vert)); gl.enableVertexAttribArray(A.a("p")); gl.vertexAttribPointer(A.a("p"), 3, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(A.a("n")); gl.vertexAttribPointer(A.a("n"), 4, gl.FLOAT, false, 28, 12);
  const T = {}; const models = {};
  await Promise.all(["v1", "v1wall", "v2"].map(async (n) => (T[n] = await texture(n + ".webp"))));
  // each piece is about 200 KB, so it is fetched only when someone checks that piece
  const load = (n) => (models[n] ??= (async () => {
    const [ab, tex] = await Promise.all([fetch(url(n + ".bin")).then((r) => r.arrayBuffer()), texture(n + "-ao.webp")]), { v, i } = META[n], va = gl.createVertexArray(); let at = 0;
    gl.bindVertexArray(va); buf(new Int16Array(ab, 0, v * 3)); gl.enableVertexAttribArray(Z.a("p")); gl.vertexAttribPointer(Z.a("p"), 3, gl.SHORT, true, 0, 0); at = Math.ceil((v * 6) / 4) * 4;
    buf(new Int8Array(ab, at, v * 4)); gl.enableVertexAttribArray(Z.a("n")); gl.vertexAttribPointer(Z.a("n"), 4, gl.BYTE, true, 0, 0); at += v * 4; buf(new Uint16Array(ab, at, v * 2)); gl.enableVertexAttribArray(Z.a("uv")); gl.vertexAttribPointer(Z.a("uv"), 2, gl.UNSIGNED_SHORT, true, 0, 0); at += v * 4;
    buf(new Uint16Array(ab, at, i), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return (models[n] = { va, i, tex });
  })());
  const P1 = camera(V1, ASPECT), P2 = camera(V2, ASPECT); let VP, eye, W = 1, H = 1;
  const lin = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
  const bind = (n, t, loc) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, n); };
  return {
    load,
    resize(d) { W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); },
    // where a point in the hallway lands on the screen
    at(p) { const c = [0, 1, 3].map((r) => VP[r] * p[0] + VP[4 + r] * p[1] + VP[8 + r] * p[2] + VP[12 + r]); return [(c[0] / c[2] / 2 + 0.5) * W, (0.5 - c[1] / c[2] / 2) * H, c[2] > 0]; },
    look(k) { const e = k, cam = { p: mixV(V1.p, V2.p, e), l: mixV(V1.l, V2.l, e), f: mix(V1.f, V2.f, e) }, a = W / H; cam.p[0] = mix(V1.p[0], 0, Math.min(1, e * 1.35)); if (a > ASPECT) cam.f = (Math.atan((Math.tan((cam.f * Math.PI) / 360) * ASPECT) / a) * 360) / Math.PI; VP = camera(cam, a); eye = cam.p; },
    // model: an id from data.js, M: 4x4 pose, size: [D, L, H] in metres, door: [w, h] in metres
    draw({ k, model, M, iM, size, door, clash, hot, time, fab, cus, show = 1 }) {
      this.look(k); const m = models[model]; if (!m?.va) return; const base = META[model], sc = [size[0] / base.D, size[1] / base.L, size[2] / base.H].map((v) => v * 32767 / 20000);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0.05, 0.05, 0.04, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      const common = (S) => { gl.useProgram(S.P); gl.uniformMatrix4fv(S.u("VP"), false, VP); gl.uniformMatrix4fv(S.u("iM"), false, iM); gl.uniform3f(S.u("half1"), size[0] / 2, size[1] / 2, size[2] / 2); gl.uniform1f(S.u("seatH"), size[2] * 0.72); gl.uniform1f(S.u("backD"), size[0] * 0.3); gl.uniform3fv(S.u("eye"), eye); };
      common(A); bind(0, T.v1, A.u("t1")); bind(1, T.v1wall, A.u("tw")); bind(2, T.v2, A.u("t2")); gl.uniformMatrix4fv(A.u("P1"), false, P1); gl.uniformMatrix4fv(A.u("P2"), false, P2); gl.uniform3fv(A.u("K"), LIGHT.scale); gl.uniform1f(A.u("k"), k); gl.uniform2fv(A.u("door"), door); gl.uniform3fv(A.u("clash"), clash); gl.uniform1f(A.u("hot"), hot); gl.uniform1f(A.u("time"), time); gl.uniform1f(A.u("aoK"), show);
      gl.bindVertexArray(room); for (const [, s, n] of range) gl.drawArrays(gl.TRIANGLES, s, n);
      common(Z); gl.uniformMatrix4fv(Z.u("M"), false, M); gl.uniform3fv(Z.u("size"), sc); bind(0, m.tex, Z.u("ao")); gl.uniform3fv(Z.u("fab"), lin(fab)); gl.uniform3fv(Z.u("cus"), lin(cus)); gl.uniform3fv(Z.u("sh"), LIGHT.sh); gl.uniform1fv(Z.u("ys"), LIGHT.ys);
      gl.bindVertexArray(m.va);
      // reflection in the polished floor: the same sofa upside down, seen through the floor. Its own depth first, then colour.
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(Z.u("mirror"), -1); gl.disable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.enable(gl.DEPTH_TEST); gl.depthRange(0, 0.5); gl.drawElements(gl.TRIANGLES, m.i, gl.UNSIGNED_SHORT, 0); gl.depthRange(0, 1); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT); gl.colorMask(false, false, false, false); gl.useProgram(A.P); gl.bindVertexArray(room); gl.drawArrays(gl.TRIANGLES, 0, vert.length / 7); gl.colorMask(true, true, true, true); gl.useProgram(Z.P); gl.bindVertexArray(m.va);
      gl.disable(gl.BLEND); gl.uniform1f(Z.u("mirror"), 1); gl.drawElements(gl.TRIANGLES, m.i, gl.UNSIGNED_SHORT, 0);
    },
  };
}
