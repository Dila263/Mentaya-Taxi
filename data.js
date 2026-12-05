/* ==========================================================================
   Taxi Mentaya Seberang — Data & logika inti
   Semua data disimpan di localStorage browser (mode demo, tanpa server).
   Untuk produksi, ganti bagian Store dengan panggilan ke API + database MySQL
   sesuai SKPL.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------- Konfigurasi persatuan (ubah sesuai data asli) ---------- */
  const CONFIG = {
    nama: 'Persatuan Taxi Mentaya Seberang',
    domain: 'www.taximentaya.com',
    ketua: 'Opik',
    waCenter: '6281200000000',      // format internasional tanpa +
    waTampil: '0812-xxxx-xxxx',
    jamBuka: '05.00–22.00',
    jamBukaMulai: 5,
    jamBukaAkhir: 21,               // slot terakhir berangkat 21:00
    jumlahArmada: 80,
    maxKapasitas: 12,
    idleMenit: 10,                  // SKPL: idle time maksimal 10 menit
    rekening: 'Bank — 0000 0000 0000 a.n. Persatuan Taxi Mentaya',
    kuliner: { tarif: 75000 }
  };

  /* ---------- Layanan (SKPL: reguler, PP Bandara, singgah kuliner) ---------- */
  const LAYANAN = [
    {
      id: 'reguler', nama: 'Penyeberangan Reguler', tarif: 5000, mode: 'perorang', min: 3,
      satuan: '/ orang', ringkas: 'Dermaga Jelawat – Mentaya Seberang',
      poin: ['Minimal 3 penumpang berangkat', 'Berangkat sesuai urutan giliran', 'Jaket pelampung tersedia'],
      detail: 'Penyeberangan reguler dikenakan tarif Rp 5.000/orang dengan minimal keberangkatan 3 orang.',
      art: 'sungai', rute: 'Jelawat – Mentaya Seberang'
    },
    {
      id: 'pp-bandara', nama: 'Paket PP Bandara', tarif: 150000, mode: 'flat', min: 1,
      satuan: '/ PP', ringkas: 'Icon Jelawat – Bandara H. Asan',
      poin: ['Antar jemput tepat waktu', 'Penjemputan di Dermaga Icon Jelawat', 'Bisa ditambah singgah kuliner'],
      detail: 'Paket pulang-pergi dari Dermaga Icon Jelawat Sampit menuju akses Bandara H. Asan.',
      art: 'bandara', rute: 'Icon Jelawat – Bandara H. Asan'
    },
    {
      id: 'kuliner', nama: 'Paket Singgah Kuliner', tarif: 75000, mode: 'flat', min: 1,
      satuan: '/ paket', ringkas: 'RM tepi sungai & susur sungai sore',
      poin: ['Singgah rumah makan tepi sungai', 'Susur sungai sore hari', 'Cocok untuk wisatawan'],
      detail: 'Penumpang dapat memilih opsi singgah rumah makan atau wisata kuliner di tepi Sungai Mentaya.',
      art: 'kuliner', rute: 'Susur Sungai Mentaya'
    },
    {
      id: 'carter', nama: 'Sewa Carter Klotok', tarif: 200000, mode: 'flat', min: 1,
      satuan: '/ trip', ringkas: 'Rombongan / keluarga hingga 12 orang',
      poin: ['Kapasitas hingga 12 orang', 'Rute dan jam fleksibel', 'Cocok untuk rombongan'],
      detail: 'Carter satu klotok penuh untuk rombongan atau keluarga dengan kapasitas sampai 12 orang.',
      art: 'carter', rute: 'Sesuai permintaan'
    }
  ];

  const RM = [
    { id: 'rm-tepi', nama: 'RM Tepi Sungai Mentaya', ket: 'Rumah makan tepi sungai' },
    { id: 'wisata-sore', nama: 'Wisata Susur Sungai Sore', ket: 'Susur sungai & singgah kuliner' },
    { id: 'warung-dermaga', nama: 'Warung Dermaga Jelawat', ket: 'Jajanan dan minuman dermaga' }
  ];

  const METODE = [
    { id: 'qris', nama: 'QRIS', ket: 'Scan & bayar dari e-wallet' },
    { id: 'transfer', nama: 'Transfer Bank', ket: 'Transfer lalu unggah bukti' },
    { id: 'tunai', nama: 'Tunai di Dermaga', ket: 'Bayar langsung ke pengemudi' }
  ];

  const STATUS_PESANAN = {
    'menunggu-bayar': { t: 'Menunggu pembayaran', c: 'badge-warn' },
    'menunggu-verifikasi': { t: 'Menunggu verifikasi', c: 'badge-info' },
    'lunas': { t: 'Lunas', c: 'badge-ok' },
    'ditolak': { t: 'Bukti ditolak', c: 'badge-bad' },
    'dibatalkan': { t: 'Dibatalkan', c: 'badge-bad' }
  };

  const STATUS_KLOTOK = {
    siap: { t: 'Siap', c: 'badge-ok' },
    berlayar: { t: 'Sedang berlayar', c: 'badge-info' },
    penuh: { t: 'Penuh', c: 'badge-warn' },
    istirahat: { t: 'Istirahat', c: 'badge' }
  };

  /* ---------- Penyimpanan (localStorage dengan cadangan memori) ---------- */
  const mem = {};
  const Store = {
    get(key, fallback) {
      try {
        const raw = global.localStorage.getItem('tm_' + key);
        return raw == null ? (key in mem ? mem[key] : fallback) : JSON.parse(raw);
      } catch (e) { return key in mem ? mem[key] : fallback; }
    },
    set(key, value) {
      mem[key] = value;
      try { global.localStorage.setItem('tm_' + key, JSON.stringify(value)); return true; } catch (e) { return false; }
    },
    del(key) {
      delete mem[key];
      try { global.localStorage.removeItem('tm_' + key); } catch (e) { /* abaikan */ }
    }
  };

  /* ---------- Util ---------- */
  const rupiah = (n) => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const pad = (n, l = 2) => String(n).padStart(l, '0');
  const isoDate = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const todayISO = () => isoDate(new Date());
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tglIndo = (iso) => {
    if (!iso) return '-';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  };
  const layananById = (id) => LAYANAN.find((l) => l.id === id);
  const jamSlots = () => {
    const out = [];
    for (let h = CONFIG.jamBukaMulai; h <= CONFIG.jamBukaAkhir; h++) out.push(pad(h) + ':00');
    return out;
  };

  /* ---------- Armada 80 klotok (data contoh) ---------- */
  const NAMA_A = ['Berkah', 'Putra', 'Lintas', 'Cahaya', 'Pesona', 'Harapan', 'Mutiara', 'Bintang', 'Anugerah', 'Rezeki', 'Sinar', 'Karya', 'Fajar', 'Samudra', 'Kencana', 'Permata', 'Tunas', 'Gemilang'];
  const NAMA_B = ['Mentaya', 'Jelawat', 'Seberang', 'Sampit', 'Baru', 'Jaya', 'Utama', 'Sejahtera', 'Indah'];
  const SOPIR = ['Opik', 'Amat', 'Udin', 'Rahmat', 'Saleh', 'Budi', 'Hendra', 'Syahril', 'Anwar', 'Maulana', 'Ridwan', 'Fauzi', 'Darmawan', 'Junaidi', 'Zainal', 'Hasan', 'Yusuf', 'Rustam', 'Imran', 'Agus', 'Basri', 'Dedi', 'Erwin', 'Firman', 'Gunawan', 'Hamdan', 'Irfan', 'Jamal', 'Kholik', 'Lukman', 'Mursid', 'Nasir', 'Oktavian', 'Pandi', 'Qomar', 'Rizal', 'Sahrani', 'Taufik', 'Usman', 'Wahyu'];

  function seedKlotok() {
    const fixed = [
      ['Berkah Mentaya', 'Opik', 12], ['Putra Jelawat', 'Amat', 10], ['Lintas Seberang', 'Udin', 12],
      ['Cahaya Sampit', 'Rahmat', 10], ['Pesona Mentaya', 'Saleh', 12], ['Harapan Baru', 'Budi', 10]
    ];
    const list = [];
    for (let i = 0; i < CONFIG.jumlahArmada; i++) {
      const n = i + 1;
      let nama, sopir, kap;
      if (i < fixed.length) { [nama, sopir, kap] = fixed[i]; }
      else {
        const idx = (i * 5) % (NAMA_A.length * NAMA_B.length);
        nama = NAMA_A[idx % NAMA_A.length] + ' ' + NAMA_B[Math.floor(idx / NAMA_A.length) % NAMA_B.length];
        sopir = SOPIR[(i * 7) % SOPIR.length] + (i >= SOPIR.length ? ' ' + String.fromCharCode(65 + (i % 26)) : '');
        kap = n % 3 === 0 ? 10 : 12;
      }
      let status = 'siap';
      if (n % 7 === 4) status = 'berlayar';
      else if (n % 17 === 9) status = 'istirahat';
      else if (n % 11 === 8) status = 'penuh';
      const layanan = ['reguler'];
      if (n % 2 === 0 || n <= 3) layanan.push('pp-bandara');
      if (n % 3 === 0 || n <= 2) layanan.push('kuliner');
      if (kap >= 12) layanan.push('carter');
      list.push({
        id: 'KM-' + pad(n), no: n, nama: 'KM. ' + nama, sopir, kapasitas: kap, pelampung: kap,
        status, layanan, wa: '08' + (12000000 + n * 7919).toString().slice(0, 10)
      });
    }
    return list;
  }

  function getKlotok() {
    let k = Store.get('klotok', null);
    if (!k || !k.length) { k = seedKlotok(); Store.set('klotok', k); }
    return k;
  }
  const saveKlotok = (k) => Store.set('klotok', k);
  function getAntrean() {
    const klotok = getKlotok();
    let a = Store.get('antrean', null);
    if (!a || a.length !== klotok.length) { a = klotok.map((k) => k.id); Store.set('antrean', a); }
    return a;
  }
  const saveAntrean = (a) => Store.set('antrean', a);

  /** Daftar klotok berurutan sesuai antrean, dengan nomor giliran untuk yang berstatus siap. */
  function antreanLengkap() {
    const map = new Map(getKlotok().map((k) => [k.id, k]));
    let rank = 0;
    return getAntrean().map((id, pos) => {
      const k = map.get(id);
      const giliran = k.status === 'siap' ? ++rank : null;
      return Object.assign({}, k, { posisi: pos + 1, giliran });
    });
  }
  const klotokById = (id) => antreanLengkap().find((k) => k.id === id);

  /** Estimasi jam berangkat dari giliran (±15 menit per giliran). */
  function estimasiBerangkat(giliran) {
    const d = new Date();
    d.setMinutes(d.getMinutes() + giliran * 15);
    d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
    return pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  const labelGiliran = (k) => k.status === 'siap' ? 'Giliran #' + k.giliran : STATUS_KLOTOK[k.status].t;

  /* ---------- Pesanan ---------- */
  function hitung(layananId, jumlah, kuliner) {
    const l = layananById(layananId);
    if (!l) return { dasar: 0, tambah: 0, total: 0 };
    const dasar = l.mode === 'perorang' ? l.tarif * jumlah : l.tarif;
    const tambah = kuliner && layananId !== 'kuliner' ? CONFIG.kuliner.tarif : 0;
    return { dasar, tambah, total: dasar + tambah };
  }

  function nextKode() {
    const d = new Date();
    const seq = Store.get('seq', 100) + 1;
    Store.set('seq', seq);
    return 'TMS-' + d.getFullYear() + pad(d.getMonth() + 1) + '-' + pad(seq, 4);
  }

  function seedPesanan() {
    const out = [];
    const names = ['Dani', 'Adila', 'Sri', 'Rina', 'Joko', 'Wati', 'Hadi', 'Lina', 'Tono', 'Maya', 'Bayu', 'Citra', 'Eko', 'Fitri', 'Gita', 'Indra', 'Kiki', 'Lala'];
    const ids = ['reguler', 'reguler', 'pp-bandara', 'kuliner', 'reguler', 'carter', 'pp-bandara', 'reguler'];
    const today = new Date();
    for (let i = 0; i < 24; i++) {
      const dt = new Date(today); dt.setDate(today.getDate() - (i % 14));
      const lid = ids[i % ids.length];
      const jumlah = lid === 'reguler' ? 3 + (i % 6) : 2 + (i % 5);
      const kuliner = i % 4 === 1 && lid !== 'kuliner';
      const kl = 'KM-' + pad(1 + ((i * 3) % 30));
      const hit = hitung(lid, jumlah, kuliner);
      out.push({
        kode: 'TMS-' + dt.getFullYear() + pad(dt.getMonth() + 1) + '-' + pad(60 + i, 4),
        layananId: lid, layananNama: layananById(lid).nama, jumlah, kuliner,
        rmNama: kuliner || lid === 'kuliner' ? RM[i % RM.length].nama : '',
        tanggal: isoDate(dt), jam: pad(6 + (i % 12)) + ':00',
        nama: names[i % names.length], wa: '0812' + (3000000 + i * 4321).toString().slice(0, 7),
        metode: METODE[i % 3].id, klotokId: kl, total: hit.total,
        status: i % 9 === 4 ? 'menunggu-verifikasi' : (i % 13 === 6 ? 'menunggu-bayar' : 'lunas'),
        dibuat: dt.toISOString(), bukti: '', catatan: '', demo: true
      });
    }
    return out;
  }
  function getPesanan() {
    let p = Store.get('pesanan', null);
    if (!p) { p = seedPesanan(); Store.set('pesanan', p); }
    return p;
  }
  const savePesanan = (p) => Store.set('pesanan', p);
  const cariPesanan = (kode) => getPesanan().find((p) => p.kode.toLowerCase() === String(kode).trim().toLowerCase());

  /* ---------- Akun & sesi ---------- */
  async function hashPass(pass) {
    try {
      if (global.crypto && global.crypto.subtle) {
        const buf = await global.crypto.subtle.digest('SHA-256', new TextEncoder().encode('tms:' + pass));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* jatuh ke cadangan */ }
    let h = 5381; const s = 'tms:' + pass;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'f' + (h >>> 0).toString(16);
  }

  let seedPromise = null;
  function ensureSeedUsers() {
    if (seedPromise) return seedPromise;
    seedPromise = (async () => {
      const users = Store.get('users', null);
      if (users && users.length) return users;
      const mk = async (id, nama, email, role, pass, extra) => Object.assign({
        id, nama, email, role, wa: '081200000000', passHash: await hashPass(pass), dibuat: new Date().toISOString()
      }, extra || {});
      const seeded = [
        await mk('u-admin', 'Pengurus Persatuan', 'admin@taximentaya.com', 'admin', 'admin123'),
        await mk('u-driver', 'Opik', 'opik@contoh.com', 'pengemudi', 'demo123', { klotokId: 'KM-01' }),
        await mk('u-user', 'Penumpang Contoh', 'penumpang@contoh.com', 'penumpang', 'demo123')
      ];
      Store.set('users', seeded);
      return seeded;
    })();
    return seedPromise;
  }
  const getUsers = () => Store.get('users', []);
  const saveUsers = (u) => Store.set('users', u);

  function currentUser() {
    const s = Store.get('session', null);
    if (!s) return null;
    return getUsers().find((u) => u.id === s.userId) || null;
  }
  function startSession(userId) { Store.set('session', { userId, ts: Date.now() }); }
  function endSession() { Store.del('session'); }
  function touchSession() {
    const s = Store.get('session', null);
    if (s) { s.ts = Date.now(); Store.set('session', s); }
  }
  function sessionExpired() {
    const s = Store.get('session', null);
    return !!s && Date.now() - s.ts > CONFIG.idleMenit * 60 * 1000;
  }

  function resetDemo() {
    ['klotok', 'antrean', 'pesanan', 'users', 'session', 'seq'].forEach(Store.del);
    seedPromise = null;
  }

  /* ---------- Ilustrasi SVG (asli, tanpa foto) ---------- */
  const WARNA = ['#0b5a62', '#c8553d', '#e09f3e', '#2a7f62', '#355c9a', '#8a4f7d'];
  function boatSVG(n, big) {
    const c = WARNA[n % WARNA.length];
    const sky = big ? '#cfe9ea' : '#d9eeee';
    return '<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi klotok" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="160" height="100" fill="' + sky + '"/>' +
      '<circle cx="132" cy="26" r="11" fill="#f6c46a"/>' +
      '<rect y="62" width="160" height="38" fill="#2e8d98"/>' +
      '<path d="M0 70q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" fill="none" stroke="#7cc6cd" stroke-width="2"/>' +
      '<path d="M0 82q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" fill="none" stroke="#7cc6cd" stroke-width="2" opacity=".7"/>' +
      '<rect x="62" y="22" width="3" height="22" fill="#44505a"/><rect x="60" y="20" width="7" height="4" rx="1" fill="#44505a"/>' +
      '<rect x="40" y="38" width="62" height="22" rx="3" fill="#f4ead6"/>' +
      '<rect x="36" y="32" width="70" height="8" rx="3" fill="' + c + '"/>' +
      '<rect x="46" y="43" width="12" height="9" rx="1" fill="#8fc9d0"/><rect x="64" y="43" width="12" height="9" rx="1" fill="#8fc9d0"/><rect x="82" y="43" width="12" height="9" rx="1" fill="#8fc9d0"/>' +
      '<path d="M18 58h124l-14 20a8 8 0 0 1-6.5 3.4H40.5A8 8 0 0 1 34 78z" fill="' + c + '"/>' +
      '<path d="M22 64h116" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>' +
      '<path d="M142 58l12-8" stroke="#44505a" stroke-width="2.5" stroke-linecap="round"/>' +
      '</svg>';
  }

  global.TM = {
    CONFIG, LAYANAN, RM, METODE, STATUS_PESANAN, STATUS_KLOTOK, Store,
    rupiah, pad, isoDate, todayISO, esc, tglIndo, layananById, jamSlots,
    getKlotok, saveKlotok, getAntrean, saveAntrean, antreanLengkap, klotokById, estimasiBerangkat, labelGiliran,
    hitung, nextKode, getPesanan, savePesanan, cariPesanan,
    hashPass, ensureSeedUsers, getUsers, saveUsers, currentUser, startSession, endSession, touchSession, sessionExpired,
    resetDemo, boatSVG
  };
})(window);
