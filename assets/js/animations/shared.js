import * as THREE from '../../vendor/three.min.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);

// One feather: hangs from its origin, gently cupped, shaded from quill to tip
export function featherGeo(len, wid, cBase, cMid, cTip) {
  // hangs from the origin towards -y, gently cupped
  const nU = 26, nV = 8, pos = [], col = [], idx = [];
  const a = new THREE.Color(cBase), b = new THREE.Color(cMid), c = new THREE.Color(cTip), t = new THREE.Color();
  for (let u = 0; u <= nU; u++) {
    const s = u / nU;
    const w = wid * Math.pow(Math.sin(Math.PI * Math.min(.985, s * .93 + .035)), .75) * (1 - s * .25);
    for (let v = 0; v <= nV; v++) {
      const q = v / nV * 2 - 1;
      const barb = 1 - .07 * Math.abs(q) * (u % 3 === 0 ? 1 : 0);
      pos.push(q * w * barb * .5 + Math.sin(s * 2.4) * wid * .12, -s * len - Math.abs(q) * w * .12, -q * q * wid * .22 + s * s * .12);
      if (s < .5) t.copy(a).lerp(b, s * 2); else t.copy(b).lerp(c, (s - .5) * 2);
      if (Math.abs(q) < .01) t.lerp(new THREE.Color('#fff6da'), .55 * (1 - s));
      col.push(t.r, t.g, t.b);
    }
  }
  for (let u = 0; u < nU; u++) for (let v = 0; v < nV; v++) {
    const i = u * (nV + 1) + v;
    idx.push(i, i + nV + 1, i + 1, i + 1, i + nV + 1, i + nV + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function lights(scene) {
  scene.add(new THREE.HemisphereLight(0xfff6e0, 0x123220, 1.7));
  const k = new THREE.DirectionalLight(0xffffff, 2.2); k.position.set(3, 5, 7); scene.add(k);
  const r = new THREE.DirectionalLight(0xffb45a, 1.3); r.position.set(-6, -1, 3); scene.add(r);
  const e = new THREE.DirectionalLight(0x8dffb8, .9); e.position.set(6, 1, -3); scene.add(e);
}
