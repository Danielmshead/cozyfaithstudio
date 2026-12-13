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
export function createFire({ width = 0.7, height = 0.55, quality = 'high', barkMaterial = null } = {}) {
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
  const light = new THREE.PointLight(0xff8f45, 3.2, 8, 2);
  light.position.set(0, 0.32, 0.02);
  group.add(light);
  const baseIntensity = light.intensity;
  return {
    group, light,
    update(t) {
      uniforms.uTime.value = t;
      const flick = 0.82 + 0.09 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.7 + 1.3) + 0.05 * Math.sin(t * 23.1 + 0.4);
      light.intensity = baseIntensity * flick;
      endMat.emissiveIntensity = 0.45 + 0.25 * flick;
    },
  };
}

// ---------------------------------------------------------------- fir twig (shared by tree + garland)
export function createTwigGeometry({ needles = 16, length = 0.15, needleLen = 0.045 } = {}) {
  const parts = [];
  const r = rng(7);
  const stem = new THREE.CylinderGeometry(0.0025, 0.004, length, 4, 1);
  stem.rotateX(Math.PI / 2); stem.translate(0, 0, length / 2);
  parts.push(stem);
  for (let i = 0; i < needles; i++) {
    const t = (i + 0.5) / needles;
    const side = i % 2 ? 1 : -1;
    // flattened 3-sided needle
    const g = new THREE.ConeGeometry(0.0028, needleLen * (0.75 + 0.35 * (1 - t)), 3, 1);
    g.scale(1, 1, 0.55);
    g.translate(0, needleLen * 0.45, 0);
    const up = (r() - 0.35) * 0.9;
    g.rotateX(Math.PI / 2 - 0.65);
    g.rotateZ(0);
    g.rotateY(side * (0.9 + r() * 0.4));
    g.rotateX(-up * 0.4);
    g.translate(0, 0, t * length);
    parts.push(g);
    // a second, upward row makes the twig read as a full fir sprig
    const g2 = new THREE.ConeGeometry(0.0026, needleLen * 0.8, 3, 1);
    g2.scale(1, 1, 0.55);
    g2.translate(0, needleLen * 0.4, 0);
    g2.rotateX(-0.7 - r() * 0.3);
    g2.rotateZ(side * (0.4 + r() * 0.5));
    g2.translate(0, 0, t * length);
    parts.push(g2);
  }
  const tip = new THREE.ConeGeometry(0.003, needleLen * 0.9, 3, 1);
  tip.rotateX(Math.PI / 2); tip.translate(0, 0, length + needleLen * 0.35);
  parts.push(tip);
  const geo = mergeGeometries(parts.map((p) => p.toNonIndexed()));
  geo.computeVertexNormals();
  return geo;
}

