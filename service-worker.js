const C='bys-v11',F=['./','index.html','manifest.json','css/style.css','assets/icons/icon.svg','js/database.js','js/app.js','js/engine.js','js/modules.js','js/attendance.js','js/calendar.js','js/reports.js','js/backup.js','libraries/chart.umd.js','libraries/fullcalendar.min.js','libraries/jszip.min.js','libraries/xlsx.full.min.js','libraries/pdf.min.js','libraries/pdf.worker.min.js'];
const fill=()=>caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'}))));
self.addEventListener('install',e=>e.waitUntil(fill().then(()=>self.skipWaiting())));
// Ayarlar › "Üzerine yeniden yükle": önbelleği sil ve tüm dosyaları baştan indir
self.addEventListener('message',e=>{if(e.data==='reinstall')e.waitUntil(caches.keys().then(k=>Promise.all(k.map(x=>caches.delete(x)))).then(fill).then(()=>e.ports[0]?.postMessage('ok'),er=>e.ports[0]?.postMessage('err:'+er)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
