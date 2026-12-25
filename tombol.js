// Animasi semua tombol: naik sedikit saat disorot, mengecil halus saat ditekan, dan riak dari titik sentuhan.
// Berlaku otomatis untuk tombol baru. Untuk mengecualikan satu tombol, tambahkan atribut data-diam.
(() => {
  if (window.animasiTombol || matchMedia('(prefers-reduced-motion:reduce)').matches || !Element.prototype.animate) return; window.animasiTombol = true;
  const PILIH = 'button,label.tb,.jns label,a.tb,a.kartu,a.layar,.map>a,#menu a,[role=button]', KENYAL = 'cubic-bezier(.2,.9,.25,1.15)', tekan = new Map(), naik = new Map();
  const cari = e => { const t = e.target.closest?.(PILIH); return t && !t.disabled && t.getAttribute('aria-disabled') !== 'true' && !t.closest('[data-diam]') && !t.matches('.tmbl') ? t : null; };
  const css = document.createElement('style'); css.textContent = '.riakw{position:absolute!important;inset:0;margin:0!important;padding:0!important;overflow:hidden;border-radius:inherit;pointer-events:none;display:block!important;width:auto!important;height:auto!important;background:none!important}.riakw i{position:absolute;display:block;margin:0;padding:0;border-radius:50%;background:currentColor;pointer-events:none}'; document.head.append(css);
  function riak(t, x, y) {
    const k = t.getBoundingClientRect(); if (!k.width) return; if (getComputedStyle(t).position === 'static') t.style.position = 'relative';
    const r = 2 * Math.hypot(Math.max(x - k.left, k.right - x), Math.max(y - k.top, k.bottom - y)), w = document.createElement('span'), i = document.createElement('i'); w.className = 'riakw'; w.setAttribute('aria-hidden', 'true');
    i.style.cssText = `width:${r}px;height:${r}px;left:${x - k.left - t.clientLeft - r / 2}px;top:${y - k.top - t.clientTop - r / 2}px`; w.append(i); t.append(w);
    const a = i.animate([{ transform: 'scale(0)', opacity: .26 }, { transform: 'scale(1)', opacity: 0 }], { duration: 750, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }); a.onfinish = a.oncancel = () => w.remove();
  }
  function lepas() { for (const [t, a] of tekan) { const s = getComputedStyle(t).scale; a.cancel(); t.animate([{ scale: s === 'none' ? '1' : s }, { scale: '1' }], { duration: 450, easing: KENYAL }); } tekan.clear(); }
  addEventListener('pointerdown', e => {
    const t = cari(e); if (!t || e.button) return; riak(t, e.clientX, e.clientY);
    const kecil = 1 - Math.min(.055, 14 / Math.max(t.offsetWidth, 1)); // tombol lebar mengecil sedikit saja
    tekan.set(t, t.animate([{ scale: '1' }, { scale: String(kecil) }], { duration: 120, easing: 'ease-out', fill: 'forwards' }));
  }, true);
  ['pointerup', 'pointercancel', 'dragend'].forEach(n => addEventListener(n, lepas, true)); addEventListener('blur', e => { if (e.target === window) lepas(); });
  addEventListener('click', e => { const t = !e.detail && cari(e); if (!t) return; const k = t.getBoundingClientRect(); riak(t, k.left + k.width / 2, k.top + k.height / 2); }, true); // keyboard
  function turun(t) { const a = naik.get(t); if (!a) return; naik.delete(t); const s = getComputedStyle(t).translate; a.cancel(); t.animate([{ translate: s === 'none' ? '0 0' : s }, { translate: '0 0' }], { duration: 300, easing: 'ease' }); }
  addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return; const t = cari(e); for (const x of naik.keys()) if (x !== t) turun(x);
    if (!t || naik.has(t) || t.offsetWidth > 440 || t.offsetHeight > 130 || t.closest('#menu,#tab,#unit,.map,table,.gt,.kal,#ipilih')) return;
    naik.set(t, t.animate([{ translate: '0 0' }, { translate: '0 -2px' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }));
  }, true);
  document.addEventListener('pointerleave', () => { for (const x of [...naik.keys()]) turun(x); });
})();
