// Shared asset loading: PBR texture sets, GLB models (meshopt), HDRI environment.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export class Assets {
  constructor(renderer, manager, baseUrl) {
    this.renderer = renderer;
    this.manager = manager;
    this.base = baseUrl;
    this.tex = new THREE.TextureLoader(manager);
    this.gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
    this.hdr = new HDRLoader(manager);
    this.maxAniso = renderer.capabilities.getMaxAnisotropy();
    this.cache = new Map();
    this.texCache = new Map();
  }

  texture(path, { srgb = false, repeat = null } = {}) {
    const key = path + '|' + (repeat ? repeat.join('x') : '');
    if (this.texCache.has(key)) return this.texCache.get(key);
    const t = this.tex.load(this.base + path);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = Math.min(8, this.maxAniso);
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeat[0], repeat[1]);
    }
    this.texCache.set(key, t);
    return t;
  }

  /** Poly Haven style texture set (diff / nor / arm). Returns a MeshStandardMaterial. */
  pbr(name, { repeat = [1, 1], color = 0xffffff, roughness = 1, metalness = 0, normalScale = 1, aoIntensity = 1, envMapIntensity = 1 } = {}) {
    const dir = 'assets/textures/' + name + '/';
    const map = this.texture(dir + 'diff.webp', { srgb: true, repeat });
    const normalMap = this.texture(dir + 'nor.webp', { repeat });
    const arm = this.texture(dir + 'arm.webp', { repeat });
    return new THREE.MeshStandardMaterial({
      map, normalMap, normalScale: new THREE.Vector2(normalScale, normalScale),
      aoMap: arm, aoMapIntensity: aoIntensity, roughnessMap: arm, metalnessMap: arm,
      roughness, metalness, color, envMapIntensity,
    });
  }

  async model(name) {
    if (!this.cache.has(name)) {
      this.cache.set(name, this.gltf.loadAsync(this.base + 'assets/models/' + name + '.glb'));
    }
    const g = await this.cache.get(name);
    const root = g.scene.clone(true);
    root.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    return root;
  }

  async environment(path) {
    const hdr = await this.hdr.loadAsync(this.base + path);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose();
    pmrem.dispose();
    return env;
  }
}

/** Put a model on the floor (or at height y) centred at (x, z), rotated by rotY, optionally scaled. */
export function place(obj, { x = 0, y = 0, z = 0, rotY = 0, fitWidth = null, fitHeight = null, scale = null } = {}) {
  obj.rotation.y = rotY;
  obj.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  let s = scale || 1;
  if (fitWidth) s = fitWidth / Math.max(size.x, size.z);
  if (fitHeight) s = fitHeight / size.y;
  obj.scale.multiplyScalar(s);
  obj.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.x += x - c.x;
  obj.position.z += z - c.z;
  obj.position.y += y - box.min.y;
  obj.updateMatrixWorld(true);
  return obj;
}
