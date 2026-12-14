export function observeUpdate(registration, doc, browser) {
  const notice = doc.querySelector('[data-update]');
  if (!notice) return;
  const button = notice.querySelector('button');
  const status = notice.querySelector('[role="status"]');
  const workers = browser.navigator.serviceWorker;
  let confirmed = false;

  function offer() {
    if (registration.waiting && workers.controller) notice.hidden = false;
  }

  button.addEventListener('click', () => {
    if (!registration.waiting || confirmed) return;
    confirmed = true;
    button.disabled = true;
    status.textContent = 'Atualizando o site.';
    registration.waiting.postMessage({ type: 'ACTIVATE_UPDATE' });
  });
  workers.addEventListener('controllerchange', () => {
    if (confirmed) browser.location.reload();
    else if (!registration.waiting) notice.hidden = true;
  });
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', offer);
  });
  offer();
}

export async function registerOffline(doc = document, browser = window) {
  try {
    const workers = browser.navigator.serviceWorker;
    if (!workers) return;
    if (doc.readyState !== 'complete') await new Promise((resolve) => browser.addEventListener('load', resolve, { once: true }));
    const registration = await workers.register(new URL('../sw.js', import.meta.url), { type: 'module' });
    observeUpdate(registration, doc, browser);
  } catch {
    return;
  }
}
