// The hummingbird that leads visitors from one part of the page to the next.
import * as THREE from '../../vendor/three.min.js';
import { clamp, lerp, lights } from './shared.js';
import { buildBird } from './bird-model.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const rtl = () => document.documentElement.dir === 'rtl';

export function initGuide(settings, story, motion) {
  const el = $('.guide'), btn = $('.guide-bird'), canvas = $('canvas', el), say = $('.guide-say');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 50);
  camera.position.set(0, 0, 8.6); lights(scene);
  const { bird, wings } = buildBird(settings.colors); scene.add(bird);
  new ResizeObserver(() => renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)).observe(canvas);

  const sections = $$('main > section, footer.foot'), bar = () => $('.bar').offsetHeight;
  const current = () => { let i = 0; sections.forEach((s, k) => { if (s.getBoundingClientRect().top < innerHeight * .55) i = k; }); return innerHeight + scrollY >= document.body.scrollHeight - 4 ? sections.length - 1 : i; };
  btn.addEventListener('click', () => {
    const i = current(), s = sections[i];
    const behave = motion.still ? 'auto' : 'smooth';
    // inside the story, lead one chapter at a time
    if (s.id === 'story' && story.progress < .97) {
      const n = story.chapters - .001;
      const step = Math.min(story.chapters - 1, Math.floor(story.progress * n)) + 1;
      const y = s.offsetTop + (s.offsetHeight - innerHeight) * Math.min(1, step / n + .07);
      scrollTo({ top: y, behavior: behave });
    } else (sections[i + 1] || sections[0]).scrollIntoView({ behavior: behave });
  });

  const pos = { x: -200, y: innerHeight * .3, vx: 0, vy: 0 };
  // Free places beside the wings for each chapter: [across the wing side (0-1), top or bottom]
  const SPOTS = [[.12, 0], [.8, 1], [.85, 0], [.2, 1], [.5, 0], [.6, 1]];
  let face = 1, clock = 0, prev = performance.now();
  let place = '', settled = false, flapUntil = prev + (settings.flapSeconds + 1) * 1000;
  function target() {
    const w = el.offsetWidth, h = el.offsetHeight, i = current();
    if (sections[i].id === 'story') {
      const n = story.chapter || 0;
      const key = `story-${n}`;
      const narrow = innerWidth < 736 || (innerWidth < 1100 && innerWidth < innerHeight);
      // phones: the text is below and the wings in the middle, so only the top corners are free
      if (narrow) {
        const atEnd = n % 2 === 0;
        const x = atEnd !== rtl() ? innerWidth - w - 4 : 4;
        return { key, x, y: bar() + 2, side: x > innerWidth / 2 ? -1 : 1 };
      }
      const [across, low] = SPOTS[n % SPOTS.length];
      const x = innerWidth * .47 + across * (innerWidth * .5 - w);
      return { key, x: rtl() ? innerWidth - x - w : x, y: low ? innerHeight - h - 8 : bar() + 4, side: (across > .5) !== rtl() ? -1 : 1 };
    }
    const perch = $('[data-perch]', sections[i]).getBoundingClientRect();
    const x = perch.left + perch.width / 2 - w / 2;
    const y = perch.top + perch.height / 2 - h / 2;
    // the bird only shows while its own empty box is on screen, so it never sits on text
    const leaving = y < bar() - h * .2 || y > innerHeight - h * .7;
    return { key: `section-${i}`, x, y, leaving, side: x + w / 2 > innerWidth / 2 ? -1 : 1 };
  }
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(.05, (now - prev) / 1000); prev = now;
    const t = target();
    if (t.key !== place) { if (place) { settled = false; flapUntil = now + settings.flapSeconds * 1000; } place = t.key; }
    el.style.opacity = t.leaving ? 0 : 1;
    btn.style.pointerEvents = t.leaving ? 'none' : 'auto';
    if (motion.still || settled || t.leaving) { pos.x = t.x; pos.y = t.y; pos.vx = pos.vy = 0; settled = !t.leaving; }
    else {
      pos.vx += ((t.x - pos.x) * 24 - pos.vx * 8.5) * dt; pos.vy += ((t.y - pos.y) * 24 - pos.vy * 8.5) * dt;
      pos.x += pos.vx * dt; pos.y += pos.vy * dt;
      if (Math.hypot(t.x - pos.x, t.y - pos.y) < 3 && Math.hypot(pos.vx, pos.vy) < 20) {
        settled = true; flapUntil = Math.max(flapUntil, now + 900);
      }
    }
    const speed = Math.hypot(pos.vx, pos.vy), flying = speed > 90;
    const beating = !motion.still && (!settled || now < flapUntil);
    if (beating) clock += dt;
    el.classList.toggle('is-flying', flying);
    el.classList.toggle('is-resting', !beating);
    say.hidden = sections[0].id !== 'story' || current() !== 0 || story.progress > .1;
    const dir = flying && Math.abs(pos.vx) > 60 ? Math.sign(pos.vx) : t.side;
    face = lerp(face, dir, motion.still ? 1 : 1 - Math.exp(-9 * dt));
    el.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    canvas.style.transform = `translateY(${beating ? Math.sin(clock * 2.6) * 4 : 0}px)`;
    bird.rotation.set(.12, (face - 1) * -Math.PI / 2 - .35 * face, .28 - clamp(speed / 1400, 0, .25));
    bird.scale.setScalar(1.05);
    bird.position.set(-.3 * face, -.1, 0);
    // beating: fast, the wing tip tracing a figure of eight; resting: wings held still
    const beat = beating ? Math.sin(clock * settings.flapSpeed * (flying ? 1.35 : 1)) : .55;
    wings.forEach(({ g, z }) => { g.rotation.x = -z * (beat * .85 + .35); g.rotation.y = beating ? z * Math.cos(clock * 38) * .3 : 0; });
    renderer.render(scene, camera);
  });
  // touching the bird wakes it
  btn.addEventListener('pointerenter', () => { flapUntil = performance.now() + 1200; });
}
