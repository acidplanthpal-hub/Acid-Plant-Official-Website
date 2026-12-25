const $ = id => document.getElementById(id);
const IKON = {
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM6 6h1v1H6zM17 6h1v1h-1zM6 17h1v1H6zM14 14h3v3h-3zM18 18h3v3h-3z',
  surya: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2', candra: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z', lonceng: 'M6 16v-6a6 6 0 0 1 12 0v6l2 2H4zM10 21h4', agenda: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M7 14h6M11 17.500h6', stok: 'M4 13a8 8 0 0 1 16 0zM2 13h20v3H2zM10 5v5M14 5v5', cuti: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4M8 15l3 3 5-5',
  gudang: 'M3 21V9l9-6 9 6v12zM7 21v-9h10v9M7 16h10', dokumen: 'M5 3h9l5 5v13H5zM14 3v5h5M8 13h8M8 17h8',
  hitung: 'M5 3h14v18H5zM8 6h8v4H8zM8 14h1M12 14h1M16 14h0M8 18h1M12 18h1M16 18h0', link: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  tabel: 'M3 4h18v16H3zM3 9h18M3 14.500h18M9 9v11', plus: 'M12 5v14M5 12h14', pensil: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', sampah: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5', unduh: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  folder: 'M3 6h6l2 3h10v11H3z', atur: 'M4 7h9M19 7h1M4 17h1M11 17h9M13 4h6v6h-6zM5 14h6v6H5z',
  sistem: 'M3 4h18v12H3zM9 20h6M12 16v4M7 12v-2M11 12V8M15 12v-3', penuh: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', ulang: 'M20 11a8 8 0 1 0-2.500 6.500M20 5v6h-6', kiri: 'M15 5l-7 7 7 7', kanan: 'M9 5l7 7-7 7', jeda: 'M8 5v14M16 5v14', putar: 'M7 4l13 8-13 8z',
  rumah: 'M4 21V10l8-7 8 7v11h-6v-6h-4v6z', orang: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0z',
  gembok: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4', keluar: 'M10 4H4v16h6M15 8l4 4-4 4M19 12H9', lipat: 'M14 6l-6 6 6 6M20 6v12', menu: 'M4 7h16M4 12h16M4 17h16',
};
const ik = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ik'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', IKON[n] || IKON.link); s.append(p); return s; };
const el = (tag, teks = '', kelas = '') => { const e = document.createElement(tag); e.textContent = teks; if (kelas) e.className = kelas; return e; };
const isiTombol = (id, ikon, teks) => { $(id).replaceChildren(ik(ikon), el('span', teks)); $(id).title = teks; };
isiTombol('smasuk', 'orang', 'Masuk'); isiTombol('bset', 'atur', 'Setting'); isiTombol('bkeluar', 'keluar', 'Keluar'); isiTombol('lipat', 'lipat', 'Kecilkan menu'); $('buka').append(ik('menu'));

const WIT = { timeZone: 'Asia/Jayapura' };
// Pengunjung tanpa login: hanya bisa melihat.
const TAMU = { peran: 'tamu', nama: '', username: '', posting: false };
let saya = TAMU, setup = false, bingkai = {}, akun = [], sunting = null;
const adm = () => saya?.peran === 'admin';
// Fitur bawaan dari fitur.js, ditambah menu yang dibuat admin lewat website.
let menuku = [], dimuat = false; // dimuat: daftar menu dari server sudah diterima
const boleh = () => [...(saya === TAMU ? [] : FITUR).filter(f => !f.khusus || f.khusus === saya.peran), ...menuku.map(m => ({ ...m, menu: m, ikon: { tabel: 'tabel', sistem: 'sistem' }[m.tipe] || 'dokumen' }))];

// Area yang sedang dipilih. Ini hanya mengatur tampilan; hak akses tetap diatur per menu dan per akun.
let unit = UNIT[0].id; try { const u = localStorage.getItem('aph-unit'); if (UNIT.some(x => x.id === u)) unit = u; } catch {}
const cocok = f => !f.menu?.unit || f.menu.unit === unit, tampil = () => boleh().filter(cocok);
const kelompok = () => KATEGORI.map(g => [g, tampil().filter(f => f.kategori === g.id)]).filter(x => x[1].length);
const kartu = f => { const c = el('a', '', 'kartu'), i = el('i'), t = el('div'); c.href = '#' + f.id; i.append(ik(f.ikon)); t.append(el('h3', f.nama), el('p', f.ket)); c.append(i, t); return c; };

