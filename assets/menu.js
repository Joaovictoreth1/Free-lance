export function setupMenu(doc = document, browser = window) {
  const menu = doc.querySelector('.mobile-menu');
  if (!menu) return;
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
    menu.open = false;
    const href = link.getAttribute('href');
    if (href.startsWith('#')) doc.getElementById(href.slice(1))?.focus({ preventScroll: true });
  });

  browser.matchMedia('(min-width: 48rem)').addEventListener('change', ({ matches }) => {
    if (matches) menu.open = false;
  });
}
