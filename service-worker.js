const C='bys-v5',F=['./','index.html','manifest.json','css/style.css','assets/icons/icon.svg','js/database.js','js/app.js','js/engine.js','js/modules.js','js/attendance.js','js/calendar.js','js/reports.js','js/backup.js','libraries/chart.umd.js','libraries/fullcalendar.min.js','libraries/jszip.min.js','libraries/xlsx.full.min.js','libraries/pdf.min.js','libraries/pdf.worker.min.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
