export const offlineVersion = 'v2';
export const offlinePage = 'offline.html';
export const shell = [
  'index.html',
  'tecsafe_ultra_premium (3).html',
  'cftv.html',
  'alarmes.html',
  'acesso.html',
  'interfonia.html',
  'manutencao.html',
  'preparacao.html',
  'infraestrutura.html',
  'planta.html',
  'cases.html',
  'acessibilidade.html',
  'orcamento.html',
  offlinePage,
  '404.html',
  'manifest.webmanifest',
  'assets/mark.svg',
  'assets/camera.svg',
  'assets/rack.svg',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/site.css',
  'assets/cinematic.css',
  'assets/pages.css',
  'assets/preparacao.css',
  'assets/preparacao.js',
  'assets/preparacao-model.js',
  'assets/infraestrutura.css',
  'assets/infraestrutura.js',
  'assets/infraestrutura-model.js',
  'assets/planta.css',
  'assets/planta.js',
  'assets/planta-model.js',
  'assets/planta-copy.js',
  'assets/planta-svg.js',
  'assets/home.js',
  'assets/page.js',
  'assets/menu.js',
  'assets/scene.js',
  'assets/service-comparison.js',
  'assets/preferences.js',
  'assets/quote.js',
  'assets/quote-model.js',
  'assets/pwa.js',
];

export function cachePrefix(scope) {
  return `tecsafe:${new URL(scope).href}:`;
}

export function cacheName(scope, version = offlineVersion) {
  return cachePrefix(scope) + version;
}

export function obsoleteCaches(keys, scope, current) {
  return keys.filter((key) => key.startsWith(cachePrefix(scope)) && key !== current);
}

export function requestPlan(request, scope) {
  if (request.method !== 'GET') return null;
  const base = new URL(scope);
  const url = new URL(request.url);
  if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null;
  const relative = url.pathname.slice(base.pathname.length);
  const path = relative ? url.pathname : `${base.pathname}index.html`;
  const key = new URL(path, base).href;
  if (request.mode === 'navigate') return { key, strategy: 'navigation' };
  if (shell.some((entry) => new URL(entry, base).href === key)) return { key, strategy: 'asset' };
  return null;
}