function needleMaterial() {
  return new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, envMapIntensity: 0.7 });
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
export function createChristmasTree({ height = 2.3, radius = 0.85, quality = 'high', seed = 11 } = {}) {
  const group = new THREE.Group();
  const r = rng(seed);
  const profile = (y) => {
    const h = THREE.MathUtils.clamp((y - 0.28) / (height - 0.28), 0, 1);
    return radius * Math.pow(1 - h, 1.05) + 0.03;
  };
  // trunk + stand
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, height * 0.92, 10),
    new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: 0.9 }));
  trunk.position.y = height * 0.46; trunk.castShadow = true;
  group.add(trunk);

  // dense inner body so no gaps show through
  const body = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.72, height * 0.9, 24, 6, true),
    new THREE.MeshStandardMaterial({ color: 0x0b1a0f, roughness: 1 }));
  body.position.y = height * 0.5 + 0.06; body.castShadow = true;
  group.add(body);

  const twigGeo = createTwigGeometry({});
  const transforms = [];
  const dummy = new THREE.Object3D();
  const density = quality === 'low' ? 0.55 : 1;
  const whorlStep = 0.085;
  for (let y = 0.3; y < height - 0.12; y += whorlStep) {
    const R = profile(y);
    const branches = Math.max(5, Math.round((7 + R * 12) * (0.9 + r() * 0.2)));
    const off = r() * Math.PI * 2;
    for (let b = 0; b < branches; b++) {
      const a = off + (b / branches) * Math.PI * 2 + (r() - 0.5) * 0.35;
      const len = R * (0.85 + r() * 0.25);
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const steps = Math.max(2, Math.round(len / 0.055));
      for (let s = 1; s <= steps; s++) {
        const u = s / steps;
        if (r() > density) continue;
        // branch droops then lifts at the tip
        const p = new THREE.Vector3(dir.x * len * u, y - 0.05 * Math.sin(u * Math.PI) + 0.06 * u * u, dir.z * len * u);
        for (const side of [-1, 1]) {
          dummy.position.copy(p);
          const yaw = Math.atan2(dir.x, dir.z) + side * (0.55 + r() * 0.5);
          dummy.rotation.set(-0.15 - r() * 0.35 + u * 0.25, yaw, (r() - 0.5) * 1.2, 'YXZ');
          const sc = 0.85 + r() * 0.4 - 0.25 * (1 - u);
          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          transforms.push(dummy.matrix.clone());
        }
      }
      // twig at the tip pointing outward
      dummy.position.set(dir.x * len, y + 0.05, dir.z * len);
      dummy.rotation.set(-0.2, Math.atan2(dir.x, dir.z), 0, 'YXZ');
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      transforms.push(dummy.matrix.clone());
    }
  }
  // crown
  for (let i = 0; i < 10; i++) {
    dummy.position.set(0, height - 0.18 + i * 0.012, 0);
    dummy.rotation.set(-1.1 + r() * 0.3, (i / 10) * Math.PI * 2, 0, 'YXZ');
    dummy.scale.setScalar(0.8);
    dummy.updateMatrix();
    transforms.push(dummy.matrix.clone());
  }
  const twigs = new THREE.InstancedMesh(twigGeo, needleMaterial(), transforms.length);
  const c = new THREE.Color();
  transforms.forEach((m, i) => {
    twigs.setMatrixAt(i, m);
    c.setHSL(0.33 + (r() - 0.5) * 0.05, 0.42 + r() * 0.15, 0.10 + r() * 0.07);
    twigs.setColorAt(i, c);
  });
  twigs.castShadow = true; twigs.receiveShadow = true;
  group.add(twigs);

  // string lights wrapped as a loose spiral just inside the outer surface
  const bulbs = [];
  const nBulbs = quality === 'low' ? 170 : 260;
  for (let i = 0; i < nBulbs; i++) {
    const u = i / nBulbs;
    const y = 0.32 + u * (height - 0.5);
    const a = u * Math.PI * 2 * 11 + (r() - 0.5) * 0.6;
    const R = profile(y) * (0.86 + r() * 0.12);
    bulbs.push(new THREE.Vector3(Math.cos(a) * R, y + (r() - 0.5) * 0.06, Math.sin(a) * R));
  }
  const lights = new TwinkleLights(bulbs, { strength: 6, seed: seed + 1 });
  group.add(lights.mesh);

  // ornaments
  const ornGeo = new THREE.SphereGeometry(1, 20, 14);
  const mats = [
    new THREE.MeshPhysicalMaterial({ color: 0xc9a14a, metalness: 1, roughness: 0.22 }),
    new THREE.MeshPhysicalMaterial({ color: 0x7a0f17, metalness: 0.1, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
    new THREE.MeshPhysicalMaterial({ color: 0xe9e1d2, metalness: 0.0, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15, sheen: 0.4 }),
  ];
  const per = quality === 'low' ? 18 : 26;
  mats.forEach((mat, k) => {
    const inst = new THREE.InstancedMesh(ornGeo, mat, per);
    for (let i = 0; i < per; i++) {
      const y = 0.38 + Math.pow(r(), 0.8) * (height - 0.65);
      const a = r() * Math.PI * 2;
      const R = profile(y) * (0.82 + r() * 0.1);
      const s = 0.03 + r() * 0.022 - (y / height) * 0.01;
      dummy.position.set(Math.cos(a) * R, y - 0.03, Math.sin(a) * R);
      dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.castShadow = true;
    group.add(inst);
  });

  // star: simple faceted gold star
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? 0.045 : 0.11;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) star.moveTo(x, y); else star.lineTo(x, y);
  }
  star.closePath();
  const starMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 1 }),
    new THREE.MeshPhysicalMaterial({ color: 0xd9b25c, metalness: 1, roughness: 0.18, emissive: 0xffc070, emissiveIntensity: 0.7 }));
  starMesh.position.set(0, height + 0.06, -0.01);
  group.add(starMesh);

  // warm glow from inside the tree
  const glow = new THREE.PointLight(0xffb066, 1.1, 3.0, 2);
  glow.position.set(0, height * 0.45, 0.2);
  group.add(glow);
  const glow2 = new THREE.PointLight(0xffb066, 0.6, 2.5, 2);
  glow2.position.set(0.1, height * 0.75, 0.15);
  group.add(glow2);

  return {
    group, lights,
    update(t) {
      lights.update(t);
      glow.intensity = 1.1 * (0.9 + 0.1 * Math.sin(t * 0.9));
    },
  };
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
  return {
    group,
    setPixelRatio(px) { flakeMat.uniforms.uPx.value = px; },
    update(t) { flakeMat.uniforms.uTime.value = t; },
  };
}
