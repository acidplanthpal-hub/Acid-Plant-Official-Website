// Postingan Beranda, halaman menu buatan admin, dan unggah file.
const tgl = s => { const d = new Date(s); return isNaN(d) ? '' : new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jayapura', dateStyle: 'long' }).format(d); };
const besar = n => n >= 1048576 ? String(+(n / 1048576).toFixed(1)).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const TIPE = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', txt: 'text/plain', csv: 'text/plain' }; // yang bisa dibuka langsung di web
const EKSTENSI = '.pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx';
const ext = n => (n.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();

let wPesan;
function kabari(t) { const p = $('pesan'); p.textContent = t; p.hidden = false; clearTimeout(wPesan); wPesan = setTimeout(() => { p.hidden = true; }, 4000); }
function yakin(judul, isi, tombol = 'Hapus') {
  $('jyakin').textContent = judul; $('iyakin').textContent = isi; $('byakin').textContent = tombol;
  const d = $('dyakin'); d.returnValue = ''; d.showModal();
  return new Promise(ok => { d.onclose = () => ok(d.returnValue === 'ya'); });
}
const tombolIkon = (n, nama, fn) => { const b = el('button', '', 'tb ikn'); b.type = 'button'; b.title = nama; b.setAttribute('aria-label', nama); b.append(ik(n)); b.onclick = fn; return b; };
const gagalApi = (e, tempat) => { if (e.kode === 'SESI') layarMasuk(e.message); else tempat ? $(tempat).textContent = e.message : kabari(e.message); };

// ---- file
const MAKS = 500 * 1048576, KECIL = 6 * 1048576; // batas per file, dan batas file yang dikirim sekali jalan
const ulangi = async (fn, n = 4) => { for (let i = 1; ; i++) try { return await fn(); } catch (e) { if (e.kode !== 'JARINGAN' || i >= n) throw e; await new Promise(r => setTimeout(r, i * 2000)); } };
const simpanan = new Map(); // file yang sudah diunduh dari Drive, selama web terbuka
const keByte = s => new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]);
async function unduhPotongan(id, maju) {
  const r = await ulangi(() => api('berkasAmbil', { id })), isi = [keByte(r.isi)];
  if (r.potong) { // file besar: ambil tiga potongan sekaligus
    const awal = []; for (let m = r.potong; m < r.ukuran; m += r.potong) awal.push(m);
    let n = 0, beres = 1; const semua = awal.length + 1; maju?.(beres / semua);
    await Promise.all([1, 2, 3].map(async () => { while (n < awal.length) { const i = n++; isi[i + 1] = keByte((await ulangi(() => api('berkasAmbil', { id, mulai: awal[i] }))).isi); maju?.(++beres / semua); } }));
  }
  const blob = new Blob(isi, { type: TIPE[ext(r.nama)] || 'application/octet-stream' });
  if (blob.size !== r.ukuran) throw new Galat('File tidak terunduh lengkap. Coba lagi.');
  return { nama: r.nama, blob, url: URL.createObjectURL(blob) };
}
function ambilBerkas(id, maju) {
  if (!simpanan.has(id)) simpanan.set(id, unduhPotongan(id, maju).catch(e => { simpanan.delete(id); throw e; }));
  return simpanan.get(id);
}
const base64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(new Galat('File tidak bisa dibaca.')); r.readAsDataURL(blob); });
async function unggah(blob, nama, untuk, maju) {
  if (!EKSTENSI.split(',').includes('.' + ext(nama))) throw new Galat(nama + ': jenis file ini tidak didukung.');
  if (blob.size > MAKS) throw new Galat(nama + ': ukuran file maksimal ' + besar(MAKS) + '.');
  if (!blob.size) throw new Galat(nama + ': file kosong.');
  if (blob.size <= KECIL) return (await api('berkasUnggah', { untuk, nama, isi: await base64(blob) })).id;
  const s = await ulangi(() => api('berkasMulai', { untuk, nama, ukuran: blob.size })); let m = 0;
  for (;;) {
    const isi = await base64(blob.slice(m, m + s.potong)), r = await ulangi(() => api('berkasPotong', { id: s.id, mulai: m, isi }));
    if (r.selesai) { maju?.(1); return r.selesai; }
    m = r.lanjut; maju?.(m / blob.size);
  }
}
const muatGambar = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Galat('Gambar tidak bisa dibuka. Pakai JPG atau PNG.')); i.src = url; });
function kanvas(i, maks) { const k = Math.min(1, maks / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); return c; }
async function buatSampul(url) { // kecil, supaya muat di satu sel spreadsheet dan Beranda cepat terbuka
  const i = await muatGambar(url);
  for (const [m, q] of [[720, .72], [640, .6], [520, .55], [400, .5], [300, .4]]) { const s = kanvas(i, m).toDataURL('image/jpeg', q); if (s.length < 47000) return s; }
  return '';
}
function unduh(f) { const a = el('a'); a.href = f.url; a.download = f.nama; a.click(); }
async function lihatBerkas(id, nama) {
  const t = TIPE[ext(nama)], d = $('dlihat'), isi = $('ilihat'); let f;
  $('jlihat').textContent = nama; isi.replaceChildren(el('p', 'Membuka file…')); $('blunduh').hidden = true; d.showModal();
  try { f = await ambilBerkas(id, p => { if ($('jlihat').textContent === nama && isi.firstChild) isi.firstChild.textContent = 'Membuka file… ' + Math.round(p * 100) + '%'; }); } catch (e) { d.close(); return gagalApi(e); }
  if (!d.open || $('jlihat').textContent !== nama) return;
  $('blunduh').hidden = false; $('blunduh').onclick = () => unduh(f);
  if (!t) { isi.replaceChildren(el('p', 'File ini dibuka dengan aplikasi di perangkat, misalnya Word atau Excel. Tekan Unduh.')); return; }
  if (t.startsWith('image/')) { const i = el('img'); i.alt = nama; i.src = f.url; isi.replaceChildren(i); }
  else if (t === 'text/plain') isi.replaceChildren(el('pre', await f.blob.text()));
  else { const i = el('iframe'); i.title = nama; i.src = f.url; isi.replaceChildren(i); }
}
$('dlihat').onclose = () => $('ilihat').replaceChildren();

