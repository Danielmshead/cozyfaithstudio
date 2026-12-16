// Animated, procedural pieces shared by rooms: fire, twinkling string lights, fir tree, garland, candles, snow.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const NOISE_GLSL = '\n' +
  'float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }\n' +
  'float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);\n' +
  '  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }\n' +
  'float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*vnoise(p); p*=2.03; a*=0.5; } return v; }\n';

/** deterministic random so the room looks the same on every visit */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------------------------------------------------------------- fire
export function createFire({ width = 0.7, height = 0.55, quality = 'high', barkMaterial = null, intensity = 3.2 } = {}) {
  const group = new THREE.Group();
  const uniforms = { uTime: { value: 0 } };
  const flameMat = (seed, strength) => new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uSeed: { value: seed }, uStrength: { value: strength } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: NOISE_GLSL +
      'uniform float uTime; uniform float uSeed; uniform float uStrength; varying vec2 vUv;\n' +
      'void main(){\n' +
      '  vec2 uv=vUv; float t=uTime*1.15+uSeed*10.0;\n' +
      '  float n=fbm(vec2(uv.x*3.2+uSeed*7.0, uv.y*2.4 - t*1.7));\n' +
      '  float n2=fbm(vec2(uv.x*6.0-uSeed, uv.y*4.0 - t*2.6));\n' +
      '  float h=uv.y;\n' +
      '  float w=mix(0.46,0.04,pow(h,0.9));\n' +
      '  float d=abs(uv.x-0.5+(n2-0.5)*0.22*h);\n' +
      '  float body=1.0-smoothstep(w*0.35,w,d);\n' +
      '  float f=body*smoothstep(0.0,0.06,h)*(1.0-smoothstep(0.35,1.0,h+ (n-0.5)*0.6));\n' +
      '  f*=0.55+0.9*n;\n' +
      '  f=clamp(f,0.0,1.0);\n' +
      '  vec3 deep=vec3(0.9,0.12,0.01), mid=vec3(1.0,0.42,0.06), hot=vec3(1.0,0.82,0.45);\n' +
      '  vec3 col=mix(deep,mid,smoothstep(0.05,0.45,f)); col=mix(col,hot,smoothstep(0.55,0.95,f));\n' +
      '  gl_FragColor=vec4(col*f*uStrength, f);\n' +
      '}',
  });
  const count = quality === 'low' ? 3 : 5;
  for (let i = 0; i < count; i++) {
    const w = width * (0.55 + 0.25 * ((i * 37) % 5) / 4);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, height * (0.8 + 0.25 * (i % 2))), flameMat(i * 0.37 + 0.1, 2.6));
    m.position.set((i - (count - 1) / 2) * width * 0.16, height * 0.42 + 0.06, (i % 2 ? 0.03 : -0.03));
    m.rotation.y = (i - (count - 1) / 2) * 0.35;
    m.renderOrder = 10;
    group.add(m);
  }
  // glowing embers bed
  const emberMat = new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: NOISE_GLSL + 'uniform float uTime; varying vec2 vUv; void main(){ vec2 c=vUv-0.5; float r=length(c*vec2(1.0,1.6));' +
      ' float n=fbm(vUv*9.0+vec2(uTime*0.15,-uTime*0.1)); float g=(1.0-smoothstep(0.15,0.5,r))*(0.35+1.1*pow(n,2.0));' +
      ' gl_FragColor=vec4(vec3(1.0,0.32,0.05)*g*2.2, g); }',
  });
  const embers = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.1, width * 0.6), emberMat);
  embers.rotation.x = -Math.PI / 2; embers.position.y = 0.012;
  group.add(embers);

  // logs
  const bark = barkMaterial || new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.9 });
  const endMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 1, emissive: 0x5a1a04, emissiveIntensity: 0.6 });
  const logs = [[-0.05, 0.05, 0.0, 0.25, 0.7], [0.08, 0.05, 0.06, -0.3, 0.68], [0.0, 0.14, -0.02, 0.05, 0.62]];
  for (const [x, y, z, ry, len] of logs) {
    const g = new THREE.CylinderGeometry(0.055, 0.06, len * width / 0.7, 14, 1);
    const log = new THREE.Mesh(g, [bark, endMat, endMat]);
    log.rotation.z = Math.PI / 2; log.rotation.y = ry;
    log.position.set(x, y, z);
    log.castShadow = true; log.receiveShadow = true;
    group.add(log);
  }
  const light = new THREE.PointLight(0xff8a3c, intensity, 9, 2);
  if (quality === 'high') { light.castShadow = true; light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.003; light.shadow.radius = 5; light.shadow.camera.near = 0.1; }
  light.position.set(0, 0.32, 0.02);
  group.add(light);
  const baseIntensity = light.intensity;
  group.userData.dynamic = true; // kept live (not baked)
  return {
    group, light,
    update(t) {
      uniforms.uTime.value = t;
      const flick = 0.8 + 0.1 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.7 + 1.3) + 0.05 * Math.sin(t * 23.1 + 0.4);
      light.intensity = baseIntensity * flick;
      endMat.emissiveIntensity = 0.45 + 0.25 * flick;
    },
  };
}

