const CACHE_NAME = 'csilan-crm-v3';
const STATIC_ASSETS = [
  '/csilan-crm/',
  '/csilan-crm/index.html',
  '/csilan-crm/logo-192.png',
  '/csilan-crm/apple-touch-icon.png',
  '/csilan-crm/logo-512.svg',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js',
  'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css'
];

// Install: cache static assets
self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(STATIC_ASSETS).catch(function() {
        // Ignore failed cache items (CDN may block)
      });
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

// Fetch: network first, fallback to cache
self.addEventListener('fetch', function(e) {
  // Skip Supabase API calls — always network
  if (e.request.url.includes('supabase.co')) return;

  e.respondWith(
    fetch(e.request).then(function(res) {
      // Cache successful GET responses
      if (e.request.method === 'GET' && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(function(cache) {
          cache.put(e.request, clone);
        });
      }
      return res;
    }).catch(function() {
      return caches.match(e.request);
    })
  );
});


// ── Web Push ──
self.addEventListener('push', function(e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: 'Maison De KCT', body: e.data ? e.data.text() : '' }; }
  e.waitUntil((async function() {
    await self.registration.showNotification(d.title || 'Maison De KCT', {
      body: d.body || '',
      icon: '/csilan-crm/logo-192.png',
      badge: '/csilan-crm/logo-192.png',
      tag: d.nid ? 'n' + d.nid : undefined,
      data: d
    });
    try { if (self.navigator && self.navigator.setAppBadge && d.badge) await self.navigator.setAppBadge(d.badge); } catch (x) {}
  })());
});

self.addEventListener('notificationclick', function(e) {
  var d = e.notification.data || {};
  e.notification.close();
  e.waitUntil((async function() {
    var list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (var i = 0; i < list.length; i++) {
      if (list[i].url.indexOf('/csilan-crm/') >= 0) {
        await list[i].focus();
        list[i].postMessage({ type: 'push-nav', data: d });
        return;
      }
    }
    await clients.openWindow('/csilan-crm/?push=' + encodeURIComponent(JSON.stringify({ page: d.page, customer_id: d.customer_id, invoice_id: d.invoice_id, room_id: d.room_id, nid: d.nid })));
  })());
});
