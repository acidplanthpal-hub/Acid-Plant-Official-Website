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
async function unduhPotongan(id, maju, pdf, lihat) {
  const r = await ulangi(() => api('berkasAmbil', { id, pdf, lihat })), isi = [keByte(r.isi)];
  if (r.potong) { // file besar: ambil tiga potongan sekaligus
    const awal = []; for (let m = r.potong; m < r.ukuran; m += r.potong) awal.push(m);
    let n = 0, beres = 1; const semua = awal.length + 1; maju?.(beres / semua);
    await Promise.all([1, 2, 3].map(async () => { while (n < awal.length) { const i = n++; isi[i + 1] = keByte((await ulangi(() => api('berkasAmbil', { id, pdf, lihat, mulai: awal[i] }))).isi); maju?.(++beres / semua); } }));
  }
  const blob = new Blob(isi, { type: TIPE[ext(r.nama)] || 'application/octet-stream' });
  if (blob.size !== r.ukuran) throw new Galat('File tidak terunduh lengkap. Coba lagi.');
  return { nama: r.nama, blob, hidup: r.hidup, url: URL.createObjectURL(blob) };
}
/** pdf: versi tampilan PDF. lihat: hanya untuk ditampilkan, tidak untuk diunduh. */
function ambilBerkas(id, maju, pdf, lihat) {
  const k = [id, pdf || '', lihat ? 'lihat' : ''].join(':');
  if (!simpanan.has(k)) simpanan.set(k, unduhPotongan(id, maju, pdf, lihat).then(f => { if (f.hidup && !pdf) simpanan.delete(k); return f; }, e => { simpanan.delete(k); throw e; })); // file yang bisa diedit selalu diambil ulang
  return simpanan.get(k);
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
const KANTOR = /^(docx?|xlsx?|pptx?)$/; // ditampilkan sebagai PDF yang disiapkan server
async function lihatBerkas(id, nama, bolehUnduh = true) {
  const kantor = KANTOR.test(ext(nama)), t = kantor ? TIPE.pdf : TIPE[ext(nama)], d = $('dlihat'), isi = $('ilihat'), sesi = d.sesi = {}, masih = () => d.open && d.sesi === sesi; let f;
  const info = s => { if (masih()) isi.replaceChildren(el('p', s)); }, persen = p => info('Membuka file… ' + Math.round(p * 100) + '%');
  $('jlihat').textContent = nama; $('blunduh').hidden = !kantor || !bolehUnduh; $('klihat').hidden = bolehUnduh; isi.classList.toggle('kunci', !bolehUnduh); if (!d.open) d.showModal(); info('Membuka file…');
  $('blunduh').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { unduh(await ambilBerkas(id)); } catch (x) { gagalApi(x); } b.disabled = false; };
  try {
    let v = ''; if (kantor) { info('Menyiapkan tampilan dokumen. Saat pertama dibuka bisa sampai satu menit.'); v = (await api('berkasPdf', { id })).v || '1'; }
    f = await ambilBerkas(id, persen, v, !bolehUnduh);
  } catch (e) { if (kantor && e.kode !== 'SESI') return info(e.message); d.close(); return gagalApi(e); }
  if (!masih()) return;
  $('blunduh').hidden = !bolehUnduh;
  if (!t) return info('File ini dibuka dengan aplikasi di perangkat. Tekan Unduh.');
  if (t.startsWith('image/')) { const i = await muatGambar(f.url); i.alt = nama; if (masih()) isi.replaceChildren(bolehUnduh ? i : kanvas(i, 2400)); }
  else if (t === 'text/plain') isi.replaceChildren(el('pre', await f.blob.text()));
  else if (bolehUnduh && navigator.pdfViewerEnabled !== false) { const i = el('iframe'); i.title = nama; i.src = f.url; isi.replaceChildren(i); }
  else try { await tampilPdf(f.blob, isi, masih); } catch (e) { console.error(e); info(bolehUnduh ? 'PDF ini tidak bisa ditampilkan di sini. Tekan Unduh.' : 'PDF ini tidak bisa ditampilkan di browser ini.'); }
}
/** Penampil PDF milik web sendiri, tanpa tombol simpan dan cetak. Dipakai untuk dokumen terkontrol dan browser HP. */
async function tampilPdf(blob, isi, masih) {
  const dasar = new URL('alat/pdf/', document.baseURI).href, lib = await import(dasar + 'pdf.js'); lib.GlobalWorkerOptions.workerSrc = dasar + 'pdf.worker.js';
  const tugas = lib.getDocument({ data: await blob.arrayBuffer(), cMapUrl: dasar + 'cmaps/', cMapPacked: true, standardFontDataUrl: dasar + 'fonts/', isEvalSupported: false }), pdf = await tugas.promise;
  if (!masih()) return tugas.destroy(); $('dlihat').pdf = tugas;
  const w = el('div', '', 'halpdf'), satu = (await pdf.getPage(1)).getViewport({ scale: 1 }); isi.replaceChildren(w);
  // Halaman digambar saat hampir terlihat, dan dilepas saat jauh, supaya dokumen panjang tidak memberatkan HP.
  const pantau = new IntersectionObserver(l => l.forEach(async e => {
    const h = e.target; h.dekat = e.isIntersecting; if (!h.dekat) { h.replaceChildren(); h.jadi = false; return; } if (h.jadi) return; h.jadi = true;
    try {
      const p = await pdf.getPage(h.no), v0 = p.getViewport({ scale: 1 }); h.style.aspectRatio = v0.width + '/' + v0.height;
      const v = p.getViewport({ scale: Math.min(3, h.clientWidth / v0.width * Math.min(2, devicePixelRatio || 1)) }), c = el('canvas'); c.width = v.width; c.height = v.height;
      await p.render({ canvasContext: c.getContext('2d'), viewport: v }).promise; if (h.dekat) h.replaceChildren(c);
    } catch (x) { if (masih()) console.error(x); }
  }), { root: isi, rootMargin: '900px 0px' });
  for (let n = 1; n <= pdf.numPages; n++) { const h = el('div'); h.no = n; h.setAttribute('role', 'img'); h.setAttribute('aria-label', 'Halaman ' + n + ' dari ' + pdf.numPages); h.style.aspectRatio = satu.width + '/' + satu.height; w.append(h); pantau.observe(h); }
}
$('ilihat').oncontextmenu = $('ilihat').ondragstart = $('ilihat').oncopy = e => { if ($('ilihat').classList.contains('kunci')) e.preventDefault(); };
$('dlihat').onclose = () => { const d = $('dlihat'); d.pdf?.destroy(); d.pdf = d.sesi = null; $('ilihat').replaceChildren(); };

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
// ---- link dan tombol di postingan
const BENTUK = [['kotak', 'Kotak'], ['bulat', 'Membulat'], ['kapsul', 'Kapsul']], WARNA = [['#00463c', 'Hijau tua'], ['#2b8374', 'Hijau laut'], ['#f5d938', 'Kuning'], ['#1f5fa8', 'Biru'], ['#b32c18', 'Merah'], ['#26313d', 'Abu tua']];
const ARAH = { link: 'Buka link', buka: 'Buka dokumen', unduh: 'Unduh dokumen' }, NAMA_AKSES = { publik: 'Bisa dibuka semua orang, juga tanpa login.', user: 'Hanya bisa dibuka setelah login.', admin: 'Hanya bisa dibuka admin.' };
/** Tombol link versi sebelumnya disimpan sebagai paragraf [tulisan](alamat). */
const bacaBlok = b => { const t = b.t === 'p' && /^\[([^\]]+)\]\((https?:\/\/\S+)\)$/.exec(b.v.trim()); return t ? { t: 'b', a: 'link', v: t[1], u: t[2], b: 'kotak', w: WARNA[0][0] } : { ...b }; };
/** Warna tulisan yang tetap terbaca di atas warna tombol. */
const kontras = w => { const [r, g, b] = [1, 3, 5].map(i => parseInt(w.slice(i, i + 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4), L = .2126 * r + .7152 * g + .0722 * b; return 1.05 / (L + .05) >= (L + .05) / .0665 ? '#fff' : '#0d2622'; };
function gayaTombol(e, b) { e.className = 'tmbl ' + (b.b || 'kotak'); e.style.setProperty('--w', b.w || WARNA[0][0]); e.style.setProperty('--t', kontras(b.w || WARNA[0][0])); }
function riak(e, x, y) { const k = e.getBoundingClientRect(), r = el('i', '', 'riak'), d = 2 * Math.hypot(Math.max(x - k.left, k.right - x), Math.max(y - k.top, k.bottom - y)); r.style.cssText = `width:${d}px;height:${d}px;left:${x - k.left - d / 2}px;top:${y - k.top - d / 2}px`; r.onanimationend = () => r.remove(); e.append(r); }
function buatTombol(b, coba) {
  const link = b.a === 'link' && !coba, e = el(link ? 'a' : 'button'); gayaTombol(e, b); if (!link) e.type = 'button';
  e.append(el('span', b.v || ARAH[b.a]), b.a === 'unduh' ? ik('unduh') : el('b', b.a === 'link' ? '↗' : '→'));
  e.onpointerdown = x => riak(e, x.clientX, x.clientY); e.addEventListener('click', x => { if (!x.detail) { const k = e.getBoundingClientRect(); riak(e, k.left + k.width / 2, k.top + k.height / 2); } });
  if (link) { e.href = b.u; e.target = '_blank'; e.rel = 'noopener noreferrer'; e.title = b.u; }
  return e;
}
function tombolPost(b) {
  const w = el('div', '', 'tmb' + (b.l ? ' penuh' : '')), e = buatTombol(b); let ket = '';
  if (b.a === 'link') { try { ket = new URL(b.u).hostname.replace(/^www\./, ''); } catch {} }
  else if (b.tutup === 'masuk') { ket = 'Perlu login'; e.addEventListener('click', () => layarMasuk('Silakan masuk untuk membuka dokumen ini.')); }
  else if (b.tutup || !b.berkas) { ket = b.tutup === 'akses' ? 'Akun ini tidak punya akses' : 'Dokumen sudah dihapus'; e.disabled = true; }
  else { const bisa = b.bisaUnduh !== false; ket = ext(b.berkas.nama).toUpperCase() + ', ' + (bisa ? besar(b.berkas.ukuran) : 'hanya bisa dilihat'); e.title = b.berkas.nama; e.addEventListener('click', () => b.a === 'unduh' && bisa ? unduhLangsung(b, e) : lihatBerkas(b.berkas.id, b.berkas.nama, bisa)); }
  w.append(e, el('small', ket)); return w;
}
/** Tombol yang berurutan ditaruh berdampingan. */
function susunBlok(blok, buat) {
  const out = []; let baris = null;
  for (const b0 of blok) { const b = bacaBlok(b0); if (b.t !== 'b') { baris = null; out.push(buat(b)); continue; } if (!baris) out.push(baris = el('div', '', 'tmbls')); baris.append(tombolPost(b)); }
  return out;
}
const LINK_RAHASIA = /script\.google\.com\/\S*[?&](k|key|tiket)=|alat\/(lms|inventory)\/\S*#/i;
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
  const p = el('p', '', 'teksp');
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
  w.replaceChildren(...kepala(p), ...susunBlok(p.blok, b => {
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
  naskah = { id: p.id, blok: p.blok.map(bacaBlok) }; $('tjudul').value = p.judul; $('ttopik').value = p.topik; naskah.siap = true;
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
    else if (b.t === 'b') w.append(...aturTombol(b, fokus === i));
    else { const t = el('textarea'); t.rows = 1; t.value = b.v; t.maxLength = b.t === 'h' ? 200 : 8000; t.placeholder = b.t === 'h' ? 'Subjudul' : 'Tulis penjelasannya di sini'; t.setAttribute('aria-label', t.placeholder); t.oninput = () => { b.v = t.value; tinggi(t); }; w.append(t); requestAnimationFrame(() => { tinggi(t); if (fokus === i) t.focus(); }); }
    const k = (teks, nama, fn, mati) => { const x = el('button', teks); x.type = 'button'; x.title = nama; x.setAttribute('aria-label', nama); x.disabled = mati; x.hidden = mati; x.onclick = fn; n.append(x); };
    k('↑', 'Pindah ke atas', () => geser(i - 1), i === 0); k('↓', 'Pindah ke bawah', () => geser(i + 1), i === B.length - 1); k('✕', 'Hapus bagian ini', () => { B.splice(i, 1); gambarBlok(); }, false);
    w.append(n); return w;
  }));
}
/** Pengaturan satu tombol: tulisan, yang terjadi saat ditekan, bentuk, dan warna, dengan contoh yang langsung berubah. */
function aturTombol(b, fokus) {
  const contoh = el('div', '', 'contohtmb'), g = el('div', '', 'isitmb'), tujuan = el('div', '', 'penuh'), tampil = () => { contoh.replaceChildren(buatTombol(b, true)); contoh.classList.toggle('penuh', !!b.l); };
  const kolom = (label, x) => { const l = el('label', label); l.append(x); return l; }, tulisan = el('input'), aksi = el('select');
  tulisan.type = 'text'; tulisan.maxLength = 80; tulisan.value = b.v; tulisan.placeholder = ARAH[b.a]; tulisan.oninput = () => { b.v = tulisan.value; tampil(); };
  Object.entries(ARAH).forEach(([v, t]) => aksi.add(new Option(t, v))); aksi.value = b.a; aksi.onchange = () => { b.a = aksi.value; tulisan.placeholder = ARAH[b.a]; isiTujuan(); tampil(); };
  function isiTujuan() {
    if (b.a === 'link') { const u = el('input'); u.type = 'text'; u.inputMode = 'url'; u.maxLength = 2000; u.placeholder = 'https://'; u.value = b.u || ''; u.oninput = () => { b.u = u.value; }; return tujuan.replaceChildren(kolom('Alamat link', u)); }
    const ada = b.berkas || b.file, d = el('div', '', 'dokpilih'), t = el('div'), p = el('button', ada ? 'Ganti' : 'Pilih dokumen', 'tb'); p.type = 'button';
    t.append(el('b', b.tutup ? 'Dokumen sebelumnya sudah tidak ada' : ada ? b.judul || ada.nama || ada.name : 'Belum ada dokumen'), el('small', b.tutup || !ada ? 'Pilih dari dokumen yang sudah ada di web, atau unggah file baru.' : b.isi ? NAMA_AKSES[b.akses] : 'Ikut postingan ini, jadi bisa dibuka semua orang.'));
    p.onclick = async () => { const x = await pilihDokumen(); if (!x) return; for (const k of ['isi', 'id', 'file', 'berkas', 'judul', 'akses', 'tutup']) delete b[k]; Object.assign(b, x); if (!b.v) tulisan.value = b.v = (x.judul || x.file.name.replace(/\.[^.]*$/, '')).slice(0, 80); isiTujuan(); tampil(); };
    d.append(t, p); tujuan.replaceChildren(d);
  }
  const grup = (label, anak) => { const f = el('div', '', 'pilihan'); f.setAttribute('role', 'group'); f.setAttribute('aria-label', label); f.append(...anak); const w = el('div'); w.append(el('span', label, 'lbl'), f); return w; };
  const bentuk = BENTUK.map(([v, t]) => { const k = el('button', t, 'tb'); k.type = 'button'; k.onclick = () => { b.b = v; tanda(); }; k.nilai = v; return k; });
  const warna = WARNA.map(([v, t]) => { const k = el('button', '', 'warna'); k.type = 'button'; k.title = t; k.setAttribute('aria-label', t); k.style.background = v; k.onclick = () => { b.w = v; tanda(); }; k.nilai = v; return k; });
  const bebas = el('input', '', 'warna'); bebas.type = 'color'; bebas.title = 'Warna lain'; bebas.setAttribute('aria-label', 'Warna lain'); bebas.oninput = () => { b.w = bebas.value; tanda(); };
  const penuh = el('input'), lp = el('label', '', 'cek'); penuh.type = 'checkbox'; penuh.checked = !!b.l; penuh.onchange = () => { b.l = penuh.checked; tampil(); }; lp.append(penuh, 'Selebar halaman');
  function tanda() { bentuk.forEach(k => k.setAttribute('aria-pressed', k.nilai === b.b)); warna.forEach(k => k.setAttribute('aria-pressed', k.nilai === b.w)); bebas.value = b.w; bebas.classList.toggle('dipakai', !WARNA.some(([v]) => v === b.w)); tampil(); }
  g.append(kolom('Tulisan di tombol', tulisan), kolom('Saat ditekan', aksi), tujuan, grup('Bentuk', bentuk), grup('Warna', [...warna, bebas]), lp); isiTujuan(); tanda();
  if (fokus) requestAnimationFrame(() => tulisan.focus()); return [contoh, g];
}
function pilihDokumen() {
  const d = $('dpilih'), w = $('ipilih'), q = $('cpilih'); let hasil = null, daftar = [];
  const gambar = () => { const t = q.value.trim().toLowerCase(), l = daftar.filter(x => [x.judul, x.menu, x.nama].join(' ').toLowerCase().includes(t));
    w.replaceChildren(...l.map(x => { const k = el('button', '', 'dok'), s = el('div'); k.type = 'button'; s.append(el('h3', x.judul), el('p', [x.menu, besar(x.ukuran), AKSES[x.akses]].join(', '), 'info')); k.append(el('i', ext(x.nama).toUpperCase()), s); k.onclick = () => { hasil = { isi: x.isi, judul: x.judul, akses: x.akses, berkas: { nama: x.nama, ukuran: x.ukuran } }; d.close(); }; return k; }));
    if (!l.length) w.append(el('p', daftar.length ? 'Tidak ada yang cocok.' : 'Belum ada dokumen di web. Unggah file baru di bawah.', 'info')); };
  q.value = ''; q.oninput = gambar; $('epilih').textContent = ''; w.replaceChildren(el('p', 'Memuat dokumen…', 'info')); d.showModal();
  api('dokumenDaftar').then(r => { daftar = r.sort((a, b) => a.menu.localeCompare(b.menu, 'id') || a.judul.localeCompare(b.judul, 'id', { numeric: true })); if (d.open) gambar(); }, e => { w.textContent = ''; $('epilih').textContent = e.message; });
  $('fpilih').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!EKSTENSI.split(',').includes('.' + ext(f.name))) { $('epilih').textContent = 'Jenis file ini tidak didukung.'; return; } if (f.size > MAKS) { $('epilih').textContent = 'Ukuran file maksimal ' + besar(MAKS) + '.'; return; } hasil = { file: f }; d.close(); };
  return new Promise(ok => { d.onclose = () => ok(hasil); });
}
$('tjudul').oninput = e => tinggi(e.target);
$('tjudul').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
document.querySelectorAll('[data-sisip]').forEach(b => { b.onclick = () => { const t = b.dataset.sisip; naskah.blok.push(t === 'b' ? { t, v: '', a: 'link', b: 'kotak', w: WARNA[0][0] } : { t, v: '' }); gambarBlok(naskah.blok.length - 1); if (t === 'b') cekServer(); }; });
/** Kode.gs lama tidak mengenal tombol dan akan membuang pengaturannya, jadi diberi tahu sejak awal. */
let serverSiap = false;
async function cekServer() { if (serverSiap) return; try { await api('dokumenDaftar'); serverSiap = true; } catch (e) { if (/tidak dikenal/.test(e.message)) { $('etulis').textContent = 'Fitur tombol belum bisa dipakai. Admin perlu memasang Kode.gs versi baru.'; naskah.blok = naskah.blok.filter(b => b.t !== 'b'); gambarBlok(); } } }
$('tfoto').onchange = async e => {
  const f = [...e.target.files]; e.target.value = ''; $('etulis').textContent = '';
  for (const x of f) { const u = URL.createObjectURL(x); try { const c = kanvas(await muatGambar(u), 1600), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); naskah.blok.push({ t: 'f', v: '', blob, url: URL.createObjectURL(blob), nama: (x.name.replace(/\.[^.]*$/, '') || 'foto') + '.jpg' }); } catch (g) { $('etulis').textContent = g.message; } URL.revokeObjectURL(u); }
  gambarBlok();
};
$('tbatal').onclick = async () => {
  const isi = $('tjudul').value.trim() || naskah.blok.some(b => b.v || b.u || b.isi || b.file || b.t === 'f'), id = naskah.id;
  if (isi && !await yakin(id ? 'Batalkan perubahan?' : 'Buang tulisan ini?', 'Yang belum disimpan akan hilang.', id ? 'Batalkan' : 'Buang')) return;
  naskah = null; location.hash = id ? 'post-' + id : 'beranda';
};
$('h-tulis').onsubmit = e => {
  e.preventDefault();
  proses(e.target, 'etulis', async () => {
    const n = naskah, foto = n.blok.filter(b => b.t === 'f'); let i = 0;
    const kirim = n.blok.map(b => {
      if (b.t !== 'b') { if (b.t !== 'f' && LINK_RAHASIA.test(b.v)) throw new Galat('Ada link sistem yang berisi kunci di tulisan ini. Hapus dulu, lalu arahkan pembaca ke menunya saja.'); return { t: b.t, v: b.v }; }
      const x = { t: 'b', v: b.v.trim() || ARAH[b.a], a: b.a, b: b.b, w: b.w, l: !!b.l };
      if (b.a === 'link') x.u = rapiLink(b.u); else if (b.isi) { if (b.tutup) throw new Galat(`Dokumen di tombol "${x.v}" sudah tidak ada. Pilih dokumen lain.`); x.isi = b.isi; } else if (!b.id && !b.file) throw new Galat(`Pilih dokumen untuk tombol "${x.v}".`);
      return x;
    });
    if (!kirim.some(b => b.t === 'f' || b.v.trim())) throw new Galat('Tulis isinya dulu.');
    for (const b of n.blok) if (b.t === 'b' && b.a !== 'link' && !b.isi && !b.id) { const m = p => { $('tkirim').textContent = `Mengunggah ${b.file.name}… ${Math.round(p * 100)}%`; }; m(0); b.id = await unggah(b.file, b.file.name, 'post', m); }
    for (const b of foto) { i++; if (!b.id) { $('tkirim').textContent = `Mengunggah foto ${i} dari ${foto.length}…`; b.id = await unggah(b.blob, b.nama, 'post'); } }
    $('tkirim').textContent = 'Memproses…';
    const awal = foto[0] && (foto[0].url || (await ambilBerkas(foto[0].id)).url);
    const r = await api('postSimpan', { id: n.id, judul: $('tjudul').value, topik: $('ttopik').value, blok: kirim.map((x, k) => ({ ...x, id: x.isi || x.a === 'link' ? undefined : n.blok[k].id })), sampul: awal ? await buatSampul(awal) : '' });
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
let folderKini = '', menuKini = null, isiKini = [], suntingMenu = null;
function aturMenu(m, kategori) {
  suntingMenu = m; $('jmenu').textContent = m ? 'Atur menu' : 'Tambah menu'; $('nkat').replaceChildren(...KATEGORI.map(k => new Option(k.nama, k.id))); $('nkat').value = m?.kategori || kategori;
  $('nunit').replaceChildren(new Option(UNIT.map(u => u.nama).join(' dan '), ''), ...UNIT.map(u => new Option('Hanya ' + u.nama, u.id))); $('nunit').value = m ? m.unit || '' : unit;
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
$('nlihat').onchange = () => { $('hlihat').textContent = $('ntipe').value === 'dokumen' && $('nlihat').value === 'semua' ? 'Tanpa login, menu ini baru terlihat setelah berisi minimal satu dokumen dengan akses "Semua orang, tanpa login".' : $('ntipe').value !== 'sistem' ? '' : $('nlihat').value === 'semua' ? 'Semua akun yang login bisa melihat. Akses tiap akun bisa diubah di Setting > Kelola akun.' : 'Akun tertentu tetap bisa diberi akses di Setting > Kelola akun.'; };
function barisLink(n = '', u = '') {
  const w = $('ntautan'), b = el('div', '', 'blink'), a = el('input'), c = el('input'); if (w.children.length >= 6) return;
  a.value = n; a.maxLength = 30; a.placeholder = 'Nama tombol'; a.setAttribute('aria-label', 'Nama tombol'); c.value = u; c.type = 'url'; c.spellcheck = false; c.placeholder = 'https://script.google.com/…/exec?k=…'; c.setAttribute('aria-label', 'Link untuk tombol ini'); a.autocomplete = c.autocomplete = 'off';
  b.append(a, c, tombolIkon('sampah', 'Hapus tombol ini', () => b.remove())); w.append(b); $('ntambahlink').hidden = w.children.length >= 6;
}
$('ntambahlink').onclick = () => { barisLink(); $('ntautan').lastChild.firstChild.focus(); };
const daftarLink = () => [...$('ntautan').children].map(b => { const [n, u] = b.querySelectorAll('input'); return { n: n.value.trim(), u: u.value.trim() }; }).filter(x => x.u);
/** Link LMS (…/exec?tampilan=lms&k=…) dibuka dengan halaman alat/lms di website ini. Link lain dibuka apa adanya. */
/** Dashboard HTML milik website untuk sistem yang link-nya memuat ?tampilan=… */
const DASBOR = { lms: 'alat/lms/index.html?v=4#', inventory: 'alat/inventory/index.html?v=4#', roster: 'alat/roster/index.html?v=7#' };
const alamatSistem = u => { const t = /^https:\/\/script\.google\.com\/[^?]+\/exec\?tampilan=(lms|inventory|roster)&/.exec(u); return t ? DASBOR[t[1]] + encodeURIComponent(u) : u; };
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
/** Tombol di dalam Roster yang membuka LMS. Menu LMS dikenali dari link-nya, jadi namanya boleh apa saja. */
addEventListener('message', async e => {
  if (e.origin !== location.origin || e.data?.bukaSistem !== 'lms') return; const asal = [...document.querySelectorAll('#ruang iframe')].find(f => f.contentWindow === e.source); if (!asal) return;
  const jawab = pesan => e.source.postMessage({ bukaSistem: 'gagal', pesan }, location.origin), calon = menuku.filter(m => m.tipe === 'sistem').sort((a, b) => /lms|leave|cuti/i.test(b.nama) - /lms|leave|cuti/i.test(a.nama));
  for (const m of calon) {
    try { const { tautan } = await api('sistemBuka', { id: m.id }); if (tautan.some(t => /[?&]tampilan=lms(&|$)/.test(t.u))) { location.hash = '#' + m.id; return; } } catch (x) { if (x.kode === 'SESI') return layarMasuk(x.message); }
  }
  jawab('Menu Leave Management System tidak ditemukan, atau akun ini belum diberi akses.');
});
function tutupSistem(id) { bingkai[id]?.remove(); delete bingkai[id]; }
function terimaMenu(m) { menuku = m; SESI.tulis({ ...SESI.baca(), menu: m }); }
$('fmenu').onsubmit = e => {
  e.preventDefault();
  proses(e.target, 'enmenu', async () => {
    const r = await api('menuSimpan', { id: suntingMenu?.id, kategori: $('nkat').value, unit: $('nunit').value, nama: $('nnama').value, ket: $('nket').value, tipe: $('ntipe').value, kolom: $('nkolom').value.split(','), lihat: $('nlihat').value, tambah: $('ntambah').value, tautan: $('ntipe').value === 'sistem' ? daftarLink() : [], kunci: $('nkunci').value.trim() });
    tutupSistem(r.id); terimaMenu(r.menu); $('dmenu').close(); if (location.hash !== '#' + r.id) history.pushState(null, '', '#' + r.id); layarUtama(saya); kabari(suntingMenu ? 'Menu disimpan.' : 'Menu dibuat.');
  });
};
$('nhapus').onclick = async () => {
  const m = suntingMenu; if (!await yakin('Hapus menu ' + m.nama + '?', 'Menu hanya bisa dihapus kalau sudah kosong.')) return;
  proses($('fmenu'), 'enmenu', async () => { terimaMenu((await api('menuHapus', { id: m.id })).menu); tutupSistem(m.id); $('dmenu').close(); history.pushState(null, '', '#beranda'); layarUtama(saya); kabari('Menu dihapus.'); });
};
$('matur').onclick = () => aturMenu(menuKini);
async function bukaMenu(m, folder = '') {
  const sama = menuKini?.id === m.id; menuKini = m; if (folder !== folderKini || !sama) $('mcari').value = ''; folderKini = folder; $('mfolder').hidden = !m.boleh || m.tipe !== 'dokumen'; if (sama) gambarIsi(); $('mjudul').textContent = m.nama; $('mket').textContent = m.ket; $('matur').hidden = !adm(); $('mtambah').hidden = !m.boleh; $('emenu').textContent = '';
  const nama = m.tipe === 'tabel' ? 'Tambah data' : 'Upload dokumen'; $('mtambah').replaceChildren(ik('plus'), el('span', nama));
  if (!sama) { isiKini = []; $('mcari').value = ''; $('misi').replaceChildren(el('p', 'Memuat…', 'info')); }
  try { const r = await api('isiDaftar', { menu: m.id }); if (menuKini?.id !== m.id) return; isiKini = r; gambarIsi(); } catch (e) { if (menuKini?.id === m.id) { $('misi').textContent = ''; gagalApi(e, 'emenu'); } }
}
$('mcari').oninput = () => gambarIsi();
function aksiIsi(x) { const b = []; if (x.milik && menuKini.boleh) b.push(tombolIkon(menuKini.tipe === 'tabel' ? 'pensil' : 'atur', 'Ubah ' + x.judul, () => formIsi(x))); else if (x.pindah) b.push(tombolIkon('folder', 'Pindahkan ' + x.judul, () => pindahIsi(x))); if (x.hapus) b.push(tombolIkon('sampah', 'Hapus ' + x.judul, () => hapusIsi(x))); return b; }
const folderIsi = id => isiKini.find(x => x.folder && x.id === id), alamatFolder = id => '#' + menuKini.id + (id ? '/' + id : '');
/** Urutan folder dari paling luar sampai folder ini. */
function jalur(id) { const j = []; let f; while (id && j.length < 30 && (f = folderIsi(id))) { j.unshift(f); id = f.induk; } return j; }
const bisaDiedit = nama => /^(txt|csv|docx|xlsx|pptx)$/.test(ext(nama));
function kartuFolder(f) {
  const r = el('article', '', 'map'), a = el('a'), t = el('span'), n = isiKini.filter(x => x.induk === f.id).length; a.href = alamatFolder(f.id); t.append(el('b', f.judul), el('small', n ? n + ' isi' : 'Kosong', 'info')); a.append(ik('folder'), t); r.append(a);
  if (f.kelola) r.append(tombolIkon('pensil', 'Ganti nama folder ' + f.judul, () => formFolder(f)), tombolIkon('sampah', 'Hapus folder ' + f.judul, () => hapusFolder(f))); return r;
}
function gambarIsi() {
  const m = menuKini, q = $('mcari').value.trim().toLowerCase(), w = $('misi');
  const cocok = isiKini.filter(x => [x.judul, x.oleh, x.data?.ket, x.berkas?.nama, ...(x.data?.sel || [])].join(' ').toLowerCase().includes(q)).sort((a, b) => a.judul.localeCompare(b.judul, 'id', { numeric: true }));
  if (folderKini && !folderIsi(folderKini)) folderKini = '';
  // Pencarian mencakup semua folder. Tanpa pencarian, yang tampil hanya isi folder yang sedang dibuka.
  const disini = q ? cocok : cocok.filter(x => (folderIsi(x.induk) ? x.induk : '') === folderKini), map = disini.filter(x => x.folder), daftar = disini.filter(x => !x.folder);
  const j = jalur(folderKini); $('mjalur').hidden = !j.length; $('mjalur').replaceChildren(...[{ id: '', judul: m.nama }, ...j].map((f, i) => { if (i === j.length) { const s = el('b', f.judul); s.setAttribute('aria-current', 'page'); return s; } const a = el('a', f.judul); a.href = alamatFolder(f.id); return a; }));
  if (!disini.length) { const h = el('div', '', 'hampa'); h.append(el('h3', q ? 'Tidak ada yang cocok' : folderKini ? 'Folder ini masih kosong' : 'Masih kosong'), el('p', q ? 'Coba kata lain.' : m.boleh ? 'Tekan tombol + di kanan atas untuk menambah isi pertama.' : 'Isinya akan muncul di sini.')); return w.replaceChildren(h); }
  if (m.tipe === 'tabel') {
    const g = el('div', '', 'gulir'), t = el('table'), h = el('tr'), b = el('tbody'), th = el('thead');
    m.kolom.forEach(k => h.append(el('th', k))); h.append(el('th', 'Ditambahkan oleh'), el('th')); th.append(h);
    for (const x of daftar) { const r = el('tr'), a = el('td'); m.kolom.forEach((k, i) => r.append(el('td', x.data.sel[i] || ''))); a.append(...aksiIsi(x)); r.append(el('td', x.oleh), a); b.append(r); }
    t.append(th, b); g.append(t); return w.replaceChildren(g);
  }
  const peta = el('div', '', 'peta'); peta.append(...map.map(kartuFolder)); const g = el('div', '', 'petak'); g.append(...daftar.map((x, i) => {
    const r = el('article', '', 'lembar'), t = el('div'), b = el('div', '', 'baris'), link = /^https:\/\//.test(x.data.tautan || '') ? x.data.tautan : '';
    const f = el(x.berkas ? 'button' : 'a', '', 'layar'), jenis = x.berkas ? ext(x.berkas.nama).toUpperCase() : 'LINK'; r.style.setProperty('--i', Math.min(i, 12));
    const kaitkan = e => { if (x.berkas) { e.type = 'button'; e.onclick = () => lihatBerkas(x.berkas.id, x.berkas.nama, x.unduh !== false); } else if (link) { e.href = link; e.target = '_blank'; e.rel = 'noopener noreferrer'; } return e; };
    kaitkan(f).setAttribute('aria-label', 'Buka ' + x.judul); f.append(el('b', jenis)); if (x.berkas) pasangSampul(f, x.berkas, jenis);
    t.append(el('h3', x.judul)); if (x.data.ket) t.append(el('p', x.data.ket));
    t.append(el('small', [x.oleh, tgl(x.diubah || x.dibuat), x.berkas && besar(x.berkas.ukuran).replace(' ', '\u00a0'), saya !== TAMU && AKSES[x.akses]].filter(Boolean).join(', '), 'info'));
    if (x.data.pengubah) t.append(el('small', 'Diedit oleh ' + x.data.pengubah, 'info')); if (q && x.induk && jalur(x.induk).length) t.append(el('small', 'Di folder ' + jalur(x.induk).map(f => f.judul).join(' / '), 'info'));
    if (x.berkas && x.unduh === false) t.append(el('small', 'Hanya bisa dilihat', 'info tanda')); else if (x.berkas && saya !== TAMU && (x.data.unduh || 'semua') !== 'semua') t.append(el('small', x.data.unduh === 'user' ? 'Viewers hanya bisa melihat' : 'Unduh dan edit dibatasi', 'info tanda'));
    b.append(kaitkan(el(x.berkas ? 'button' : 'a', 'Buka', 'tb')));
    if (x.berkas && link) { const a = el('a', 'Link', 'tb'); a.href = link; a.target = '_blank'; a.rel = 'noopener noreferrer'; b.append(a); }
    if (x.edit) { const e = el('button', 'Edit', 'tb'); e.type = 'button'; e.setAttribute('aria-label', 'Edit ' + x.judul); e.onclick = () => bukaEdit(x); b.append(e); }
    if (x.berkas && x.unduh !== false) b.append(tombolIkon('unduh', 'Unduh ' + x.judul, e => unduhLangsung(x, e.currentTarget)));
    const pojok = el('div', '', 'pojok'); pojok.append(...aksiIsi(x)); r.append(f, t, b, pojok); return r;
  })); w.replaceChildren(...[map.length && peta, daftar.length && g].filter(Boolean));
}
// ---- folder
let suntingFolder = null;
function formFolder(f) { suntingFolder = f; $('jfolder').textContent = f ? 'Ganti nama folder' : folderKini ? 'Folder baru di ' + folderIsi(folderKini).judul : 'Folder baru'; $('ffnama').value = f?.judul || ''; $('efolder').textContent = ''; $('dfolder').showModal(); }
$('mfolder').onclick = () => formFolder(null);
$('ffolder').onsubmit = e => { e.preventDefault(); proses(e.target, 'efolder', async () => { await api('folderSimpan', { id: suntingFolder?.id, menu: menuKini.id, nama: $('ffnama').value, induk: folderKini }); $('dfolder').close(); kabari(suntingFolder ? 'Nama folder diganti.' : 'Folder dibuat.'); await bukaMenu(menuKini, folderKini); }); };
async function hapusFolder(f) {
  if (!await yakin('Hapus folder ' + f.judul + '?', 'Dokumen di dalamnya tidak ikut terhapus. Isinya pindah ke luar folder ini.')) return;
  try { await api('folderHapus', { id: f.id, menu: menuKini.id }); kabari('Folder dihapus.'); await bukaMenu(menuKini, folderKini); } catch (e) { gagalApi(e, 'emenu'); }
}
function pilihanFolder(nilai) {
  const s = el('select'); s.add(new Option('Tanpa folder', '')); isiKini.filter(x => x.folder).map(f => [jalur(f.id).map(j => j.judul).join(' / '), f.id]).sort((a, b) => a[0].localeCompare(b[0], 'id', { numeric: true })).forEach(([n, id]) => s.add(new Option(n, id)));
  s.value = nilai || ''; if (s.selectedIndex < 0) s.value = ''; return s;
}
let dipindah = null;
function pindahIsi(x) { dipindah = x; $('jpindah').textContent = 'Pindahkan ' + x.judul; const s = pilihanFolder(x.induk); s.id = 'spindah'; $('spindah').replaceWith(s); $('epindah').textContent = ''; $('dpindah').showModal(); }
$('fpindah').onsubmit = e => { e.preventDefault(); proses(e.target, 'epindah', async () => { await api('isiPindah', { id: dipindah.id, induk: $('spindah').value }); $('dpindah').close(); kabari('Dokumen dipindahkan.'); await bukaMenu(menuKini, folderKini); }); };

// ---- edit: TXT dan CSV di web, Word, Excel, dan PowerPoint di editor Google
let dieditGoogle = null, teksKini = null;
function bukaEdit(x) { return /^(txt|csv)$/.test(ext(x.berkas.nama)) ? editTeks(x) : editGoogle(x); }
async function editGoogle(x) {
  if (!saya.email) return mintaEmail(x);
  const w = window.open('', '_blank'); if (!w) return kabari('Browser memblokir tab baru. Izinkan pop-up untuk web ini, lalu tekan Edit lagi.'); // dibuka sekarang, supaya tidak diblokir browser
  w.opener = null; w.document.title = 'Membuka editor'; w.document.body.append('Membuka editor Google…'); kabari('Membuka editor Google…');
  try { const r = await api('berkasEdit', { id: x.berkas.id }); w.location.replace(r.url); dieditGoogle = x.berkas.id; } catch (e) { w.close(); if (e.kode === 'EMAIL') return mintaEmail(x, e.message); gagalApi(e); }
}
// Kembali dari tab editor: daftar dan gambar dokumennya diperbarui.
document.addEventListener('visibilitychange', () => { if (document.hidden || !dieditGoogle || !menuKini || $('h-menu').hidden || document.querySelector('dialog[open]')) return; sampul.delete(dieditGoogle); dieditGoogle = null; bukaMenu(menuKini, folderKini); });
let tungguEmail = null;
function mintaEmail(x, pesan = '') { tungguEmail = x; $('gemail').value = saya.email || ''; $('eemail').textContent = pesan; $('demail').showModal(); }
$('femail').onsubmit = e => { e.preventDefault(); proses(e.target, 'eemail', async () => { saya.email = (await api('emailSimpan', { email: $('gemail').value })).email; $('demail').close(); kabari('Email tersimpan. Tekan Edit sekali lagi untuk membuka ' + tungguEmail.judul + '.'); }); };
async function editTeks(x) {
  const t = $('tedit'), d = $('dedit'); teksKini = null; $('jedit').textContent = x.berkas.nama; $('eedit').textContent = ''; $('bedit').disabled = t.disabled = true; t.value = 'Membuka file…'; d.showModal();
  try {
    if (x.berkas.ukuran > 1048576) throw new Galat('File ini terlalu besar untuk diedit di web.');
    const b = new Uint8Array(await (await ambilBerkas(x.berkas.id)).blob.arrayBuffer()); let isi;
    try { isi = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b); } catch { throw new Galat('Format tulisan file ini belum didukung. Simpan dulu filenya sebagai UTF-8.'); }
    const bom = isi.startsWith('\ufeff'); if (bom) isi = isi.slice(1);
    teksKini = { x, bom, baris: isi.includes('\r\n') ? '\r\n' : '\n', sidik: [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(v => v.toString(16).padStart(2, '0')).join('') };
    t.value = isi; teksKini.awal = t.value; $('bedit').disabled = t.disabled = false; t.focus(); t.setSelectionRange(0, 0); t.scrollTop = 0;
  } catch (e) { t.value = ''; $('eedit').textContent = e.message; if (e.kode === 'SESI') { d.close(); gagalApi(e); } }
}
async function tutupTeks() { if (teksKini && $('tedit').value !== teksKini.awal && !await yakin('Tutup tanpa menyimpan?', 'Perubahan yang belum disimpan akan hilang.', 'Tutup')) return; teksKini = null; $('dedit').close(); }
$('btutupedit').onclick = tutupTeks; $('dedit').oncancel = e => { e.preventDefault(); tutupTeks(); };
$('fedit').onsubmit = e => { e.preventDefault(); if (!teksKini) return; proses(e.target, 'eedit', async () => {
  const k = teksKini, isi = (k.bom ? '\ufeff' : '') + $('tedit').value.replace(/\r?\n/g, k.baris); if (!$('tedit').value) throw new Galat('File tidak boleh kosong.');
  await api('berkasTulis', { id: k.x.berkas.id, isi: await base64(new Blob([isi])), sidik: k.sidik }); teksKini = null; sampul.delete(k.x.berkas.id); $('dedit').close(); kabari('Perubahan disimpan.'); await bukaMenu(menuKini, folderKini);
}); };
// ---- gambar sekilas dokumen: dibuat Google Drive, diminta hanya untuk kartu yang terlihat, beberapa sekaligus
const sampul = new Map(); let antreSampul = [], jedaSampul = 0;
const pantauSampul = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { pantauSampul.unobserve(e.target); mintaSampul(e.target); } }), { rootMargin: '250px' });
function pasangSampul(f, berkas, jenis) {
  f.berkas = berkas.id; f.jenis = jenis; f.coba = 0;
  if (sampul.has(berkas.id)) return isiSampul(f, sampul.get(berkas.id)); f.classList.add('tunggu'); pantauSampul.observe(f);
}
function isiSampul(f, isi) {
  f.classList.remove('tunggu'); if (!isi) return;
  const g = el('img'); g.alt = ''; g.onload = () => f.replaceChildren(g, el('span', f.jenis)); g.src = isi;
}
function mintaSampul(f) { antreSampul.push(f); clearTimeout(jedaSampul); jedaSampul = setTimeout(kirimSampul, 60); }
async function kirimSampul() {
  const semua = antreSampul.filter(f => f.isConnected), menu = menuKini?.id, akun = saya; antreSampul = [];
  for (let i = 0; i < semua.length; i += 8) (async l => {
    let r = {}; try { r = await api('sampulAmbil', { menu, ids: l.map(f => f.berkas) }); } catch { l.forEach(f => isiSampul(f, '')); return; }
    if (akun !== saya) return;
    for (const f of l) { const v = r[f.berkas]; if (v) { sampul.set(f.berkas, v); isiSampul(f, v); } else { isiSampul(f, ''); if (v === '' && f.coba++ < 2) setTimeout(() => f.isConnected && mintaSampul(f), 8000); } } // file baru: Drive butuh waktu membuat gambarnya
  })(semua.slice(i, i + 8));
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
  suntingIsi = x; pilihan = []; $('disi').classList.toggle('lebar', m.tipe !== 'tabel'); $('eisi').textContent = ''; $('jisi').textContent = (x ? 'Ubah' : m.tipe === 'tabel' ? 'Tambah data' : 'Upload dokumen') + ' ' + (m.tipe === 'tabel' && !x ? 'ke ' : x ? 'di ' : 'ke ') + m.nama; w.textContent = '';
  if (m.tipe === 'tabel') w.append(...m.kolom.map((k, i) => isian('kol' + i, k, x?.data.sel[i], { maxLength: 500 })));
  else {
    const z = el('label', '', 'jatuh'), s = el('span'), i = el('input'); i.type = 'file'; i.id = 'fberkas'; i.accept = EKSTENSI; i.multiple = !x;
    const pilih = f => { pilihan = [...f].slice(0, x ? 1 : 20); const banyak = pilihan.length > 1; s.textContent = pilihan.length ? banyak ? pilihan.length + ' file dipilih' : pilihan[0].name + ' (' + besar(pilihan[0].size) + ')' : x?.berkas ? 'Ganti file: ' + x.berkas.nama : 'Pilih atau seret file ke sini'; $('ljudul').hidden = $('llink').hidden = banyak; if (pilihan.length === 1 && !$('djudul').value) $('djudul').value = pilihan[0].name.replace(/\.[^.]*$/, ''); };
    i.onchange = () => pilih(i.files); z.ondragover = e => { e.preventDefault(); z.classList.add('atas'); }; z.ondragleave = () => z.classList.remove('atas'); z.ondrop = e => { e.preventDefault(); z.classList.remove('atas'); pilih(e.dataTransfer.files); };
    z.append(s, el('small', 'PDF, Word, Excel, PowerPoint, atau gambar. Maksimal ' + besar(MAKS) + ' per file.'), i);
    const j = isian('djudul', 'Judul', x?.judul, { maxLength: 150 }), l = isian('dlink', 'Atau link, misalnya dari Google Drive', x?.data.tautan, { type: 'url', placeholder: 'https://' }); j.id = 'ljudul'; l.id = 'llink';
    const a = el('label', 'Siapa yang bisa melihat'), s2 = el('select'), h = el('small', '', 'info'); s2.id = 'dakses';
    s2.append(new Option('Semua orang, tanpa login', 'publik'), new Option('User dan admin', 'user'), new Option('Admin saja', 'admin')); s2.value = m.lihat === 'admin' ? 'admin' : x?.akses || aksesAkhir; s2.disabled = m.lihat === 'admin';
    s2.onchange = () => { h.textContent = s2.disabled ? 'Menu ini hanya bisa dilihat admin.' : s2.value === 'publik' ? 'Siapa pun di internet bisa membukanya. Jangan dipakai untuk data internal.' : s2.value === 'admin' && !adm() ? 'Anda sebagai pengunggah tetap bisa membukanya.' : ''; }; a.append(s2, h);
    const lu = el('label', 'Siapa yang bisa mengunduh'), su = el('select'), le = el('label', 'Siapa yang bisa mengedit'), se = el('select'), he = el('small', '', 'info'), lf = el('label', 'Folder'), sf = pilihanFolder(x ? x.induk : folderKini); su.id = 'dunduh'; se.id = 'dedit2'; sf.id = 'dfolder2';
    su.append(new Option('Semua yang bisa melihat', 'semua'), new Option('User dan admin. Viewers hanya melihat', 'user'), new Option('Hanya pengunggah dan admin', 'pemilik')); su.value = x?.data.unduh || 'semua';
    se.append(new Option('User dan admin', 'user'), new Option('Hanya pengunggah dan admin', 'pemilik')); se.value = x?.data.edit || 'user';
    su.onchange = () => { if (su.value === 'pemilik') se.value = 'pemilik'; se.disabled = su.value === 'pemilik'; he.textContent = se.disabled ? 'Ikut dibatasi, karena editor bisa dipakai untuk mengunduh.' : 'Viewers tidak pernah bisa mengedit.'; }; s2.onchange(); su.onchange(); lu.append(su); le.append(se, he); lf.append(sf);
    w.append(z, j, lf, a, lu, le, isian('dket', 'Keterangan', x?.data.ket, { panjang: true, maxLength: 1000 }), l); $('dket').style.cssText = 'padding:10px 14px;border:1px solid var(--line);border-radius:4px;background:var(--bg)'; pilih([]);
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
        await api('isiSimpan', { id: x?.id, menu: m.id, judul: banyak ? f.name.replace(/\.[^.]*$/, '') : $('djudul').value, ket, tautan: banyak ? '' : link, berkas, akses, unduh: $('dunduh').value, edit: $('dedit2').value, induk: $('dfolder2').value });
        antre.shift(); if (banyak) pilihan = [...antre]; // kalau gagal di tengah, yang sudah masuk tidak diunggah dua kali
      } while (antre.length);
    }
    tombol.textContent = 'Memproses…'; tahan(false); $('disi').close(); kabari(x ? 'Perubahan disimpan.' : 'Berhasil ditambahkan.'); await bukaMenu(m, folderKini);
  }).finally(() => { tahan(false); tombol.textContent = 'Simpan'; });
};
async function hapusIsi(x) {
  if (!await yakin('Hapus ' + x.judul + '?', x.berkas ? 'File juga dihapus dari Google Drive dan masih bisa dipulihkan dari Sampah selama 30 hari.' : 'Data ini tidak bisa dikembalikan lewat website.')) return;
  try { await api('isiHapus', { id: x.id }); isiKini = isiKini.filter(y => y !== x); gambarIsi(); kabari(x.judul + ' dihapus.'); } catch (e) { gagalApi(e, 'emenu'); }
}
function bersihKonten() {
  for (const p of simpanan.values()) p.then(f => URL.revokeObjectURL(f.url), () => {}); simpanan.clear(); sampul.clear();
  jejak = ''; $('rel').textContent = ''; pos = null; total = 0; naskah = null; menuKini = null; isiKini = []; for (const id of ['kabar', 'misi', 'h-baca', 'tblok']) $(id).textContent = ''; $('lagi').hidden = true;
}

mulai();