// ---------------------------------------------------------------- fir twig (shared by tree + garland)
export function createTwigGeometry({ needles = 16, length = 0.15, needleLen = 0.045, needleRadius = 0.0028 } = {}) {
  // low-poly fir sprig: stem + flat triangular needles (1 tri each, double-sided material)
  const pos = [];
  const r = rng(7);
  const tri = (a, b, c) => { pos.push(...a, ...b, ...c); };
  // stem: 2 crossed quads would cost more; a single thin quad strip along z
  const sw = 0.0035;
  const s0 = [-sw, 0, 0], s1 = [sw, 0, 0], s2 = [sw * 0.6, 0, length], s3 = [-sw * 0.6, 0, length];
  tri(s0, s1, s2); tri(s0, s2, s3);
  const rot = (v, ax, ay, az) => {
    let [x, y, z] = v;
    // rotateX
    let y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax); y = y1; z = z1;
    // rotateZ
    let x1 = x * Math.cos(az) - y * Math.sin(az); y1 = x * Math.sin(az) + y * Math.cos(az); x = x1; y = y1;
    // rotateY
    x1 = x * Math.cos(ay) + z * Math.sin(ay); z1 = -x * Math.sin(ay) + z * Math.cos(ay); x = x1; z = z1;
    return [x, y, z];
  };
  const needle = (L, w, ax, ay, az, tz) => {
    const a = rot([0, 0, 0], ax, ay, az), b = rot([-w, 0, L * 0.55], ax, ay, az), c = rot([0, 0, L], ax, ay, az), d = rot([w, 0, L * 0.55], ax, ay, az);
    for (const q of [a, b, c, d]) q[2] += tz;
    tri(a, b, c); tri(a, c, d);
  };
  for (let i = 0; i < needles; i++) {
    const t = (i + 0.5) / needles;
    const side = i % 2 ? 1 : -1;
    const up = (r() - 0.35) * 0.9;
    const L = needleLen * (0.75 + 0.35 * (1 - t));
    needle(L * 1.05, needleRadius * 1.6, -(Math.PI / 2 - 0.65) + up * 0.4, side * (0.9 + r() * 0.4), 0, t * length);
    const L2 = needleLen * 0.8;
    needle(L2 * 1.05, needleRadius * 1.5, 0.7 + r() * 0.3, 0, side * (0.4 + r() * 0.5), t * length);
  }
  needle(needleLen * 0.9, 0.003, -Math.PI / 2, 0, 0, length + needleLen * 0.0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function needleMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, envMapIntensity: 0.7, side: THREE.DoubleSide });
}