// ---- postingan di Beranda
let pos = null, total = 0;
function terimaPost(r) { pos = r.daftar; total = r.total; gambarPost(); }
function gambarPost() {
  $('epost').textContent = ''; $('bpost').hidden = !saya.posting;
  const k = $('kabar'); k.textContent = '';
  if (!pos) $('utama').hidden = true;
  if (!pos) return k.append(el('p', 'Memuat postingan…', 'info'));
  if (!pos.length) { const h = el('div', '', 'hampa'); h.append(el('h3', 'Belum ada postingan'), el('p', saya.posting ? 'Mulai dengan bacaan pertama, misalnya tentang HIRADC.' : 'Bacaan dan pengumuman kantor akan muncul di sini.')); k.append(h); }
  // Baris terakhir selalu penuh selama masih ada yang bisa dimuat.
  if (pos.length !== 1) k.append(...pos.slice(0, pos.length < total && pos.length % 2 ? -1 : undefined).map((p, i) => kartuPost(p, i)));
  gambarUtama();
  $('lagi').hidden = pos.length >= total;
}
function kartuPost(p, i, kelas = 'pos') {
  const a = el('a', '', kelas), g = el('figure'), t = el('div'); a.href = '#post-' + p.id; a.style.setProperty('--i', i % 9);
  if (p.sampul.startsWith('data:image/jpeg')) { const m = el('img'); m.src = p.sampul; m.alt = ''; m.draggable = false; g.append(m); } else g.append(el('b', p.topik || 'Acid Plant Official'));
  if (p.topik) t.append(el('span', p.topik, 'topik'));
  t.append(el('h3', p.judul), el('p', p.ringkas.replace(/^\[([^\]]*)(\]\(.*)?$/, '$1')), el('small', p.oleh + ', ' + tgl(p.dibuat))); a.append(g, t); return a;
}

