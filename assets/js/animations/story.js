// Turns scrolling into a number from 0 to 1 and shows the matching chapter.
import { clamp } from './shared.js';

export function initStory() {
  const state = { progress: 0 };
  const section = document.querySelector('#story');
  if (!section) return state;
  const beats = [...section.querySelectorAll('.beat')];
  let current = -1;
  const update = () => {
    const r = section.getBoundingClientRect();
    state.progress = clamp(-r.top / Math.max(1, r.height - innerHeight));
    const i = Math.min(beats.length - 1, Math.floor(state.progress * (beats.length - .001)));
    state.chapter = i;
    if (i !== current) { beats.forEach((b, k) => b.classList.toggle('is-on', k === i)); current = i; }
  };
  state.chapters = beats.length;
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
  return state;
}
