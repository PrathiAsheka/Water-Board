window.Pages = window.Pages || {};
(function () {
  'use strict';
  var esc = UI.esc;
  var PALETTE = ['#1c6fe0', '#1fa34a', '#f08a12', '#7a3fd0', '#e0302a', '#0aa6b8', '#c2185b', '#6b7a90'];

  function compute(months) {
    var S = Store.state;
    var keys = months.map(function (m) { return m.key; });
    var from = keys[0], inRange = function (d) { return d && keys.indexOf(d.slice(0, 7)) >= 0; };
    var issued = S.issues.filter(function (i) { return inRange(i.issueDate); });
    var returned = S.issues.filter(function (i) { return inRange(i.returnDate); });
    var paid = S.fines.filter(function (f) { return f.paid && inRange(f.paymentDate); });

    var perMonth = function (list, field, val) {
      return keys.map(function (k) { return list.filter(function (x) { return x[field] && x[field].slice(0, 7) === k; }).reduce(function (t, x) { return t + (val ? val(x) : 1); }, 0); });
    };
    var byCat = {}, bySec = {}, byBook = {}, borrowers = {};
    issued.forEach(function (i) {
      var b = Store.book(i.bookId), m = Store.member(i.empNo);
      var cat = b ? b.category : 'Removed books', sec = m ? m.section : 'Former members';
      byCat[cat] = (byCat[cat] || 0) + 1;
      bySec[sec] = (bySec[sec] || 0) + 1;
      byBook[i.bookId] = (byBook[i.bookId] || 0) + 1;
      borrowers[i.empNo] = 1;
    });
    var toList = function (o) { return Object.keys(o).map(function (k) { return { label: k, value: o[k] }; }).sort(function (a, b) { return b.value - a.value; }); };
    var cats = toList(byCat);
    if (cats.length > 6) { var rest = cats.slice(5).reduce(function (t, c) { return t + c.value; }, 0); cats = cats.slice(0, 5).concat([{ label: 'Others', value: rest }]); }
    cats.forEach(function (c, i) { c.color = PALETTE[i % PALETTE.length]; });
    var onTime = returned.filter(function (i) { return !i.fineId; }).length;
    var books = toList(byBook).slice(0, 8).map(function (x) { var b = Store.book(x.label); return { label: b ? b.name : x.label, sub: x.label, value: x.value }; });

    return {
      from: from, labels: months.map(function (m) { return m.label; }),
      issuedCount: issued.length, returnedCount: returned.length, borrowers: Object.keys(borrowers).length,
      finesTotal: paid.reduce(function (t, f) { return t + f.amount; }, 0),
      issuedPerMonth: perMonth(issued, 'issueDate'), returnedPerMonth: perMonth(returned, 'returnDate'),
      finesPerMonth: perMonth(paid, 'paymentDate', function (f) { return f.amount; }),
      cats: cats, sections: toList(bySec), books: books,
      returnSplit: [{ label: 'Returned on time', value: onTime, color: '#1fa34a' }, { label: 'Returned late', value: returned.length - onTime, color: '#f08a12' }]
    };
  }

  Pages.reports = {
    title: 'Reports',
    render: function () {
      return '<div class="print-only"><h2 style="font-family:var(--serif)">' + esc(Store.settings().organization) + ' — Library Report</h2></div>' +
        UI.pageHead('chart', 'Reports', 'Borrowing, returns and fine collection analytics',
          '<button class="btn btn-red no-print" id="rp-pdf" type="button">' + icon('fileText') + 'Export PDF</button>' +
          '<button class="btn btn-green no-print" id="rp-xls" type="button">' + icon('sheet') + 'Export Excel</button>' +
          '<button class="btn btn-navy no-print" id="rp-print" type="button">' + icon('printer') + 'Print Report</button>') +
        '<div class="toolbar"><label class="select-box">' + icon('calendar') + '<span class="sr-only">Report period</span><select id="rp-period">' +
        '<option value="3">Last 3 months</option><option value="6">Last 6 months</option><option value="12" selected>Last 12 months</option></select></label>' +
        '<span class="field-hint" id="rp-range"></span></div>' +
        '<div id="rp-body"></div>';
    },
    mount: function (root) {
      var $ = function (s) { return root.querySelector(s); };
      var data;
      function draw() {
        var n = +$('#rp-period').value, months = monthBuckets(n);
        data = compute(months);
        $('#rp-range').textContent = 'Period: ' + months[0].label + ' ' + months[0].key.slice(0, 4) + ' – ' + months[n - 1].label + ' ' + months[n - 1].key.slice(0, 4) + ' · generated ' + UI.date(DateUtil.today());
        var series = [{ name: 'Issued', values: data.issuedPerMonth, color: '#1c6fe0' }, { name: 'Returned', values: data.returnedPerMonth, color: '#1fa34a' }];
        $('#rp-body').innerHTML =
          '<div class="stats">' +
          UI.stat('blue', 'book', 'Books Issued', UI.num(data.issuedCount)) +
          UI.stat('green', 'undo', 'Books Returned', UI.num(data.returnedCount)) +
          UI.stat('purple', 'users', 'Active Borrowers', UI.num(data.borrowers)) +
          UI.stat('orange', 'coins', 'Fines Collected', UI.money(data.finesTotal)) +
          '</div>' +
          '<div class="report-grid">' +
          '<section class="panel">' + UI.panelHead('book', 'Books Issued by Category') +
          '<div class="pie-row">' + Charts.pie({ data: data.cats, donut: true, centerValue: UI.num(data.issuedCount), centerLabel: 'issued', label: 'Books issued by category' }) + Charts.legend(data.cats, UI.num) + '</div></section>' +
          '<section class="panel">' + UI.panelHead('undo', 'Books Returned') +
          '<div class="pie-row">' + Charts.pie({ data: data.returnSplit, donut: true, centerValue: UI.num(data.returnedCount), centerLabel: 'returned', label: 'Books returned on time vs late' }) + Charts.legend(data.returnSplit, UI.num) + '</div></section>' +
          '<section class="panel wide">' + UI.panelHead('trend', 'Monthly Borrowing') + '<div class="chart-head-legend">' + Charts.seriesLegend(series) + '</div>' +
          '<div class="chart-wrap">' + Charts.bars({ labels: data.labels, series: series, height: 250, label: 'Books issued and returned per month' }) + '</div></section>' +
          '<section class="panel">' + UI.panelHead('building', 'Section-wise Borrowing') + Charts.hbars(data.sections, { color: '#7a3fd0' }) + '</section>' +
          '<section class="panel">' + UI.panelHead('book', 'Most Borrowed Books') + Charts.hbars(data.books, { color: '#1c6fe0', rank: true }) + '</section>' +
          '<section class="panel wide">' + UI.panelHead('coins', 'Fine Collection') +
          '<div class="chart-wrap">' + Charts.line({ labels: data.labels, series: [{ name: 'Fines collected', values: data.finesPerMonth, color: '#1fa34a' }], height: 230, label: 'Fines collected per month', tip: UI.money }) + '</div></section>' +
          '</div>';
      }
      $('#rp-period').addEventListener('change', draw);
      $('#rp-print').addEventListener('click', function () { window.print(); });
      $('#rp-pdf').addEventListener('click', function () {
        UI.toast('In the print window, choose “Save as PDF” as the destination.', 'info');
        setTimeout(function () { window.print(); }, 400);
      });
      $('#rp-xls').addEventListener('click', function () {
        var rows = [['NWSDB Library Report', $('#rp-range').textContent], [],
          ['Summary'], ['Books issued', data.issuedCount], ['Books returned', data.returnedCount], ['Active borrowers', data.borrowers], ['Fines collected (Rs.)', data.finesTotal], [],
          ['Monthly borrowing', 'Issued', 'Returned', 'Fines collected (Rs.)']];
        data.labels.forEach(function (l, i) { rows.push([l, data.issuedPerMonth[i], data.returnedPerMonth[i], data.finesPerMonth[i]]); });
        rows.push([], ['Books issued by category', 'Count']); data.cats.forEach(function (c) { rows.push([c.label, c.value]); });
        rows.push([], ['Books returned', 'Count']); data.returnSplit.forEach(function (c) { rows.push([c.label, c.value]); });
        rows.push([], ['Section-wise borrowing', 'Count']); data.sections.forEach(function (c) { rows.push([c.label, c.value]); });
        rows.push([], ['Most borrowed books', 'Book ID', 'Times borrowed']); data.books.forEach(function (c) { rows.push([c.label, c.sub, c.value]); });
        UI.downloadCSV('nwsdb-library-report', rows);
      });
      draw();
    }
  };
})();
