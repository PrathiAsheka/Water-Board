window.Pages = window.Pages || {};
(function () {
  'use strict';
  var esc = UI.esc;

  function fineReceipt(receiptNo) {
    var list = Store.state.fines.filter(function (f) { return f.receiptNo === receiptNo; });
    if (!list.length) return UI.toast('Receipt not found.', 'danger');
    var m = Store.member(list[0].empNo);
    var rows = [['Member', (m ? m.name : '') + ' (' + list[0].empNo + ')'], ['Payment Date', UI.date(list[0].paymentDate)]];
    list.forEach(function (f) {
      var b = Store.book(f.bookId);
      rows.push([f.id + ' · ' + (b ? b.name : f.bookId), f.lateDays + ' day(s) late — ' + UI.money(f.amount)]);
    });
    UI.receipt({ title: 'Fine Payment Receipt', number: receiptNo, rows: rows, total: list.reduce(function (t, f) { return t + f.amount; }, 0), totalLabel: 'Total Paid' });
  }
  window.fineReceipt = fineReceipt;

  Pages.fines = {
    title: 'Fine Management',
    render: function () {
      return UI.pageHead('coins', 'Fine Management', 'Track late-return fines, receive payments and issue receipts') +
        '<div class="stats" id="f-stats"></div><p class="stat-note" id="f-note"></p>' +
        '<div class="toolbar">' +
        '<label class="search-box">' + icon('search') + '<span class="sr-only">Search fines</span><input id="f-q" type="search" placeholder="Search fine ID, member, book or receipt…"></label>' +
        '<label class="select-box">' + icon('filter') + '<span class="sr-only">Payment status</span><select id="f-status"><option value="">All Status</option><option value="unpaid" selected>Unpaid</option><option value="paid">Paid</option></select></label>' +
        '<label class="select-box">' + icon('calendar') + '<span class="sr-only">Period</span><select id="f-period"><option value="">All time</option><option value="today">Paid today</option><option value="month">Paid this month</option></select></label>' +
        '<span class="grow"></span>' +
        '<button class="btn btn-green" id="f-receive" type="button" disabled>' + icon('wallet') + 'Receive Payment</button>' +
        '<button class="btn btn-navy" id="f-print" type="button" disabled>' + icon('printer') + 'Print Receipt</button>' +
        '<button class="btn btn-blue" id="f-export" type="button">' + icon('sheet') + 'Export</button>' +
        '</div>' +
        '<section class="panel"><div class="selection-bar" id="f-sel" hidden></div><div class="table-wrap"><table class="table"><thead><tr>' +
        '<th class="num"><input type="checkbox" id="f-all" aria-label="Select all unpaid fines on this page"></th><th>Fine ID</th><th>Member</th><th>Book</th><th class="num">Late Days</th><th class="right">Fine Amount</th><th class="num">Paid Status</th><th class="num">Payment Date</th><th>Receipt Number</th><th class="num">Actions</th>' +
        '</tr></thead><tbody id="f-body"></tbody></table></div><div class="table-foot"><span id="f-info"></span><div id="f-pager"></div></div></section>';
    },
    mount: function (root) {
      var $ = function (s) { return root.querySelector(s); };
      var page = 1, per = 10, sel = {};

      function stats() {
        var F = Store.state.fines, today = DateUtil.today(), month = today.slice(0, 7);
        var unpaid = F.filter(function (f) { return !f.paid; });
        var sum = function (l) { return l.reduce(function (t, f) { return t + f.amount; }, 0); };
        var accruing = Store.active().filter(Store.isOverdue);
        $('#f-stats').innerHTML =
          UI.stat('orange', 'clock', 'Pending Fines', UI.num(unpaid.length), 'unpaid records') +
          UI.stat('green', 'checkCircle', 'Collected Today', UI.money(sum(F.filter(function (f) { return f.paid && f.paymentDate === today; })))) +
          UI.stat('blue', 'calendar', 'Collected This Month', UI.money(sum(F.filter(function (f) { return f.paid && f.paymentDate && f.paymentDate.slice(0, 7) === month; })))) +
          UI.stat('red', 'wallet', 'Total Pending', UI.money(sum(unpaid)));
        $('#f-note').innerHTML = accruing.length ? icon('info') + '<span>Not included above: ' + esc(UI.money(accruing.reduce(function (t, i) { return t + Store.fineFor(Store.lateDays(i)); }, 0))) + ' is accruing on ' + UI.plural(accruing.length, 'overdue book') + ' not yet returned. <a href="#/overdue">View overdue books</a></span>' : '';
      }
      function list() {
        var q = $('#f-q').value.trim().toLowerCase(), st = $('#f-status').value, per_ = $('#f-period').value, today = DateUtil.today();
        return Store.state.fines.filter(function (f) {
          if (st === 'paid' && !f.paid) return false;
          if (st === 'unpaid' && f.paid) return false;
          if (per_ === 'today' && f.paymentDate !== today) return false;
          if (per_ === 'month' && (!f.paymentDate || f.paymentDate.slice(0, 7) !== today.slice(0, 7))) return false;
          if (!q) return true;
          var m = Store.member(f.empNo), b = Store.book(f.bookId);
          return [f.id, f.empNo, f.receiptNo, f.issueId, m && m.name, b && b.name, f.bookId].some(function (v) { return v && String(v).toLowerCase().indexOf(q) >= 0; });
        }).sort(function (a, b) { return (a.paid ? 1 : 0) - (b.paid ? 1 : 0) || (a.id < b.id ? 1 : -1); });
      }
      function selectedFines() { return Object.keys(sel).map(Store.fine).filter(Boolean); }
      function updateSel() {
        var s = selectedFines(), unpaid = s.filter(function (f) { return !f.paid; }), paid = s.filter(function (f) { return f.paid; });
        var receipts = paid.map(function (f) { return f.receiptNo; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
        $('#f-receive').disabled = !unpaid.length || paid.length > 0;
        $('#f-print').disabled = receipts.length !== 1 || unpaid.length > 0;
        var bar = $('#f-sel');
        bar.hidden = !s.length;
        bar.innerHTML = s.length ? '<span>' + UI.plural(s.length, 'fine') + ' selected' + (unpaid.length ? ' · ' + esc(UI.money(unpaid.reduce(function (t, f) { return t + f.amount; }, 0))) + ' due' : '') + '</span>' +
          (unpaid.length && paid.length ? '<span class="muted">Select only unpaid fines to receive payment, or one paid receipt to print.</span>' : '') +
          '<button class="btn btn-sm btn-outline" id="f-clear" type="button">Clear selection</button>' : '';
      }
      function draw() {
        stats();
        var all = list(), pages = Math.max(1, Math.ceil(all.length / per));
        if (page > pages) page = pages;
        var rows = all.slice((page - 1) * per, page * per);
        $('#f-body').innerHTML = rows.length ? rows.map(function (f) {
          var m = Store.member(f.empNo), b = Store.book(f.bookId);
          return '<tr class="' + (sel[f.id] ? 'is-selected' : '') + '"><td class="num"><input type="checkbox" data-sel="' + esc(f.id) + '"' + (sel[f.id] ? ' checked' : '') + ' aria-label="Select ' + esc(f.id) + '"></td>' +
            '<td class="strong nowrap">' + esc(f.id) + '</td>' +
            '<td><div class="cell-main">' + UI.avatar(m, 'xs') + '<div>' + esc(m ? m.name : f.empNo) + '<small>' + esc(f.empNo) + '</small></div></div></td>' +
            '<td>' + esc(b ? b.name : f.bookId) + '<small class="muted" style="display:block">' + esc(f.issueId) + '</small></td>' +
            '<td class="num">' + f.lateDays + '</td><td class="right amount' + (f.paid ? '' : ' amount-due') + '">' + UI.money(f.amount) + '</td>' +
            '<td class="num">' + (f.paid ? UI.badge('success', 'Paid', 'checkCircle') : UI.badge('danger', 'Unpaid', 'clock')) + '</td>' +
            '<td class="num nowrap">' + UI.date(f.paymentDate) + '</td><td class="nowrap">' + esc(f.receiptNo || '—') + '</td>' +
            '<td class="num"><span class="acts">' + (f.paid
              ? '<button class="act act-print" data-print="' + esc(f.receiptNo) + '" title="Print receipt" aria-label="Print receipt ' + esc(f.receiptNo) + '">' + icon('printer') + '</button>'
              : '<button class="act act-ok" data-pay="' + esc(f.id) + '" title="Receive payment" aria-label="Receive payment for ' + esc(f.id) + '">' + icon('wallet') + '</button>') +
            '</span></td></tr>';
        }).join('') : '<tr><td colspan="10">' + UI.empty('coins', 'No fines match these filters.') + '</td></tr>';
        $('#f-info').textContent = all.length ? 'Showing ' + ((page - 1) * per + 1) + ' to ' + Math.min(page * per, all.length) + ' of ' + all.length + ' fines' : 'No fines';
        $('#f-pager').innerHTML = UI.pager(pages, page);
        var boxes = root.querySelectorAll('[data-sel]');
        $('#f-all').checked = boxes.length > 0 && Array.prototype.every.call(boxes, function (b) { return b.checked; });
        updateSel();
      }
      function receive(ids) {
        var fines = ids.map(Store.fine).filter(function (f) { return f && !f.paid; });
        var members = fines.map(function (f) { return f.empNo; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
        if (members.length > 1) { UI.toast('Select fines for one member at a time so each payment gets its own receipt.', 'danger'); return; }
        var total = fines.reduce(function (t, f) { return t + f.amount; }, 0), m = Store.member(members[0]);
        UI.confirm({ title: 'Receive payment', message: 'Receive ' + UI.money(total) + ' from ' + (m ? m.name : members[0]) + ' for ' + UI.plural(fines.length, 'fine') + '? A receipt number will be issued.', ok: 'Receive ' + UI.money(total) }).then(function (ok) {
          if (!ok) return;
          try {
            var res = Store.payFines(fines.map(function (f) { return f.id; }));
            sel = {}; draw(); UI.toast('Payment received — receipt ' + res.receiptNo + '.');
            fineReceipt(res.receiptNo);
          } catch (err) { UI.toast(err.message, 'danger'); }
        });
      }

      ['#f-q'].forEach(function (s) { $(s).addEventListener('input', function () { page = 1; draw(); }); });
      ['#f-status', '#f-period'].forEach(function (s) { $(s).addEventListener('change', function () { page = 1; sel = {}; draw(); }); });
      $('#f-all').addEventListener('change', function () {
        var on = this.checked;
        root.querySelectorAll('[data-sel]').forEach(function (b) { if (on) sel[b.dataset.sel] = 1; else delete sel[b.dataset.sel]; });
        draw();
      });
      root.addEventListener('change', function (e) {
        var c = e.target.closest('[data-sel]');
        if (!c) return;
        if (c.checked) sel[c.dataset.sel] = 1; else delete sel[c.dataset.sel];
        c.closest('tr').classList.toggle('is-selected', c.checked);
        updateSel();
      });
      root.addEventListener('click', function (e) {
        var p = e.target.closest('[data-page]'); if (p && !p.disabled) { page = +p.dataset.page; draw(); return; }
        var pay = e.target.closest('[data-pay]'); if (pay) { receive([pay.dataset.pay]); return; }
        var pr = e.target.closest('[data-print]'); if (pr) { fineReceipt(pr.dataset.print); return; }
        if (e.target.closest('#f-clear')) { sel = {}; draw(); }
      });
      $('#f-receive').addEventListener('click', function () { receive(Object.keys(sel)); });
      $('#f-print').addEventListener('click', function () { var f = selectedFines()[0]; if (f) fineReceipt(f.receiptNo); });
      $('#f-export').addEventListener('click', function () {
        var rows = [['Fine ID', 'Issue ID', 'Employee No', 'Member', 'Book ID', 'Book', 'Late Days', 'Fine Amount (Rs.)', 'Paid Status', 'Payment Date', 'Receipt Number']];
        list().forEach(function (f) {
          var m = Store.member(f.empNo) || {}, b = Store.book(f.bookId) || {};
          rows.push([f.id, f.issueId, f.empNo, m.name, f.bookId, b.name, f.lateDays, f.amount, f.paid ? 'Paid' : 'Unpaid', UI.date(f.paymentDate), f.receiptNo || '']);
        });
        UI.downloadCSV('nwsdb-fines', rows);
      });
      draw();
    }
  };
})();
