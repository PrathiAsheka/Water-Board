window.Pages = window.Pages || {};
(function () {
  'use strict';
  var esc = UI.esc;

  function field(name, label, val, o) {
    o = o || {};
    var control = '<input id="s-' + name + '" name="' + name + '" value="' + esc(val) + '"' + (o.type ? ' type="' + o.type + '"' : '') + (o.attrs ? ' ' + o.attrs : '') + '>';
    if (o.unit) control = '<div class="rule-input">' + control + '<span class="unit">' + esc(o.unit) + '</span></div>';
    return '<div class="field' + (o.span ? ' span-2' : '') + '"><label for="s-' + name + '">' + esc(label) + (o.req ? ' <span class="req">*</span>' : '') + '</label>' + control +
      (o.hint ? '<span class="field-hint">' + esc(o.hint) + '</span>' : '') + '</div>';
  }

  Pages.settings = {
    title: 'Settings',
    render: function () {
      var s = Store.settings(), o = s.officer;
      var S = Store.state;
      var size = new Blob([JSON.stringify(S)]).size;
      return UI.pageHead('settings', 'Settings', 'Library configuration, circulation rules and your officer account') +
        '<form id="sform" novalidate><div class="settings-grid">' +

        '<section class="panel">' + UI.panelHead('library', 'Library Information') + '<div class="panel-body"><div class="form-grid">' +
        field('organization', 'Organisation', s.organization, { span: true, req: true }) +
        field('libraryName', 'Library Name', s.libraryName, { req: true }) +
        field('branch', 'Branch / Location', s.branch) +
        field('phone', 'Contact Phone', s.phone, { type: 'tel' }) +
        field('email', 'Contact Email', s.email, { type: 'email' }) +
        field('hours', 'Opening Hours', s.hours, { span: true }) +
        '</div></div></section>' +

        '<section class="panel">' + UI.panelHead('sliders', 'Circulation Rules') + '<div class="panel-body"><div class="form-grid">' +
        field('loanDays', 'Loan Period', s.loanDays, { type: 'number', unit: 'days', req: true, attrs: 'min="1" max="90" step="1"', hint: 'Default is 14 days. Applies to new issues.' }) +
        field('fineRate', 'Daily Fine Rate', s.fineRate, { type: 'number', unit: 'Rs. / day', req: true, attrs: 'min="0" max="10000" step="1"', hint: 'Charged for each day after the due date.' }) +
        field('maxBooks', 'Maximum Borrow Limit', s.maxBooks, { type: 'number', unit: 'books', req: true, attrs: 'min="1" max="20" step="1"', hint: 'Books one member may hold at a time.' }) +
        '</div><p class="form-alert info">' + icon('info') + '<span>Changes apply to new loans and returns. Existing due dates and recorded fines are not changed.</span></p></div></section>' +

        '<section class="panel">' + UI.panelHead('user', 'Officer Profile') + '<div class="panel-body"><div class="form-grid">' +
        field('o_name', 'Full Name', o.name, { req: true }) +
        field('o_designation', 'Designation', o.designation, { req: true }) +
        field('o_email', 'Email', o.email, { type: 'email' }) +
        field('o_phone', 'Phone', o.phone, { type: 'tel' }) +
        field('o_username', 'Username', o.username, { req: true, attrs: 'autocomplete="username"', hint: 'Used to sign in.' }) +
        '</div></div></section>' +

        '<section class="panel">' + UI.panelHead('lock', 'Change Password') + '<div class="panel-body" id="pw-box"><div class="form-grid">' +
        field('pw_current', 'Current Password', '', { type: 'password', span: true, attrs: 'autocomplete="current-password"' }) +
        field('pw_new', 'New Password', '', { type: 'password', attrs: 'autocomplete="new-password"', hint: 'At least 8 characters, with letters and numbers.' }) +
        field('pw_confirm', 'Confirm New Password', '', { type: 'password', attrs: 'autocomplete="new-password"' }) +
        '<div class="span-2"><div class="strength" aria-hidden="true"><i id="pw-meter"></i></div></div>' +
        '</div><div><button type="button" class="btn btn-navy" id="pw-save">' + icon('lock') + 'Update Password</button></div></div></section>' +

        '<section class="panel">' + UI.panelHead('palette', 'Theme Settings') + '<div class="panel-body">' +
        '<fieldset style="border:0;padding:0;margin:0"><legend class="field-label" style="margin-bottom:10px">Appearance</legend><div class="theme-options">' +
        [['light', 'Light', 'sun'], ['dark', 'Dark', 'moon'], ['system', 'Match device', 'monitor']].map(function (t) {
          return '<label class="theme-opt"><input type="radio" name="theme" value="' + t[0] + '"' + (s.theme === t[0] ? ' checked' : '') + '><span>' + icon(t[2]) + t[1] + '</span></label>';
        }).join('') + '</div></fieldset><p class="field-hint">The theme previews immediately. Click Save Settings to keep it.</p></div></section>' +

        '<section class="panel">' + UI.panelHead('database', 'System Backup') + '<div class="panel-body">' +
        UI.dl([['Books', UI.num(S.books.length)], ['Members', UI.num(S.members.length)], ['Loan records', UI.num(S.issues.length)], ['Fine records', UI.num(S.fines.length)],
          ['Data size', (size / 1024).toFixed(0) + ' KB'], ['Last backup', s.lastBackup ? UI.date(s.lastBackup) + ' ' + UI.time(s.lastBackup) : 'Never']]) +
        '<p class="form-alert warning">' + icon('alert') + '<span>Data is stored in this browser only. Download a backup regularly and keep it somewhere safe.</span></p>' +
        '<div class="backup-actions"><button type="button" class="btn btn-blue" id="bk-download">' + icon('download') + 'Download Backup</button>' +
        '<button type="button" class="btn btn-outline" id="bk-restore">' + icon('upload') + 'Restore Backup</button><input type="file" id="bk-file" accept=".json,application/json" hidden>' +
        '<button type="button" class="btn btn-red" id="bk-reset">' + icon('refresh') + 'Reset Demo Data</button></div>' +
        '</div></section>' +

        '</div>' +
        '<div class="save-bar"><span class="hint" id="s-dirty">All changes saved.</span>' +
        '<button type="button" class="btn btn-outline" id="s-discard">' + icon('x') + 'Discard</button>' +
        '<button type="submit" class="btn btn-navy btn-lg">' + icon('save') + 'Save Settings</button></div>' +
        '</form>';
    },
    mount: function (root) {
      var $ = function (s) { return root.querySelector(s); };
      var form = $('#sform'), F = form.elements;
      var savedTheme = Store.settings().theme;
      var dirty = false;
      function setDirty(on) { dirty = on; $('#s-dirty').textContent = on ? 'You have unsaved changes.' : 'All changes saved.'; }
      form.addEventListener('input', function (e) { if (!/^pw_/.test(e.target.name)) setDirty(true); });
      form.addEventListener('change', function (e) {
        if (e.target.name === 'theme') { document.documentElement.dataset.theme = e.target.value; setDirty(true); }
      });

      /* Password */
      F.pw_new.addEventListener('input', function () {
        var v = this.value, score = 0;
        if (v.length >= 8) score++; if (/[a-z]/i.test(v) && /\d/.test(v)) score++; if (/[^a-z0-9]/i.test(v)) score++; if (v.length >= 12) score++;
        var m = $('#pw-meter');
        m.style.width = (v ? Math.max(15, score * 25) : 0) + '%';
        m.style.background = score <= 1 ? 'var(--red)' : score === 2 ? 'var(--orange)' : 'var(--green)';
      });
      $('#pw-save').addEventListener('click', function () {
        var cur = F.pw_current.value, nw = F.pw_new.value, cf = F.pw_confirm.value, errs = {};
        if (!cur) errs.pw_current = 'Enter your current password.';
        if (nw.length < 8) errs.pw_new = 'Use at least 8 characters.';
        else if (!(/[a-z]/i.test(nw) && /\d/.test(nw))) errs.pw_new = 'Include both letters and numbers.';
        else if (nw === cur) errs.pw_new = 'Choose a password different from the current one.';
        if (!errs.pw_new && cf !== nw) errs.pw_confirm = 'Passwords do not match.';
        if (!UI.showErrors($('#pw-box'), errs)) return;
        try {
          Store.changePassword(cur, nw);
          F.pw_current.value = F.pw_new.value = F.pw_confirm.value = '';
          $('#pw-meter').style.width = 0;
          UI.toast('Password updated.');
        } catch (err) { UI.showErrors($('#pw-box'), { pw_current: err.message }); }
      });

      /* Save */
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var errs = {}, v = function (n) { return F[n].value.trim(); };
        ['organization', 'libraryName', 'o_name', 'o_designation', 'o_username'].forEach(function (n) { if (!v(n)) errs[n] = 'This field is required.'; });
        var ints = { loanDays: [1, 90], fineRate: [0, 10000], maxBooks: [1, 20] };
        Object.keys(ints).forEach(function (n) {
          var x = Number(v(n));
          if (v(n) === '' || !Number.isInteger(x) || x < ints[n][0] || x > ints[n][1]) errs[n] = 'Enter a whole number from ' + ints[n][0] + ' to ' + ints[n][1] + '.';
        });
        ['email', 'o_email'].forEach(function (n) { if (v(n) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v(n))) errs[n] = 'Enter a valid email address.'; });
        if (!UI.showErrors(form, errs)) return;

        var s = Store.settings();
        var changes = [];
        if (+v('loanDays') !== s.loanDays) changes.push('loan period ' + s.loanDays + ' → ' + v('loanDays') + ' days');
        if (+v('fineRate') !== s.fineRate) changes.push('fine rate Rs. ' + s.fineRate + ' → Rs. ' + v('fineRate') + '/day');
        if (+v('maxBooks') !== s.maxBooks) changes.push('borrow limit ' + s.maxBooks + ' → ' + v('maxBooks'));
        var theme = (form.querySelector('[name="theme"]:checked') || {}).value || 'light';
        Store.updateSettings({
          organization: v('organization'), libraryName: v('libraryName'), branch: v('branch'), phone: v('phone'), email: v('email'), hours: v('hours'),
          loanDays: +v('loanDays'), fineRate: +v('fineRate'), maxBooks: +v('maxBooks'), theme: theme,
          officer: { name: v('o_name'), designation: v('o_designation'), email: v('o_email'), phone: v('o_phone'), username: v('o_username') }
        }, changes.length ? 'Circulation rules changed: ' + changes.join(', ') : 'Library settings saved');
        savedTheme = theme;
        setDirty(false);
        App.refreshHeader();
        UI.toast('Settings saved.');
      });
      $('#s-discard').addEventListener('click', function () { document.documentElement.dataset.theme = savedTheme; App.route(); });

      /* Backup */
      $('#bk-download').addEventListener('click', function () {
        UI.download('nwsdb-library-backup-' + DateUtil.today() + '.json', Store.exportBackup(), 'application/json');
        UI.toast('Backup downloaded.');
        App.route();
      });
      $('#bk-restore').addEventListener('click', function () { $('#bk-file').click(); });
      $('#bk-file').addEventListener('change', function () {
        var f = this.files[0]; this.value = '';
        if (!f) return;
        UI.confirm({ title: 'Restore backup', danger: true, ok: 'Restore', message: 'Replace ALL current library data with the contents of "' + f.name + '"? Anything not in the backup will be lost.' }).then(function (ok) {
          if (!ok) return;
          UI.readText(f).then(function (text) {
            try { Store.importBackup(text); UI.toast('Backup restored.'); App.route(); } catch (err) { UI.toast(err.message, 'danger'); }
          });
        });
      });
      $('#bk-reset').addEventListener('click', function () {
        UI.confirm({ title: 'Reset demo data', danger: true, ok: 'Reset everything', message: 'Delete all books, members, loans, fines and settings in this browser and reload the sample data? Download a backup first if you need it. This cannot be undone.' }).then(function (ok) {
          if (!ok) return;
          Store.reset(); UI.toast('Demo data restored.'); App.route();
        });
      });

      return function cleanup() { if (dirty) document.documentElement.dataset.theme = savedTheme; };
    }
  };
})();
