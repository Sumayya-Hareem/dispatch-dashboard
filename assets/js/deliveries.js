(function () {
  "use strict";
  var DSP = window.DSP, $ = DSP.$, $$ = DSP.$$, esc = DSP.esc, PER = 15;
  var st = { q: "", status: "", zone: "", pri: "", unas: false, sort: "created", dir: -1, page: 1, sel: {} };
  var q = new URLSearchParams(location.search);
  if (q.get("status") && DSP.STATUS[q.get("status")]) st.status = q.get("status");

  /* controls */
  DSP.zones.forEach(function (z) { var o = document.createElement("option"); o.value = z.id; o.textContent = z.name; $("#zone").appendChild(o); });
  function chips() {
    var counts = {}, all = DSP.deliveries(); all.forEach(function (d) { counts[d.status] = (counts[d.status] || 0) + 1; });
    var items = [["", "All", all.length]].concat(["queued", "picked", "transit", "delayed", "delivered", "failed"].map(function (k) { return [k, DSP.STATUS[k].label, counts[k] || 0]; }));
    $("#chips").innerHTML = items.map(function (c) { return '<button type="button" class="fchip" data-s="' + c[0] + '" aria-pressed="' + (st.status === c[0]) + '">' + c[1] + ' <span class="num muted">' + c[2] + "</span></button>"; }).join("");
  }
  $("#chips").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; st.status = b.dataset.s; st.page = 1; draw(); });
  $("#q").addEventListener("input", function () { st.q = this.value.trim().toLowerCase(); st.page = 1; draw(); });
  $("#zone").addEventListener("change", function () { st.zone = this.value; st.page = 1; draw(); });
  $("#pri").addEventListener("change", function () { st.pri = this.value; st.page = 1; draw(); });
  $("#unas").addEventListener("change", function () { st.unas = this.checked; st.page = 1; draw(); });
  $("#clear").addEventListener("click", function () { st = Object.assign(st, { q: "", status: "", zone: "", pri: "", unas: false, page: 1 }); $("#q").value = ""; $("#zone").value = ""; $("#pri").value = ""; $("#unas").checked = false; draw(); });
  $("#prev").addEventListener("click", function () { st.page--; draw(); });
  $("#next").addEventListener("click", function () { st.page++; draw(); });
  $$("#tbl thead [data-k]").forEach(function (b) { b.addEventListener("click", function () { var k = b.dataset.k; if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = k === "created" || k === "promised" ? -1 : 1; } st.page = 1; draw(); }); });

  var riderName = function (id) { var r = id && DSP.rider(id); return r ? r.name : ""; };
  function filtered() {
    var rows = DSP.deliveries().filter(function (d) {
      if (st.status && d.status !== st.status) return false;
      if (st.zone && d.zone !== st.zone) return false;
      if (st.pri && d.pri !== st.pri) return false;
      if (st.unas && d.rider) return false;
      if (st.q && (d.id + " " + d.customer + " " + d.address + " " + riderName(d.rider)).toLowerCase().indexOf(st.q) < 0) return false;
      return true;
    });
    var k = st.sort, dir = st.dir, val = function (d) { return k === "rider" ? riderName(d.rider) || "~" : k === "zone" ? DSP.zone(d.zone).name : k === "status" ? DSP.STATUS_ORDER.indexOf(d.status) : d[k]; };
    rows.sort(function (a, b) { var x = val(a), y = val(b); return (x < y ? -1 : x > y ? 1 : 0) * dir || (b.created - a.created); });
    return rows;
  }

  function draw() {
    chips();
    var rows = filtered(), pages = Math.max(1, Math.ceil(rows.length / PER)); st.page = Math.min(Math.max(1, st.page), pages);
    var slice = rows.slice((st.page - 1) * PER, st.page * PER);
    $("#rows").innerHTML = slice.map(function (d) {
      var r = riderName(d.rider), late = d.status === "delivered" && d.deliveredAt > d.promised;
      return '<tr data-id="' + d.id + '"' + (st.sel[d.id] ? ' class="sel"' : "") + '><td><input type="checkbox" class="cb" data-id="' + d.id + '" aria-label="Select ' + d.id + '"' + (st.sel[d.id] ? " checked" : "") + '></td>' +
        '<td><button type="button" class="rowbtn" data-open="' + d.id + '">' + d.id + "</button></td><td>" + esc(d.customer) + "</td><td>" + esc(DSP.zone(d.zone).name) + '</td><td><span class="pri' + (d.pri === "Express" ? " ex" : "") + '">' + d.pri + "</span></td><td>" + DSP.stHtml(d.status) + (late ? ' <span class="muted" title="Delivered after the promised time">late</span>' : "") + "</td><td>" + (r ? esc(r) : '<span class="muted">No rider</span>') + '</td><td class="r num">' + DSP.fmtTime(d.promised) + '</td><td class="r num">' + DSP.fmtTime(d.created) + "</td></tr>";
    }).join("");
    $("#none").hidden = rows.length > 0; $("#tbl").hidden = rows.length === 0;
    $("#count").textContent = rows.length ? "Showing " + ((st.page - 1) * PER + 1) + " to " + Math.min(st.page * PER, rows.length) + " of " + rows.length + " deliveries" : "0 deliveries";
    $("#pg").textContent = "Page " + st.page + " of " + pages; $("#prev").disabled = st.page <= 1; $("#next").disabled = st.page >= pages;
    $$("#tbl thead th").forEach(function (th) { var b = th.querySelector("[data-k]"); if (b) th.setAttribute("aria-sort", b.dataset.k === st.sort ? (st.dir > 0 ? "ascending" : "descending") : "none"); });
    $$("#tbl thead [data-k]").forEach(function (b) { b.innerHTML = b.textContent.replace(/\s*[▲▼]$/, "") + (b.dataset.k === st.sort ? ' <span aria-hidden="true">' + (st.dir > 0 ? "▲" : "▼") + "</span>" : ""); });
    var onPage = slice.length && slice.every(function (d) { return st.sel[d.id]; }); $("#all").checked = !!onPage;
    var n = Object.keys(st.sel).length; $("#bulk").hidden = !n; $("#bulk-n").textContent = n + (n === 1 ? " delivery selected" : " deliveries selected");
  }

  $("#rows").addEventListener("click", function (e) { var b = e.target.closest("[data-open]"); if (b) return openDrawer(b.dataset.open); });
  $("#rows").addEventListener("change", function (e) { var c = e.target.closest("input.cb"); if (!c) return; if (c.checked) st.sel[c.dataset.id] = 1; else delete st.sel[c.dataset.id]; draw(); });
  $("#all").addEventListener("change", function () { var on = this.checked; $$("#rows input.cb").forEach(function (c) { if (on) st.sel[c.dataset.id] = 1; else delete st.sel[c.dataset.id]; }); draw(); });
  $("#bulk-clear").addEventListener("click", function () { st.sel = {}; draw(); });

  function riderOptions(sel) {
    return DSP.riders().filter(function (r) { return r.status !== "offline"; }).sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (r) { return '<option value="' + r.id + '"' + (r.id === sel ? " selected" : "") + ">" + esc(r.name) + " (" + esc(DSP.zone(r.zone).name) + ", " + DSP.RSTATUS[r.status].label.toLowerCase() + ")</option>"; }).join("");
  }
  $("#bulk-rider").innerHTML = '<option value="">Choose a rider</option>' + riderOptions();
  $("#bulk-go").addEventListener("click", function () {
    var rid = $("#bulk-rider").value; if (!rid) { DSP.toast("Choose a rider first"); return $("#bulk-rider").focus(); }
    var ids = Object.keys(st.sel); st.sel = {}; DSP.assign(ids, rid); DSP.toast(ids.length + (ids.length === 1 ? " delivery" : " deliveries") + " assigned to " + riderName(rid));
  });

  /* detail drawer */
  var openId = null;
  function openDrawer(id) {
    var d = DSP.delivery(id); if (!d) return; openId = id;
    var r = d.rider && DSP.rider(d.rider), openOrder = d.status !== "delivered" && d.status !== "failed";
    var body = '<p style="margin-bottom:14px">' + DSP.stHtml(d.status) + ' <span class="pri' + (d.pri === "Express" ? " ex" : "") + '" style="margin-left:6px">' + d.pri + "</span></p>" +
      '<dl class="kv"><dt>Customer</dt><dd>' + esc(d.customer) + '</dd><dt>Phone</dt><dd class="mono">' + esc(d.phone) + "</dd><dt>Address</dt><dd>" + esc(d.address) + "</dd><dt>Parcel</dt><dd>" + d.size + "</dd><dt>Cash on delivery</dt><dd>" + (d.cod ? DSP.money(d.cod) : "Prepaid") + "</dd><dt>Placed</dt><dd>" + DSP.fmtTime(d.created) + "</dd><dt>Promised by</dt><dd>" + DSP.fmtTime(d.promised) + "</dd><dt>Rider</dt><dd>" + (r ? esc(r.name) + ' <span class="muted">' + esc(r.id) + "</span>" : '<span class="muted">Not assigned yet</span>') + "</dd>" + (d.status === "failed" ? "<dt>Reason</dt><dd>" + esc(d.failReason || "Other") + "</dd>" : "") + "</dl>" +
      '<h3 style="font-size:.95rem;margin-bottom:10px">Timeline</h3><ol class="tl">' + DSP.events(d).map(function (e) { return "<li><time>" + DSP.fmtTime(e.t) + "</time>" + esc(e.text) + "</li>"; }).join("") + (openOrder ? '<li class="pending"><time>Next</time>' + (d.rider ? "Delivery to customer" : "Waiting for a rider") + "</li>" : "") + "</ol>";
    if (openOrder) body += '<div class="field" style="margin-top:14px"><label for="dr-rider">' + (d.rider ? "Reassign to another rider" : "Assign a rider") + '</label><select id="dr-rider"><option value="">Choose a rider</option>' + riderOptions(d.rider) + '</select></div><button class="btn sm" type="button" id="dr-assign">' + (d.rider ? "Reassign" : "Assign rider") + "</button>";
    var foot = openOrder ? '<button class="btn" type="button" id="dr-done">Mark delivered</button><button class="btn danger" type="button" id="dr-fail">Mark failed</button>' : "";
    var el = DSP.drawer.open('<span class="mono">' + d.id + "</span>", body, foot);
    if (openOrder) {
      $("#dr-assign", el).addEventListener("click", function () { var v = $("#dr-rider", el).value; if (!v) { DSP.toast("Choose a rider first"); return $("#dr-rider", el).focus(); } DSP.assign([id], v); DSP.toast(id + " assigned to " + riderName(v)); });
      $("#dr-done", el).addEventListener("click", function () { DSP.markDelivered(id); DSP.toast(id + " marked as delivered"); });
      $("#dr-fail", el).addEventListener("click", function () { openFail(id); });
    }
    if (history.replaceState) history.replaceState(null, "", "?open=" + id);
  }
  var dlg = document.createElement("dialog"); dlg.className = "dlg"; dlg.setAttribute("aria-labelledby", "fail-t");
  dlg.innerHTML = '<form method="dialog" id="fail-f" novalidate><header><h2 id="fail-t">Mark as failed</h2></header><div class="db"><p class="muted" style="margin-bottom:12px" id="fail-p"></p><div class="field"><label for="fail-r">Reason</label><select id="fail-r">' + DSP.FAIL_REASONS.map(function (r) { return "<option>" + r + "</option>"; }).join("") + '</select></div></div><footer><button class="btn ghost" type="button" id="fail-x">Cancel</button><button class="btn danger" type="submit" id="fail-ok">Mark failed</button></footer></form>';
  document.body.appendChild(dlg);
  function openFail(id) { $("#fail-p").textContent = id + " will be closed as not delivered. The customer is not contacted automatically."; $("#fail-f").dataset.id = id; DSP.openDialog(dlg); }
  $("#fail-x").addEventListener("click", function () { DSP.closeDialog(dlg); });
  $("#fail-f").addEventListener("submit", function (e) { e.preventDefault(); var id = this.dataset.id; DSP.markFailed(id, $("#fail-r").value); DSP.closeDialog(dlg); DSP.toast(id + " marked as failed"); });

  document.addEventListener("dsp:change", function () { draw(); if (openId && DSP.drawer.el() && DSP.drawer.el().classList.contains("on")) openDrawer(openId); });
  document.addEventListener("dsp:drawerclose", function () { openId = null; if (history.replaceState) history.replaceState(null, "", location.pathname + (st.status ? "?status=" + st.status : "")); });

  $("#export").addEventListener("click", function () {
    var rows = filtered(); DSP.csv("dispatch-deliveries.csv", [["Order", "Customer", "Zone", "Address", "Priority", "Status", "Rider", "Cash on delivery (Rs)", "Placed", "Promised"]].concat(rows.map(function (d) { return [d.id, d.customer, DSP.zone(d.zone).name, d.address, d.pri, DSP.STATUS[d.status].label, riderName(d.rider), d.cod, DSP.fmtTime(d.created), DSP.fmtTime(d.promised)]; })));
    DSP.toast("Exported " + rows.length + " deliveries");
  });

  draw();
  if (q.get("open")) openDrawer(q.get("open"));
  var foot = document.createElement("p"); foot.className = "foot-line"; foot.textContent = "Dispatch is a portfolio project. Deliveries are generated sample data; changes you make here stay in this browser only."; $("#main").appendChild(foot);
})();
