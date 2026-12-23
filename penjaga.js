// Dipasang di setiap halaman alat: kembali ke halaman login kalau belum masuk.
// Ini hanya menyembunyikan tampilan. Data tetap dijaga oleh Apps Script, yang memeriksa sesi di setiap permintaan.
(() => {
  const disemat = window.top !== window.self;
  if (disemat) document.documentElement.classList.add('disemat');
  let ada = false;
  try { ada = !!sessionStorage.getItem('aph-sesi'); } catch {}
  if (!ada) (disemat ? window.top : window).location.replace(new URL('../../', location.href).href);
})();
