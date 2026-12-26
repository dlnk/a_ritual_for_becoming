// The "pause motion" button, which also respects the device's reduced-motion setting.
export function initMotion() {
  const motion = { still: matchMedia('(prefers-reduced-motion: reduce)').matches };
  try { if (localStorage.getItem('still') === '1') motion.still = true; } catch {}
  const button = document.querySelector('.motion');
  const paint = () => {
    button.textContent = motion.still ? button.dataset.play : button.dataset.pause;
    button.setAttribute('aria-pressed', String(motion.still));
  };
  button.addEventListener('click', () => {
    motion.still = !motion.still;
    try { localStorage.setItem('still', motion.still ? '1' : '0'); } catch {}
    paint();
  });
  paint();
  return motion;
}
