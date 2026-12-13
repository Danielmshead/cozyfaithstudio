// A picture frame whose opening always matches the artwork's aspect ratio.
// Matte paper print, optional mat board, beveled moulding. No glass (no glare).
import * as THREE from 'three';

const FINISHES = {
  black: { wood: 'black_oak_veneer', tint: 0x5a4f47 },
  oak: { wood: 'oak_veneer_01', tint: 0xffffff },
  white: { wood: null, color: 0xefe9df },
};

export class ArtFrame {
  constructor(slot, assets) {
    this.slot = slot;
    this.assets = assets;
    this.group = new THREE.Group();
    this.group.name = 'frame:' + slot.id;
    this.group.position.fromArray(slot.position);
    this.group.rotation.y = slot.rotationY || 0;
    this.finish = slot.finish || 'black';
    this.withMat = slot.mat !== false;
    this.aspect = 0.8;
    this.artMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0, envMapIntensity: 0.5 });
    this.matMaterial = new THREE.MeshStandardMaterial({ color: 0xf3efe7, roughness: 0.95, envMapIntensity: 0.5 });
    this.frameMaterials = {};
    this.selectedTarget = 0;
    this.rebuild();
  }

  frameMaterial(finish) {
    if (!this.frameMaterials[finish]) {
      const f = FINISHES[finish];
      let m;
      if (f.wood) {
        m = this.assets.pbr(f.wood, { repeat: [3, 3], normalScale: 0.5 });
        m.color.set(f.tint);
      } else {
        m = new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.45 });
      }
      this.frameMaterials[finish] = m;
    }
    return this.frameMaterials[finish];
  }

  rebuild() {
    for (const c of [...this.group.children]) { this.group.remove(c); if (c.geometry) c.geometry.dispose(); }
    const s = this.slot;
    const moulding = s.moulding || 0.03;
    const depth = 0.032;
    const matW = this.withMat ? (s.matWidth || 0.06) : 0;
    let artH = s.maxHeight - 2 * (moulding + matW);
    let artW = artH * this.aspect;
    const maxArtW = (s.maxWidth || 99) - 2 * (moulding + matW);
    if (artW > maxArtW) { artW = maxArtW; artH = artW / this.aspect; }
    const innerW = artW + 2 * matW, innerH = artH + 2 * matW;
    const outerW = innerW + 2 * moulding, outerH = innerH + 2 * moulding;
    this.size = { outerW, outerH, artW, artH };
    const tag = (o) => { o.userData.slotId = s.id; o.castShadow = true; o.receiveShadow = true; this.group.add(o); return o; };

    const rect = (w, h, path) => {
      path.moveTo(-w / 2, -h / 2); path.lineTo(w / 2, -h / 2); path.lineTo(w / 2, h / 2); path.lineTo(-w / 2, h / 2); path.closePath();
      return path;
    };
    const hole = (w, h) => {
      const p = new THREE.Path();
      p.moveTo(-w / 2, -h / 2); p.lineTo(-w / 2, h / 2); p.lineTo(w / 2, h / 2); p.lineTo(w / 2, -h / 2); p.closePath();
      return p;
    };
    const shape = rect(outerW, outerH, new THREE.Shape());
    shape.holes.push(hole(innerW, innerH));
    const bevel = 0.004;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: 1 });
    geo.translate(0, 0, bevel);
    this.frameMesh = tag(new THREE.Mesh(geo, this.frameMaterial(this.finish)));

    const back = tag(new THREE.Mesh(new THREE.BoxGeometry(outerW - 0.012, outerH - 0.012, 0.01), this.matMaterial));
    back.position.z = 0.006;

    if (matW > 0) {
      const ms = rect(innerW, innerH, new THREE.Shape());
      ms.holes.push(hole(artW, artH));
      const mg = new THREE.ExtrudeGeometry(ms, { depth: 0.002, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0022, bevelSegments: 1, curveSegments: 1 });
      const mat = tag(new THREE.Mesh(mg, this.matMaterial));
      mat.position.z = depth - 0.012;
      mat.castShadow = false;
    }
    const art = tag(new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), this.artMaterial));
    art.position.z = depth - 0.0135;
    art.castShadow = false;
    this.artMesh = art;

    const pad = 0.025;
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector3(a * (outerW / 2 + pad), b * (outerH / 2 + pad), 0.012));
    this.highlight = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, toneMapped: false }));
    this.highlight.userData.slotId = s.id;
    this.group.add(this.highlight);
  }

  setArt(texture, aspect) {
    this.artMaterial.map = texture;
    this.artMaterial.needsUpdate = true;
    if (Math.abs(aspect - this.aspect) > 0.001) { this.aspect = aspect; this.rebuild(); }
  }

  setFinish(finish) { this.finish = finish; this.frameMesh.material = this.frameMaterial(finish); }
  setMat(on) { this.withMat = on; this.rebuild(); }
  setSelected(on) { this.selectedTarget = on ? 1 : 0; }

  update(dt) {
    const m = this.highlight.material;
    m.opacity += (this.selectedTarget * 0.8 - m.opacity) * Math.min(1, dt * 6);
    this.highlight.visible = m.opacity > 0.01;
  }

  /** camera position + target to look straight at this frame from distance meters away */
  viewpoint(distance = 2.2, height = null) {
    const p = new THREE.Vector3().fromArray(this.slot.position);
    const n = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.slot.rotationY || 0);
    const cam = p.clone().addScaledVector(n, distance);
    cam.y = height != null ? height : Math.max(1.3, p.y - 0.15);
    return { position: cam.toArray(), target: p.toArray() };
  }
}