// ---------------------------------------------------------------- string lights
export class TwinkleLights {
  /** positions: array of Vector3; warm bulbs with slow, independent sine twinkle */
  constructor(positions, { radius = 0.011, color = new THREE.Color(1.0, 0.62, 0.28), strength = 5, seed = 3 } = {}) {
    const geo = new THREE.SphereGeometry(radius, 8, 6);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, positions.length);
    this.mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    const m = new THREE.Matrix4();
    const r = rng(seed);
    this.phase = new Float32Array(positions.length);
    this.speed = new Float32Array(positions.length);
    positions.forEach((p, i) => {
      m.makeTranslation(p.x, p.y, p.z);
      this.mesh.setMatrixAt(i, m);
      this.phase[i] = r() * Math.PI * 2;
      this.speed[i] = (Math.PI * 2) / (3.5 + r() * 4.0); // a full breath every 3.5 to 7.5 s
      this.mesh.setColorAt(i, color);
    });
    this.base = color.clone();
    this.strength = strength;
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.tmp = new THREE.Color();
  }
  update(t) {
    const n = this.mesh.count;
    for (let i = 0; i < n; i++) {
      const k = 0.55 + 0.45 * Math.sin(t * this.speed[i] + this.phase[i]);
      this.tmp.copy(this.base).multiplyScalar(this.strength * (0.35 + 0.65 * k));
      this.mesh.setColorAt(i, this.tmp);
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- Christmas tree
// Lush fir built from ~10k instanced sprigs in layered whorls plus an inner filler layer, so no trunk or
// core primitive is visible. Warm 2200K micro lights sit both on the surface and deeper inside for glow.
export function createChristmasTree({ height = 2.35, radius = 0.86, quality = 'high', seed = 11 } = {}) {
  const group = new THREE.Group();
  const r = rng(seed);
  const profile = (y) => {
    const h = THREE.MathUtils.clamp((y - 0.22) / (height - 0.22), 0, 1);
    return radius * Math.pow(1 - h, 1.0) * (0.96 + 0.04 * Math.sin(y * 23.0)) + 0.025;
  };
  // short trunk only at the very bottom (hidden by the skirt and gifts)
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.4, 10),
    new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.9 }));
  trunk.position.y = 0.2;
  group.add(trunk);

  const twigGeo = createTwigGeometry({ length: 0.19, needleLen: quality === 'low' ? 0.046 : 0.042, needles: quality === 'low' ? 8 : 12, needleRadius: 0.0039 });
  const transforms = [];
  const dummy = new THREE.Object3D();
  const density = quality === 'low' ? 0.4 : 1;
  const addTwig = (p, yaw, pitch, roll, sc) => {
    dummy.position.copy(p);
    dummy.rotation.set(pitch, yaw, roll, 'YXZ');
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    transforms.push(dummy.matrix.clone());
  };
  // distinct branch whorls ~0.24 m apart: each whorl has long, drooping outer branches, the rows between are
  // shorter and tucked in, so the silhouette shows tiers instead of a smooth cone
  const WHORL = 0.24;
  for (let y = 0.24; y < height - 0.1; y += 0.06) {
    const R = profile(y);
    const ph = (((y - 0.24) / WHORL) % 1 + 1) % 1;          // 0 = whorl row
    const whorl = Math.pow(0.5 + 0.5 * Math.cos(ph * Math.PI * 2), 1.4); // 1 at whorl, ~0 between
    const branches = Math.max(5, Math.round((7 + R * 13) * (0.9 + r() * 0.2) * (0.75 + 0.35 * whorl)));
    const off = r() * Math.PI * 2;
    for (let b = 0; b < branches; b++) {
      const a = off + (b / branches) * Math.PI * 2 + (r() - 0.5) * 0.4;
      if (r() < 0.08 + 0.12 * (1 - whorl)) continue; // gaps between branches, like a real fir
      const asym = 1 + 0.16 * Math.sin(3 * a + y * 2.6) + 0.1 * Math.sin(5 * a + 1.7 + y * 5.0) + 0.06 * Math.sin(2 * a + 0.4);
      const len = R * (0.62 + 0.5 * whorl) * (0.84 + r() * 0.3) * asym;
      const droop = (0.1 + 0.16 * whorl) * (1 - 0.6 * y / height);
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const baseYaw = Math.atan2(dir.x, dir.z);
      const steps = Math.max(2, Math.round(len / 0.05));
      for (let s = 1; s <= steps; s++) {
        const u = s / steps;
        if (r() > density) continue;
        const p = new THREE.Vector3(dir.x * len * u, y - 0.02 * Math.sin(u * Math.PI) - droop * u * u + 0.02 * u, dir.z * len * u);
        for (const side of [-1, 1, 0]) {
          if (side === 0 && r() > 0.5) continue;
          const yaw = baseYaw + side * (0.6 + r() * 0.55);
          addTwig(p, yaw, -0.1 - r() * 0.45 + u * 0.2 + (side === 0 ? -0.5 : 0), (r() - 0.5) * 1.4, 0.8 + r() * 0.45 - 0.2 * (1 - u));
        }
      }
      addTwig(new THREE.Vector3(dir.x * len, y + 0.05 - droop, dir.z * len), baseYaw, -0.15 + droop, 0, 1.05);
    }
    // inner filler: sprigs pointing every way between trunk and surface (kills the dark core)
    const fill = Math.round((10 + R * 30) * density);
    for (let i = 0; i < fill; i++) {
      const a = r() * Math.PI * 2, rr = R * (0.2 + r() * 0.55);
      addTwig(new THREE.Vector3(Math.cos(a) * rr, y + (r() - 0.5) * 0.06, Math.sin(a) * rr), r() * Math.PI * 2, -0.6 + r() * 1.0, r() * 3, 1.0);
    }
  }
  for (let i = 0; i < 14; i++) {
    addTwig(new THREE.Vector3(0, height - 0.2 + i * 0.012, 0), (i / 14) * Math.PI * 2, -1.15 + r() * 0.3, 0, 0.75);
  }
  const twigs = new THREE.InstancedMesh(twigGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.58, envMapIntensity: 0.6, side: THREE.DoubleSide }), transforms.length);
  const c = new THREE.Color();
  transforms.forEach((m, i) => {
    twigs.setMatrixAt(i, m);
    // noble-fir greens: some blue-green, some yellow-green tips
    const tone = r();
    c.setHSL(0.37 + (tone - 0.5) * 0.08, 0.34 + r() * 0.16, 0.075 + r() * 0.06);
    twigs.setColorAt(i, c);
  });
  twigs.castShadow = true; twigs.receiveShadow = true;
  group.add(twigs);
  group.userData.twigCount = transforms.length;

  // warm micro lights: on the surface and inside for depth
  const bulbs = [];
  const nBulbs = quality === 'low' ? 260 : 480;
  for (let i = 0; i < nBulbs; i++) {
    const y = 0.3 + Math.pow(r(), 0.9) * (height - 0.42);
    const a = r() * Math.PI * 2;
    const deep = r() < 0.3;
    const R = profile(y) * (deep ? 0.45 + r() * 0.3 : 0.84 + r() * 0.14);
    bulbs.push(new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R));
  }
  const lights = new TwinkleLights(bulbs, { strength: 2.6, seed: seed + 1, radius: 0.0075, color: new THREE.Color(1.0, 0.5, 0.16) });
  group.add(lights.mesh);

  // ornaments: gold, deep red gloss, champagne glass and small matte cream ones
  const ornGeo = new THREE.SphereGeometry(1, 14, 10);
  const mats = [
    new THREE.MeshPhysicalMaterial({ color: 0xc8a050, metalness: 1, roughness: 0.2 }),
    new THREE.MeshPhysicalMaterial({ color: 0x6e0d16, metalness: 0.15, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }),
    new THREE.MeshPhysicalMaterial({ color: 0xe8d6b5, metalness: 0.8, roughness: 0.35 }),
    new THREE.MeshPhysicalMaterial({ color: 0xece4d6, metalness: 0, roughness: 0.85, sheen: 0.5 }),
  ];
  const capMat = new THREE.MeshStandardMaterial({ color: 0xb8964f, metalness: 1, roughness: 0.3 });
  const capGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 6);
  const per = quality === 'low' ? 14 : 22;
  mats.forEach((mat, k) => {
    const inst = new THREE.InstancedMesh(ornGeo, mat, per);
    const caps = new THREE.InstancedMesh(capGeo, capMat, per);
    for (let i = 0; i < per; i++) {
      const y = 0.4 + Math.pow(r(), 0.85) * (height - 0.7);
      const a = r() * Math.PI * 2;
      const R = profile(y) * (0.8 + r() * 0.1);
      const sz = (k === 3 ? 0.026 : 0.032) + r() * 0.02 - (y / height) * 0.008;
      dummy.position.set(Math.cos(a) * R, y - 0.035, Math.sin(a) * R);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(sz); dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      dummy.position.y += sz * 1.05; dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
    }
    inst.castShadow = true;
    group.add(inst, caps);
  });

  // brass star topper
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? 0.04 : 0.1;
    if (i === 0) star.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else star.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  star.closePath();
  const starMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2 }),
    new THREE.MeshPhysicalMaterial({ color: 0xd2a855, metalness: 1, roughness: 0.2, emissive: 0xff9a40, emissiveIntensity: 0.5 }));
  starMesh.position.set(0, height + 0.05, -0.008);
  group.add(starMesh);

  const glow = new THREE.PointLight(0xffa04a, 1.3, 3.2, 2);
  glow.position.set(0, height * 0.42, 0.3);
  group.add(glow);
  const glow2 = new THREE.PointLight(0xffa04a, 0.7, 2.4, 2);
  glow2.position.set(0.1, height * 0.72, 0.2);
  group.add(glow2);

  group.userData.dynamic = true; // kept live (not baked)
  return {
    group, lights,
    update(t) {
      lights.update(t);
      glow.intensity = 1.3 * (0.92 + 0.08 * Math.sin(t * 0.8));
    },
  };
}

