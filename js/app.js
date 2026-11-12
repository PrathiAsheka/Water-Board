/* App shell: login, layout, header widgets and hash router. */
(function () {
  'use strict';
  var esc = UI.esc;
  var SESSION = 'nwsdb-session';
  var REMEMBER = 'nwsdb-remember';

  var NAV = [
    ['dashboard', 'Dashboard', 'home'],
    ['books', 'Books', 'book'],
    ['issue', 'Issue Books', 'repeat'],
    ['return', 'Return Books', 'undo'],
    ['members', 'Members', 'users'],
    ['overdue', 'Overdue Books', 'alert'],
    ['fines', 'Fine Management', 'coins'],
    ['reports', 'Reports', 'chart'],
    ['activity', 'Activity Log', 'clipboard'],
    ['settings', 'Settings', 'settings']
  ];

  function store(kind) { try { return kind === 'local' ? localStorage : sessionStorage; } catch (e) { return null; } }
  function isLoggedIn() {
    var s = store('session'), l = store('local');
    return !!((s && s.getItem(SESSION)) || (l && l.getItem(REMEMBER)));
  }
  function setLoggedIn(remember) {
    var s = store('session'), l = store('local');
    if (s) s.setItem(SESSION, '1');
    if (remember && l) l.setItem(REMEMBER, '1');
  }
  function logout() {
    var s = store('session'), l = store('local');
    if (s) s.removeItem(SESSION);
    if (l) l.removeItem(REMEMBER);
    shellMounted = false;
    location.hash = '#/login';
  }
  window.App = { logout: logout };

  function applyTheme() { document.documentElement.dataset.theme = Store.settings().theme || 'light'; }

  /* ---------- Login ---------- */
  function renderLogin() {
    shellMounted = false;
    var s = Store.settings();
    document.title = 'Login · NWSDB Library Management System';
    var root = document.getElementById('root');
    root.innerHTML =
      '<main class="login">' +
      '<div class="login-scene" aria-hidden="true"><svg viewBox="0 0 1440 400" preserveAspectRatio="none">' +
      '<path d="M0 230 C 240 170 480 290 720 230 S 1200 170 1440 230 V400 H0z" fill="rgba(255,255,255,.35)"/>' +
      '<path d="M0 280 C 260 230 520 330 760 280 S 1220 230 1440 280 V400 H0z" fill="rgba(28,111,224,.45)"/>' +
      '<path d="M0 330 C 280 290 560 370 820 330 S 1240 300 1440 330 V400 H0z" fill="rgba(10,58,133,.75)"/></svg></div>' +
      '<div class="login-inner">' +
      '<div class="login-brand">' + UI.logo('logo-lg') + '<h1>' + esc(s.organization) + '</h1></div>' +
      '<section class="login-card" aria-labelledby="login-title">' +
      '<h2 id="login-title">NWSDB</h2><p class="sub">Library Management System</p>' +
      '<form id="login-form" novalidate>' +
      '<div id="login-error" class="form-alert danger" role="alert" hidden></div>' +
      '<label class="login-field"><span class="sr-only">Username</span>' + icon('user') + '<input name="user" autocomplete="username" placeholder="Username" required autofocus></label>' +
      '<label class="login-field"><span class="sr-only">Password</span>' + icon('lock') + '<input name="pass" type="password" autocomplete="current-password" placeholder="Password" required>' +
      '<button type="button" class="icon-btn" id="toggle-pass" aria-label="Show password">' + icon('eye') + '</button></label>' +
      '<div class="login-row"><label><input type="checkbox" name="remember"> Remember Me</label><button type="button" class="link-btn" id="forgot">Forgot Password?</button></div>' +
      '<button class="btn btn-navy" type="submit">Login' + icon('arrowRight') + '</button>' +
      '</form>' +
      '<p class="login-hint">Demo sign-in: <code>admin</code> / <code>admin123</code> — change it in Settings.</p>' +
      '</section>' +
      '<p class="login-tagline">Knowledge for a Better Tomorrow</p>' +
      '</div></main>';

    var form = document.getElementById('login-form');
    var err = document.getElementById('login-error');
    document.getElementById('toggle-pass').addEventListener('click', function () {
      var p = form.pass, show = p.type === 'password';
      p.type = show ? 'text' : 'password';
      this.innerHTML = icon(show ? 'eyeOff' : 'eye');
      this.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
    document.getElementById('forgot').addEventListener('click', function () {
      UI.modal({
        title: 'Forgot password', icon: 'lock', size: 'sm',
        body: '<p class="confirm-text">Please contact the system administrator or the IT section to reset your library system password.</p>',
        footer: '<button class="btn btn-navy" data-close>OK</button>'
      });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = form.user.value.trim(), p = form.pass.value;
      if (!u || !p) { err.hidden = false; err.innerHTML = icon('alertCircle') + '<span>Enter your username and password.</span>'; return; }
      if (!Store.checkLogin(u, p)) { err.hidden = false; err.innerHTML = icon('alertCircle') + '<span>Incorrect username or password.</span>'; form.pass.value = ''; form.pass.focus(); return; }
      setLoggedIn(form.remember.checked);
      Store.log('Login', Store.settings().officer.name + ' signed in', 'system');
      Store.save();
      location.hash = '#/dashboard';
    });
  }

  /* ---------- Shell ---------- */
  var shellMounted = false;

  function renderShell() {
    var s = Store.settings();
    var root = document.getElementById('root');
    root.innerHTML =
      '<div class="app" id="app">' +
      '<header class="topbar">' +
      '<button class="tb-btn menu-btn" id="menu-btn" aria-label="Open menu" aria-expanded="false">' + icon('menu') + '</button>' +
      '<a class="brand" href="#/dashboard">' + UI.logo() + '<span class="brand-divider"></span><span class="brand-text"><strong>' + esc(s.organization) + ' (NWSDB)</strong><em>Library Management System</em></span></a>' +
      '<div class="topbar-search"><label class="sr-only" for="global-search">Search books and members</label>' + icon('search') +
      '<input id="global-search" type="search" placeholder="Search books, members…" autocomplete="off"><div class="search-results" id="search-results" hidden></div></div>' +
      '<div class="topbar-tools">' +
      '<div class="wrap-rel"><button class="tb-btn" id="bell-btn" aria-label="Notifications" aria-haspopup="true">' + icon('bell') + '<span class="tb-count" id="bell-count" hidden></span></button>' +
      '<div class="dropdown" id="bell-menu" hidden></div></div>' +
      '<span class="tb-sep"></span>' +
      '<div class="tb-date">' + icon('calendar') + '<span id="tb-date"></span></div>' +
      '<span class="tb-sep"></span>' +
      '<div class="wrap-rel"><button class="tb-btn tb-user" id="user-btn" aria-haspopup="true">' + '<span class="avatar avatar-sm" id="tb-avatar"></span><span class="tb-user-name" id="tb-user-name"></span>' + icon('chevronDown', 'chev') + '</button>' +
      '<div class="dropdown" id="user-menu" hidden></div></div>' +
      '</div></header>' +
      '<aside class="sidebar" id="sidebar" aria-label="Main navigation"><nav><ul class="nav" id="nav">' +
      NAV.map(function (n) { return '<li><a href="#/' + n[0] + '" data-nav="' + n[0] + '">' + icon(n[2]) + '<span>' + n[1] + '</span></a></li>'; }).join('') +
      '</ul><div class="nav-sep"></div><ul class="nav" style="border:0;padding-top:0"><li><button type="button" id="logout-btn">' + icon('logout') + '<span>Logout</span></button></li></ul></nav>' +
      '<div class="sidebar-wave" aria-hidden="true"><svg viewBox="0 0 240 150" preserveAspectRatio="none">' +
      '<path d="M0 40 C 60 10 110 70 170 45 S 230 30 240 38 V150 H0z" fill="rgba(56,140,240,.35)"/>' +
      '<path d="M0 75 C 70 45 120 105 180 78 S 230 65 240 72 V150 H0z" fill="rgba(40,120,230,.55)"/>' +
      '<path d="M0 108 C 70 85 130 130 190 108 S 230 100 240 104 V150 H0z" fill="rgba(25,100,215,.8)"/></svg></div>' +
      '</aside><div class="sidebar-backdrop" id="sidebar-backdrop"></div>' +
      '<main class="main" id="main" tabindex="-1"></main>' +
      '</div>';
    shellMounted = true;
    bindShell();
    refreshHeader();
  }

  function refreshHeader() {
    if (!shellMounted) return;
    var s = Store.settings();
    document.getElementById('tb-date').textContent = UI.dateLong(DateUtil.today());
    document.getElementById('tb-user-name').textContent = s.officer.designation;
    document.getElementById('tb-avatar').textContent = UI.initials(s.officer.name);
    var overdue = Store.active().filter(Store.isOverdue);
    var c = document.getElementById('bell-count');
    c.hidden = !overdue.length;
    c.textContent = overdue.length > 99 ? '99+' : overdue.length;
  }
  window.App.refreshHeader = refreshHeader;

  function closeMenus(except) {
    ['bell-menu', 'user-menu'].forEach(function (id) { if (id !== except) { var m = document.getElementById(id); if (m) m.hidden = true; } });
    var sr = document.getElementById('search-results');
    if (sr && except !== 'search') sr.hidden = true;
  }

  function bindShell() {
    var app = document.getElementById('app');
    var menuBtn = document.getElementById('menu-btn');
    function setNav(open) { app.classList.toggle('nav-open', open); menuBtn.setAttribute('aria-expanded', open); }
    menuBtn.addEventListener('click', function () { setNav(!app.classList.contains('nav-open')); });
    document.getElementById('sidebar-backdrop').addEventListener('click', function () { setNav(false); });
    document.getElementById('logout-btn').addEventListener('click', function () {
      UI.confirm({ title: 'Log out', message: 'Do you want to log out of the library system?', ok: 'Log out' }).then(function (ok) {
        if (ok) { Store.log('Logout', Store.settings().officer.name + ' signed out', 'system'); Store.save(); logout(); }
      });
    });

    /* Notifications */
    document.getElementById('bell-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      var m = document.getElementById('bell-menu');
      closeMenus('bell-menu');
      if (!m.hidden) { m.hidden = true; return; }
      var list = Store.active().filter(Store.isOverdue).sort(function (a, b) { return a.dueDate < b.dueDate ? -1 : 1; });
      m.innerHTML = '<div class="dropdown-head"><strong>Notifications</strong><span>' + (list.length ? UI.plural(list.length, 'overdue book') : 'Nothing needs attention') + '</span></div>' +
        (list.length ? '<ul class="notif-list">' + list.slice(0, 6).map(function (i) {
          var b = Store.book(i.bookId), mem = Store.member(i.empNo);
          return '<li><a href="#/return?issue=' + encodeURIComponent(i.id) + '">' + icon('alert') + '<span>' + esc(b ? b.name : i.bookId) +
            '<small>' + esc(mem ? mem.name : i.empNo) + ' · ' + UI.plural(Store.lateDays(i), 'day') + ' overdue</small></span></a></li>';
        }).join('') + '</ul><div class="dd-foot"><a href="#/overdue">' + icon('arrowRight') + 'View all overdue books</a></div>' : '<div class="empty">' + icon('checkCircle') + '<p>All books are within their due dates.</p></div>');
      m.hidden = false;
    });

    /* User menu */
    document.getElementById('user-btn').addEventListener('click', function (e) {
      e.stopPropagation();
      var m = document.getElementById('user-menu'), s = Store.settings();
      closeMenus('user-menu');
      if (!m.hidden) { m.hidden = true; return; }
      m.innerHTML = '<div class="dropdown-head"><strong>' + esc(s.officer.name) + '</strong><span>' + esc(s.officer.designation) + '</span></div>' +
        '<a href="#/settings">' + icon('user') + 'Officer profile</a><a href="#/settings">' + icon('settings') + 'Settings</a>' +
        '<div class="dd-foot"><button type="button" class="dd-item" id="dd-logout">' + icon('logout') + 'Logout</button></div>';
      m.hidden = false;
      document.getElementById('dd-logout').addEventListener('click', function () { document.getElementById('logout-btn').click(); });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.dropdown') && !e.target.closest('.topbar-search')) closeMenus();
      else if (e.target.closest('.dropdown a')) closeMenus();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenus(); setNav(false); } });

    /* Global search */
    var gs = document.getElementById('global-search'), sr = document.getElementById('search-results');
    gs.addEventListener('input', function () {
      var q = gs.value.trim().toLowerCase();
      if (!q) { sr.hidden = true; return; }
      var st = Store.state;
      var books = st.books.filter(function (b) { return [b.id, b.name, b.author, b.isbn].some(function (v) { return String(v).toLowerCase().indexOf(q) >= 0; }); }).slice(0, 5);
      var mems = st.members.filter(function (m) { return [m.empNo, m.name, m.section].some(function (v) { return String(v).toLowerCase().indexOf(q) >= 0; }); }).slice(0, 5);
      sr.innerHTML = (books.length ? '<h4>Books</h4>' + books.map(function (b) {
        return '<button type="button" data-book="' + esc(b.id) + '">' + UI.cover(b, 'xs') + '<span><strong>' + esc(b.name) + '</strong><small>' + esc(b.id) + ' · ' + esc(b.author) + '</small></span></button>';
      }).join('') : '') + (mems.length ? '<h4>Members</h4>' + mems.map(function (m) {
        return '<button type="button" data-member="' + esc(m.empNo) + '">' + UI.avatar(m, 'xs') + '<span><strong>' + esc(m.name) + '</strong><small>' + esc(m.empNo) + ' · ' + esc(m.section) + '</small></span></button>';
      }).join('') : '') + (!books.length && !mems.length ? '<p class="none">No books or members match “' + esc(gs.value.trim()) + '”.</p>' : '');
      sr.hidden = false;
    });
    gs.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { location.hash = '#/books?q=' + encodeURIComponent(gs.value.trim()); sr.hidden = true; }
      if (e.key === 'ArrowDown') { var f = sr.querySelector('button'); if (f) { e.preventDefault(); f.focus(); } }
    });
    sr.addEventListener('click', function (e) {
      var b = e.target.closest('[data-book]'), m = e.target.closest('[data-member]');
      if (b) Pages.books.view(b.dataset.book);
      if (m) Pages.members.view(m.dataset.member);
      if (b || m) { sr.hidden = true; gs.value = ''; }
    });
  }

  /* ---------- Router ---------- */
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '');
    var i = h.indexOf('?');
    var path = i >= 0 ? h.slice(0, i) : h, qs = i >= 0 ? h.slice(i + 1) : '';
    return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), query: new URLSearchParams(qs) };
  }
  function resolve(parts) {
    var a = parts[0], b = parts[1];
    if (a === 'books' && b === 'new') return ['bookForm', {}];
    if (a === 'books' && b === 'edit') return ['bookForm', { id: parts[2] }];
    if (a === 'members' && b === 'new') return ['memberForm', {}];
    if (a === 'members' && b === 'edit') return ['memberForm', { id: parts[2] }];
    return [a, {}];
  }

  var currentCleanup = null;
  function route() {
    applyTheme();
    var r = parseHash();
    if (!isLoggedIn()) { if (r.parts[0] !== 'login') { location.replace('#/login'); } renderLogin(); return; }
    if (!r.parts.length || r.parts[0] === 'login') { location.replace('#/dashboard'); return; }
    var res = resolve(r.parts), key = res[0];
    var page = window.Pages[key];
    if (!page) { location.replace('#/dashboard'); return; }
    if (!shellMounted) renderShell();
    if (currentCleanup) { try { currentCleanup(); } catch (e) {} currentCleanup = null; }
    var navKey = page.nav || key;
    document.querySelectorAll('#nav a').forEach(function (a) {
      var on = a.dataset.nav === navKey;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.getElementById('app').classList.remove('nav-open');
    closeMenus();
    var ctx = { params: res[1], query: r.query };
    var main = document.getElementById('main');
    main.innerHTML = page.render(ctx);
    document.title = (typeof page.title === 'function' ? page.title(ctx) : page.title) + ' · NWSDB Library';
    window.scrollTo(0, 0);
    if (page.mount) currentCleanup = page.mount(main, ctx) || null;
    refreshHeader();
  }
  window.App.route = route;

  window.addEventListener('hashchange', route);
  route();
})();
