// Tab kategori di bagian atas. Boleh ditambah, diganti namanya, atau diurutkan ulang.
const KATEGORI = [
  { id: 'alat', nama: 'Tools', ket: 'Alat bantu harian yang bisa dipakai semua orang.' },
  { id: 'management', nama: 'Management', ket: 'Karyawan, cuti, jadwal shift, dan absensi.' },
  { id: 'safety', nama: 'Safety', ket: 'APD, inspeksi, dan laporan kondisi tidak aman.' },
  { id: 'operasional', nama: 'Operation', ket: 'PPE, ATK, bahan kimia, laporan shift, dan perawatan alat.' },
  { id: 'dokumen', nama: 'Document', ket: 'SOP, formulir, MSDS, dan pengumuman.' },
];

// Area di sakelar atas. Menu buatan admin memilih areanya di Atur menu; fitur di bawah ini tampil di semua area.
const UNIT = [{ id: 'hpal', nama: 'HPAL' }, { id: 'onc', nama: 'ONC' }];

// Pilihan PIC di form Agenda. Tambah atau hapus nama di sini.
const PIC_AGENDA = ['Muh. Edar', 'Almendo G. Lasera', 'Adam Wildan', 'Nicky'];

// Tambah fitur baru = tambah satu baris di sini. Tab atas, menu samping, dan beranda mengikuti otomatis.
// id: huruf kecil tanpa spasi (jangan 'beranda' atau 'akun'), kategori: id dari daftar di atas, url: folder halaman
// ikon: qr, stok, cuti, gudang, dokumen, hitung, link      khusus: 'admin' (opsional, hanya tampil untuk admin)
const FITUR = [
  { id: 'qr', nama: 'QR Code Generator', ket: 'Buat QR untuk link, WiFi, kontak, atau label barang, satuan maupun massal.', kategori: 'alat', ikon: 'qr', url: 'alat/qr/' },
  { id: 'agenda', nama: 'Agenda', ket: 'Kalender kegiatan. HPAL dan ONC punya agenda sendiri.', kategori: 'alat', ikon: 'agenda', halaman: true },
];
