window.Pages = window.Pages || {};
(function () {
  'use strict';
  var esc = UI.esc;

  function rulesBox() {
    var s = Store.settings();
    return '<div class="info-box">' + '<h3>' + icon('info') + 'Borrowing Rules</h3><ul>' +
      '<li>Loan Period: ' + s.loanDays + ' Days</li><li>Maximum Books: ' + s.maxBooks + ' per Member</li>' +
      '<li>Late Return Fine: ' + esc(UI.money(s.fineRate)) + ' per Day</li></ul></div>';
  }
  function datalists() {
    var S = Store.state;
    return '<datalist id="dl-members">' + S.members.map(function (m) { return '<option value="' + esc(m.empNo) + '">' + esc(m.name + ' — ' + m.section) + '</option>'; }).join('') + '</datalist>' +
      '<datalist id="dl-books">' + S.books.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(b.name) + '</option>'; }).join('') + '</datalist>';
  }

  /* ================= Issue ================= */
  Pages.issue = {
    title: 'Issue Books',
    render: function () {
      var today = DateUtil.today();
      return UI.pageHead('book', 'Book Issue', 'Issue books to registered members') +
        '<div class="grid-issue">' +
        '<section class="panel">' + UI.panelHead('editForm', 'Issue Form') +
        '<form id="iform" novalidate><div class="panel-body form-grid">' +
        '<div class="field"><label for="i-id">' + icon('idCard') + 'Issue ID</label><input id="i-id" readonly></div>' +
        '<div class="field"><label for="i-emp">' + icon('user') + 'Employee Number <span class="req">*</span></label><div class="input-btn">' +
        '<input id="i-emp" name="emp" list="dl-members" placeholder="Enter employee number" autocomplete="off" autofocus>' +
        '<button type="button" class="btn btn-navy btn-square" id="i-emp-go" aria-label="Find member">' + icon('search') + '</button></div></div>' +
        '<div class="field"><label for="i-mname">' + icon('users') + 'Member Name</label><input id="i-mname" readonly placeholder="-"></div>' +
        '<div class="field"><label for="i-msec">' + icon('building') + 'Section</label><input id="i-msec" readonly placeholder="-"></div>' +
        '<div class="field"><label for="i-book">' + icon('book') + 'Book ID <span class="req">*</span></label><div class="input-btn">' +
        '<input id="i-book" name="book" list="dl-books" placeholder="Enter book ID" autocomplete="off">' +
        '<button type="button" class="btn btn-navy btn-square" id="i-book-go" aria-label="Find book">' + icon('search') + '</button></div></div>' +
        '<div class="field"><label for="i-bname">' + icon('book') + 'Book Name</label><input id="i-bname" readonly placeholder="-"></div>' +
        '<div class="field"><label for="i-date">' + icon('calendar') + 'Issue Date <span class="req">*</span></label><input id="i-date" name="date" type="date" value="' + today + '" max="' + today + '"></div>' +
        '<div class="field"><label for="i-due">' + icon('calendar') + 'Due Date</label><input id="i-due" readonly></div>' +
        '<div class="span-2" id="i-msg" aria-live="polite"></div>' +
        '<div class="span-2 form-actions"><button type="submit" class="btn btn-navy btn-lg" style="min-width:230px">' + icon('book') + 'Issue Book</button>' +
        '<button type="button" class="btn btn-outline btn-lg" id="i-reset" style="min-width:190px">' + icon('refresh') + 'Reset</button></div>' +
        '</div></form></section>' +
        '<section class="panel">' + UI.panelHead('book', 'Selected Book Details') +
        '<div class="panel-body stack"><div id="i-bookcard"></div>' + rulesBox() + '</div></section>' +
        '</div>' +
        '<section class="panel mt">' + UI.panelHead('history', 'Current Borrowed Books by Member', '<span id="i-loancount"></span>') +
        '<div class="table-wrap"><table class="table"><thead><tr><th class="num">#</th><th>Book ID</th><th>Book Name</th><th class="num">Issue Date</th><th class="num">Due Date</th><th class="num">Status</th></tr></thead><tbody id="i-loans"></tbody></table></div></section>' +
        datalists();
    },
    mount: function (root, ctx) {
      var $ = function (s) { return root.querySelector(s); };
      var form = $('#iform'), msg = $('#i-msg');
      var member = null, book = null;

      function say(kind, text) { msg.innerHTML = text ? '<p class="form-alert ' + kind + '">' + icon(kind === 'success' ? 'checkCircle' : kind === 'info' ? 'info' : 'alertCircle') + '<span>' + esc(text) + '</span></p>' : ''; }
      function refreshId() { $('#i-id').value = Store.nextIssueId(); }
      function refreshDue() {
        var d = $('#i-date').value;
        $('#i-due').value = d ? UI.date(DateUtil.add(d, Store.settings().loanDays)) : '';
      }

      function findMember(quiet) {
        var v = $('#i-emp').value.trim();
        member = v ? Store.member(v) : null;
        $('#i-mname').value = member ? member.name : '';
        $('#i-msec').value = member ? member.section : '';
        drawLoans();
        if (!quiet) {
          if (!v) say('danger', 'Enter an employee number.');
          else if (!member) say('danger', 'No member found with employee number "' + v + '".');
          else {
            var loans = Store.activeFor(member.empNo), max = Store.settings().maxBooks;
            var fines = Store.pendingFinesFor(member.empNo).reduce(function (t, f) { return t + f.amount; }, 0);
            if (loans.some(Store.isOverdue)) say('danger', member.name + ' has an overdue book and cannot borrow until it is returned.');
            else if (loans.length >= max) say('danger', member.name + ' has reached the limit of ' + max + ' books.');
            else if (fines) say('warning', member.name + ' has unpaid fines of ' + UI.money(fines) + '. They can still borrow (' + (max - loans.length) + ' more allowed).');
            else say('info', member.name + ' can borrow ' + UI.plural(max - loans.length, 'more book') + '.');
          }
        }
      }
      function findBook(quiet) {
        var v = $('#i-book').value.trim();
        book = v ? Store.book(v) : null;
        $('#i-bname').value = book ? book.name : '';
        drawBook();
        if (!quiet) {
          if (!v) say('danger', 'Enter a book ID.');
          else if (!book) say('danger', 'No book found with ID "' + v + '".');
          else if (Store.available(book) <= 0) say('danger', 'All copies of "' + book.name + '" are currently on loan.');
          else say('', '');
        }
      }
      function drawBook() {
        var el = $('#i-bookcard');
        if (!book) { el.innerHTML = '<div class="placeholder-card">' + icon('book') + '<p>Enter or search a Book ID to see the book details here.</p></div>'; return; }
        var st = Store.bookStatus(book), avail = Store.available(book);
        el.innerHTML = '<div class="book-detail">' + UI.cover(book, 'lg') + '<div class="dl-card">' + UI.dl([
          ['Book Name', book.name], ['Author', book.author], ['Category', book.category], ['ISBN', book.isbn],
          ['Availability', avail > 0 ? UI.badge('success', 'Available', 'checkCircle') + ' <small class="muted">' + avail + ' of ' + book.qty + '</small>' : UI.badge('danger', 'Not Available', 'x'), true],
          ['Shelf Location', book.shelf]
        ]) + '</div></div>';
      }
      function drawLoans() {
        var body = $('#i-loans'), cnt = $('#i-loancount');
        if (!member) { cnt.textContent = ''; body.innerHTML = '<tr><td colspan="6">' + UI.empty('users', 'Enter an employee number to see the books this member currently has.') + '</td></tr>'; return; }
        var loans = Store.activeFor(member.empNo);
        cnt.textContent = member.name + ' · ' + loans.length + ' / ' + Store.settings().maxBooks;
        body.innerHTML = loans.length ? loans.map(function (i, n) {
          var b = Store.book(i.bookId);
          return '<tr class="' + (Store.isOverdue(i) ? 'is-overdue' : '') + '"><td class="num">' + (n + 1) + '</td><td>' + esc(i.bookId) + '</td><td>' + esc(b ? b.name : '') + '</td><td class="num">' + UI.date(i.issueDate) + '</td><td class="num">' + UI.date(i.dueDate) + '</td>' +
            '<td class="num">' + (Store.isOverdue(i) ? UI.badge('danger', 'Overdue') : UI.badge('info', 'Active')) + '</td></tr>';
        }).join('') : '<tr><td colspan="6">' + UI.empty('book', member.name + ' has no books on loan.') + '</td></tr>';
      }

      $('#i-emp-go').addEventListener('click', function () { findMember(false); });
      $('#i-book-go').addEventListener('click', function () { findBook(false); });
      $('#i-emp').addEventListener('change', function () { findMember(false); });
      $('#i-book').addEventListener('change', function () { findBook(false); });
      $('#i-emp').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); findMember(false); $('#i-book').focus(); } });
      $('#i-book').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); findBook(false); } });
      $('#i-date').addEventListener('change', refreshDue);
      $('#i-reset').addEventListener('click', function () {
        form.reset(); $('#i-date').value = DateUtil.today();
        member = book = null; findMember(true); findBook(true); refreshDue(); say('', ''); $('#i-emp').focus();
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        findMember(true); findBook(true);
        try {
          var issue = Store.issueBook({ empNo: $('#i-emp').value.trim(), bookId: $('#i-book').value.trim(), issueDate: $('#i-date').value });
          var b = Store.book(issue.bookId), m = Store.member(issue.empNo);
          UI.toast('"' + b.name + '" issued to ' + m.name + '. Due ' + UI.date(issue.dueDate) + '.');
          say('success', 'Issued ' + issue.id + ': "' + b.name + '" to ' + m.name + ', due back on ' + UI.date(issue.dueDate) + '.');
          msg.querySelector('.form-alert').insertAdjacentHTML('beforeend', '<button type="button" class="btn btn-sm btn-outline" style="margin-left:auto" id="i-slip">' + icon('printer') + 'Print slip</button>');
          $('#i-slip').addEventListener('click', function () {
            UI.receipt({
              title: 'Book Issue Slip', number: issue.id, note: 'Please return the book on or before the due date. Late returns are fined ' + UI.money(Store.settings().fineRate) + ' per day.',
              rows: [['Member', m.name + ' (' + m.empNo + ')'], ['Section', m.section], ['Book', b.name + ' (' + b.id + ')'], ['Shelf', b.shelf], ['Issue Date', UI.date(issue.issueDate)], ['Due Date', UI.date(issue.dueDate)]]
            });
          });
          $('#i-book').value = ''; book = null; findBook(true); drawLoans(); refreshId();
          App.refreshHeader();
        } catch (err) {
          if (!err.userFacing) throw err;
          say('danger', err.message);
        }
      });

      refreshId(); refreshDue();
      if (ctx.query.get('member')) { $('#i-emp').value = ctx.query.get('member'); findMember(false); }
      else findMember(true);
      if (ctx.query.get('book')) { $('#i-book').value = ctx.query.get('book'); findBook(!!ctx.query.get('member')); if (!ctx.query.get('member')) $('#i-emp').focus(); }
      else findBook(true);
    }
  };

  /* ================= Return ================= */
  Pages['return'] = {
    title: 'Return Books',
    render: function () {
      return UI.pageHead('undo', 'Book Return', 'Find an issued book, calculate late fines and process the return') +
        '<section class="panel">' + UI.panelHead('search', 'Search Issued Book') +
        '<form class="panel-body" id="rsearch" novalidate><div class="search-panel">' +
        '<div class="field"><label for="r-by">' + icon('filter') + 'Search by</label><div class="select-wrap"><select id="r-by">' +
        '<option value="issue">Issue ID</option><option value="book">Book ID</option><option value="emp">Employee Number</option><option value="name">Member Name</option></select></div></div>' +
        '<div class="field"><label for="r-q">' + icon('search') + 'Search term</label><input id="r-q" placeholder="e.g. BI-2026-00125" autocomplete="off" autofocus></div>' +
        '<button type="submit" class="btn btn-navy">' + icon('search') + 'Search</button>' +
        '<button type="button" class="btn btn-outline" id="r-clear">' + icon('refresh') + 'Clear</button>' +
        '</div><div id="r-results" class="result-list"></div></form></section>' +
        '<div id="r-detail" class="mt"></div>' +
        '<section class="panel mt">' + UI.panelHead('history', "Today's Returns") +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Issue ID</th><th>Member</th><th>Book</th><th class="num">Due Date</th><th class="num">Late Days</th><th class="right">Fine</th><th class="num">Fine Status</th><th class="num">Receipt</th></tr></thead><tbody id="r-today"></tbody></table></div></section>';
    },
    mount: function (root, ctx) {
      var $ = function (s) { return root.querySelector(s); };
      var selected = null;
      var PH = { issue: 'e.g. BI-2026-00125', book: 'e.g. BK-005', emp: 'e.g. EMP-1001', name: 'e.g. Perera' };
      $('#r-by').addEventListener('change', function () { $('#r-q').placeholder = PH[this.value]; $('#r-q').focus(); });

      function candidates() {
        var today = DateUtil.today();
        return Store.state.issues.filter(function (i) { return !i.returnDate || i.returnDate === today; });
      }
      function search() {
        var by = $('#r-by').value, q = $('#r-q').value.trim().toLowerCase();
        var res = $('#r-results');
        if (!q) { res.innerHTML = '<p class="form-alert danger">' + icon('alertCircle') + '<span>Enter something to search for.</span></p>'; return; }
        var list = candidates().filter(function (i) {
          var m = Store.member(i.empNo);
          if (by === 'issue') return i.id.toLowerCase().indexOf(q) >= 0;
          if (by === 'book') return i.bookId.toLowerCase().indexOf(q) >= 0;
          if (by === 'emp') return i.empNo.toLowerCase().indexOf(q) >= 0;
          return m && m.name.toLowerCase().indexOf(q) >= 0;
        }).sort(function (a, b) { return (a.returnDate ? 1 : 0) - (b.returnDate ? 1 : 0) || (a.dueDate < b.dueDate ? -1 : 1); });
        if (!list.length) { res.innerHTML = '<p class="form-alert warning">' + icon('info') + '<span>No books currently on loan match that search.</span></p>'; select(null); return; }
        if (list.length === 1) { res.innerHTML = ''; select(list[0].id); return; }
        res.innerHTML = '<p class="field-hint">' + list.length + ' matching loans — select one to process.</p><div class="panel"><div class="table-wrap"><table class="table table-light"><thead><tr><th>Issue ID</th><th>Member</th><th>Book</th><th>Due Date</th><th>Status</th><th></th></tr></thead><tbody>' +
          list.map(function (i) {
            var m = Store.member(i.empNo), b = Store.book(i.bookId);
            var st = i.returnDate ? UI.badge('neutral', 'Returned today') : Store.isOverdue(i) ? UI.badge('danger', UI.plural(Store.lateDays(i), 'day') + ' late') : UI.badge('info', 'On loan');
            return '<tr data-row="' + esc(i.id) + '"><td class="strong">' + esc(i.id) + '</td><td>' + esc(m ? m.name : i.empNo) + ' <span class="muted">(' + esc(i.empNo) + ')</span></td><td>' + esc(b ? b.name : i.bookId) + '</td><td>' + UI.date(i.dueDate) + '</td><td>' + st + '</td>' +
              '<td class="right"><button type="button" class="btn btn-sm btn-soft" data-pick="' + esc(i.id) + '">Select</button></td></tr>';
          }).join('') + '</tbody></table></div></div>';
        select(null);
      }

      function receiptFor(i) {
        var m = Store.member(i.empNo), b = Store.book(i.bookId), f = i.fineId ? Store.fine(i.fineId) : null;
        var rows = [['Issue ID', i.id], ['Member', (m ? m.name : '') + ' (' + i.empNo + ')'], ['Book', (b ? b.name : '') + ' (' + i.bookId + ')'],
          ['Issue Date', UI.date(i.issueDate)], ['Due Date', UI.date(i.dueDate)], ['Return Date', UI.date(i.returnDate)], ['Late Days', String(Store.lateDays(i))]];
        if (f) rows.push(['Fine Status', f.paid ? 'Paid · ' + f.receiptNo : 'Pending — not yet paid']);
        UI.receipt({
          title: f && f.paid ? 'Fine Payment Receipt' : 'Book Return Receipt', number: f && f.paid ? f.receiptNo : i.id, rows: rows,
          total: f ? f.amount : 0, totalLabel: f ? (f.paid ? 'Fine Paid' : 'Fine Due') : 'Fine'
        });
      }

      function select(id) {
        selected = id ? Store.issue(id) : null;
        root.querySelectorAll('[data-row]').forEach(function (tr) { tr.classList.toggle('is-selected', !!selected && tr.dataset.row === selected.id); });
        drawDetail();
      }

      function drawDetail(retDate) {
        var el = $('#r-detail');
        if (!selected) { el.innerHTML = ''; return; }
        var i = selected, m = Store.member(i.empNo), b = Store.book(i.bookId), s = Store.settings();
        var returned = !!i.returnDate;
        var rd = returned ? i.returnDate : (retDate || DateUtil.today());
        var late = Math.max(0, DateUtil.diff(i.dueDate, rd));
        var fineRec = i.fineId ? Store.fine(i.fineId) : null;
        var fine = fineRec ? fineRec.amount : late * s.fineRate;
        var loans = m ? Store.activeFor(m.empNo).length : 0;
        var pend = m ? Store.pendingFinesFor(m.empNo).filter(function (f) { return f !== fineRec; }).reduce(function (t, f) { return t + f.amount; }, 0) : 0;

        var banner;
        if (returned && fineRec && !fineRec.paid) banner = '<p class="form-alert danger">' + icon('alert') + '<span>Book returned. A fine of <strong>' + UI.money(fine) + '</strong> is still pending — collect it now or later from Fine Management.</span></p>';
        else if (returned) banner = '<p class="form-alert success">' + icon('checkCircle') + '<span>Book returned on ' + UI.date(i.returnDate) + (fineRec ? '. Fine of ' + UI.money(fine) + ' paid — receipt ' + esc(fineRec.receiptNo) + '.' : ' with no fine.') + '</span></p>';
        else if (late) banner = '<p class="form-alert warning">' + icon('alert') + '<span>This book is <strong>' + UI.plural(late, 'day') + ' overdue</strong>. A fine of <strong>' + UI.money(fine) + '</strong> applies (' + late + ' × ' + UI.money(s.fineRate) + ').</span></p>';
        else banner = '<p class="form-alert success">' + icon('checkCircle') + '<span>Returned on time — no fine.</span></p>';

        el.innerHTML =
          '<div class="grid-return">' +
          '<section class="panel">' + UI.panelHead('user', 'Member Details') + '<div class="panel-body"><div class="member-card">' + UI.avatar(m, 'md') + UI.dl([
            ['Name', m ? m.name : '(member removed)'], ['Employee No.', i.empNo], ['Section', m ? m.section : '—'], ['Designation', m ? m.designation : '—'],
            ['Phone', m ? m.phone : '—'], ['Books on loan', loans + ' / ' + s.maxBooks],
            ['Other unpaid fines', pend ? '<span class="amount amount-due">' + esc(UI.money(pend)) + '</span>' : 'None', true]
          ]) + '</div></div></section>' +
          '<section class="panel">' + UI.panelHead('book', 'Book Details') + '<div class="panel-body"><div class="member-card">' + UI.cover(b, 'md') + UI.dl([
            ['Book Name', b ? b.name : '(book removed)'], ['Book ID', i.bookId], ['Author', b ? b.author : '—'], ['Category', b ? b.category : '—'], ['ISBN', b ? b.isbn : '—'], ['Shelf Location', b ? b.shelf : '—']
          ]) + '</div></div></section>' +
          '</div>' +
          '<section class="panel mt ' + (fine > 0 && !(fineRec && fineRec.paid) ? 'is-late' : 'is-ontime') + '">' + UI.panelHead('receipt', 'Loan & Fine Details — ' + i.id) +
          '<div class="panel-body">' + banner +
          '<div class="loan-summary" style="margin-top:14px">' +
          '<div class="ls-item"><span>Issue Date</span><strong>' + UI.date(i.issueDate) + '</strong></div>' +
          '<div class="ls-item"><span>Due Date</span><strong>' + UI.date(i.dueDate) + '</strong></div>' +
          '<div class="ls-item field"><span><label for="r-date">Return Date</label></span>' + (returned ? '<strong>' + UI.date(i.returnDate) + '</strong>' :
            '<input id="r-date" type="date" value="' + rd + '" min="' + i.issueDate + '" max="' + DateUtil.today() + '">') + '</div>' +
          '</div>' +
          '<div class="fine-box">' +
          '<div class="fine-tile"><span>Late Days</span><strong>' + late + '</strong><small>Calculated automatically from the due date</small></div>' +
          '<div class="fine-tile fine-amount"><span>Fine Amount</span><strong>' + UI.money(fine) + '</strong><small>' + late + ' day(s) × ' + UI.money(s.fineRate) + (fineRec ? ' · ' + (fineRec.paid ? 'Paid' : 'Pending') : '') + '</small></div>' +
          '</div>' +
          '<div class="return-actions">' +
          '<button type="button" class="btn btn-navy btn-lg" id="r-return"' + (returned ? ' disabled' : '') + '>' + icon('undo') + 'Return Book</button>' +
          '<button type="button" class="btn btn-orange btn-lg" id="r-collect"' + (fine > 0 && !(fineRec && fineRec.paid) ? '' : ' disabled') + '>' + icon('coins') + 'Collect Fine</button>' +
          '<button type="button" class="btn btn-outline btn-lg" id="r-print"' + (returned ? '' : ' disabled') + '>' + icon('printer') + 'Print Receipt</button>' +
          '</div></div></section>';

        var dateIn = $('#r-date');
        if (dateIn) dateIn.addEventListener('change', function () {
          if (!this.value || this.value < i.issueDate || this.value > DateUtil.today()) { UI.toast('Choose a date between the issue date and today.', 'danger'); this.value = DateUtil.today(); }
          drawDetail(this.value);
        });
        $('#r-return').addEventListener('click', function () {
          var d = dateIn ? dateIn.value : DateUtil.today();
          var proceed = fine > 0
            ? UI.confirm({ title: 'Return without collecting fine?', message: 'This return has a fine of ' + UI.money(fine) + '. Returning now will record the fine as pending. Use "Collect Fine" to return and collect payment together.', ok: 'Return, fine pending' })
            : Promise.resolve(true);
          proceed.then(function (ok) {
            if (!ok) return;
            try { Store.returnBook(i.id, d, false); UI.toast('Book returned.'); after(); } catch (err) { UI.toast(err.message, 'danger'); }
          });
        });
        $('#r-collect').addEventListener('click', function () {
          var d = dateIn ? dateIn.value : DateUtil.today();
          UI.confirm({ title: 'Collect fine', message: 'Collect ' + UI.money(fine) + ' from ' + (m ? m.name : i.empNo) + (returned ? '' : ' and mark the book as returned') + '?', ok: 'Collect ' + UI.money(fine) }).then(function (ok) {
            if (!ok) return;
            try {
              if (returned) Store.payFines([fineRec.id]);
              else Store.returnBook(i.id, d, true);
              UI.toast('Fine collected.');
              after();
              receiptFor(selected);
            } catch (err) { UI.toast(err.message, 'danger'); }
          });
        });
        $('#r-print').addEventListener('click', function () { receiptFor(selected); });
      }

      function after() {
        selected = Store.issue(selected.id);
        drawDetail(); drawToday(); App.refreshHeader();
        var res = $('#r-results'); if (res.querySelector('table')) search();
      }

      function drawToday() {
        var today = DateUtil.today();
        var list = Store.state.issues.filter(function (i) { return i.returnDate === today; }).reverse();
        $('#r-today').innerHTML = list.length ? list.map(function (i) {
          var m = Store.member(i.empNo), b = Store.book(i.bookId), f = i.fineId ? Store.fine(i.fineId) : null;
          return '<tr><td class="strong"><button class="link-btn" data-open="' + esc(i.id) + '">' + esc(i.id) + '</button></td><td>' + esc(m ? m.name : i.empNo) + '</td><td>' + esc(b ? b.name : i.bookId) + '</td><td class="num">' + UI.date(i.dueDate) + '</td>' +
            '<td class="num">' + Store.lateDays(i) + '</td><td class="right amount">' + (f ? UI.money(f.amount) : '—') + '</td>' +
            '<td class="num">' + (!f ? UI.badge('neutral', 'No fine') : f.paid ? UI.badge('success', 'Paid') : UI.badge('danger', 'Pending')) + '</td>' +
            '<td class="num">' + (f && f.receiptNo ? esc(f.receiptNo) : '—') + '</td></tr>';
        }).join('') : '<tr><td colspan="8">' + UI.empty('undo', 'No books have been returned today yet.') + '</td></tr>';
      }

      $('#rsearch').addEventListener('submit', function (e) { e.preventDefault(); search(); });
      $('#r-clear').addEventListener('click', function () { $('#r-q').value = ''; $('#r-results').innerHTML = ''; select(null); $('#r-q').focus(); });
      root.addEventListener('click', function (e) {
        var p = e.target.closest('[data-pick]'); if (p) select(p.dataset.pick);
        var o = e.target.closest('[data-open]'); if (o) { $('#r-by').value = 'issue'; $('#r-q').value = o.dataset.open; select(o.dataset.open); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      });

      drawToday();
      var pre = ctx.query.get('issue');
      if (pre) { $('#r-by').value = 'issue'; $('#r-q').value = pre; search(); }
    }
  };

  /* ================= Overdue ================= */
  Pages.overdue = {
    title: 'Overdue Books',
    render: function (ctx) {
      var view = ctx.query.get('view') === 'upcoming' ? 'upcoming' : 'overdue';
      var today = DateUtil.today();
      var over = Store.active().filter(Store.isOverdue);
      var accrued = over.reduce(function (t, i) { return t + Store.fineFor(Store.lateDays(i)); }, 0);
      var members = {}; over.forEach(function (i) { members[i.empNo] = 1; });
      var longest = over.reduce(function (t, i) { return Math.max(t, Store.lateDays(i)); }, 0);
      var dueSoon = Store.active().filter(function (i) { return i.dueDate >= today && DateUtil.diff(today, i.dueDate) <= 3; }).length;
      return UI.pageHead('alert', 'Overdue Books', 'Books past their due date and loans due back soon') +
        '<div class="stats">' +
        UI.stat('red', 'alert', 'Overdue Books', UI.num(over.length)) +
        UI.stat('purple', 'users', 'Members Affected', UI.num(Object.keys(members).length)) +
        UI.stat('orange', 'coins', 'Fines Accruing', UI.money(accrued), 'Collected when returned') +
        UI.stat('navy', 'clock', 'Longest Overdue', UI.plural(longest, 'day')) +
        UI.stat('blue', 'calendar', 'Due in 3 Days', UI.num(dueSoon)) +
        '</div>' +
        '<div class="toolbar">' +
        '<div class="chips" role="tablist"><button class="chip' + (view === 'overdue' ? ' active' : '') + '" data-view="overdue" role="tab" aria-selected="' + (view === 'overdue') + '">Overdue</button>' +
        '<button class="chip' + (view === 'upcoming' ? ' active' : '') + '" data-view="upcoming" role="tab" aria-selected="' + (view === 'upcoming') + '">Due Soon</button></div>' +
        '<label class="search-box">' + icon('search') + '<span class="sr-only">Search</span><input id="o-q" type="search" placeholder="Search member, book or issue ID…"></label>' +
        '<label class="select-box" id="o-sev-wrap">' + icon('filter') + '<span class="sr-only">Severity</span><select id="o-sev"><option value="">All durations</option><option value="1">1–7 days</option><option value="2">8–30 days</option><option value="3">Over 30 days</option></select></label>' +
        '<span class="grow"></span><button class="btn btn-green" id="o-export" type="button">' + icon('sheet') + 'Export Excel</button></div>' +
        '<section class="panel"><div class="table-wrap"><table class="table"><thead id="o-head"></thead><tbody id="o-body"></tbody></table></div></section>';
    },
    mount: function (root, ctx) {
      var $ = function (s) { return root.querySelector(s); };
      var view = ctx.query.get('view') === 'upcoming' ? 'upcoming' : 'overdue';
      function list() {
        var today = DateUtil.today(), q = $('#o-q').value.trim().toLowerCase(), sev = $('#o-sev').value;
        return Store.active().filter(function (i) {
          if (view === 'overdue' ? !Store.isOverdue(i) : i.dueDate < today) return false;
          var m = Store.member(i.empNo), b = Store.book(i.bookId);
          if (q && ![i.id, i.empNo, m && m.name, b && b.name, i.bookId].some(function (v) { return v && String(v).toLowerCase().indexOf(q) >= 0; })) return false;
          if (view === 'overdue' && sev) {
            var d = Store.lateDays(i);
            if (sev === '1' && d > 7) return false;
            if (sev === '2' && (d < 8 || d > 30)) return false;
            if (sev === '3' && d <= 30) return false;
          }
          return true;
        }).sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0; });
      }
      function draw() {
        $('#o-sev-wrap').hidden = view !== 'overdue';
        var rows = list(), today = DateUtil.today();
        $('#o-head').innerHTML = '<tr><th>Issue ID</th><th>Member</th><th>Book</th><th class="num">Issue Date</th><th class="num">Due Date</th>' +
          (view === 'overdue' ? '<th class="num">Days Overdue</th><th class="right">Fine Accrued</th>' : '<th class="num">Due In</th>') + '<th class="num">Action</th></tr>';
        $('#o-body').innerHTML = rows.length ? rows.map(function (i) {
          var m = Store.member(i.empNo), b = Store.book(i.bookId), d = Store.lateDays(i);
          var sevBadge = d > 30 ? 'danger' : d > 7 ? 'warning' : 'info';
          var dueIn = DateUtil.diff(today, i.dueDate);
          return '<tr class="' + (view === 'overdue' ? 'is-overdue' : '') + '"><td class="strong nowrap">' + esc(i.id) + '</td>' +
            '<td><div class="cell-main">' + UI.avatar(m, 'xs') + '<div>' + esc(m ? m.name : i.empNo) + '<small>' + esc(i.empNo) + (m ? ' · ' + esc(m.phone) : '') + '</small></div></div></td>' +
            '<td>' + esc(b ? b.name : i.bookId) + '<small class="muted" style="display:block">' + esc(i.bookId) + '</small></td>' +
            '<td class="num">' + UI.date(i.issueDate) + '</td><td class="num">' + UI.date(i.dueDate) + '</td>' +
            (view === 'overdue' ? '<td class="num">' + UI.badge(sevBadge, UI.plural(d, 'day')) + '</td><td class="right amount amount-due">' + UI.money(Store.fineFor(d)) + '</td>'
              : '<td class="num">' + UI.badge(dueIn === 0 ? 'warning' : 'info', dueIn === 0 ? 'Today' : UI.plural(dueIn, 'day')) + '</td>') +
            '<td class="num"><a class="btn btn-sm btn-navy" href="#/return?issue=' + encodeURIComponent(i.id) + '">' + icon('undo') + 'Process Return</a></td></tr>';
        }).join('') : '<tr><td colspan="8">' + UI.empty('checkCircle', view === 'overdue' ? 'No overdue books — everything is within its due date.' : 'No upcoming returns.') + '</td></tr>';
      }
      root.addEventListener('click', function (e) {
        var c = e.target.closest('[data-view]');
        if (!c) return;
        view = c.dataset.view;
        root.querySelectorAll('[data-view]').forEach(function (b) { var on = b === c; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
        history.replaceState(null, '', '#/overdue' + (view === 'upcoming' ? '?view=upcoming' : ''));
        draw();
      });
      $('#o-q').addEventListener('input', draw);
      $('#o-sev').addEventListener('change', draw);
      $('#o-export').addEventListener('click', function () {
        var rows = [['Issue ID', 'Employee No', 'Member', 'Phone', 'Section', 'Book ID', 'Book', 'Issue Date', 'Due Date', 'Days Overdue', 'Fine Accrued (Rs.)']];
        list().forEach(function (i) {
          var m = Store.member(i.empNo) || {}, b = Store.book(i.bookId) || {}, d = Store.lateDays(i);
          rows.push([i.id, i.empNo, m.name, m.phone, m.section, i.bookId, b.name, UI.date(i.issueDate), UI.date(i.dueDate), d, Store.fineFor(d)]);
        });
        UI.downloadCSV(view === 'overdue' ? 'nwsdb-overdue-books' : 'nwsdb-upcoming-returns', rows);
      });
      draw();
    }
  };
})();
