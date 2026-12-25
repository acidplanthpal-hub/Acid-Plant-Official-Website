// Penerima notifikasi. Berjalan di latar belakang walaupun website ditutup. Tidak menyimpan halaman apa pun.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.j || 'Agenda Acid Plant', { body: d.t || 'Ada kegiatan yang akan dimulai.', icon: 'ikon/ikon-192.png', badge: 'ikon/lencana.png', tag: 'agenda-' + (d.id || ''), renotify: true, lang: 'id', vibrate: [180, 80, 180], data: { u: /^#agenda(\/[0-9a-f]+)?$/.test(d.u) ? d.u : '#agenda' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = e.notification.data?.u || '#agenda', dasar = self.registration.scope;
  e.waitUntil((async () => {
    const l = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.split(/[?#]/)[0].replace(/index\.html$/, '') === dasar);
    if (l.length) { l[0].postMessage({ buka: u }); try { return await l[0].focus(); } catch {} }
    return self.clients.openWindow(dasar + u);
  })());
});
