// Shared 3D viewer: renderer, post-processing, first-person navigation (Navigator), viewpoints, frame picking.
// Rooms plug in through a config object (see rooms/christmasLivingRoom.js).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// final grade in display space: gentle S-curve, warm highlights / cool-neutral shadows, saturation, vignette, fine grain
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVignette: { value: 0.32 }, uGrain: { value: 0.018 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: [
    'uniform sampler2D tDiffuse; uniform float uTime, uVignette, uGrain; varying vec2 vUv;',
    'float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'void main(){',
    '  vec3 c = texture2D(tDiffuse, vUv).rgb;',
    '  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));',
    '  c = mix(vec3(l), c, 1.06);',
    '  c = c * c * (3.0 - 2.0 * c) * 0.22 + c * 0.78;',
    '  c *= mix(vec3(0.97, 0.99, 1.03), vec3(1.02, 1.0, 0.97), smoothstep(0.15, 0.8, l));',
    '  vec2 q = vUv - 0.5; c *= 1.0 - uVignette * smoothstep(0.25, 0.85, dot(q, q) * 2.2);',
    '  c += (h(vUv * 1000.0 + fract(uTime) * 37.0) - 0.5) * uGrain;',
    '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);',
    '}'].join('\n'),
};
import { Assets } from './assets.js';
import { ArtFrame } from './ArtFrame.js';
import { createEasterEgg } from './easterEgg.js';
import { Navigator } from './Navigator.js';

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
    r.toneMappingExposure = 1.38; // v4: the baked room read too dark vs v3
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

    this.nav = new Navigator(this);

    // post-processing: HDR render -> soft bloom on the light sources only -> ACES tone mapping + sRGB
    const size = new THREE.Vector2();
    r.getSize(size);
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: quality === 'high' ? 4 : 0 });
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.5, 2.2);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.grade);

    this.raycaster = new THREE.Raycaster();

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
    this.nav.setRoom(room.walk); // floor-plane colliders and walkable area
    for (const slot of room.slots) {
      const f = new ArtFrame(slot, this.assets);
      this.frames.set(slot.id, f);
      this.scene.add(f.group);
    }
    if (room.update) this.updaters.push(room.update);
    if (room.easterEggGift) createEasterEgg(this, room.easterEggGift);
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

  /** glide (or jump) to a preset view or a frame's viewpoint; the camera ends at eye level-ish and walking resumes from there */
  setView(name, instant = false) {
    let v = typeof name === 'string' ? (this.views[name] || this.frameView(name)) : name;
    if (v.portrait && this.camera.aspect < 0.9) v = { ...v, ...v.portrait };
    this.currentView = name;
    this.nav.glideTo(v.position[0], v.position[2], { y: v.position[1], lookAt: v.target, instant, maxSnap: 3, force: true });
  }

  /** a click or tap that was not a drag: a frame wins, otherwise walk to the floor spot */
  tapAt(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects([...this.frames.values()].map((f) => f.group), true);
    const hit = hits.find((h) => h.object.userData.slotId);
    // v5 easter egg: the hidden gift wins unless a frame is in front of it
    if (this.easterEgg && this.easterEgg.tryTap(ndc, hit ? hit.distance : undefined)) return;
    if (hit) { this.emit('frameclick', hit.object.userData.slotId); return; }
    this.nav.tapFloor(clientX, clientY);
  }

  userMoved() { this.currentView = null; this.emit('interact'); }
  glideDone() { this.emit('glidedone'); }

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

  /** advance the simulation without drawing (automated tests) */
  step(t, dt) {
    this.nav.update(dt);
    for (const u of this.updaters) u(t, dt);
    for (const f of this.frames.values()) f.update(dt);
  }

  /** one frame at time t; also used by the automated preview recorder (?capture=1) */
  renderFrame(t, dt) {
    this.step(t, dt);
    this.grade.uniforms.uTime.value = t;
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
