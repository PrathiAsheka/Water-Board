/*
 * Data layer. All records live in localStorage under one key so the system works
 * without a server. Replace the functions in `Store` with API calls when a backend exists.
 */
(function () {
  'use strict';
  var KEY = 'nwsdb-lms-v1';
  var VERSION = 1;

  function pad(n, l) { return String(n).padStart(l || 2, '0'); }

  /* ---------- Date helpers (dates are stored as YYYY-MM-DD strings) ---------- */
  var D = {
    iso: function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); },
    parse: function (s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); },
    today: function () { return D.iso(new Date()); },
    add: function (s, n) { var d = D.parse(s); d.setDate(d.getDate() + n); return D.iso(d); },
    /* whole days from a to b (b - a) */
    diff: function (a, b) {
      var pa = a.split('-').map(Number), pb = b.split('-').map(Number);
      return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 864e5);
    },
    nowStamp: function () { var d = new Date(); return D.iso(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); },
    monthKey: function (s) { return s.slice(0, 7); }
  };
  window.DateUtil = D;

  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  var SECTIONS = ['Engineering', 'Water Quality', 'Operations & Maintenance', 'Planning & Design', 'Finance', 'HR & Administration', 'Information Technology', 'Procurement'];
  var DESIGNATIONS = ['Chief Engineer', 'Engineer', 'Assistant Engineer', 'Chemist', 'Technical Officer', 'Accountant', 'Management Assistant', 'IT Officer', 'Training Officer', 'Draughtsman'];
  var CATEGORIES = ['Water Management', 'Engineering', 'Environmental Science', 'Management', 'Administration', 'Programming', 'Finance', 'Reference'];
  var OFFICERS = ['W. Jayasuriya', 'K. Mendis', 'R. Samarasinghe'];

  /* ---------- Demo seed data ---------- */
  var SEED_BOOKS = [
    ['BK-001', 'Clean Water for Life', 'John Smith', 'Waterline Press', '978-0415710015', 'Water Management', 'A1-01', 5],
    ['BK-002', 'Project Management', 'Sarah Johnson', 'Pearson', '978-0133898514', 'Management', 'B2-03', 3],
    ['BK-003', 'Environmental Engineering', 'David Wilson', 'McGraw-Hill', '978-0072492712', 'Engineering', 'C1-02', 4],
    ['BK-004', 'Public Administration', 'R. Perera', 'Sarasavi Publishers', '978-9553100421', 'Administration', 'D1-01', 6],
    ['BK-005', 'Drainage Systems', 'N. Jayasinghe', 'Godage International', '978-9553027810', 'Engineering', 'C1-03', 7],
    ['BK-006', 'Water Resources Management', 'Neil Grigg', 'Routledge', '978-0415510561', 'Water Management', 'A1-02', 4],
    ['BK-007', 'Clean Code', 'Robert C. Martin', 'Prentice Hall', '978-0132350884', 'Programming', 'A1-03', 3],
    ['BK-008', 'Python Programming', 'John Zelle', 'Franklin Beedle', '978-1590282755', 'Programming', 'A2-01', 4],
    ['BK-009', 'Data Science Basics', 'Joel Grus', "O'Reilly Media", '978-1492041139', 'Programming', 'A2-02', 3],
    ['BK-010', 'Water Supply Engineering', 'S. K. Garg', 'Khanna Publishers', '978-8174091208', 'Engineering', 'C2-01', 5],
    ['BK-011', 'Environmental Science', 'G. Tyler Miller', 'Cengage', '978-1337569613', 'Environmental Science', 'E1-01', 4],
    ['BK-012', 'Drainage Design Manual', 'K. Fernando', 'Technical Publications', '978-9559012304', 'Engineering', 'C2-02', 2],
    ['BK-013', 'Wastewater Treatment', 'Metcalf & Eddy', 'McGraw-Hill', '978-0073401188', 'Water Management', 'A3-01', 3],
    ['BK-014', 'Hydraulics in Civil Engineering', 'A. Chadwick', 'CRC Press', '978-0415672450', 'Engineering', 'C2-03', 3],
    ['BK-015', 'Financial Accounting', 'F. Wood', 'Pearson', '978-1292365435', 'Finance', 'F1-01', 4],
    ['BK-016', 'Leadership in Public Service', 'M. Silva', 'Vijitha Yapa', '978-9556653210', 'Management', 'B2-04', 3],
    ['BK-017', 'Procurement Guidelines', 'Ministry of Finance', 'Government Press', '978-9551234001', 'Administration', 'D1-02', 5],
    ['BK-018', 'Water Quality Testing', 'A. Bartram', 'WHO Press', '978-0419223200', 'Environmental Science', 'E1-02', 4],
    ['BK-019', 'Oxford English Dictionary', 'Oxford', 'Oxford University Press', '978-0198611868', 'Reference', 'R1-01', 2],
    ['BK-020', 'Groundwater Hydrology', 'D. K. Todd', 'Wiley', '978-0471059370', 'Water Management', 'A3-02', 3]
  ];

  var SEED_MEMBERS = [
    ['EMP-1001', 'Mr. R. Perera', 'Engineering', 'Engineer'],
    ['EMP-1002', 'Ms. S. Fernando', 'Planning & Design', 'Assistant Engineer'],
    ['EMP-1003', 'Mr. K. Silva', 'Water Quality', 'Chemist'],
    ['EMP-1004', 'Ms. D. Wickramasinghe', 'HR & Administration', 'Management Assistant'],
    ['EMP-1005', 'Mr. N. Jayasinghe', 'Operations & Maintenance', 'Technical Officer'],
    ['EMP-1006', 'Ms. P. Kumari', 'Finance', 'Accountant'],
    ['EMP-1007', 'Mr. A. Bandara', 'Information Technology', 'IT Officer'],
    ['EMP-1008', 'Ms. T. Gunawardena', 'Engineering', 'Engineer'],
    ['EMP-1009', 'Mr. M. Rathnayake', 'Procurement', 'Management Assistant'],
    ['EMP-1010', 'Ms. H. Abeysekara', 'Water Quality', 'Chemist'],
    ['EMP-1011', 'Mr. L. Herath', 'Operations & Maintenance', 'Technical Officer'],
    ['EMP-1012', 'Ms. C. Senanayake', 'Planning & Design', 'Draughtsman'],
    ['EMP-1013', 'Mr. J. Karunaratne', 'Engineering', 'Chief Engineer'],
    ['EMP-1014', 'Ms. I. Jayawardena', 'HR & Administration', 'Training Officer']
  ];

  /* [memberIndex, bookId, issuedDaysAgo] — books currently on loan */
  var SEED_ACTIVE = [
    [0, 'BK-006', 12], [1, 'BK-002', 13], [2, 'BK-003', 14], [3, 'BK-004', 15], [4, 'BK-005', 16],
    [5, 'BK-008', 18], [5, 'BK-009', 23], [6, 'BK-007', 20], [7, 'BK-012', 30], [8, 'BK-013', 25],
    [9, 'BK-018', 5], [10, 'BK-010', 3], [11, 'BK-014', 17], [12, 'BK-002', 9], [13, 'BK-004', 2],
    [1, 'BK-020', 22], [3, 'BK-016', 8]
  ];

  function defaultSettings() {
    return {
      libraryName: 'NWSDB Library',
      organization: 'National Water Supply and Drainage Board',
      branch: 'Head Office Library',
      phone: '+94 11 000 0000',
      email: 'library@example.lk',
      hours: 'Mon – Fri, 8.30 AM – 4.15 PM',
      loanDays: 14,
      fineRate: 50,
      maxBooks: 3,
      theme: 'light',
      officer: { name: 'W. Jayasuriya', designation: 'Senior Training Officer', email: 'training@example.lk', phone: '071 000 0000', username: 'admin' },
      password: 'admin123',
      lastBackup: null
    };
  }

  function seed() {
    var r = rng(20261112);
    var today = D.today();
    var pick = function (a) { return a[Math.floor(r() * a.length)]; };
    var settings = defaultSettings();

    var books = SEED_BOOKS.map(function (b) {
      return { id: b[0], name: b[1], author: b[2], publisher: b[3], isbn: b[4], category: b[5], shelf: b[6], qty: b[7], desc: '', cover: null, added: D.add(today, -420) };
    });
    books[9].added = today; // "New book added" shows in today's activity

    var members = SEED_MEMBERS.map(function (m, i) {
      var last = m[1].split(' ').pop().toLowerCase();
      return {
        empNo: m[0], name: m[1], section: m[2], designation: m[3],
        nic: (1975 + Math.floor(r() * 25)) + pad(Math.floor(r() * 1e8), 8),
        phone: '07' + Math.floor(r() * 9) + ' ' + pad(Math.floor(r() * 1e7), 7),
        email: last + '@example.lk', photo: null, joined: D.add(today, -520 + i * 12)
      };
    });
    members[5].joined = today;

    /* Historical (returned) loans over the last year */
    var raw = [];
    var intensity = [0.9, 1.0, 1.2, 1.5, 1.3, 1.6, 1.5, 2.0, 1.6, 1.4, 1.1, 0.9];
    for (var back = 365; back >= 20; back--) {
      var day = D.add(today, -back), dt = D.parse(day), dow = dt.getDay();
      if (dow === 0 || dow === 6) continue;
      var n = Math.floor(r() * intensity[dt.getMonth()] * 2.4);
      for (var k = 0; k < n; k++) {
        var keep = 4 + Math.floor(r() * 17);
        raw.push({ bookId: pick(books).id, empNo: pick(members).empNo, issueDate: day, returnDate: D.add(day, keep) });
      }
    }
    // Returned today (one on time, one paid late, one unpaid late)
    [[0, 'BK-011', 10, false], [4, 'BK-001', 15, false], [9, 'BK-015', 16, true]].forEach(function (x) {
      raw.push({ bookId: x[1], empNo: members[x[0]].empNo, issueDate: D.add(today, -x[2]), returnDate: today, unpaid: x[3] });
    });
    SEED_ACTIVE.forEach(function (x) {
      raw.push({ bookId: x[1], empNo: members[x[0]].empNo, issueDate: D.add(today, -x[2]), returnDate: null });
    });
    raw.sort(function (a, b) { return a.issueDate < b.issueDate ? -1 : a.issueDate > b.issueDate ? 1 : 0; });

    var issues = [], fines = [], counters = {}, fseq = 0, rseq = 0;
    raw.forEach(function (x) {
      var y = x.issueDate.slice(0, 4);
      counters[y] = (counters[y] || 0) + 1;
      var issue = {
        id: 'BI-' + y + '-' + pad(counters[y], 5), bookId: x.bookId, empNo: x.empNo,
        issueDate: x.issueDate, dueDate: D.add(x.issueDate, settings.loanDays), returnDate: x.returnDate,
        fineId: null, officer: pick(OFFICERS)
      };
      if (x.returnDate) {
        var late = Math.max(0, D.diff(issue.dueDate, x.returnDate));
        if (late > 0) {
          var paid = !x.unpaid && r() < 0.88;
          var f = {
            id: 'FN-' + pad(++fseq, 5), issueId: issue.id, empNo: x.empNo, bookId: x.bookId,
            lateDays: late, amount: late * settings.fineRate, paid: paid,
            paymentDate: paid ? x.returnDate : null,
            receiptNo: paid ? 'RC-' + x.returnDate.slice(0, 4) + '-' + pad(++rseq, 5) : null
          };
          fines.push(f);
          issue.fineId = f.id;
        }
      }
      issues.push(issue);
    });

    /* Activity log derived from the last 45 days of loans */
    var activity = [];
    var now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
    var stamp = function (day, lo, hi) {
      lo = lo || 480; hi = hi || 1020;
      if (day === today) { hi = Math.min(hi, nowMin); if (hi <= lo) lo = Math.max(0, hi - 90); }
      var m = lo + Math.floor(r() * Math.max(1, hi - lo));
      return day + 'T' + pad(Math.floor(m / 60)) + ':' + pad(m % 60);
    };
    var since = D.add(today, -45);
    var bookById = {}, memById = {}, fineById = {};
    books.forEach(function (b) { bookById[b.id] = b; });
    members.forEach(function (m) { memById[m.empNo] = m; });
    fines.forEach(function (f) { fineById[f.id] = f; });

    issues.forEach(function (i) {
      var b = bookById[i.bookId], m = memById[i.empNo];
      if (i.issueDate >= since) {
        activity.push({ ts: stamp(i.issueDate), officer: i.officer, type: 'issue', action: 'Book Issued', desc: b.name + ' (' + b.id + ') issued to ' + m.name + ' (' + m.empNo + ')' });
      }
      if (i.returnDate && i.returnDate >= since) {
        var f = i.fineId ? fineById[i.fineId] : null;
        var ts = stamp(i.returnDate);
        activity.push({ ts: ts, officer: pick(OFFICERS), type: 'return', action: 'Book Returned', desc: b.name + ' (' + b.id + ') returned by ' + m.name + (f ? ' — ' + f.lateDays + ' day(s) late' : '') });
        if (f && f.paid) activity.push({ ts: ts, officer: pick(OFFICERS), type: 'fine', action: 'Fine Collected', desc: 'Rs. ' + f.amount + ' collected from ' + m.name + ' (receipt ' + f.receiptNo + ')' });
      }
    });
    activity.push({ ts: stamp(today, 540, 600), officer: OFFICERS[0], type: 'book', action: 'Book Added', desc: 'New book added: Water Supply Engineering (BK-010)' });
    activity.push({ ts: stamp(today, 520, 580), officer: OFFICERS[1], type: 'member', action: 'Member Registered', desc: 'Member registered: Ms. P. Kumari (EMP-1006)' });
    issues.filter(function (i) { return !i.returnDate && i.dueDate < today; }).slice(0, 4).forEach(function (i) {
      activity.push({ ts: stamp(today, 480, 510), officer: 'System', type: 'overdue', action: 'Overdue Notice', desc: 'Overdue book: ' + bookById[i.bookId].name + ' — ' + memById[i.empNo].name });
    });
    activity.push({ ts: stamp(D.add(today, -6)), officer: OFFICERS[0], type: 'settings', action: 'Settings Updated', desc: 'Circulation rules reviewed: 14-day loan, Rs. 50/day fine, 3 books per member' });
    activity.sort(function (a, b) { return a.ts < b.ts ? 1 : a.ts > b.ts ? -1 : 0; });
    activity.forEach(function (a, i) { a.id = 'AL-' + pad(activity.length - i, 5); });

    return { v: VERSION, settings: settings, books: books, members: members, issues: issues, fines: fines, activity: activity };
  }

  /* ---------- Persistence ---------- */
  var S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
    if (!S || S.v !== VERSION) { S = seed(); save(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
    catch (e) {
      if (window.UI) UI.toast('Could not save — browser storage is full. Try smaller images.', 'danger');
      return false;
    }
  }

  function fail(msg) { var e = new Error(msg); e.userFacing = true; throw e; }
  function norm(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  function maxNum(list, re) {
    return list.reduce(function (m, x) { var k = re.exec(x); return k ? Math.max(m, +k[1]) : m; }, 0);
  }

  /* ---------- Public API ---------- */
  var Store = {
    SECTIONS: SECTIONS, DESIGNATIONS: DESIGNATIONS, CATEGORIES: CATEGORIES,
    get state() { return S; },
    settings: function () { return S.settings; },
    save: save,

    categories: function () {
      var set = {}; CATEGORIES.forEach(function (c) { set[c] = 1; });
      S.books.forEach(function (b) { if (b.category) set[b.category] = 1; });
      return Object.keys(set);
    },

    book: function (id) { var k = norm(id); return S.books.find(function (b) { return norm(b.id) === k; }) || null; },
    member: function (emp) { var k = norm(emp); return S.members.find(function (m) { return norm(m.empNo) === k; }) || null; },
    issue: function (id) { var k = norm(id); return S.issues.find(function (i) { return norm(i.id) === k; }) || null; },
    fine: function (id) { return S.fines.find(function (f) { return f.id === id; }) || null; },

    active: function () { return S.issues.filter(function (i) { return !i.returnDate; }); },
    activeFor: function (emp) { return S.issues.filter(function (i) { return !i.returnDate && i.empNo === emp; }); },
    activeForBook: function (id) { return S.issues.filter(function (i) { return !i.returnDate && i.bookId === id; }); },
    available: function (book) { return book.qty - Store.activeForBook(book.id).length; },
    bookStatus: function (book) {
      var a = Store.available(book);
      if (a <= 0) return 'out';
      if (a <= book.qty / 2) return 'limited';
      return 'available';
    },
    isOverdue: function (i) { return !i.returnDate && D.today() > i.dueDate; },
    lateDays: function (i, asOf) { return Math.max(0, D.diff(i.dueDate, i.returnDate || asOf || D.today())); },
    fineFor: function (days) { return days * S.settings.fineRate; },
    pendingFinesFor: function (emp) { return S.fines.filter(function (f) { return !f.paid && f.empNo === emp; }); },

    nextBookId: function () { return 'BK-' + pad(maxNum(S.books.map(function (b) { return b.id; }), /^BK-(\d+)$/i) + 1, 3); },
    nextIssueId: function () {
      var y = D.today().slice(0, 4);
      return 'BI-' + y + '-' + pad(maxNum(S.issues.map(function (i) { return i.id; }), new RegExp('^BI-' + y + '-(\\d+)$')) + 1, 5);
    },
    nextFineId: function () { return 'FN-' + pad(maxNum(S.fines.map(function (f) { return f.id; }), /^FN-(\d+)$/) + 1, 5); },
    nextReceipt: function () {
      var y = D.today().slice(0, 4);
      return 'RC-' + y + '-' + pad(maxNum(S.fines.map(function (f) { return f.receiptNo || ''; }), /^RC-\d{4}-(\d+)$/) + 1, 5);
    },

    log: function (action, desc, type) {
      var n = maxNum(S.activity.map(function (a) { return a.id; }), /^AL-(\d+)$/) + 1;
      S.activity.unshift({ id: 'AL-' + pad(n, 5), ts: D.nowStamp(), officer: S.settings.officer.name, type: type || 'system', action: action, desc: desc });
    },

    /* Books */
    addBook: function (b) {
      if (Store.book(b.id)) fail('A book with ID ' + b.id + ' already exists.');
      b.added = D.today();
      S.books.push(b);
      Store.log('Book Added', 'New book added: ' + b.name + ' (' + b.id + ')', 'book');
      save();
    },
    updateBook: function (id, data) {
      var b = Store.book(id); if (!b) fail('Book not found.');
      var onLoan = Store.activeForBook(b.id).length;
      if (data.qty < onLoan) fail('Quantity cannot be less than the ' + onLoan + ' copies currently on loan.');
      Object.assign(b, data);
      Store.log('Book Updated', 'Book details updated: ' + b.name + ' (' + b.id + ')', 'book');
      save();
    },
    deleteBook: function (id) {
      var b = Store.book(id); if (!b) fail('Book not found.');
      if (Store.activeForBook(b.id).length) fail('This book has copies on loan. Process the returns before deleting it.');
      S.books = S.books.filter(function (x) { return x !== b; });
      Store.log('Book Deleted', 'Book removed from catalogue: ' + b.name + ' (' + b.id + ')', 'book');
      save();
    },

    /* Members */
    addMember: function (m) {
      if (Store.member(m.empNo)) fail('Employee number ' + m.empNo + ' is already registered.');
      if (S.members.some(function (x) { return norm(x.nic) === norm(m.nic); })) fail('A member with this NIC is already registered.');
      m.joined = D.today();
      S.members.push(m);
      Store.log('Member Registered', 'Member registered: ' + m.name + ' (' + m.empNo + ')', 'member');
      save();
    },
    updateMember: function (emp, data) {
      var m = Store.member(emp); if (!m) fail('Member not found.');
      if (S.members.some(function (x) { return x !== m && norm(x.nic) === norm(data.nic); })) fail('Another member already uses this NIC.');
      Object.assign(m, data);
      Store.log('Member Updated', 'Member details updated: ' + m.name + ' (' + m.empNo + ')', 'member');
      save();
    },
    deleteMember: function (emp) {
      var m = Store.member(emp); if (!m) fail('Member not found.');
      if (Store.activeFor(m.empNo).length) fail('This member still has books on loan.');
      if (Store.pendingFinesFor(m.empNo).length) fail('This member has unpaid fines.');
      S.members = S.members.filter(function (x) { return x !== m; });
      Store.log('Member Removed', 'Member removed: ' + m.name + ' (' + m.empNo + ')', 'member');
      save();
    },

    /* Circulation */
    issueBook: function (o) {
      var m = Store.member(o.empNo); if (!m) fail('No member found with employee number "' + o.empNo + '".');
      var b = Store.book(o.bookId); if (!b) fail('No book found with ID "' + o.bookId + '".');
      if (!o.issueDate) fail('Choose an issue date.');
      if (o.issueDate > D.today()) fail('Issue date cannot be in the future.');
      var loans = Store.activeFor(m.empNo);
      if (loans.length >= S.settings.maxBooks) fail(m.name + ' already has ' + loans.length + ' books — the maximum is ' + S.settings.maxBooks + ' per member.');
      if (loans.some(function (i) { return i.bookId === b.id; })) fail(m.name + ' already has a copy of "' + b.name + '".');
      if (loans.some(Store.isOverdue)) fail(m.name + ' has an overdue book. It must be returned before issuing another.');
      if (Store.available(b) <= 0) fail('No copies of "' + b.name + '" are available right now.');
      var issue = {
        id: Store.nextIssueId(), bookId: b.id, empNo: m.empNo, issueDate: o.issueDate,
        dueDate: D.add(o.issueDate, S.settings.loanDays), returnDate: null, fineId: null, officer: S.settings.officer.name
      };
      S.issues.push(issue);
      Store.log('Book Issued', b.name + ' (' + b.id + ') issued to ' + m.name + ' (' + m.empNo + ')', 'issue');
      save();
      return issue;
    },
    returnBook: function (issueId, returnDate, collectNow) {
      var i = Store.issue(issueId); if (!i) fail('Issue record not found.');
      if (i.returnDate) fail('This book has already been returned.');
      if (returnDate < i.issueDate) fail('Return date cannot be before the issue date.');
      if (returnDate > D.today()) fail('Return date cannot be in the future.');
      i.returnDate = returnDate;
      var late = Store.lateDays(i);
      var b = Store.book(i.bookId), m = Store.member(i.empNo);
      var bName = b ? b.name : i.bookId, mName = m ? m.name : i.empNo;
      var fine = null;
      if (late > 0) {
        fine = { id: Store.nextFineId(), issueId: i.id, empNo: i.empNo, bookId: i.bookId, lateDays: late, amount: Store.fineFor(late), paid: false, paymentDate: null, receiptNo: null };
        S.fines.push(fine);
        i.fineId = fine.id;
      }
      Store.log('Book Returned', bName + ' (' + i.bookId + ') returned by ' + mName + (late ? ' — ' + late + ' day(s) late' : ''), 'return');
      if (fine && collectNow) Store.payFines([fine.id], true);
      save();
      return { issue: i, fine: fine };
    },
    payFines: function (ids, skipSave) {
      var list = ids.map(Store.fine).filter(function (f) { return f && !f.paid; });
      if (!list.length) fail('Select at least one unpaid fine.');
      var receipt = Store.nextReceipt(), today = D.today(), total = 0;
      list.forEach(function (f) { f.paid = true; f.paymentDate = today; f.receiptNo = receipt; total += f.amount; });
      var names = list.map(function (f) { var m = Store.member(f.empNo); return m ? m.name : f.empNo; })
        .filter(function (v, i, a) { return a.indexOf(v) === i; });
      Store.log('Fine Collected', 'Rs. ' + total.toLocaleString('en-US') + ' collected from ' + names.join(', ') + ' (receipt ' + receipt + ')', 'fine');
      if (!skipSave) save();
      return { receiptNo: receipt, fines: list, total: total };
    },

    /* Settings & system */
    updateSettings: function (patch, what) {
      Object.assign(S.settings, patch);
      if (what) Store.log('Settings Updated', what, 'settings');
      save();
    },
    changePassword: function (current, next) {
      if (current !== S.settings.password) fail('Current password is incorrect.');
      S.settings.password = next;
      Store.log('Password Changed', 'Officer password was changed', 'settings');
      save();
    },
    checkLogin: function (user, pass) {
      return norm(user) === norm(S.settings.officer.username) && pass === S.settings.password;
    },
    exportBackup: function () {
      S.settings.lastBackup = D.nowStamp();
      Store.log('Backup Created', 'Full system backup downloaded', 'settings');
      save();
      return JSON.stringify(S, null, 2);
    },
    importBackup: function (text) {
      var data;
      try { data = JSON.parse(text); } catch (e) { fail('That file is not a valid backup.'); }
      if (!data || data.v !== VERSION || !Array.isArray(data.books) || !Array.isArray(data.members) || !Array.isArray(data.issues) || !data.settings) fail('That file is not a valid NWSDB library backup.');
      data.fines = data.fines || []; data.activity = data.activity || [];
      S = data;
      Store.log('Backup Restored', 'System data restored from backup file', 'settings');
      save();
    },
    reset: function () { S = seed(); save(); }
  };

  load();
  window.Store = Store;
})();
