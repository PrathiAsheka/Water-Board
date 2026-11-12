/* Dependency-free SVG/HTML charts. Each function returns markup. */
(function () {
  'use strict';
  var uid = 0;
  var esc = function (s) { return UI.esc(s); };

  function niceStep(max, n) {
    var raw = max / n || 1, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  }
  function axis(maxVal, n) {
    var step = niceStep(Math.max(maxVal, 1), n || 4);
    var max = step * Math.max(1, Math.ceil(maxVal / step));
    var ticks = [];
    for (var v = 0; v <= max + 1e-9; v += step) ticks.push(+v.toFixed(6));
    return { max: max, ticks: ticks };
  }
  var short = function (v) { return v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : String(v); };

  var Charts = {};

  /* series: [{name, values, color}] */
  Charts.line = function (o) {
    var W = 640, H = o.height || 260, pl = 46, pr = 18, pt = 16, pb = 32;
    var fmt = o.format || short, tip = o.tip || fmt;
    var all = [].concat.apply([], o.series.map(function (s) { return s.values; }));
    var ax = axis(Math.max.apply(null, all.concat([0])));
    var n = o.labels.length, iw = W - pl - pr, ih = H - pt - pb;
    var x = function (i) { return pl + (n === 1 ? iw / 2 : i * iw / (n - 1)); };
    var y = function (v) { return pt + ih * (1 - v / ax.max); };
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Line chart') + '">';
    ax.ticks.forEach(function (t) {
      s += '<line class="grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>' +
        '<text class="tick" x="' + (pl - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + fmt(t) + '</text>';
    });
    o.labels.forEach(function (l, i) { s += '<text class="tick" x="' + x(i) + '" y="' + (H - 9) + '" text-anchor="middle">' + esc(l) + '</text>'; });
    o.series.forEach(function (se) {
      var id = 'lg' + (++uid);
      var pts = se.values.map(function (v, i) { return x(i) + ',' + y(v); });
      if (o.area !== false) {
        s += '<defs><linearGradient id="' + id + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + se.color + '" stop-opacity=".26"/><stop offset="1" stop-color="' + se.color + '" stop-opacity="0"/></linearGradient></defs>' +
          '<path d="M' + x(0) + ',' + y(0) + ' L' + pts.join(' L') + ' L' + x(n - 1) + ',' + y(0) + ' Z" fill="url(#' + id + ')"/>';
      }
      s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + se.color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
      se.values.forEach(function (v, i) {
        s += '<circle class="pt" cx="' + x(i) + '" cy="' + y(v) + '" r="4.5" fill="' + se.color + '"><title>' + esc(o.labels[i]) + ': ' + esc(tip(v)) + (o.series.length > 1 ? ' — ' + esc(se.name) : '') + '</title></circle>';
      });
    });
    return s + '</svg>';
  };

  /* Grouped vertical bars. series: [{name, values, color}] */
  Charts.bars = function (o) {
    var W = 640, H = o.height || 260, pl = 46, pr = 12, pt = 16, pb = 32;
    var fmt = o.format || short, tip = o.tip || fmt;
    var all = [].concat.apply([], o.series.map(function (s) { return s.values; }));
    var ax = axis(Math.max.apply(null, all.concat([0])));
    var n = o.labels.length, iw = W - pl - pr, ih = H - pt - pb, group = iw / n;
    var bw = Math.min(26, (group * 0.72) / o.series.length);
    var y = function (v) { return pt + ih * (1 - v / ax.max); };
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(o.label || 'Bar chart') + '">';
    ax.ticks.forEach(function (t) {
      s += '<line class="grid" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(t) + '" y2="' + y(t) + '"/>' +
        '<text class="tick" x="' + (pl - 8) + '" y="' + (y(t) + 4) + '" text-anchor="end">' + fmt(t) + '</text>';
    });
    o.labels.forEach(function (l, i) {
      var cx = pl + group * i + group / 2;
      s += '<text class="tick" x="' + cx + '" y="' + (H - 9) + '" text-anchor="middle">' + esc(l) + '</text>';
      o.series.forEach(function (se, j) {
        var v = se.values[i], bx = cx - (bw * o.series.length) / 2 + j * bw + 1, h = ih * v / ax.max;
        s += '<rect class="bar" x="' + bx + '" y="' + y(v) + '" width="' + Math.max(1, bw - 2) + '" height="' + Math.max(0, h) + '" rx="3" fill="' + se.color + '"><title>' + esc(l) + ' — ' + esc(se.name) + ': ' + esc(tip(v)) + '</title></rect>';
      });
    });
    return s + '</svg>';
  };

  /* Pie / donut. data: [{label, value, color}] */
  Charts.pie = function (o) {
    var size = 240, cx = 120, cy = 120, r = 112, ri = o.donut ? 66 : 0;
    var total = o.data.reduce(function (t, d) { return t + d.value; }, 0);
    var s = '<svg class="chart chart-pie" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(o.label || 'Pie chart') + '">';
    if (!total) return s + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="pie-empty"/></svg>';
    var a = -Math.PI / 2;
    var pt = function (rad, ang) { return [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)]; };
    o.data.forEach(function (d) {
      if (!d.value) return;
      var frac = d.value / total, a2 = a + frac * Math.PI * 2, large = frac > 0.5 ? 1 : 0;
      var title = '<title>' + esc(d.label) + ': ' + esc(o.tip ? o.tip(d.value) : d.value) + ' (' + Math.round(frac * 100) + '%)</title>';
      if (frac > 0.9999) {
        s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + d.color + '">' + title + '</circle>';
        if (ri) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ri + '" class="pie-hole"/>';
      } else {
        var p1 = pt(r, a), p2 = pt(r, a2), path;
        if (ri) {
          var p3 = pt(ri, a2), p4 = pt(ri, a);
          path = 'M' + p1 + ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' + p2 + ' L' + p3 + ' A' + ri + ',' + ri + ' 0 ' + large + ' 0 ' + p4 + ' Z';
        } else {
          path = 'M' + cx + ',' + cy + ' L' + p1 + ' A' + r + ',' + r + ' 0 ' + large + ' 1 ' + p2 + ' Z';
        }
        s += '<path class="slice" d="' + path + '" fill="' + d.color + '">' + title + '</path>';
      }
      if (frac >= 0.07) {
        var lp = pt(ri ? (r + ri) / 2 : r * 0.62, (a + a2) / 2);
        s += '<text class="pie-label" x="' + lp[0] + '" y="' + (lp[1] + 6) + '" text-anchor="middle">' + Math.round(frac * 100) + '%</text>';
      }
      a = a2;
    });
    if (o.centerLabel) {
      s += '<text class="pie-center-value" x="' + cx + '" y="' + (cy + 2) + '" text-anchor="middle">' + esc(o.centerValue) + '</text>' +
        '<text class="pie-center-label" x="' + cx + '" y="' + (cy + 22) + '" text-anchor="middle">' + esc(o.centerLabel) + '</text>';
    }
    return s + '</svg>';
  };

  Charts.legend = function (data, fmt) {
    var total = data.reduce(function (t, d) { return t + d.value; }, 0) || 1;
    return '<ul class="legend">' + data.map(function (d) {
      return '<li><span class="dot" style="background:' + d.color + '"></span><span class="legend-text">' + esc(d.label) +
        '<small>' + (fmt ? esc(fmt(d.value)) + ' · ' : '') + Math.round(d.value / total * 100) + '%</small></span></li>';
    }).join('') + '</ul>';
  };
  Charts.seriesLegend = function (series) {
    return '<ul class="legend legend-inline">' + series.map(function (s) {
      return '<li><span class="dot" style="background:' + s.color + '"></span>' + esc(s.name) + '</li>';
    }).join('') + '</ul>';
  };

  /* Horizontal bars as HTML. items: [{label, value, sub}] */
  Charts.hbars = function (items, o) {
    o = o || {};
    var max = Math.max.apply(null, items.map(function (i) { return i.value; }).concat([1]));
    var fmt = o.format || function (v) { return UI.num(v); };
    if (!items.length) return UI.empty('chart', 'No data for this period.');
    return '<ul class="hbars">' + items.map(function (it, i) {
      return '<li><div class="hbar-label"><span>' + (o.rank ? '<b class="rank">' + (i + 1) + '</b>' : '') + esc(it.label) +
        (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span><strong>' + esc(fmt(it.value)) + '</strong></div>' +
        '<div class="hbar-track"><div class="hbar-fill" style="width:' + (it.value / max * 100).toFixed(1) + '%;background:' + (it.color || o.color || 'var(--blue)') + '"></div></div></li>';
    }).join('') + '</ul>';
  };

  window.Charts = Charts;
})();
