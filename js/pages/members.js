window.Pages = window.Pages || {};
(function () {
  'use strict';
  var esc = UI.esc;

  function opts(list, sel) { return list.map(function (x) { return '<option' + (x === sel ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }

  /* ================= Members list ================= */
  Pages.members = {
    title: 'Members',
    render: function (ctx) {
      var S = Store.state, max = Store.settings().maxBooks;
      var borrowing = {}; Store.active().forEach(function (i) { borrowing[i.empNo] = 1; });
      var withFines = {}; S.fines.forEach(function (f) { if (!f.paid) withFines[f.empNo] = 1; });
      return UI.pageHead('users', 'Members', 'Registered employees who can borrow from the library', '<a class="btn btn-navy" href="#/members/new">' + icon('userPlus') + 'Register Member</a>') +
        '<div class="stats">' +
        UI.stat('blue', 'users', 'Registered Members', UI.num(S.members.length)) +
        UI.stat('orange', 'book', 'Currently Borrowing', UI.num(Object.keys(borrowing).length)) +
        UI.stat('red', 'coins', 'With Unpaid Fines', UI.num(Object.keys(withFines).length)) +
        UI.stat('green', 'check', 'Borrow Limit', max + ' books', 'per member') +
        '</div>' +
        '<div class="toolbar">' +
        '<label class="search-box">' + icon('search') + '<span class="sr-only">Search members</span><input id="mq" type="search" placeholder="Search by name, employee number or NIC…" value="' + esc(ctx.query.get('q') || '') + '"></label>' +
        '<label class="select-box">' + icon('building') + '<span class="sr-only">Section</span><select id="msec"><option value="">All Sections</option>' + opts(Store.SECTIONS) + '</select></label>' +
        '<span class="grow"></span><button class="btn btn-green" id="mexport" type="button">' + icon('sheet') + 'Export Excel</button>' +
        '</div>' +
        '<section class="panel"><div class="table-wrap"><table class="table"><thead><tr>' +
        '<th>Member</th><th>Employee No.</th><th>Section</th><th>Designation</th><th>Phone</th><th>Email</th><th class="num">Books</th><th class="num">Actions</th>' +
        '</tr></thead><tbody id="mbody"></tbody></table></div><div class="table-foot"><span id="minfo"></span><div id="mpager"></div></div></section>';
    },
    mount: function (root) {
      var $ = function (s) { return root.querySelector(s); };
      var page = 1, per = 10;
      function list() {
        var q = $('#mq').value.trim().toLowerCase(), sec = $('#msec').value;
        return Store.state.members.filter(function (m) {
          return (!q || [m.name, m.empNo, m.nic, m.email, m.phone].some(function (v) { return String(v).toLowerCase().indexOf(q) >= 0; })) && (!sec || m.section === sec);
        }).sort(function (a, b) { return a.empNo < b.empNo ? -1 : 1; });
      }
      function draw() {
        var all = list(), pages = Math.max(1, Math.ceil(all.length / per)), max = Store.settings().maxBooks;
        if (page > pages) page = pages;
        var rows = all.slice((page - 1) * per, page * per);
        $('#mbody').innerHTML = rows.length ? rows.map(function (m) {
          var n = Store.activeFor(m.empNo).length, od = Store.activeFor(m.empNo).some(Store.isOverdue);
          return '<tr><td><div class="cell-main">' + UI.avatar(m, 'sm') + '<div><button class="link-btn" data-view="' + esc(m.empNo) + '">' + esc(m.name) + '</button><small>NIC ' + esc(m.nic) + '</small></div></div></td>' +
            '<td class="nowrap strong">' + esc(m.empNo) + '</td><td>' + esc(m.section) + '</td><td>' + esc(m.designation) + '</td><td class="nowrap">' + esc(m.phone) + '</td><td>' + esc(m.email) + '</td>' +
            '<td class="num">' + UI.badge(od ? 'danger' : n >= max ? 'warning' : n ? 'info' : 'neutral', n + ' / ' + max) + '</td>' +
            '<td class="num"><span class="acts"><button class="act act-view" data-view="' + esc(m.empNo) + '" title="View" aria-label="View ' + esc(m.name) + '">' + icon('eye') + '</button>' +
            '<a class="act act-edit" href="#/members/edit/' + encodeURIComponent(m.empNo) + '" title="Edit" aria-label="Edit ' + esc(m.name) + '">' + icon('editForm') + '</a>' +
            '<button class="act act-del" data-del="' + esc(m.empNo) + '" title="Remove" aria-label="Remove ' + esc(m.name) + '">' + icon('trash') + '</button></span></td></tr>';
        }).join('') : '<tr><td colspan="8">' + UI.empty('users', 'No members match your search.') + '</td></tr>';
        $('#minfo').textContent = all.length ? 'Showing ' + ((page - 1) * per + 1) + ' to ' + Math.min(page * per, all.length) + ' of ' + all.length + ' members' : 'No members found';
        $('#mpager').innerHTML = UI.pager(pages, page);
      }
      $('#mq').addEventListener('input', function () { page = 1; draw(); });
      $('#msec').addEventListener('change', function () { page = 1; draw(); });
      root.addEventListener('click', function (e) {
        var p = e.target.closest('[data-page]'); if (p && !p.disabled) { page = +p.dataset.page; draw(); return; }
        var v = e.target.closest('[data-view]'); if (v) { Pages.members.view(v.dataset.view); return; }
        var d = e.target.closest('[data-del]');
        if (d) {
          var m = Store.member(d.dataset.del);
          UI.confirm({ title: 'Remove member', danger: true, ok: 'Remove', message: 'Remove ' + m.name + ' (' + m.empNo + ') from the library? Their borrowing history is kept.' }).then(function (ok) {
            if (!ok) return;
            try { Store.deleteMember(m.empNo); UI.toast('Member removed.'); draw(); } catch (err) { UI.toast(err.message, 'danger'); }
          });
        }
      });
      $('#mexport').addEventListener('click', function () {
        var rows = [['Employee No', 'Full Name', 'NIC', 'Section', 'Designation', 'Phone', 'Email', 'Books on Loan', 'Registered On']];
        list().forEach(function (m) { rows.push([m.empNo, m.name, m.nic, m.section, m.designation, m.phone, m.email, Store.activeFor(m.empNo).length, UI.date(m.joined)]); });
        UI.downloadCSV('nwsdb-members', rows);
      });
      draw();
    },

    view: function (emp) {
      var m = Store.member(emp);
      if (!m) return UI.toast('Member not found.', 'danger');
      var loans = Store.activeFor(m.empNo), fines = Store.pendingFinesFor(m.empNo);
      var history = Store.state.issues.filter(function (i) { return i.empNo === m.empNo; }).length;
      UI.modal({
        title: m.name, icon: 'user', size: 'lg',
        body: '<div class="modal-detail">' + UI.avatar(m, 'lg') + UI.dl([
          ['Employee No.', m.empNo], ['NIC', m.nic], ['Section', m.section], ['Designation', m.designation],
          ['Phone', m.phone], ['Email', m.email], ['Registered', UI.date(m.joined)], ['Total borrowings', String(history)],
          ['Unpaid fines', fines.length ? '<span class="amount amount-due">' + esc(UI.money(fines.reduce(function (t, f) { return t + f.amount; }, 0))) + '</span>' : 'None', true]
        ]) + '</div>' +
          '<h3 class="modal-section-title">Books on loan (' + loans.length + ' / ' + Store.settings().maxBooks + ')</h3>' +
          (loans.length ? '<div class="panel"><table class="table table-light"><thead><tr><th>Book</th><th>Issue Date</th><th>Due Date</th><th>Status</th></tr></thead><tbody>' +
            loans.map(function (i) {
              var b = Store.book(i.bookId);
              return '<tr><td>' + esc(b ? b.name : i.bookId) + '</td><td>' + UI.date(i.issueDate) + '</td><td>' + UI.date(i.dueDate) + '</td><td>' + (Store.isOverdue(i) ? UI.badge('danger', UI.plural(Store.lateDays(i), 'day') + ' overdue') : UI.badge('info', 'Active')) + '</td></tr>';
            }).join('') + '</tbody></table></div>' : '<p class="field-hint">No books on loan.</p>'),
        footer: '<button class="btn btn-outline" data-close>Close</button>' +
          '<a class="btn btn-orange" href="#/members/edit/' + encodeURIComponent(m.empNo) + '" data-close>' + icon('editForm') + 'Edit</a>' +
          '<a class="btn btn-navy" href="#/issue?member=' + encodeURIComponent(m.empNo) + '" data-close>' + icon('repeat') + 'Issue a book</a>'
      });
    }
  };

  /* ================= Register / edit member ================= */
  Pages.memberForm = {
    nav: 'members',
    title: function (ctx) { return ctx.params.id ? 'Edit Member' : 'Register Member'; },
    render: function (ctx) {
      var editing = !!ctx.params.id;
      var m = editing ? Store.member(ctx.params.id) : null;
      if (editing && !m) return UI.pageHead('userPlus', 'Edit Member') + '<section class="panel">' + UI.empty('users', 'That member could not be found.') + '</section>';
      m = m || { empNo: '', name: '', nic: '', section: '', designation: '', phone: '', email: '' };
      function row(ic, name, label, control) {
        return '<div class="form-row-icon">' + icon(ic) + '<div class="field"><label for="m-' + name + '">' + esc(label) + ' <span class="req">*</span></label>' + control + '</div></div>';
      }
      function input(name, val, ph, extra) { return '<input id="m-' + name + '" name="' + name + '" value="' + esc(val) + '" placeholder="' + esc(ph) + '" ' + (extra || '') + '>'; }
      return UI.pageHead('userPlus', editing ? 'Edit Member' : 'Register Member', editing ? 'Update ' + m.name + '’s details' : 'Add a new member to the Library Management System') +
        '<section class="panel">' + UI.panelHead('user', 'Member Information') +
        '<form id="mform" novalidate><div class="panel-body form-grid" style="gap:22px 40px">' +
        '<div class="stack" style="gap:22px">' +
        row('briefcase', 'empNo', 'Employee Number', input('empNo', m.empNo, 'Enter employee number', editing ? 'readonly' : 'autofocus autocomplete="off"')) +
        row('user', 'name', 'Full Name', input('name', m.name, 'Enter full name', 'autocomplete="off"')) +
        row('idCard', 'nic', 'NIC', input('nic', m.nic, 'Enter NIC number', 'autocomplete="off"')) +
        row('building', 'section', 'Section', '<div class="select-wrap"><select id="m-section" name="section"><option value="">Select section</option>' + opts(Store.SECTIONS, m.section) + '</select></div>') +
        '</div><div class="stack" style="gap:22px">' +
        row('briefcase', 'designation', 'Designation', '<div class="select-wrap"><select id="m-designation" name="designation"><option value="">Select designation</option>' + opts(Store.DESIGNATIONS, m.designation) + '</select></div>') +
        row('phone', 'phone', 'Phone Number', input('phone', m.phone, 'Enter phone number', 'type="tel" inputmode="tel"')) +
        row('mail', 'email', 'Email', input('email', m.email, 'Enter email address', 'type="email"')) +
        '<div class="form-row-icon">' + icon('image') + '<div class="field"><span class="field-label">Photo Upload <span class="opt">(optional)</span></span>' +
        '<div class="upload-row"><div class="dropzone" id="photo-zone" tabindex="0" role="button" aria-label="Upload member photo">' + icon('cloudUpload') +
        '<strong>Drag &amp; Drop photo here</strong><small>or click to browse</small><small>Supported formats: JPG, PNG | Max size: 2MB</small></div>' +
        '<input type="file" id="photo-file" accept="image/png,image/jpeg" hidden><div class="preview-box" id="photo-preview"></div></div></div></div>' +
        '</div></div>' +
        '<div class="panel-foot">' +
        '<button type="submit" class="btn btn-navy btn-lg">' + icon('save') + (editing ? 'Save Changes' : 'Register') + '</button>' +
        '<button type="button" class="btn btn-soft btn-lg" id="m-reset">' + icon('refresh') + 'Reset</button>' +
        '<a class="btn btn-outline btn-lg" href="#/members">' + icon('x') + 'Cancel</a>' +
        '</div></form></section>';
    },
    mount: function (root, ctx) {
      var form = root.querySelector('#mform');
      if (!form) return;
      var F = form.elements, editing = !!ctx.params.id;
      var orig = editing ? Store.member(ctx.params.id) : null;
      var photo = orig ? orig.photo : null;
      var preview = root.querySelector('#photo-preview');
      function drawPreview() {
        preview.innerHTML = photo
          ? UI.avatar({ photo: photo }, 'lg') + '<button type="button" class="icon-btn remove" id="photo-remove" aria-label="Remove photo">' + icon('x') + '</button>'
          : (F.name.value.trim() ? UI.avatar({ name: F.name.value }, 'lg') + '<small>No photo</small>' : icon('user') + '<span>No Preview</span>');
      }
      UI.dropzone(root.querySelector('#photo-zone'), root.querySelector('#photo-file'), function (url) { photo = url; drawPreview(); }, 300, 300);
      preview.addEventListener('click', function (e) { if (e.target.closest('#photo-remove')) { photo = null; drawPreview(); } });
      F.name.addEventListener('input', drawPreview);
      drawPreview();
      root.querySelector('#m-reset').addEventListener('click', function () { form.reset(); photo = orig ? orig.photo : null; UI.showErrors(form, {}); drawPreview(); });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = {};
        ['empNo', 'name', 'nic', 'section', 'designation', 'phone', 'email'].forEach(function (k) { v[k] = F[k].value.trim(); });
        var errs = {};
        if (!v.empNo) errs.empNo = 'Employee number is required.';
        else if (!editing && Store.member(v.empNo)) errs.empNo = 'This employee number is already registered.';
        if (!v.name) errs.name = 'Full name is required.';
        var nic = v.nic.replace(/\s/g, '').toUpperCase();
        if (!nic) errs.nic = 'NIC is required.';
        else if (!/^(\d{9}[VX]|\d{12})$/.test(nic)) errs.nic = 'Enter a valid NIC — 9 digits followed by V or X, or 12 digits.';
        if (!v.section) errs.section = 'Choose a section.';
        if (!v.designation) errs.designation = 'Choose a designation.';
        var phone = v.phone.replace(/[\s-]/g, '').replace(/^\+94/, '0');
        if (!v.phone) errs.phone = 'Phone number is required.';
        else if (!/^0\d{9}$/.test(phone)) errs.phone = 'Enter a 10-digit phone number, e.g. 071 234 5678.';
        if (!v.email) errs.email = 'Email is required.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errs.email = 'Enter a valid email address.';
        if (!UI.showErrors(form, errs)) return;

        var data = { name: v.name, nic: nic, section: v.section, designation: v.designation, phone: phone.slice(0, 3) + ' ' + phone.slice(3), email: v.email.toLowerCase(), photo: photo };
        try {
          if (editing) { Store.updateMember(orig.empNo, data); UI.toast('Member details updated.'); }
          else { data.empNo = v.empNo.toUpperCase(); Store.addMember(data); UI.toast(data.name + ' registered as a library member.'); }
          location.hash = '#/members';
        } catch (err) {
          if (!err.userFacing) throw err;
          UI.toast(err.message, 'danger');
        }
      });
    }
  };
})();
