const CACHE_PREFIX = 'bys-cache-';
const C = CACHE_PREFIX + 'v5'; // Versiyonu v5 yaptık ki eski önbellek sıfırlansın

const F = [
  './',
  'index.html',
  'manifest.json',
  'css/style.css',
  'assets/icons/icon.svg',
  'assets/icons/icon-192.png', // Yeni PNG ikonları ekledik
  'assets/icons/icon-512.png',
  'js/database.js',
  'js/app.js',
  'js/engine.js',
  'js/modules.js',
  'js/attendance.js',
  'js/calendar.js',
  'js/reports.js',
  'js/backup.js',
  'libraries/chart.umd.js',
  'libraries/fullcalendar.min.js',
  'libraries/jszip.min.js',
  'libraries/xlsx.full.min.js',
  'libraries/pdf.min.js',
  'libraries/pdf.worker.min.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(C)
      .then(c => c.addAll(F))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        // SADECE 'bys-cache-' ile başlayan eski önbellekleri sil, diğer GitHub PWA'larına dokunma!
        keys
          .filter(k => k.startsWith(CACHE_PREFIX) && k !== C)
          .map(k => caches.delete(k))
      )
    ).then(() => clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  
  // manifest.json ve index.html için önce ağdan güncelini dene (Network-First)
  if (e.request.url.includes('manifest.json') || e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const clone = res.clone();
          caches.open(C).then(c => c.put(e.request, clone));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request))
  );
});
