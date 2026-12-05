/* ==========================================================================
   Taxi Mentaya Seberang — Skrip antarmuka
   Satu file, dipilah per halaman lewat <body data-page="...">.
   ========================================================================== */
(function () {
  'use strict';
  const T = window.TM;
  const { esc, rupiah, CONFIG } = T;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const params = new URLSearchParams(location.search);

  const ICON = {
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>',
    empty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M8.5 11h5"/></svg>'
  };
  const notice = (type, html) => '<div class="notice ' + (type === 'info' ? '' : type) + '" role="' + (type === 'bad' ? 'alert' : 'status') + '">' +
    (type === 'ok' ? ICON.check : type === 'info' ? ICON.info : ICON.alert) + '<div>' + html + '</div></div>';

  /* ---------- Toast ---------- */
  function toast(msg, type) {
    let box = $('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  /* ---------- Ilustrasi layanan ---------- */
  function serviceArt(type, idx) {
    const base = T.boatSVG(idx || 0, true);
    const extra = {
      sungai: '',
      bandara: '<path d="M16 30l30-9 5 3-18 11 10 2-3 4-13-4-10 5z" fill="#fff" stroke="#355c9a" stroke-width="1.5" stroke-linejoin="round"/>',
      kuliner: '<g><path d="M14 22h30a15 15 0 0 1-30 0z" fill="#e48f34"/><path d="M22 17q-3-4 0-8M29 17q-3-4 0-8M36 17q-3-4 0-8" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g>',
      carter: '<g fill="#fff" stroke="#14282d" stroke-width="1"><circle cx="50" cy="46" r="3"/><circle cx="68" cy="46" r="3"/><circle cx="86" cy="46" r="3"/></g>'
    }[type] || '';
    return base.replace('</svg>', extra + '</svg>');
  }

  /* ---------- Kartu klotok & dialog detail ---------- */
  function boatCard(k) {
    const st = T.STATUS_KLOTOK[k.status];
    const siap = k.status === 'siap';
    return '<article class="boat-card"><div class="boat-thumb">' + T.boatSVG(k.no) + '</div><div class="boat-info">' +
      '<h3>' + esc(k.id) + ' · ' + esc(k.nama) + '</h3>' +
      '<p class="boat-meta">Pengemudi: ' + esc(k.sopir) + ' · ' + k.kapasitas + ' orang' + (siap ? ' · Est. ' + T.estimasiBerangkat(k.giliran) : '') + '</p>' +
      '<div class="boat-foot"><span class="badge ' + (siap ? 'badge-ok' : st.c) + '">' + esc(T.labelGiliran(k)) + '</span>' +
      '<span class="btn-row" style="gap:.4rem"><button type="button" class="btn btn-sm btn-ghost" data-detail="' + esc(k.id) + '">Detail</button>' +
      (siap ? '<a class="btn btn-sm btn-primary" href="pesan.html?klotok=' + esc(k.id) + '">Pilih</a>' : '') + '</span></div></div></article>';
  }

  function openBoatDialog(id) {
    const dlg = $('#boatDialog');
    const k = T.klotokById(id);
    if (!dlg || !k) return;
    const st = T.STATUS_KLOTOK[k.status];
    const layanan = k.layanan.map((l) => '<span class="badge badge-info">' + esc(T.layananById(l).nama) + '</span>').join(' ');
    let pesan = '';
    if (k.status === 'siap') pesan = '<a class="btn btn-primary" href="pesan.html?klotok=' + esc(k.id) + '">Pesan klotok ini</a>';
    else if (k.status === 'berlayar') pesan = notice('warn', 'Klotok sedang berlayar dan belum bisa dipesan. Pilih armada lain yang berstatus siap.');
    else pesan = notice('warn', 'Klotok sedang tidak tersedia untuk dipesan (' + esc(st.t.toLowerCase()) + ').');
    $('.dialog-body', dlg).innerHTML =
      '<button type="button" class="icon-btn dialog-close" data-close aria-label="Tutup"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<div class="dialog-art">' + T.boatSVG(k.no, true) + '</div>' +
      '<h2 id="boatTitle" style="font-size:1.5rem">' + esc(k.nama) + '</h2>' +
      '<ul class="info-list" style="margin-bottom:1rem">' +
      '<li><span>Nomor lambung</span><span>' + esc(k.id) + '</span></li>' +
      '<li><span>Pengemudi</span><span>' + esc(k.sopir) + '</span></li>' +
      '<li><span>Kapasitas</span><span>' + k.kapasitas + ' penumpang</span></li>' +
      '<li><span>Jaket pelampung</span><span>' + k.pelampung + ' unit standar</span></li>' +
      '<li><span>Status giliran</span><span><span class="badge ' + (k.status === 'siap' ? 'badge-ok' : st.c) + '">' + esc(T.labelGiliran(k)) + '</span></span></li></ul>' +
      '<p class="small muted" style="margin-bottom:.5rem">Layanan yang dilayani</p><p>' + layanan + '</p>' +
      '<div class="btn-row">' + pesan + '<button type="button" class="btn btn-ghost" data-close>Tutup</button></div>';
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  /* ---------- Tab generik ---------- */
  function initTabs(root, onChange) {
    const tabs = $$('[role="tab"]', root);
    function select(tab, focus) {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        const p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
      if (onChange) onChange(tab.dataset.tab);
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        let n = null;
        if (e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
    return select;
  }

  /* ---------- Validasi form ---------- */
  function setErr(input, msg) {
    const f = input.closest('.field');
    if (!f) return !msg;
    f.classList.toggle('invalid', !!msg);
    let m = $('.error-msg', f);
    if (!m) { m = document.createElement('span'); m.className = 'error-msg'; m.id = 'err-' + (input.id || input.name); f.appendChild(m); }
    m.textContent = msg || '';
    if (msg) input.setAttribute('aria-describedby', m.id); else input.removeAttribute('aria-describedby');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  const validWA = (v) => /^(\+?62|0)8\d{8,12}$/.test(String(v).replace(/[\s-]/g, ''));
  const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const validPass = (v) => v.length >= 6 && /[A-Za-z]/.test(v) && /\d/.test(v);
  function focusFirstInvalid(form) {
    const el = $('.field.invalid input, .field.invalid select, .field.invalid textarea', form);
    if (el) el.focus();
  }

  /* ---------- Umum: tema, navigasi, sesi ---------- */
  function initChrome() {
    const nav = $('#nav'), toggle = $('#navToggle');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open);
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); } });
      window.addEventListener('resize', () => { if (window.innerWidth > 1000) { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); } });
    }
    const th = $('#themeToggle');
    if (th) th.addEventListener('click', () => {
      const dark = document.documentElement.dataset.theme === 'dark' ||
        (!document.documentElement.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);
      const next = dark ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      T.Store.set('theme', next);
    });
    $$('[data-year]').forEach((e) => { e.textContent = new Date().getFullYear(); });
    $$('[data-wa]').forEach((e) => { e.textContent = CONFIG.waTampil; });

    document.addEventListener('click', (e) => {
      const d = e.target.closest('[data-detail]');
      if (d) { openBoatDialog(d.dataset.detail); return; }
      const dlg = $('#boatDialog');
      if (dlg && (e.target.closest('[data-close]') || e.target === dlg)) dlg.close();
    });

    // Sesi & tautan akun di header
    const link = $('#authLink');
    function refreshAuth() {
      const u = T.currentUser();
      if (link) link.textContent = u ? u.nama.split(' ')[0] : 'Masuk / Daftar';
      if (link && u) link.setAttribute('title', 'Akun: ' + u.email);
    }
    T.ensureSeedUsers().then(() => {
      if (T.sessionExpired()) { T.endSession(); toast('Sesi berakhir karena tidak aktif 10 menit. Silakan masuk lagi.', 'bad'); }
      refreshAuth();
      document.dispatchEvent(new Event('tm:ready'));
    });
    let last = 0;
    ['click', 'keydown', 'touchstart', 'scroll'].forEach((ev) => document.addEventListener(ev, () => {
      const now = Date.now();
      if (now - last > 15000) { last = now; T.touchSession(); }
    }, { passive: true }));
    setInterval(() => {
      if (T.sessionExpired()) {
        T.endSession(); toast('Sesi berakhir karena tidak aktif 10 menit.', 'bad');
        if (['akun', 'admin'].includes(document.body.dataset.page)) setTimeout(() => location.reload(), 1500);
        refreshAuth();
      }
    }, 30000);
  }

  const pages = {};

  /* ======================================================================
     BERANDA
     ====================================================================== */
  pages.index = function () {
    $('#layananGrid').innerHTML = T.LAYANAN.map((l, i) =>
      '<article class="card service-card"><div class="service-art">' + serviceArt(l.art, i + 1) + '</div><div class="service-body">' +
      '<h3>' + esc(l.nama) + '</h3><div class="price">' + rupiah(l.tarif) + ' <small>' + esc(l.satuan) + '</small></div>' +
      '<p class="muted small" style="margin:0">' + esc(l.ringkas) + '</p><ul>' + l.poin.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul>' +
      '<a class="btn btn-primary" href="pesan.html?layanan=' + l.id + '">Pesan Sekarang</a></div></article>').join('');

    const queue = T.antreanLengkap();
    $('#queuePreview').innerHTML = queue.slice(0, 6).map(boatCard).join('');
    const siap = queue.filter((k) => k.status === 'siap').length;
    $('#statSiap').textContent = siap;
    $('#statArmada').textContent = queue.length;

    // Kalkulator tarif cepat
    const f = $('#calc'), sel = $('#cLayanan', f), jml = $('#cJumlah', f), kul = $('#cKuliner', f);
    sel.innerHTML = T.LAYANAN.map((l) => '<option value="' + l.id + '">' + esc(l.nama) + ' — ' + rupiah(l.tarif) + '</option>').join('');
    function calc() {
      const l = T.layananById(sel.value);
      let n = Math.max(1, Math.min(CONFIG.maxKapasitas, parseInt(jml.value, 10) || 1));
      const kulOk = l.id !== 'kuliner';
      $('#cKulinerWrap').hidden = !kulOk;
      const hit = T.hitung(l.id, n, kulOk && kul.checked);
      $('#cTotal').textContent = rupiah(hit.total);
      $('#cRincian').textContent = l.mode === 'perorang' ? n + ' × ' + rupiah(l.tarif) + (hit.tambah ? ' + kuliner ' + rupiah(hit.tambah) : '') : rupiah(l.tarif) + ' per ' + l.satuan.replace('/ ', '') + (hit.tambah ? ' + kuliner ' + rupiah(hit.tambah) : '');
      const warn = $('#cWarn');
      const bad = l.min > 1 && n < l.min;
      warn.hidden = !bad;
      warn.innerHTML = bad ? notice('warn', 'Penyeberangan reguler minimal <b>' + l.min + ' penumpang</b>.') : '';
      const next = T.antreanLengkap().find((k) => k.status === 'siap' && k.kapasitas >= n);
      $('#cKlotok').textContent = next ? next.id + ' ' + next.nama + ' (' + T.labelGiliran(next) + ')' : 'Belum ada yang siap';
      const go = $('#cGo');
      go.href = 'pesan.html?layanan=' + l.id + '&jumlah=' + n + (kul.checked && kulOk ? '&kuliner=1' : '');
      go.setAttribute('aria-disabled', bad ? 'true' : 'false');
    }
    f.addEventListener('input', calc); f.addEventListener('change', calc);
    $$('[data-step]', f).forEach((b) => b.addEventListener('click', () => { jml.value = Math.max(1, Math.min(CONFIG.maxKapasitas, (parseInt(jml.value, 10) || 1) + Number(b.dataset.step))); calc(); }));
    f.addEventListener('submit', (e) => e.preventDefault());
    calc();

    $('#cekForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = $('#cekKode').value.trim();
      if (!v) { setErr($('#cekKode'), 'Masukkan kode booking, contoh TMS-202612-0101.'); return; }
      location.href = 'pembayaran.html?kode=' + encodeURIComponent(v);
    });
  };

  /* ======================================================================
     ARMADA & JADWAL
     ====================================================================== */
  pages.armada = function () {
    const q = $('#q'), fs = $('#fStatus'), fl = $('#fLayanan'), list = $('#boatList'), more = $('#more'), info = $('#resultInfo');
    q.value = params.get('q') || '';
    fs.value = params.get('status') || '';
    fl.innerHTML = '<option value="">Semua layanan</option>' + T.LAYANAN.map((l) => '<option value="' + l.id + '">' + esc(l.nama) + '</option>').join('');
    fl.value = params.get('layanan') || '';
    let shown = 12, view = 'armada';

    function haystack(k) {
      return [k.id, k.nama, k.sopir, k.kapasitas + ' orang'].concat(k.layanan.map((id) => { const l = T.layananById(id); return l.nama + ' ' + l.rute + ' ' + id; })).join(' ').toLowerCase();
    }
    function filtered() {
      const toks = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      return T.antreanLengkap().filter((k) => {
        if (fs.value && k.status !== fs.value) return false;
        if (fl.value && !k.layanan.includes(fl.value)) return false;
        const h = haystack(k);
        return toks.every((t) => h.includes(t));
      });
    }
    function render() {
      const res = filtered();
      const url = new URL(location.href);
      ['q', 'status', 'layanan'].forEach((p) => url.searchParams.delete(p));
      if (q.value) url.searchParams.set('q', q.value);
      if (fs.value) url.searchParams.set('status', fs.value);
      if (fl.value) url.searchParams.set('layanan', fl.value);
      try { history.replaceState(null, '', url); } catch (e) { /* abaikan */ }
      info.textContent = res.length + ' dari ' + CONFIG.jumlahArmada + ' armada';
      if (!res.length) {
        list.className = '';
        list.innerHTML = '<div class="empty">' + ICON.empty + '<p><b>Jadwal belum tersedia</b> untuk kata kunci tersebut.</p><p class="small">Coba kata kunci lain seperti “Bandara”, “Mentaya Seberang”, atau nama pengemudi.</p></div>';
        more.hidden = true; return;
      }
      if (view === 'armada') {
        list.className = 'boat-list';
        list.innerHTML = res.slice(0, shown).map(boatCard).join('');
        more.hidden = res.length <= shown;
      } else {
        list.className = '';
        const rows = res.slice(0, shown).map((k) => {
          const st = T.STATUS_KLOTOK[k.status];
          return '<li class="queue-item"><span class="queue-no" title="Posisi antrean">' + k.posisi + '</span><div><b>' + esc(k.id) + ' · ' + esc(k.nama) + '</b>' +
            '<div class="small muted">' + esc(k.sopir) + ' · ' + k.kapasitas + ' orang' + (k.status === 'siap' ? ' · estimasi berangkat ' + T.estimasiBerangkat(k.giliran) : '') + '</div></div>' +
            '<span class="badge ' + (k.status === 'siap' ? 'badge-ok' : st.c) + '">' + esc(T.labelGiliran(k)) + '</span></li>';
        }).join('');
        list.innerHTML = '<ol class="queue-list">' + rows + '</ol>';
        more.hidden = res.length <= shown;
      }
    }
    const select = initTabs($('#viewTabs'), (v) => { view = v; shown = 12; render(); });
    select($('[data-tab="armada"]', $('#viewTabs')));
    [q, fs, fl].forEach((el) => el.addEventListener('input', () => { shown = 12; render(); }));
    $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); shown = 12; render(); });
    more.addEventListener('click', () => { shown += 12; render(); });
    $('#reset').addEventListener('click', () => { q.value = ''; fs.value = ''; fl.value = ''; shown = 12; render(); q.focus(); });
    render();
  };

  /* ======================================================================
     PEMESANAN
     ====================================================================== */
  pages.pesan = function () {
    const form = $('#bookForm');
    const el = (id) => document.getElementById(id);
    let layananId = T.layananById(params.get('layanan')) ? params.get('layanan') : 'reguler';

    el('layananChoices').innerHTML = T.LAYANAN.map((l) =>
      '<div class="choice"><input type="radio" name="layanan" id="l-' + l.id + '" value="' + l.id + '"' + (l.id === layananId ? ' checked' : '') + '>' +
      '<label for="l-' + l.id + '">' + esc(l.nama) + '<small>' + rupiah(l.tarif) + ' ' + esc(l.satuan) + '</small></label></div>').join('');
    el('metodeChoices').innerHTML = T.METODE.map((m, i) =>
      '<div class="choice"><input type="radio" name="metode" id="m-' + m.id + '" value="' + m.id + '"' + (i === 0 ? ' checked' : '') + '>' +
      '<label for="m-' + m.id + '">' + esc(m.nama) + '<small>' + esc(m.ket) + '</small></label></div>').join('');
    el('rm').innerHTML = '<option value="">— Pilih tempat singgah —</option>' + T.RM.map((r) => '<option value="' + r.id + '">' + esc(r.nama) + ' — ' + esc(r.ket) + '</option>').join('');
    el('tanggal').min = T.todayISO();
    el('tanggal').value = params.get('tanggal') || T.todayISO();
    el('jumlah').value = Math.max(1, Math.min(CONFIG.maxKapasitas, parseInt(params.get('jumlah'), 10) || 3));
    el('kuliner').checked = params.get('kuliner') === '1';
    const wantedBoat = params.get('klotok');

    // Isi otomatis jika sudah login (alur alternatif UCD00 no. 7)
    T.ensureSeedUsers().then(() => {
      const u = T.currentUser();
      if (u && u.role !== 'admin') {
        el('nama').value = u.nama; el('wa').value = u.wa || '';
        el('autofill').innerHTML = notice('ok', 'Data nama dan nomor WhatsApp terisi otomatis dari akun <b>' + esc(u.email) + '</b>.');
      }
    });

    function jamOptions() {
      const now = new Date();
      const isToday = el('tanggal').value === T.todayISO();
      const slots = T.jamSlots();
      const prev = el('jam').value;
      el('jam').innerHTML = slots.map((s) => {
        const past = isToday && (parseInt(s, 10) <= now.getHours());
        return '<option value="' + s + '"' + (past ? ' disabled' : '') + '>' + s.replace(':', '.') + ' WIB</option>';
      }).join('');
      const firstOk = $$('option:not([disabled])', el('jam'))[0];
      if (!firstOk) {
        const t = new Date(); t.setDate(t.getDate() + 1); el('tanggal').value = T.isoDate(t); jamOptions(); return;
      }
      el('jam').value = prev && !$('option[value="' + prev + '"]', el('jam')).disabled ? prev : firstOk.value;
    }

    function klotokOptions() {
      const n = parseInt(el('jumlah').value, 10) || 1;
      const prev = el('klotok').value || wantedBoat || '';
      const ok = T.antreanLengkap().filter((k) => k.status === 'siap' && k.kapasitas >= n);
      el('klotok').innerHTML = '<option value="">Otomatis — giliran berikutnya</option>' + ok.map((k) =>
        '<option value="' + k.id + '">' + esc(k.id) + ' ' + esc(k.nama) + ' (Giliran #' + k.giliran + ', ' + k.kapasitas + ' org)</option>').join('');
      el('klotok').value = ok.some((k) => k.id === prev) ? prev : '';
      return ok;
    }

    function current() {
      const l = T.layananById(form.layanan.value);
      const n = parseInt(el('jumlah').value, 10) || 0;
      const kul = l.id !== 'kuliner' && el('kuliner').checked;
      return { l, n, kul, hit: T.hitung(l.id, n, kul) };
    }

    function update() {
      const { l, n, kul, hit } = current();
      el('kulinerWrap').hidden = l.id === 'kuliner';
      el('rmWrap').hidden = !(kul || l.id === 'kuliner');
      el('minInfo').textContent = l.min > 1 ? 'Minimal ' + l.min + ' penumpang untuk layanan ini.' : 'Maksimal ' + CONFIG.maxKapasitas + ' penumpang per klotok.';
      const ok = klotokOptions();
      const pick = el('klotok').value ? ok.find((k) => k.id === el('klotok').value) : ok[0];
      el('sLayanan').textContent = l.nama;
      el('sJumlah').textContent = n + ' penumpang';
      el('sTarif').textContent = l.mode === 'perorang' ? n + ' × ' + rupiah(l.tarif) : rupiah(l.tarif);
      el('sKuliner').textContent = rupiah(hit.tambah);
      el('sKlotok').textContent = pick ? pick.id + ' ' + pick.nama : 'Belum ada yang siap';
      el('sJam').textContent = T.tglIndo(el('tanggal').value) + ', ' + (el('jam').value || '-').replace(':', '.');
      el('sTotal').textContent = rupiah(hit.total);
    }

    jamOptions();
    form.addEventListener('input', update);
    form.addEventListener('change', (e) => { if (e.target.id === 'tanggal') jamOptions(); update(); });
    $$('[data-step]', form).forEach((b) => b.addEventListener('click', () => {
      el('jumlah').value = Math.max(1, Math.min(CONFIG.maxKapasitas, (parseInt(el('jumlah').value, 10) || 1) + Number(b.dataset.step))); update();
    }));
    if (wantedBoat) {
      const k = T.klotokById(wantedBoat);
      if (!k) el('boatNote').innerHTML = notice('warn', 'Klotok <b>' + esc(wantedBoat) + '</b> tidak ditemukan.');
      else if (k.status !== 'siap') el('boatNote').innerHTML = notice('warn', '<b>' + esc(k.nama) + '</b> sedang ' + esc(T.STATUS_KLOTOK[k.status].t.toLowerCase()) + ' dan tidak tersedia untuk dipesan. Sistem akan memilihkan klotok berikutnya.');
      else el('boatNote').innerHTML = notice('info', 'Anda memilih <b>' + esc(k.id) + ' ' + esc(k.nama) + '</b> (pengemudi ' + esc(k.sopir) + ').');
    }
    update();

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const { l, n, kul, hit } = current();
      let good = true;
      const ok = klotokOptions();
      good = setErr(el('jumlah'), !n ? 'Isi jumlah penumpang.' : n < l.min ? 'Minimal ' + l.min + ' penumpang untuk ' + l.nama + '.' : n > CONFIG.maxKapasitas ? 'Maksimal ' + CONFIG.maxKapasitas + ' penumpang.' : '') && good;
      good = setErr(el('nama'), el('nama').value.trim().length < 3 ? 'Nama pemesan minimal 3 huruf.' : '') && good;
      good = setErr(el('wa'), !validWA(el('wa').value) ? 'Nomor WhatsApp tidak valid, contoh 081234567890.' : '') && good;
      good = setErr(el('rm'), (kul || l.id === 'kuliner') && !el('rm').value ? 'Pilih tempat singgah kuliner.' : '') && good;
      good = setErr(el('tanggal'), !el('tanggal').value || el('tanggal').value < T.todayISO() ? 'Pilih tanggal hari ini atau setelahnya.' : '') && good;
      const pick = el('klotok').value ? ok.find((k) => k.id === el('klotok').value) : ok[0];
      if (!pick) { good = false; el('boatNote').innerHTML = notice('bad', 'Belum ada klotok siap untuk ' + n + ' penumpang saat ini. Coba kurangi jumlah penumpang atau coba beberapa saat lagi.'); }
      if (!good) { focusFirstInvalid(form); toast('Periksa kembali isian yang bertanda merah.', 'bad'); return; }

      const u = T.currentUser();
      const rm = T.RM.find((r) => r.id === el('rm').value);
      const p = {
        kode: T.nextKode(), layananId: l.id, layananNama: l.nama, jumlah: n, kuliner: kul,
        rmNama: rm && (kul || l.id === 'kuliner') ? rm.nama : '', tanggal: el('tanggal').value, jam: el('jam').value,
        nama: el('nama').value.trim(), wa: el('wa').value.trim(), metode: form.metode.value, klotokId: pick.id,
        total: hit.total, status: 'menunggu-bayar', dibuat: new Date().toISOString(), bukti: '',
        catatan: el('catatan').value.trim(), userEmail: u ? u.email : ''
      };
      const all = T.getPesanan(); all.unshift(p); T.savePesanan(all);
      showTicket(p, pick);
    });

    function showTicket(p, k) {
      const metode = T.METODE.find((m) => m.id === p.metode);
      const wa = 'https://wa.me/' + CONFIG.waCenter + '?text=' + encodeURIComponent('Halo Taxi Mentaya, saya sudah memesan.\nKode: ' + p.kode + '\nLayanan: ' + p.layananNama + '\nTotal: ' + rupiah(p.total));
      el('formArea').hidden = true;
      const box = el('ticketArea');
      box.hidden = false;
      box.innerHTML =
        '<div class="ticket"><p class="eyebrow">Pesanan berhasil dibuat</p><div class="ticket-code" id="kodeOut">' + esc(p.kode) + '</div>' +
        '<p class="muted">Simpan kode ini untuk pembayaran dan cek status.</p>' +
        '<ul class="info-list" style="margin:1rem 0">' +
        '<li><span>Layanan</span><span>' + esc(p.layananNama) + '</span></li>' +
        '<li><span>Penumpang</span><span>' + p.jumlah + ' orang</span></li>' +
        '<li><span>Jadwal</span><span>' + esc(T.tglIndo(p.tanggal)) + ', ' + esc(p.jam.replace(':', '.')) + ' WIB</span></li>' +
        '<li><span>Klotok bertugas</span><span>' + esc(k.id) + ' ' + esc(k.nama) + ' · ' + esc(k.sopir) + '</span></li>' +
        (p.rmNama ? '<li><span>Singgah kuliner</span><span>' + esc(p.rmNama) + '</span></li>' : '') +
        '<li><span>Pemesan</span><span>' + esc(p.nama) + ' · ' + esc(p.wa) + '</span></li>' +
        '<li><span>Metode bayar</span><span>' + esc(metode.nama) + '</span></li>' +
        '<li><span>Total tagihan</span><span style="font-size:1.2rem">' + rupiah(p.total) + '</span></li></ul>' +
        notice('info', p.metode === 'tunai' ? 'Bayar tunai langsung ke pengemudi di dermaga sebelum berangkat.' : 'Silakan lakukan pembayaran, lalu unggah bukti di halaman pembayaran. Pembayaran dilakukan lewat kanal eksternal, bukan langsung di situs ini.') +
        '<div class="btn-row" style="margin-top:1.25rem"><a class="btn btn-primary" href="pembayaran.html?kode=' + encodeURIComponent(p.kode) + '">Lanjut ke pembayaran</a>' +
        '<a class="btn btn-ghost" href="' + wa + '" target="_blank" rel="noopener">Kirim ke WhatsApp</a>' +
        '<button type="button" class="btn btn-ghost no-print" id="printBtn">Cetak tiket</button>' +
        '<a class="btn btn-ghost" href="pesan.html">Pesan lagi</a></div></div>';
      $('#printBtn').addEventListener('click', () => window.print());
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      box.setAttribute('tabindex', '-1'); box.focus({ preventScroll: true });
    }
  };

  /* ======================================================================
     PEMBAYARAN & CEK BOOKING
     ====================================================================== */
  pages.pembayaran = function () {
    const out = $('#result'), form = $('#cekForm'), input = $('#kode');
    const steps = ['Dipesan', 'Dibayar', 'Diverifikasi', 'Berangkat'];
    function level(p) { return { 'menunggu-bayar': 1, ditolak: 1, 'menunggu-verifikasi': 2, lunas: 3, dibatalkan: 0 }[p.status] || 1; }

    function render(kode) {
      const p = T.cariPesanan(kode);
      if (!p) { out.innerHTML = '<div class="empty">' + ICON.empty + '<p><b>Kode booking tidak ditemukan.</b></p><p class="small">Periksa kembali penulisan kode, contoh <span class="nowrap">TMS-202612-0101</span>.</p></div>'; return; }
      const st = T.STATUS_PESANAN[p.status];
      const k = T.klotokById(p.klotokId);
      const m = T.METODE.find((x) => x.id === p.metode);
      const lv = level(p);
      const canPay = ['menunggu-bayar', 'ditolak'].includes(p.status);
      out.innerHTML =
        '<div class="layout-2"><div class="stack" style="--stack:1.25rem"><div class="card"><div style="display:flex;flex-wrap:wrap;gap:.5rem;justify-content:space-between;align-items:center"><div><p class="eyebrow" style="margin:0">Kode booking</p><div class="ticket-code">' + esc(p.kode) + '</div></div><span class="badge ' + st.c + '">' + st.t + '</span></div>' +
        '<ol class="timeline" style="margin-top:1.25rem" aria-label="Progres pesanan">' + steps.map((s, i) => '<li class="' + (i < lv ? 'done' : '') + '">' + s + '</li>').join('') + '</ol></div>' +
        '<div class="card"><h2 class="card-title">Rincian pesanan</h2><ul class="info-list">' +
        '<li><span>Layanan</span><span>' + esc(p.layananNama) + '</span></li><li><span>Penumpang</span><span>' + p.jumlah + ' orang</span></li>' +
        '<li><span>Jadwal</span><span>' + esc(T.tglIndo(p.tanggal)) + ', ' + esc(p.jam.replace(':', '.')) + ' WIB</span></li>' +
        '<li><span>Klotok bertugas</span><span>' + (k ? esc(k.id + ' ' + k.nama) : esc(p.klotokId)) + '</span></li>' +
        (p.rmNama ? '<li><span>Singgah kuliner</span><span>' + esc(p.rmNama) + '</span></li>' : '') +
        '<li><span>Pemesan</span><span>' + esc(p.nama) + '</span></li><li><span>Metode bayar</span><span>' + esc(m ? m.nama : p.metode) + '</span></li>' +
        (p.bukti ? '<li><span>Bukti bayar</span><span>' + esc(p.bukti) + '</span></li>' : '') +
        '<li><span>Total tagihan</span><span style="font-size:1.2rem">' + rupiah(p.total) + '</span></li></ul></div></div>' +
        '<aside class="stack" style="--stack:1rem" id="payArea"></aside></div>';
      const area = $('#payArea');
      if (p.status === 'lunas') area.innerHTML = '<div class="card">' + notice('ok', 'Pembayaran sudah diverifikasi. Datang ke dermaga sesuai jadwal dan tunjukkan kode booking.') + '</div>';
      else if (p.status === 'dibatalkan') area.innerHTML = '<div class="card">' + notice('bad', 'Pesanan ini dibatalkan.') + '</div>';
      else if (p.status === 'menunggu-verifikasi') area.innerHTML = '<div class="card">' + notice('info', 'Bukti pembayaran diterima dan sedang diverifikasi pengurus. Notifikasi WhatsApp akan dikirim maksimal 1 menit setelah verifikasi.') + '</div>';
      if (canPay) payForm(p, area);
    }

    function payForm(p, area) {
      area.innerHTML = '<form class="card sticky" id="payForm" novalidate><h2 class="card-title">Konfirmasi pembayaran</h2>' +
        (p.status === 'ditolak' ? notice('bad', 'Bukti sebelumnya ditolak. Unggah bukti yang jelas.') + '<br>' : '') +
        '<div class="stack" style="--stack:1rem">' +
        '<div class="field"><label for="tglBayar">Tanggal bayar</label><input type="date" id="tglBayar" value="' + T.todayISO() + '" max="' + T.todayISO() + '"></div>' +
        '<div class="field"><label for="mBayar">Metode bayar</label><select id="mBayar">' + T.METODE.map((m) => '<option value="' + m.id + '"' + (m.id === p.metode ? ' selected' : '') + '>' + esc(m.nama) + '</option>').join('') + '</select></div>' +
        '<div id="howTo"></div>' +
        '<div class="field" id="fileWrap"><label for="bukti">Unggah bukti <span class="hint">(JPG/PNG/PDF, maks. 2 MB)</span></label><input type="file" id="bukti" accept="image/*,application/pdf"></div>' +
        '<div class="field"><label for="cat">Catatan jemput <span class="hint">(opsional)</span></label><textarea id="cat" rows="3" placeholder="Contoh: jemput di Dermaga Icon Jelawat pukul 09.00">' + esc(p.catatan || '') + '</textarea></div>' +
        '<button class="btn btn-accent btn-block" type="submit">Kirim konfirmasi</button></div></form>';
      const mb = $('#mBayar'), how = $('#howTo');
      function hint() {
        const v = mb.value;
        how.innerHTML = v === 'tunai' ? notice('info', 'Bayar tunai ke pengemudi di dermaga. Tidak perlu unggah bukti.')
          : v === 'qris' ? notice('info', 'Scan QRIS resmi persatuan (tersedia di dermaga/WhatsApp pengurus), bayar <b>' + rupiah(p.total) + '</b>, lalu unggah tangkapan layar.')
            : notice('info', 'Transfer <b>' + rupiah(p.total) + '</b> ke ' + esc(CONFIG.rekening) + ', lalu unggah bukti transfer.');
        $('#fileWrap').hidden = v === 'tunai';
      }
      mb.addEventListener('change', hint); hint();
      $('#payForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const f = $('#bukti').files[0];
        let good = setErr($('#tglBayar'), !$('#tglBayar').value ? 'Pilih tanggal bayar.' : '');
        if (mb.value !== 'tunai') {
          let msg = '';
          if (!f) msg = 'Unggah bukti pembayaran.';
          else if (f.size > 2 * 1024 * 1024) msg = 'Ukuran file maksimal 2 MB.';
          else if (!/^(image\/|application\/pdf)/.test(f.type)) msg = 'Format harus gambar atau PDF.';
          good = setErr($('#bukti'), msg) && good;
        }
        if (!good) { focusFirstInvalid($('#payForm')); return; }
        const all = T.getPesanan(); const t = all.find((x) => x.kode === p.kode);
        t.status = 'menunggu-verifikasi'; t.metode = mb.value; t.tglBayar = $('#tglBayar').value;
        t.bukti = f ? f.name : 'Tunai di dermaga'; t.catatan = $('#cat').value.trim();
        T.savePesanan(all);
        toast('Konfirmasi terkirim. Menunggu verifikasi pengurus.', 'ok');
        render(p.kode);
      });
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!setErr(input, input.value.trim() ? '' : 'Masukkan kode booking.')) return;
      history.replaceState(null, '', '?kode=' + encodeURIComponent(input.value.trim()));
      render(input.value.trim());
    });
    if (params.get('kode')) { input.value = params.get('kode'); render(input.value); }
  };

  /* ======================================================================
     AKUN (masuk, daftar, dashboard pengguna)
     ====================================================================== */
  pages.akun = function () {
    const root = $('#akunRoot');
    const KEC = ['Mentaya Hilir Selatan', 'Mentaya Hilir Utara', 'Baamang', 'Ketapang', 'Lainnya'];

    function view() {
      const u = T.currentUser();
      if (u) return dashboard(u);
      authView();
    }

    function authView() {
      root.innerHTML =
        '<div class="tabs" role="tablist" aria-label="Masuk atau daftar" id="authTabs">' +
        '<button class="tab" role="tab" id="t-login" aria-controls="p-login" data-tab="login" aria-selected="true">Masuk</button>' +
        '<button class="tab" role="tab" id="t-daftar" aria-controls="p-daftar" data-tab="daftar" aria-selected="false" tabindex="-1">Daftar akun</button></div>' +
        '<section class="tab-panel" id="p-login" role="tabpanel" aria-labelledby="t-login">' + loginHTML() + '</section>' +
        '<section class="tab-panel" id="p-daftar" role="tabpanel" aria-labelledby="t-daftar" hidden>' + registerHTML() + '</section>';
      const select = initTabs($('#authTabs'));
      if (params.get('tab') === 'daftar') select($('#t-daftar'));
      bindLogin(); bindRegister();
    }

    function loginHTML() {
      return '<div class="layout-2"><form class="card stack" id="loginForm" novalidate style="--stack:1rem"><h2 class="card-title">Masuk ke akun</h2>' +
        '<div class="field"><label for="lEmail">Email / Username</label><input type="email" id="lEmail" autocomplete="username" inputmode="email"></div>' +
        '<div class="field"><label for="lPass">Password</label><input type="password" id="lPass" autocomplete="current-password"></div>' +
        '<div id="loginMsg"></div><button class="btn btn-primary btn-block" type="submit">Masuk</button></form>' +
        '<aside class="card"><h3 class="card-title">Akun demo</h3><p class="small muted">Data tersimpan di browser ini saja. Gunakan akun berikut untuk mencoba peran berbeda:</p>' +
        '<ul class="info-list small"><li><span>Pengurus</span><span>admin@taximentaya.com<br>admin123</span></li>' +
        '<li><span>Pengemudi</span><span>opik@contoh.com<br>demo123</span></li><li><span>Penumpang</span><span>penumpang@contoh.com<br>demo123</span></li></ul></aside></div>';
    }

    function bindLogin() {
      $('#loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const em = $('#lEmail'), pw = $('#lPass');
        let good = setErr(em, validEmail(em.value.trim()) ? '' : 'Gunakan format email yang valid.');
        good = setErr(pw, pw.value ? '' : 'Password wajib diisi.') && good;
        if (!good) return;
        await T.ensureSeedUsers();
        const u = T.getUsers().find((x) => x.email.toLowerCase() === em.value.trim().toLowerCase());
        const h = await T.hashPass(pw.value);
        if (!u || u.passHash !== h) { $('#loginMsg').innerHTML = notice('bad', 'Email atau password salah.'); return; }
        T.startSession(u.id);
        const next = params.get('next');
        if (u.role === 'admin' && !next) location.href = 'admin.html';
        else if (next && /^[a-z]+\.html$/.test(next)) location.href = next;
        else location.reload();
      });
    }

    function registerHTML() {
      return '<form class="stack" id="regForm" novalidate style="--stack:1.25rem"><div class="grid grid-2" style="align-items:start">' +
        '<fieldset class="legend-box"><legend>Data identitas</legend><div class="stack" style="--stack:.9rem">' +
        '<div class="field"><label for="rNama">Nama lengkap <span class="req">*</span></label><input type="text" id="rNama" autocomplete="name"></div>' +
        '<div class="field"><label for="rNik">NIK / identitas <span class="hint">(opsional)</span></label><input type="text" id="rNik" inputmode="numeric" maxlength="16"></div>' +
        '<div class="field"><label for="rRole">Peran pengguna <span class="req">*</span></label><select id="rRole"><option value="penumpang">Penumpang</option><option value="pengemudi">Pengemudi klotok</option></select></div>' +
        '<div class="field"><label for="rKec">Kecamatan</label><select id="rKec">' + KEC.map((k) => '<option>' + k + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="rKel">Kelurahan / desa</label><input type="text" id="rKel" placeholder="Mentaya Seberang"></div>' +
        '<div class="field"><label for="rWa">No. WhatsApp <span class="req">*</span></label><input type="tel" id="rWa" inputmode="tel" placeholder="0812xxxxxxxx" autocomplete="tel"></div>' +
        '<div class="field"><label for="rDar">Kontak darurat</label><input type="tel" id="rDar" inputmode="tel"></div></div></fieldset>' +
        '<fieldset class="legend-box" id="boatFields"><legend>Data armada klotok</legend><div class="stack" style="--stack:.9rem">' +
        '<p class="small muted" style="margin:0">Khusus pengemudi. Data akan diverifikasi pengurus persatuan.</p>' +
        '<div class="field"><label for="bNama">Nama klotok</label><input type="text" id="bNama" placeholder="KM. Berkah Mentaya"></div>' +
        '<div class="field"><label for="bNo">Nomor lambung</label><input type="text" id="bNo" placeholder="KM-01"></div>' +
        '<div class="field"><label for="bKap">Kapasitas maksimal</label><input type="number" id="bKap" min="1" max="12" value="12"></div>' +
        '<div class="field"><label for="bPel">Jumlah pelampung</label><input type="number" id="bPel" min="0" max="30" value="12"></div>' +
        '<div class="field"><label for="bRute">Rute utama</label><select id="bRute">' + T.LAYANAN.map((l) => '<option>' + esc(l.rute) + '</option>').join('') + '</select></div></div></fieldset></div>' +
        '<fieldset class="legend-box"><legend>Akun login</legend><div class="form-grid">' +
        '<div class="field full"><label for="rEmail">Email / Username <span class="req">*</span></label><input type="email" id="rEmail" autocomplete="email" inputmode="email"><span class="hint">Satu email untuk satu akun.</span></div>' +
        '<div class="field"><label for="rPass">Password <span class="req">*</span></label><input type="password" id="rPass" autocomplete="new-password"><span class="hint">Minimal 6 karakter, kombinasi huruf dan angka.</span></div>' +
        '<div class="field"><label for="rPass2">Ulangi password <span class="req">*</span></label><input type="password" id="rPass2" autocomplete="new-password"></div></div></fieldset>' +
        '<div id="regMsg"></div><div class="btn-row"><button class="btn btn-primary" type="submit">Daftar akun</button><button class="btn btn-ghost" type="reset">Reset</button></div></form>';
    }

    function bindRegister() {
      const f = $('#regForm'), role = $('#rRole'), boat = $('#boatFields');
      const sync = () => { boat.hidden = role.value !== 'pengemudi'; };
      role.addEventListener('change', sync); f.addEventListener('reset', () => setTimeout(sync, 0)); sync();
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        await T.ensureSeedUsers();
        const g = (id) => $('#' + id).value.trim();
        const users = T.getUsers();
        let ok = setErr($('#rNama'), g('rNama').length < 3 ? 'Nama minimal 3 huruf.' : '');
        ok = setErr($('#rWa'), validWA(g('rWa')) ? '' : 'Nomor WhatsApp tidak valid.') && ok;
        ok = setErr($('#rEmail'), !validEmail(g('rEmail')) ? 'Format email tidak valid.' : users.some((u) => u.email.toLowerCase() === g('rEmail').toLowerCase()) ? 'Email ini sudah terdaftar.' : '') && ok;
        ok = setErr($('#rPass'), validPass($('#rPass').value) ? '' : 'Minimal 6 karakter, kombinasi huruf dan angka.') && ok;
        ok = setErr($('#rPass2'), $('#rPass2').value === $('#rPass').value ? '' : 'Password tidak sama.') && ok;
        if (role.value === 'pengemudi') {
          ok = setErr($('#bNama'), g('bNama') ? '' : 'Nama klotok wajib diisi untuk pengemudi.') && ok;
          ok = setErr($('#bNo'), g('bNo') ? '' : 'Nomor lambung wajib diisi.') && ok;
        }
        if (!ok) { focusFirstInvalid(f); return; }
        const u = {
          id: 'u-' + Date.now().toString(36), nama: g('rNama'), email: g('rEmail').toLowerCase(), role: role.value,
          wa: g('rWa'), nik: g('rNik'), kecamatan: $('#rKec').value, kelurahan: g('rKel'), darurat: g('rDar'),
          passHash: await T.hashPass($('#rPass').value), dibuat: new Date().toISOString()
        };
        if (role.value === 'pengemudi') u.klotok = { nama: g('bNama'), no: g('bNo'), kapasitas: g('bKap'), pelampung: g('bPel'), rute: $('#bRute').value, verifikasi: false };
        users.push(u); T.saveUsers(users); T.startSession(u.id);
        toast('Akun berhasil dibuat. Selamat datang, ' + u.nama.split(' ')[0] + '!', 'ok');
        view();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    function dashboard(u) {
      const roleName = { admin: 'Pengurus / Admin', pengemudi: 'Pengemudi klotok', penumpang: 'Penumpang' }[u.role];
      const mine = T.getPesanan().filter((p) => (u.email && p.userEmail === u.email) || (u.klotokId && p.klotokId === u.klotokId));
      let driver = '';
      if (u.role === 'pengemudi') {
        const k = u.klotokId ? T.klotokById(u.klotokId) : null;
        if (k) {
          const st = T.STATUS_KLOTOK[k.status];
          driver = '<div class="card"><h2 class="card-title">Giliran di dermaga</h2><div style="display:flex;gap:1rem;align-items:center;flex-wrap:wrap"><span class="queue-no" style="min-width:3.25rem;height:3.25rem;font-size:1.4rem">' + (k.giliran || '–') + '</span>' +
            '<div><b>' + esc(k.id + ' ' + k.nama) + '</b><div><span class="badge ' + (k.status === 'siap' ? 'badge-ok' : st.c) + '">' + esc(T.labelGiliran(k)) + '</span></div></div></div>' +
            '<div class="btn-row" style="margin-top:1rem">' + (k.status !== 'siap' ? '<button class="btn btn-primary" data-set="siap">Saya siap berangkat</button>' : '') +
            (k.status === 'siap' ? '<button class="btn btn-ghost" data-set="istirahat">Istirahat</button>' : '') + '</div></div>';
        } else driver = '<div class="card">' + notice('warn', 'Data armada Anda (' + esc(u.klotok ? u.klotok.nama : '-') + ') menunggu verifikasi pengurus sebelum masuk antrean giliran.') + '</div>';
      }
      const rows = mine.slice(0, 8).map((p) => {
        const st = T.STATUS_PESANAN[p.status];
        return '<tr><td data-label="Kode"><a href="pembayaran.html?kode=' + encodeURIComponent(p.kode) + '">' + esc(p.kode) + '</a></td><td data-label="Layanan">' + esc(p.layananNama) + '</td><td data-label="Jadwal">' + esc(T.tglIndo(p.tanggal)) + ' ' + esc(p.jam) + '</td><td data-label="Status"><span class="badge ' + st.c + '">' + st.t + '</span></td></tr>';
      }).join('');
      root.innerHTML =
        '<div class="toolbar"><div><p class="eyebrow">' + esc(roleName) + '</p><h2 style="margin:0">Halo, ' + esc(u.nama.split(' ')[0]) + '</h2></div>' +
        '<div class="btn-row">' + (u.role === 'admin' ? '<a class="btn btn-accent" href="admin.html">Buka dashboard admin</a>' : '<a class="btn btn-accent" href="pesan.html">Pesan klotok</a>') + '<button class="btn btn-ghost" id="logout">Keluar</button></div></div>' +
        '<div class="layout-2"><div class="stack" style="--stack:1.25rem">' + driver +
        '<div class="card"><h2 class="card-title">' + (u.role === 'pengemudi' ? 'Pesanan untuk klotok Anda' : 'Pesanan saya') + '</h2>' +
        (rows ? '<div class="table-wrap"><table class="table-stack"><thead><tr><th>Kode</th><th>Layanan</th><th>Jadwal</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          : '<div class="empty">' + ICON.empty + '<p>Belum ada pesanan.</p></div>') + '</div></div>' +
        '<form class="card stack" id="profForm" novalidate style="--stack:1rem"><h2 class="card-title">Pengaturan akun</h2>' +
        '<div class="field"><label for="pNama">Nama lengkap</label><input type="text" id="pNama" value="' + esc(u.nama) + '"></div>' +
        '<div class="field"><label for="pWa">No. WhatsApp</label><input type="tel" id="pWa" value="' + esc(u.wa || '') + '"></div>' +
        '<div class="field"><label for="pEmail">Email</label><input type="email" id="pEmail" value="' + esc(u.email) + '" disabled><span class="hint">Email tidak dapat diubah. Hubungi admin untuk perubahan akun.</span></div>' +
        '<button class="btn btn-primary" type="submit">Simpan perubahan</button></form></div>';
      $('#logout').addEventListener('click', () => { T.endSession(); toast('Anda telah keluar.'); view(); });
      $('#profForm').addEventListener('submit', (e) => {
        e.preventDefault();
        let ok = setErr($('#pNama'), $('#pNama').value.trim().length < 3 ? 'Nama minimal 3 huruf.' : '');
        ok = setErr($('#pWa'), validWA($('#pWa').value) ? '' : 'Nomor WhatsApp tidak valid.') && ok;
        if (!ok) return;
        const users = T.getUsers(); const me = users.find((x) => x.id === u.id);
        me.nama = $('#pNama').value.trim(); me.wa = $('#pWa').value.trim(); T.saveUsers(users);
        toast('Perubahan disimpan.', 'ok'); view();
        const a = $('#authLink'); if (a) a.textContent = me.nama.split(' ')[0];
      });
      $$('[data-set]', root).forEach((b) => b.addEventListener('click', () => {
        const ks = T.getKlotok(); const k = ks.find((x) => x.id === u.klotokId);
        k.status = b.dataset.set; T.saveKlotok(ks); toast('Status klotok diperbarui.', 'ok'); view();
      }));
    }

    T.ensureSeedUsers().then(view);
  };

  /* ======================================================================
     ADMIN
     ====================================================================== */
  pages.admin = function () {
    const root = $('#adminRoot');
    T.ensureSeedUsers().then(() => {
      const u = T.currentUser();
      if (!u || u.role !== 'admin') {
        root.innerHTML = '<div class="card" style="max-width:36rem;margin-inline:auto">' + notice('warn', '<b>Area khusus pengurus.</b> Masuk dengan akun admin untuk mengelola armada, antrean, dan laporan.') +
          '<div class="btn-row" style="margin-top:1rem"><a class="btn btn-primary" href="akun.html?next=admin.html">Masuk sebagai admin</a><a class="btn btn-ghost" href="index.html">Kembali ke beranda</a></div></div>';
        return;
      }
      build();
    });

    function build() {
      root.innerHTML =
        '<div class="toolbar no-print"><div class="tabs" role="tablist" id="adminTabs" aria-label="Menu admin">' +
        ['laporan:Laporan', 'pesanan:Pesanan', 'armada:Armada & pengemudi', 'antrean:Antrean giliran'].map((t, i) => {
          const [id, label] = t.split(':');
          return '<button class="tab" role="tab" id="t-' + id + '" aria-controls="p-' + id + '" data-tab="' + id + '" aria-selected="' + (i === 0) + '"' + (i ? ' tabindex="-1"' : '') + '>' + label + '</button>';
        }).join('') + '</div><button class="btn btn-ghost btn-sm" id="resetDemo">Reset data demo</button></div>' +
        '<section class="tab-panel" id="p-laporan" role="tabpanel" aria-labelledby="t-laporan"></section>' +
        '<section class="tab-panel" id="p-pesanan" role="tabpanel" aria-labelledby="t-pesanan" hidden></section>' +
        '<section class="tab-panel" id="p-armada" role="tabpanel" aria-labelledby="t-armada" hidden></section>' +
        '<section class="tab-panel" id="p-antrean" role="tabpanel" aria-labelledby="t-antrean" hidden></section>';
      const draw = { laporan, pesanan, armada, antrean };
      initTabs($('#adminTabs'), (t) => draw[t]());
      $('#resetDemo').addEventListener('click', () => {
        if (!confirm('Kembalikan semua data demo (armada, antrean, pesanan, akun) ke kondisi awal? Anda akan keluar dari sesi.')) return;
        T.resetDemo(); toast('Data demo dikembalikan.', 'ok'); setTimeout(() => location.href = 'akun.html', 700);
      });
      laporan();
    }

    function laporan() {
      const ps = T.getPesanan();
      const lunas = ps.filter((p) => p.status === 'lunas');
      const pend = lunas.reduce((s, p) => s + p.total, 0);
      const pen = lunas.reduce((s, p) => s + p.jumlah, 0);
      const tunggu = ps.filter((p) => p.status === 'menunggu-verifikasi').length;
      const per = {};
      T.LAYANAN.forEach((l) => { per[l.id] = 0; });
      lunas.forEach((p) => { per[p.layananId] = (per[p.layananId] || 0) + p.total; });
      const maxL = Math.max(1, ...Object.values(per));
      const days = [];
      for (let i = 13; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(T.isoDate(d)); }
      const byDay = days.map((d) => lunas.filter((p) => p.tanggal === d).reduce((s, p) => s + p.total, 0));
      const maxD = Math.max(1, ...byDay);
      $('#p-laporan').innerHTML =
        '<div class="notice no-print" style="margin-bottom:1rem">' + ICON.info + '<div>Data pada halaman ini adalah <b>data contoh</b> yang tersimpan di browser. Pendapatan dihitung dari pesanan berstatus lunas.</div></div>' +
        '<div class="kpis"><div class="kpi"><span>Pendapatan (lunas)</span><b>' + rupiah(pend) + '</b></div><div class="kpi"><span>Penumpang terlayani</span><b>' + pen + '</b></div>' +
        '<div class="kpi"><span>Total pesanan</span><b>' + ps.length + '</b></div><div class="kpi"><span>Perlu verifikasi</span><b>' + tunggu + '</b></div></div>' +
        '<div class="grid grid-2"><div class="card"><h2 class="card-title">Pendapatan 14 hari terakhir</h2><div class="bars" role="img" aria-label="Grafik pendapatan harian">' +
        byDay.map((v, i) => '<div class="bar" title="' + esc(T.tglIndo(days[i]) + ': ' + rupiah(v)) + '"><i style="height:' + Math.max(2, Math.round(v / maxD * 100)) + '%"></i><span>' + Number(days[i].slice(8)) + '</span></div>').join('') + '</div></div>' +
        '<div class="card"><h2 class="card-title">Pendapatan per layanan</h2>' + T.LAYANAN.map((l) =>
          '<div class="hbar"><span>' + esc(l.nama) + '</span><div class="track"><i style="width:' + Math.round(per[l.id] / maxL * 100) + '%"></i></div><b>' + rupiah(per[l.id]) + '</b></div>').join('') + '</div></div>' +
        '<div class="btn-row no-print" style="margin-top:1.25rem"><button class="btn btn-primary" id="csv">Ekspor CSV</button><button class="btn btn-ghost" id="print">Cetak laporan</button></div>';
      $('#csv').addEventListener('click', () => {
        const head = ['Kode', 'Tanggal', 'Jam', 'Nama', 'Layanan', 'Penumpang', 'Klotok', 'Total', 'Status'];
        const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
        const csv = [head.join(',')].concat(ps.map((p) => [p.kode, p.tanggal, p.jam, p.nama, p.layananNama, p.jumlah, p.klotokId, p.total, p.status].map(q).join(','))).join('\r\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
        a.download = 'laporan-taxi-mentaya-' + T.todayISO() + '.csv'; a.click(); URL.revokeObjectURL(a.href);
      });
      $('#print').addEventListener('click', () => window.print());
    }

    function pesanan() {
      const ps = T.getPesanan();
      $('#p-pesanan').innerHTML = '<div class="table-wrap"><table class="table-stack"><thead><tr><th>Kode</th><th>Pemesan</th><th>Layanan</th><th class="num">Total</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
        ps.map((p) => {
          const st = T.STATUS_PESANAN[p.status];
          return '<tr><td data-label="Kode"><b>' + esc(p.kode) + '</b></td><td data-label="Pemesan">' + esc(p.nama) + '<div class="small muted">' + esc(p.klotokId) + ' · ' + esc(T.tglIndo(p.tanggal)) + '</div></td>' +
            '<td data-label="Layanan">' + esc(p.layananNama) + ' (' + p.jumlah + ')</td><td class="num" data-label="Total">' + rupiah(p.total) + '</td>' +
            '<td data-label="Status"><span class="badge ' + st.c + '">' + st.t + '</span>' + (p.bukti ? '<div class="small muted">' + esc(p.bukti) + '</div>' : '') + '</td>' +
            '<td class="actions">' + (p.status === 'menunggu-verifikasi' ? '<button class="btn btn-sm btn-primary" data-act="lunas" data-k="' + esc(p.kode) + '">Verifikasi</button><button class="btn btn-sm btn-danger" data-act="ditolak" data-k="' + esc(p.kode) + '">Tolak</button>' :
              p.status === 'menunggu-bayar' ? '<button class="btn btn-sm btn-ghost" data-act="lunas" data-k="' + esc(p.kode) + '">Tandai lunas</button><button class="btn btn-sm btn-danger" data-act="dibatalkan" data-k="' + esc(p.kode) + '">Batalkan</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      $$('[data-act]', $('#p-pesanan')).forEach((b) => b.addEventListener('click', () => {
        const all = T.getPesanan(); const p = all.find((x) => x.kode === b.dataset.k);
        p.status = b.dataset.act; T.savePesanan(all);
        toast('Status ' + p.kode + ' diubah menjadi “' + T.STATUS_PESANAN[p.status].t + '”.', 'ok'); pesanan();
      }));
    }

    function armada() {
      const host = $('#p-armada');
      host.innerHTML = '<div class="toolbar"><div class="field"><label for="aq">Cari armada atau pengemudi</label><input type="search" id="aq" placeholder="Nama klotok, nomor lambung, pengemudi"></div></div><div id="aTable"></div>';
      function draw() {
        const q = $('#aq').value.toLowerCase().trim();
        const ks = T.getKlotok().filter((k) => !q || (k.id + ' ' + k.nama + ' ' + k.sopir).toLowerCase().includes(q));
        $('#aTable').innerHTML = '<div class="table-wrap"><table class="table-stack"><thead><tr><th>No. lambung</th><th>Nama klotok</th><th>Pengemudi</th><th>Kapasitas</th><th>Status</th></tr></thead><tbody>' +
          ks.map((k) => '<tr><td data-label="No."><b>' + esc(k.id) + '</b></td><td data-label="Klotok">' + esc(k.nama) + '</td>' +
            '<td data-label="Pengemudi"><input type="text" value="' + esc(k.sopir) + '" data-sopir="' + esc(k.id) + '" aria-label="Pengemudi ' + esc(k.id) + '" style="min-width:8rem"></td>' +
            '<td data-label="Kapasitas">' + k.kapasitas + ' org</td><td data-label="Status"><select data-status="' + esc(k.id) + '" aria-label="Status ' + esc(k.id) + '">' +
            Object.keys(T.STATUS_KLOTOK).map((s) => '<option value="' + s + '"' + (s === k.status ? ' selected' : '') + '>' + T.STATUS_KLOTOK[s].t + '</option>').join('') + '</select></td></tr>').join('') +
          (ks.length ? '' : '<tr><td colspan="5" class="muted">Tidak ada armada yang cocok.</td></tr>') + '</tbody></table></div>';
        $$('[data-status]', host).forEach((s) => s.addEventListener('change', () => { const all = T.getKlotok(); all.find((k) => k.id === s.dataset.status).status = s.value; T.saveKlotok(all); toast('Status ' + s.dataset.status + ' diperbarui.', 'ok'); }));
        $$('[data-sopir]', host).forEach((s) => s.addEventListener('change', () => { const v = s.value.trim(); if (v.length < 2) { toast('Nama pengemudi minimal 2 huruf.', 'bad'); draw(); return; } const all = T.getKlotok(); all.find((k) => k.id === s.dataset.sopir).sopir = v; T.saveKlotok(all); toast('Nama pengemudi diperbarui.', 'ok'); }));
      }
      $('#aq').addEventListener('input', draw); draw();
    }

    function antrean() {
      const host = $('#p-antrean');
      function draw() {
        const q = T.antreanLengkap();
        host.innerHTML = '<p class="muted">Atur urutan giliran jalan 80 klotok. Tombol <b>Berangkat</b> memindahkan klotok ke akhir antrean dan menandainya sedang berlayar.</p><ol class="queue-list">' +
          q.map((k, i) => {
            const st = T.STATUS_KLOTOK[k.status];
            return '<li class="queue-item"><span class="queue-no">' + k.posisi + '</span><div style="min-width:0"><b>' + esc(k.id) + ' · ' + esc(k.nama) + '</b><div class="small muted">' + esc(k.sopir) + ' · <span class="badge ' + (k.status === 'siap' ? 'badge-ok' : st.c) + '">' + esc(T.labelGiliran(k)) + '</span></div></div>' +
              '<div class="actions"><button class="btn btn-sm btn-ghost" data-up="' + i + '" aria-label="Naikkan ' + esc(k.id) + '"' + (i === 0 ? ' disabled' : '') + '>↑</button><button class="btn btn-sm btn-ghost" data-down="' + i + '" aria-label="Turunkan ' + esc(k.id) + '"' + (i === q.length - 1 ? ' disabled' : '') + '>↓</button>' +
              (k.status === 'siap' ? '<button class="btn btn-sm btn-primary" data-go="' + esc(k.id) + '">Berangkat</button>' : k.status === 'berlayar' ? '<button class="btn btn-sm btn-accent" data-back="' + esc(k.id) + '">Kembali siap</button>' : '') + '</div></li>';
          }).join('') + '</ol>';
        const swap = (i, j) => { const a = T.getAntrean(); [a[i], a[j]] = [a[j], a[i]]; T.saveAntrean(a); draw(); };
        $$('[data-up]', host).forEach((b) => b.addEventListener('click', () => swap(+b.dataset.up, +b.dataset.up - 1)));
        $$('[data-down]', host).forEach((b) => b.addEventListener('click', () => swap(+b.dataset.down, +b.dataset.down + 1)));
        const move = (id, status) => {
          const a = T.getAntrean().filter((x) => x !== id); a.push(id); T.saveAntrean(a);
          const ks = T.getKlotok(); ks.find((k) => k.id === id).status = status; T.saveKlotok(ks); draw();
          toast(id + (status === 'berlayar' ? ' berangkat, dipindah ke akhir antrean.' : ' kembali siap di akhir antrean.'), 'ok');
        };
        $$('[data-go]', host).forEach((b) => b.addEventListener('click', () => move(b.dataset.go, 'berlayar')));
        $$('[data-back]', host).forEach((b) => b.addEventListener('click', () => move(b.dataset.back, 'siap')));
      }
      draw();
    }
  };

  /* ---------- Mulai ---------- */
  function start() {
    initChrome();
    const page = document.body.dataset.page;
    if (pages[page]) pages[page]();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
