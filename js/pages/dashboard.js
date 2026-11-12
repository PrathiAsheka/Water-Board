window.Pages = window.Pages || {};
(function () {
  'use strict';
  var esc = UI.esc;

  var TYPE_ICON = { issue: 'book', return: 'undo', fine: 'coins', book: 'book', member: 'users', overdue: 'alert', settings: 'settings', system: 'shield' };
  window.ActivityIcon = TYPE_ICON;

  /* Issues per month for the last `n` months ending with the current month. */
  window.monthBuckets = function (n) {
    var t = DateUtil.parse(DateUtil.today()), out = [];
    for (var k = n - 1; k >= 0; k--) {
      var d = new Date(t.getFullYear(), t.getMonth() - k, 1);
      out.push({ key: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), label: UI.MONTHS[d.getMonth()] });
    }
    return out;
  };

  Pages.dashboard = {
    title: 'Dashboard',
    render: function () {
      var S = Store.state, today = DateUtil.today();
      var total = S.books.reduce(function (t, b) { return t + b.qty; }, 0);
      var active = Store.active();
      var overdue = active.filter(Store.isOverdue).length;
      var todays = S.issues.filter(function (i) { return i.returnDate === today; }).length;
      var collected = S.fines.filter(function (f) { return f.paid; }).reduce(function (t, f) { return t + f.amount; }, 0);

      var months = monthBuckets(12);
      var counts = months.map(function (m) { return S.issues.filter(function (i) { return i.issueDate.slice(0, 7) === m.key; }).length; });

      // Categories by number of copies — top 3 plus "Others"
      var byCat = {};
      S.books.forEach(function (b) { byCat[b.category] = (byCat[b.category] || 0) + b.qty; });
      var cats = Object.keys(byCat).map(function (k) { return { label: k, value: byCat[k] }; }).sort(function (a, b) { return b.value - a.value; });
      var colors = ['#1c6fe0', '#1fa34a', '#f08a12', '#7a3fd0'];
      var pie = cats.slice(0, 3);
      var rest = cats.slice(3).reduce(function (t, c) { return t + c.value; }, 0);
      if (rest) pie.push({ label: 'Others', value: rest });
      pie.forEach(function (p, i) { p.color = colors[i]; });

      var upcoming = active.filter(function (i) { return i.dueDate >= today; })
        .sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0; }).slice(0, 5);
      var recent = S.activity.slice(0, 5);

      return UI.pageHead('chart', 'Dashboard', 'Library overview for ' + UI.dateLong(today)) +
        '<div class="stats">' +
        UI.stat('blue', 'book', 'Total Books', UI.num(total), UI.plural(S.books.length, 'title')) +
        UI.stat('green', 'check', 'Available Books', UI.num(total - active.length)) +
        UI.stat('orange', 'book', 'Issued Books', UI.num(active.length)) +
        UI.stat('red', 'alertCircle', 'Overdue Books', UI.num(overdue)) +
        UI.stat('purple', 'undo', "Today's Returns", UI.num(todays)) +
        UI.stat('green', 'coins', 'Collected Fines', UI.money(collected)) +
        '</div>' +

        '<div class="grid-dash-a">' +
        '<section class="panel">' + UI.panelHead('trend', 'Monthly Book Issue Trend') +
        '<div class="chart-wrap">' + Charts.line({ labels: months.map(function (m) { return m.label; }), series: [{ name: 'Books issued', values: counts, color: '#1c6fe0' }], label: 'Books issued per month', tip: function (v) { return UI.plural(v, 'book'); } }) + '</div></section>' +
        '<section class="panel">' + UI.panelHead('pie', 'Book Categories') +
        '<div class="pie-row">' + Charts.pie({ data: pie, label: 'Books by category', tip: function (v) { return v + (v === 1 ? ' copy' : ' copies'); } }) + Charts.legend(pie) + '</div></section>' +
        '</div>' +

        '<div class="grid-dash-b">' +
        '<section class="panel">' + UI.panelHead('calendar', 'Upcoming Returns', '<a href="#/overdue?view=upcoming">View All ' + icon('arrowRight') + '</a>') +
        '<div class="table-wrap"><table class="table mini-table"><thead><tr><th>#</th><th>Member Name</th><th>Book Title</th><th>Return Date</th></tr></thead><tbody>' +
        (upcoming.length ? upcoming.map(function (i, n) {
          var m = Store.member(i.empNo), b = Store.book(i.bookId);
          return '<tr><td>' + (n + 1) + '</td><td>' + esc(m ? m.name : i.empNo) + '</td><td>' + esc(b ? b.name : i.bookId) + '</td><td class="nowrap"><a class="date-link" href="#/return?issue=' + encodeURIComponent(i.id) + '">' + esc(i.dueDate) + '</a></td></tr>';
        }).join('') : '<tr><td colspan="4">' + UI.empty('calendar', 'No upcoming returns.') + '</td></tr>') +
        '</tbody></table></div></section>' +
        '<section class="panel">' + UI.panelHead('history', 'Recent Activities', '<a href="#/activity">View All ' + icon('arrowRight') + '</a>') +
        '<ul class="activity-list">' + recent.map(function (a) {
          return '<li><span class="type-dot t-' + esc(a.type) + '">' + icon(TYPE_ICON[a.type] || 'info') + '</span><span class="txt" title="' + esc(a.desc) + '">' + esc(a.desc) + '</span><span class="when">' + esc(UI.relDay(a.ts)) + ', ' + esc(UI.time(a.ts)) + '</span></li>';
        }).join('') + '</ul></section>' +
        '</div>' +

        '<section class="panel mt">' + UI.panelHead('zap', 'Quick Action') +
        '<div class="quick-actions">' +
        '<a class="btn btn-blue" href="#/issue">' + icon('book') + 'Issue Book</a>' +
        '<a class="btn btn-green" href="#/return">' + icon('undo') + 'Return Book</a>' +
        '<a class="btn btn-purple" href="#/members/new">' + icon('users') + 'Register Member</a>' +
        '<a class="btn btn-orange" href="#/books/new">' + icon('plus') + 'Add Book</a>' +
        '</div></section>';
    }
  };
})();
