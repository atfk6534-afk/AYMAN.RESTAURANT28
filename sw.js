// ================================================================
// sw.js - مطعم أيمن
// Cache + Web Push في ملف واحد
// ================================================================

const CACHE = 'ayman-v2';
const ASSETS = [
  './',
  './index.html',
  './icon-512.png',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;900&display=swap'
];

// ── Install ──────────────────────────────────────────────────────
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

// ── Activate ─────────────────────────────────────────────────────
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── Fetch (Cache) ────────────────────────────────────────────────
self.addEventListener('fetch', e => {
  if (e.request.url.includes('firebase') || e.request.url.includes('workers.dev')) return;
  e.respondWith(
    fetch(e.request)
      .then(r => {
        const clone = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
        return r;
      })
      .catch(() => caches.match(e.request))
  );
});

// ── Push Notification ────────────────────────────────────────────
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; }
  catch { data = { title: 'مطعم أيمن', body: e.data ? e.data.text() : 'إشعار جديد' }; }

  const title   = data.title || 'مطعم أيمن 🍽️';
  const options = {
    body:    data.body  || '',
    icon:    '/icon-512.png',
    badge:   '/icon-512.png',
    tag:     'ayman-' + (data.orderId || Date.now()),
    data:    { url: data.url || '/' },
    vibrate: [200, 100, 200],
    dir:     'rtl',
    lang:    'ar',
    requireInteraction: false,
  };

  e.waitUntil(self.registration.showNotification(title, options));
});

// ── Notification Click ───────────────────────────────────────────
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = e.notification.data?.url || '/';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url.includes(self.location.origin) && 'focus' in client)
          return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
