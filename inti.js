// Sambungan ke Apps Script dan pengolahan password.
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
  if (!API_URL) throw new Galat('URL Apps Script belum diisi di pengaturan.js.');
  let j;
  // Tanpa header tambahan, karena Apps Script tidak menerima permintaan preflight.
  try { j = await (await fetch(API_URL, { method: 'POST', body: JSON.stringify(isi) })).json(); }
  catch { throw new Galat('Tidak bisa menghubungi spreadsheet. Periksa internet, lalu coba lagi.', 'JARINGAN'); }
  if (!j.ok && j.pesan === 'Aksi tidak dikenal.') throw new Galat('Kode.gs di Apps Script masih versi lama. Admin perlu memasang versi baru.', 'VERSI');
  if (!j.ok) throw new Galat(j.pesan || 'Terjadi kesalahan.', j.kode);
  return j.data;
}
