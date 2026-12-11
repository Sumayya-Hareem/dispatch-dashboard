(function () {
  "use strict";
  var DSP = window.DSP, $ = DSP.$, C = DSP.charts, esc = DSP.esc;

  function delta(cur, prev, goodWhenUp, unit, digits) {
    var diff = cur - prev, up = diff >= 0, good = goodWhenUp ? up : !up;
    if (Math.abs(diff) < 0.05) return '<span>No change vs yesterday</span>';
    var txt = (up ? "+" : "−") + Math.abs(diff).toFixed(digits == null ? 0 : digits) + (unit || "");
    return '<span class="' + (up ? "up" : "dn") + "-" + (good ? "good" : "bad") + '">' + DSP.icon(up ? "up" : "down", "ic") + txt + '</span> <span>vs yesterday</span>';
  }

  function stats() {
    var k = DSP.kpis(), y = DSP.yesterday(), hh = DSP.halfHours(), box = $("#stats");
    var tiles = [
      { l: "Deliveries today", v: k.total, d: delta(k.total, y.total, true), spark: hh },
      { l: "On-time rate", v: k.ontimePct.toFixed(1) + "%", d: delta(k.ontimePct, y.ontimePct, true, " pts", 1) },
      { l: "Average delivery time", v: Math.round(k.avgMin) + " min", d: delta(k.avgMin, y.avgMin, false, " min") },
      { l: "Failed deliveries", v: k.failed, d: delta(k.failed, y.failed, false) },
      { l: "Riders working", v: k.active + " of " + k.riders, d: delta(k.active, y.active, true) }
    ];
    box.innerHTML = tiles.map(function (t) { return '<div class="stat"><div class="l">' + t.l + '</div><div class="v num">' + t.v + '</div><div class="d">' + t.d + "</div>" + (t.spark ? C.spark(t.spark, 160, 30) : "") + "</div>"; }).join("");
  }

  var hourly, late;
  function charts() {
    var h = DSP.hourly();
    hourly = C.bars($("#c-hourly"), { title: "Orders received per hour today", labels: h.map(function (x) { return x.label; }), values: h.map(function (x) { return x.value; }), unit: "Orders", partialLast: true, h: 250 });
    if (!$("#p-hourly .viewtoggle")) C.withTable($("#p-hourly"), $("#c-hourly"), C.table(["Hour", "Orders"], h.map(function (x) { return [x.label + (x.hour === 15 ? " (to 15:20)" : ""), x.value]; })));
    var ds = DSP.deliveries(), counts = {}; ds.forEach(function (d) { counts[d.status] = (counts[d.status] || 0) + 1; });
    var colors = { delivered: "var(--good)", transit: "var(--accent)", picked: "var(--seq2)", queued: "var(--neutral)", delayed: "var(--warn)", failed: "var(--crit)" };
    $("#status-sub").textContent = ds.length + " orders since 08:00";
    C.stack($("#c-status"), { title: "Deliveries by status", segments: ["delivered", "transit", "picked", "queued", "delayed", "failed"].map(function (k) { return { label: DSP.STATUS[k].label, value: counts[k] || 0, color: colors[k], html: DSP.stHtml(k) }; }) });
    var open = ds.filter(function (d) { return d.status !== "delivered" && d.status !== "failed"; }), k = DSP.kpis();
    $("#open-kv").innerHTML = "<dt>Open orders</dt><dd class=\"num\">" + open.length + "</dd><dt>Waiting for a rider</dt><dd class=\"num\">" + k.unassigned + "</dd><dt>Express orders open</dt><dd class=\"num\">" + open.filter(function (d) { return d.pri === 'Express'; }).length + "</dd><dt>Cash to collect on open orders</dt><dd class=\"num\">" + DSP.money(open.reduce(function (a, d) { return a + d.cod; }, 0)) + "</dd>";
    var z = DSP.byZone().sort(function (a, b) { return b.latePct - a.latePct; });
    late = C.hbars($("#c-late"), { title: "Late share by zone", rows: z.map(function (x) { return { label: x.zone.name, value: Math.round(x.latePct * 10) / 10, note: x.late + " of " + x.total + " orders" }; }), fmt: function (v) { return v.toFixed(1) + "%"; }, unit: "Late share", color: "var(--s1)" });
    var tb = $("#p-late .datatable-wrap"); if (tb) tb.remove();
    if (!$("#p-late .viewtoggle")) C.withTable($("#p-late"), $("#c-late"), C.table(["Zone", "Late orders", "Orders", "Late share"], z.map(function (x) { return [x.zone.name, x.late, x.total, x.latePct.toFixed(1) + "%"]; })));
  }

  function attention() {
    var ds = DSP.deliveries().filter(function (d) { return d.status === "delayed" || (!d.rider && d.status === "queued"); });
    ds.sort(function (a, b) { return (a.status === "delayed" ? 0 : 1) - (b.status === "delayed" ? 0 : 1) || a.promised - b.promised; });
    var rows = ds.filter(function (d) { return d.status === "delayed"; }).slice(0, 4).concat(ds.filter(function (d) { return d.status !== "delayed"; }).slice(0, 3)), t = $("#att");
    t.innerHTML = '<caption class="sr">Deliveries that need attention</caption><thead><tr><th scope="col">Order</th><th scope="col">Zone</th><th scope="col">Status</th><th scope="col" class="r">Promised</th></tr></thead><tbody>' +
      rows.map(function (d) { return '<tr><td><a class="rowbtn" href="deliveries.html?open=' + d.id + '">' + d.id + '</a></td><td>' + esc(DSP.zone(d.zone).name) + "</td><td>" + (d.status === "delayed" ? DSP.stHtml("delayed") : DSP.stHtml("queued") + ' <span class="muted">no rider</span>') + '</td><td class="r num">' + DSP.fmtTime(d.promised) + "</td></tr>"; }).join("") + "</tbody>";
    if (!rows.length) t.innerHTML = '<tbody><tr><td><div class="empty"><h3>Nothing needs attention</h3>No delayed deliveries and every open order has a rider.</div></td></tr></tbody>';
  }

  function render() { stats(); charts(); attention(); }
  render();
  document.addEventListener("dsp:change", function () { stats(); attention(); });
  var foot = document.createElement("p"); foot.className = "foot-line";
  foot.textContent = "Dispatch is a portfolio project. The deliveries, riders and zones shown are generated sample data for a made-up courier company; nothing is real and no orders are taken.";
  $("#main").appendChild(foot);
})();
