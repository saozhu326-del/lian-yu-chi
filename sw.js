/* 练与吃 Service Worker 模板。请用 `node scripts/build.mjs` 生成 sw.js。 */
'use strict';

const BUILD_ID = 'v5661872f2090';
const CACHE_PREFIX = 'lian-yu-chi-shell-';
const CACHE_NAME = CACHE_PREFIX + BUILD_ID;
const SHELL_PATHS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './pwa.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png'
];

function shellUrl(path) {
  return new URL(path, self.registration.scope).href;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      // Everything is fetched before the worker can finish installing.
      // A failed precache removes only this unfinished app cache.
      await cache.addAll(SHELL_PATHS.map(path => new Request(shellUrl(path), { cache: 'reload' })));
    } catch (err) {
      await caches.delete(CACHE_NAME);
      throw err;
    }
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    // Remove only older caches owned by this app. localStorage records are never touched.
    await Promise.all(keys
      .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const shell = await cache.match(shellUrl('./index.html'));
      if (shell) return shell;
      try { return await fetch(request); }
      catch (err) { return new Response('练与吃尚未完成离线缓存，请先联网打开一次。', { status: 503, statusText: 'Offline', headers: { 'Content-Type': 'text/plain; charset=utf-8' } }); }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try { return await fetch(request); }
    catch (err) { return new Response('', { status: 503, statusText: 'Offline' }); }
  })());
});

self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (data.type === 'GET_STATUS') {
    event.waitUntil((async () => {
      let ready = false;
      try {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        ready = keys.length >= SHELL_PATHS.length;
      } catch (err) { ready = false; }
      const reply = { type: 'PWA_STATUS', ready, version: BUILD_ID, cacheName: CACHE_NAME };
      if (event.ports && event.ports[0]) event.ports[0].postMessage(reply);
      else if (event.source) event.source.postMessage(reply);
    })());
  }
});
