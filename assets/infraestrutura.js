import { guideCount, matchesTopic } from './infraestrutura-model.js';

export function setupGuide(doc = document, browser = window) {
  const form = doc.querySelector('.guide-search');
  if (!form) return;
  const input = form.querySelector('input');
  const status = form.querySelector('[data-guide-count]');
  const toc = doc.querySelector('.guide-toc');
  const topics = Array.from(doc.querySelectorAll('.guide-topic'), (element) => ({
    element,
    link: toc.querySelector(`[href="#${element.id}"]`),
    text: element.textContent,
  }));

  function filter(query) {
    let count = 0;
    for (const { element, text } of topics) {
      element.hidden = !matchesTopic(text, query);
      if (!element.hidden) count++;
    }
    status.textContent = guideCount(count);
  }

  function navigate() {
    const target = topics.find(({ link }) => link.hash === browser.location.hash);
    for (const { link } of topics) link.removeAttribute('aria-current');
    if (!target) return;
    if (target.element.hidden) {
      input.value = '';
      filter('');
    }
    target.link.setAttribute('aria-current', 'location');
    target.element.focus({ preventScroll: true });
    target.element.scrollIntoView({ block: 'start' });
  }

  input.addEventListener('input', () => filter(input.value));
  form.querySelector('button').addEventListener('click', () => {
    input.value = '';
    filter('');
    input.focus();
  });
  browser.addEventListener('hashchange', navigate);
  toc.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.hash === browser.location.hash) {
      event.preventDefault();
      navigate();
    }
  });

  filter(input.value);
  form.hidden = false;
  navigate();
}

if (typeof document !== 'undefined') setupGuide();
