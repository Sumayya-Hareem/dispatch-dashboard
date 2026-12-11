(function () {
  "use strict";
  var DSP = window.DSP, $ = DSP.$, $$ = DSP.$$, esc = DSP.esc;
  var st = { q: "", status: "", veh: "", zone: "", sort: "name", dir: 1 };
  DSP.zones.forEach(function (z) { ["#zone", "#f-zone"].forEach(function (s) { var o = document.createElement("option"); o.value = z.id; o.textContent = z.name; $(s).appendChild(o); }); });

  function rows() {
    var list = DSP.riders().map(function (r) { var s = DSP.riderStats(r.id); return Object.assign({}, r, { delivered: s.delivered, open: s.open, ontime: s.ontime == null ? -1 : s.ontime }); });
    list = list.filter(function (r) {
      return (!st.status || r.status === st.status) && (!st.veh || r.vehicle === st.veh) && (!st.zone || r.zone === st.zone) && (!st.q || (r.name + " " + r.id + " " + r.phone).toLowerCase().indexOf(st.q) >= 0);
    });
    var k = st.sort, d = st.dir; list.sort(function (a, b) { var x = k === "zone" ? DSP.zone(a.zone).name : a[k], y = k === "zone" ? DSP.zone(b.zone).name : b[k]; return (x < y ? -1 : x > y ? 1 : 0) * d || a.name.localeCompare(b.name); });
    return list;
  }
  function chips() {
    var all = DSP.riders(), c = {}; all.forEach(function (r) { c[r.status] = (c[r.status] || 0) + 1; });
    $("#chips").innerHTML = [["", "All", all.length]].concat(["route", "idle", "break", "offline"].map(function (k) { return [k, DSP.RSTATUS[k].label, c[k] || 0]; })).map(function (x) { return '<button type="button" class="fchip" data-s="' + x[0] + '" aria-pressed="' + (st.status === x[0]) + '">' + x[1] + ' <span class="num muted">' + x[2] + "</span></button>"; }).join("");
  }
  function draw() {
    chips(); var list = rows();
    $("#rows").innerHTML = list.map(function (r) {
      return '<tr><td><button class="rowbtn" type="button" data-id="' + r.id + '" style="font-family:inherit;font-size:.92rem">' + esc(r.name) + '</button> <span class="muted mono">' + r.id + "</span></td><td>" + DSP.rstHtml(r.status) + "</td><td>" + r.vehicle + "</td><td>" + esc(DSP.zone(r.zone).name) + '</td><td class="r num">' + r.delivered + '</td><td class="r num">' + r.open + '</td><td class="r num">' + (r.ontime < 0 ? '<span class="muted">None yet</span>' : r.ontime + "%") + '</td><td class="r num">' + (r.rating ? r.rating.toFixed(1) : '<span class="muted">New</span>') + "</td></tr>";
    }).join("");
    $("#none").hidden = list.length > 0; $("#tbl").hidden = !list.length;
    $("#count").textContent = list.length + " of " + DSP.riders().length + " riders shown";
    $$("#tbl thead th").forEach(function (th) { var b = th.querySelector("[data-k]"); if (!b) return; th.setAttribute("aria-sort", b.dataset.k === st.sort ? (st.dir > 0 ? "ascending" : "descending") : "none"); b.innerHTML = b.textContent.replace(/\s*[▲▼]$/, "") + (b.dataset.k === st.sort ? ' <span aria-hidden="true">' + (st.dir > 0 ? "▲" : "▼") + "</span>" : ""); });
  }
  $("#chips").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; st.status = b.dataset.s; draw(); });
  $("#q").addEventListener("input", function () { st.q = this.value.trim().toLowerCase(); draw(); });
  $("#veh").addEventListener("change", function () { st.veh = this.value; draw(); });
  $("#zone").addEventListener("change", function () { st.zone = this.value; draw(); });
  $$("#tbl thead [data-k]").forEach(function (b) { b.addEventListener("click", function () { var k = b.dataset.k; if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = /delivered|open|ontime|rating/.test(k) ? -1 : 1; } draw(); }); });

  /* rider drawer */
  var openId = null;
  function openDrawer(id) {
    var r = DSP.rider(id); if (!r) return; openId = id;
    var s = DSP.riderStats(id), open = DSP.deliveries().filter(function (d) { return d.rider === id && d.status !== "delivered" && d.status !== "failed"; });
    var body = '<p style="margin-bottom:12px">' + DSP.rstHtml(r.status) + "</p>" +
      '<dl class="kv"><dt>Phone</dt><dd class="mono">' + esc(r.phone) + "</dd><dt>Vehicle</dt><dd>" + r.vehicle + "</dd><dt>Home zone</dt><dd>" + esc(DSP.zone(r.zone).name) + "</dd><dt>Joined</dt><dd>" + r.joined + "</dd><dt>Rating</dt><dd>" + (r.rating ? r.rating.toFixed(1) + " out of 5" : "No ratings yet") + "</dd><dt>Delivered today</dt><dd>" + s.delivered + "</dd><dt>On-time today</dt><dd>" + (s.ontime == null ? "No deliveries yet" : s.ontime + "%") + "</dd></dl>" +
      '<h3 style="font-size:.95rem;margin-bottom:4px">Deliveries, last 7 days</h3><div id="wk" style="min-height:150px"></div>' +
      '<h3 style="font-size:.95rem;margin:16px 0 4px">Open orders (' + open.length + ")</h3>" + (open.length ? '<ul class="minilist">' + open.slice(0, 6).map(function (d) { return '<li><a class="rowbtn" href="deliveries.html?open=' + d.id + '">' + d.id + "</a>" + DSP.stHtml(d.status) + "</li>"; }).join("") + "</ul>" : '<p class="muted">No open orders.</p>') +
      '<div class="field" style="margin-top:18px"><label for="d-status">Status</label><select id="d-status">' + ["route", "idle", "break", "offline"].map(function (k) { return '<option value="' + k + '"' + (r.status === k ? " selected" : "") + ">" + DSP.RSTATUS[k].label + "</option>"; }).join("") + '</select></div><div class="field"><label for="d-zone">Home zone</label><select id="d-zone">' + DSP.zones.map(function (z) { return '<option value="' + z.id + '"' + (r.zone === z.id ? " selected" : "") + ">" + z.name + "</option>"; }).join("") + "</select></div>";
    var el = DSP.drawer.open(esc(r.name) + ' <span class="muted mono" style="font-size:.8rem;font-weight:400">' + r.id + "</span>", body, '<button class="btn" type="button" id="d-save">Save changes</button>');
    var days = [], i, w = DSP.week(id); for (i = 6; i >= 0; i--) days.push(new Date(Date.now() - i * 86400000).toLocaleDateString("en-GB", { weekday: "short" }));
    DSP.charts.bars($("#wk", el), { title: r.name + " deliveries per day, last 7 days", labels: days, values: w, unit: "Deliveries", h: 160 });
    $("#d-save", el).addEventListener("click", function () { DSP.setRider(id, { status: $("#d-status", el).value, zone: $("#d-zone", el).value }); DSP.toast("Saved changes for " + r.name); });
  }
  $("#rows").addEventListener("click", function (e) { var b = e.target.closest("[data-id]"); if (b) openDrawer(b.dataset.id); });
  document.addEventListener("dsp:change", function () { draw(); if (openId && DSP.drawer.el() && DSP.drawer.el().classList.contains("on")) openDrawer(openId); });
  document.addEventListener("dsp:drawerclose", function () { openId = null; });

  /* add rider */
  var dlg = $("#adddlg"), f = $("#addf");
  $("#add").addEventListener("click", function () { f.reset(); $$(".field", f).forEach(function (g) { g.classList.remove("bad"); }); DSP.openDialog(dlg); $("#f-name").focus(); });
  $("#add-x").addEventListener("click", function () { DSP.closeDialog(dlg); });
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#f-name").value.trim(), ph = $("#f-phone").value.trim();
    var okN = name.split(/\s+/).length >= 2 && name.length >= 5, okP = /^(03\d{2}|\+?923\d{2})[\s-]?\d{7}$/.test(ph);
    $("#g-name").classList.toggle("bad", !okN); $("#g-phone").classList.toggle("bad", !okP);
    if (!okN) return $("#f-name").focus(); if (!okP) return $("#f-phone").focus();
    var digits = ph.replace(/\D/g, "").replace(/^92/, "0"); digits = digits.slice(0, 4) + " " + digits.slice(4);
    var id = DSP.addRider({ name: name, phone: digits, vehicle: $("#f-veh").value, zone: $("#f-zone").value, status: "idle" });
    DSP.closeDialog(dlg); DSP.toast(name + " added as " + id);
  });
  ["f-name", "f-phone"].forEach(function (id) { $("#" + id).addEventListener("input", function () { this.closest(".field").classList.remove("bad"); }); });

  draw();
  var foot = document.createElement("p"); foot.className = "foot-line"; foot.textContent = "Dispatch is a portfolio project. Riders are made-up sample data; changes stay in this browser only."; $("#main").appendChild(foot);
})();
