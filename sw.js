import { cacheName, obsoleteCaches, offlinePage, requestPlan, shell } from './assets/cache.js';

const scope = self.registration.scope;
const versioned = cacheName(scope);
const scoped = (path) => new URL(path, scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(versioned).then((cache) => cache.addAll(shell.map(scoped))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(obsoleteCaches(keys, scope, versioned).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting());
});

self.addEventListener('fetch', (event) => {
  const plan = requestPlan(event.request, scope);
  if (!plan) return;
  event.respondWith((async () => {
    const cache = await caches.open(versioned);
    if (plan.strategy === 'asset') return (await cache.match(plan.key)) ?? fetch(event.request);
    try {
      return await fetch(event.request);
    } catch {
      const cached = await cache.match(plan.key);
      if (cached) return cached;
      const fallback = await cache.match(scoped(offlinePage));
      if (!fallback) return Response.error();
      const html = (await fallback.text()).replace('<head>', `<head><base href="${scope}">`);
      return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }
  })());
});
