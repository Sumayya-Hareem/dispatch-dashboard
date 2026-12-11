/* Sample data for the console. Everything is generated from a seeded random number generator, so the
   same numbers appear on every visit. Changes made in the console (reassigning a rider, adding a rider,
   marking a delivery) are kept in localStorage on top of the generated data. */
(function () {
  "use strict";
  var DSP = (window.DSP = window.DSP || {});
  var OKEY = "dsp-changes-v1";

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function wpick(r, items, w) { var s = 0, i; for (i = 0; i < w.length; i++) s += w[i]; var x = r() * s; for (i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return items[i]; } return items[items.length - 1]; }
  function between(r, a, b) { return Math.round(a + r() * (b - a)); }

  /* The snapshot: the console shows a working day as it stood at 15:20. */
  var NOW = 15 * 60 + 20;
  DSP.NOW = NOW;

  /* Zones are placed on a schematic map (800 x 560). It is not to scale. */
  var ZONES = [
    { id: "shahdara", name: "Shahdara", x: 300, y: 95, rx: 66, ry: 42, demand: 0.5 },
    { id: "walled", name: "Walled City", x: 428, y: 172, rx: 62, ry: 40, demand: 0.9 },
    { id: "cantt", name: "Cantt", x: 604, y: 262, rx: 70, ry: 46, demand: 0.9 },
    { id: "gulberg", name: "Gulberg", x: 470, y: 286, rx: 66, ry: 44, demand: 1.4 },
    { id: "model", name: "Model Town", x: 336, y: 322, rx: 62, ry: 42, demand: 0.8 },
    { id: "johar", name: "Johar Town", x: 218, y: 420, rx: 68, ry: 44, demand: 1.1 },
    { id: "iqbal", name: "Iqbal Town", x: 360, y: 418, rx: 58, ry: 40, demand: 0.8 },
    { id: "dha", name: "DHA", x: 650, y: 408, rx: 72, ry: 48, demand: 1.3 },
    { id: "wapda", name: "Wapda Town", x: 262, y: 506, rx: 58, ry: 36, demand: 0.7 },
    { id: "bahria", name: "Bahria Town", x: 470, y: 512, rx: 64, ry: 38, demand: 0.6 }
  ];
  DSP.zones = ZONES;
  DSP.zone = function (id) { return ZONES.filter(function (z) { return z.id === id; })[0]; };

  var STATUS = {
    delivered: { label: "Delivered", cls: "st-delivered", icon: "check" },
    transit: { label: "In transit", cls: "st-transit", icon: "truck" },
    picked: { label: "Picked up", cls: "st-picked", icon: "box" },
    queued: { label: "Queued", cls: "st-queued", icon: "clock" },
    delayed: { label: "Delayed", cls: "st-delayed", icon: "alert" },
    failed: { label: "Failed", cls: "st-failed", icon: "x" }
  };
  DSP.STATUS = STATUS;
  DSP.STATUS_ORDER = ["queued", "picked", "transit", "delayed", "delivered", "failed"];
  DSP.RSTATUS = {
    route: { label: "On route", cls: "st-route", icon: "truck" },
    idle: { label: "Idle", cls: "st-idle", icon: "dot" },
    break: { label: "On break", cls: "st-break", icon: "pause" },
    offline: { label: "Offline", cls: "st-offline", icon: "minus" }
  };
  DSP.FAIL_REASONS = ["Customer unavailable", "Wrong address", "Phone unreachable", "Refused at door", "Parcel damaged", "Other"];

  /* ---------- riders ---------- */
  var RNAMES = ["Ahmed Raza", "Bilal Hussain", "Usman Tariq", "Hamza Ali", "Faisal Mehmood", "Imran Shah", "Saad Iqbal", "Zeeshan Haider", "Kamran Akhtar", "Adnan Butt", "Waqas Ahmad", "Talha Mahmood", "Danish Rauf", "Naveed Anjum", "Rizwan Qureshi", "Shahid Nawaz", "Arslan Javed", "Umair Sheikh", "Fahad Malik", "Junaid Bashir", "Haris Niazi", "Salman Dar", "Taimoor Gill", "Owais Chaudhry"];
  var baseRiders = (function () {
    var r = rng(4242), out = [];
    RNAMES.forEach(function (n, i) {
      var z = ZONES[i % ZONES.length].id;
      out.push({
        id: "R-" + (101 + i), name: n, phone: "03" + between(r, 0, 4) + between(r, 0, 9) + " " + between(r, 1000000, 9999999),
        vehicle: wpick(r, ["Motorbike", "Van", "Bicycle"], [75, 15, 10]), zone: z,
        status: wpick(r, ["route", "idle", "break", "offline"], [58, 22, 8, 12]), rating: Math.round((4.2 + r() * 0.75) * 10) / 10, joined: 2021 + Math.floor(r() * 5)
      });
    });
    return out;
  })();

  /* ---------- deliveries for the working day ---------- */
  var CUST = ["Ayesha K.", "Hira S.", "Sana M.", "Zainab A.", "Maryam F.", "Fatima R.", "Noor H.", "Mahnoor T.", "Laiba Q.", "Iqra B.", "Omar S.", "Hassan J.", "Ali R.", "Daniyal K.", "Mustafa B.", "Abdullah N.", "Yusuf M.", "Shayan A.", "Rameen D.", "Areeba L.", "Kiran W.", "Bushra E.", "Taha P.", "Moiz G."];
  var STREETS = ["Block A", "Block B", "Block C", "Block D", "Phase 2", "Phase 5", "Sector F", "Main Boulevard", "Canal Road", "Street 14"];
  var base = (function () {
    var r = rng(9001), out = [], N = 248, i;
    var zw = ZONES.map(function (z) { return z.demand; }), zid = ZONES.map(function (z) { return z.id; });
    for (i = 0; i < N; i++) {
      var created = between(r, 8 * 60, NOW - 4);
      var express = r() < 0.28, promised = created + (express ? 60 : 150);
      var age = NOW - created, status, deliveredAt = null, failReason = null;
      var wt = age > 180 ? [0, 0, 0, 3, 91, 6] : age > 60 ? [0, 6, 22, 14, 53, 5] : [44, 22, 28, 0, 6, 0];
      status = wpick(r, ["queued", "picked", "transit", "delayed", "delivered", "failed"], wt);
      if (status === "delivered") deliveredAt = created + between(r, 26, express ? 72 : 112);
      if (status === "delivered" && deliveredAt > NOW) { deliveredAt = NOW - between(r, 1, 6); }
      if (status === "failed") failReason = wpick(r, DSP.FAIL_REASONS, [36, 22, 16, 14, 5, 7]);
      if (status === "transit" && promised < NOW) status = "delayed";
      var zone = wpick(r, zid, zw);
      out.push({
        id: "DSP-" + (48200 + i), customer: pick(r, CUST), phone: "03" + between(r, 0, 4) + "• ••• " + between(r, 1000, 9999),
        zone: zone, address: "House " + between(r, 1, 240) + ", " + pick(r, STREETS) + ", " + DSP.zone(zone).name,
        pri: express ? "Express" : "Standard", size: wpick(r, ["Small", "Medium", "Large"], [52, 35, 13]),
        cod: r() < 0.6 ? Math.round(between(r, 700, 14000) / 50) * 50 : 0,
        created: created, promised: promised, deliveredAt: deliveredAt, status: status, failReason: failReason, _r: r()
      });
    }
    out.sort(function (a, b) { return b.created - a.created; });
    return out;
  })();
  DSP._base = base;

  /* assign riders: anyone working in the zone first, then anyone */
  (function () {
    var r = rng(77), workers = baseRiders.filter(function (x) { return x.status !== "offline"; });
    base.forEach(function (d) {
      if (d.status === "queued" && d._r < 0.7) { d.rider = null; return; }
      var local = workers.filter(function (w) { return w.zone === d.zone; });
      d.rider = (local.length && r() < 0.8 ? pick(r, local) : pick(r, workers)).id;
    });
  })();

  /* ---------- changes made in the console ---------- */
  function readOv() { try { var o = JSON.parse(localStorage.getItem(OKEY)); if (o && typeof o === "object") return { d: o.d || {}, r: o.r || {}, extra: o.extra || [] }; } catch (e) {} return { d: {}, r: {}, extra: [] }; }
  function writeOv(o) { try { localStorage.setItem(OKEY, JSON.stringify(o)); } catch (e) {} document.dispatchEvent(new CustomEvent("dsp:change")); }
  DSP.resetChanges = function () { try { localStorage.removeItem(OKEY); } catch (e) {} document.dispatchEvent(new CustomEvent("dsp:change")); };
  DSP.hasChanges = function () { var o = readOv(); return Object.keys(o.d).length + Object.keys(o.r).length + o.extra.length > 0; };

  DSP.riders = function () {
    var o = readOv();
    return baseRiders.concat(o.extra).map(function (x) { var c = o.r[x.id]; return c ? Object.assign({}, x, c) : x; });
  };
  DSP.rider = function (id) { return DSP.riders().filter(function (x) { return x.id === id; })[0] || null; };
  DSP.deliveries = function () {
    var o = readOv();
    return base.map(function (d) {
      var c = o.d[d.id]; if (!c) return d;
      var m = Object.assign({}, d, { rider: c.rider !== undefined ? c.rider : d.rider, status: c.status || d.status, failReason: c.failReason || d.failReason, extraEvents: c.events || [] });
      if (c.status === "delivered" && !d.deliveredAt) m.deliveredAt = NOW;
      return m;
    });
  };
  DSP.delivery = function (id) { return DSP.deliveries().filter(function (x) { return x.id === id; })[0] || null; };
  function patchD(ids, fn) {
    var o = readOv(); ids.forEach(function (id) { var c = o.d[id] || (o.d[id] = { events: [] }); fn(c, id); }); writeOv(o);
  }
  DSP.assign = function (ids, riderId) {
    var rd = DSP.rider(riderId);
    patchD(ids, function (c) { c.rider = riderId; c.events.push({ t: NOW, text: "Assigned to " + (rd ? rd.name : riderId) }); });
  };
  DSP.markDelivered = function (id) { patchD([id], function (c) { c.status = "delivered"; c.events.push({ t: NOW, text: "Marked as delivered by dispatcher" }); }); };
  DSP.markFailed = function (id, reason) { patchD([id], function (c) { c.status = "failed"; c.failReason = reason; c.events.push({ t: NOW, text: "Marked as failed: " + reason }); }); };
  DSP.setRider = function (id, patch) { var o = readOv(); o.r[id] = Object.assign(o.r[id] || {}, patch); writeOv(o); };
  DSP.addRider = function (rd) { var o = readOv(); var n = 101 + baseRiders.length + o.extra.length; o.extra.push(Object.assign({ id: "R-" + n, rating: 0, joined: new Date().getFullYear() }, rd)); writeOv(o); return "R-" + n; };

  /* ---------- derived numbers ---------- */
  DSP.fmtTime = function (m) { m = Math.round(m); var h = Math.floor(m / 60) % 24, mm = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; };
  DSP.money = function (n) { return "Rs " + Math.round(n).toLocaleString("en-US"); };
  DSP.events = function (d) {
    var r = rng(parseInt(d.id.slice(4), 10)), ev = [{ t: d.created, text: "Order received" }], t = d.created;
    var has = { queued: 1, picked: 2, transit: 3, delayed: 3, delivered: 4, failed: 3 }[d.status];
    if (d.rider) { t += between(r, 3, 9); ev.push({ t: t, text: "Assigned to " + ((DSP.rider(d.rider) || {}).name || d.rider) }); }
    if (has >= 2) { t += between(r, 8, 20); ev.push({ t: t, text: "Picked up from the sender" }); }
    if (has >= 3) { t += between(r, 4, 12); ev.push({ t: t, text: "Out for delivery" }); }
    if (d.status === "delivered") ev.push({ t: d.deliveredAt, text: "Delivered to " + d.customer });
    if (d.status === "failed") ev.push({ t: Math.min(NOW - 2, t + between(r, 15, 50)), text: "Delivery failed: " + (d.failReason || "Other") });
    if (d.status === "delayed") ev.push({ t: d.promised, text: "Promised time passed" });
    (d.extraEvents || []).forEach(function (e) { ev.push(e); });
    return ev.sort(function (a, b) { return a.t - b.t; });
  };
  DSP.kpis = function () {
    var ds = DSP.deliveries(), n = ds.length, del = ds.filter(function (d) { return d.status === "delivered"; });
    var ontime = del.filter(function (d) { return d.deliveredAt <= d.promised; }).length;
    var rs = DSP.riders();
    return {
      total: n, delivered: del.length, ontimePct: del.length ? ontime / del.length * 100 : 0,
      avgMin: del.length ? del.reduce(function (a, d) { return a + (d.deliveredAt - d.created); }, 0) / del.length : 0,
      failed: ds.filter(function (d) { return d.status === "failed"; }).length,
      delayed: ds.filter(function (d) { return d.status === "delayed"; }).length,
      queued: ds.filter(function (d) { return d.status === "queued"; }).length,
      unassigned: ds.filter(function (d) { return !d.rider && d.status !== "delivered" && d.status !== "failed"; }).length,
      active: rs.filter(function (x) { return x.status === "route" || x.status === "idle"; }).length, riders: rs.length
    };
  };
  /* "Same time yesterday" is also sample data, generated once. */
  DSP.yesterday = function () { var r = rng(31337); return { total: 231, ontimePct: 93.1, avgMin: 68, failed: 12, active: 20 + Math.floor(r() * 2) }; };
  DSP.hourly = function () {
    var out = [], h; for (h = 8; h <= 15; h++) out.push({ hour: h, label: (h < 10 ? "0" : "") + h + ":00", value: 0 });
    DSP.deliveries().forEach(function (d) { var h = Math.floor(d.created / 60); if (out[h - 8]) out[h - 8].value++; });
    return out;
  };
  DSP.halfHours = function () {
    var out = [], i; for (i = 0; i < 12; i++) out.push(0);
    DSP.deliveries().forEach(function (d) { var k = Math.floor((NOW - d.created) / 30); if (k >= 0 && k < 12) out[11 - k]++; });
    return out;
  };
  DSP.byZone = function () {
    var ds = DSP.deliveries(), rs = DSP.riders();
    return ZONES.map(function (z) {
      var zd = ds.filter(function (d) { return d.zone === z.id; }), open = zd.filter(function (d) { return d.status !== "delivered" && d.status !== "failed"; });
      var del = zd.filter(function (d) { return d.status === "delivered"; });
      var late = zd.filter(function (d) { return d.status === "delayed" || (d.status === "delivered" && d.deliveredAt > d.promised); }).length;
      var work = rs.filter(function (x) { return x.zone === z.id && (x.status === "route" || x.status === "idle"); }).length;
      return { zone: z, total: zd.length, open: open.length, delivered: del.length, late: late, latePct: zd.length ? late / zd.length * 100 : 0, riders: work, avgMin: del.length ? del.reduce(function (a, d) { return a + (d.deliveredAt - d.created); }, 0) / del.length : 0, ratio: work ? open.length / work : open.length };
    });
  };
  DSP.riderStats = function (id) {
    var ds = DSP.deliveries().filter(function (d) { return d.rider === id; }), del = ds.filter(function (d) { return d.status === "delivered"; });
    return { today: ds.length, delivered: del.length, open: ds.filter(function (d) { return d.status !== "delivered" && d.status !== "failed"; }).length, ontime: del.length ? Math.round(del.filter(function (d) { return d.deliveredAt <= d.promised; }).length / del.length * 100) : null };
  };
  DSP.week = function (id) { var r = rng(parseInt(id.slice(2), 10) * 13), out = [], i; for (i = 0; i < 7; i++) out.push(between(r, 6, 19)); return out; };

  /* ---------- history for reports (the last 30 days, ending today) ---------- */
  DSP.history = function (days) {
    var out = [], today = new Date(); today.setHours(0, 0, 0, 0);
    for (var i = days - 1; i >= 0; i--) {
      var d = new Date(today.getTime() - i * 86400000), idx = Math.floor(d.getTime() / 86400000), r = rng(idx * 7 + 3), dow = d.getDay();
      var vol = Math.round(236 + (dow === 5 ? -34 : dow === 0 ? -22 : dow === 6 ? 14 : 0) + Math.sin(idx / 3.1) * 14 + (r() - .5) * 30);
      var ot = Math.round((91.5 + Math.sin(idx / 4.4) * 2.2 + (r() - .5) * 3.2) * 10) / 10;
      out.push({ date: d, label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), volume: vol, onTime: Math.min(98, ot), avgMin: Math.round(62 + Math.cos(idx / 5) * 4 + (r() - .5) * 5), failedPct: Math.round((4.1 + (r() - .5) * 1.8) * 10) / 10 });
    }
    return out;
  };
  DSP.zoneAvg = function () { var r = rng(555); return ZONES.map(function (z) { return { label: z.name, value: Math.round(46 + z.demand * 6 + (z.id === "bahria" || z.id === "shahdara" ? 16 : 0) + r() * 10) }; }); };
  DSP.failureMix = function (days) {
    var w = [38, 22, 16, 14, 4, 6], total = days * 10;
    return DSP.FAIL_REASONS.map(function (l, i) { return { label: l, value: Math.round(total * w[i] / 100 * 2.1) }; });
  };
})();
