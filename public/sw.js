// PrivacyGuard Offline Service Worker
// SECURITY POLICY:
// - Caches ONLY static application shell assets (HTML, JS, CSS, SVG icons, manifest).
// - NEVER caches uploaded files, original text, sanitized text, PII detections, or POST/blob/external requests.

const CACHE_NAME = 'privacyguard-static-v1';
const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-maskable.svg',
];

const ALLOWED_STATIC_EXTENSIONS = /\.(html|js|mjs|css|svg|png|ico|webmanifest|woff2?)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never intercept non-GET requests (POST, PUT, etc.) or blob/data URLs
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Strict same-origin enforcement: never cache or proxy third-party origins
  if (url.origin !== self.location.origin) return;

  // Never cache anything marked no-store or sensitive/upload paths
  if (
    request.cache === 'no-store' ||
    url.pathname.includes('/upload') ||
    url.pathname.includes('/export') ||
    url.search.includes('pii')
  ) {
    return;
  }

  // Only cache static application shell & build assets
  const isNavigation = request.mode === 'navigate';
  const isStaticAsset =
    isNavigation ||
    url.pathname === '/' ||
    url.pathname.endsWith('/') ||
    ALLOWED_STATIC_EXTENSIONS.test(url.pathname);

  if (!isStaticAsset) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request)
        .then((response) => {
          if (
            !response ||
            response.status !== 200 ||
            response.type !== 'basic'
          ) {
            return response;
          }
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, copy);
          });
          return response;
        })
        .catch(() => {
          if (isNavigation) {
            return caches.match('./index.html');
          }
          return new Response('Offline — static asset unavailable', {
            status: 503,
            statusText: 'Service Unavailable',
          });
        });
    })
  );
});
