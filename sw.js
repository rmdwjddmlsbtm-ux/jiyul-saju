/* 지율 (知律 · JIYUL) 서비스워커 — PWA 오프라인 대비
   전략: network-first (항상 최신 우선, 실패 시 캐시 → offline.html) */
const CACHE_PREFIX = 'jiyul-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v9';

const scopeUrl = (path) => new URL(path, self.registration.scope).href;
const OFFLINE_URL = scopeUrl('offline.html');
const PRECACHE_URLS = [
  OFFLINE_URL,
  scopeUrl('index.html'),
  scopeUrl('legal.html'),
  scopeUrl('manifest.json'),
  scopeUrl('css/jiyul.css'),
  scopeUrl('js/jiyul-config.js'),
  scopeUrl('js/jiyul-i18n.js'),
  scopeUrl('js/jiyul-common.js'),
  scopeUrl('js/saju-jie-data.js'),
  scopeUrl('js/saju-lunar-data.js'),
  scopeUrl('js/saju-engine.js'),
  scopeUrl('js/saju-content.js'),
  scopeUrl('js/jiyul-content.js'),
  scopeUrl('js/jiyul-analysis.js'),
  scopeUrl('election-talisman.html'),
  scopeUrl('js/election-talisman.js'),
  scopeUrl('assets/election-talisman/bg_gold.jpg'),
  scopeUrl('assets/election-talisman/bg_silver.jpg'),
  scopeUrl('assets/election-talisman/bg_black.jpg'),
  scopeUrl('icons/icon-192.png'),
  scopeUrl('icons/icon-512.png')
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  let url;
  try { url = new URL(request.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; // Google Translate 등 외부는 그대로 통과
  if (request.headers.has('range')) return;
  event.respondWith(networkFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic' && !response.redirected) {
      cache.put(request, response.clone()).catch(() => undefined);
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const offline = await cache.match(OFFLINE_URL);
      if (offline) return offline;
    }
    return new Response('현재 오프라인 상태입니다. 연결이 복구되면 다시 시도해 주세요.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}
