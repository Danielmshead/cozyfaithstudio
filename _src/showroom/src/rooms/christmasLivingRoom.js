// Room 1: a cozy, modern living room dressed for Christmas.
// A room module returns { slots, views, startView, bounds, update } and builds its meshes into viewer.scene.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { place } from '../viewer/assets.js';
import { createFire, createChristmasTree, createGarland, createCandle, createWindowNight, rng } from '../viewer/effects.js';

const W = 7.2, D = 6.4, H = 2.8;           // room size (m)
const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
const CH = { x0: -1.0, x1: 1.0, front: Z0 + 0.48 };   // chimney breast
const OPEN = { x0: -0.43, x1: 0.43, y0: 0.18, y1: 0.78 }; // firebox opening
const WIN = { x0: -3.12, x1: -1.92, y0: 0.55, y1: 2.45 };  // window in back wall

export const meta = { id: 'christmas-living-room', name: 'Christmas Living Room', season: 'christmas' };

export const slots = [
  { id: 'mantel', label: 'Above the fireplace', position: [0, 1.88, CH.front + 0.004], rotationY: 0, maxHeight: 0.86, maxWidth: 0.95, viewDistance: 2.5, viewHeight: 1.5 },
  { id: 'gallery-center', label: 'Gallery wall, center', position: [X0 + 0.004, 1.66, 0], rotationY: Math.PI / 2, maxHeight: 0.82, maxWidth: 0.75, viewDistance: 2.7, viewHeight: 1.45 },
  { id: 'gallery-left', label: 'Gallery wall, left', position: [X0 + 0.004, 1.66, 0.74], rotationY: Math.PI / 2, maxHeight: 0.56, maxWidth: 0.5, viewDistance: 1.9, viewHeight: 1.45 },
  { id: 'gallery-right', label: 'Gallery wall, right', position: [X0 + 0.004, 1.66, -0.74], rotationY: Math.PI / 2, maxHeight: 0.56, maxWidth: 0.5, viewDistance: 1.9, viewHeight: 1.45 },
  { id: 'sideboard', label: 'Over the sideboard', position: [X1 - 0.004, 1.5, 0.45], rotationY: -Math.PI / 2, maxHeight: 0.98, maxWidth: 1.0, viewDistance: 2.5, viewHeight: 1.4, finish: 'oak' },
];

export const views = {
  room: { label: 'Room', position: [3.15, 1.68, 2.85], target: [-0.4, 1.05, -1.75], minDistance: 1.2, maxDistance: 6.2,
    portrait: { position: [2.2, 1.6, 2.95], target: [0.9, 1.15, -2.2] } },
  fireplace: { label: 'Fireplace', position: [0.15, 1.45, 0.25], target: [0, 1.3, -2.7], minDistance: 1.0, maxDistance: 3.6 },
  gallery: { label: 'Gallery wall', position: [-0.75, 1.45, 0.25], target: [-3.6, 1.45, 0.0], minDistance: 1.0, maxDistance: 3.4 },
  tree: { label: 'Tree', position: [0.45, 1.4, -0.35], target: [2.45, 1.05, -2.2], minDistance: 1.0, maxDistance: 3.6 },
  sideboard: { label: 'Sideboard', position: [1.1, 1.42, 0.45], target: [3.6, 1.3, 0.45], minDistance: 1.0, maxDistance: 3.0 },
};

export const defaults = { mantel: 'cf01', 'gallery-center': 'cf06', 'gallery-left': 'cf02', 'gallery-right': 'cf04', sideboard: 'ts04' };

/** scale BoxGeometry UVs so textures keep a real-world size (tile = 1 m) */
function boxUV(geo, w, h, d) {
  const uv = geo.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) {
    const i = f * 4 + v;
    uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]);
  }
  uv.needsUpdate = true;
  return geo;
}

