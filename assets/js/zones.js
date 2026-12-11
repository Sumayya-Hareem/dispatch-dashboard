(function () {
  "use strict";
  var DSP = window.DSP, $ = DSP.$, $$ = DSP.$$, esc = DSP.esc, PER = 5;
  var LEVEL = { over: { label: "Over capacity", cls: "st-over", icon: "alert" }, busy: { label: "Busy", cls: "st-busy", icon: "clock" }, ok: { label: "Enough riders", cls: "st-ok", icon: "check" } };
  function lvl(z) { var cap = z.riders * PER, p = cap ? z.open / cap : (z.open ? 9 : 0); return { cap: cap, pct: p, key: p > 1 ? "over" : p >= 0.6 ? "busy" : "ok" }; }
  function mark(k) { var l = LEVEL[k]; return DSP.stHtml(k, LEVEL); }
  LEVEL.over.cls = "st-over"; 
  function data() { return DSP.byZone().map(function (z) { return Object.assign({}, z, lvl(z)); }).sort(function (a, b) { return b.pct - a.pct; }); }

  function draw() {
    var d = data(), over = d.filter(function (z) { return z.key === "over"; }), busy = d.filter(function (z) { return z.key === "busy"; }), idle = DSP.riders().filter(function (r) { return r.status === "idle"; }).length;
    $("#stats").innerHTML = [["Zones over capacity", over.length, over.length ? over.map(function (z) { return z.zone.name; }).join(", ") : "None right now"], ["Zones that are busy", busy.length, busy.length ? busy.map(function (z) { return z.zone.name; }).join(", ") : "None right now"], ["Idle riders", idle, "Free to take another order"]].map(function (t) { return '<div class="stat"><div class="l">' + t[0] + '</div><div class="v num">' + t[1] + '</div><div class="d">' + esc(t[2]) + "</div></div>"; }).join("");
    $("#rows").innerHTML = d.map(function (z) {
      var w = Math.min(100, Math.round(z.pct * 100));
      return "<tr><th scope=\"row\" style=\"font-weight:600;text-align:left\">" + esc(z.zone.name) + '</th><td><div class="load"><span class="track" aria-hidden="true"><span class="fill' + (z.key === "over" ? " over" : "") + '" style="width:' + w + '%"></span></span><span class="pct">' + (z.cap ? Math.round(z.pct * 100) + "%" : "n/a") + "</span> " + mark(z.key) + '</div></td><td class="r num">' + z.open + '</td><td class="r num">' + z.riders + '</td><td class="r num">' + z.cap + '</td><td class="r num">' + z.late + '</td><td class="r">' + (z.key !== "ok" ? '<button class="btn ghost sm" type="button" data-z="' + z.zone.id + '">Move a rider here</button>' : "") + "</td></tr>";
    }).join("");
  }

  var dlg = $("#mvdlg"), target = null;
  $("#rows").addEventListener("click", function (e) {
    var b = e.target.closest("[data-z]"); if (!b) return; target = b.dataset.z; var z = DSP.zone(target), all = DSP.byZone(), byId = {}; all.forEach(function (x) { byId[x.zone.id] = lvl(x); });
    var cand = DSP.riders().filter(function (r) { return (r.status === "idle" || r.status === "route") && r.zone !== target; }).map(function (r) { var l = byId[r.zone]; return { r: r, pct: l ? l.pct : 0, open: DSP.riderStats(r.id).open }; }).sort(function (a, b) { return a.open - b.open || a.pct - b.pct; }).slice(0, 8);
    $("#mv-p").textContent = "Pick a rider to move to " + z.name + ". Riders with the fewest open orders are listed first.";
    $("#mv-rider").innerHTML = cand.map(function (c) { return '<option value="' + c.r.id + '">' + esc(c.r.name) + " (" + esc(DSP.zone(c.r.zone).name) + ", " + c.open + " open, " + DSP.RSTATUS[c.r.status].label.toLowerCase() + ")</option>"; }).join("");
    $("#mv-h").textContent = "Their open orders stay assigned to them.";
    DSP.openDialog(dlg); $("#mv-rider").focus();
  });
  $("#mv-x").addEventListener("click", function () { DSP.closeDialog(dlg); });
  $("#mvf").addEventListener("submit", function (e) { e.preventDefault(); var id = $("#mv-rider").value; if (!id) return; var r = DSP.rider(id); DSP.setRider(id, { zone: target }); DSP.closeDialog(dlg); DSP.toast(r.name + " moved to " + DSP.zone(target).name); });
  document.addEventListener("dsp:change", draw);
  draw();
  var foot = document.createElement("p"); foot.className = "foot-line"; foot.textContent = "Dispatch is a portfolio project. Zones, riders and orders are generated sample data; changes stay in this browser only."; $("#main").appendChild(foot);
})();
