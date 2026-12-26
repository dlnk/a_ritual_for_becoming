import * as THREE from '../../vendor/three.min.js';
import { clamp, featherGeo } from './shared.js';

export function buildBird(colors) {
  const bird = new THREE.Group();
  const irid = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: .28, metalness: .35, iridescence: .6, iridescenceIOR: 1.5, ...extra });
  // body and head as one turned profile, lying along +x
  const prof = [[0, -1.05], [.09, -.95], [.2, -.7], [.36, -.35], [.43, 0], [.38, .3], [.27, .48], [.3, .66], [.29, .82], [.19, .97], [.07, 1.05], [0, 1.07]].map(([r, y]) => new THREE.Vector2(r, y));
  const bodyG = new THREE.LatheGeometry(prof, 32);
  bodyG.rotateZ(-Math.PI / 2);
  const pos = bodyG.attributes.position, cols = [], c = new THREE.Color();
  const back = new THREE.Color(colors.back), belly = new THREE.Color(colors.belly), throat = new THREE.Color(colors.throat);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); let y = pos.getY(i);
    y += Math.max(0, x - .35) * .22 - Math.pow(Math.max(0, -x - .2), 2) * .25; pos.setY(i, y);
    const under = clamp((.02 - pos.getY(i)) * 5 + .2);
    c.copy(back).lerp(belly, under);
    if (x > .3 && x < .86 && y < .1) c.lerp(throat, clamp((.12 - y) * 7));
    cols.push(c.r, c.g, c.b);
  }
  bodyG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); bodyG.computeVertexNormals();
  bird.add(new THREE.Mesh(bodyG, irid('#ffffff', { vertexColors: true })));
  const dark = new THREE.MeshStandardMaterial({ color: '#06151a', roughness: .3 });
  const beak = new THREE.Mesh(new THREE.ConeGeometry(.055, 1.15, 10), dark);
  beak.rotation.z = -Math.PI / 2 - .08; beak.position.set(1.6, .12, 0); bird.add(beak);
  for (const z of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.065, 16, 12), dark); eye.position.set(.83, .25, z * .245); bird.add(eye);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(.02, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' })); spark.position.set(.855, .275, z * .3); bird.add(spark);
  }
  const featherMat = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .35, metalness: .3, iridescence: 1 });
  [-.35, -.12, .12, .35].forEach((a) => {
    const f = new THREE.Mesh(featherGeo(1.05 + Math.abs(a) * .5, .24, '#e0b566', '#b48635', '#6f5220'), featherMat());
    f.rotation.set(Math.PI / 2, 0, -Math.PI / 2 + .25); f.rotateY(a); f.position.set(-.82, -.12, a * .2); bird.add(f);
  });
  const wings = [-1, 1].map((z) => {
    const w = new THREE.Group(); w.position.set(.1, .26, z * .22);
    for (let i = 0; i < 6; i++) {
      const f = new THREE.Mesh(featherGeo(1.75 - i * .19, .34, '#f6d999', '#d3a552', i ? '#8f6a28' : '#2f7d4c'), featherMat());
      // point out to the side, swept back
      f.rotation.x = -z * Math.PI / 2; f.rotateZ(-z * (.12 + i * .17)); f.position.x = -i * .07; w.add(f);
    }
    bird.add(w); return { g: w, z };
  });
  return { bird, wings };
}

