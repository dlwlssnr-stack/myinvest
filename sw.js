// 투자 대시보드 서비스워커
const CACHE = 'invest-dashboard-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
  './favicon.png',
];

// 설치: 앱 셸 캐시
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

// 활성화: 이전 버전 캐시 정리
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 요청 처리
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);

  // 외부(주가/위젯) 요청은 캐시하지 않고 네트워크 직통 — 항상 최신 데이터
  if (url.origin !== self.location.origin) return;

  // HTML 문서: 네트워크 우선, 실패 시 캐시(오프라인)
  if (req.mode === 'navigate' || req.destination === 'document') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 그 외 동일 출처 정적 자원: 캐시 우선
  e.respondWith(
    caches.match(req).then((cached) => cached || fetch(req))
  );
});
