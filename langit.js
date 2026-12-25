// Langit di gambar Beranda mengikuti jam perangkat: matahari pukul 06.00 sampai 18.00, bulan setelahnya.
// Untuk melihat jam lain, tambahkan ?jam=19:30 di alamat website.
const SVGNS = 'http://www.w3.org/2000/svg', gambarPabrik = document.querySelector('.gambar');
const jamCoba = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(new URLSearchParams(location.search).get('jam') || '');
const waktuKini = () => { const d = new Date(); if (jamCoba) d.setHours(+jamCoba[1], +jamCoba[2], 0, 0); return d; };
const zona = () => { const m = -new Date().getTimezoneOffset(); return { 420: 'WIB', 480: 'WITA', 540: 'WIT' }[m] || 'GMT' + (m < 0 ? '-' : '+') + Math.floor(Math.abs(m) / 60) + (m % 60 ? '.' + String(Math.abs(m) % 60).padStart(2, '0') : ''); };
const batasi = (x, a, b) => Math.min(b, Math.max(a, x)), campur = (a, b, t) => a + (b - a) * t;
const campurWarna = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(campur(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
// menit, warna atas langit, warna bawah langit, kadar malam (0 sampai 1)
const LANGIT = [[0, '#071c2a', '#0f3a42', 1], [280, '#071c2a', '#0f3a42', 1], [335, '#24405a', '#d98f66', .7], [372, '#f3c78d', '#ffdca6', .2], [440, '#fbf0ae', '#fbf0ae', 0], [975, '#fbf0ae', '#fbf0ae', 0], [1035, '#f9d08a', '#f8b878', .08], [1078, '#8a4d63', '#f0915b', .42], [1120, '#152f45', '#5a4a66', .85], [1165, '#071c2a', '#0f3a42', 1], [1440, '#071c2a', '#0f3a42', 1]];
const sv = (tag, atr, induk) => { const e = document.createElementNS(SVGNS, tag); for (const k in atr) e.setAttribute(k, atr[k]); induk?.append(e); return e; };
/** Batas sebuah path, dihitung dari datanya karena getBBox bernilai nol selama gambar tersembunyi. */
function kotakPath(e) {
  let x = 0, y = 0; const X = [], Y = []; for (const [, c, isi] of e.getAttribute('d').matchAll(/([a-z])([^a-z]*)/gi)) {
    const n = (isi.match(/-?\d*\.?\d+/g) || []).map(Number), rel = c === c.toLowerCase(), C = c.toUpperCase();
    if (C === 'H') x = rel ? x + n[0] : n[0]; else if (C === 'V') y = rel ? y + n[0] : n[0]; else for (let i = 0; i + 1 < n.length; i += 2) { x = n[i]; y = n[i + 1]; X.push(x); Y.push(y); } X.push(x); Y.push(y);
  }
  const a = Math.min(...X), b = Math.min(...Y); return { x: a, y: b, width: Math.max(...X) - a, height: Math.max(...Y) - b };
}
const benda = []; let sf = null, gMatahari, gBulan, gBintang;
{ // susunan tambahan di dalam gambar
  const g = gambarPabrik, awal = g.firstElementChild, defs = sv('defs', {}); g.prepend(defs);
  for (const [id, w] of [['gm', '#ffd94a'], ['gb', '#dbe9ff']]) { const r = sv('radialGradient', { id }, defs); sv('stop', { offset: '.35', 'stop-color': w, 'stop-opacity': '.5' }, r); sv('stop', { offset: '1', 'stop-color': w, 'stop-opacity': '0' }, r); }
  gBintang = sv('g', { class: 'bintang' }); let n = 7; const acakan = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 110; i++) sv('circle', { cx: Math.round(campur(-900, 1450, acakan())), cy: Math.round(campur(4, 250, acakan() ** 1.4)), r: (.8 + acakan() * 1.5).toFixed(1), style: `--d:${(acakan() * 5).toFixed(1)}s`, ...(i % 3 ? {} : { class: 'kedip' }) }, gBintang);
  gMatahari = sv('g', { class: 'benda' }); sv('circle', { r: 115, fill: 'url(#gm)' }, gMatahari); sv('circle', { r: 50, class: 'sun' }, gMatahari);
  gBulan = sv('g', { class: 'benda' }); sv('circle', { r: 100, fill: 'url(#gb)' }, gBulan); sv('circle', { r: 40, class: 'bulan' }, gBulan); for (const [cx, cy, r] of [[-13, -9, 9], [11, 11, 7], [13, -15, 4.5], [-8, 17, 5]]) sv('circle', { cx, cy, r, class: 'kawah' }, gBulan);
  awal.replaceWith(gBintang, gMatahari, gBulan);
  // Tiap alat: badan, bayangan di sisi kiri dan kanan yang lebarnya mengikuti arah cahaya, dan garis kilap.
  [...g.querySelectorAll('.a1,.b1')].forEach((b, i) => {
    const lama = b.nextElementSibling, k = kotakPath(b), kelas = b.classList.contains('a1') ? 'a2' : 'b2', c = sv('clipPath', { id: 'kl' + i }, defs); sv('path', { d: b.getAttribute('d') }, c);
    const w = sv('g', { 'clip-path': `url(#kl${i})` }), sisi = [0, 1].map(() => sv('rect', { y: k.y, height: k.height, class: kelas }, w)); lama.replaceWith(w);
    let h = w.nextElementSibling; if (h?.classList.contains('rd')) { sisi.push(...[0, 1].map(() => sv('rect', { y: k.y, height: k.height, class: 'byr' }))); const cr = sv('clipPath', { id: 'klr' }, defs); sv('path', { d: h.getAttribute('d') }, cr); const wr = sv('g', { 'clip-path': 'url(#klr)' }); wr.append(sisi[2], sisi[3]); h.after(wr); h = null; }
    const mx = b.closest('g[transform]') ? 770 + .72 * (k.x + k.width / 2 - 760) : k.x + k.width / 2; if (!h?.classList.contains('hi')) h = null;
    benda.push({ k, mx, sisi, kilap: h && { e: h, x: kotakPath(h).x + kotakPath(h).width / 2 } });
  });
  const p = g.querySelector('.sf2'), cs = sv('clipPath', { id: 'kls' }, defs); sv('path', { d: g.querySelector('.sf1').getAttribute('d') }, cs); const ws = sv('g', { 'clip-path': 'url(#kls)' });
  sf = [sv('path', { class: 'sf2', d: 'M650 280Q640 330 626 366H520V280Z' }, ws), sv('path', { class: 'sf2', d: 'M650 280Q662 330 676 366H770V280Z' }, ws)]; p.replaceWith(ws);
  // lampu kawasan, menyala saat gelap
  const l = sv('g', { class: 'lampu' }); for (const [x, y] of [[700, 306], [760, 306], [820, 306], [880, 306], [949, 146], [1031, 116], [1168, 122], [1260, 190], [1401, 274]]) { sv('circle', { cx: x, cy: y, r: 11, class: 'pijar' }, l); sv('circle', { cx: x, cy: y, r: 3.2 }, l); }
  sv('rect', { x: 799, y: 257, width: 9, height: 8 }, l); sv('circle', { cx: 1317, cy: 60, r: 4, class: 'suar' }, l); g.append(l);
}
/** Lintasan dari kiri ke kanan. Garis terbitnya mengikuti tinggi bukit di belakang pabrik. */
const lintasan = f => [campur(680, 1400, f), campur(345, 262, f) - Math.sin(Math.PI * batasi(f, 0, 1)) * 245 + (f < 0 || f > 1 ? 60 : 0)];
let langitSiap = false;
function gambarLangit() {
  const d = waktuKini(), m = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60, i = LANGIT.findIndex(x => x[0] > m), a = LANGIT[i - 1], b = LANGIT[i], t = (m - a[0]) / (b[0] - a[0]);
  const atas = campurWarna(a[1], b[1], t), bawah = campurWarna(a[2], b[2], t), malam = campur(a[3], b[3], t), siang = m >= 360 && m < 1080, fm = (m - 360) / 720, fb = ((m - 1080 + 1440) % 1440) / 720;
  const pm = lintasan(siang ? fm : 1.02), pb = lintasan(siang ? -.02 : fb), [x] = siang ? pm : pb, tulis = campurWarna(atas, bawah, .3), warna = kontras(tulis) === '#fff' ? '#ffffff' : '#00382f';
  for (const e of document.querySelectorAll('.hero,.sisi')) { e.style.background = `linear-gradient(${atas},${bawah})`; e.style.setProperty('--judul', warna); e.classList.toggle('langitgelap', warna === '#ffffff'); }
  gambarPabrik.style.setProperty('--m', (malam * 100).toFixed(1) + '%'); gBintang.style.opacity = batasi((malam - .55) / .45, 0, 1); gambarPabrik.querySelector('.lampu').style.opacity = batasi((malam - .3) / .4, 0, 1);
  const taruh = (g, p, tampak) => { g.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; g.style.opacity = tampak ? 1 : 0; };
  if (!langitSiap) { taruh(gMatahari, lintasan(0), siang); taruh(gBulan, lintasan(0), !siang); gambarPabrik.getBoundingClientRect(); langitSiap = true; } // meluncur dari ufuk saat pertama dibuka
  taruh(gMatahari, pm, siang); taruh(gBulan, pb, !siang);
  for (const o of benda) {
    const arah = batasi((x - o.mx) / 260, -1, 1), w = o.k.width, kiri = w * (.06 + .42 * Math.max(0, arah)), kanan = w * (.06 + .42 * Math.max(0, -arah));
    o.sisi.forEach((r, j) => { const ki = j % 2 === 0, s = ki ? kiri : kanan; r.style.transform = `translateX(${(ki ? o.k.x - w + s : o.k.x + w - s).toFixed(1)}px)`; r.setAttribute('width', w); });
    if (o.kilap) o.kilap.e.style.transform = `translateX(${(o.k.x + w * (.5 + .34 * arah) - o.kilap.x).toFixed(1)}px)`;
  }
  const as = batasi((x - 691) / 260, -1, 1); sf[0].style.opacity = batasi(as * 2, 0, 1); sf[1].style.opacity = batasi(1 - as * 2, .0, 1);
}
