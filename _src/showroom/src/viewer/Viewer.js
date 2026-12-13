// Shared 3D viewer: renderer, post-processing, camera + touch/mouse controls, viewpoints, frame picking.
// Rooms plug in through a config object (see rooms/christmasLivingRoom.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Assets } from './assets.js';
import { ArtFrame } from './ArtFrame.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function detectQuality() {
  const q = new URLSearchParams(location.search).get('quality');
  if (q === 'low' || q === 'high') return q;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 820;
  return coarse || small ? 'low' : 'high';
}

export class Viewer {
  constructor(container, { baseUrl = './', quality = detectQuality(), onProgress = () => {} } = {}) {
    this.container = container;
    this.quality = quality;
    this.clock = new THREE.Timer();
    this.updaters = [];
    this.frames = new Map();
    this.listeners = {};
    this.inset = { right: 0, bottom: 0 };

    const r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.maxPixelRatio = quality === 'high' ? Math.min(2, devicePixelRatio) : Math.min(1.5, devicePixelRatio);
    this.pixelRatio = this.maxPixelRatio;
    r.setPixelRatio(this.pixelRatio);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.12;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false; // the room's shadow casters are static; refreshed on demand
    container.appendChild(r.domElement);
    this.renderer = r;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050403);
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60);

    this.manager = new THREE.LoadingManager();
    this.manager.onProgress = (_url, loaded, total) => onProgress(loaded / Math.max(1, total));
    this.assets = new Assets(r, this.manager, baseUrl);

    const controls = new OrbitControls(this.camera, r.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.rotateSpeed = 0.55;
    controls.zoomSpeed = 0.7;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.62;
    this.controls = controls;

    // post-processing: HDR render -> soft bloom on the light sources only -> ACES tone mapping + sRGB
    const size = new THREE.Vector2();
    r.getSize(size);
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 0 });
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 2.2);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.raycaster = new THREE.Raycaster();
    this.pointerDown = null;
    r.domElement.addEventListener('pointerdown', (e) => { this.pointerDown = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    r.domElement.addEventListener('pointerup', (e) => this.onPointerUp(e));
    controls.addEventListener('start', () => { this.cancelTween(); this.emit('interact'); });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.frameTimes = [];
    this.adaptDone = false;
  }

  setInset(right, bottom) {
    if (right === this.inset.right && bottom === this.inset.bottom) return;
    this.inset = { right, bottom };
    this.resize();
  }

  on(name, fn) { (this.listeners[name] ||= []).push(fn); }
  emit(name, ...a) { (this.listeners[name] || []).forEach((f) => f(...a)); }

  resize() {
    const w = this.container.clientWidth || innerWidth, h = this.container.clientHeight || innerHeight;
    // UI panels cover part of the canvas: shift the optical centre into the visible area
    const ir = Math.min(this.inset.right, w * 0.45), ib = Math.min(this.inset.bottom, h * 0.4);
    const vw = w - ir, vh = h - ib;
    this.camera.aspect = (w + ir) / (h + ib);
    this.camera.fov = vw / vh < 0.8 ? 72 : vw / vh < 1.2 ? 60 : 52;
    if (ir || ib) this.camera.setViewOffset(w + ir, h + ib, ir, ib, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(w, h);
    this.bloom.resolution.set(w * 0.5, h * 0.5);
    if (this.room && this.room.onResize) this.room.onResize(this);
  }

  async loadRoom(roomFactory) {
    const room = await roomFactory(this);
    this.room = room;
    this.bounds = room.bounds; // { min:[x,y,z], max:[x,y,z] } camera stays inside
    for (const slot of room.slots) {
      const f = new ArtFrame(slot, this.assets);
      this.frames.set(slot.id, f);
      this.scene.add(f.group);
    }
    if (room.update) this.updaters.push(room.update);
    this.views = room.views;
    this.setView(room.startView || Object.keys(room.views)[0], true);
    this.refreshShadows();
    return room;
  }

  refreshShadows() { this.renderer.shadowMap.needsUpdate = true; }

  frameView(slotId) {
    const f = this.frames.get(slotId);
    const v = f.viewpoint(f.slot.viewDistance || 2.1, f.slot.viewHeight);
    return { ...v, minDistance: 0.9, maxDistance: (f.slot.viewDistance || 2.1) + 0.6 };
  }

  setView(name, instant = false) {
    let v = typeof name === 'string' ? (this.views[name] || this.frameView(name)) : name;
    if (v.portrait && this.camera.aspect < 0.9) v = { ...v, ...v.portrait };
    this.currentView = name;
    const to = { pos: new THREE.Vector3().fromArray(v.position), target: new THREE.Vector3().fromArray(v.target) };
    this.controls.minDistance = v.minDistance ?? 0.6;
    this.controls.maxDistance = v.maxDistance ?? 4.5;
    if (instant) {
      this.tween = null;
      this.controls.enabled = true;
      this.camera.position.copy(to.pos);
      this.controls.target.copy(to.target);
      this.controls.update();
      return;
    }
    this.tween = {
      fromPos: this.camera.position.clone(), fromTarget: this.controls.target.clone(),
      toPos: to.pos, toTarget: to.target, t: 0, dur: 1.35,
    };
    this.controls.enabled = false;
  }

  cancelTween() { if (this.tween) { this.tween = null; this.controls.enabled = true; } }

  onPointerUp(e) {
    const d = this.pointerDown;
    this.pointerDown = null;
    if (!d) return;
    if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || performance.now() - d.t > 450) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects([...this.frames.values()].map((f) => f.group), true);
    const hit = hits.find((h) => h.object.userData.slotId);
    if (hit) this.emit('frameclick', hit.object.userData.slotId);
  }

  clampCamera() {
    if (!this.bounds) return;
    const p = this.camera.position, mn = this.bounds.min, mx = this.bounds.max;
    p.x = THREE.MathUtils.clamp(p.x, mn[0], mx[0]);
    p.y = THREE.MathUtils.clamp(p.y, mn[1], mx[1]);
    p.z = THREE.MathUtils.clamp(p.z, mn[2], mx[2]);
  }

  adapt(dt) {
    // after things settle, lower the resolution if the device cannot hold ~50 fps
    if (this.adaptDone || this.clock.getElapsed() < 2.5) return;
    this.frameTimes.push(dt);
    if (this.frameTimes.length < 90) return;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
    this.frameTimes = [];
    if (avg > 1 / 48 && this.pixelRatio > 0.75) {
      this.pixelRatio = Math.max(0.75, this.pixelRatio - 0.25);
      if (this.pixelRatio <= 1 && this.bloom.enabled && avg > 1 / 30) this.bloom.strength *= 0.8;
      this.resize();
    } else {
      this.adaptDone = true;
    }
  }

  /** one frame at time t; also used by the automated preview recorder (?capture=1) */
  renderFrame(t, dt) {
      if (this.tween) {
        const tw = this.tween;
        tw.t = Math.min(1, tw.t + dt / tw.dur);
        const k = ease(tw.t);
        this.camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
        this.controls.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
        this.camera.lookAt(this.controls.target);
        if (tw.t >= 1) { this.tween = null; this.controls.enabled = true; this.controls.update(); }
      } else {
        this.controls.update();
        this.clampCamera();
      }
      for (const u of this.updaters) u(t, dt);
      for (const f of this.frames.values()) f.update(dt);
      this.composer.render(dt);
  }

  start() {
    if (new URLSearchParams(location.search).get('capture') === '1') { this.renderFrame(0, 0.016); return; }
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      this.clock.update();
      const dt = Math.min(0.1, this.clock.getDelta());
      this.renderFrame(this.clock.getElapsed(), dt);
      this.adapt(dt);
    };
    loop();
  }
}
