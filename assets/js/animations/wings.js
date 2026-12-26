// Thirty loose feathers that gather, chapter by chapter, into a pair of angel wings.
// Timing, colours and strength are set in content/animation.json.
import * as THREE from '../../vendor/three.min.js';
import { clamp, lerp, smooth, featherGeo, lights } from './shared.js';

export function initWings(settings, story, motion) {
  const canvas = document.querySelector('#scene');
  if (!canvas) return;
  const rtl = document.documentElement.dir === 'rtl';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  camera.position.z = 16;
  lights(scene);
  const wings = new THREE.Group(); scene.add(wings);

  const { colors } = settings;
  const faint = new THREE.Color(colors.faint), white = new THREE.Color('#ffffff');
  const startsGold = settings.startLook === 'gold';
  const feathers = [];
  let seed = 30;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function add({ side, t, order, len, wid, x, y, z, angle, tip }) {
    const material = new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .32, metalness: .45, iridescence: .35, iridescenceIOR: 1.5 });
    const mesh = new THREE.Mesh(featherGeo(len, wid, colors.base, colors.middle, tip), material);
    wings.add(mesh);
    // where the feather floats before it has found its place (same every visit)
    const loose = {
      x: (random() - .5) * 12.6, y: .7 + (random() - .5) * 5.4, z: -.6 - random() * 2.4,
      rx: random() * 2.4 - 1.2, ry: random() * 2.4 - 1.2, rz: random() * 6 - 3, phase: random() * 6.28,
    };
    feathers.push({ mesh, material, side, t, order, x, y, z, angle, loose, lit: startsGold ? 1 : 0 });
  }
  // Raised wings: the upper edge climbs from the shoulders, long feathers fall from it,
  // and the outermost ones sweep upwards.
  const edge = (side, t) => ({ x: side * (.22 + t * 3.9), y: -.5 + Math.sin(t * 2.25) * 3.05 });
  const lean = (t) => .08 + t * 1.02 + Math.pow(t, 6) * .8;
  const reach = (t) => lerp(1.5, 3.5, Math.sin(Math.min(1, t * .68) * Math.PI * .98)) - Math.max(0, t - .85) * 2;
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1, k = Math.floor(i / 2), t = k / 14, p = edge(side, t);
    const tip = colors.tips[k % colors.tips.length];
    add({ side, t, order: i, len: reach(t), wid: .62, x: p.x, y: p.y, z: -.3 - k * .03, angle: side * lean(t), tip });
    // two shorter layers give each wing its full, soft body
    if (settings.coverts) [[.64, .1, .05], [.36, .2, .34]].forEach(([part, lift, z], layer) => add({
      side, t, order: i + layer + 1, len: reach(t) * part, wid: .54 - layer * .1,
      x: p.x, y: p.y + lift * (1 - t * .5), z: z - k * .025,
      angle: side * lean(t) * .94, tip: colors.tips[(k + 2 + layer) % colors.tips.length],
    }));
  }

  // touch: the wings lean towards the pointer, a tap makes them beat, a sideways drag turns them
  const pointer = { x: 0, y: 0 }, drag = { on: false, x: 0, y: 0, spin: 0, moved: 0 };
  let burst = 0, dirty = true;
  canvas.addEventListener('pointerdown', (e) => Object.assign(drag, { on: true, x: e.clientX, y: e.clientY, moved: 0 }));
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1;
    if (drag.on) {
      drag.spin = clamp(drag.spin + (e.clientX - drag.x) * .006, -1.1, 1.1);
      drag.moved += Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y);
      drag.x = e.clientX; drag.y = e.clientY;
      if (drag.moved > 6) canvas.classList.add('dragging');
    }
    dirty = true;
  }, { passive: true });
  const release = (e) => {
    if (drag.on && e.type === 'pointerup' && drag.moved < 8) { burst = 1; dirty = true; }
    drag.on = false; canvas.classList.remove('dragging');
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);

  const heroText = document.querySelector('.beat-hero'), bar = document.querySelector('.bar'), counter = document.querySelector('.count');
  const WIDTH = 13.8, HEIGHT = 5.4, MIDDLE = .75; // size of the drawing above
  let visible = true, narrow = false, vw = 1, vh = 1, free = .5;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    narrow = w < 736 || (w < 1100 && w < h); // phones and upright tablets stack
    // on those screens the wings use whatever height the headline leaves free
    free = clamp((heroText.offsetTop - bar.offsetHeight) / h, .24, .62);
    vh = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); vw = vh * camera.aspect;
    dirty = true;
  }
  new ResizeObserver(resize).observe(canvas); resize();
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; dirty = true; }).observe(canvas);

  const toLocal = (n) => (rtl ? String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]) : String(n));
  let previous = performance.now(), clock = 0, lastProgress = -1, lastCount = -1;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(.05, (now - previous) / 1000); previous = now;
    if (!visible || (motion.still && !dirty && lastProgress === story.progress)) return;
    dirty = false; lastProgress = story.progress;
    const ease = (rate) => (motion.still ? 1 : 1 - Math.exp(-rate * dt));
    if (!motion.still) clock += dt;

    const p = story.progress;
    const done = clamp((p - settings.startAtScroll) / (settings.completeAtScroll - settings.startAtScroll));
    const count = startsGold ? 30 : Math.round(done * 30);
    if (count !== lastCount) { counter.textContent = counter.dataset.template.replace('{n}', toLocal(count)); lastCount = count; }
    counter.style.opacity = p < .12 ? 0 : 1;

    let size, x, y;
    if (narrow) {
      size = Math.min(vw * .93 / WIDTH, vh * free * .9 / HEIGHT);
      x = 0; y = vh * .5 - vh * (bar.offsetHeight / canvas.clientHeight + lerp(free * 1.17, Math.max(free * 1.17, .66), smooth(done)) / 2);
    } else {
      const region = vw * .56;
      size = Math.min(region * .98 / WIDTH, vh * .72 / HEIGHT);
      x = (vw * .5 - region * .5) * (rtl ? -1 : 1); y = -.1;
    }
    burst = lerp(burst, 0, ease(2.6));
    drag.spin = drag.on ? drag.spin : lerp(drag.spin, 0, ease(1.6));
    wings.scale.setScalar(size * (.94 + .06 * smooth(done)));
    wings.position.set(x, y - size * MIDDLE, 0);
    wings.rotation.y = lerp(wings.rotation.y, pointer.x * .2 + drag.spin, ease(8));
    wings.rotation.x = lerp(wings.rotation.x, pointer.y * .1, ease(8));

    const flap = motion.still ? 0 : (Math.sin(clock * 1.7) * .06 * smooth(done) + Math.sin(clock * 11) * .22 * burst) * settings.flapStrength;
    const wave = done * 38; // feathers arrive one after another
    for (const f of feathers) {
      f.lit = lerp(f.lit, startsGold ? 1 : smooth(clamp((wave - f.order) / 6)), ease(12));
      const k = f.lit, l = f.loose;
      const drift = motion.still ? 0 : Math.sin(clock * .6 + l.phase) * .2 * (1 - k);
      f.mesh.position.set(
        lerp(l.x, f.x, k),
        lerp((narrow ? .5 + (l.y - .7) * .68 : l.y) + drift, f.y, k) + flap * f.t * 2.4 * k,
        lerp(l.z, f.z, k) + Math.sin(k * Math.PI) * 1.2,
      );
      f.mesh.rotation.set(
        l.rx * (1 - k) + (motion.still ? 0 : drift * .6),
        lerp(l.ry, f.side * -.2 * f.t, k),
        lerp(l.rz, f.angle, k) + f.side * flap * f.t * k,
      );
      f.material.color.copy(faint).lerp(white, k); // pale while loose, full gold in place
      const opacity = lerp(settings.looseOpacity, 1, k);
      f.material.opacity = opacity;
      if (f.material.transparent !== opacity < .99) { f.material.transparent = opacity < .99; f.material.needsUpdate = true; }
      f.material.metalness = .15 + .3 * k;
    }
    renderer.render(scene, camera);
  });
}
