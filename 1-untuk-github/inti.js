// Sambungan ke Apps Script dan pengolahan password.
const DEMO = !API_URL;
const SESI = {
  baca() { try { return JSON.parse(sessionStorage.getItem('aph-sesi')); } catch { return null; } },
  tulis(s) { try { s ? sessionStorage.setItem('aph-sesi', JSON.stringify(s)) : sessionStorage.removeItem('aph-sesi'); } catch {} },
};
class Galat extends Error { constructor(pesan, kode) { super(pesan); this.kode = kode; } }
const rapiId = s => s.trim().toLowerCase();

// Password diubah menjadi kunci di browser (PBKDF2). Password asli tidak pernah dikirim atau disimpan.
// Teks 'acid-plant-hpal|' di bawah hanya bumbu internal. Jangan diubah: semua password akan berhenti berlaku.
async function kunci(id, sandi) {
  if (!globalThis.crypto?.subtle) throw new Galat('Buka web ini lewat alamat https:// agar login bisa berjalan.');
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(sandi), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('acid-plant-hpal|' + rapiId(id)), iterations: 310000 }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}

// Semua fitur memanggil data lewat fungsi ini: await api('namaAksi', { ... })
async function api(aksi, data = {}) {
  const isi = { ...data, aksi, token: SESI.baca()?.token };
  let j;
  if (DEMO) j = await demo(isi);
  else {
    // Tanpa header tambahan, karena Apps Script tidak menerima permintaan preflight.
    try { j = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify(isi) })).json(); }
    catch { throw new Galat('Tidak bisa menghubungi spreadsheet. Periksa internet, lalu coba lagi.', 'JARINGAN'); }
  }
  if (!j.ok) throw new Galat(j.pesan || 'Terjadi kesalahan.', j.kode);
  return j.data;
}

// ---- Mode demo: meniru Apps Script, tersimpan di browser ini saja, tidak aman untuk dipakai sungguhan.
async function demo(p) {
  const KEY = 'aph-demo', tulis = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {} };
  let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!d) { d = { akun: [{ username: 'admin', nama: 'Admin Demo', peran: 'admin', aktif: true, login: '', k: await kunci('admin', 'demo1234') }] }; tulis(d); }
  const ok = data => ({ ok: true, data }), no = (pesan, kode) => ({ ok: false, pesan, kode }), publik = ({ k, ...a }) => a;
  if (p.aksi === 'status') return ok({ setup: false });
  if (p.aksi === 'masuk') { const a = d.akun.find(a => a.username === p.username && a.k === p.kunci && a.aktif); if (!a) return no('ID atau password salah.'); a.login = new Date().toISOString(); tulis(d); return ok({ token: 'demo:' + a.username, akun: publik(a) }); }
  if (p.aksi === 'keluar') return ok(true);
  const s = d.akun.find(a => 'demo:' + a.username === p.token && a.aktif);
  if (!s) return no('Sesi berakhir. Silakan masuk lagi.', 'SESI');
  if (p.aksi === 'saya') return ok(publik(s));
  if (p.aksi === 'gantiPassword') { if (s.k !== p.lama) return no('Password sekarang salah.'); s.k = p.baru; tulis(d); return ok({ token: p.token }); }
  if (s.peran !== 'admin') return no('Hanya admin yang boleh melakukan ini.');
  if (p.aksi === 'akunDaftar') return ok(d.akun.map(publik));
  if (p.aksi === 'akunSimpan') {
    let a = d.akun.find(a => a.username === p.username);
    if (p.baru && a) return no('ID itu sudah dipakai.');
    if (a === s && (p.peran !== 'admin' || !p.aktif)) return no('Akun sendiri tidak bisa dinonaktifkan atau diturunkan.');
    if (!a) d.akun.push(a = { username: p.username, login: '' });
    Object.assign(a, { nama: p.nama, peran: p.peran, aktif: p.aktif }, p.kunci && { k: p.kunci }); tulis(d); return ok(publik(a));
  }
  return no('Aksi tidak dikenal.');
}
