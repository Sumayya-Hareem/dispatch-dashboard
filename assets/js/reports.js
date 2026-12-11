(function () {
  "use strict";
  var DSP = window.DSP, $ = DSP.$, $$ = DSP.$$, C = DSP.charts;
  var days = 14, toggles = {};
  try { var s = parseInt(sessionStorage.getItem("dsp-range"), 10); if ([7, 14, 30].indexOf(s) >= 0) days = s; } catch (e) {}
  var avg = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / (a.length || 1); };

  function render() {
    var h = DSP.history(days), labels = h.map(function (x) { return x.label; });
    $$("#range button").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.d === days)); });
    $("#range-label").textContent = h[0].date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + " to " + h[h.length - 1].date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    var total = h.reduce(function (a, x) { return a + x.volume; }, 0), ot = avg(h.map(function (x) { return x.onTime; })), at = avg(h.map(function (x) { return x.avgMin; })), fp = avg(h.map(function (x) { return x.failedPct; }));
    $("#stats").innerHTML = [["Deliveries", total.toLocaleString("en-US")], ["On-time rate", ot.toFixed(1) + "%"], ["Average delivery time", Math.round(at) + " min"], ["Failed deliveries", fp.toFixed(1) + "%"]].map(function (t) { return '<div class="stat"><div class="l">' + t[0] + '</div><div class="v num">' + t[1] + '</div><div class="d">Over ' + days + " days</div></div>"; }).join("");

    C.bars($("#c-vol"), { title: "Deliveries per day", labels: labels, values: h.map(function (x) { return x.volume; }), unit: "Deliveries", h: 250 });
    C.line($("#c-ot"), { title: "On-time rate per day", labels: labels, series: [{ name: "On-time rate", values: h.map(function (x) { return x.onTime; }), color: "var(--s1)" }], yMin: 85, yMax: 100, step: 5, tickFmt: function (v) { return v + "%"; }, fmt: function (v) { return v.toFixed(1) + "%"; }, h: 250 });
    var za = DSP.zoneAvg().sort(function (a, b) { return b.value - a.value; });
    C.hbars($("#c-zone"), { title: "Average delivery time by zone", rows: za, fmt: function (v) { return v + " min"; }, unit: "Average time", color: "var(--s1)" });
    var fm = DSP.failureMix(days).sort(function (a, b) { return b.value - a.value; }), ft = fm.reduce(function (a, x) { return a + x.value; }, 0);
    C.hbars($("#c-fail"), { title: "Failed deliveries by reason", rows: fm.map(function (x) { return { label: x.label, value: x.value, note: Math.round(x.value / ft * 100) + "% of failures" }; }), fmt: function (v) { return String(v); }, unit: "Failed deliveries", color: "var(--s1)" });

    var tabs = { vol: ["#p-vol", "#c-vol", C.table(["Day", "Deliveries"], h.map(function (x) { return [x.label, x.volume]; }))],
      ot: ["#p-ot", "#c-ot", C.table(["Day", "On-time rate"], h.map(function (x) { return [x.label, x.onTime.toFixed(1) + "%"]; }))],
      zone: ["#p-zone", "#c-zone", C.table(["Zone", "Average minutes"], za.map(function (x) { return [x.label, x.value]; }))],
      fail: ["#p-fail", "#c-fail", C.table(["Reason", "Failed deliveries", "Share"], fm.map(function (x) { return [x.label, x.value, Math.round(x.value / ft * 100) + "%"]; }))] };
    Object.keys(tabs).forEach(function (k) {
      var t = tabs[k];
      if (!toggles[k]) toggles[k] = C.withTable($(t[0]), $(t[1]), t[2]); else toggles[k].setTable(t[2]);
    });
  }
  $("#range").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; days = +b.dataset.d; try { sessionStorage.setItem("dsp-range", days); } catch (er) {} render(); });
  $("#export").addEventListener("click", function () {
    var h = DSP.history(days); DSP.csv("dispatch-report-" + days + "-days.csv", [["Day", "Deliveries", "On-time rate (%)", "Average delivery time (min)", "Failed (%)"]].concat(h.map(function (x) { return [x.date.toISOString().slice(0, 10), x.volume, x.onTime, x.avgMin, x.failedPct]; })));
    DSP.toast("Exported " + days + " days");
  });
  render();
  var foot = document.createElement("p"); foot.className = "foot-line"; foot.textContent = "Dispatch is a portfolio project. Every figure here is generated sample data for a made-up courier company."; $("#main").appendChild(foot);
})();
