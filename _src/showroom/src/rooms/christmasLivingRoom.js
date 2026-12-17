// Room 1: a cozy Christmas living room in the evening (v2).
// Reference: "rustic stone hearth lounge" / "organic modern" cozy Christmas rooms: cognac leather sofa facing
// the fire, green velvet + tartan textiles, wood coffee table with candles and mugs, thick wool rug, 2200K lights.
// A room module returns { slots, views, defaults, startView, bounds, update } and builds into viewer.scene.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { place } from '../viewer/assets.js';
import { GIFT_POS } from '../viewer/easterEgg.js';
import { applyBake, roomProbe, fireUniforms } from '../viewer/bake.js';
import { createFire, createChristmasTree, createGarland, createCandle, createWindowNight, createGift, createTableLamp, createFloorLamp, rng } from '../viewer/effects.js';

const W = 7.2, D = 6.4, H = 2.8;
const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
const CH = { x0: -1.05, x1: 1.05, front: Z0 + 0.48 };
const OPEN = { x0: -0.45, x1: 0.45, y0: 0.2, y1: 0.82 };
const WIN = { x0: -3.12, x1: -1.92, y0: 0.55, y1: 2.45 };
const WAIN = 0.95; // wainscoting height

export const meta = { id: 'christmas-living-room', name: 'Christmas Living Room', season: 'christmas' };

export const slots = [
  { id: 'mantel', label: 'Above the fireplace', position: [0, 1.9, CH.front + 0.004], rotationY: 0, maxHeight: 0.86, maxWidth: 0.95, viewDistance: 2.4, viewHeight: 1.5 },
  { id: 'gallery-center', label: 'Gallery wall, center', position: [X0 + 0.004, 1.66, 0.1], rotationY: Math.PI / 2, maxHeight: 0.82, maxWidth: 0.75, viewDistance: 2.6, viewHeight: 1.45 },
  { id: 'gallery-left', label: 'Gallery wall, left', position: [X0 + 0.004, 1.66, 0.84], rotationY: Math.PI / 2, maxHeight: 0.56, maxWidth: 0.5, viewDistance: 1.9, viewHeight: 1.45 },
  { id: 'gallery-right', label: 'Gallery wall, right', position: [X0 + 0.004, 1.66, -0.64], rotationY: Math.PI / 2, maxHeight: 0.56, maxWidth: 0.5, viewDistance: 1.9, viewHeight: 1.45 },
  { id: 'sideboard', label: 'Over the console', position: [X1 - 0.004, 1.55, 0.9], rotationY: -Math.PI / 2, maxHeight: 0.95, maxWidth: 1.0, viewDistance: 2.4, viewHeight: 1.4, finish: 'oak' },
];

export const views = {
  room: { label: 'Room', position: [2.55, 1.62, 2.75], target: [-0.35, 0.85, -1.55], minDistance: 1.2, maxDistance: 6.0,
    portrait: { position: [1.6, 1.55, 2.95], target: [0.35, 0.95, -2.2] } },
  sofa: { label: 'Sofa & fire', position: [1.95, 1.18, 2.0], target: [-0.55, 0.8, -1.35], minDistance: 1.0, maxDistance: 4.8 },
  fireplace: { label: 'Fireplace', position: [0.0, 1.45, 0.1], target: [0, 1.25, -2.7], minDistance: 1.0, maxDistance: 3.4 },
  gallery: { label: 'Gallery wall', position: [-0.6, 1.45, 0.35], target: [-3.6, 1.35, 0.1], minDistance: 1.0, maxDistance: 3.4 },
  tree: { label: 'Tree', position: [0.55, 1.4, -1.5], target: [2.45, 1.15, -2.25], minDistance: 0.8, maxDistance: 3.6 },
  sideboard: { label: 'Console', position: [1.9, 1.42, 0.9], target: [3.6, 1.25, 0.9], minDistance: 1.0, maxDistance: 3.0 },
};

export const defaults = { mantel: 'cf01', 'gallery-center': 'cf06', 'gallery-left': 'cf02', 'gallery-right': 'cf04', sideboard: 'ts04' };

function boxUV(geo, w, h, d) {
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  uv.needsUpdate = true;
  return geo;
}
function box(w, h, d, mat, x, y, z, { cast = true, receive = true, uv = true } = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (uv) boxUV(g, w, h, d);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
function wall(w, h, mat, holes = [], x0 = -w / 2, y0 = 0) {
  const s = new THREE.Shape();
  s.moveTo(x0, y0); s.lineTo(x0 + w, y0); s.lineTo(x0 + w, y0 + h); s.lineTo(x0, y0 + h); s.closePath();
  for (const [a, b, c, d] of holes) { const p = new THREE.Path(); p.moveTo(a, b); p.lineTo(a, d); p.lineTo(c, d); p.lineTo(c, b); p.closePath(); s.holes.push(p); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
  m.receiveShadow = true; m.castShadow = true;
  return m;
}
const rb = (w, h, d, r, mat, seg = 5) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat); m.castShadow = true; m.receiveShadow = true; return m; };

let blobTex = null;
function contactShadow(x, z, w, d, opacity = 0.55, rotY = 0, y = 0.016) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(0.5, 'rgba(0,0,0,0.6)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, color: 0x0d0805 })); m.userData.blob = true;
  m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, y, z); m.renderOrder = 1;
  return m;
}

