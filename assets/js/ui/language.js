// Keeps the visitor on the same section when switching language.
export function initLanguage() {
  document.querySelectorAll('[data-lang]').forEach((a) => a.addEventListener('click', () => {
    const middle = innerHeight / 2;
    const section = [...document.querySelectorAll('main section')].find((el) => {
      const r = el.getBoundingClientRect(); return r.top <= middle && r.bottom > middle;
    });
    if (section && section.id !== 'story' && !a.hasAttribute('aria-current')) a.href = a.getAttribute('href').split('#')[0] + '#' + section.id;
  }));
}
