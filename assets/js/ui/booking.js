// While the Calendly address is still the placeholder, every booking button leads to a
// short note instead of a broken page. With a real address they open Calendly.
export function initBooking() {
  document.querySelectorAll('[data-meet]').forEach((button) => {
    const url = button.getAttribute('href');
    if (url.startsWith('https://') && !url.includes('your-username')) return;
    button.addEventListener('click', (e) => {
      const note = document.querySelector('[data-soon]');
      e.preventDefault();
      // a blog post has no calendar section: go to the one on the home page
      if (!note) { location.href = document.querySelector('.brand').getAttribute('href').replace('#top', '#booking'); return; }
      note.hidden = false;
      note.closest('section').scrollIntoView();
    });
  });
}