// ---------------------------------------------------------------- wrapped gift with satin ribbon and bow
export function createGift({ w = 0.3, h = 0.22, d = 0.26, paper = 0x6b1f24, ribbon = 0xd4b46a, metallic = true, seed = 1 } = {}) {
  const g = new THREE.Group();
  const r = rng(seed);
  const paperMat = new THREE.MeshPhysicalMaterial({ color: paper, roughness: 0.6, sheen: 0.3 });
  const ribMat = new THREE.MeshPhysicalMaterial({ color: ribbon, roughness: 0.28, metalness: metallic ? 0.55 : 0, sheen: metallic ? 0 : 1, sheenColor: new THREE.Color(ribbon) });
  const RB = (w2, h2, d2, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), mat); m.castShadow = true; m.receiveShadow = true; return m; };
  const box = RB(w, h, d, paperMat); box.position.y = h / 2; g.add(box);
  const rw = Math.min(w, d) * 0.12;
  const b1 = RB(w + 0.004, h + 0.004, rw, ribMat); b1.position.y = h / 2; g.add(b1);
  const b2 = RB(rw, h + 0.004, d + 0.004, ribMat); b2.position.y = h / 2; g.add(b2);
  // bow: two flattened loops + knot + two tails
  const loopR = Math.min(w, d) * 0.16;
  for (const sgn of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(loopR, rw * 0.22, 8, 20), ribMat);
    loop.scale.set(1, 0.75, 0.55);
    loop.position.set(sgn * loopR * 0.95, h + loopR * 0.55, 0);
    loop.rotation.set(0, 0, sgn * 0.5);
    loop.castShadow = true; g.add(loop);
    const tail = RB(rw * 0.9, 0.004, loopR * 1.8, ribMat);
    tail.position.set(sgn * rw * 0.8, h + 0.003, loopR * 0.8);
    tail.rotation.set(0.05, sgn * 0.5, 0);
    g.add(tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(rw * 0.7, 12, 8), ribMat);
  knot.scale.set(1, 0.7, 1); knot.position.y = h + rw * 0.4; g.add(knot);
  g.rotation.y = (r() - 0.5) * 0.9;
  g.userData.dynamic = true; g.userData.occluder = true; // kept live; exported only as a shadow caster for the bake
  return g;
}

