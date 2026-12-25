// Agenda: kalender kegiatan. Mengikuti sakelar HPAL dan ONC. Datanya di tab Agenda dan Kategori di spreadsheet website.
let agendaku = null, katAgenda = [], bulanAg = '', hariAg = '', sembunyi = new Set(), suntingAg = null, warnaAg = '';
const WARNA_KAT = ['#1a73e8', '#c62828', '#7b3fb5', '#0b7a55', '#f08c00', '#d6337c', '#00a3b4', '#8d5a2b', '#3f4fa3', '#7cb342', '#546e7a', '#e8c100', '#ff6f4f', '#26313a', '#a99ae8', '#5e1f3d', '#8bc9f0', '#808000'];
const hariIni = () => new Intl.DateTimeFormat('en-CA', { ...WIT, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const geserHari = (t, n) => { const d = new Date(t + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const geserBulan = (b, n) => { const d = new Date(b + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const selisih = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const tulisTgl = (t, o) => new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...o }).format(new Date(t + 'T00:00:00Z'));
const jamTeks = j => j.replace(':', '.'), PANJANG = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
const katDari = id => katAgenda.find(k => k.id === id) || { nama: 'Lainnya', warna: '#546e7a' };
const namaUnit = u => UNIT.find(x => x.id === u)?.nama || '';
const agendaUnit = () => (agendaku || []).filter(a => a.unit === unit), agendaTampil = () => agendaUnit().filter(a => !sembunyi.has(a.kategori));
const urutAg = (a, b) => a.mulai.localeCompare(b.mulai) || b.selesai.localeCompare(a.selesai) || a.jamMulai.localeCompare(b.jamMulai) || a.nama.localeCompare(b.nama);
const padaHari = t => agendaTampil().filter(a => a.mulai <= t && a.selesai >= t).sort((a, b) => a.jamMulai.localeCompare(b.jamMulai) || urutAg(a, b));
const warnai = (e, id) => { const w = katDari(id).warna; e.style.setProperty('--k', w); e.style.setProperty('--kt', kontras(w)); return e; };

$('agmundur').append(ik('kiri')); $('agmaju').append(ik('kanan')); $('agtambah').append(ik('plus'), el('span', 'Tambah kegiatan'));
for (let i = 0; i < 7; i++) $('aghari').append(el('span', tulisTgl(geserHari('2026-12-21', i), { weekday: 'short' }))); // 21 Des 2026 = Senin

function bersihAgenda() { agendaku = null; katAgenda = []; sembunyi.clear(); for (const i of ['agkal', 'aglist', 'agkat', 'eagenda']) $(i).textContent = ''; }
function terimaAgenda(r) { if (r.agenda) agendaku = r.agenda; katAgenda = r.kategori; }
async function bukaAgenda(id) {
  cekNotif();
  hariAg ||= hariIni(); bulanAg ||= hariAg.slice(0, 7); $('eagenda').textContent = ''; gambarAgenda();
  const siapa = saya.username;
  try { const r = await api('agendaDaftar'); if (saya.username !== siapa) return; terimaAgenda(r); if (!$('h-agenda').hidden) { gambarAgenda(); bukaDariNotif(id); } } catch (e) { gagalApi(e, 'eagenda'); }
}
/** Alamat #agenda/<id> dari notifikasi: pindah ke area dan tanggalnya, lalu tampilkan rinciannya. */
function bukaDariNotif(id) {
  if (!id) return; history.replaceState(null, '', '#agenda'); const a = agendaku.find(x => x.id === id); if (!a) return kabari('Kegiatan ini sudah dihapus dari agenda.');
  sembunyi.delete(a.kategori); if (a.unit !== unit) gantiUnit(a.unit); hariAg = a.mulai; bulanAg = hariAg.slice(0, 7); gambarAgenda(); if (!document.querySelector('dialog[open]')) rinci(a);
}
function gambarAgenda(arah = 0) { gambarKat(); gambarKalender(arah); gambarHari(); }

// Legenda warna sekaligus penyaring.
function gambarKat() {
  const semua = (teks, mati, fn) => { const b = el('button', teks, 'semua'); b.type = 'button'; b.disabled = mati; b.onclick = () => { fn(); gambarKat(); gambarKalender(); gambarHari(); }; return b; }, n = katAgenda.filter(k => sembunyi.has(k.id)).length;
  $('agkat').replaceChildren(...(katAgenda.length ? [semua('Lihat semua', !n, () => sembunyi.clear()), semua('Sembunyikan semua', n === katAgenda.length, () => katAgenda.forEach(k => sembunyi.add(k.id)))] : []), ...katAgenda.map(k => {
    const b = warnai(el('button', k.nama), k.id), n = agendaUnit().filter(a => a.kategori === k.id && a.mulai.slice(0, 7) <= bulanAg && a.selesai.slice(0, 7) >= bulanAg).length;
    b.type = 'button'; b.setAttribute('aria-pressed', !sembunyi.has(k.id)); b.title = sembunyi.has(k.id) ? 'Tampilkan ' + k.nama : 'Sembunyikan ' + k.nama; if (n) b.append(el('small', n));
    b.onclick = () => { sembunyi.has(k.id) ? sembunyi.delete(k.id) : sembunyi.add(k.id); gambarKat(); gambarKalender(); gambarHari(); $('agkat').querySelector(`[data-k="${k.id}"]`)?.focus({ preventScroll: true }); }; b.dataset.k = k.id; return b;
  }));
}
/** Membagi kegiatan satu minggu ke beberapa baris, supaya yang bertabrakan tertumpuk. */
function susunMinggu(awal) {
  const akhir = geserHari(awal, 6), baris = [], hasil = [];
  for (const a of agendaTampil().filter(a => a.mulai <= akhir && a.selesai >= awal).sort(urutAg)) {
    const dari = Math.max(0, selisih(awal, a.mulai)), sampai = Math.min(6, selisih(awal, a.selesai)); let b = baris.findIndex(x => x < dari); if (b < 0) b = baris.length; baris[b] = sampai;
    hasil.push({ a, dari, sampai, b, kiri: a.mulai < awal, kanan: a.selesai > akhir });
  }
  return { hasil, jumlah: baris.length };
}
const MUAT = 4; // baris kegiatan per minggu sebelum diringkas menjadi "+n lagi"
function gambarKalender(arah = 0) {
  const satu = bulanAg + '-01', mulai = geserHari(satu, -((new Date(satu + 'T00:00:00Z').getUTCDay() + 6) % 7)), kini = hariIni(), w = $('agkal');
  $('agbulan').textContent = tulisTgl(satu, { month: 'long', year: 'numeric' }); $('agkini').disabled = bulanAg === kini.slice(0, 7) && hariAg === kini;
  const minggu = [];
  for (let m = mulai; m.slice(0, 7) <= bulanAg; m = geserHari(m, 7)) {
    const g = el('div', '', 'minggu'), sel = el('div', '', 'sel'), pita = el('div', '', 'pita'), { hasil, jumlah } = susunMinggu(m), muat = jumlah > MUAT ? MUAT - 1 : MUAT;
    for (let i = 0; i < 7; i++) {
      const t = geserHari(m, i), b = el('button'), n = hasil.filter(x => x.dari <= i && x.sampai >= i), lebih = n.filter(x => x.b >= muat).length; b.type = 'button'; b.dataset.t = t; b.append(el('b', +t.slice(8)));
      b.className = [t.slice(0, 7) !== bulanAg && 'luar', t === kini && 'kini', i > 4 && 'libur'].filter(Boolean).join(' '); b.setAttribute('aria-pressed', t === hariAg); b.setAttribute('aria-label', tulisTgl(t, PANJANG) + ', ' + (n.length ? n.length + ' kegiatan' : 'kosong'));
      b.onclick = () => pilihHari(t, true); b.ondblclick = () => formAgenda(null, t); sel.append(b);
      if (lebih) { const l = el('span', '+' + lebih + ' lagi', 'lebih'); l.style.gridArea = `${muat + 1}/${i + 1}`; pita.append(l); }
    }
    for (const x of hasil) if (x.b < muat) {
      const p = warnai(el('button', '', 'garis' + (x.kiri ? ' kiri' : '') + (x.kanan ? ' kanan' : '')), x.a.kategori), k = katDari(x.a.kategori).nama; p.type = 'button'; p.dataset.a = x.a.id; p.style.gridArea = `${x.b + 1}/${x.dari + 1}/auto/${x.sampai + 2}`; p.style.setProperty('--i', x.b + x.dari);
      if (!x.kiri) p.append(el('small', jamTeks(x.a.jamMulai))); p.append(el('span', x.a.nama)); p.title = `${x.a.nama}\n${k}, PIC ${x.a.pic}`; p.setAttribute('aria-label', `${x.a.nama}, ${k}`); p.onclick = () => rinci(x.a);
      p.onmouseenter = p.onmouseleave = e => w.querySelectorAll('.garis').forEach(q => q.classList.toggle('sorot', e.type === 'mouseenter' && q.dataset.a === x.a.id)); pita.append(p);
    }
    g.style.setProperty('--n', Math.max(2, Math.min(jumlah, MUAT))); g.append(sel, pita); minggu.push(g);
  }
  w.replaceChildren(...minggu); w.classList.toggle('muat', !agendaku);
  if (arah && !pelan.matches) w.animate([{ transform: `translateX(${arah * 46}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function pilihHari(t, geser) {
  hariAg = t; const pindah = t.slice(0, 7) !== bulanAg;
  if (pindah) { const arah = t.slice(0, 7) > bulanAg ? 1 : -1; bulanAg = t.slice(0, 7); gambarKat(); gambarKalender(arah); }
  else { for (const b of $('agkal').querySelectorAll('.sel button')) b.setAttribute('aria-pressed', b.dataset.t === t); $('agkini').disabled = t === hariIni(); }
  gambarHari(); if (geser) { const k = $('aglist'), r = $('ruang').getBoundingClientRect(), a = k.getBoundingClientRect(), perlu = Math.min(a.bottom - r.bottom + 12, a.top - r.bottom + 270); if (perlu > 0) $('ruang').scrollBy({ top: perlu, behavior: pelan.matches ? 'instant' : 'smooth' }); }
}
function gambarHari() {
  const w = $('aglist'), d = padaHari(hariAg), k = el('div', '', 'kep'), j = el('div'), b = el('button', 'Tambah di tanggal ini', 'tb'); b.type = 'button'; b.onclick = () => formAgenda(null, hariAg);
  j.append(el('h3', tulisTgl(hariAg, PANJANG)), el('p', !agendaku ? 'Memuat agenda…' : d.length ? `${d.length} kegiatan ${namaUnit(unit)}` : katAgenda.length && katAgenda.every(k => sembunyi.has(k.id)) ? 'Semua kategori sedang disembunyikan. Klik kategori yang ingin dilihat.' : `Belum ada kegiatan ${namaUnit(unit)} di tanggal ini.`)); k.append(j, b);
  w.replaceChildren(k, ...d.map((a, i) => {
    const c = warnai(el('button', '', 'acara'), a.kategori), t = el('span', '', 'jam'), n = selisih(a.mulai, a.selesai) + 1, isi = el('span', '', 'isia'); c.type = 'button'; c.style.setProperty('--i', i);
    t.append(el('b', jamTeks(a.jamMulai)), el('small', jamTeks(a.jamSelesai))); isi.append(el('b', a.nama), el('small', `PIC ${a.pic}` + (n > 1 ? `, hari ke-${selisih(a.mulai, hariAg) + 1} dari ${n}` : '')));
    c.append(t, isi, el('span', katDari(a.kategori).nama, 'cap')); c.onclick = () => rinci(a); return c;
  }));
}
function keBulan(n) { bulanAg = geserBulan(bulanAg, n); const k = hariIni(); hariAg = k.slice(0, 7) === bulanAg ? k : bulanAg + '-01'; gambarAgenda(n); }
$('agmundur').onclick = () => keBulan(-1); $('agmaju').onclick = () => keBulan(1);
$('agkini').onclick = () => { const k = hariIni(), arah = Math.sign(k.slice(0, 7).localeCompare(bulanAg)); hariAg = k; bulanAg = k.slice(0, 7); gambarAgenda(arah); };
{ // geser jari ke samping di HP untuk ganti bulan
  let x0, y0; $('agkal').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  $('agkal').addEventListener('touchend', e => { const x = e.changedTouches[0].clientX - x0, y = e.changedTouches[0].clientY - y0; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) keBulan(x < 0 ? 1 : -1); }, { passive: true });
}

// ---- rincian satu kegiatan
function rinci(a) {
  const w = warnai($('irinci'), a.kategori), kep = el('div', '', 'pala'), dl = el('dl'), n = selisih(a.mulai, a.selesai) + 1;
  kep.append(el('span', `${katDari(a.kategori).nama}, ${namaUnit(a.unit)}`), el('h2', a.nama));
  for (const [k, v] of [['Mulai', `${tulisTgl(a.mulai, PANJANG)}, ${jamTeks(a.jamMulai)} WIT`], ['Selesai', `${tulisTgl(a.selesai, PANJANG)}, ${jamTeks(a.jamSelesai)} WIT`], ...(n > 1 ? [['Lama', n + ' hari']] : []), ['PIC', a.pic], ['Kategori', katDari(a.kategori).nama], ['Dibuat oleh', a.oleh]]) dl.append(el('dt', k), el('dd', v));
  w.replaceChildren(kep, dl); $('rubah').hidden = $('rhapus').hidden = !a.ubah;
  $('rubah').onclick = () => { $('drinci').close(); formAgenda(a); };
  $('rhapus').onclick = async () => {
    if (!await yakin('Hapus ' + a.nama + '?', 'Kegiatan ini hilang dari agenda ' + namaUnit(a.unit) + ' untuk semua orang.')) return; $('drinci').close();
    try { terimaAgenda(await api('agendaHapus', { id: a.id })); gambarAgenda(); kabari('Kegiatan dihapus.'); } catch (e) { gagalApi(e); }
  };
  $('drinci').showModal();
}

// ---- form
function isiKat(pilih) { $('gkat').replaceChildren(new Option('Pilih kategori', ''), ...katAgenda.map(k => new Option(k.nama, k.id)), new Option('+ Tambah kategori baru…', '+')); $('gkat').value = pilih; $('gkat').onchange(); }
$('gkat').onchange = () => {
  const v = $('gkat').value, baru = v === '+'; $('gbaru').hidden = !baru; $('gkat').style.setProperty('--k', v && !baru ? katDari(v).warna : 'var(--line)'); if (!baru) return;
  const pakai = katAgenda.map(k => k.warna); warnaAg = WARNA_KAT.find(x => !pakai.includes(x)) || ''; $('ekat').textContent = '';
  $('gwarna').replaceChildren(...WARNA_KAT.filter(x => !pakai.includes(x)).map(x => { const b = el('button'); b.type = 'button'; b.style.setProperty('--k', x); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', 'Warna ' + x); b.setAttribute('aria-checked', x === warnaAg); b.onclick = () => { warnaAg = x; for (const y of $('gwarna').children) y.setAttribute('aria-checked', y === b); }; return b; }));
  if (!warnaAg) $('ekat').textContent = 'Semua warna sudah terpakai. Hapus kategori yang tidak dipakai dulu.';
  const buatan = adm() ? katAgenda.filter(k => k.buatan) : []; $('gbuatan').replaceChildren(...buatan.map(k => { const b = warnai(el('button', 'Hapus ' + k.nama, 'tb'), k.id); b.type = 'button'; b.onclick = async () => { if (await yakin('Hapus kategori ' + k.nama + '?', 'Kategori yang masih dipakai tidak bisa dihapus.')) try { terimaAgenda(await api('kategoriHapus', { id: k.id })); isiKat('+'); gambarAgenda(); } catch (e) { gagalApi(e, 'ekat'); } }; return b; }));
  $('gknama').focus();
};
$('gksimpan').onclick = async () => {
  const b = $('gksimpan'), nama = $('gknama').value.trim(); if (!nama) { $('ekat').textContent = 'Nama kategori belum diisi.'; $('gknama').focus(); return; } b.disabled = true; $('ekat').textContent = '';
  try { const r = await api('kategoriTambah', { nama, warna: warnaAg }); terimaAgenda(r); $('gknama').value = ''; isiKat(r.id); gambarAgenda(); } catch (e) { gagalApi(e, 'ekat'); } finally { b.disabled = false; }
};
$('gknama').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('gksimpan').click(); } };
function formAgenda(a, t) {
  suntingAg = a ? { id: a.id, unit: a.unit } : { unit }; $('jagenda').textContent = (a ? 'Ubah kegiatan ' : 'Kegiatan baru ') + namaUnit(suntingAg.unit); $('efagenda').textContent = ''; $('gknama').value = '';
  const pic = a && !PIC_AGENDA.includes(a.pic) ? [...PIC_AGENDA, a.pic] : PIC_AGENDA; $('gpic').replaceChildren(new Option('Pilih PIC', ''), ...pic.map(n => new Option(n, n)));
  $('gnama').value = a?.nama || ''; $('gmulai').value = a?.mulai || t || hariAg; $('gselesai').value = a?.selesai || t || hariAg; $('gjam1').value = a?.jamMulai || '08:00'; $('gjam2').value = a?.jamSelesai || '09:00'; $('gpic').value = a?.pic || ''; isiKat(a?.kategori || ''); $('dagenda').showModal(); $('gnama').focus();
}
$('gmulai').onchange = () => { if ($('gmulai').value && (!$('gselesai').value || $('gselesai').value < $('gmulai').value)) $('gselesai').value = $('gmulai').value; };
$('gjam1').onchange = () => { const j = $('gjam1').value; if (j && $('gmulai').value === $('gselesai').value && $('gjam2').value <= j) $('gjam2').value = j < '23:00' ? String(+j.slice(0, 2) + 1).padStart(2, '0') + j.slice(2) : '23:59'; };
$('agtambah').onclick = () => formAgenda(null);
$('fagenda').onsubmit = e => {
  e.preventDefault();
  proses(e.target, 'efagenda', async () => {
    if ($('gkat').value === '+') throw new Galat('Tekan "Tambahkan kategori" dulu, atau pilih kategori lain.');
    if ($('gselesai').value < $('gmulai').value) throw new Galat('Tanggal selesai lebih awal dari tanggal mulai.');
    if ($('gselesai').value === $('gmulai').value && $('gjam2').value <= $('gjam1').value) throw new Galat('Waktu selesai harus setelah waktu mulai.');
    const baru = !suntingAg.id, r = await api('agendaSimpan', { ...suntingAg, nama: $('gnama').value.trim(), mulai: $('gmulai').value, selesai: $('gselesai').value, jamMulai: $('gjam1').value, jamSelesai: $('gjam2').value, pic: $('gpic').value, kategori: $('gkat').value });
    terimaAgenda(r); $('dagenda').close(); const a = agendaku.find(x => x.id === r.id); sembunyi.delete(a.kategori); if (a.unit !== unit) gantiUnit(a.unit);
    if (!(a.mulai <= hariAg && a.selesai >= hariAg)) hariAg = a.mulai; bulanAg = hariAg.slice(0, 7); gambarAgenda(); kabari(baru ? 'Kegiatan ditambahkan.' : 'Kegiatan disimpan.');
    $('agkal').querySelectorAll('.garis').forEach(g => g.classList.toggle('baru', g.dataset.a === r.id));
  });
};