function box(w, h, d, mat, x, y, z, { cast = true, receive = true, uv = true } = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (uv) boxUV(g, w, h, d);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** a flat wall from a 2D outline (meters) with optional rectangular holes; UVs are in meters */
function wall(w, h, mat, holes = [], x0 = -w / 2) {
  const s = new THREE.Shape();
  s.moveTo(x0, 0); s.lineTo(x0 + w, 0); s.lineTo(x0 + w, h); s.lineTo(x0, h); s.closePath();
  for (const [a, b, c, d] of holes) {
    const p = new THREE.Path();
    p.moveTo(a, b); p.lineTo(a, d); p.lineTo(c, d); p.lineTo(c, b); p.closePath();
    s.holes.push(p);
  }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat);
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

/** soft contact shadow (ambient occlusion stand-in) under furniture */
let blobTex = null;
function contactShadow(x, z, w, d, opacity = 0.55, rotY = 0, y = 0.014) {
  if (!blobTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    grd.addColorStop(0, 'rgba(0,0,0,1)'); grd.addColorStop(0.55, 'rgba(0,0,0,0.55)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    blobTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity, depthWrite: false, color: 0x1a120c }));
  m.rotation.set(-Math.PI / 2, 0, rotY); m.position.set(x, y, z); m.renderOrder = 1;
  return m;
}

export async function createRoom(viewer) {
  const { scene, assets, quality } = viewer;
  const high = quality === 'high';
  const updaters = [];
  const root = new THREE.Group();
  root.name = 'christmas-living-room';
  scene.add(root);

  // ---------------------------------------------------------------- materials (CC0, Poly Haven)
  const plaster = new THREE.MeshStandardMaterial({ color: 0xf3ece2, roughness: 0.92,
    normalMap: assets.texture('assets/textures/painted_plaster_wall/nor.webp', { repeat: [0.5, 0.5] }), normalScale: new THREE.Vector2(0.18, 0.18) });
  const chimneyPlaster = new THREE.MeshStandardMaterial({ color: 0xe8dfd2, roughness: 0.95,
    normalMap: assets.texture('assets/textures/painted_plaster_wall/nor.webp', { repeat: [0.5, 0.5] }), normalScale: new THREE.Vector2(0.5, 0.5) });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.95 });
  const floorMat = assets.pbr('herringbone_parquet', { repeat: [0.38, 0.38], color: 0xcfc4b6, normalScale: 0.7 });
  floorMat.roughnessMap = null; floorMat.metalnessMap = null; floorMat.roughness = 0.62; floorMat.envMapIntensity = 0.6;
  const stone = assets.pbr('stacked_stone_wall', { repeat: [1.1, 1.1], color: 0xcfc6ba });
  const oak = assets.pbr('oak_veneer_01', { repeat: [1, 1], color: 0xb08a63 });
  const darkOak = assets.pbr('black_oak_veneer', { repeat: [1, 1], color: 0x8a7766 });
  // fabrics: real fabric normal maps with a clean colour (the scanned albedos read too dark and dirty)
  const fabric = new THREE.MeshStandardMaterial({ color: 0xcdc2b2, roughness: 0.95,
    normalMap: assets.texture('assets/textures/poly_wool_herringbone/nor.webp', { repeat: [2.2, 2.2] }), normalScale: new THREE.Vector2(0.9, 0.9) });
  const fleece = new THREE.MeshStandardMaterial({ color: 0xe6ddcf, roughness: 1,
    normalMap: assets.texture('assets/textures/knitted_fleece/nor.webp', { repeat: [2.5, 2.5] }), normalScale: new THREE.Vector2(1.2, 1.2) });
  const bark = assets.pbr('bark_brown_02', { repeat: [1, 2], color: 0x9a8270 });
  const soot = new THREE.MeshStandardMaterial({ color: 0x17110d, roughness: 1 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xf3eee6, roughness: 0.6 });
  const blackMetal = new THREE.MeshStandardMaterial({ color: 0x141312, roughness: 0.45, metalness: 0.6 });
  const hearthMat = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 0.55 });

  // ---------------------------------------------------------------- shell
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  { const uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W, uv.getY(i) * D); }
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  root.add(floor);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), ceilingMat);
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = H;
  root.add(ceiling);

  const back = wall(W, H, plaster, [[WIN.x0, WIN.y0, WIN.x1, WIN.y1]]);
  back.position.z = Z0; root.add(back);
  const left = wall(D, H, plaster); left.rotation.y = Math.PI / 2; left.position.x = X0; root.add(left);
  const right = wall(D, H, plaster); right.rotation.y = -Math.PI / 2; right.position.x = X1; root.add(right);
  const front = wall(W, H, plaster); front.rotation.y = Math.PI; front.position.z = Z1; root.add(front);

  // baseboards + crown
  const bb = 0.1, bt = 0.016;
  root.add(box(W, bb, bt, trim, 0, bb / 2, Z0 + bt / 2, { uv: false }));
  root.add(box(W, bb, bt, trim, 0, bb / 2, Z1 - bt / 2, { uv: false }));
  root.add(box(bt, bb, D, trim, X0 + bt / 2, bb / 2, 0, { uv: false }));
  root.add(box(bt, bb, D, trim, X1 - bt / 2, bb / 2, 0, { uv: false }));
  for (const [w, d, x, z] of [[W, 0.05, 0, Z0 + 0.025], [W, 0.05, 0, Z1 - 0.025], [0.05, D, X0 + 0.025, 0], [0.05, D, X1 - 0.025, 0]]) {
    root.add(box(w, 0.06, d, trim, x, H - 0.03, z, { uv: false, cast: false }));
  }

  // ---------------------------------------------------------------- chimney breast + fireplace
  const chW = CH.x1 - CH.x0, chD = CH.front - Z0;
  const chFront = wall(chW, H, chimneyPlaster, [[OPEN.x0, OPEN.y0, OPEN.x1, OPEN.y1]]);
  chFront.position.z = CH.front; root.add(chFront);
  for (const sx of [CH.x0, CH.x1]) {
    const side = wall(chD, H, chimneyPlaster, [], 0);
    side.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
    side.position.set(sx, 0, sx < 0 ? Z0 : CH.front);
    if (sx > 0) side.position.z = CH.front;
    if (sx < 0) side.position.z = Z0;
    root.add(side);
  }
  root.add(box(0.016, bb, chD, trim, CH.x0 - 0.008, bb / 2, (Z0 + CH.front) / 2, { uv: false }));
  root.add(box(0.016, bb, chD, trim, CH.x1 + 0.008, bb / 2, (Z0 + CH.front) / 2, { uv: false }));

  // stone surround (4 pieces around the opening)
  const sz = CH.front + 0.035, sd = 0.07, top = 1.08, sx0 = -0.72, sx1 = 0.72;
  root.add(box(OPEN.x0 - sx0, top, sd, stone, (sx0 + OPEN.x0) / 2, top / 2, sz));
  root.add(box(sx1 - OPEN.x1, top, sd, stone, (sx1 + OPEN.x1) / 2, top / 2, sz));
  root.add(box(OPEN.x1 - OPEN.x0, top - OPEN.y1, sd, stone, 0, (top + OPEN.y1) / 2, sz));
  root.add(box(OPEN.x1 - OPEN.x0, OPEN.y0, sd, stone, 0, OPEN.y0 / 2, sz));
  // firebox interior
  const fbBack = Z0 + 0.1, fbD = CH.front - fbBack, fbW = OPEN.x1 - OPEN.x0, fbH = OPEN.y1 - OPEN.y0;
  root.add(box(fbW, fbH, 0.02, soot, 0, OPEN.y0 + fbH / 2, fbBack, { uv: false }));
  root.add(box(0.02, fbH, fbD, soot, OPEN.x0, OPEN.y0 + fbH / 2, fbBack + fbD / 2, { uv: false }));
  root.add(box(0.02, fbH, fbD, soot, OPEN.x1, OPEN.y0 + fbH / 2, fbBack + fbD / 2, { uv: false }));
  root.add(box(fbW, 0.02, fbD, soot, 0, OPEN.y1, fbBack + fbD / 2, { uv: false }));
  root.add(box(fbW, 0.02, fbD, soot, 0, OPEN.y0, fbBack + fbD / 2, { uv: false }));
  // hearth + mantel beam
  root.add(box(1.75, 0.07, 0.5, hearthMat, 0, 0.035, CH.front + 0.25, { uv: false }));
  root.add(box(1.9, 0.13, 0.27, oak, 0, 1.145, CH.front + 0.135));

  const fire = createFire({ width: 0.62, height: 0.5, quality, barkMaterial: bark });
  fire.group.position.set(0, OPEN.y0 + 0.01, fbBack + fbD * 0.5);
  root.add(fire.group);
  updaters.push(fire.update);

  // garland + candles on the mantel
  const mz = CH.front + 0.2, my = 1.225;
  const garland = createGarland(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.97, 0.86, mz + 0.03), new THREE.Vector3(-0.99, 1.08, mz + 0.03), new THREE.Vector3(-0.9, my + 0.04, mz),
    new THREE.Vector3(-0.45, my + 0.05, mz - 0.01), new THREE.Vector3(0, my + 0.045, mz), new THREE.Vector3(0.45, my + 0.05, mz - 0.01),
    new THREE.Vector3(0.9, my + 0.04, mz), new THREE.Vector3(0.99, 1.08, mz + 0.03), new THREE.Vector3(0.97, 0.86, mz + 0.03)]), { quality });
  root.add(garland.group); updaters.push(garland.update);
  [[0.58, 0.24, 0.04], [0.7, 0.17, 0.035], [-0.64, 0.2, 0.04]].forEach(([x, h, r], i) => {
    const c = createCandle({ height: h, radius: r, seed: i + 1 });
    c.group.position.set(x, 1.21, CH.front + 0.08);
    root.add(c.group); updaters.push(c.update);
  });

  // ---------------------------------------------------------------- window with night snow + curtains
  const wcx = (WIN.x0 + WIN.x1) / 2, ww = WIN.x1 - WIN.x0, wh = WIN.y1 - WIN.y0, reveal = 0.2;
  root.add(box(0.03, wh, reveal, trim, WIN.x0 + 0.015, WIN.y0 + wh / 2, Z0 - reveal / 2, { uv: false }));
  root.add(box(0.03, wh, reveal, trim, WIN.x1 - 0.015, WIN.y0 + wh / 2, Z0 - reveal / 2, { uv: false }));
  root.add(box(ww, 0.03, reveal, trim, wcx, WIN.y1 - 0.015, Z0 - reveal / 2, { uv: false }));
  root.add(box(ww + 0.12, 0.035, reveal + 0.07, oak, wcx, WIN.y0, Z0 - reveal / 2 + 0.035));
  const fz = Z0 - reveal + 0.03, fw = 0.045;
  root.add(box(ww, fw, 0.05, blackMetal, wcx, WIN.y0 + fw / 2 + 0.02, fz, { uv: false }));
  root.add(box(ww, fw, 0.05, blackMetal, wcx, WIN.y1 - fw / 2, fz, { uv: false }));
  root.add(box(fw, wh, 0.05, blackMetal, WIN.x0 + fw / 2 + 0.02, WIN.y0 + wh / 2, fz, { uv: false }));
  root.add(box(fw, wh, 0.05, blackMetal, WIN.x1 - fw / 2 - 0.02, WIN.y0 + wh / 2, fz, { uv: false }));
  root.add(box(0.03, wh, 0.04, blackMetal, wcx, WIN.y0 + wh / 2, fz, { uv: false }));
  root.add(box(ww, 0.03, 0.04, blackMetal, wcx, WIN.y1 - 0.5, fz, { uv: false }));
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshPhysicalMaterial({
    color: 0x9fb4c8, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, envMapIntensity: 0.5, depthWrite: false }));
  glass.position.set(wcx, WIN.y0 + wh / 2, fz - 0.005);
  root.add(glass);
  const night = createWindowNight({ width: ww, height: wh, depth: 1.6 });
  night.group.position.set(wcx, WIN.y0 + wh / 2, fz - 0.03);
  root.add(night.group); updaters.push(night.update);
  viewer.night = night;

  // curtains: softly pleated linen panels
  const curtainMat = fabric.clone(); curtainMat.color = new THREE.Color(0xd9ccb8); curtainMat.side = THREE.DoubleSide;
  for (const cx of [WIN.x0 - 0.12, WIN.x1 + 0.12]) {
    const g = new THREE.PlaneGeometry(0.46, 2.55, 48, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.035 * Math.sin(p.getX(i) * 52) + 0.012 * Math.sin(p.getX(i) * 131));
    g.computeVertexNormals();
    const c = new THREE.Mesh(g, curtainMat);
    c.position.set(cx, 2.58 - 2.55 / 2 + 0.02, Z0 + 0.1);
    c.castShadow = true; c.receiveShadow = true;
    root.add(c);
  }
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, ww + 0.9, 12), blackMetal);
  rod.rotation.z = Math.PI / 2; rod.position.set(wcx, 2.62, Z0 + 0.1); root.add(rod);

  // ---------------------------------------------------------------- sofa (modern, procedural)
  const sofa = new THREE.Group();
  const sw = 2.3, sd2 = 0.95;
  const rb = (w, h, d, r, mat) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const baseM = rb(sd2, 0.24, sw, 0.04, fabric); baseM.position.set(0, 0.2, 0); sofa.add(baseM);
  for (const z of [-1, 1]) { const arm = rb(sd2, 0.6, 0.2, 0.07, fabric); arm.position.set(0, 0.38, z * (sw / 2 - 0.1)); sofa.add(arm); }
  const backM = rb(0.22, 0.48, sw - 0.02, 0.07, fabric); backM.position.set(-sd2 / 2 + 0.11, 0.52, 0); sofa.add(backM);
  const cw = (sw - 0.4) / 3;
  for (let i = 0; i < 3; i++) {
    const z = -sw / 2 + 0.2 + cw * (i + 0.5);
    const seat = rb(sd2 - 0.24, 0.15, cw - 0.012, 0.06, fabric); seat.position.set(0.1, 0.395, z); sofa.add(seat);
    const bc = rb(0.2, 0.46, cw - 0.012, 0.08, fabric); bc.position.set(-sd2 / 2 + 0.3, 0.68, z); bc.rotation.z = 0.16; sofa.add(bc);
  }
  for (const [x, z] of [[-0.38, -1.05], [0.38, -1.05], [-0.38, 1.05], [0.38, 1.05]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.08, 10), darkOak); leg.position.set(x, 0.04, z); leg.castShadow = true; sofa.add(leg);
  }
  const velvet = (hex) => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.75, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(hex).offsetHSL(0, 0, 0.25) });
  [[0.0, 0.69, -0.8, -0.25, velvet(0x1f3a2c)], [0.03, 0.66, -0.52, 0.18, velvet(0x6b1f24)], [0.0, 0.69, 0.82, 0.22, velvet(0x1f3a2c)]].forEach(([x, y, z, rot, m]) => {
    const p = rb(0.13, 0.42, 0.42, 0.065, m); p.position.set(-sd2 / 2 + 0.36 + x, y, z); p.rotation.set(rot * 0.3, 0, 0.2); sofa.add(p);
  });
  // folded knit blanket on the seat
  const knit = fleece.clone(); knit.color = new THREE.Color(0x8c3a33);
  const throwM = rb(0.42, 0.07, 0.36, 0.03, knit); throwM.position.set(0.05, 0.505, 0.68); throwM.rotation.y = 0.18; sofa.add(throwM);
  sofa.position.set(X0 + sd2 / 2 + 0.06, 0, 0);
  root.add(sofa);

  // rug
  const rugMat = fleece.clone(); rugMat.color = new THREE.Color(0xcbbfac);
  const rug = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.012, 2.6, 2, 0.005), rugMat);
  rug.position.set(-1.75, 0.006, 0.05); rug.receiveShadow = true; root.add(rug);

  // ---------------------------------------------------------------- loaded furniture (Poly Haven CC0 models)
  const [chair, table, cabinet, plant, vase, lantern, sideTable, ottoman] = await Promise.all([
    'mid_century_lounge_chair', 'coffee_table_round_01', 'modern_wooden_cabinet', 'potted_plant_02',
    'ceramic_vase_01', 'Lantern_01', 'side_table_tall_01', 'Ottoman_01'].map((n) => assets.model(n)));
  root.add(place(chair, { x: -2.0, z: -2.05, rotY: Math.PI * 0.2 }));
  root.add(place(ottoman, { x: -1.35, z: -1.45, rotY: Math.PI * 0.2, scale: 0.8 }));
  root.add(place(table, { x: -1.55, z: 0.05, fitWidth: 1.0 }));
  root.add(place(cabinet, { x: X1 - 0.27, z: 0.45, rotY: -Math.PI / 2, fitWidth: 1.9 }));
  root.add(place(plant, { x: X1 - 0.45, z: 2.25, fitHeight: 1.05 }));
  root.add(place(sideTable, { x: -3.2, z: -2.75 }));
  const stTop = new THREE.Box3().setFromObject(sideTable).max.y;
  root.add(place(lantern, { x: -3.2, z: -2.75, y: stTop }));
  const cabTop = new THREE.Box3().setFromObject(cabinet).max.y;
  root.add(place(vase, { x: X1 - 0.28, z: 1.15, y: cabTop, fitHeight: 0.36 }));
  viewer.cabinetTop = cabTop;

  root.add(contactShadow(X0 + 0.53, 0, 1.25, 2.6, 0.6, 0, 0.018));
  root.add(contactShadow(-1.55, 0.05, 1.1, 1.1, 0.45, 0, 0.018));
  root.add(contactShadow(-2.0, -2.05, 1.0, 1.1, 0.5, Math.PI * 0.2));
  root.add(contactShadow(-1.35, -1.45, 0.7, 0.7, 0.45));
  root.add(contactShadow(X1 - 0.3, 0.45, 0.75, 2.1, 0.55));
  root.add(contactShadow(2.45, -2.2, 1.7, 1.7, 0.5));
  root.add(contactShadow(0, CH.front + 0.3, 1.9, 0.75, 0.35));

  // small styling: books + candle on the coffee table, candles on the sideboard
  const tableTop = new THREE.Box3().setFromObject(table).max.y;
  const bookMats = [0x2b3a35, 0x8a7a64, 0x6b2a2a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  [[0.3, 0.04, 0.22, 0], [0.27, 0.035, 0.2, 1], [0.24, 0.03, 0.17, 2]].reduce((y, [w, h, d, k]) => {
    const b = box(w, h, d, bookMats[k], -1.62, y + h / 2, 0.22, { uv: false }); b.rotation.y = 0.3 + k * 0.15; root.add(b); return y + h;
  }, tableTop);
  { const c = createCandle({ height: 0.1, radius: 0.045, seed: 9 }); c.group.position.set(-1.4, tableTop, -0.15); root.add(c.group); updaters.push(c.update); }
  [[X1 - 0.3, -0.25, 0.22], [X1 - 0.3, -0.12, 0.15]].forEach(([x, z, h], i) => {
    const c = createCandle({ height: h, radius: 0.035, seed: 20 + i }); c.group.position.set(x, cabTop, z); root.add(c.group); updaters.push(c.update);
  });

  // ---------------------------------------------------------------- Christmas tree + gifts
  const tree = createChristmasTree({ height: 2.3, radius: 0.82, quality });
  tree.group.position.set(2.45, 0, -2.2);
  root.add(tree.group); updaters.push(tree.update);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.03, 40), fleece);
  skirt.position.set(2.45, 0.015, -2.2); skirt.receiveShadow = true; root.add(skirt);
  const r = rng(31);
  const wraps = [0x6b1f24, 0xe8dfcf, 0x1f3a2c, 0xb58b5a, 0x8f2d2d, 0xe8dfcf];
  const ribbons = [0xd4b46a, 0x6b1f24, 0xd4b46a, 0xf3efe6, 0xe8dfcf, 0x1f3a2c];
  [[1.7, -1.55, 0.36, 0.26, 0.3], [2.0, -1.4, 0.26, 0.2, 0.26], [1.55, -1.95, 0.28, 0.34, 0.24], [2.85, -1.45, 0.4, 0.22, 0.32], [2.55, -1.35, 0.22, 0.16, 0.22], [3.15, -1.75, 0.3, 0.28, 0.3]].forEach(([x, z, w, h, d], i) => {
    const g = new THREE.Group();
    const paper = new THREE.MeshStandardMaterial({ color: wraps[i], roughness: 0.55 });
    const rib = new THREE.MeshStandardMaterial({ color: ribbons[i], roughness: 0.35, metalness: ribbons[i] === 0xd4b46a ? 0.6 : 0 });
    g.add(box(w, h, d, paper, 0, h / 2, 0, { uv: false }));
    g.add(box(w + 0.004, h + 0.004, 0.03, rib, 0, h / 2, 0, { uv: false }));
    g.add(box(0.03, h + 0.004, d + 0.004, rib, 0, h / 2, 0, { uv: false }));
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 16), rib);
    bow.position.y = h + 0.02; bow.rotation.y = Math.PI / 4; g.add(bow);
    const bow2 = bow.clone(); bow2.rotation.y = -Math.PI / 4; g.add(bow2);
    g.position.set(x, 0, z); g.rotation.y = (r() - 0.5) * 0.8;
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    root.add(g);
  });

  // ---------------------------------------------------------------- lighting
  // image-based light from a real interior HDRI (Poly Haven, CC0), kept low so the lamps stay the key light
  scene.environment = await assets.environment('assets/hdri/lythwood_lounge_1k.hdr');
  scene.environmentIntensity = 0.1;
  const hemi = new THREE.HemisphereLight(0xfff3e6, 0xb3a89c, 0.75);
  root.add(hemi);
  const warm = 0xffdcb4;
  const spots = [];
  const addSpot = (pos, target, intensity, angle, shadow) => {
    const s = new THREE.SpotLight(warm, intensity, 7, angle, 0.85, 2);
    s.position.fromArray(pos); s.target.position.fromArray(target);
    s.castShadow = shadow;
    if (shadow) { s.shadow.mapSize.set(high ? 1024 : 512, high ? 1024 : 512); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02; s.shadow.radius = 4; s.shadow.camera.near = 0.2; s.shadow.camera.far = 6; }
    root.add(s, s.target);
    spots.push(s);
    // recessed downlight trim on the ceiling
    const disk = new THREE.Mesh(new THREE.CircleGeometry(0.055, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.5) }));
    disk.rotation.x = Math.PI / 2; disk.position.set(pos[0], H - 0.002, pos[2]); root.add(disk);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.075, 24), new THREE.MeshStandardMaterial({ color: 0xdedad3, roughness: 0.4, metalness: 0.4 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(pos[0], H - 0.003, pos[2]); root.add(ring);
    return s;
  };
  addSpot([0, H - 0.01, -1.55], [0, 1.75, CH.front], 12, 0.5, true);
  addSpot([-2.65, H - 0.01, 0], [X0, 1.55, 0], 12, 0.72, true);
  addSpot([2.65, H - 0.01, 0.45], [X1, 1.35, 0.45], 11, 0.62, high);
  addSpot([-1.6, H - 0.01, 1.6], [-1.6, 0, 1.2], 4.5, 0.95, false);
  addSpot([1.2, H - 0.01, 1.4], [1.2, 0, 1.0], 4.5, 0.95, false);

  // cool moonlight through the window (casts the window shape on the floor)
  const moon = new THREE.DirectionalLight(0x9fb6ff, high ? 0.9 : 0.6);
  moon.position.set(wcx + 0.6, 3.6, Z0 - 3.5);
  moon.target.position.set(-1.6, 0, -0.6);
  moon.castShadow = true;
  moon.shadow.mapSize.set(high ? 2048 : 1024, high ? 2048 : 1024);
  Object.assign(moon.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 14 });
  moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.03; moon.shadow.radius = 3;
  root.add(moon, moon.target);

  // lantern glow on the side table
  const lanternLight = new THREE.PointLight(0xffa64d, 0.5, 2.5, 2);
  lanternLight.position.set(-3.2, stTop + 0.12, -2.75);
  root.add(lanternLight);

  // fill shadows of static casters once everything is placed
  scene.traverse((o) => { if (o.isMesh && o.material && o.material.transparent) o.castShadow = false; });

  return {
    meta, slots, views, defaults, startView: 'room',
    bounds: { min: [X0 + 0.35, 0.45, Z0 + 0.55], max: [X1 - 0.35, H - 0.35, Z1 - 0.3] },
    update(t) { for (const u of updaters) u(t); },
    onResize(v) { night.setPixelRatio(v.renderer.getPixelRatio() * (v.renderer.domElement.height / 900)); },
  };
}