// ---------------------------------------------------------------- lamps (warm 2400K pools of light)
export function createTableLamp({ quality = 'high', baseColor = 0xb9a58c, shadeColor = 0xf1e3c8, intensity = 2.2, height = 0.62 } = {}) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 20), new THREE.MeshPhysicalMaterial({ color: baseColor, roughness: 0.35, clearcoat: 0.6 }));
  base.scale.set(1, 1.25, 1); base.position.y = 0.14; base.castShadow = true; g.add(base);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, height * 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xb08d4f, metalness: 1, roughness: 0.3 }));
  neck.position.y = 0.28 + height * 0.17; g.add(neck);
  const shadeMat = new THREE.MeshStandardMaterial({ color: shadeColor, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffa858, emissiveIntensity: 0.45 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.24, 40, 1, true), shadeMat);
  shade.position.y = height - 0.06; shade.userData.dynamic = true; shade.userData.occluder = true; g.add(shade);
  const light = new THREE.PointLight(0xffa457, intensity, 5, 2);
  light.position.y = height - 0.08;
  if (quality === 'high') { light.castShadow = true; light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.002; light.shadow.radius = 6; light.shadow.camera.near = 0.15; }
  g.add(light);
  return g;
}

export function createFloorLamp({ quality = 'high', intensity = 2.4 } = {}) {
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xa88445, metalness: 1, roughness: 0.32 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.025, 32), new THREE.MeshStandardMaterial({ color: 0x1b1816, metalness: 0.5, roughness: 0.4 }));
  base.position.y = 0.012; base.castShadow = true; g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.45, 10), brass);
  pole.position.y = 0.74; pole.castShadow = true; g.add(pole);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.24, 0.3, 40, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xeee0c6, roughness: 0.95, side: THREE.DoubleSide, emissive: 0xffa858, emissiveIntensity: 0.45 }));
  shade.position.y = 1.5; shade.userData.dynamic = true; shade.userData.occluder = true; g.add(shade);
  const light = new THREE.PointLight(0xffa457, intensity, 6, 2);
  light.position.y = 1.47;
  if (quality === 'high') { light.castShadow = true; light.shadow.mapSize.set(512, 512); light.shadow.bias = -0.002; light.shadow.radius = 6; light.shadow.camera.near = 0.15; }
  g.add(light);
  return g;
}

