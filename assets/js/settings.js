(function () {
  "use strict";
  var DSP = window.DSP, $ = DSP.$, $$ = DSP.$$, esc = DSP.esc, KEY = "dsp-settings";
  var DEF = { days: [1, 2, 3, 4, 5, 6], open: "08:00", close: "20:00", notif: { delayed: true, unassigned: true, failed: false, daily: true } };
  function load() { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return Object.assign({}, DEF); } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var S = load();

  var u = DSP.session() || {}; $("#p-name").value = u.name || ""; $("#p-role").value = u.role || "Dispatcher"; $("#p-mail").value = u.email || "";
  $("#prof").addEventListener("submit", function (e) {
    e.preventDefault(); var n = $("#p-name").value.trim(), m = $("#p-mail").value.trim(), okN = n.length >= 2, okM = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m);
    $("#g-name").classList.toggle("bad", !okN); $("#g-mail").classList.toggle("bad", !okM); if (!okN) return $("#p-name").focus(); if (!okM) return $("#p-mail").focus();
    DSP.signIn({ name: n, role: $("#p-role").value, email: m }); var me = $(".me"); if (me) { me.querySelector("b").textContent = n; me.querySelector("span:not(.avatar)").textContent = $("#p-role").value; me.querySelector(".avatar").textContent = n.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase(); }
    DSP.toast("Profile saved");
  });

  var NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], order = [1, 2, 3, 4, 5, 6, 0];
  function days() { $("#days").innerHTML = order.map(function (d) { return '<button type="button" class="fchip" data-d="' + d + '" aria-pressed="' + (S.days.indexOf(d) >= 0) + '">' + NAMES[d] + "</button>"; }).join(""); }
  days(); $("#h-open").value = S.open; $("#h-close").value = S.close;
  $("#days").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; var d = +b.dataset.d, i = S.days.indexOf(d); if (i >= 0) S.days.splice(i, 1); else S.days.push(d); days(); });
  $("#hours").addEventListener("submit", function (e) {
    e.preventDefault(); var o = $("#h-open").value, c = $("#h-close").value, ok = o && c && c > o; $("#g-close").classList.toggle("bad", !ok); if (!ok) return $("#h-close").focus();
    if (!S.days.length) return DSP.toast("Choose at least one day of service");
    S.open = o; S.close = c; save(S); DSP.toast("Service hours saved");
  });

  var N = [["delayed", "Delayed deliveries", "Tell me when an order passes its promised time."], ["unassigned", "Orders without a rider", "Tell me when an order has waited more than 10 minutes."], ["failed", "Failed deliveries", "Tell me each time a delivery is marked as failed."], ["daily", "Daily summary", "Send a summary of the day at closing time."]];
  $("#notif").innerHTML = N.map(function (n) { return '<label class="switch"><span class="d"><b>' + n[1] + "</b><span>" + n[2] + '</span></span><input type="checkbox" role="switch" data-k="' + n[0] + '"' + (S.notif[n[0]] ? " checked" : "") + "></label>"; }).join("");
  $("#notif").addEventListener("change", function (e) { var c = e.target.closest("input"); if (!c) return; S.notif[c.dataset.k] = c.checked; save(S); DSP.toast((c.checked ? "Turned on: " : "Turned off: ") + N.filter(function (n) { return n[0] === c.dataset.k; })[0][1]); });

  function paintTheme() { var p = DSP.theme.pref(); $$("#theme-seg button").forEach(function (b) { b.setAttribute("aria-checked", String(b.dataset.t === p)); b.tabIndex = b.dataset.t === p ? 0 : -1; }); }
  $("#theme-seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; DSP.theme.set(b.dataset.t); paintTheme(); });
  $("#theme-seg").addEventListener("keydown", function (e) { if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; var bs = $$("#theme-seg button"), i = bs.findIndex(function (b) { return b.getAttribute("aria-checked") === "true"; }); i = (i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length; bs[i].click(); bs[i].focus(); });
  paintTheme();

  function note() { $("#reset-note").textContent = DSP.hasChanges() ? "You have made changes to riders or deliveries. Resetting puts everything back to how it started." : "You have not changed anything yet. Everything is as generated."; $("#reset").disabled = !DSP.hasChanges(); }
  note(); document.addEventListener("dsp:change", note);
  var dlg = $("#rdlg"); $("#reset").addEventListener("click", function () { DSP.openDialog(dlg); });
  $("#r-x").addEventListener("click", function () { DSP.closeDialog(dlg); });
  $("#rf").addEventListener("submit", function (e) { e.preventDefault(); DSP.resetChanges(); DSP.closeDialog(dlg); DSP.toast("Sample data reset"); });
  var foot = document.createElement("p"); foot.className = "foot-line"; foot.textContent = "Dispatch is a portfolio project. Settings are saved in this browser only and nothing is sent anywhere."; $("#main").appendChild(foot);
})();