/** woven tartan (canvas) for the throw blanket and one cushion */
function tartanTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#6d1b1f'; g.fillRect(0, 0, 256, 256);
  const bands = [[0, 64, 'rgba(20,48,32,0.85)'], [96, 20, 'rgba(20,48,32,0.75)'], [150, 6, 'rgba(214,180,106,0.8)'], [180, 40, 'rgba(15,20,18,0.55)'], [236, 4, 'rgba(240,226,200,0.7)']];
  for (const [p, w, col] of bands) { g.fillStyle = col; g.fillRect(p, 0, w, 256); g.fillRect(0, p, 256, w); }
  // twill texture
  g.globalAlpha = 0.12; g.strokeStyle = '#000';
  for (let i = -256; i < 256; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

/** thick ribbed wool rug with a darker border */
function rugTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#b9a58a'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) { g.fillStyle = y % 8 ? 'rgba(255,245,225,0.10)' : 'rgba(60,40,20,0.10)'; g.fillRect(0, y, 512, 2); }
  g.strokeStyle = 'rgba(92,60,38,0.75)'; g.lineWidth = 14; g.strokeRect(22, 22, 468, 468);
  g.strokeStyle = 'rgba(92,60,38,0.45)'; g.lineWidth = 4; g.strokeRect(46, 46, 420, 420);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export async function createRoom(viewer) {
  const { scene, assets, quality } = viewer;
  const high = quality === 'high';
  const updaters = [];
  const root = new THREE.Group();
  root.name = 'christmas-living-room';
  scene.add(root);

  // ---------------------------------------------------------------- materials
  const plasterNor = assets.texture('assets/textures/painted_plaster_wall/nor.webp', { repeat: [0.5, 0.5] });
  const upperWall = new THREE.MeshStandardMaterial({ color: 0xd9c8b0, roughness: 0.95, normalMap: plasterNor, normalScale: new THREE.Vector2(0.35, 0.35) });
  const panelPaint = new THREE.MeshStandardMaterial({ color: 0x7d7262, roughness: 0.7 });       // warm taupe wainscoting
  const chimneyMat = new THREE.MeshStandardMaterial({ color: 0xcdbca4, roughness: 0.95, normalMap: plasterNor, normalScale: new THREE.Vector2(0.6, 0.6) });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xe8ddd0, roughness: 0.95 });
  const floorMat = assets.pbr('herringbone_parquet', { repeat: [0.4, 0.4], color: 0xb8a690, normalScale: 0.9 });
  floorMat.roughnessMap = null; floorMat.metalnessMap = null; floorMat.roughness = 0.5; floorMat.envMapIntensity = 0.5;
  const stone = assets.pbr('stacked_stone_wall', { repeat: [1.0, 1.0], color: 0xbfb2a2 });
  const oak = assets.pbr('oak_veneer_01', { repeat: [1, 1], color: 0x9c7650 });
  const darkWood = assets.pbr('rosewood_veneer1', { repeat: [1, 1], color: 0x9a7a62 });
  const bark = assets.pbr('bark_brown_02', { repeat: [1, 2], color: 0x9a8270 });
  // cognac leather: scanned leather normal + roughness, clean warm colour
  const leatherArm = assets.texture('assets/textures/brown_leather/arm.webp', { repeat: [1.6, 1.6] });
  const leather = new THREE.MeshPhysicalMaterial({ color: 0xa65f30, roughness: 0.75, roughnessMap: leatherArm,
    normalMap: assets.texture('assets/textures/brown_leather/nor.webp', { repeat: [1.6, 1.6] }), normalScale: new THREE.Vector2(0.9, 0.9), clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const fleeceNor = assets.texture('assets/textures/knitted_fleece/nor.webp', { repeat: [3, 3] });
  const woolNor = assets.texture('assets/textures/poly_wool_herringbone/nor.webp', { repeat: [2.2, 2.2] });
  const velvet = (hex) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.8, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(hex).offsetHSL(0, 0, 0.22) });
  const tartan = new THREE.MeshStandardMaterial({ map: tartanTexture(), roughness: 1, normalMap: woolNor, normalScale: new THREE.Vector2(0.9, 0.9) });
  tartan.map.repeat.set(2, 2);
  const knit = new THREE.MeshStandardMaterial({ color: 0xe9dcc6, roughness: 1, normalMap: fleeceNor, normalScale: new THREE.Vector2(1.6, 1.6) });
  const soot = new THREE.MeshStandardMaterial({ color: 0x120d0a, roughness: 1 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x8a7e6d, roughness: 0.6 });
  const ceilTrim = new THREE.MeshStandardMaterial({ color: 0xe6dccd, roughness: 0.7 });
  const blackMetal = new THREE.MeshStandardMaterial({ color: 0x141312, roughness: 0.45, metalness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4f, metalness: 1, roughness: 0.28 });
  const hearthMat = new THREE.MeshStandardMaterial({ color: 0x34302c, roughness: 0.6 });
  const curtainMat = new THREE.MeshStandardMaterial({ color: 0x6f5a45, roughness: 1, normalMap: woolNor, normalScale: new THREE.Vector2(0.8, 0.8), side: THREE.DoubleSide });

  // ---------------------------------------------------------------- shell
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  { const uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W, uv.getY(i) * D); }
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilingMat);
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = H; root.add(ceiling);
  // ceiling beams (warm rustic-modern)
  for (const z of [-1.1, 1.0]) root.add(box(W, 0.14, 0.16, darkWood, 0, H - 0.07, z, { cast: false }));

  // walls: textured plaster above, panelled wainscoting below
  const walls = [
    { len: W, pos: [0, 0, Z0], rot: 0, holes: [[WIN.x0, WIN.y0, WIN.x1, WIN.y1]], skip: [[WIN.x0 - 0.05, WIN.x1 + 0.05], [CH.x0, CH.x1]] },
    { len: D, pos: [X0, 0, 0], rot: Math.PI / 2, holes: [], skip: [] },
    { len: D, pos: [X1, 0, 0], rot: -Math.PI / 2, holes: [], skip: [] },
    { len: W, pos: [0, 0, Z1], rot: Math.PI, holes: [], skip: [] },
  ];
  for (const w of walls) {
    const g = new THREE.Group(); g.position.fromArray(w.pos); g.rotation.y = w.rot; root.add(g);
    g.add(wall(w.len, H, upperWall, w.holes));
    // wainscot panels: a painted board with raised stiles/rails and a cap rail
    const segs = [];
    let start = -w.len / 2;
    const sk = [...w.skip].sort((a, b) => a[0] - b[0]);
    for (const [a, b] of sk) { if (a > start) segs.push([start, a]); start = b; }
    segs.push([start, w.len / 2]);
    for (const [a, b] of segs) {
      const len = b - a; if (len < 0.2) continue;
      const cx = (a + b) / 2;
      g.add(box(len, WAIN, 0.012, panelPaint, cx, WAIN / 2, 0.006, { uv: false, cast: false }));
      g.add(box(len, 0.045, 0.035, panelPaint, cx, WAIN, 0.018, { uv: false }));          // cap rail
      g.add(box(len, 0.13, 0.022, panelPaint, cx, 0.065, 0.011, { uv: false }));           // skirting
      const n = Math.max(1, Math.round(len / 0.75));
      const pw = len / n;
      for (let i = 0; i <= n; i++) g.add(box(0.06, WAIN - 0.18, 0.022, panelPaint, a + i * pw + (i === 0 ? 0.03 : i === n ? -0.03 : 0), 0.13 + (WAIN - 0.18) / 2, 0.016, { uv: false }));
      g.add(box(len, 0.06, 0.022, panelPaint, cx, 0.16, 0.016, { uv: false }));
      g.add(box(len, 0.06, 0.022, panelPaint, cx, WAIN - 0.06, 0.016, { uv: false }));
      // beveled inner moulding lines
      for (let i = 0; i < n; i++) {
        const px = a + (i + 0.5) * pw, iw = pw - 0.2, ih = WAIN - 0.42;
        for (const [ww, hh, ox, oy] of [[iw, 0.014, 0, ih / 2], [iw, 0.014, 0, -ih / 2], [0.014, ih, iw / 2, 0], [0.014, ih, -iw / 2, 0]]) {
          g.add(box(ww, hh, 0.014, panelPaint, px + ox, 0.16 + 0.03 + (WAIN - 0.12) / 2 - 0.05 + oy, 0.026, { uv: false, cast: false }));
        }
      }
    }
    g.add(box(w.len, 0.07, 0.06, ceilTrim, 0, H - 0.035, 0.03, { uv: false, cast: false }));
  }

  // ---------------------------------------------------------------- chimney breast + fireplace (stone, floor to ceiling)
  const chW = CH.x1 - CH.x0, chD = CH.front - Z0;
  const chFront = wall(chW, H, chimneyMat, [[OPEN.x0, OPEN.y0, OPEN.x1, OPEN.y1]]);
  chFront.position.z = CH.front; root.add(chFront);
  { const s1 = wall(chD, H, chimneyMat, [], 0); s1.rotation.y = -Math.PI / 2; s1.position.set(CH.x0, 0, Z0); root.add(s1);
    const s2 = wall(chD, H, chimneyMat, [], 0); s2.rotation.y = Math.PI / 2; s2.position.set(CH.x1, 0, CH.front); root.add(s2); }
  const sz = CH.front + 0.04, sd = 0.08, top = 1.12, sx0 = -0.78, sx1 = 0.78;
  root.add(box(OPEN.x0 - sx0, top, sd, stone, (sx0 + OPEN.x0) / 2, top / 2, sz));
  root.add(box(sx1 - OPEN.x1, top, sd, stone, (sx1 + OPEN.x1) / 2, top / 2, sz));
  root.add(box(OPEN.x1 - OPEN.x0, top - OPEN.y1, sd, stone, 0, (top + OPEN.y1) / 2, sz));
  root.add(box(OPEN.x1 - OPEN.x0, OPEN.y0, sd, stone, 0, OPEN.y0 / 2, sz));
  const fbBack = Z0 + 0.1, fbD = CH.front - fbBack, fbW = OPEN.x1 - OPEN.x0, fbH = OPEN.y1 - OPEN.y0;
  root.add(box(fbW, fbH, 0.02, soot, 0, OPEN.y0 + fbH / 2, fbBack, { uv: false }));
  root.add(box(0.02, fbH, fbD, soot, OPEN.x0, OPEN.y0 + fbH / 2, fbBack + fbD / 2, { uv: false }));
  root.add(box(0.02, fbH, fbD, soot, OPEN.x1, OPEN.y0 + fbH / 2, fbBack + fbD / 2, { uv: false }));
  root.add(box(fbW, 0.02, fbD, soot, 0, OPEN.y1, fbBack + fbD / 2, { uv: false }));
  root.add(box(fbW, 0.02, fbD, soot, 0, OPEN.y0, fbBack + fbD / 2, { uv: false }));
  root.add(box(1.9, 0.08, 0.55, hearthMat, 0, 0.04, CH.front + 0.27, { uv: false }));
  root.add(box(2.0, 0.16, 0.28, darkWood, 0, 1.2, CH.front + 0.14));   // chunky timber mantel
  const fire = createFire({ width: 0.66, height: 0.55, quality, barkMaterial: bark, intensity: high ? 9 : 7 });
  fire.group.position.set(0, OPEN.y0 + 0.01, fbBack + fbD * 0.5);
  root.add(fire.group); updaters.push(fire.update);
  // firewood stack + basket beside the hearth
  for (let i = 0; i < 7; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.42, 12), bark);
    log.rotation.x = Math.PI / 2; log.position.set(1.28 + (i % 3) * 0.1 + (i >= 3 ? 0.05 : 0) - (i >= 6 ? 0.05 : 0), 0.06 + Math.floor(i / 3) * 0.09, CH.front + 0.3);
    log.castShadow = true; log.receiveShadow = true; root.add(log);
  }

  // mantel styling: garland, brass candlesticks with tapers, pillar candles
  const mz = CH.front + 0.2, my = 1.28;
  const garland = createGarland(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.0, 1.1, mz + 0.1), new THREE.Vector3(-1.05, 1.2, mz + 0.06), new THREE.Vector3(-0.95, my + 0.04, mz),
    new THREE.Vector3(-0.45, my + 0.06, mz - 0.01), new THREE.Vector3(0, my + 0.05, mz), new THREE.Vector3(0.45, my + 0.06, mz - 0.01),
    new THREE.Vector3(0.95, my + 0.04, mz), new THREE.Vector3(1.05, 1.2, mz + 0.06), new THREE.Vector3(1.0, 1.1, mz + 0.1)]), { quality });
  root.add(garland.group); updaters.push(garland.update);
  [[-0.72, 0.3], [-0.6, 0.24], [0.62, 0.28]].forEach(([x, hgt], i) => {
    const stick = new THREE.Mesh(new THREE.LatheGeometry([[0.035, 0], [0.04, 0.01], [0.012, 0.03], [0.01, 0.1], [0.02, 0.12], [0.012, 0.14]].map(([a, b]) => new THREE.Vector2(a, b)), 20), brass);
    stick.position.set(x, 1.28, CH.front + 0.09); stick.castShadow = true; root.add(stick);
    const c = createCandle({ height: hgt - 0.14, radius: 0.011, seed: i + 1 });
    c.group.position.set(x, 1.42, CH.front + 0.09); root.add(c.group); updaters.push(c.update);
  });
  [[0.75, 0.16, 0.045], [0.84, 0.11, 0.04]].forEach(([x, hgt, r], i) => {
    const c = createCandle({ height: hgt, radius: r, seed: 5 + i }); c.group.position.set(x, 1.28, CH.front + 0.1); root.add(c.group); updaters.push(c.update);
  });

  // ---------------------------------------------------------------- window with night snow + heavy curtains
  const wcx = (WIN.x0 + WIN.x1) / 2, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0, reveal = 0.2;
  const revealMat = upperWall;
  root.add(box(0.03, wh, reveal, revealMat, WIN.x0 + 0.015, WIN.y0 + wh / 2, Z0 - reveal / 2, { uv: false }));
  root.add(box(0.03, wh, reveal, revealMat, WIN.x1 - 0.015, WIN.y0 + wh / 2, Z0 - reveal / 2, { uv: false }));
  root.add(box(ww, 0.03, reveal, revealMat, wcx, WIN.y1 - 0.015, Z0 - reveal / 2, { uv: false }));
  root.add(box(ww + 0.14, 0.04, reveal + 0.08, oak, wcx, WIN.y0, Z0 - reveal / 2 + 0.04));
  const fz = Z0 - reveal + 0.03, fw = 0.045;
  root.add(box(ww, fw, 0.05, blackMetal, wcx, WIN.y0 + fw / 2 + 0.02, fz, { uv: false }));
  root.add(box(ww, fw, 0.05, blackMetal, wcx, WIN.y1 - fw / 2, fz, { uv: false }));
  root.add(box(fw, wh, 0.05, blackMetal, WIN.x0 + fw / 2 + 0.02, WIN.y0 + wh / 2, fz, { uv: false }));
  root.add(box(fw, wh, 0.05, blackMetal, WIN.x1 - fw / 2 - 0.02, WIN.y0 + wh / 2, fz, { uv: false }));
  root.add(box(0.03, wh, 0.04, blackMetal, wcx, WIN.y0 + wh / 2, fz, { uv: false }));
  root.add(box(ww, 0.03, 0.04, blackMetal, wcx, WIN.y1 - 0.5, fz, { uv: false }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshPhysicalMaterial({ color: 0x9fb4c8, roughness: 0.04, transparent: true, opacity: 0.1, depthWrite: false }));
  glass.position.set(wcx, WIN.y0 + wh / 2, fz - 0.005); root.add(glass);
  const night = createWindowNight({ width: ww, height: wh, depth: 1.6 });
  night.group.position.set(wcx, WIN.y0 + wh / 2, fz - 0.03);
  root.add(night.group); updaters.push(night.update);
  for (const cx of [WIN.x0 - 0.16, WIN.x1 + 0.16]) {
    const g = new THREE.PlaneGeometry(0.5, 2.62, 60, 8);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setZ(i, 0.045 * Math.sin(x * 46 + y * 0.6) + 0.012 * Math.sin(x * 117) + (y < -1.2 ? 0.02 * (-1.2 - y) : 0));
    }
    g.computeVertexNormals();
    const c = new THREE.Mesh(g, curtainMat);
    c.position.set(cx, 2.66 - 1.31, Z0 + 0.11); c.castShadow = true; c.receiveShadow = true; root.add(c);
  }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, ww + 1.0, 12), brass);
  rod.rotation.z = Math.PI / 2; rod.position.set(wcx, 2.68, Z0 + 0.11); root.add(rod);

  // ---------------------------------------------------------------- seating group facing the fire
  // cognac leather sofa (procedural, deep cushions), its back to the room entrance
  const sofa = new THREE.Group();
  const sw = 2.25, sdp = 1.0;
  const baseM = rb(sw, 0.24, sdp, 0.05, leather); baseM.position.set(0, 0.22, 0); sofa.add(baseM);
  for (const x of [-1, 1]) { const arm = rb(0.22, 0.58, sdp, 0.09, leather); arm.position.set(x * (sw / 2 - 0.11), 0.39, 0); sofa.add(arm); }
  const backM = rb(sw - 0.02, 0.5, 0.24, 0.09, leather); backM.position.set(0, 0.56, sdp / 2 - 0.12); sofa.add(backM);
  const cw = (sw - 0.44) / 2;
  for (let i = 0; i < 2; i++) {
    const x = -sw / 2 + 0.22 + cw * (i + 0.5);
    const seat = rb(cw - 0.01, 0.17, sdp - 0.26, 0.07, leather); seat.position.set(x, 0.42, -0.1); sofa.add(seat);
    const bc = rb(cw - 0.02, 0.46, 0.2, 0.09, leather); bc.position.set(x, 0.72, sdp / 2 - 0.3); bc.rotation.x = -0.18; sofa.add(bc);
  }
  for (const [x, z] of [[-1.0, -0.4], [1.0, -0.4], [-1.0, 0.4], [1.0, 0.4]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.1, 10), darkWood); leg.position.set(x, 0.05, z); leg.castShadow = true; sofa.add(leg);
  }
  // cushions: green velvet, tartan, rust velvet
  [[-0.78, velvet(0x1d3a2a), 0.25], [-0.45, tartan, -0.12], [0.5, velvet(0x8a3b23), 0.15], [0.82, velvet(0x1d3a2a), -0.22]].forEach(([x, m, rot]) => {
    const pz = rb(0.44, 0.44, 0.14, 0.07, m, 6); pz.position.set(x, 0.72, sdp / 2 - 0.42); pz.rotation.set(-0.25, rot, rot * 0.3); pz.scale.set(1, 1, 1);
    sofa.add(pz);
  });
  // tartan throw draped over the right arm
  {
    const g = new THREE.PlaneGeometry(0.62, 1.1, 24, 40);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      // fold over the arm: top part lies on the arm, rest hangs down outside and inside
      const v = (y + 0.55) / 1.1; // 0..1
      let px, py;
      if (v < 0.35) { px = 0.12 + 0.02 * Math.sin(x * 20); py = 0.68 - (0.35 - v) * 1.5; px += 0.02; }
      else if (v < 0.6) { const k = (v - 0.35) / 0.25; px = 0.12 - k * 0.26; py = 0.69 + Math.sin(k * Math.PI) * 0.03; }
      else { px = -0.15 - 0.02 * Math.sin(x * 16); py = 0.66 - (v - 0.6) * 0.5; }
      p.setXYZ(i, px, py, x + 0.025 * Math.sin(y * 9));
    }
    g.computeVertexNormals();
    const throwM = new THREE.Mesh(g, tartan.clone()); throwM.material.side = THREE.DoubleSide;
    throwM.castShadow = true; throwM.receiveShadow = true;
    throwM.position.set(sw / 2 - 0.1, 0, -0.05);
    sofa.add(throwM);
  }
  // chunky knit blanket folded on the left seat
  { const k1 = rb(0.5, 0.09, 0.42, 0.04, knit); k1.position.set(-0.55, 0.555, -0.18); k1.rotation.y = 0.15; sofa.add(k1); }
  sofa.position.set(0, 0, 0.95); sofa.name = 'sofa';
  root.add(sofa);

  // big wool rug under the whole group
  const rug = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.02, 3.0, 2, 0.008),
    new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1, normalMap: fleeceNor, normalScale: new THREE.Vector2(1.4, 1.4) }));
  rug.position.set(0, 0.01, -0.45); rug.receiveShadow = true; root.add(rug);

  // wood coffee table with a candle tray, mugs, books and a brass bowl
  const tableTop = 0.44;
  root.add(rb(1.25, 0.07, 0.7, 0.02, darkWood).translateX(0).translateY(tableTop - 0.035).translateZ(-0.6));
  root.add(rb(1.15, 0.05, 0.6, 0.015, darkWood).translateY(0.12).translateZ(-0.6));
  for (const [x, z] of [[-0.56, -0.88], [0.56, -0.88], [-0.56, -0.32], [0.56, -0.32]]) root.add(box(0.06, tableTop - 0.07, 0.06, darkWood, x, (tableTop - 0.07) / 2, z, { uv: false }));
  const tray = rb(0.5, 0.03, 0.26, 0.012, oak); tray.position.set(-0.22, tableTop + 0.015, -0.62); root.add(tray);
  const amber = new THREE.MeshPhysicalMaterial({ color: 0xc87a2a, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.5, depthWrite: false });
  [[-0.36, 0.13], [-0.22, 0.09], [-0.08, 0.11]].forEach(([x, hgt], i) => {
    const c = createCandle({ height: hgt * 0.6, radius: 0.03, seed: 30 + i }); c.group.position.set(x, tableTop + 0.03, -0.62); root.add(c.group); updaters.push(c.update);
    const glassC = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.04, hgt, 24, 1, true), amber);
    glassC.position.set(x, tableTop + 0.03 + hgt / 2, -0.62); root.add(glassC);
  });
  const mugMat = new THREE.MeshPhysicalMaterial({ color: 0xece2d2, roughness: 0.3, clearcoat: 0.6 });
  [[0.25, -0.48, 0.4], [0.4, -0.7, -0.9]].forEach(([x, z, ry]) => {
    const m = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.1, 24), mugMat); cup.position.y = 0.05; m.add(cup);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.036, 20), new THREE.MeshStandardMaterial({ color: 0x3a2214, roughness: 0.2 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.09; m.add(coffee);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 8, 16, Math.PI * 1.3), mugMat); handle.position.set(0.045, 0.05, 0); handle.rotation.z = -Math.PI * 0.65; m.add(handle);
    m.position.set(x, tableTop, z); m.rotation.y = ry; m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); root.add(m);
  });
  const bookMats = [0x1f3a2c, 0x8a7a64, 0x6b2a2a, 0x2c2a33].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  [[0.32, 0.045, 0.24, 0], [0.28, 0.035, 0.21, 1], [0.25, 0.04, 0.19, 2]].reduce((y, [w, h, d, k]) => {
    const b = box(w, h, d, bookMats[k], 0.35, y + h / 2, -0.62, { uv: false }); b.rotation.y = -0.2 + k * 0.12; root.add(b); return y + h;
  }, tableTop);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), brass);
  bowl.material = brass.clone(); bowl.material.side = THREE.DoubleSide;
  bowl.position.set(-0.45, tableTop + 0.1 - 0.01, -0.42); bowl.scale.set(1, 0.55, 1); root.add(bowl);
  for (let i = 0; i < 6; i++) {
    const pc = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.9 }));
    pc.position.set(-0.45 + Math.cos(i) * 0.05, tableTop + 0.06, -0.42 + Math.sin(i) * 0.05); pc.rotation.set(Math.PI / 2, 0, i); root.add(pc);
  }

  // loaded furniture (Poly Haven CC0)
  const [chair, ottoman2, cabinet, plant, vase, lantern, sideTable, sideTable2, ottoman] = await Promise.all([
    'mid_century_lounge_chair', 'Ottoman_01', 'modern_wooden_cabinet', 'potted_plant_02',
    'ceramic_vase_01', 'Lantern_01', 'side_table_tall_01', 'side_table_tall_01', 'Ottoman_01'].map((n) => assets.model(n)));
  // the lounge chairs face toward +z in the source model; angle them toward the table
  root.add(place(chair, { x: -1.75, z: -1.25, rotY: -Math.PI * 0.5 + 0.35 }));
  root.add(place(ottoman2, { x: 1.7, z: -0.6, rotY: -0.4, scale: 0.75 }));
  root.add(place(ottoman, { x: -1.7, z: -0.35, rotY: 0.3, scale: 0.7 }));
  root.add(place(cabinet, { x: X0 + 0.27, z: 0.1, rotY: Math.PI / 2, fitWidth: 1.9 }));
  root.add(place(plant, { x: X1 - 0.45, z: 2.4, fitHeight: 1.15 }));
  root.add(place(sideTable, { x: -1.4, z: 1.0 }));
  root.add(place(sideTable2, { x: -3.2, z: -2.75 }));
  const stTop = new THREE.Box3().setFromObject(sideTable).max.y;
  const st2Top = new THREE.Box3().setFromObject(sideTable2).max.y;
  root.add(place(lantern, { x: -3.2, z: -2.75, y: st2Top }));
  const cabTop = new THREE.Box3().setFromObject(cabinet).max.y;
  root.add(place(vase, { x: X0 + 0.28, z: -0.75, y: cabTop, fitHeight: 0.34 }));
  // books + candles on the gallery cabinet
  [[0.9, 0.2], [1.02, 0.15]].forEach(([z, hgt], i) => { const c = createCandle({ height: hgt, radius: 0.035, seed: 40 + i }); c.group.position.set(X0 + 0.3, cabTop, z); root.add(c.group); updaters.push(c.update); });
  [[0.3, 0.05], [0.26, 0.04]].reduce((y, [w, h], k) => { const b = box(0.22, h, w, bookMats[k + 1], X0 + 0.3, y + h / 2, 0.45, { uv: false }); root.add(b); return y + h; }, cabTop);

  // console table on the right wall with lamp
  const conTop = 0.8;
  root.add(box(0.36, 0.05, 1.5, oak, X1 - 0.2, conTop - 0.025, 0.9));
  for (const z of [0.2, 1.6]) root.add(box(0.05, conTop - 0.05, 0.3, oak, X1 - 0.2, (conTop - 0.05) / 2, z, { uv: false }));
  root.add(box(0.3, 0.03, 1.4, oak, X1 - 0.2, 0.18, 0.9));
  const conLamp = createTableLamp({ quality, intensity: high ? 1.8 : 1.5, height: 0.58 });
  conLamp.position.set(X1 - 0.22, conTop, 0.3); root.add(conLamp);
  [[1.45, 0.12], [1.55, 0.09]].forEach(([z, hgt], i) => { const c = createCandle({ height: hgt, radius: 0.04, seed: 50 + i }); c.group.position.set(X1 - 0.2, conTop, z); root.add(c.group); updaters.push(c.update); });
  for (let i = 0; i < 3; i++) root.add(place(createGift({ w: 0.24 + i * 0.05, h: 0.16 + i * 0.03, d: 0.22, paper: [0xe8dfcf, 0x6b1f24, 0x1f3a2c][i], ribbon: [0x6b1f24, 0xd4b46a, 0xe8dfcf][i], metallic: i === 1, seed: 60 + i }), { x: X1 - 0.22, z: 0.75 + i * 0.28, y: 0.195 }));

  // lamps around the sofa
  const tLamp = createTableLamp({ quality, intensity: high ? 2.0 : 1.7 });
  tLamp.position.set(-1.4, stTop, 1.0); root.add(tLamp);
  const fLamp = createFloorLamp({ quality, intensity: high ? 2.2 : 1.8 });
  fLamp.position.set(-2.6, 0, -2.0); root.add(fLamp);

  // ---------------------------------------------------------------- Christmas tree + skirt + gifts
  const tree = createChristmasTree({ height: 2.35, radius: 0.86, quality });
  tree.group.position.set(2.45, 0, -2.25);
  root.add(tree.group); updaters.push(tree.update);
  {
    const g = new THREE.CylinderGeometry(0.66, 0.72, 0.05, 72, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const a = Math.atan2(z, x); const k = 1 + 0.04 * Math.sin(a * 14); if (Math.hypot(x, z) > 0.3) { p.setX(i, x * k); p.setZ(i, z * k); } }
    g.computeVertexNormals();
    const skirt = new THREE.Mesh(g, knit); skirt.position.set(2.45, 0.025, -2.25); skirt.receiveShadow = true; root.add(skirt);
  }
  const giftSpecs = [
    [1.72, -1.6, 0.36, 0.26, 0.3, 0x6b1f24, 0xd4b46a, true], [2.05, -1.42, 0.26, 0.2, 0.26, 0xe8dfcf, 0x6b1f24, false],
    [1.6, -2.0, 0.28, 0.34, 0.24, 0x1f3a2c, 0xd4b46a, true], [2.9, -1.48, 0.42, 0.22, 0.32, 0xb58b5a, 0xe8dfcf, false],
    [2.58, -1.38, 0.22, 0.16, 0.22, 0x8f2d2d, 0xe8dfcf, false], [3.15, -1.8, 0.3, 0.28, 0.3, 0xe8dfcf, 0x1f3a2c, false],
    [2.35, -1.45, 0.18, 0.12, 0.18, 0xd4b46a, 0x6b1f24, false],
  ];
  giftSpecs.forEach(([x, z, w, h, d, paper, ribbon, metallic], i) => {
    const gft = createGift({ w, h, d, paper, ribbon, metallic, seed: 70 + i });
    gft.position.set(x, 0.0, z); gft.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    root.add(gft);
  });

  // v5 easter egg: a special golden-wrapped gift in front of the tree's gift pile (live, not baked)
  const eggGift = createGift({ w: 0.3, h: 0.24, d: 0.27, paper: 0xd9a93f, ribbon: 0x8e1f2a, metallic: true, seed: 91 });
  eggGift.position.set(GIFT_POS.x, 0, GIFT_POS.z);
  eggGift.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  root.add(eggGift);

  // contact shadows (soft AO stand-in)
  [[0, 0.95, 2.6, 1.35, 0.7], [0, -0.6, 1.5, 0.95, 0.5], [-1.75, -1.25, 1.1, 1.1, 0.55], [1.25, -0.75, 0.75, 0.75, 0.5],
   [X0 + 0.3, 0.1, 0.8, 2.1, 0.55], [2.45, -2.25, 1.9, 1.9, 0.6], [X1 - 0.2, 0.9, 0.6, 1.7, 0.45], [0, CH.front + 0.3, 2.1, 0.8, 0.4],
   [-1.4, 1.0, 0.6, 0.6, 0.5], [-1.25, -0.45, 0.7, 0.7, 0.45], [X1 - 0.45, 2.4, 0.8, 0.8, 0.5]].forEach(([x, z, w, d, o]) => root.add(contactShadow(x, z, w, d, o)));

  // ---------------------------------------------------------------- evening lighting (2200-2700K, low ambient)
  scene.environment = await assets.environment('assets/hdri/lythwood_lounge_1k.hdr');
  scene.environmentIntensity = 0.05;
  root.add(new THREE.HemisphereLight(0xffd7aa, 0x3a2a1c, high ? 0.16 : 0.22));
  // picture lights: narrow warm spots on the art only
  const spot = (pos, target, intensity, angle, shadow) => {
    const s = new THREE.SpotLight(0xffc98f, intensity, 6, angle, 0.9, 2);
    s.position.fromArray(pos); s.target.position.fromArray(target); s.castShadow = shadow;
    if (shadow) { s.shadow.mapSize.set(1024, 1024); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02; s.shadow.radius = 4; s.shadow.camera.near = 0.2; s.shadow.camera.far = 6; }
    root.add(s, s.target);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.05, 20), brass); ring.rotation.x = Math.PI / 2; ring.position.set(pos[0], H - 0.002, pos[2]); root.add(ring);
    const disk = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.3, 0.8) })); disk.rotation.x = Math.PI / 2; disk.position.set(pos[0], H - 0.003, pos[2]); root.add(disk);
  };
  spot([0, H - 0.01, -1.75], [0, 1.85, CH.front], 4.5, 0.36, high);
  spot([-2.85, H - 0.01, 0.1], [X0, 1.6, 0.1], 4.5, 0.6, high);
  spot([2.85, H - 0.01, 0.9], [X1, 1.45, 0.9], 3.5, 0.48, false);
  // faint cool moonlight through the window
  const moon = new THREE.DirectionalLight(0x8fa8ff, 0.25);
  moon.position.set(wcx + 0.6, 3.6, Z0 - 3.5); moon.target.position.set(-1.6, 0, -0.6); moon.castShadow = high;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 14 });
  moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.03; moon.shadow.radius = 3;
  root.add(moon, moon.target);
  const lanternLight = new THREE.PointLight(0xff9a40, 0.6, 2.5, 2); lanternLight.position.set(-3.2, st2Top + 0.12, -2.75); root.add(lanternLight);

  scene.traverse((o) => { if (o.isMesh && o.material && o.material.transparent) o.castShadow = false; });

  // baked global illumination (Blender Cycles): replaces the procedural static meshes, keeps everything dynamic live
  let baked = null;
  if (new URLSearchParams(location.search).get('bake') !== '0') {
    try {
      baked = await applyBake(viewer, root, { model: 'assets/bake/room_static.glb', lightmap: high ? 'assets/bake/lightmap.webp' : 'assets/bake/lightmap_1k.webp', scale: 2.0, intensity: 1.0, envIntensity: 0.55 });
    } catch (err) { console.warn('baked lighting unavailable, using realtime lights', err); }
  }
  if (baked) {
    scene.traverse((o) => {
      if (!o.isLight) return;
      o.castShadow = false;                         // static shadows are in the lightmap
      if (o.isHemisphereLight) o.intensity *= 0.25; // the room probe now provides the fill
      if (o.isDirectionalLight) o.intensity *= 0.5;
    });
    viewer.renderer.shadowMap.enabled = false;
    scene.environment = roomProbe(viewer, new THREE.Vector3(0.2, 1.35, 0.3));
    scene.environmentIntensity = 1.0;
    updaters.push(() => { fireUniforms.uFlicker.value = fire.light.intensity / (high ? 9 : 7); });
  }

  // floor-plane colliders for first-person walking (x/z in metres; boxes are x0..x1 / z0..z1, circles are x,z,r)
  const walk = {
    area: { minX: X0 + 0.3, maxX: X1 - 0.3, minZ: Z0 + 0.45, maxZ: Z1 - 0.3 }, // allowed eye positions
    colliders: [
      { x0: -1.08, x1: 1.08, z0: Z0 - 1, z1: CH.front + 0.34 },       // chimney, hearth and mantel
      { x0: 1.1, x1: 1.62, z0: Z0 - 1, z1: CH.front + 0.45 },         // firewood stack
      { x: 2.45, z: -2.25, r: 0.95 },                                  // tree and skirt
      { x: GIFT_POS.x, z: GIFT_POS.z, r: 0.25 },                       // v5 hidden golden gift
      ...giftSpecs.map(([x, z, w, , d]) => ({ x, z, r: Math.max(w, d) * 0.72 + 0.03 })),
      { x0: -1.07, x1: 1.07, z0: 0.46, z1: 1.44 },                    // sofa (Poly Haven sofa_02 x1.15, baked)
      { x0: -0.66, x1: 0.66, z0: -0.97, z1: -0.24 },                  // coffee table
      { x: -1.75, z: -1.25, r: 0.5 },                                 // lounge chair
      { x: -1.7, z: -0.35, r: 0.36 }, { x: 1.7, z: -0.6, r: 0.36 }, // ottomans
      { x0: X0, x1: X0 + 0.6, z0: -0.88, z1: 1.08 },                  // cabinet under the gallery wall
      { x0: X1 - 0.6, x1: X1, z0: 0.12, z1: 1.68 },                   // console table
      { x: X1 - 0.45, z: 2.4, r: 0.38 },                              // plant
      { x: -1.4, z: 1.0, r: 0.32 }, { x: -3.2, z: -2.75, r: 0.32 },   // side tables
      { x: -2.6, z: -2.0, r: 0.24 },                                  // floor lamp
    ],
  };

  return {
    meta, slots, views, defaults, startView: 'room', baked: !!baked, easterEggGift: eggGift,
    walk,
    update(t) { for (const u of updaters) u(t); },
    onResize(v) { night.setPixelRatio(v.renderer.getPixelRatio() * (v.renderer.domElement.height / 900)); },
  };
}
