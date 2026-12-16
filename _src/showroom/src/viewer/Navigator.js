// First-person navigation: walk (keyboard / virtual joystick / wheel), look (drag), click-to-move with
// A* path planning, and collision against 2D colliders on the floor plane. Preset views are glides along the
// same planned paths, so the camera never cuts through furniture.
import * as THREE from 'three';

export const EYE = 1.6;          // eye height in metres
const R = 0.28;                  // body radius for movement collisions
const GRID_R = 0.30;             // slightly larger radius used when planning, so planned paths are always walkable
const CELL = 0.05;
const MAX_PITCH = 1.15;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wrapPi = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export class Navigator {
  constructor(viewer) {
    this.viewer = viewer;
    this.cam = viewer.camera;
    this.cam.rotation.order = 'YXZ';
    this.dom = viewer.renderer.domElement;
    this.dom.style.touchAction = 'none';
    this.pos = new THREE.Vector2(0, 0);
    this.y = EYE; this.yaw = 0; this.pitch = 0;
    this.vel = new THREE.Vector2();
    this.bobAmp = 0; this.bobPhase = 0;
    this.keys = new Set();
    this.joy = { x: 0, y: 0 };
    this.wheel = 0;
    this.glide = null;
    this.area = { minX: -3, maxX: 3, minZ: -3, maxZ: 3 };
    this.colliders = [];
    this.free = null;
    this.pointer = null;
    this.hover = null;
    this.ringFlash = 0;
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // floor cursor ring
    const g = new THREE.Group();
    const glow = new THREE.Color(1.7, 1.3, 0.8);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 56), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = dot.rotation.x = -Math.PI / 2;
    g.add(ring, dot); g.visible = false; g.renderOrder = 5;
    this.ring = g; viewer.scene.add(g);

    this.bind();
  }

  // ------------------------------------------------------------------ room data and collision
  setRoom(walk) {
    this.area = walk.area;
    this.colliders = walk.colliders;
    this.nx = Math.floor((this.area.maxX - this.area.minX) / CELL) + 1;
    this.nz = Math.floor((this.area.maxZ - this.area.minZ) / CELL) + 1;
    if (new URLSearchParams(location.search).get('debug') === 'walk') this.debugDraw();
    this.free = new Uint8Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.area.minX + i * CELL, z = this.area.minZ + j * CELL;
      this.free[j * this.nx + i] = this.clearOf(x, z, GRID_R) ? 1 : 0;
    }
  }

  /** ?debug=walk draws the colliders on the floor; viewer.nav.override = true freezes the camera for a top-down shot */
  debugDraw() {
    const mat = new THREE.LineBasicMaterial({ color: 0x33ffcc, depthTest: false });
    const add = (pts) => { const l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat); l.renderOrder = 9; this.viewer.scene.add(l); };
    for (const c of this.colliders) {
      if (c.r !== undefined) add(Array.from({ length: 40 }, (_, i) => new THREE.Vector3(c.x + Math.cos(i / 40 * 6.2832) * c.r, 0.05, c.z + Math.sin(i / 40 * 6.2832) * c.r)));
      else add([[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]].map(([x, z]) => new THREE.Vector3(x, 0.05, z)));
    }
    const a = this.area; add([[a.minX, a.minZ], [a.maxX, a.minZ], [a.maxX, a.maxZ], [a.minX, a.maxZ]].map(([x, z]) => new THREE.Vector3(x, 0.05, z)));
  }

  clearOf(x, z, r) {
    for (const c of this.colliders) {
      if (c.r !== undefined) { if (Math.hypot(x - c.x, z - c.z) < r + c.r) return false; }
      else {
        const dx = x - clamp(x, c.x0, c.x1), dz = z - clamp(z, c.z0, c.z1);
        if (dx * dx + dz * dz < r * r) return false;
      }
    }
    return true;
  }

  isFree(x, z, r = R + 0.004) {
    const a = this.area;
    return x >= a.minX && x <= a.maxX && z >= a.minZ && z <= a.maxZ && this.clearOf(x, z, r);
  }

  /** push the circle out of the area edge and every collider; returns true when it moved */
  pushOut(p, r) {
    const a = this.area; let hit = false;
    const cx = clamp(p.x, a.minX, a.maxX), cz = clamp(p.y, a.minZ, a.maxZ);
    if (cx !== p.x || cz !== p.y) { p.set(cx, cz); hit = true; }
    for (const c of this.colliders) {
      if (c.r !== undefined) {
        let dx = p.x - c.x, dz = p.y - c.z, d = Math.hypot(dx, dz); const m = r + c.r;
        if (d < m) { if (d < 1e-6) { dx = 1; dz = 0; d = 1; } p.x = c.x + (dx / d) * m; p.y = c.z + (dz / d) * m; hit = true; }
      } else {
        const qx = clamp(p.x, c.x0, c.x1), qz = clamp(p.y, c.z0, c.z1);
        const dx = p.x - qx, dz = p.y - qz, d = Math.hypot(dx, dz);
        if (d < r) {
          if (d < 1e-6) { // centre is inside the box: leave through the nearest face
            const opts = [[p.x - c.x0, -1, 0], [c.x1 - p.x, 1, 0], [p.y - c.z0, 0, -1], [c.z1 - p.y, 0, 1]].sort((u, w) => u[0] - w[0])[0];
            p.x += opts[1] * (opts[0] + r); p.y += opts[2] * (opts[0] + r);
          } else { p.x = qx + (dx / d) * r; p.y = qz + (dz / d) * r; }
          hit = true;
        }
      }
    }
    return hit;
  }

  moveBy(dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.04));
    for (let i = 0; i < n; i++) {
      const px = this.pos.x, pz = this.pos.y;
      this.pos.x += dx / n; this.pos.y += dz / n;
      let ok = false;
      for (let k = 0; k < 6 && !ok; k++) ok = !this.pushOut(this.pos, R);
      if (!ok) this.pos.set(px, pz); // wedged between two colliders: stay put rather than penetrate
    }
  }

  // ------------------------------------------------------------------ path planning (A* on the free grid)
  cellOf(x, z) { return [clamp(Math.round((x - this.area.minX) / CELL), 0, this.nx - 1), clamp(Math.round((z - this.area.minZ) / CELL), 0, this.nz - 1)]; }
  cellFree(i, j) { return i >= 0 && j >= 0 && i < this.nx && j < this.nz && this.free[j * this.nx + i] === 1; }

  nearestFree(x, z, maxDist = 4) {
    if (this.isFree(x, z, GRID_R)) return [x, z];
    let best = null, bd = maxDist;
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      if (!this.free[j * this.nx + i]) continue;
      const cx = this.area.minX + i * CELL, cz = this.area.minZ + j * CELL, d = Math.hypot(cx - x, cz - z);
      if (d < bd) { bd = d; best = [cx, cz]; }
    }
    return best;
  }

  lineFree(a, b) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.04);
    for (let i = 1; i < n; i++) { const t = i / n; if (!this.isFree(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, R + 0.004)) return false; }
    return true;
  }

  plan(sx, sz, gx, gz) {
    const s = this.nearestFree(sx, sz), g = [gx, gz];
    if (!s) return null;
    if (this.lineFree([sx, sz], g)) return [[sx, sz], g];
    const [si, sj] = this.cellOf(s[0], s[1]), [gi, gj] = this.cellOf(gx, gz);
    const N = this.nx * this.nz, gs = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const h = (i, j) => Math.hypot(i - gi, j - gj);
    const open = [[h(si, sj), si, sj]]; gs[sj * this.nx + si] = 0;
    let found = false;
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
      const [, i, j] = open.splice(bi, 1)[0]; const id = j * this.nx + i;
      if (closed[id]) continue; closed[id] = 1;
      if (i === gi && j === gj) { found = true; break; }
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = i + di, nj = j + dj;
        if (!this.cellFree(ni, nj)) continue;
        if (di && dj && (!this.cellFree(i + di, j) || !this.cellFree(i, j + dj))) continue;
        const nid = nj * this.nx + ni, ng = gs[id] + Math.hypot(di, dj);
        if (ng < gs[nid]) { gs[nid] = ng; prev[nid] = id; open.push([ng + h(ni, nj), ni, nj]); }
      }
    }
    if (!found) return null;
    const cells = []; for (let id = gj * this.nx + gi; id !== -1; id = prev[id]) cells.push([this.area.minX + (id % this.nx) * CELL, this.area.minZ + Math.floor(id / this.nx) * CELL]);
    cells.reverse();
    const pts = [[sx, sz], ...cells.slice(1, -1), g];
    const out = [pts[0]]; let i = 0;
    while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !this.lineFree(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
    return out;
  }

  // ------------------------------------------------------------------ gliding (click-to-move and preset views)
  /** fraction of free grid cells reachable from the current position (a layout sanity check) */
  reachable() {
    const [si, sj] = this.cellOf(...(this.nearestFree(this.pos.x, this.pos.y) || [this.pos.x, this.pos.y]));
    const seen = new Uint8Array(this.nx * this.nz), stack = [[si, sj]]; seen[sj * this.nx + si] = 1; let n = 0, total = 0;
    for (let k = 0; k < this.free.length; k++) total += this.free[k];
    while (stack.length) {
      const [i, j] = stack.pop(); n++;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (this.cellFree(a, b) && !seen[b * this.nx + a]) { seen[b * this.nx + a] = 1; stack.push([a, b]); } }
    }
    return n / total;
  }

  /** glide to a floor spot; opts: y, yaw, pitch (null keeps the current), instant */
  glideTo(x, z, opts = {}) {
    const snap = this.nearestFree(x, z, opts.maxSnap ?? 4);
    if (!snap) return false;
    const gx = this.isFree(x, z, GRID_R) ? x : snap[0], gz = this.isFree(x, z, GRID_R) ? z : snap[1];
    const y1 = opts.y ?? EYE;
    if (opts.lookAt) { // aim at a world point from the resolved spot
      const dx = opts.lookAt[0] - gx, dy = opts.lookAt[1] - y1, dz = opts.lookAt[2] - gz;
      opts = { ...opts, yaw: Math.atan2(-dx, -dz), pitch: clamp(Math.atan2(dy, Math.hypot(dx, dz)), -MAX_PITCH, MAX_PITCH) };
    }
    if (opts.instant) {
      this.glide = null; this.pos.set(gx, gz); this.y = y1;
      if (opts.yaw != null) this.yaw = opts.yaw; if (opts.pitch != null) this.pitch = opts.pitch;
      this.apply(); return true;
    }
    const pts = this.plan(this.pos.x, this.pos.y, gx, gz);
    if (!pts) {
      if (!opts.force) return false;
      return this.glideTo(x, z, { ...opts, instant: true }); // unreachable preset: jump rather than get stuck
    }
    const lens = [0]; for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = lens[lens.length - 1];
    this.glide = {
      pts, lens, total, t: 0, dur: clamp(total / 1.9 + 0.55, 0.9, 4.2),
      y0: this.y, y1, yaw0: this.yaw, yaw1: opts.yaw != null ? this.yaw + wrapPi(opts.yaw - this.yaw) : null,
      pitch0: this.pitch, pitch1: opts.pitch ?? null,
    };
    this.showRing(gx, gz, true);
    return true;
  }

  showRing(x, z, hold) { this.ring.position.set(x, 0.035, z); this.ring.visible = true; this.ringHold = hold; }

  // ------------------------------------------------------------------ input
  bind() {
    const dom = this.dom;
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (!/^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return;
      e.preventDefault(); this.keys.add(e.code); this.touched();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.joy.x = this.joy.y = 0; });
    dom.addEventListener('wheel', (e) => {
      e.preventDefault(); this.wheel = clamp(this.wheel - clamp(e.deltaY, -120, 120) * 0.004, -1.5, 1.5); this.glide = null; this.touched();
    }, { passive: false });
    dom.addEventListener('pointerdown', (e) => {
      if (this.pointer || (e.pointerType === 'mouse' && e.button !== 0)) return;
      this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), drag: false, touch: e.pointerType !== 'mouse' };
      try { dom.setPointerCapture(e.pointerId); } catch (err) { /* synthetic events */ }
    });
    dom.addEventListener('pointermove', (e) => {
      const p = this.pointer;
      if (p && p.id === e.pointerId) {
        if (!p.drag && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 6) { p.drag = true; this.touched(); dom.classList.add('looking'); }
        if (p.drag) { this.lookBy(e.clientX - p.x, e.clientY - p.y, p.touch); }
        p.x = e.clientX; p.y = e.clientY;
      } else if (!p && e.pointerType === 'mouse') this.hoverAt(e.clientX, e.clientY);
    });
    const up = (e) => {
      const p = this.pointer; if (!p || p.id !== e.pointerId) return;
      this.pointer = null; dom.classList.remove('looking');
      if (!p.drag && e.type === 'pointerup' && performance.now() - p.t < 600) this.viewer.tapAt(e.clientX, e.clientY);
    };
    dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
    dom.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !this.glide) this.ring.visible = false; });
  }

  bindJoystick(el) {
    const knob = el.querySelector('.joy-knob'), maxR = 44;
    let id = null, cx = 0, cy = 0;
    const set = (e) => {
      let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy);
      if (d > maxR) { dx *= maxR / d; dy *= maxR / d; }
      this.joy.x = dx / maxR; this.joy.y = dy / maxR;
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    };
    el.addEventListener('pointerdown', (e) => {
      if (id !== null) return; id = e.pointerId; try { el.setPointerCapture(id); } catch (err) { /* synthetic */ }
      const r = el.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; this.glide = null; this.touched(); set(e); e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
    const end = (e) => { if (e.pointerId !== id) return; id = null; this.joy.x = this.joy.y = 0; knob.style.transform = ''; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  touched() { if (!this.interacted) { this.interacted = true; } this.viewer.userMoved(); }

  lookBy(dx, dy, touch) {
    const k = touch ? 0.0052 : 0.0042;
    this.yaw += dx * k; this.pitch = clamp(this.pitch + dy * k, -MAX_PITCH, MAX_PITCH);
  }

  hoverAt(clientX, clientY) {
    this.hover = [clientX, clientY];
    if (this.glide) return;
    const f = this.floorPoint(clientX, clientY);
    if (f && this.isFree(f.x, f.z, GRID_R)) this.showRing(f.x, f.z, false); else this.ring.visible = false;
  }

  floorPoint(clientX, clientY) {
    const rect = this.dom.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.cam);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.plane, hit) ? hit : null;
  }

  tapFloor(clientX, clientY) {
    const f = this.floorPoint(clientX, clientY);
    if (!f) return false;
    const s = this.nearestFree(f.x, f.z, 0.7);
    if (!s || Math.hypot(f.x - s[0], f.z - s[1]) > 0.7) return false;
    this.touched();
    return this.glideTo(f.x, f.z, { maxSnap: 0.7 });
  }

  // ------------------------------------------------------------------ per-frame
  update(dt) {
    const K = this.keys;
    const turn = (K.has('ArrowLeft') || K.has('KeyQ') ? 1 : 0) - (K.has('ArrowRight') || K.has('KeyE') ? 1 : 0);
    let f = (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) - (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0) - this.joy.y;
    let s = (K.has('KeyD') ? 1 : 0) - (K.has('KeyA') ? 1 : 0) + this.joy.x;
    const mag = Math.hypot(f, s); if (mag > 1) { f /= mag; s /= mag; }
    const run = K.has('ShiftLeft') || K.has('ShiftRight');
    const moving = mag > 0.05;
    if (turn) { this.yaw += turn * 1.7 * dt; this.glide = null; }
    if (moving) this.glide = null;

    if (this.glide) {
      const g = this.glide; g.t = Math.min(1, g.t + dt / g.dur);
      const k = smooth(g.t), d = k * g.total;
      let i = 1; while (i < g.lens.length - 1 && g.lens[i] < d) i++;
      const seg = g.lens[i] - g.lens[i - 1] || 1, u = clamp((d - g.lens[i - 1]) / seg, 0, 1);
      this.pos.set(g.pts[i - 1][0] + (g.pts[i][0] - g.pts[i - 1][0]) * u, g.pts[i - 1][1] + (g.pts[i][1] - g.pts[i - 1][1]) * u);
      this.pushOut(this.pos, R);
      this.y = g.y0 + (g.y1 - g.y0) * k;
      if (g.yaw1 != null) this.yaw = g.yaw0 + (g.yaw1 - g.yaw0) * k;
      if (g.pitch1 != null) this.pitch = g.pitch0 + (g.pitch1 - g.pitch0) * k;
      if (g.t >= 1) { this.glide = null; this.ringHold = false; this.ring.visible = false; this.viewer.glideDone(); }
    } else {
      const sp = (run ? 3.1 : 1.65) * Math.min(1, mag);
      const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      const tx = (-sin * f + cos * s) * sp, tz = (-cos * f - sin * s) * sp;
      const acc = 1 - Math.exp(-(moving ? 7 : 9) * dt); // eased start and stop
      this.vel.x += (tx - this.vel.x) * acc; this.vel.y += (tz - this.vel.y) * acc;
      if (Math.hypot(this.vel.x, this.vel.y) < 0.01 && !moving) this.vel.set(0, 0);
      let dx = this.vel.x * dt, dz = this.vel.y * dt;
      if (this.wheel) { const step = Math.sign(this.wheel) * Math.min(Math.abs(this.wheel), 3.6 * dt); this.wheel -= step; dx += -sin * step; dz += -cos * step; }
      if (dx || dz) this.moveBy(dx, dz);
      // subtle head bob that fades in with walking speed (about 1.6 steps per second at walking pace)
      const spd = Math.hypot(this.vel.x, this.vel.y);
      this.bobAmp += (Math.min(1, spd / 1.65) - this.bobAmp) * (1 - Math.exp(-5 * dt));
      this.bobPhase += dt * spd * 6.0;
      if (moving || this.wheel) this.y += (EYE - this.y) * (1 - Math.exp(-4 * dt));
    }
    if (this.ring.visible) { const p = 1 + 0.06 * Math.sin(performance.now() / 260); this.ring.scale.set(p, 1, p); }
    this.apply();
  }

  apply() {
    if (this.override) return;
    const b = this.bobAmp || 0, ph = this.bobPhase || 0;
    this.cam.position.set(this.pos.x, this.y + 0.012 * b * Math.sin(ph), this.pos.y);
    this.cam.rotation.set(this.pitch + 0.0025 * b * Math.sin(ph + 0.6), this.yaw, 0.0035 * b * Math.sin(ph * 0.5), 'YXZ');
  }
}
