// v5 easter egg: a hidden golden gift near the tree. Walking close makes it glow and sparkle; clicking or tapping it
// sets off a golden burst and opens the "COZY15" discount card. Discovery is remembered in localStorage and a small
// pill lets the visitor reopen the card or copy the code while browsing frames.
import * as THREE from 'three';

export const GIFT_POS = new THREE.Vector3(1.3, 0, -1.05);
const CODE = 'COZY15';
const STORE = 'https://payhip.com/CozyFaithStudio';
const KEY = 'cozyfaith-showroom-gift-found';
const FAR = 2.8, NEAR_START = 2.35, FULL = 1.75;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,236,190,0.85)');
  grd.addColorStop(0.6, 'rgba(255,200,110,0.22)'); grd.addColorStop(1, 'rgba(255,190,90,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

class Sparkles {
  constructor(n, tex, size) {
    this.n = n;
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.seed = new Float32Array(n); this.alpha = new Float32Array(n);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.points = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: { uTex: { value: tex }, uSize: { value: size }, uScale: { value: 600 } },
      vertexShader: 'attribute float aAlpha; varying float vA; uniform float uSize, uScale; void main(){ vA = aAlpha; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = uSize * uScale / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D uTex; varying float vA; void main(){ vec4 t = texture2D(uTex, gl_PointCoord); gl_FragColor = vec4(vec3(1.0, 0.8, 0.45) * t.a * vA * 1.6, 1.0); }',
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 6;
    for (let i = 0; i < n; i++) { this.life[i] = 1e9; this.max[i] = 1; this.pos[i * 3 + 1] = -10; }
  }
  setScale(h) { this.points.material.uniforms.uScale.value = h * 0.5; }
}

export function createEasterEgg(viewer, gift) {
  const low = viewer.quality === 'low';
  const clones = new Map();
  const tex = glowTexture();
  const P = GIFT_POS;

  // invisible, slightly padded hit box so the gift is easy to tap on a phone
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.44), new THREE.MeshBasicMaterial());
  hit.material.visible = false; // not drawn, but still raycastable (object.visible stays true)
  hit.position.set(P.x, 0.24, P.z); hit.name = 'easter-egg-hit';
  viewer.scene.add(hit);
  hit.updateMatrixWorld(true);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(1.0, 0.72, 0.32), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  halo.position.set(P.x, 0.2, P.z); halo.scale.setScalar(0.95); halo.renderOrder = 5;
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.55, 40), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1.0, 0.7, 0.3), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(P.x, 0.012, P.z); pool.renderOrder = 4;
  viewer.scene.add(halo, pool);

  const rise = new Sparkles(low ? 26 : 44, tex, 0.035);
  const burst = new Sparkles(low ? 70 : 120, tex, 0.05);
  viewer.scene.add(rise.points, burst.points);

  const liveMats = [];
  if (gift) gift.traverse((o) => {
    if (!o.isMesh) return;
    const cloned = clones.get(o.material) || o.material.clone();
    clones.set(o.material, cloned);
    o.material = cloned;
    if (!liveMats.includes(cloned)) liveMats.push(cloned);
  });
  liveMats.forEach((m) => { if (m.emissive) { m.emissive = new THREE.Color(0xffb347); m.emissiveIntensity = 0; } });

  let glow = 0, spawnAcc = 0, burstActive = false;
  let found = false;
  try { found = localStorage.getItem(KEY) === '1'; } catch (e) { /* private mode */ }

  function respawn(i) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 0.2;
    rise.pos[i * 3] = P.x + Math.cos(a) * r; rise.pos[i * 3 + 1] = 0.05 + Math.random() * 0.25; rise.pos[i * 3 + 2] = P.z + Math.sin(a) * r;
    rise.vel[i * 3] = (Math.random() - 0.5) * 0.05; rise.vel[i * 3 + 1] = 0.16 + Math.random() * 0.18; rise.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.05;
    rise.max[i] = 1.6 + Math.random() * 1.4; rise.life[i] = 0; rise.seed[i] = Math.random() * 6.28;
  }

  function doBurst() {
    burstActive = true;
    for (let i = 0; i < burst.n; i++) {
      const a = Math.random() * Math.PI * 2, up = 0.35 + Math.random() * 0.9, sp = 0.7 + Math.random() * 1.3;
      burst.pos[i * 3] = P.x; burst.pos[i * 3 + 1] = 0.22; burst.pos[i * 3 + 2] = P.z;
      burst.vel[i * 3] = Math.cos(a) * sp * (1 - up * 0.5); burst.vel[i * 3 + 1] = up * sp * 1.6; burst.vel[i * 3 + 2] = Math.sin(a) * sp * (1 - up * 0.5);
      burst.max[i] = 0.9 + Math.random() * 0.8; burst.life[i] = 0; burst.seed[i] = Math.random() * 6.28;
    }
  }

  // ------------------------------------------------------------------ UI
  const ui = document.createElement('div');
  ui.innerHTML = '<div id="egg-overlay" class="egg-overlay" hidden>'
    + '<div class="egg-card" role="dialog" aria-modal="true" aria-labelledby="egg-title">'
    + '<button type="button" class="egg-x" id="egg-close" aria-label="Close">&times;</button>'
    + '<div class="egg-spark" aria-hidden="true">&#10022;</div>'
    + '<p class="egg-kicker">You found a hidden gift!</p>'
    + '<h2 id="egg-title" class="egg-title">15% Off Your Order</h2>'
    + '<p class="egg-text">Enjoy 15% off any order of $20 or more across all CozyFaith Studio prints &amp; bundles.</p>'
    + '<div class="egg-code-row"><span class="egg-code" id="egg-code">' + CODE + '</span>'
    + '<button type="button" class="egg-copy" id="egg-copy">Copy code</button></div>'
    + '<p class="egg-tip">Click <b>Add Coupon</b> at Payhip checkout and paste <b>' + CODE + '</b>.</p>'
    + '<div class="egg-actions"><button type="button" class="egg-keep" id="egg-keep">Keep exploring</button>'
    + '<a class="egg-shop" href="' + STORE + '" target="_blank" rel="noopener">Browse the Payhip store</a></div>'
    + '</div></div>'
    + '<div id="egg-pill" class="egg-pill" hidden>'
    + '<button type="button" class="egg-pill-main" id="egg-pill-open" aria-label="Open your 15% discount">15% off &middot; <b>' + CODE + '</b></button>'
    + '<button type="button" class="egg-pill-copy" id="egg-pill-copy">Copy</button></div>';
  document.body.appendChild(ui);
  const overlay = document.getElementById('egg-overlay');
  const pill = document.getElementById('egg-pill');
  const copyBtn = document.getElementById('egg-copy');
  const pillCopy = document.getElementById('egg-pill-copy');
  if (found) pill.hidden = false;

  async function copy(btn) {
    let ok = false;
    try { await navigator.clipboard.writeText(CODE); ok = true; } catch (e) {
      try {
        const ta = document.createElement('textarea'); ta.value = CODE; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove();
      } catch (e2) { ok = false; }
    }
    const prev = btn.dataset.label || btn.textContent; btn.dataset.label = prev;
    btn.textContent = ok ? 'Copied!' : CODE;
    btn.classList.toggle('copied', ok);
    clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = prev; btn.classList.remove('copied'); }, 1800);
    return ok;
  }
  function open() { overlay.hidden = false; requestAnimationFrame(() => overlay.classList.add('show')); pill.hidden = true; }
  function close() {
    overlay.classList.remove('show');
    setTimeout(() => { overlay.hidden = true; }, 250);
    if (found) pill.hidden = false;
  }
  copyBtn.addEventListener('click', () => copy(copyBtn));
  pillCopy.addEventListener('click', () => copy(pillCopy));
  document.getElementById('egg-close').addEventListener('click', close);
  document.getElementById('egg-keep').addEventListener('click', close);
  document.getElementById('egg-pill-open').addEventListener('click', open);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !overlay.hidden) close(); });

  let openTimer = 0;
  function discover() {
    doBurst();
    found = true;
    try { localStorage.setItem(KEY, '1'); } catch (e) { /* ignore */ }
    clearTimeout(openTimer);
    openTimer = setTimeout(open, 650); // let the burst read before the card appears
    viewer.emit('eggfound');
  }

  // click / tap: called by Viewer.tapAt. Returns true if the gift was hit (and nothing opaque is in front of it).
  const rc = new THREE.Raycaster();
  function tryTap(ndc, frameHitDistance) {
    rc.setFromCamera(ndc, viewer.camera);
    rc.camera = viewer.camera;
    const h = rc.intersectObject(hit, false)[0];
    if (!h) return false;
    if (frameHitDistance !== undefined && frameHitDistance < h.distance) return false;
    // don't trigger through walls or furniture
    const blockers = [];
    viewer.scene.traverse((o) => {
      if (!o.isMesh || o === hit || !o.visible || o.isInstancedMesh) return;
      const m = o.material;
      if (!m || m.transparent || m.blending === THREE.AdditiveBlending || o.userData.blob) return;
      if (gift && (o === gift || o.parent === gift)) return;
      let p = o.parent, inGift = false; while (p) { if (p === gift) inGift = true; p = p.parent; }
      if (!inGift) blockers.push(o);
    });
    const b = rc.intersectObjects(blockers, false).find((x) => x.object.visible);
    if (b && b.distance < h.distance - 0.02) return false;
    discover();
    return true;
  }

  function update(t, dt) {
    const cam = viewer.camera.position;
    const d = Math.hypot(cam.x - P.x, cam.z - P.z);
    // 0 beyond FAR, a faint hint between NEAR_START and FAR, full glow at FULL
    const target = d >= FAR ? 0 : d >= NEAR_START ? 0.12 * (1 - smooth(NEAR_START, FAR, d)) : d <= FULL ? 1 : 0.12 + 0.88 * (1 - smooth(FULL, NEAR_START, d));
    glow += (target - glow) * (1 - Math.exp(-4 * Math.max(dt, 0)));
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.4);
    halo.material.opacity = glow * 0.75 * pulse;
    halo.scale.setScalar(0.85 + 0.25 * glow);
    pool.material.opacity = glow * 0.45;
    for (const m of liveMats) if (m.emissive) m.emissiveIntensity = glow * 0.55 * pulse;

    const want = Math.round(rise.n * glow);
    for (let i = 0; i < rise.n; i++) {
      if (rise.life[i] < rise.max[i]) {
        rise.life[i] += dt;
        const k = i * 3;
        rise.pos[k] += (rise.vel[k] + Math.sin(t * 3 + rise.seed[i]) * 0.03) * dt;
        rise.pos[k + 1] += rise.vel[k + 1] * dt;
        rise.pos[k + 2] += (rise.vel[k + 2] + Math.cos(t * 2.6 + rise.seed[i]) * 0.03) * dt;
        const u = rise.life[i] / rise.max[i];
        const tw = 0.55 + 0.45 * Math.sin(t * 9 + rise.seed[i] * 3);
        rise.alpha[i] = Math.max(0, Math.sin(Math.PI * Math.min(1, u))) * tw * Math.min(1, glow * 1.4);
      } else rise.alpha[i] = 0;
    }
    spawnAcc += dt * want * 1.2;
    for (let i = 0; i < rise.n && spawnAcc >= 1; i++) if (rise.life[i] >= rise.max[i]) { respawn(i); spawnAcc -= 1; }
    if (spawnAcc > 2) spawnAcc = 2;
    rise.points.geometry.attributes.position.needsUpdate = true;
    rise.points.geometry.attributes.aAlpha.needsUpdate = true;

    if (burstActive) {
      let any = false;
      for (let i = 0; i < burst.n; i++) {
        if (burst.life[i] >= burst.max[i]) { burst.alpha[i] = 0; continue; }
        any = true; burst.life[i] += dt;
        const k = i * 3;
        burst.vel[k + 1] -= 2.2 * dt;
        burst.pos[k] += burst.vel[k] * dt; burst.pos[k + 1] += burst.vel[k + 1] * dt; burst.pos[k + 2] += burst.vel[k + 2] * dt;
        if (burst.pos[k + 1] < 0.01) { burst.pos[k + 1] = 0.01; burst.vel[k + 1] *= -0.3; }
        const u = burst.life[i] / burst.max[i];
        burst.alpha[i] = (1 - u) * (0.6 + 0.4 * Math.sin(t * 14 + burst.seed[i]));
      }
      burstActive = any;
      burst.points.geometry.attributes.position.needsUpdate = true;
      burst.points.geometry.attributes.aAlpha.needsUpdate = true;
    }
    const h = viewer.renderer.domElement.height;
    rise.setScale(h); burst.setScale(h);
  }

  viewer.updaters.push(update);
  const api = { tryTap, update, open, close, pos: P, hit, get glow() { return glow; }, get found() { return found; },
    distance() { const c = viewer.camera.position; return Math.hypot(c.x - P.x, c.z - P.z); } };
  viewer.easterEgg = api;
  return api;
}