// ---------------------------------------------------------------- garland along a curve
export function createGarland(curve, { quality = 'high', seed = 21 } = {}) {
  const group = new THREE.Group();
  const r = rng(seed);
  const twigGeo = createTwigGeometry({ length: 0.12, needleLen: 0.04 });
  const len = curve.getLength();
  const n = Math.round(len / (quality === 'low' ? 0.02 : 0.012));
  const twigs = new THREE.InstancedMesh(twigGeo, needleMaterial(), n);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    dummy.position.copy(p).add(new THREE.Vector3((r() - 0.5) * 0.05, (r() - 0.3) * 0.04, (r() - 0.5) * 0.05));
    dummy.lookAt(p.clone().add(tan).add(new THREE.Vector3((r() - 0.5) * 1.6, (r() - 0.5) * 1.2, (r() - 0.5) * 1.6)));
    dummy.scale.setScalar(0.8 + r() * 0.5);
    dummy.updateMatrix();
    twigs.setMatrixAt(i, dummy.matrix);
    c.setHSL(0.33 + (r() - 0.5) * 0.05, 0.4, 0.1 + r() * 0.06);
    twigs.setColorAt(i, c);
  }
  twigs.castShadow = true; twigs.receiveShadow = true;
  group.add(twigs);
  const bulbs = [];
  const nb = Math.round(len / 0.07);
  for (let i = 0; i < nb; i++) {
    const p = curve.getPointAt((i + 0.5) / nb);
    bulbs.push(p.add(new THREE.Vector3((r() - 0.5) * 0.06, 0.02 + (r() - 0.5) * 0.04, 0.03 + r() * 0.03)));
  }
  const lights = new TwinkleLights(bulbs, { strength: 5, seed: seed + 5, radius: 0.009 });
  group.add(lights.mesh);
  group.userData.dynamic = true; // kept live (not baked)
  return { group, update: (t) => lights.update(t) };
}

