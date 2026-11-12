/* Shared UI helpers: formatting, toasts, modals, files, and common markup. */
(function () {
  'use strict';
  var UI = {};
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  UI.MONTHS = MON;

  UI.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var esc = UI.esc;

  /* ---------- Formatting ---------- */
  UI.date = function (s) { if (!s) return '—'; var p = s.slice(0, 10).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; };
  UI.dateLong = function (s) { var d = DateUtil.parse(s.slice(0, 10)); return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); };
  UI.dayName = function (s) { return DAYS[DateUtil.parse(s.slice(0, 10)).getDay()]; };
  UI.time = function (ts) {
    var hm = ts.slice(11, 16).split(':').map(Number), h = hm[0];
    return ((h % 12) || 12) + ':' + String(hm[1]).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM');
  };
  UI.relDay = function (ts) {
    var day = ts.slice(0, 10), t = DateUtil.today();
    if (day === t) return 'Today';
    if (day === DateUtil.add(t, -1)) return 'Yesterday';
    return UI.date(day);
  };
  UI.money = function (n) { return 'Rs. ' + Number(n || 0).toLocaleString('en-US'); };
  UI.num = function (n) { return Number(n || 0).toLocaleString('en-US'); };
  UI.plural = function (n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); };

  /* ---------- Markup snippets ---------- */
  UI.logo = function (cls) {
    return '<span class="logo ' + (cls || '') + '">' +
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="31" fill="#fff"/>' +
      '<circle cx="32" cy="32" r="27" fill="none" stroke="#0d47a1" stroke-width="2.5"/>' +
      '<path d="M32 10c6 8 10 13 10 18a10 10 0 0 1-20 0c0-5 4-10 10-18z" fill="#1c7ce0"/>' +
      '<path d="M27 27a5 5 0 0 0 4 6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>' +
      '<path d="M13 42c4-3 8-3 12 0s8 3 12 0 8-3 13 0" stroke="#0d47a1" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M16 49c4-3 8-3 12 0s8 3 12 0 5-2 8-1" stroke="#38a6e8" stroke-width="3" fill="none" stroke-linecap="round"/></svg>' +
      '<img src="assets/logo.png" alt="" onerror="this.remove()"></span>';
  };

  UI.pageHead = function (ic, title, sub, actions) {
    return '<div class="page-head"><div class="page-head-title">' + icon(ic, 'page-ic') +
      '<div><h1>' + esc(title) + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div></div>' +
      (actions ? '<div class="page-head-actions">' + actions + '</div>' : '') + '</div>';
  };
  UI.panelHead = function (ic, title, extra) {
    return '<div class="panel-head">' + icon(ic) + '<h2>' + esc(title) + '</h2>' + (extra ? '<div class="panel-head-extra">' + extra + '</div>' : '') + '</div>';
  };
  UI.empty = function (ic, text) {
    return '<div class="empty">' + icon(ic) + '<p>' + esc(text) + '</p></div>';
  };
  UI.badge = function (kind, text, ic) {
    return '<span class="badge badge-' + kind + '">' + (ic ? icon(ic) : '') + esc(text) + '</span>';
  };
  UI.bookStatusBadge = function (st) {
    if (st === 'available') return UI.badge('success', 'Available', 'checkCircle');
    if (st === 'limited') return UI.badge('warning', 'Limited', 'clock');
    return UI.badge('danger', 'Out of Stock', 'x');
  };
  UI.stat = function (color, ic, label, value, sub) {
    return '<div class="stat"><span class="stat-ic ' + color + '">' + icon(ic) + '</span><div><div class="stat-label">' + esc(label) +
      '</div><div class="stat-value">' + esc(value) + '</div>' + (sub ? '<div class="stat-sub">' + esc(sub) + '</div>' : '') + '</div></div>';
  };
  UI.dl = function (rows) {
    return '<dl class="dl">' + rows.map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + (r[2] ? r[1] : esc(r[1])) + '</dd>'; }).join('') + '</dl>';
  };

  var CAT_COLORS = {
    'Water Management': ['#0b5cad', '#3aa8ea'], 'Engineering': ['#123b5e', '#2f8aa8'],
    'Environmental Science': ['#17633a', '#4fb46b'], 'Management': ['#202c45', '#5a6c94'],
    'Administration': ['#5b3a1e', '#b8864c'], 'Programming': ['#08122c', '#2459c9'],
    'Finance': ['#3a1d58', '#8a56c2'], 'Reference': ['#5a1f24', '#c34a52']
  };
  UI.cover = function (book, size) {
    size = size || 'sm';
    if (book && book.cover) return '<span class="cover cover-' + size + '"><img src="' + esc(book.cover) + '" alt=""></span>';
    var c = (book && CAT_COLORS[book.category]) || ['#0d3f86', '#4a8fe0'];
    return '<span class="cover cover-' + size + ' cover-gen" style="--c1:' + c[0] + ';--c2:' + c[1] + '">' +
      '<span class="cover-title">' + esc(book ? book.name : '') + '</span>' +
      '<span class="cover-wave"></span><span class="cover-author">' + esc(book ? book.author : '') + '</span></span>';
  };
  UI.initials = function (name) {
    var parts = String(name || '').replace(/^(Mr|Ms|Mrs|Dr|Miss)\.?\s+/i, '').split(/[\s.]+/).filter(Boolean);
    return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  };
  UI.avatar = function (m, size) {
    size = size || 'sm';
    if (m && m.photo) return '<span class="avatar avatar-' + size + '"><img src="' + esc(m.photo) + '" alt=""></span>';
    return '<span class="avatar avatar-' + size + '">' + esc(UI.initials(m && m.name)) + '</span>';
  };

  UI.pager = function (pages, page) {
    if (pages <= 1) return '';
    var out = '<nav class="pager" aria-label="Pagination"><button class="pg" data-page="' + (page - 1) + '"' + (page === 1 ? ' disabled' : '') + '>« Prev</button>';
    var from = Math.max(1, Math.min(page - 2, pages - 4)), to = Math.min(pages, from + 4);
    for (var p = from; p <= to; p++) out += '<button class="pg' + (p === page ? ' active' : '') + '" data-page="' + p + '"' + (p === page ? ' aria-current="page"' : '') + '>' + p + '</button>';
    return out + '<button class="pg" data-page="' + (page + 1) + '"' + (page === pages ? ' disabled' : '') + '>Next »</button></nav>';
  };

  /* ---------- Toasts ---------- */
  UI.toast = function (msg, type) {
    type = type || 'success';
    var wrap = document.getElementById('toasts');
    var el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.innerHTML = icon(type === 'success' ? 'checkCircle' : type === 'danger' ? 'alertCircle' : 'info') + '<span>' + esc(msg) + '</span>';
    wrap.appendChild(el);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 300); }, 3800);
  };

  /* ---------- Modals ---------- */
  UI.modal = function (o) {
    var prev = document.activeElement;
    var bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = '<div class="modal' + (o.size ? ' modal-' + o.size : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title) + '">' +
      '<div class="modal-head">' + icon(o.icon || 'info') + '<h2>' + esc(o.title) + '</h2><button class="icon-btn modal-close" aria-label="Close">' + icon('x') + '</button></div>' +
      '<div class="modal-body">' + o.body + '</div>' + (o.footer ? '<div class="modal-foot">' + o.footer + '</div>' : '') + '</div>';
    document.body.appendChild(bd);
    document.body.classList.add('has-modal');
    function close() {
      bd.remove();
      if (!document.querySelector('.modal-backdrop')) document.body.classList.remove('has-modal');
      document.removeEventListener('keydown', onKey);
      if (prev && prev.focus) prev.focus();
      if (o.onClose) o.onClose();
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        var f = bd.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select, textarea');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    bd.addEventListener('mousedown', function (e) { if (e.target === bd) close(); });
    bd.querySelector('.modal-close').addEventListener('click', close);
    bd.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', close); });
    document.addEventListener('keydown', onKey);
    var focusEl = bd.querySelector('[autofocus]') || bd.querySelector('.modal-foot .btn') || bd.querySelector('.modal-close');
    if (focusEl) focusEl.focus();
    return { el: bd, close: close };
  };

  UI.confirm = function (o) {
    return new Promise(function (resolve) {
      var done = false;
      var m = UI.modal({
        title: o.title || 'Please confirm', icon: o.danger ? 'alert' : 'info',
        body: '<p class="confirm-text">' + esc(o.message) + '</p>',
        footer: '<button class="btn btn-outline" data-close>Cancel</button><button class="btn ' + (o.danger ? 'btn-red' : 'btn-navy') + '" data-ok>' + esc(o.ok || 'Confirm') + '</button>',
        onClose: function () { if (!done) resolve(false); }
      });
      m.el.querySelector('[data-ok]').addEventListener('click', function () { done = true; m.close(); resolve(true); });
    });
  };

  /* Printable receipt / slip */
  UI.receipt = function (o) {
    var s = Store.settings();
    var body = '<div class="print-area receipt">' +
      '<div class="receipt-head">' + UI.logo('logo-sm') + '<div><strong>' + esc(s.organization) + '</strong><span>' + esc(s.libraryName) + ' · ' + esc(s.branch) + '</span></div></div>' +
      '<div class="receipt-title"><h3>' + esc(o.title) + '</h3><span>' + esc(o.number) + '</span></div>' +
      '<table class="receipt-table">' + o.rows.map(function (r) { return '<tr><th>' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>' +
      (o.total != null ? '<div class="receipt-total"><span>' + esc(o.totalLabel || 'Total') + '</span><strong>' + esc(UI.money(o.total)) + '</strong></div>' : '') +
      '<div class="receipt-foot"><span>Officer: ' + esc(s.officer.name) + '</span><span>' + esc(UI.date(DateUtil.today())) + ' ' + esc(UI.time(DateUtil.nowStamp())) + '</span></div>' +
      '<p class="receipt-note">' + esc(o.note || 'Thank you. Please keep this receipt for your records.') + '</p></div>';
    var m = UI.modal({
      title: o.title, icon: 'receipt', size: 'sm', body: body,
      footer: '<button class="btn btn-outline" data-close>Close</button><button class="btn btn-navy" data-print>' + icon('printer') + 'Print</button>'
    });
    m.el.querySelector('[data-print]').addEventListener('click', UI.printModal);
    return m;
  };
  UI.printModal = function () {
    document.body.classList.add('print-modal');
    var clear = function () { document.body.classList.remove('print-modal'); window.removeEventListener('afterprint', clear); };
    window.addEventListener('afterprint', clear);
    window.print();
    setTimeout(clear, 1000);
  };

  /* ---------- Files ---------- */
  UI.download = function (name, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  };
  UI.csv = function (rows) {
    return '﻿' + rows.map(function (r) {
      return r.map(function (v) {
        v = v == null ? '' : String(v);
        if (/^[=+\-@]/.test(v)) v = "'" + v; // prevent spreadsheet formula injection
        return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(',');
    }).join('\r\n');
  };
  UI.downloadCSV = function (name, rows) { UI.download(name + '-' + DateUtil.today() + '.csv', UI.csv(rows), 'text/csv;charset=utf-8'); };
  UI.parseCSV = function (text) {
    text = text.replace(/^﻿/, '');
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); rows.push(row); row = []; cur = '';
      } else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (v) { return v.trim() !== ''; }); });
  };
  UI.readText = function (file) {
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = rej; fr.readAsText(file); });
  };
  /* Reads an image and downsizes it so it fits comfortably in browser storage. */
  UI.readImage = function (file, maxW, maxH) {
    return new Promise(function (res, rej) {
      if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) return rej(new Error('Please choose a JPG or PNG image.'));
      if (file.size > 2 * 1024 * 1024) return rej(new Error('Image is larger than 2 MB.'));
      var fr = new FileReader();
      fr.onerror = function () { rej(new Error('Could not read the image.')); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { rej(new Error('Could not read the image.')); };
        img.onload = function () {
          var scale = Math.min(1, (maxW || 360) / img.width, (maxH || 480) / img.height);
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.85));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  };

  /* Wires a drop zone + hidden file input to an image callback. */
  UI.dropzone = function (zone, input, onImage, maxW, maxH) {
    zone.addEventListener('click', function (e) { if (!e.target.closest('button') || e.target.closest('[data-browse]')) input.click(); });
    zone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    ['dragenter', 'dragover'].forEach(function (t) { zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.add('drag'); }); });
    ['dragleave', 'drop'].forEach(function (t) { zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.remove('drag'); }); });
    function handle(file) {
      if (!file) return;
      UI.readImage(file, maxW, maxH).then(onImage).catch(function (err) { UI.toast(err.message, 'danger'); });
    }
    zone.addEventListener('drop', function (e) { handle(e.dataTransfer.files[0]); });
    input.addEventListener('change', function () { handle(input.files[0]); input.value = ''; });
  };

  /* Shows inline field errors. errors: {fieldName: message} */
  UI.showErrors = function (form, errors) {
    form.querySelectorAll('.field.invalid').forEach(function (f) { f.classList.remove('invalid'); var m = f.querySelector('.field-error'); if (m) m.remove(); });
    var first = null;
    Object.keys(errors).forEach(function (name) {
      var input = form.querySelector('[name="' + name + '"]');
      if (!input) return;
      var field = input.closest('.field');
      field.classList.add('invalid');
      var msg = document.createElement('div');
      msg.className = 'field-error';
      msg.textContent = errors[name];
      field.appendChild(msg);
      if (!first) first = input;
    });
    if (first) first.focus();
    return !first;
  };

  window.UI = UI;
})();
