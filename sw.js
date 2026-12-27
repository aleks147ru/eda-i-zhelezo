// Пуши от приложения и работа без интернета
const C = 'eda-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('eda-') && k !== C) await caches.delete(k); await clients.claim(); })()));

self.addEventListener('push', e => {
  let m = {};
  try { m = e.data.json(); } catch {}
  e.waitUntil((async () => {
    await self.registration.showNotification(m.title || 'Еда и железо', { body: m.body || '', tag: m.tag || 'eda', icon: 'icon-192.png', data: { go: m.tag || '' } });
    try { await navigator.setAppBadge?.(1); } catch {}
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = String(e.notification.data?.go || '').replace(/[^a-z]/g, '');
  e.waitUntil((async () => {
    const w = (await clients.matchAll({ type: 'window', includeUncontrolled: true }))[0];
    if (w) { w.postMessage({ go }); return w.focus(); }
    return clients.openWindow('./#go-' + go);
  })());
});

// Страница: сначала сеть, но не дольше трёх секунд, потом сохранённая копия. Шрифты и библиотеки: сначала копия
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET') return;
  const save = r => { if (r.ok) { const c = r.clone(); caches.open(C).then(x => x.put(q, c)); } return r; };
  if (u.origin === location.origin) {
    e.respondWith((async () => {
      const old = await caches.match(q, { ignoreSearch: true }), net = fetch(q).then(save);
      if (!old) return net;
      net.catch(() => {});
      return Promise.race([net.catch(() => old), new Promise(s => setTimeout(() => s(old), 3000))]);
    })());
  } else if (/^(fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net)$/.test(u.hostname)) {
    e.respondWith(caches.match(q).then(o => o || fetch(q).then(save)));
  }
});
