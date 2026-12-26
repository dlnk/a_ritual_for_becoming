// Starts each part of the page. A part that fails does not stop the others.
import { initNav } from './ui/nav.js';
import { initLanguage } from './ui/language.js';
import { initBooking } from './ui/booking.js';
import { initMotion } from './ui/motion.js';
import { initStory } from './animations/story.js';
import { initWings } from './animations/wings.js';
import { initGuide } from './animations/guide.js';

const settings = JSON.parse(document.getElementById('animation-settings').textContent);
const safely = (name, start, otherwise) => {
  try { return start(); } catch (error) { console.warn(name, error); otherwise?.(); }
};

safely('nav', initNav);
safely('language', initLanguage);
safely('booking', initBooking);
const motion = safely('motion', initMotion) || { still: false };
const story = safely('story', initStory) || { progress: 0 };
safely('wings', () => initWings(settings.wings, story, motion), () => {
  document.querySelector('.stage')?.classList.add('no-webgl');
  document.querySelector('.fallback')?.removeAttribute('hidden');
});
if (settings.bird.enabled) safely('bird', () => initGuide(settings.bird, story, motion), () => { document.querySelector('.guide').hidden = true; });
else document.querySelector('.guide').hidden = true;
