// Notifikasi agenda (Web Push). Tiap perangkat diaktifkan sendiri-sendiri, dan tetap menerima walaupun web ditutup.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const TERPASANG = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const BISA_NOTIF = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let notifKu = { kunci: '', aktif: false, unit: [] };
const tulisanNotif = el('span', 'Notifikasi'); $('agnotif').append(ik('lonceng'), tulisanNotif);
$('unotif').append(...UNIT.map(u => { const l = el('label', '', 'cek'), i = el('input'); i.type = 'checkbox'; i.value = u.id; l.append(i, el('span', u.nama)); return l; }));
if (BISA_NOTIF) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('message', e => { const u = e.data?.buka; if (!/^#agenda(\/[0-9a-f]+)?$/.test(u || '')) return; location.hash === u ? rute() : location.hash = u; }); navigator.serviceWorker.startMessages();
}
const langganan = async () => { if (!BISA_NOTIF) return null; const r = await navigator.serviceWorker.getRegistration(); return r ? r.pushManager.getSubscription() : null; };
const keKunci = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const namaPerangkat = () => { const u = navigator.userAgent; return (IOS ? 'iPhone/iPad' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Lainnya') + ', ' + (/Edg/.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : 'Safari'); };
const ingatUnit = u => { try { u ? localStorage.setItem('aph-notif', JSON.stringify(u)) : localStorage.removeItem('aph-notif'); } catch {} };
const bacaUnit = () => { try { return JSON.parse(localStorage.getItem('aph-notif')); } catch { return null; } };

function tandaNotif() { const a = notifKu.aktif && Notification.permission === 'granted'; $('agnotif').classList.toggle('hidup', !!a); tulisanNotif.textContent = a ? 'Notifikasi aktif' : 'Notifikasi'; }
/** Dipanggil saat Agenda dibuka: menyamakan tanda lonceng, dan mendaftarkan ulang kalau browser mengganti alamat notifikasinya. */
async function cekNotif() {
  try {
    const l = await langganan(), u = bacaUnit(); notifKu.aktif = !!(l && u); tandaNotif(); if (!l || !u || Notification.permission !== 'granted') return;
    notifKu = await api('notifStatus', { endpoint: l.endpoint }); if (!notifKu.aktif && notifKu.kunci) { await daftarNotif(u); } tandaNotif();
  } catch {}
}
async function daftarNotif(unit) {
  const r = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; const kunci = keKunci(notifKu.kunci); let l = await r.pushManager.getSubscription();
  const lama = l?.options?.applicationServerKey; if (l && lama && String(new Uint8Array(lama)) !== String(kunci)) { await l.unsubscribe(); l = null; }
  l ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: kunci });
  Object.assign(notifKu, await api('notifSimpan', { langganan: l.toJSON(), unit, perangkat: namaPerangkat() })); ingatUnit(unit);
}
function gambarNotif() {
  $('knotif').textContent = '';
  const perluPasang = IOS && !TERPASANG, tolak = BISA_NOTIF && !perluPasang && Notification.permission === 'denied', bisa = BISA_NOTIF && !perluPasang && !tolak, langkah = perluPasang ? ['Buka website ini di Safari.', 'Tekan tombol Bagikan, lalu "Tambahkan ke Layar Utama".', 'Buka Acid Plant dari ikon di Layar Utama, masuk, lalu buka Agenda > Notifikasi lagi.'] : tolak ? ['Tekan ikon di kiri alamat website, lalu buka izin atau setelan situs.', 'Ubah Notifikasi menjadi Izinkan.', 'Muat ulang halaman, lalu coba lagi.'] : [];
  $('inotif').textContent = perluPasang ? 'Di iPhone dan iPad (iOS 16.4 ke atas), notifikasi hanya bisa dipakai setelah website dipasang di Layar Utama:' : tolak ? 'Notifikasi untuk website ini sedang diblokir di browser. Cara membukanya:' : !BISA_NOTIF ? 'Browser ini tidak mendukung notifikasi. Pakai Chrome, Edge, Firefox, atau Safari versi terbaru.' : notifKu.aktif ? 'Aktif di perangkat ini. Pengingat muncul 10 menit sebelum kegiatan dimulai, walaupun website ditutup atau Anda sudah keluar.' : 'Pengingat muncul di perangkat ini 10 menit sebelum kegiatan dimulai, walaupun website sedang ditutup.';
  $('lnotif').replaceChildren(...langkah.map(t => el('li', t))); $('lnotif').hidden = !langkah.length; $('unotif').hidden = $('bnotif').hidden = !bisa; $('bnotif').textContent = notifKu.aktif ? 'Simpan pilihan' : 'Aktifkan'; $('cnotif').hidden = $('mnotif').hidden = !bisa || !notifKu.aktif;
}
$('agnotif').onclick = async () => {
  $('enotif').textContent = ''; const u = bacaUnit() || UNIT.map(x => x.id); for (const i of $('unotif').querySelectorAll('input')) i.checked = u.includes(i.value);
  gambarNotif(); $('bnotif').disabled = true; $('dnotif').showModal(); if (!BISA_NOTIF || (IOS && !TERPASANG)) return;
  try { const l = await langganan(); notifKu = await api('notifStatus', { endpoint: l?.endpoint }); if (!notifKu.kunci) $('enotif').textContent = 'Notifikasi belum dipasang. Admin perlu menjalankan pasangNotifikasi di Apps Script.'; $('bnotif').disabled = !notifKu.kunci; gambarNotif(); tandaNotif(); } catch (e) { gagalApi(e, 'enotif'); }
};
$('fnotif').onsubmit = e => {
  e.preventDefault(); const unit = [...$('unotif').querySelectorAll('input:checked')].map(i => i.value), dulu = notifKu.aktif;
  // Izin diminta paling awal, karena iPhone hanya menerimanya langsung setelah tombol ditekan.
  const izin = unit.length ? Notification.requestPermission() : null;
  proses(e.target, 'enotif', async () => {
    if (!unit.length) throw new Galat('Pilih minimal satu: HPAL atau ONC.');
    if (await izin !== 'granted') { gambarNotif(); throw new Galat('Notifikasi belum diizinkan di browser ini.'); }
    try { await daftarNotif(unit); } catch (x) { if (x instanceof Galat) throw x; throw new Galat('Perangkat ini gagal mendaftar ke layanan notifikasi. Periksa internet, lalu coba lagi. Di HP Android, layanan Google harus aktif.'); }
    kabari(dulu ? 'Pilihan notifikasi disimpan.' : 'Notifikasi aktif di perangkat ini.');
  }).then(() => { gambarNotif(); tandaNotif(); });
};
$('cnotif').onclick = async () => { const b = $('cnotif'); b.disabled = true; $('enotif').textContent = $('knotif').textContent = ''; try { await api('notifUji', { endpoint: (await langganan())?.endpoint }); $('knotif').textContent = 'Contoh dikirim. Biasanya muncul dalam beberapa detik.'; } catch (e) { gagalApi(e, 'enotif'); } finally { b.disabled = false; } };
$('mnotif').onclick = async () => { try { const l = await langganan(); if (l) { await api('notifHapus', { endpoint: l.endpoint }); await l.unsubscribe(); } notifKu.aktif = false; ingatUnit(null); gambarNotif(); tandaNotif(); kabari('Notifikasi dimatikan di perangkat ini.'); } catch (e) { gagalApi(e, 'enotif'); } };
