export function watchMotion(callback, doc = document, browser = window) {
  const media = browser.matchMedia('(prefers-reduced-motion: reduce)');
  const signal = () => callback(media.matches || doc.documentElement.dataset.motion === 'reduce');
  media.addEventListener('change', signal);
  new browser.MutationObserver(signal).observe(doc.documentElement, {
    attributes: true,
    attributeFilter: ['data-motion'],
  });
  signal();
}

export function setupChapters(doc = document, browser = window) {
  if (!browser.IntersectionObserver) return;
  const chapters = doc.querySelectorAll('.chapters .service, #infra .plate, .case');
  const observer = new browser.IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.setAttribute('data-entered', '');
      observer.unobserve(entry.target);
    }
  }, { threshold: .18 });
  for (const chapter of chapters) observer.observe(chapter);
}

export function setupScene(doc = document, browser = window, load = () => import('./camera-model.js')) {
  const plate = doc.querySelector('[data-camera]');
  if (!plate) return;
  const button = plate.querySelector('button');
  const status = plate.querySelector('[data-camera-status]');
  const mount = plate.querySelector('.camera-mount');
  const canvas = doc.createElement('canvas');
  let context;
  let scene;
  let unavailable = false;
  let reduced = true;
  let loading = false;

  function stop() {
    scene?.dispose();
    scene = null;
    plate.removeAttribute('data-scene-ready');
    button.setAttribute('aria-pressed', 'false');
  }

  function fallback() {
    stop();
    unavailable = true;
    status.textContent = 'A câmera em 3D não está disponível. A ilustração permanece visível.';
    if (doc.activeElement === button) {
      plate.setAttribute('tabindex', '-1');
      plate.focus({ preventScroll: true });
    }
    button.hidden = true;
  }

  watchMotion((matches) => {
    reduced = matches;
    if (reduced) stop();
    button.hidden = reduced || unavailable;
  }, doc, browser);

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    fallback();
  });

  button.addEventListener('click', async () => {
    if (loading || reduced || unavailable) return;
    if (scene) {
      stop();
      status.textContent = 'Ilustração estática.';
      return;
    }
    loading = true;
    status.textContent = 'Carregando câmera em 3D.';
    try {
      context ??= canvas.getContext('webgl2', { alpha: true, antialias: true });
      if (!context) {
        fallback();
        return;
      }
      const { mountCamera } = await load();
      if (reduced || unavailable) return;
      scene = mountCamera(mount, canvas, context);
      plate.setAttribute('data-scene-ready', '');
      button.setAttribute('aria-pressed', 'true');
      status.textContent = 'Câmera em 3D ativa. A perspectiva acompanha a rolagem.';
    } catch {
      fallback();
    } finally {
      loading = false;
    }
  });
}
