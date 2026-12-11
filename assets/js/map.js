(function () {
  "use strict";
  var DSP = window.DSP, $ = DSP.$, $$ = DSP.$$, esc = DSP.esc, NS = "http://www.w3.org/2000/svg";
  var svg = $("#map"), filter = "all", selR = null, selZ = null;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, paused = reduce;
  function el(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function rnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* background: river, canal, a few roads */
  var bg = el("g", {}, svg);
  el("path", { d: "M-10 52 C 120 20, 230 22, 330 38 S 560 70, 810 18", class: "water" }, bg);
  el("path", { d: "M540 40 C 500 150, 455 235, 452 340 S 520 500, 570 575", class: "canal" }, bg);
  [["M0 330 C 200 300, 420 360, 810 300"], ["M120 560 C 200 400, 330 200, 330 -10"], ["M810 470 C 640 450, 560 380, 460 250 S 360 140, 300 -10"]].forEach(function (d) { el("path", { d: d[0], class: "road" }, bg); });
  var t1 = el("text", { x: 70, y: 28, class: "wl" }, bg); t1.textContent = "River Ravi";
  var t2 = el("text", { x: 528, y: 118, class: "wl", transform: "rotate(-14 528 118)" }, bg); t2.textContent = "Canal";
  var zg = el("g", {}, svg), rg = el("g", {}, svg), pos = {};

  function loadByZone() { var m = {}; DSP.byZone().forEach(function (z) { m[z.zone.id] = z; }); return m; }

  function drawZones() {
    zg.innerHTML = ""; var data = DSP.byZone(), max = Math.max.apply(null, data.map(function (z) { return z.open; })) || 1;
    data.forEach(function (z) {
      var g = el("g", { class: "zone" + (selZ === z.zone.id ? " on" : ""), tabindex: 0, role: "button", "aria-label": z.zone.name + ": " + z.open + " open orders, " + z.riders + " riders working" + (z.late ? ", " + z.late + " late" : "") }, zg);
      el("ellipse", { cx: z.zone.x, cy: z.zone.y, rx: z.zone.rx, ry: z.zone.ry, "fill-opacity": (0.08 + 0.54 * z.open / max).toFixed(2) }, g);
      var a = el("text", { x: z.zone.x, y: z.zone.y - z.zone.ry * 0.38, "text-anchor": "middle" }, g); a.textContent = z.zone.name;
      var b = el("text", { x: z.zone.x, y: z.zone.y - z.zone.ry * 0.38 + 15, "text-anchor": "middle", class: "zsub" }, g); b.textContent = z.open + " open";
      g.addEventListener("click", function () { selectZone(z.zone.id); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectZone(z.zone.id); } });
    });
  }

  /* riders: a fixed home spot inside the zone, drifting slowly while on route */
  var riders = [];
  function drawRiders() {
    rg.innerHTML = ""; riders = [];
    DSP.riders().forEach(function (r) {
      if (filter !== "all" && r.status !== filter) return;
      var z = DSP.zone(r.zone), rr = rnd(parseInt(r.id.slice(2), 10) * 31), side = rr() < 0.5 ? -1 : 1, dx = 0.15 + rr() * 0.5, dy = 0.22 + rr() * 0.42;
      var p = { r: r, bx: z.x + side * dx * z.rx, by: z.y + dy * z.ry, ax: 4 + rr() * 8, ay: 3 + rr() * 5, w: 0.00035 + rr() * 0.0004, ph: rr() * 6.283 };
      var g = el("g", { class: "rider k-" + r.status + (selR === r.id ? " on" : ""), tabindex: 0, role: "button", "aria-label": r.name + ", " + DSP.RSTATUS[r.status].label.toLowerCase() + ", " + DSP.zone(r.zone).name }, rg);
      el("circle", { r: 13, class: "ring" }, g);
      if (r.status === "route") el("circle", { r: 7, class: "m" }, g);
      else if (r.status === "idle") el("path", { d: "M0 -8 L8 6 L-8 6 Z", class: "m", "stroke-linejoin": "round" }, g);
      else if (r.status === "break") el("rect", { x: -6, y: -6, width: 12, height: 12, rx: 2, class: "m" }, g);
      else el("circle", { r: 6, class: "m" }, g);
      var t = el("title", {}, g); t.textContent = r.name + " (" + DSP.RSTATUS[r.status].label + ")";
      g.addEventListener("click", function () { selectRider(r.id); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectRider(r.id); } });
      p.g = g; riders.push(p); place(p, 0);
    });
  }
  function place(p, t) {
    var moving = p.r.status === "route" && !paused, x = p.bx + (moving ? Math.sin(t * p.w + p.ph) * p.ax : 0), y = p.by + (moving ? Math.cos(t * p.w * 1.3 + p.ph) * p.ay : 0);
    p.g.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")");
  }
  var raf = null, t0 = performance.now(), frozen = 0;
  function tick(now) { raf = null; if (paused) return; var t = now - t0 + frozen; riders.forEach(function (p) { place(p, t); }); raf = requestAnimationFrame(tick); }
  function start() { if (!paused && !raf && !document.hidden) { t0 = performance.now(); raf = requestAnimationFrame(tick); } }
  document.addEventListener("visibilitychange", function () { if (document.hidden && raf) { cancelAnimationFrame(raf); raf = null; frozen += performance.now() - t0; } else start(); });
  var mb = $("#motion");
  function paintMotion() { mb.setAttribute("aria-pressed", String(paused)); mb.textContent = paused ? "Resume movement" : "Pause movement"; }
  mb.addEventListener("click", function () { if (paused) { paused = false; paintMotion(); start(); } else { paused = true; if (raf) { cancelAnimationFrame(raf); raf = null; } frozen += performance.now() - t0; paintMotion(); } });
  paintMotion();

  /* filters */
  $("#rf").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; filter = b.dataset.f; $$("#rf button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    drawRiders(); start(); renderDetail();
  });

  /* legend */
  $("#maplegend").innerHTML = '<span class="ramp"><span>Fewer open orders</span><i aria-hidden="true"></i><span>More</span></span>' +
    '<span class="mk"><svg viewBox="-9 -9 18 18" aria-hidden="true"><circle r="7" fill="var(--accent)"/></svg>On route</span>' +
    '<span class="mk"><svg viewBox="-9 -9 18 18" aria-hidden="true"><path d="M0 -8 L8 6 L-8 6 Z" fill="var(--s3)"/></svg>Idle</span>' +
    '<span class="mk"><svg viewBox="-9 -9 18 18" aria-hidden="true"><rect x="-6" y="-6" width="12" height="12" rx="2" fill="var(--warn)"/></svg>On break</span>' +
    '<span class="mk"><svg viewBox="-9 -9 18 18" aria-hidden="true"><circle r="6" fill="none" stroke="var(--neutral)" stroke-width="2"/></svg>Offline</span>';

  /* side panel */
  function selectRider(id) { selR = selR === id ? null : id; selZ = null; refreshSel(); renderDetail(); }
  function selectZone(id) { selZ = selZ === id ? null : id; selR = null; refreshSel(); renderDetail(); }
  function refreshSel() { $$(".zone", svg).forEach(function (g, i) { g.classList.toggle("on", DSP.zones[i].id === selZ); }); riders.forEach(function (p) { p.g.classList.toggle("on", p.r.id === selR); }); }
  function renderDetail() {
    var box = $("#detail"), html;
    if (selR) {
      var r = DSP.rider(selR), s = DSP.riderStats(selR), open = DSP.deliveries().filter(function (d) { return d.rider === selR && d.status !== "delivered" && d.status !== "failed"; });
      html = '<header><h2 id="h-detail">' + esc(r.name) + '</h2><p>' + esc(r.id) + " · " + esc(r.vehicle) + ", " + esc(DSP.zone(r.zone).name) + "</p></header><div class=\"pbody\"><button class=\"btn ghost sm backlink\" type=\"button\" id=\"back\">Back to all riders</button>" +
        "<p style=\"margin-bottom:10px\">" + DSP.rstHtml(r.status) + "</p><dl class=\"kv\"><dt>Delivered today</dt><dd>" + s.delivered + "</dd><dt>Open orders</dt><dd>" + s.open + "</dd><dt>On-time today</dt><dd>" + (s.ontime == null ? "No deliveries yet" : s.ontime + "%") + "</dd><dt>Phone</dt><dd class=\"mono\">" + esc(r.phone) + "</dd></dl>" +
        (open.length ? "<h3 style=\"font-size:.92rem;margin-bottom:4px\">Open orders</h3><ul class=\"minilist\">" + open.slice(0, 6).map(function (d) { return '<li><a class="rowbtn" href="deliveries.html?open=' + d.id + '">' + d.id + "</a>" + DSP.stHtml(d.status) + "</li>"; }).join("") + "</ul>" : '<p class="muted">No open orders right now.</p>') + "</div>";
    } else if (selZ) {
      var z = loadByZone()[selZ], ds = DSP.deliveries().filter(function (d) { return d.zone === selZ && d.status === "delayed"; });
      html = '<header><h2 id="h-detail">' + esc(z.zone.name) + "</h2><p>" + z.open + " open orders, " + z.riders + " riders working</p></header><div class=\"pbody\"><button class=\"btn ghost sm backlink\" type=\"button\" id=\"back\">Back to all riders</button><dl class=\"kv\"><dt>Orders today</dt><dd>" + z.total + "</dd><dt>Delivered</dt><dd>" + z.delivered + "</dd><dt>Late</dt><dd>" + z.late + " (" + z.latePct.toFixed(1) + "%)</dd><dt>Open per rider</dt><dd>" + (z.riders ? z.ratio.toFixed(1) : "No riders working") + "</dd><dt>Average time</dt><dd>" + Math.round(z.avgMin) + " min</dd></dl>" +
        (ds.length ? "<h3 style=\"font-size:.92rem;margin-bottom:4px\">Delayed now</h3><ul class=\"minilist\">" + ds.slice(0, 6).map(function (d) { return '<li><a class="rowbtn" href="deliveries.html?open=' + d.id + '">' + d.id + '</a><span class="muted">promised ' + DSP.fmtTime(d.promised) + "</span></li>"; }).join("") + "</ul>" : '<p class="muted">Nothing is delayed in this zone.</p>') + "</div>";
    } else {
      var list = DSP.riders().filter(function (r) { return filter === "all" || r.status === filter; });
      html = '<header><h2 id="h-detail">Riders</h2><p>' + list.length + " shown. Select one to see their orders.</p></header><div class=\"pbody\"><ul class=\"rlist\">" + list.map(function (r) { var s = DSP.riderStats(r.id); return '<li><button type="button" data-r="' + r.id + '"><span class="nm">' + esc(r.name) + "</span>" + DSP.rstHtml(r.status) + '<span class="muted num" style="min-width:56px;text-align:right">' + s.open + " open</span></button></li>"; }).join("") + "</ul></div>";
    }
    box.innerHTML = html;
    var back = $("#back", box); if (back) back.addEventListener("click", function () { selR = null; selZ = null; refreshSel(); renderDetail(); });
    $$("[data-r]", box).forEach(function (b) { b.addEventListener("click", function () { selectRider(b.dataset.r); }); });
  }

  function all() { drawZones(); drawRiders(); renderDetail(); }
  all(); start();
  document.addEventListener("dsp:change", all);
  var foot = document.createElement("p"); foot.className = "foot-line"; foot.textContent = "Dispatch is a portfolio project. Rider positions are made up and drift around their zone for effect; nothing here is live tracking."; $("#main").appendChild(foot);
})();
