// Baked-lighting support. Static meshes are exported, light-baked in Blender (Cycles GI, see _src/showroom/bake/)
// and loaded back as one glTF whose second UV set carries a shared lightmap atlas. Dynamic things (fire, tree,
// candles, gifts, frames, glass) stay live in three.js.
import * as THREE from 'three';

export function isDynamic(o) {
  if (o.isInstancedMesh || o.isPoints || o.isLine || o.isLight || o.userData.blob) return true;
  const m = o.material;
  if (m && (m.transparent || m.isShaderMaterial || m.isRawShaderMaterial)) return true;
  for (let p = o; p; p = p.parent) if (p.userData && p.userData.dynamic) return true;
  return false;
}

/** shared by every baked material: the fire adds a small flickering warm term on top of the lightmap */
export const fireUniforms = {
  uFlicker: { value: 1 },
  uFirePos: { value: new THREE.Vector3(0, 0.45, -2.85) },
  uFireCol: { value: new THREE.Color(1.0, 0.42, 0.12) },
  uFireAmt: { value: 0.22 },
};

// Baked surfaces must not receive the realtime lights again (they are already in the lightmap): compile them with
// zero direct lights. They keep normal maps, roughness and image-based specular from the room's own reflection probe.
function bakedPatch(shader) {
  Object.assign(shader.uniforms, fireUniforms);
  // three replaces NUM_*_LIGHTS tokens *after* onBeforeCompile and after resolving #includes, so resolve the
  // includes here and zero every light count ourselves: baked surfaces get light only from the lightmap + env probe.
  const NUMS = /\bNUM_(DIR_LIGHTS|POINT_LIGHTS|SPOT_LIGHTS|HEMI_LIGHTS|RECT_AREA_LIGHTS|DIR_LIGHT_SHADOWS|POINT_LIGHT_SHADOWS|SPOT_LIGHT_SHADOWS|SPOT_LIGHT_MAPS|SPOT_LIGHT_COORDS|SPOT_LIGHTS_SHADOWS)\b/g;
  const resolve = (src) => src.replace(/^[ \t]*#include +<([\w\d./]+)>/gm, (m, name) => (THREE.ShaderChunk[name] !== undefined ? resolve(THREE.ShaderChunk[name]) : m));
  const zero = (src) => resolve(src).replace(NUMS, '0');
  shader.vertexShader = zero(shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vBakeWorld;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvBakeWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;'));
  shader.fragmentShader = zero(shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vBakeWorld;\nuniform float uFlicker; uniform vec3 uFirePos; uniform vec3 uFireCol; uniform float uFireAmt;')
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nirradiance = mix(vec3(dot(irradiance, vec3(0.2126, 0.7152, 0.0722))), irradiance, 0.8);\n{ vec3 d = uFirePos - vBakeWorld; float k = uFireAmt * (uFlicker - 0.85) / (1.0 + dot(d, d) * 1.6);\n  irradiance += uFireCol * k * PI * max(0.25, dot(normal, normalize(d))); }'));
}

/**
 * Replace the procedural static meshes under root with the baked glTF.
 * opts: { model, lightmap, scale, intensity, envIntensity }
 */
export async function applyBake(viewer, root, opts) {
  const assets = viewer.assets;
  const [gltf, lm] = await Promise.all([
    assets.gltf.loadAsync(assets.base + opts.model),
    new Promise((res, rej) => assets.tex.load(assets.base + opts.lightmap, res, undefined, rej)),
  ]);
  lm.flipY = false; lm.channel = 1; lm.colorSpace = THREE.SRGBColorSpace;
  lm.generateMipmaps = true; lm.minFilter = THREE.LinearMipmapLinearFilter; lm.magFilter = THREE.LinearFilter;

  // drop the procedural statics (and contact-shadow blobs; the bake has real AO)
  const drop = [];
  root.traverse((o) => { if ((o.isMesh && !isDynamic(o)) || o.userData.blob) drop.push(o); });
  for (const o of drop) o.parent.remove(o);

  const mats = new Map();
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry; // lightmap UV travels as the custom glTF attribute _LM (Blender drops unused UV maps)
    if (g.attributes._lm) { g.setAttribute('uv1', g.attributes._lm); g.deleteAttribute('_lm'); }
    const m0 = o.material;
    if (!mats.has(m0)) {
      const m = new THREE.MeshStandardMaterial({
        map: m0.map, color: m0.color, normalMap: m0.normalMap, normalScale: m0.normalScale,
        roughnessMap: m0.roughnessMap, metalnessMap: m0.metalnessMap, roughness: m0.roughness, metalness: m0.metalness,
        side: m0.side, lightMap: lm, lightMapIntensity: opts.scale * Math.PI * (opts.intensity ?? 1),
        envMapIntensity: opts.envIntensity ?? 0.6,
      });
      m.onBeforeCompile = bakedPatch;
      m.customProgramCacheKey = () => 'baked';
      mats.set(m0, m);
    }
    o.material = mats.get(m0);
    o.castShadow = false; o.receiveShadow = false;
    o.userData.baked = true;
  });
  root.add(gltf.scene);
  return gltf.scene;
}

/** render a reflection / irradiance probe of the finished room once (dynamic objects then sit in the same light) */
export function roomProbe(viewer, position, hide = []) {
  const r = viewer.renderer;
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
  const cam = new THREE.CubeCamera(0.05, 30, rt);
  cam.position.copy(position);
  const env = viewer.scene.environment; viewer.scene.environment = null;
  const vis = hide.map((o) => o.visible); hide.forEach((o) => { o.visible = false; });
  cam.update(r, viewer.scene);
  hide.forEach((o, i) => { o.visible = vis[i]; });
  const pm = new THREE.PMREMGenerator(r);
  const tex = pm.fromCubemap(rt.texture).texture;
  pm.dispose(); rt.dispose(); viewer.scene.environment = env;
  return tex;
}
