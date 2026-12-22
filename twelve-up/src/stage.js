// Studio for 3D objects: soft boxes for reflections, one key light with shadow, a rim and a fill.
import * as THREE from "three";
export const mobile = () => innerWidth < 820;

function softboxes(renderer, boxes, room) {
  const s = new THREE.Scene(); s.background = new THREE.Color(room);
  for (const [color, power, w, h, pos] of boxes) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(renderer), map = pm.fromScene(s, 0.02).texture; pm.dispose(); return map;
}
const BOXES = [["#ffffff", 7, 7, 3.4, [0, 9, 3]], ["#fff6ea", 5, 2, 8, [-9, 2, 3]], ["#ffffff", 4, 1.6, 8, [9, 2.5, 1]], ["#ffffff", 3, 9, 1.2, [0, 4, -9]], ["#ffffff", 2.2, 1, 5, [-4, 3, 10]]];

// Returns null when the device has no WebGL. The page must still make sense without the canvas.
export function makeStage(canvas, { boxes = BOXES, room = "#4a4a4a", fov = 30, distance = 14 } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); }
  catch { document.documentElement.classList.add("no-3d"); return null; }
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps brand colours true
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.environment = softboxes(renderer, boxes, room);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.15, 2200); camera.position.z = distance;
  const key = new THREE.DirectionalLight("#fff3e2", 2.5); key.position.set(-4.5, 9, 6.5); key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile() ? 1024 : 2048); key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 24 });
  const rim = new THREE.DirectionalLight("#ffffff", 1.5); rim.position.set(6, 3, -5);
  const fill = new THREE.DirectionalLight("#ffffff", 1); fill.position.set(1.5, -2.5, 9);
  scene.add(key, rim, fill);
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile() ? 1.75 : 2));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  };
  resize();
  return { THREE, scene, camera, renderer, key, rim, fill, resize, draw: () => renderer.render(scene, camera) };
}
