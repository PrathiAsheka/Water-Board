window.Pages = window.Pages || {};
(function () {
  'use strict';
  var esc = UI.esc;

  Pages.activity = {
    title: 'Activity Log',
    render: function () {
      var S = Store.state;
      var actions = {}, officers = {};
      S.activity.forEach(function (a) { actions[a.action] = 1; officers[a.officer] = 1; });
      var opt = function (o) { return Object.keys(o).sort().map(function (k) { return '<option>' + esc(k) + '</option>'; }).join(''); };
      return UI.pageHead('clipboard', 'Activity Log', 'A timeline of everything recorded in the library system') +
        '<div class="toolbar">' +
        '<div class="chips" role="tablist" aria-label="Date range">' +
        [['all', 'All'], ['today', 'Today'], ['week', 'This Week'], ['month', 'This Month']].map(function (c, i) {
          return '<button class="chip' + (i === 0 ? ' active' : '') + '" data-range="' + c[0] + '" role="tab" aria-selected="' + (i === 0) + '">' + c[1] + '</button>';
        }).join('') + '</div>' +
        '<label class="search-box">' + icon('search') + '<span class="sr-only">Search activity</span><input id="a-q" type="search" placeholder="Search activities…"></label>' +
        '<label class="select-box">' + icon('filter') + '<span class="sr-only">Action</span><select id="a-action"><option value="">All Actions</option>' + opt(actions) + '</select></label>' +
        '<label class="select-box">' + icon('user') + '<span class="sr-only">Officer</span><select id="a-officer"><option value="">All Officers</option>' + opt(officers) + '</select></label>' +
        '<span class="grow"></span><button class="btn btn-green" id="a-export" type="button">' + icon('sheet') + 'Export</button>' +
        '</div>' +
        '<p class="field-hint" id="a-count" style="margin:-6px 0 12px"></p>' +
        '<div id="a-timeline"></div><div class="load-more" id="a-more"></div>';
    },
    mount: function (root) {
      var $ = function (s) { return root.querySelector(s); };
      var range = 'all', limit = 40;

      function startOf(r) {
        var t = DateUtil.today(), d = DateUtil.parse(t);
        if (r === 'today') return t;
        if (r === 'week') return DateUtil.add(t, -((d.getDay() + 6) % 7)); // Monday
        if (r === 'month') return t.slice(0, 8) + '01';
        return '';
      }
      function list() {
        var from = startOf(range), q = $('#a-q').value.trim().toLowerCase(), act = $('#a-action').value, off = $('#a-officer').value;
        return Store.state.activity.filter(function (a) {
          return (!from || a.ts.slice(0, 10) >= from) && (!act || a.action === act) && (!off || a.officer === off) &&
            (!q || (a.action + ' ' + a.desc + ' ' + a.officer).toLowerCase().indexOf(q) >= 0);
        });
      }
      function draw() {
        var all = list(), shown = all.slice(0, limit);
        $('#a-count').textContent = UI.plural(all.length, 'activity').replace('activitys', 'activities');
        if (!shown.length) { $('#a-timeline').innerHTML = '<section class="panel">' + UI.empty('clipboard', 'No activities match these filters.') + '</section>'; $('#a-more').innerHTML = ''; return; }
        var html = '', day = null;
        shown.forEach(function (a) {
          var d = a.ts.slice(0, 10);
          if (d !== day) {
            if (day) html += '</ol></div>';
            day = d;
            var rel = UI.relDay(a.ts);
            html += '<div class="timeline-day"><h2 class="timeline-date">' + icon('calendar') + esc(rel === UI.date(d) ? UI.dayName(d) : rel) + ' <small>' + esc(UI.dateLong(d)) + '</small></h2><ol class="timeline">';
          }
          html += '<li class="tl-item"><time class="tl-time" datetime="' + esc(a.ts) + '">' + esc(UI.time(a.ts)) + '</time>' +
            '<span class="tl-dot t-' + esc(a.type) + '">' + icon(ActivityIcon[a.type] || 'info') + '</span>' +
            '<div class="tl-card"><div class="tl-card-head"><strong>' + esc(a.action) + '</strong><span class="tl-officer">' + icon('user') + esc(a.officer) + '</span></div>' +
            '<p>' + esc(a.desc) + '</p></div></li>';
        });
        html += '</ol></div>';
        $('#a-timeline').innerHTML = html;
        $('#a-more').innerHTML = all.length > limit ? '<button class="btn btn-outline" id="a-load" type="button">Load more (' + (all.length - limit) + ' remaining)</button>' : '';
      }
      root.addEventListener('click', function (e) {
        var c = e.target.closest('[data-range]');
        if (c) {
          range = c.dataset.range; limit = 40;
          root.querySelectorAll('[data-range]').forEach(function (b) { var on = b === c; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
          draw();
        }
        if (e.target.closest('#a-load')) { limit += 40; draw(); }
      });
      $('#a-q').addEventListener('input', function () { limit = 40; draw(); });
      $('#a-action').addEventListener('change', function () { limit = 40; draw(); });
      $('#a-officer').addEventListener('change', function () { limit = 40; draw(); });
      $('#a-export').addEventListener('click', function () {
        var rows = [['Date', 'Time', 'Officer', 'Action', 'Description']];
        list().forEach(function (a) { rows.push([UI.date(a.ts), UI.time(a.ts), a.officer, a.action, a.desc]); });
        UI.downloadCSV('nwsdb-activity-log', rows);
      });
      draw();
    }
  };
})();
