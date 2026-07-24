// Service Worker：快取全部資源，超市裡沒收訊也能用
importScripts('js/catalog.js', 'js/images.js');

// 每次部署有實質內容變更時要遞增這個版號，瀏覽器才會抓新版檔案
const CACHE = 'kid-shopper-v2';
const CORE = [
  './',
  'index.html',
  'css/style.css',
  'js/catalog.js',
  'js/images.js',
  'js/storage.js',
  'js/speech.js',
  'js/shopping.js',
  'js/app.js',
  'manifest.json',
  'img/icons/icon-192.png',
  'img/icons/icon-512.png',
  'img/icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    // 圖庫照片逐張快取，個別失敗不影響安裝
    const photos = Object.values(typeof CATALOG_IMAGES !== 'undefined' ? CATALOG_IMAGES : {})
      .map(f => 'img/catalog/' + f);
    await Promise.all(photos.map(p => cache.add(p).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith((async () => {
    const cached = await caches.match(e.request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await fetch(e.request);
      if (res.ok) (await caches.open(CACHE)).put(e.request, res.clone());
      return res;
    } catch (err) {
      return cached || Response.error();
    }
  })());
});
