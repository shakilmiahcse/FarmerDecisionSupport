const CACHE_NAME = 'agripulse-dss-v1';
const APP_SHELL = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Always keep API calls fresh from network
  if (url.pathname.startsWith('/api/') || url.pathname === '/health') {
    return;
  }

  // Only cache same-origin static assets / navigation fallback
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('/') || Response.error()),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => cached);
      return cached || networkFetch;
    }),
  );
});

// Handle future Web Push payloads cleanly when VAPID push server is connected
self.addEventListener('push', (event) => {
  let payload = {
    title: 'AgriPulse DSS জরুরি বার্তা',
    body: 'আপনার খামারের নতুন সতর্কতা এসেছে।',
    tag: 'agripulse-push',
    targetPage: 'overview',
  };
  try {
    if (event.data) {
      payload = { ...payload, ...event.data.json() };
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: payload.tag,
      renotify: true,
      vibrate: [180, 80, 180],
      data: { targetPage: payload.targetPage || 'overview' },
    }),
  );
});

// Focusing or opening the installed PWA when the farmer taps a notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetPage = event.notification.data?.targetPage || 'overview';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ('focus' in client) {
          client.postMessage({ type: 'AGRIPULSE_NAVIGATE', page: targetPage });
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(`/?tab=${encodeURIComponent(targetPage)}`);
      }
      return undefined;
    }),
  );
});
