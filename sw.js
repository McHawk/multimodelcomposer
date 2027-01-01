// MultiModel Composer Web v1.1.0 - Minimal Network-First Service Worker
// Enables native PWA installation (Chrome, Edge, Android, iOS) without blocking updates
// or interfering with external AI API SSE streams.

const CACHE_VERSION = '1.1.0';
const CACHE_NAME = `multimodel-composer-v${CACHE_VERSION}`;

self.addEventListener('install', (event) => {
    // Activate updated Service Worker immediately without waiting for old tabs to close
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((oldKey) => caches.delete(oldKey))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    // Only handle GET requests
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    // Never intercept cross-origin requests (Poe, OpenRouter, Google AI Studio, SSE streams, external images)
    if (url.origin !== self.location.origin) return;

    // Network-First for all same-origin app assets (always fresh on deploy, cache fallback when offline)
    event.respondWith(
        fetch(request)
            .then((networkResponse) => {
                if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
                    const responseClone = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseClone);
                    });
                }
                return networkResponse;
            })
            .catch(() => caches.match(request))
    );
});
