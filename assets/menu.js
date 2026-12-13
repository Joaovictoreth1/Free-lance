const menu = document.querySelector('.mobile-menu');
const toggle = menu.querySelector('summary');

menu.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !menu.open) return;
  event.preventDefault();
  menu.open = false;
  toggle.focus();
});

menu.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const target = document.querySelector(link.hash);
  menu.open = false;
  target.focus({ preventScroll: true });
});

window.matchMedia('(min-width: 48rem)').addEventListener('change', ({ matches }) => {
  if (matches) menu.open = false;
});