// ---- login
function lepasSesi() {
  saya = TAMU; SESI.tulis(null);
  for (const f of Object.values(bingkai)) f.remove(); bingkai = {}; akun = []; $('takun').textContent = '';
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  menuku = []; dimuat = false; bersihKonten(); bersihAgenda();
}
function layarTamu() { lepasSesi(); if (/^#(akun|setting|agenda)/.test(location.hash) || location.hash === '#tulis') history.replaceState(null, '', '#beranda'); layarUtama(TAMU); muatAwal(); }
function layarMasuk(pesan = '') {
  if (saya !== TAMU || pesan) lepasSesi();
  $('gambar1').append(document.querySelector('.gambar')); $('kerangka').hidden = true; $('masuk').hidden = false;
  $('emasuk').textContent = pesan; $('msandi').value = ''; $('mid').focus();
  api('status').then(s => modeSetup(s.setup), e => { $('emasuk').textContent = e.message; });
}
function modeSetup(v) {
  setup = v; $('lkode').hidden = $('lnama').hidden = !v; $('kode').required = $('mnama').required = v; $('bantu').hidden = v;
  $('jmasuk').textContent = v ? 'Buat akun admin' : 'Masuk'; $('bmasuk').textContent = v ? 'Buat akun admin' : 'Masuk';
  $('msandi').autocomplete = v ? 'new-password' : 'current-password';
}
// Mengunci tombol selama proses berjalan, dan menampilkan pesan salah di tempatnya.
async function proses(form, galat, fn) {
  const b = form.querySelector('.utama'), t = b.textContent; b.disabled = true; b.textContent = 'Memproses…'; $(galat).textContent = '';
  try { await fn(); } catch (e) { if (e.kode === 'SESI') layarMasuk(e.message); else $(galat).textContent = e.message; }
  finally { b.disabled = false; if (b.textContent === 'Memproses…') b.textContent = t; }
}
const cekSandi = s => { if (s.length < 8) throw new Galat('Password minimal 8 karakter.'); };
const cekId = s => { if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(s)) throw new Galat('ID harus 3 sampai 30 karakter: huruf, angka, titik, garis bawah, atau strip.'); };
$('fmasuk').onsubmit = e => {
  e.preventDefault();
  proses(e.target, 'emasuk', async () => {
    const username = rapiId($('mid').value), sandi = $('msandi').value; let r;
    if (setup) { cekId(username); cekSandi(sandi); r = await api('setupAdmin', { kode: $('kode').value.trim(), nama: $('mnama').value.trim(), username, kunci: await kunci(username, sandi) }); }
    else r = await api('masuk', { username, kunci: await kunci(username, sandi) });
    SESI.tulis(r); $('msandi').value = $('kode').value = ''; $('bmasuk').textContent = 'Masuk'; modeSetup(false); layarUtama(r.akun); muatAwal();
  });
};
$('bkeluar').onclick = () => { api('keluar').catch(() => {}); layarTamu(); };
$('kemasuk').onclick = $('smasuk').onclick = () => layarMasuk();
$('tamu').onclick = layarTamu;

// ---- kerangka dan menu samping
async function muatAwal() {
  try {
    const sebagai = saya.username, r = await api('awal'); if (saya.username !== sebagai) return;
    const buka = laci; dimuat = true;
    if (r.akun) SESI.tulis({ ...SESI.baca(), akun: r.akun, menu: r.menu });
    else try { localStorage.setItem('aph-umum', JSON.stringify({ menu: r.menu, post: r.post })); } catch {}
    terimaPost(r.post);
    if (JSON.stringify([saya, menuku]) !== JSON.stringify([r.akun || TAMU, r.menu])) { menuku = r.menu; if ($('masuk').hidden) layarUtama(r.akun || TAMU); }
    const g = KATEGORI.find(g => g.id === buka); if (g && $('masuk').hidden) bukaLaci(g, [...$('tab').children].find(b => b.dataset.id === g.id));
  } catch (e) { if (e.kode === 'SESI') layarMasuk(e.message); else { $('kabar').textContent = ''; $('epost').textContent = e.message; } }
}
function layarUtama(a) {
  saya = a; jam(); const tamu = a === TAMU; $('bset').hidden = $('bkeluar').hidden = tamu; $('smasuk').hidden = $('kemasuk').hidden = !tamu; $('masuk').hidden = true; $('kerangka').hidden = false; $('gambar2').append(document.querySelector('.gambar'));
  gambarMenu(); gambarTab(); gambarPost();
  rute();
}
function gambarMenu() {
  const m = $('menu'); m.textContent = '';
  const tambah = (id, ikon, nama) => { const x = el('a'); x.href = '#' + id; x.title = nama; x.append(ik(ikon), el('span', nama)); m.append(x); };
  tambah('beranda', 'rumah', 'Beranda');
  for (const [g, daftar] of kelompok()) { m.append(el('p', g.nama)); daftar.forEach(f => tambah(f.id, f.ikon, f.nama)); }
}
$('unit').append(...UNIT.map(u => { const b = el('button', u.nama); b.type = 'button'; b.dataset.id = u.id; b.onclick = () => gantiUnit(u.id); return b; }));
function pilihUnit(u) {
  unit = u; try { localStorage.setItem('aph-unit', u); } catch {}
  $('unit').style.setProperty('--ke', UNIT.findIndex(x => x.id === u)); for (const b of $('unit').children) b.setAttribute('aria-pressed', b.dataset.id === u);
}
pilihUnit(unit);
function gantiUnit(u) {
  if (u === unit) return; const buka = laci; pilihUnit(u); gambarMenu(); gambarTab();
  const h = location.hash.slice(1).split('/')[0] || 'beranda', f = boleh().find(f => f.id === h);
  if (f && !cocok(f)) { location.hash = 'beranda'; return; }
  tandaiMenu(h, f); if (h === 'agenda') gambarAgenda(); const g = KATEGORI.find(g => g.id === buka); if (g) bukaLaci(g, [...$('tab').children].find(b => b.dataset.id === g.id));
}
function tandaiMenu(h, f) {
  for (const a of $('menu').querySelectorAll('a')) a.hash === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  h === 'setting' ? $('bset').setAttribute('aria-current', 'page') : $('bset').removeAttribute('aria-current');
  for (const b of $('tab').children) b.classList.toggle('kini', b.dataset.id === f?.kategori);
}
function rute() {
  if (!$('masuk').hidden) return;
  let [h, folder] = location.hash.slice(1).split('/'); h ||= 'beranda'; if (h === 'akun') { h = 'setting'; folder = 'akun'; } if (h === 'agenda' && saya === TAMU) return layarMasuk('Masuk dulu untuk membuka agenda.'); const f = boleh().find(f => f.id === h);
  const post = /^post-/.test(h), tulis = h === 'tulis' && saya.posting;
  if (!f && !post && !tulis && !(h === 'setting' && saya !== TAMU)) h = 'beranda';
  $('kerangka').classList.remove('terbuka'); tutupLaci();
  // Link langsung ke menu area lain: sakelarnya ikut pindah.
  if (f && !cocok(f)) { pilihUnit(f.menu.unit); gambarMenu(); gambarTab(); }
  tandaiMenu(h, f);
  document.title = (f ? f.nama : h === 'setting' ? 'Setting' : 'Beranda') + ' | Acid Plant Official';
  // Di beranda, tab berada di laut bawah gambar. Di halaman alat, tab pindah ke bar atas.
  const rumah = h === 'beranda'; $('kerangka').classList.toggle('rumah', rumah);
  if (rumah) { document.querySelector('.hero').append($('unit')); $('laut').append($('tab'), $('kemasuk'), $('laci')); } else { $('bar').append($('unit'), $('tab'), $('kemasuk')); $('kerangka').append($('laci')); }
  const sistem = f?.menu?.tipe === 'sistem'; $('kerangka').classList.toggle('alat', !!f && !f.halaman && (!f.menu || sistem)); $('kerangka').classList.toggle('agenda', h === 'agenda');
  $('h-beranda').hidden = !rumah; $('h-setting').hidden = h !== 'setting'; $('h-agenda').hidden = h !== 'agenda'; $('h-baca').hidden = !post; $('h-tulis').hidden = !tulis; $('h-menu').hidden = !f?.menu || sistem;
  // Alat tetap terbuka di belakang layar, jadi isiannya tidak hilang saat pindah menu.
  if (f && !f.menu && !f.halaman && !bingkai[h]) { const i = bingkai[h] = el('iframe'); i.src = f.url; i.title = f.nama; $('ruang').append(i); }
  if (sistem && !bingkai[h]) bukaSistem(f.menu);
  for (const id in bingkai) bingkai[id].hidden = id !== h;
  $('ruang').scrollTop = 0;
  if (h === 'setting') bukaSetting(folder); else if (h === 'agenda') bukaAgenda(folder); else if (post) bukaPost(h.slice(5)); else if (tulis) siapTulis(); else if (f?.menu && !sistem) bukaMenu(f.menu, folder);
}
addEventListener('hashchange', rute);

// ---- tab kategori di atas dan panel yang meluncur turun
let laci = null;
function gambarTab() {
  laci = null; $('laci').classList.remove('buka'); $('panel').style.height = '0px';
  $('tab').replaceChildren(...KATEGORI.map(g => {
    const b = el('button', g.nama); b.dataset.id = g.id; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'panel');
    b.onclick = () => laci === g.id ? tutupLaci() : bukaLaci(g, b); return b;
  }));
}
function bukaLaci(g, b) {
  laci = g.id;
  for (const x of $('tab').children) x.setAttribute('aria-expanded', x === b);
  const t = el('div', '', 'judulp'), k = el('div', '', 'kisi'), daftar = tampil().filter(f => f.kategori === g.id), area = UNIT.find(x => x.id === unit).nama;
  t.append(el('h2', g.nama), el('p', g.ket));
  k.append(...daftar.map(kartu));
  if (adm()) { const b = el('button', '', 'kartu baru'), i = el('i'); i.append(ik('plus')); b.append(i, el('h3', 'Tambah menu')); b.onclick = () => aturMenu(null, g.id); k.append(b); }
  else if (!daftar.length) k.append(el('p', !dimuat ? 'Memuat menu…' : saya === TAMU ? 'Belum ada menu ' + area + ' yang dibuka untuk umum di sini. Masuk untuk melihat selengkapnya.' : 'Belum ada menu ' + area + ' di kategori ini.', 'kosong'));
  [...k.children].forEach((x, i) => x.style.setProperty('--i', i));
  const isi = el('div', '', 'isip'); isi.append(t, k); $('ipanel').replaceChildren(isi);
  $('laci').classList.add('buka'); $('panel').style.height = isi.offsetHeight + 'px';
  $('tab').scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' });
}
function tutupLaci() {
  laci = null; $('laci').classList.remove('buka'); $('panel').style.height = '0px';
  for (const x of $('tab').children) x.setAttribute('aria-expanded', 'false');
}
new ResizeObserver(() => { const x = $('ipanel').firstChild; if (laci && x) $('panel').style.height = x.offsetHeight + 'px'; }).observe($('ipanel'));
$('lapis').onclick = tutupLaci;
document.addEventListener('click', e => { if (laci && !e.target.closest('#tab, #laci, #unit, dialog')) tutupLaci(); });
$('panel').onclick = e => { if (e.target.closest('a')) tutupLaci(); };
const kecil = v => { $('kerangka').classList.toggle('kecil', v); isiTombol('lipat', 'lipat', v ? 'Lebarkan menu' : 'Kecilkan menu'); };
try { kecil(localStorage.getItem('aph-menu') === '1'); } catch {}
$('lipat').onclick = () => { const v = !$('kerangka').classList.contains('kecil'); kecil(v); try { localStorage.setItem('aph-menu', v ? '1' : '0'); } catch {} };
$('buka').onclick = () => { tutupLaci(); $('kerangka').classList.add('terbuka'); $('menu').querySelector('a').focus(); };
$('tirai').onclick = () => $('kerangka').classList.remove('terbuka');
addEventListener('keydown', e => { if (e.key !== 'Escape') return; $('kerangka').classList.remove('terbuka'); if (laci) { const b = $('tab').querySelector('[aria-expanded=true]'); tutupLaci(); b?.focus(); } });
function jam() {
  // Jam, sapaan, dan langit mengikuti perangkat yang membuka. Agenda dan data kantor tetap WIT.
  const n = waktuKini(), j = n.getHours();
  $('jam').textContent = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(n) + ' ' + zona();
  $('sapa').textContent = `Selamat ${j < 4 ? 'malam' : j < 11 ? 'pagi' : j < 15 ? 'siang' : j < 18 ? 'sore' : 'malam'}, ${saya.nama || 'selamat datang di website kami'}`; gambarLangit();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) jam(); });
