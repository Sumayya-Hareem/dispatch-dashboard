/* A small SVG chart set: columns, lines, horizontal bars, a stacked bar and sparklines.
   Marks follow one spec: thin columns with a rounded end, 2px lines, 8px end dots with a surface ring,
   hairline grid, one axis. Every chart has hover and keyboard tooltips and can be shown as a table. */
(function () {
  "use strict";
  var DSP = window.DSP, esc = DSP.esc;
  var NS = "http://www.w3.org/2000/svg";

  function niceMax(max, ticks) {
    if (max <= 0) return { max: 1, step: 0.25 };
    var raw = max / ticks, mag = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / mag, step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
    return { max: Math.ceil(max / step) * step, step: step };
  }
  function compact(n) { return n >= 10000 ? Math.round(n / 1000) + "K" : String(Math.round(n * 100) / 100); }
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (parent) parent.appendChild(e); return e; }
  function colVar(c) { return c || "var(--s1)"; }

  function host(container, draw) {
    container.classList.add("chart"); container.innerHTML = "";
    var tip = document.createElement("div"); tip.className = "tip"; tip.setAttribute("aria-hidden", "true");
    function render() { var w = Math.max(260, container.clientWidth || 600); var old = container.querySelector("svg"); if (old) old.remove(); draw(w, container, tip); container.appendChild(tip); }
    render();
    if (window.ResizeObserver) { var last = container.clientWidth; new ResizeObserver(function () { if (Math.abs(container.clientWidth - last) > 4) { last = container.clientWidth; render(); } }).observe(container); }
    return { redraw: render };
  }
  function showTip(tip, container, html, x, y) {
    tip.innerHTML = html; tip.classList.add("on");
    var w = tip.offsetWidth, cw = container.clientWidth, left = x + 14;
    if (left + w > cw) left = x - w - 14; if (left < 0) left = 0;
    tip.style.left = left + "px"; tip.style.top = Math.max(0, y - 10) + "px";
  }
  function hideTip(tip) { tip.classList.remove("on"); }

  /* ---------- columns ---------- */
  function bars(container, o) {
    return host(container, function (W, c, tip) {
      var H = o.h || 230, m = { l: 40, r: 8, t: 14, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b;
      var n = o.values.length, nm = niceMax(Math.max.apply(null, o.values), 4), svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": o.title }, c);
      for (var v = 0; v <= nm.max + 1e-9; v += nm.step) {
        var y = m.t + ih - v / nm.max * ih;
        el("line", { x1: m.l, x2: W - m.r, y1: y, y2: y, class: v === 0 ? "axis-l" : "grid-l" }, svg);
        var t = el("text", { x: m.l - 8, y: y + 4, "text-anchor": "end", class: "tick-l" }, svg); t.textContent = compact(v);
      }
      var slot = iw / n, bw = Math.min(24, slot - 6), maxI = o.values.indexOf(Math.max.apply(null, o.values)), every = Math.ceil(n / Math.floor(iw / 44));
      o.values.forEach(function (val, i) {
        var x = m.l + slot * i + (slot - bw) / 2, h = val / nm.max * ih, y = m.t + ih - h, r = Math.min(4, bw / 2, h);
        var d = "M" + x + " " + (m.t + ih) + "V" + (y + r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "H" + (x + bw - r) + "Q" + (x + bw) + " " + y + " " + (x + bw) + " " + (y + r) + "V" + (m.t + ih) + "Z";
        var b = el("path", { d: d, class: "bar", fill: colVar(o.color), tabindex: 0, role: "img", "aria-label": o.labels[i] + ": " + (o.fmt ? o.fmt(val) : val) + (o.partialLast && i === n - 1 ? " so far" : ""), opacity: o.partialLast && i === n - 1 ? 0.55 : 1 }, svg);
        function show() { showTip(tip, c, "<b>" + esc(o.labels[i]) + "</b><div class=\"row\"><span class=\"sw\" style=\"background:" + colVar(o.color) + "\"></span>" + esc(o.unit || "Value") + "<strong>" + esc(o.fmt ? o.fmt(val) : val) + "</strong></div>" + (o.partialLast && i === n - 1 ? '<div class="row">Hour not finished yet</div>' : ""), x + bw / 2, y); }
        b.addEventListener("mouseenter", show); b.addEventListener("mousemove", show); b.addEventListener("focus", show);
        b.addEventListener("mouseleave", function () { hideTip(tip); }); b.addEventListener("blur", function () { hideTip(tip); });
        if (i === n - 1 || (i % every === 0 && n - 1 - i >= Math.ceil(every * 0.75))) { var tl = el("text", { x: x + bw / 2, y: H - 8, "text-anchor": "middle" }, svg); tl.textContent = o.labels[i]; }
        if (i === maxI) { var vl = el("text", { x: x + bw / 2, y: y - 5, "text-anchor": "middle", style: "fill:var(--ink);font-weight:600" }, svg); vl.textContent = o.fmt ? o.fmt(val) : val; }
      });
    });
  }

  /* ---------- lines (one axis) ---------- */
  function line(container, o) {
    return host(container, function (W, c, tip) {
      var H = o.h || 230, m = { l: 44, r: 52, t: 14, b: 28 }, iw = W - m.l - m.r, ih = H - m.t - m.b, n = o.labels.length;
      var all = [].concat.apply([], o.series.map(function (s) { return s.values; }));
      var lo = o.yMin != null ? o.yMin : 0, hi = o.yMax != null ? o.yMax : niceMax(Math.max.apply(null, all), 4).max, step = o.step || (hi - lo) / 4;
      var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": o.title }, c);
      for (var v = lo; v <= hi + 1e-9; v += step) {
        var y = m.t + ih - (v - lo) / (hi - lo) * ih;
        el("line", { x1: m.l, x2: W - m.r, y1: y, y2: y, class: v === lo ? "axis-l" : "grid-l" }, svg);
        var t = el("text", { x: m.l - 8, y: y + 4, "text-anchor": "end", class: "tick-l" }, svg); t.textContent = (o.tickFmt || compact)(v);
      }
      function X(i) { return m.l + (n === 1 ? iw / 2 : i / (n - 1) * iw); } function Y(val) { return m.t + ih - (val - lo) / (hi - lo) * ih; }
      var every = Math.ceil(n / Math.floor(iw / 62));
      o.labels.forEach(function (l, i) { if (i === n - 1 || (i % every === 0 && n - 1 - i >= Math.ceil(every * 0.75))) { var tl = el("text", { x: X(i), y: H - 8, "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle" }, svg); tl.textContent = l; } });
      o.series.forEach(function (s, si) {
        var col = colVar(s.color), pts = s.values.map(function (val, i) { return X(i) + "," + Y(val); });
        if (o.series.length === 1) el("polygon", { points: X(0) + "," + (m.t + ih) + " " + pts.join(" ") + " " + X(n - 1) + "," + (m.t + ih), fill: col, opacity: 0.1 }, svg);
        el("polyline", { points: pts.join(" "), fill: "none", stroke: col, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
        el("circle", { cx: X(n - 1), cy: Y(s.values[n - 1]), r: 5, fill: col, stroke: "var(--surface)", "stroke-width": 2 }, svg);
        var ev = el("text", { x: X(n - 1) + 10, y: Y(s.values[n - 1]) + 4, style: "fill:var(--ink);font-weight:600" }, svg); ev.textContent = (o.fmt || String)(s.values[n - 1]);
      });
      var cross = el("line", { y1: m.t, y2: m.t + ih, stroke: "var(--axis)", "stroke-width": 1, opacity: 0 }, svg), dots = o.series.map(function (s) { return el("circle", { r: 5, fill: colVar(s.color), stroke: "var(--surface)", "stroke-width": 2, opacity: 0 }, svg); });
      var hit = el("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent", tabindex: 0, role: "img", "aria-label": o.title + ". Use the left and right arrow keys to read each point." }, svg), cur = n - 1;
      function at(i) {
        i = Math.max(0, Math.min(n - 1, i)); cur = i; var x = X(i);
        cross.setAttribute("x1", x); cross.setAttribute("x2", x); cross.setAttribute("opacity", 1);
        o.series.forEach(function (s, si) { dots[si].setAttribute("cx", x); dots[si].setAttribute("cy", Y(s.values[i])); dots[si].setAttribute("opacity", 1); });
        showTip(tip, c, "<b>" + esc(o.labels[i]) + "</b>" + o.series.map(function (s) { return '<div class="row"><span class="sw" style="background:' + colVar(s.color) + '"></span>' + esc(s.name) + "<strong>" + esc((o.fmt || String)(s.values[i])) + "</strong></div>"; }).join(""), x, Y(o.series[0].values[i]));
      }
      function off() { cross.setAttribute("opacity", 0); dots.forEach(function (d) { d.setAttribute("opacity", 0); }); hideTip(tip); }
      hit.addEventListener("mousemove", function (e) { var r = svg.getBoundingClientRect(), x = (e.clientX - r.left) * (W / r.width); at(Math.round((x - m.l) / iw * (n - 1))); });
      hit.addEventListener("mouseleave", off); hit.addEventListener("blur", off); hit.addEventListener("focus", function () { at(cur); });
      hit.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") { e.preventDefault(); at(cur - 1); } else if (e.key === "ArrowRight") { e.preventDefault(); at(cur + 1); } });
    });
  }

  /* ---------- horizontal bars ---------- */
  function hbars(container, o) {
    return host(container, function (W, c, tip) {
      var rows = o.rows, rh = 30, H = rows.length * rh + 6, lw = Math.min(130, Math.max.apply(null, rows.map(function (r) { return r.label.length; })) * 6.6 + 8), vw = 56, bw = W - lw - vw - 6;
      var max = o.max || Math.max.apply(null, rows.map(function (r) { return r.value; })), svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": o.title }, c);
      el("line", { x1: lw, x2: lw, y1: 0, y2: H, class: "axis-l" }, svg);
      rows.forEach(function (r, i) {
        var y = i * rh + 3, w = Math.max(2, r.value / max * bw), t = el("text", { x: lw - 8, y: y + rh / 2 + 3, "text-anchor": "end", style: "fill:var(--ink)" }, svg); t.textContent = r.label;
        var rr = Math.min(4, w), d = "M" + lw + " " + (y + 6) + "H" + (lw + w - rr) + "Q" + (lw + w) + " " + (y + 6) + " " + (lw + w) + " " + (y + 6 + rr) + "V" + (y + rh - 6 - rr) + "Q" + (lw + w) + " " + (y + rh - 6) + " " + (lw + w - rr) + " " + (y + rh - 6) + "H" + lw + "Z";
        var b = el("path", { d: d, class: "bar", fill: colVar(r.color || o.color), tabindex: 0, role: "img", "aria-label": r.label + ": " + (o.fmt ? o.fmt(r.value) : r.value) }, svg);
        var v = el("text", { x: lw + w + 8, y: y + rh / 2 + 3, style: "fill:var(--ink);font-weight:600" }, svg); v.textContent = o.fmt ? o.fmt(r.value) : r.value;
        function show() { showTip(tip, c, "<b>" + esc(r.label) + "</b><div class=\"row\">" + esc(o.unit || "Value") + "<strong>" + esc(o.fmt ? o.fmt(r.value) : r.value) + "</strong></div>" + (r.note ? '<div class="row">' + esc(r.note) + "</div>" : ""), lw + w, y); }
        b.addEventListener("mouseenter", show); b.addEventListener("focus", show); b.addEventListener("mouseleave", function () { hideTip(tip); }); b.addEventListener("blur", function () { hideTip(tip); });
      });
    });
  }

  /* ---------- one stacked bar with a legend ---------- */
  function stack(container, o) {
    container.classList.add("chart"); container.innerHTML = "";
    var total = o.segments.reduce(function (a, s) { return a + s.value; }, 0) || 1;
    var bar = document.createElement("div"); bar.setAttribute("role", "img"); bar.setAttribute("aria-label", o.title);
    bar.style.cssText = "display:flex;gap:2px;height:22px";
    o.segments.forEach(function (s, i) {
      if (!s.value) return;
      var seg = document.createElement("div"); seg.style.cssText = "flex:" + s.value + " 1 0;min-width:3px;background:" + s.color + ";border-radius:" + (i === 0 ? "4px 0 0 4px" : i === o.segments.length - 1 ? "0 4px 4px 0" : "0");
      seg.title = s.label + ": " + s.value + " (" + Math.round(s.value / total * 100) + "%)"; bar.appendChild(seg);
    });
    container.appendChild(bar);
    var ul = document.createElement("ul"); ul.className = "legend";
    ul.innerHTML = o.segments.map(function (s) { return '<li><span class="sw" style="background:' + s.color + '"></span>' + (s.html || esc(s.label)) + " <b>" + s.value + '</b> <span class="muted">' + Math.round(s.value / total * 100) + "%</span></li>"; }).join("");
    container.appendChild(ul);
    return { redraw: function () {} };
  }

  function spark(values, w, h) {
    w = w || 120; h = h || 30; var lo = Math.min.apply(null, values), hi = Math.max.apply(null, values), pad = 5, n = values.length;
    var pts = values.map(function (v, i) { return (pad + i / (n - 1) * (w - 2 * pad)).toFixed(1) + "," + (h - pad - (hi === lo ? 0.5 : (v - lo) / (hi - lo)) * (h - 2 * pad)).toFixed(1); });
    var last = pts[n - 1].split(",");
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts.join(" ") + '" fill="none" stroke="var(--axis)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="4" fill="var(--s1)" stroke="var(--surface)" stroke-width="2"/></svg>';
  }

  function table(cols, rows) {
    return '<div class="datatable-wrap"><table class="datatable"><thead><tr>' + cols.map(function (c) { return "<th scope=\"col\">" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (c, i) { return (i === 0 ? '<th scope="row" style="font-weight:500">' : "<td>") + esc(c) + (i === 0 ? "</th>" : "</td>"); }).join("") + "</tr>"; }).join("") + "</tbody></table></div>";
  }

  /* Adds a Chart / Table switch to a panel header. draw() is called once for the chart; tableHtml is shown instead on request. */
  function withTable(panel, chartEl, tableHtml) {
    var head = panel.querySelector("header"), box = document.createElement("div"), wrap = document.createElement("div");
    box.className = "viewtoggle"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "View");
    box.innerHTML = '<button type="button" aria-pressed="true" data-v="c">Chart</button><button type="button" aria-pressed="false" data-v="t">Table</button>';
    head.insertBefore(box, head.querySelector("p"));
    wrap.hidden = true; wrap.innerHTML = tableHtml; chartEl.parentNode.insertBefore(wrap, chartEl.nextSibling);
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; var t = b.dataset.v === "t";
      Array.prototype.forEach.call(box.children, function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      chartEl.hidden = t; wrap.hidden = !t;
    });
    return { setTable: function (h) { wrap.innerHTML = h; } };
  }

  DSP.charts = { bars: bars, line: line, hbars: hbars, stack: stack, spark: spark, table: table, withTable: withTable };
})();