// ---------------------------------------------------------------- candles
export function createCandle({ height = 0.2, radius = 0.035, seed = 1 } = {}) {
  const group = new THREE.Group();
  const wax = new THREE.MeshPhysicalMaterial({ color: 0xf1e6d2, roughness: 0.55, transmission: 0, sheen: 0.3, emissive: 0xffa040, emissiveIntensity: 0.04 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 24), wax);
  body.position.y = height / 2; body.castShadow = true; body.receiveShadow = true;
  group.add(body);
  const flameMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSeed: { value: seed } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; uniform float uTime; uniform float uSeed; void main(){ vUv=uv; vec3 p=position; p.x += sin(uTime*9.0+uSeed)*0.0015*uv.y; ' +
      'vec4 mv = modelViewMatrix*vec4(0.0,0.0,0.0,1.0); mv.xy += p.xy; gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec2 vUv; uniform float uTime; uniform float uSeed; void main(){ vec2 c=vUv-vec2(0.5,0.3); c.x*=2.4; c.y*= c.y>0.0 ? 0.75 : 1.6;' +
      ' float d=length(c); float f=1.0-smoothstep(0.05,0.32,d); f*=0.85+0.15*sin(uTime*13.0+uSeed*3.0);' +
      ' vec3 col=mix(vec3(1.0,0.45,0.08), vec3(1.0,0.9,0.7), smoothstep(0.3,0.9,f)); gl_FragColor=vec4(col*f*4.0, f); }',
  });
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.06), flameMat);
  flame.position.y = height + 0.028;
  flame.renderOrder = 11;
  group.add(flame);
  group.userData.dynamic = true; // kept live (not baked)
  return { group, update: (t) => { flameMat.uniforms.uTime.value = t; } };
}

// ---------------------------------------------------------------- night sky + snow behind a window
export function createWindowNight({ width = 1.4, height = 2.0, depth = 1.5 } = {}) {
  const group = new THREE.Group();
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(width * 3.2, height * 2.2), new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: NOISE_GLSL + 'varying vec2 vUv; void main(){ vec2 uv=vUv; vec3 top=vec3(0.006,0.012,0.035), hor=vec3(0.03,0.05,0.10);' +
      ' vec3 col=mix(hor, top, smoothstep(0.3,1.0,uv.y));' +
      ' float ridge=0.36+0.07*fbm(vec2(uv.x*3.0,1.0))+0.10*pow(fbm(vec2(uv.x*14.0,3.0)),2.0);' +
      ' float trees=smoothstep(ridge+0.004, ridge-0.004, uv.y);' +
      ' float ground=smoothstep(0.30,0.24,uv.y); vec3 snow=vec3(0.10,0.13,0.20)*(0.8+0.3*fbm(uv*vec2(20.0,6.0)));' +
      ' col=mix(col, vec3(0.004,0.008,0.012), trees); col=mix(col, snow, ground);' +
      ' float star=step(0.9985, hash(floor(uv*vec2(420.0,300.0))))*smoothstep(0.5,0.8,uv.y); col+=star*0.25;' +
      ' gl_FragColor=vec4(col*1.6,1.0); }',
  }));
  sky.position.z = -depth;
  group.add(sky);
  // falling snow
  const N = 700;
  const pos = new Float32Array(N * 3);
  const r = rng(5);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (r() - 0.5) * width * 2.4;
    pos[i * 3 + 1] = (r() - 0.5) * height * 1.6;
    pos[i * 3 + 2] = -0.15 - r() * (depth - 0.25);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const flakeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uH: { value: height * 1.6 }, uPx: { value: 1 } },
    transparent: true, depthWrite: false,
    vertexShader: 'uniform float uTime; uniform float uH; uniform float uPx; void main(){ vec3 p=position; float s=0.12+0.08*fract(p.x*13.1);' +
      ' p.y = mod(p.y - uTime*s + uH*0.5, uH) - uH*0.5; p.x += sin(uTime*0.6 + p.z*4.0 + p.y)*0.05;' +
      ' vec4 mv=modelViewMatrix*vec4(p,1.0); gl_PointSize = uPx * 14.0 / -mv.z; gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'void main(){ float d=length(gl_PointCoord-0.5); float a=1.0-smoothstep(0.1,0.5,d); gl_FragColor=vec4(vec3(0.55,0.62,0.8)*a, a*0.8); }',
  });
  const flakes = new THREE.Points(geo, flakeMat);
  group.add(flakes);
  group.userData.dynamic = true; // kept live (not baked)
  return {
    group,
    setPixelRatio(px) { flakeMat.uniforms.uPx.value = px; },
    update(t) { flakeMat.uniforms.uTime.value = t; },
  };
}