const tandaTema = () => isiTombol('btema', TEMA.gelap() ? 'surya' : 'candra', TEMA.gelap() ? 'Mode terang' : 'Mode gelap');
tandaTema(); addEventListener('tema', tandaTema); $('btema').onclick = () => TEMA.ganti();
setInterval(jam, 10000);

// ---- setting: kelola akun (admin) dan ganti password dalam satu halaman
function bukaSetting(bagian) {
  const akun = adm() && bagian !== 'sandi'; $('setpilih').hidden = !adm();
  for (const b of $('setpilih').children) b.setAttribute('aria-pressed', (b.dataset.set === 'akun') === akun);
  $('h-akun').hidden = !akun; $('fsandi').hidden = akun; $('fsandi').reset(); $('esandi').textContent = ''; if (akun) muatAkun();
}
for (const b of $('setpilih').children) b.onclick = () => { location.hash = 'setting/' + b.dataset.set; };

// ---- kelola akun
async function muatAkun() {
  if (!akun.length) $('takun').innerHTML = '<tr><td>Memuat…</td></tr>';
  try { akun = await api('akunDaftar'); $('eakun').textContent = ''; gambarAkun(); }
  catch (e) { if (e.kode === 'SESI') layarMasuk(e.message); else { $('eakun').textContent = e.message; $('takun').textContent = ''; } }
}
function gambarAkun() {
  const q = $('cakun').value.trim().toLowerCase(), t = $('takun'); t.textContent = '';
  const daftar = akun.filter(a => (a.nama + ' ' + a.username).toLowerCase().includes(q));
  if (!daftar.length) t.append(el('tr')), t.lastChild.append(el('td', 'Tidak ada akun yang cocok.'));
  for (const a of daftar) {
    const r = el('tr'), n = el('td'), b = el('button', 'Ubah', 'tb'), x = el('td'), w = a.login ? new Date(a.login) : null;
    n.append(el('b', a.nama), el('small', a.username)); b.onclick = () => bukaAkun(a); b.setAttribute('aria-label', 'Ubah ' + a.nama); x.append(b);
    r.append(n, el('td', a.peran === 'admin' ? 'Admin' : 'Pengguna'), el('td', a.aktif ? 'Aktif' : 'Nonaktif', a.aktif ? '' : 'mati'), el('td', w && !isNaN(w) ? new Intl.DateTimeFormat('id-ID', { ...WIT, dateStyle: 'medium', timeStyle: 'short' }).format(w) : 'Belum pernah'), x); t.append(r);
  }
}
$('cakun').oninput = gambarAkun;
const acak = () => { const h = 'abcdefghjkmnpqrstuvwxyz23456789', out = []; while (out.length < 12) for (const v of crypto.getRandomValues(new Uint8Array(24))) if (v < 248 && out.length < 12) out.push(h[v % 31]); return out.join('').replace(/(.{4})(?=.)/g, '$1-'); };
function bukaAkun(a) {
  sunting = a; $('jakun').textContent = a ? 'Ubah akun' : 'Buat akun'; $('anama').value = a?.nama || ''; $('aid').value = a?.username || ''; $('aid').readOnly = !!a;
  $('asandi').value = a ? '' : acak(); $('asandi').required = !a; $('lsandi').textContent = a ? 'Password baru, kosongkan jika tidak diganti' : 'Password, minimal 8 karakter';
  $('aemail').value = a?.email || ''; $('aperan').value = a?.peran || 'pengguna'; $('aaktif').checked = a ? a.aktif : true; $('aposting').checked = !!a?.posting; aksesAkun(a); $('ahapus').hidden = !a || a.username === saya.username; $('esimpan').textContent = ''; $('dakun').showModal();
}
/** Satu pilihan akses untuk tiap menu jenis Sistem. Admin selalu bisa semuanya. */
function aksesAkun(a) {
  const w = $('iasistem'), adm = $('aperan').value === 'admin', s = menuku.filter(m => m.tipe === 'sistem'); w.textContent = '';
  if (adm || !s.length) { w.append(el('p', adm ? 'Admin bisa membuka dan mengisi semua sistem.' : 'Belum ada menu jenis Sistem.', 'info')); return; }
  for (const m of s) {
    const l = el('label'), p = el('select'); p.dataset.menu = m.id;
    [['', 'Ikuti menu: ' + (m.lihat === 'admin' ? 'tidak bisa buka' : 'lihat saja')], ['tidak', 'Tidak bisa buka'], ['lihat', 'Lihat saja'], ['isi', m.adaKunci ? 'Lihat dan isi' : 'Lihat dan isi (kunci input menu belum diisi)']].forEach(([v, t]) => p.add(new Option(t, v)));
    p.options[3].disabled = !m.adaKunci; p.value = a?.akses?.[m.id] || ''; l.append(el('span', m.nama), p); w.append(l);
  }
}
$('aperan').onchange = () => aksesAkun(sunting);
$('bbaru').onclick = () => bukaAkun(null); $('acak').onclick = () => { $('asandi').value = acak(); };
document.querySelectorAll('[data-tutup]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
$('fakun').onsubmit = e => {
  e.preventDefault();
  proses(e.target, 'esimpan', async () => {
    const username = rapiId($('aid').value), sandi = $('asandi').value; cekId(username); if (!sunting || sandi) cekSandi(sandi);
    await api('akunSimpan', { baru: !sunting, username, nama: $('anama').value.trim(), email: $('aemail').value.trim(), peran: $('aperan').value, aktif: $('aaktif').checked, posting: $('aposting').checked, input: !!sunting?.input, akses: $('aperan').value === 'admin' ? sunting?.akses || {} : Object.fromEntries([...$('iasistem').querySelectorAll('select')].filter(x => x.value).map(x => [x.dataset.menu, x.value])), kunci: sandi ? await kunci(username, sandi) : '' });
    $('dakun').close(); $('asandi').value = '';
    if (sandi && username === saya.username) return layarMasuk('Password diganti. Silakan masuk lagi.');
    if (sandi) { $('serah').textContent = `Acid Plant Official\n${location.origin + location.pathname}\nID: ${username}\nPassword: ${sandi}`; $('salin').textContent = 'Salin'; $('dserah').showModal(); }
    await muatAkun();
  });
};
$('ahapus').onclick = async () => {
  const a = sunting;
  if (!await yakin('Hapus akun ' + a.nama + '?', 'Akun ini langsung tidak bisa login lagi. Dokumen dan postingan yang pernah diunggahnya tetap ada.')) return;
  proses($('fakun'), 'esimpan', async () => { await api('akunHapus', { username: a.username }); $('dakun').close(); kabari('Akun ' + a.nama + ' dihapus.'); await muatAkun(); });
};
$('dserah').onclose = () => { $('serah').textContent = ''; };
$('salin').onclick = async () => { try { await navigator.clipboard.writeText($('serah').textContent); $('salin').textContent = 'Tersalin'; } catch { getSelection().selectAllChildren($('serah')); } };

// ---- ganti password sendiri
$('fsandi').onsubmit = e => {
  e.preventDefault();
  proses(e.target, 'esandi', async () => {
    if ($('sbaru').value !== $('sulang').value) throw new Galat('Ulangan password baru tidak sama.'); cekSandi($('sbaru').value);
    const r = await api('gantiPassword', { lama: await kunci(saya.username, $('slama').value), baru: await kunci(saya.username, $('sbaru').value) });
    SESI.tulis({ ...SESI.baca(), token: r.token }); $('fsandi').reset(); kabari('Password diganti.');
  });
};

// ---- mulai, dipanggil setelah konten.js termuat
function mulai() {
  const s0 = SESI.baca();
  if (s0?.token && s0.akun) {
    menuku = s0.menu || []; layarUtama(s0.akun); muatAwal();
  } else {
    try { const u = JSON.parse(localStorage.getItem('aph-umum')); if (u) { menuku = u.menu; terimaPost(u.post); } } catch {}
    layarUtama(TAMU); muatAwal();
  }
  jam();
}