// ---- postingan utama: bergeser sendiri, bisa juga digeser dengan jari, tombol, atau tombol panah
const GANTI = 6000, JUMLAH = 5; // ganti setiap 6 detik, menampilkan 5 postingan terbaru
const pelan = matchMedia('(prefers-reduced-motion:reduce)');
let utama = [], jejak = '', jeda = pelan.matches, tunda = 0;
const lebarRel = () => $('rel').clientWidth || 1, urut = () => Math.round($('rel').scrollLeft / lebarRel());
function gambarUtama() {
  utama = pos.slice(0, JUMLAH); $('utama').hidden = !utama.length;
  const j = JSON.stringify(utama.map(p => [p.id, p.diubah])); if (j === jejak) return; jejak = j;
  const s = utama.map((p, i) => { const a = kartuPost(p, i, 'slide'); a.setAttribute('aria-label', p.judul + ', ' + (i + 1) + ' dari ' + utama.length); return a; });
  // Salinan slide pertama di ujung, supaya putaran dari terakhir ke pertama tetap bergeser ke arah yang sama.
  if (s.length > 1) { const c = kartuPost(utama[0], 0, 'slide'); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; s.push(c); }
  $('rel').replaceChildren(...s); $('rel').scrollTo({ left: 0, behavior: 'instant' }); $('kendali').hidden = utama.length < 2;
  $('titik').replaceChildren(...utama.map((p, i) => { const b = el('button'); b.type = 'button'; b.setAttribute('aria-label', 'Postingan ' + (i + 1) + ': ' + p.judul); b.onclick = () => { geserKe(i); tahanSebentar(); }; return b; }));
  tandai();
}
function geserKe(i) { $('rel').scrollTo({ left: i * lebarRel(), behavior: pelan.matches ? 'instant' : 'smooth' }); }
function langkah(n) {
  const r = $('rel'), N = utama.length; if (N < 2) return;
  let i = urut();
  if (i >= N) { i = 0; r.scrollTo({ left: 0, behavior: 'instant' }); }
  if (n < 0 && i === 0) { i = N; r.scrollTo({ left: N * lebarRel(), behavior: 'instant' }); }
  geserKe(i + n);
}
function tandai() { const i = urut() % (utama.length || 1); [...$('titik').children].forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }
const tahanSebentar = () => { tunda = Date.now() + GANTI; };
let wRel;
$('rel').addEventListener('scroll', () => { tandai(); clearTimeout(wRel); wRel = setTimeout(() => { if (utama.length > 1 && urut() >= utama.length) $('rel').scrollTo({ left: 0, behavior: 'instant' }); }, 140); }, { passive: true });
for (const n of ['pointerdown', 'wheel', 'touchmove']) $('rel').addEventListener(n, tahanSebentar, { passive: true });
$('rel').onkeydown = e => { const n = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (n) { e.preventDefault(); langkah(n); tahanSebentar(); } };
$('mundur').append(ik('kiri')); $('maju').append(ik('kanan'));
$('mundur').onclick = () => { langkah(-1); tahanSebentar(); }; $('maju').onclick = () => { langkah(1); tahanSebentar(); };
function gambarJeda() { $('jeda').replaceChildren(ik(jeda ? 'putar' : 'jeda')); $('jeda').title = jeda ? 'Putar otomatis' : 'Hentikan pergantian'; $('jeda').setAttribute('aria-label', $('jeda').title); }
$('jeda').onclick = () => { jeda = !jeda; tunda = 0; gambarJeda(); }; gambarJeda();
new ResizeObserver(() => { if (utama.length > 1) $('rel').scrollTo({ left: Math.min(urut(), utama.length - 1) * lebarRel(), behavior: 'instant' }); }).observe($('rel'));
let terakhir = Date.now();
setInterval(() => {
  const u = $('utama'), diam = jeda || document.hidden || Date.now() < tunda || u.offsetParent === null || u.matches(':hover') && matchMedia('(hover:hover)').matches || u.matches(':focus-within') && u.querySelector(':focus-visible') || document.querySelector('dialog[open]');
  if (diam) { terakhir = Date.now(); return; }
  if (Date.now() - terakhir >= GANTI) { terakhir = Date.now(); langkah(1); }
}, 250);
$('lagi').onclick = async e => { e.target.disabled = true; try { const r = await api('postDaftar', { mulai: pos.length }), ada = new Set(pos.map(p => p.id)); pos.push(...r.daftar.filter(p => !ada.has(p.id))); total = r.total; gambarPost(); } catch (x) { gagalApi(x, 'epost'); } e.target.disabled = false; };
// ---- link di postingan
// Tombol link disimpan sebagai paragraf berisi [tulisan](alamat), jadi Kode.gs tidak perlu tahu soal link.
const TOMBOL_LINK = /^\[([^\]]+)\]\((https?:\/\/\S+)\)$/;
const LINK_RAHASIA = /script\.google\.com\/\S*[?&](k|key|tiket)=|alat\/lms\/\S*#/i;
function rapiLink(v) {
  v = String(v || '').trim(); if (!v) throw new Galat('Alamat link belum diisi.');
  if (LINK_RAHASIA.test(v)) throw new Galat('Link ini berisi kunci sistem, jadi tidak boleh ada di postingan. Arahkan pembaca ke menunya saja.');
  let u; try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) && !/^[^/:]+\.[^/:]+:\d/.test(v) ? v : 'https://' + v); } catch { u = null; }
  if (!u || !/^https?:$/.test(u.protocol) || !u.hostname.includes('.') || /\s/.test(v)) throw new Galat('Alamat link tidak sesuai. Contoh: https://forms.gle/abc123');
  return u.href;
}
function buatLink(u, teks, kelas) { const a = el('a', teks, kelas); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = u; return a; }
/** Alamat yang ditulis di dalam paragraf (https://… atau www.…) menjadi link yang bisa diklik. */
function paragrafPost(v) {
  const t = TOMBOL_LINK.exec(v.trim()), p = el('p', '', t ? 'tmblink' : 'teksp');
  if (t) { p.append(buatLink(t[2], t[1], 'tb utama'), el('small', new URL(t[2]).hostname.replace(/^www\./, ''))); return p; }
  let akhir = 0;
  for (const m of v.matchAll(/(?:https?:\/\/|www\.)[^\s<>"]+/gi)) {
    let x = m[0].replace(/[.,;:!?'\]}]+$/, ''); while (x.endsWith(')') && x.split(')').length > x.split('(').length) x = x.slice(0, -1).replace(/[.,;:!?]+$/, '');
    let u; try { u = rapiLink(x); } catch { continue; }
    const pendek = x.replace(/^https?:\/\//i, '');
    p.append(v.slice(akhir, m.index), buatLink(u, pendek.length > 60 ? pendek.slice(0, 57) + '…' : pendek, 'tautan')); akhir = m.index + x.length;
  }
  p.append(v.slice(akhir)); return p;
}
async function bukaPost(id) {
  const w = $('h-baca'), k = pos?.find(p => p.id === id), kembali = () => { const a = el('a', 'Kembali ke Beranda', 'tb'); a.href = '#beranda'; a.style.cssText = 'display:inline-flex;align-items:center;text-decoration:none'; return a; };
  const kepala = p => { const h = el('div', '', 'kep'), b = el('div', '', 'baris'); h.append(kembali(), b); if (p.milik) b.append(tombolIkon('pensil', 'Ubah postingan', () => mulaiTulis(p))); if (p.hapus) b.append(tombolIkon('sampah', 'Hapus postingan', () => hapusPost(p))); return [h, el('span', p.topik, 'topik'), el('h1', p.judul), el('p', p.oleh + ', ' + tgl(p.dibuat) + (p.diubah ? ' (diperbarui ' + tgl(p.diubah) + ')' : ''), 'info')]; };
  w.replaceChildren(...(k ? kepala({ ...k, milik: false, hapus: false }) : [kembali()]), el('p', 'Memuat…', 'info'));
  let p; try { p = await api('postBuka', { id }); } catch (e) { if (e.kode === 'SESI') return layarMasuk(e.message); w.replaceChildren(kembali(), el('p', e.message, 'salah')); return; }
  if (location.hash !== '#post-' + id) return;
  document.title = p.judul + ' | Acid Plant Official'; let pertama = true;
  w.replaceChildren(...kepala(p), ...p.blok.map(b => {
    if (b.t === 'h') return el('h2', b.v); if (b.t === 'p') return paragrafPost(b.v);
    const f = el('figure'), i = el('img'); i.alt = b.v || ''; if (pertama && k?.sampul) { i.src = k.sampul; i.className = 'samar'; } pertama = false;
    ambilBerkas(b.id).then(x => { i.src = x.url; i.className = ''; }, () => { i.className = ''; f.append(el('figcaption', 'Foto tidak bisa dimuat.')); });
    f.append(i); if (b.v) f.append(el('figcaption', b.v)); return f;
  }));
}
async function hapusPost(p) {
  if (!await yakin('Hapus postingan ini?', p.judul)) return;
  try { terimaPost((await api('postHapus', { id: p.id })).post); location.hash = 'beranda'; kabari('Postingan dihapus.'); } catch (e) { gagalApi(e); }
}

// ---- menulis postingan
let naskah = null; // { id, blok: [{ t, v, id, blob, url }] }
const tinggi = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
$('bpost').onclick = () => { if (naskah?.id) naskah = null; location.hash = 'tulis'; };
async function mulaiTulis(p) {
  naskah = { id: p.id, blok: p.blok.map(b => { const t = b.t === 'p' && TOMBOL_LINK.exec(b.v.trim()); return t ? { t: 'l', v: t[1], u: t[2] } : { ...b }; }) }; $('tjudul').value = p.judul; $('ttopik').value = p.topik; naskah.siap = true;
  location.hash = 'tulis';
  for (const b of naskah.blok) if (b.t === 'f') ambilBerkas(b.id).then(f => { b.url = f.url; if (b.img) b.img.src = f.url; }, () => {});
}
function siapTulis() {
  if (!naskah) { naskah = { blok: [{ t: 'p', v: '' }] }; $('tjudul').value = $('ttopik').value = ''; }
  $('ltopik').replaceChildren(...[...new Set(['Safety', 'HIRADC', 'Operation', 'Pengumuman', ...(pos || []).map(p => p.topik)])].filter(Boolean).map(t => new Option(t)));
  $('tkirim').textContent = naskah.id ? 'Simpan perubahan' : 'Terbitkan'; $('etulis').textContent = ''; gambarBlok(); tinggi($('tjudul'));
}
function gambarBlok(fokus) {
  const B = naskah.blok;
  $('tblok').replaceChildren(...B.map((b, i) => {
    const w = el('div', '', 'blok ' + b.t), n = el('nav'), geser = j => { B.splice(i, 1); B.splice(j, 0, b); gambarBlok(); };
    if (b.t === 'f') { const f = el('figure'), c = el('input'); b.img = el('img'); b.img.alt = ''; if (b.url) b.img.src = b.url; c.value = b.v || ''; c.maxLength = 200; c.placeholder = 'Keterangan foto'; c.setAttribute('aria-label', 'Keterangan foto'); c.oninput = () => { b.v = c.value; }; f.append(b.img, c); w.append(f); }
    else if (b.t === 'l') {
      const f = (label, contoh, k, tipe, maks) => { const l = el('label', label), c = el('input'); c.type = 'text'; c.inputMode = tipe; c.maxLength = maks; c.placeholder = contoh; c.value = b[k] || ''; c.oninput = () => { b[k] = c.value; }; l.append(c); return [l, c]; };
      const [l1, c1] = f('Tulisan di tombol', 'Misalnya Isi formulir', 'v', 'text', 80), [l2] = f('Alamat link', 'https://', 'u', 'url', 2000);
      const g = el('div', '', 'isilink'); g.append(l1, l2); w.append(g); if (fokus === i) requestAnimationFrame(() => c1.focus());
    }
    else { const t = el('textarea'); t.rows = 1; t.value = b.v; t.maxLength = b.t === 'h' ? 200 : 8000; t.placeholder = b.t === 'h' ? 'Subjudul' : 'Tulis penjelasannya di sini'; t.setAttribute('aria-label', t.placeholder); t.oninput = () => { b.v = t.value; tinggi(t); }; w.append(t); requestAnimationFrame(() => { tinggi(t); if (fokus === i) t.focus(); }); }
    const k = (teks, nama, fn, mati) => { const x = el('button', teks); x.type = 'button'; x.title = nama; x.setAttribute('aria-label', nama); x.disabled = mati; x.hidden = mati; x.onclick = fn; n.append(x); };
    k('↑', 'Pindah ke atas', () => geser(i - 1), i === 0); k('↓', 'Pindah ke bawah', () => geser(i + 1), i === B.length - 1); k('✕', 'Hapus bagian ini', () => { B.splice(i, 1); gambarBlok(); }, false);
    w.append(n); return w;
  }));
}
$('tjudul').oninput = e => tinggi(e.target);
$('tjudul').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
document.querySelectorAll('[data-sisip]').forEach(b => { b.onclick = () => { naskah.blok.push({ t: b.dataset.sisip, v: '' }); gambarBlok(naskah.blok.length - 1); }; });
$('tfoto').onchange = async e => {
  const f = [...e.target.files]; e.target.value = ''; $('etulis').textContent = '';
  for (const x of f) { const u = URL.createObjectURL(x); try { const c = kanvas(await muatGambar(u), 1600), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); naskah.blok.push({ t: 'f', v: '', blob, url: URL.createObjectURL(blob), nama: (x.name.replace(/\.[^.]*$/, '') || 'foto') + '.jpg' }); } catch (g) { $('etulis').textContent = g.message; } URL.revokeObjectURL(u); }
  gambarBlok();
};
$('tbatal').onclick = async () => {
  const isi = $('tjudul').value.trim() || naskah.blok.some(b => b.v || b.u || b.t === 'f'), id = naskah.id;
  if (isi && !await yakin(id ? 'Batalkan perubahan?' : 'Buang tulisan ini?', 'Yang belum disimpan akan hilang.', id ? 'Batalkan' : 'Buang')) return;
  naskah = null; location.hash = id ? 'post-' + id : 'beranda';
};
$('h-tulis').onsubmit = e => {
  e.preventDefault();
  proses(e.target, 'etulis', async () => {
    const n = naskah, foto = n.blok.filter(b => b.t === 'f'); let i = 0;
    const kirim = n.blok.filter(b => b.t !== 'l' || b.v.trim() || (b.u || '').trim()).map(b => {
      if (b.t === 'l') return { t: 'p', v: '[' + (b.v.trim().replace(/\[/g, '(').replace(/\]/g, ')').replace(/\s+/g, ' ') || 'Buka link') + '](' + rapiLink(b.u) + ')' };
      if (b.t !== 'f' && LINK_RAHASIA.test(b.v)) throw new Galat('Ada link sistem yang berisi kunci di tulisan ini. Hapus dulu, lalu arahkan pembaca ke menunya saja.');
      return b;
    });
    if (!kirim.some(b => b.t === 'f' || b.v.trim())) throw new Galat('Tulis isinya dulu.');
    for (const b of foto) { i++; if (!b.id) { $('tkirim').textContent = `Mengunggah foto ${i} dari ${foto.length}…`; b.id = await unggah(b.blob, b.nama, 'post'); } }
    $('tkirim').textContent = 'Memproses…';
    const awal = foto[0] && (foto[0].url || (await ambilBerkas(foto[0].id)).url);
    const r = await api('postSimpan', { id: n.id, judul: $('tjudul').value, topik: $('ttopik').value, blok: kirim.map(b => ({ t: b.t, v: b.v, id: b.id })), sampul: awal ? await buatSampul(awal) : '' });
    naskah = null; terimaPost(r.post); location.hash = 'post-' + r.id; kabari(n.id ? 'Perubahan disimpan.' : 'Postingan terbit.');
  }).finally(() => { if (naskah) $('tkirim').textContent = naskah.id ? 'Simpan perubahan' : 'Terbitkan'; });
};

// ---- menu buatan admin
const AKSES = { publik: 'Semua orang', user: 'User dan admin', admin: 'Admin saja' };
let aksesAkhir = 'user';
async function unduhLangsung(x, b) {
  b.disabled = true; kabari('Menyiapkan ' + x.berkas.nama + '…');
  try { unduh(await ambilBerkas(x.berkas.id, p => kabari('Menyiapkan ' + x.berkas.nama + '… ' + Math.round(p * 100) + '%'))); kabari(x.berkas.nama + ' diunduh.'); } catch (e) { gagalApi(e); }
  b.disabled = false;
}
let menuKini = null, isiKini = [], suntingMenu = null;
function aturMenu(m, kategori) {
  suntingMenu = m; $('jmenu').textContent = m ? 'Atur menu' : 'Tambah menu'; $('nkat').replaceChildren(...KATEGORI.map(k => new Option(k.nama, k.id))); $('nkat').value = m?.kategori || kategori;
  $('nnama').value = m?.nama || ''; $('nket').value = m?.ket || ''; $('ntipe').value = m?.tipe || 'dokumen'; $('nkolom').value = m?.kolom.join(', ') || ''; $('nlihat').value = m?.lihat || 'semua'; $('ntambah').value = m?.tambah || 'semua';
  $('ntautan').textContent = ''; $('nkunci').value = ''; $('hkunci').textContent = 'Dari sistemnya, supaya akun yang diizinkan bisa mengisi data lewat web.'; $('nhapus').hidden = !m; $('enmenu').textContent = ''; $('fmenu').querySelector('.utama').disabled = m?.tipe === 'sistem';
  if (m?.tipe === 'sistem') api('sistemBuka', { id: m.id, atur: true }).then(r => { if (suntingMenu !== m) return; if (r.adaKunci) $('hkunci').textContent = 'Sudah terisi. Kosongkan jika tidak diganti.'; $('ntautan').textContent = ''; r.tautan.forEach(x => barisLink(x.n, x.u)); $('fmenu').querySelector('.utama').disabled = false; }, e => gagalApi(e, 'enmenu'));
  $('ntipe').onchange(); $('dmenu').showModal();
}
$('ntipe').onchange = e => {
  const t = $('ntipe').value, s = t === 'sistem';
  $('lkolom').hidden = t !== 'tabel'; $('nkolom').required = t === 'tabel'; $('ltautan').hidden = !s; $('ltambah').hidden = s;
  if (e && s) $('nlihat').value = 'admin';
  if (s && !$('ntautan').children.length) { barisLink('Dashboard'); barisLink('Monitor'); }
  $('nlihat').onchange();
};
$('nlihat').onchange = () => { $('hlihat').textContent = $('ntipe').value !== 'sistem' ? '' : $('nlihat').value === 'semua' ? 'Semua akun yang login bisa melihat. Akses tiap akun bisa diubah di Kelola akun.' : 'Akun tertentu tetap bisa diberi akses di Kelola akun.'; };
function barisLink(n = '', u = '') {
  const w = $('ntautan'), b = el('div', '', 'blink'), a = el('input'), c = el('input'); if (w.children.length >= 6) return;
  a.value = n; a.maxLength = 30; a.placeholder = 'Nama tombol'; a.setAttribute('aria-label', 'Nama tombol'); c.value = u; c.type = 'url'; c.spellcheck = false; c.placeholder = 'https://script.google.com/…/exec?k=…'; c.setAttribute('aria-label', 'Link untuk tombol ini'); a.autocomplete = c.autocomplete = 'off';
  b.append(a, c, tombolIkon('sampah', 'Hapus tombol ini', () => b.remove())); w.append(b); $('ntambahlink').hidden = w.children.length >= 6;
}
$('ntambahlink').onclick = () => { barisLink(); $('ntautan').lastChild.firstChild.focus(); };
const daftarLink = () => [...$('ntautan').children].map(b => { const [n, u] = b.querySelectorAll('input'); return { n: n.value.trim(), u: u.value.trim() }; }).filter(x => x.u);
/** Link LMS (…/exec?tampilan=lms&k=…) dibuka dengan halaman alat/lms di website ini. Link lain dibuka apa adanya. */
const alamatSistem = u => /^https:\/\/script\.google\.com\/[^?]+\/exec\?tampilan=lms&/.test(u) ? 'alat/lms/index.html?v=2#' + encodeURIComponent(u) : u;
/** Menampilkan sistem lain (web app Google) di dalam halaman, satu tombol per link. Alamatnya baru diminta saat menunya dibuka. */
async function bukaSistem(m) {
  const w = bingkai[m.id] = el('div', '', 'sistem'), b = el('div', '', 'kepsis'), pilih = el('div', '', 'pilih'), aksi = el('div', '', 'baris'), isi = el('div', '', 'wadah'), ket = el('p', 'Membuka sistem…', 'info');
  b.append(el('h2', m.nama), pilih, aksi); isi.append(ket); w.append(b, isi); $('ruang').append(w);
  if (adm()) aksi.append(tombolIkon('pensil', 'Atur menu', () => aturMenu(menuku.find(x => x.id === m.id) || m)));
  try {
    const { tautan } = await api('sistemBuka', { id: m.id }); if (!w.isConnected) return; tautan.forEach(t => { t.u = alamatSistem(t.u); });
    const layar = {}, baru = el('a', '', 'tb ikn'); let kini = 0;
    const tampil = i => {
      kini = i; baru.href = tautan[i].u;
      if (!layar[i]) { const f = layar[i] = el('iframe'); f.title = m.nama + ', ' + tautan[i].n; f.referrerPolicy = 'no-referrer'; f.allowFullscreen = true; f.src = tautan[i].u; isi.append(f); }
      for (const k in layar) layar[k].hidden = +k !== i;
      [...pilih.children].forEach((x, k) => x.setAttribute('aria-pressed', k === i));
    };
    tautan.forEach((t, i) => { const x = el('button', t.n); x.type = 'button'; x.onclick = () => tampil(i); pilih.append(x); }); pilih.hidden = tautan.length < 2;
    baru.target = '_blank'; baru.rel = 'noopener noreferrer'; baru.title = 'Buka di tab baru'; baru.setAttribute('aria-label', baru.title); baru.append(ik('link'));
    aksi.prepend(tombolIkon('ulang', 'Muat ulang', () => { const u = tautan[kini].u; if (u.startsWith('alat/')) layar[kini].contentWindow.location.reload(); else layar[kini].src = u; }), baru);
    if (isi.requestFullscreen) aksi.prepend(tombolIkon('penuh', 'Layar penuh', () => isi.requestFullscreen().catch(() => {})));
    tampil(0);
  } catch (e) { if (e.kode === 'SESI') return layarMasuk(e.message); ket.textContent = e.message; ket.className = 'salah'; }
}
function tutupSistem(id) { bingkai[id]?.remove(); delete bingkai[id]; }
function terimaMenu(m) { menuku = m; SESI.tulis({ ...SESI.baca(), menu: m }); }
$('fmenu').onsubmit = e => {
  e.preventDefault();
  proses(e.target, 'enmenu', async () => {
    const r = await api('menuSimpan', { id: suntingMenu?.id, kategori: $('nkat').value, nama: $('nnama').value, ket: $('nket').value, tipe: $('ntipe').value, kolom: $('nkolom').value.split(','), lihat: $('nlihat').value, tambah: $('ntambah').value, tautan: $('ntipe').value === 'sistem' ? daftarLink() : [], kunci: $('nkunci').value.trim() });
    tutupSistem(r.id); terimaMenu(r.menu); $('dmenu').close(); if (location.hash !== '#' + r.id) history.pushState(null, '', '#' + r.id); layarUtama(saya); kabari(suntingMenu ? 'Menu disimpan.' : 'Menu dibuat.');
  });
};
$('nhapus').onclick = async () => {
  const m = suntingMenu; if (!await yakin('Hapus menu ' + m.nama + '?', 'Menu hanya bisa dihapus kalau sudah kosong.')) return;
  proses($('fmenu'), 'enmenu', async () => { terimaMenu((await api('menuHapus', { id: m.id })).menu); tutupSistem(m.id); $('dmenu').close(); history.pushState(null, '', '#beranda'); layarUtama(saya); kabari('Menu dihapus.'); });
};
$('matur').onclick = () => aturMenu(menuKini);
async function bukaMenu(m) {
  const sama = menuKini?.id === m.id; menuKini = m; $('mjudul').textContent = m.nama; $('mket').textContent = m.ket; $('matur').hidden = !adm(); $('mtambah').hidden = !m.boleh; $('emenu').textContent = '';
  const nama = m.tipe === 'tabel' ? 'Tambah data' : 'Upload dokumen'; $('mtambah').replaceChildren(ik('plus'), el('span', nama));
  if (!sama) { isiKini = []; $('mcari').value = ''; $('misi').replaceChildren(el('p', 'Memuat…', 'info')); }
  try { const r = await api('isiDaftar', { menu: m.id }); if (menuKini?.id !== m.id) return; isiKini = r; gambarIsi(); } catch (e) { if (menuKini?.id === m.id) { $('misi').textContent = ''; gagalApi(e, 'emenu'); } }
}
$('mcari').oninput = () => gambarIsi();
function aksiIsi(x) { const b = []; if (x.milik && menuKini.boleh) b.push(tombolIkon('pensil', 'Ubah ' + x.judul, () => formIsi(x))); if (x.hapus) b.push(tombolIkon('sampah', 'Hapus ' + x.judul, () => hapusIsi(x))); return b; }
function gambarIsi() {
  const m = menuKini, q = $('mcari').value.trim().toLowerCase(), w = $('misi');
  const daftar = isiKini.filter(x => [x.judul, x.oleh, x.data.ket, x.berkas?.nama, ...(x.data.sel || [])].join(' ').toLowerCase().includes(q)).sort((a, b) => a.judul.localeCompare(b.judul, 'id', { numeric: true }));
  if (!daftar.length) { const h = el('div', '', 'hampa'); h.append(el('h3', q ? 'Tidak ada yang cocok' : 'Masih kosong'), el('p', q ? 'Coba kata lain.' : m.boleh ? 'Tekan tombol + di kanan atas untuk menambah isi pertama.' : 'Isinya akan muncul di sini.')); return w.replaceChildren(h); }
  if (m.tipe === 'tabel') {
    const g = el('div', '', 'gulir'), t = el('table'), h = el('tr'), b = el('tbody'), th = el('thead');
    m.kolom.forEach(k => h.append(el('th', k))); h.append(el('th', 'Ditambahkan oleh'), el('th')); th.append(h);
    for (const x of daftar) { const r = el('tr'), a = el('td'); m.kolom.forEach((k, i) => r.append(el('td', x.data.sel[i] || ''))); a.append(...aksiIsi(x)); r.append(el('td', x.oleh), a); b.append(r); }
    t.append(th, b); g.append(t); return w.replaceChildren(g);
  }
  w.replaceChildren(...daftar.map(x => {
    const r = el('div', '', 'dok'), t = el('div'), b = el('div', '', 'baris'), buka = el(x.berkas ? 'button' : 'a', 'Buka', 'tb');
    t.append(el('h3', x.judul)); if (x.data.ket) t.append(el('p', x.data.ket));
    t.append(el('p', [x.oleh, tgl(x.diubah || x.dibuat), x.berkas && besar(x.berkas.ukuran), saya !== TAMU && AKSES[x.akses]].filter(Boolean).join(', '), 'info'));
    if (x.berkas) { buka.onclick = () => lihatBerkas(x.berkas.id, x.berkas.nama); b.append(buka); }
    if (x.data.tautan) { const a = x.berkas ? el('a', 'Link', 'tb') : buka; if (/^https:\/\//.test(x.data.tautan)) a.href = x.data.tautan; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.style.cssText = 'display:inline-flex;align-items:center;text-decoration:none'; b.append(a); }
    if (x.berkas) b.append(tombolIkon('unduh', 'Unduh ' + x.judul, e => unduhLangsung(x, e.currentTarget)));
    b.append(...aksiIsi(x)); r.append(el('i', x.berkas ? ext(x.berkas.nama).toUpperCase() : 'LINK'), t, b); return r;
  }));
}
// Selama mengunggah, jendela tidak bisa ditutup dan browser mengingatkan sebelum halaman ditinggalkan.
let mengunggah = false;
function tahan(v) { mengunggah = v; $('disi').querySelector('[data-tutup]').disabled = v; }
$('disi').oncancel = e => { if (mengunggah) e.preventDefault(); };
addEventListener('beforeunload', e => { if (mengunggah) e.preventDefault(); });
let suntingIsi = null, pilihan = [];
$('mtambah').onclick = () => formIsi(null);
function formIsi(x) {
  const m = menuKini, w = $('iisi'), isian = (id, nama, nilai, atr = {}) => { const l = el('label', nama), i = el(atr.panjang ? 'textarea' : 'input'); i.id = id; i.value = nilai || ''; i.autocomplete = 'off'; if (atr.panjang) i.rows = 3; Object.assign(i, atr); l.append(i); return l; };
  suntingIsi = x; pilihan = []; $('eisi').textContent = ''; $('jisi').textContent = (x ? 'Ubah' : m.tipe === 'tabel' ? 'Tambah data' : 'Upload dokumen') + ' ' + (m.tipe === 'tabel' && !x ? 'ke ' : x ? 'di ' : 'ke ') + m.nama; w.textContent = '';
  if (m.tipe === 'tabel') w.append(...m.kolom.map((k, i) => isian('kol' + i, k, x?.data.sel[i], { maxLength: 500 })));
  else {
    const z = el('label', '', 'jatuh'), s = el('span'), i = el('input'); i.type = 'file'; i.id = 'fberkas'; i.accept = EKSTENSI; i.multiple = !x;
    const pilih = f => { pilihan = [...f].slice(0, x ? 1 : 20); const banyak = pilihan.length > 1; s.textContent = pilihan.length ? banyak ? pilihan.length + ' file dipilih' : pilihan[0].name + ' (' + besar(pilihan[0].size) + ')' : x?.berkas ? 'Ganti file: ' + x.berkas.nama : 'Pilih atau seret file ke sini'; $('ljudul').hidden = $('llink').hidden = banyak; if (pilihan.length === 1 && !$('djudul').value) $('djudul').value = pilihan[0].name.replace(/\.[^.]*$/, ''); };
    i.onchange = () => pilih(i.files); z.ondragover = e => { e.preventDefault(); z.classList.add('atas'); }; z.ondragleave = () => z.classList.remove('atas'); z.ondrop = e => { e.preventDefault(); z.classList.remove('atas'); pilih(e.dataTransfer.files); };
    z.append(s, el('small', 'PDF, Word, Excel, PowerPoint, atau gambar. Maksimal ' + besar(MAKS) + ' per file.'), i);
    const j = isian('djudul', 'Judul', x?.judul, { maxLength: 150 }), l = isian('dlink', 'Atau link, misalnya dari Google Drive', x?.data.tautan, { type: 'url', placeholder: 'https://' }); j.id = 'ljudul'; l.id = 'llink';
    const a = el('label', 'Siapa yang bisa membuka'), s2 = el('select'), h = el('small', '', 'info'); s2.id = 'dakses';
    s2.append(new Option('Semua orang, tanpa login', 'publik'), new Option('User dan admin', 'user'), new Option('Admin saja', 'admin')); s2.value = m.lihat === 'admin' ? 'admin' : x?.akses || aksesAkhir; s2.disabled = m.lihat === 'admin';
    s2.onchange = () => { h.textContent = s2.disabled ? 'Menu ini hanya bisa dilihat admin.' : s2.value === 'publik' ? 'Siapa pun di internet bisa membuka dan mengunduhnya. Jangan dipakai untuk data internal.' : s2.value === 'admin' && !adm() ? 'Anda sebagai pengunggah tetap bisa membukanya.' : ''; }; s2.onchange(); a.append(s2, h);
    w.append(z, j, a, isian('dket', 'Keterangan', x?.data.ket, { panjang: true, maxLength: 1000 }), l); $('dket').style.cssText = 'padding:10px 14px;border:1px solid var(--line);border-radius:4px;background:var(--bg)'; pilih([]);
  }
  $('disi').showModal();
}
$('fisi').onsubmit = e => {
  e.preventDefault(); const m = menuKini, x = suntingIsi, tombol = e.target.querySelector('.utama');
  proses(e.target, 'eisi', async () => {
    if (m.tipe === 'tabel') await api('isiSimpan', { id: x?.id, menu: m.id, data: m.kolom.map((k, i) => $('kol' + i).value) });
    else {
      const akses = $('dakses').value; if (!$('dakses').disabled) aksesAkhir = akses;
      const banyak = pilihan.length > 1, ket = $('dket').value, link = $('dlink').value.trim();
      if (!pilihan.length && !x?.berkas && !link) throw new Galat('Pilih file atau isi link.');
      if (!banyak && !$('djudul').value.trim()) throw new Galat('Judul belum diisi.');
      for (const f of pilihan) { if (f.size > MAKS) throw new Galat(f.name + ': ukuran file maksimal ' + besar(MAKS) + '.'); if (!EKSTENSI.split(',').includes('.' + ext(f.name))) throw new Galat(f.name + ': jenis file ini tidak didukung.'); }
      const antre = [...pilihan]; let n = 0;
      do {
        const f = antre[0], ke = f && `Mengunggah ${++n} dari ${n + antre.length - 1}`; if (f) { tombol.textContent = ke + '…'; tahan(true); }
        const berkas = f && await unggah(f, f.name, 'menu:' + m.id, p => { tombol.textContent = ke + ': ' + Math.round(p * 100) + '%'; });
        await api('isiSimpan', { id: x?.id, menu: m.id, judul: banyak ? f.name.replace(/\.[^.]*$/, '') : $('djudul').value, ket, tautan: banyak ? '' : link, berkas, akses });
        antre.shift(); if (banyak) pilihan = [...antre]; // kalau gagal di tengah, yang sudah masuk tidak diunggah dua kali
      } while (antre.length);
    }
    tombol.textContent = 'Memproses…'; tahan(false); $('disi').close(); kabari(x ? 'Perubahan disimpan.' : 'Berhasil ditambahkan.'); await bukaMenu(m);
  }).finally(() => { tahan(false); tombol.textContent = 'Simpan'; });
};
async function hapusIsi(x) {
  if (!await yakin('Hapus ' + x.judul + '?', x.berkas ? 'File juga dihapus dari Google Drive dan masih bisa dipulihkan dari Sampah selama 30 hari.' : 'Data ini tidak bisa dikembalikan lewat website.')) return;
  try { await api('isiHapus', { id: x.id }); isiKini = isiKini.filter(y => y !== x); gambarIsi(); kabari(x.judul + ' dihapus.'); } catch (e) { gagalApi(e, 'emenu'); }
}
function bersihKonten() {
  for (const p of simpanan.values()) p.then(f => URL.revokeObjectURL(f.url), () => {}); simpanan.clear();
  jejak = ''; $('rel').textContent = ''; pos = null; total = 0; naskah = null; menuKini = null; isiKini = []; for (const id of ['kabar', 'misi', 'h-baca', 'tblok']) $(id).textContent = ''; $('lagi').hidden = true;
}

mulai();
