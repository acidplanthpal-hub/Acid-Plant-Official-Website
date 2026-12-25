// Mode terang dan gelap. Awalnya mengikuti perangkat; pilihan dari tombol disimpan di browser ini.
(() => {
  const akar = document.documentElement, alat = matchMedia('(prefers-color-scheme:dark)');
  const baca = () => { try { const t = localStorage.getItem('aph-tema'); return t === 'gelap' || t === 'terang' ? t : ''; } catch { return ''; } };
  const gelap = () => (baca() || (alat.matches ? 'gelap' : 'terang')) === 'gelap';
  const pasang = () => { akar.style.colorScheme = gelap() ? 'dark' : 'light'; akar.classList.toggle('gelap', gelap()); dispatchEvent(new Event('tema')); };
  // Kalau pilihannya sama dengan perangkat, simpanan dihapus supaya kembali mengikuti perangkat.
  window.TEMA = { gelap, ganti() { const t = gelap() ? 'terang' : 'gelap'; try { t === (alat.matches ? 'gelap' : 'terang') ? localStorage.removeItem('aph-tema') : localStorage.setItem('aph-tema', t); } catch {} pasang(); } };
  alat.addEventListener('change', pasang); addEventListener('storage', e => { if (e.key === 'aph-tema' || e.key === null) pasang(); }); pasang();
})();
