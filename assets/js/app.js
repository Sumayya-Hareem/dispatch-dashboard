/* Shared shell for every console page: sidebar, top bar, theme, sign-in check, icons and small helpers. */
(function () {
  "use strict";
  var DSP = (window.DSP = window.DSP || {});
  var $ = DSP.$ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = DSP.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  DSP.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var esc = DSP.esc;

  /* ---------- sign-in ---------- */
  var SKEY = "dsp-session";
  DSP.session = function () { try { return JSON.parse(localStorage.getItem(SKEY)); } catch (e) { return null; } };
  DSP.signIn = function (u) { try { localStorage.setItem(SKEY, JSON.stringify(u)); } catch (e) {} };
  DSP.signOut = function () { try { localStorage.removeItem(SKEY); } catch (e) {} location.href = "index.html"; };
  var page = document.body.getAttribute("data-page");
  if (page !== "signin" && !DSP.session()) { location.replace("index.html"); }

  /* ---------- theme ---------- */
  DSP.theme = {
    pref: function () { try { return localStorage.getItem("dsp-theme") || "system"; } catch (e) { return "system"; } },
    resolved: function () { var p = DSP.theme.pref(); return p === "system" ? (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : p; },
    apply: function () { document.documentElement.setAttribute("data-theme", DSP.theme.resolved()); document.dispatchEvent(new CustomEvent("dsp:theme")); },
    set: function (p) { try { localStorage.setItem("dsp-theme", p); } catch (e) {} DSP.theme.apply(); }
  };
  DSP.theme.apply();
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (DSP.theme.pref() === "system") DSP.theme.apply(); });

  /* ---------- icons ---------- */
  var IC = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.4c2.2.7 3.5 2.6 3.5 5.6"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    truck: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    alert: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.01"/>',
    dot: '<circle cx="12" cy="12" r="4"/>',
    pause: '<path d="M9 6v12M15 6v12"/>',
    minus: '<path d="M6 12h12"/>',
    logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
    download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
    up: '<path d="M7 14l5-5 5 5"/>', down: '<path d="M7 10l5 5 5-5"/>', sort: '<path d="M8 9l4-4 4 4M8 15l4 4 4-4"/>'
  };
  DSP.icon = function (n, cls) { return '<svg class="' + (cls || "ic") + '" viewBox="0 0 24 24" aria-hidden="true">' + (IC[n] || "") + "</svg>"; };
  DSP.stHtml = function (key, map) {
    var s = (map || DSP.STATUS)[key]; if (!s) return esc(key);
    return '<span class="st ' + s.cls + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[s.icon] || "") + "</svg>" + s.label + "</span>";
  };
  DSP.rstHtml = function (key) { return DSP.stHtml(key, DSP.RSTATUS); };

  /* ---------- shell ---------- */
  var NAV = [["overview.html", "Overview", "grid", "overview"], ["deliveries.html", "Deliveries", "box", "deliveries"], ["map.html", "Live map", "map", "map"], ["riders.html", "Riders", "users", "riders"], ["zones.html", "Zones", "layers", "zones"], ["reports.html", "Reports", "chart", "reports"], ["settings.html", "Settings", "gear", "settings"]];
  var LOGO = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#257de0"/><path d="M8 22c0-5 3-6 6-6s4-3 4-6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="8" cy="22" r="2.4" fill="#fff"/><circle cx="24" cy="9" r="3" fill="none" stroke="#fff" stroke-width="2.2"/></svg>';
  DSP.logo = LOGO;
  if (page !== "signin") {
    var u = DSP.session() || { name: "Dispatcher" }, ini = u.name.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2).toUpperCase();
    var side = $("#side"), top = $("#top");
    var k = DSP.kpis ? DSP.kpis() : null, attention = k ? k.delayed + k.unassigned : 0;
    if (side) {
      side.innerHTML = '<a class="brand" href="overview.html">' + LOGO + "<span>Dispatch</span></a>" +
        '<nav class="nav" aria-label="Main">' + NAV.map(function (n) {
          return '<a href="' + n[0] + '"' + (page === n[3] ? ' aria-current="page"' : "") + ">" + DSP.icon(n[2]) + "<span>" + n[1] + "</span>" + (n[3] === "deliveries" && attention ? '<span class="count" id="nav-count" title="Delayed or unassigned">' + attention + "</span>" : "") + "</a>";
        }).join("") + "</nav>" +
        '<div class="side-foot"><div class="me"><span class="avatar" aria-hidden="true">' + esc(ini) + "</span><div><b>" + esc(u.name) + "</b><span>" + esc(u.role || "Dispatcher") + '</span></div></div><button type="button" id="signout">' + DSP.icon("logout") + "Sign out</button></div>";
      $("#signout").addEventListener("click", DSP.signOut);
    }
    if (top) {
      var now = new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
      top.innerHTML = '<button class="iconbtn menu" type="button" id="menu" aria-label="Open menu" aria-expanded="false">' + DSP.icon("menu") + "</button>" +
        "<h1>" + esc(document.body.getAttribute("data-title") || "") + "</h1>" +
        '<span class="tag">Sample data</span><span class="tag">' + now + ", as of " + DSP.fmtTime(DSP.NOW) + '</span><span class="grow"></span><div id="top-extra" style="display:flex;gap:8px;align-items:center"></div>' +
        '<button class="iconbtn" type="button" id="theme" aria-label="Switch theme"></button>';
      var tb = $("#theme");
      var paint = function () { var d = DSP.theme.resolved() === "dark"; tb.innerHTML = DSP.icon(d ? "sun" : "moon"); tb.setAttribute("aria-label", d ? "Switch to light theme" : "Switch to dark theme"); };
      paint(); document.addEventListener("dsp:theme", paint);
      tb.addEventListener("click", function () { DSP.theme.set(DSP.theme.resolved() === "dark" ? "light" : "dark"); });
      var mb = $("#menu"), sc = null;
      function closeMenu() { side.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); if (sc) { sc.remove(); sc = null; } }
      mb.addEventListener("click", function () {
        if (side.classList.contains("open")) return closeMenu();
        side.classList.add("open"); mb.setAttribute("aria-expanded", "true"); sc = document.createElement("div"); sc.className = "scrim"; document.body.appendChild(sc); sc.addEventListener("click", closeMenu);
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && side.classList.contains("open")) { closeMenu(); mb.focus(); } });
    }
    document.addEventListener("dsp:change", function () { var kk = DSP.kpis(), c = $("#nav-count"); if (c) c.textContent = kk.delayed + kk.unassigned; });
  }

  /* ---------- toast, drawer, csv ---------- */
  var tt;
  DSP.toast = function (m) {
    var t = $(".toast"); if (!t) { t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = m; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("on"); }, 2600);
  };
  var drawer = null, scrim = null, lastFocus = null;
  DSP.drawer = {
    open: function (title, body, foot) {
      if (!drawer) {
        drawer = document.createElement("aside"); drawer.className = "drawer"; drawer.setAttribute("role", "dialog"); drawer.setAttribute("aria-modal", "true"); drawer.setAttribute("aria-labelledby", "dr-t");
        drawer.innerHTML = '<header><h2 id="dr-t"></h2><button class="iconbtn" type="button" id="dr-x" aria-label="Close">' + DSP.icon("x") + '</button></header><div class="db" id="dr-b"></div><footer id="dr-f"></footer>';
        document.body.appendChild(drawer); $("#dr-x").addEventListener("click", DSP.drawer.close);
        document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drawer.classList.contains("on")) DSP.drawer.close(); });
      }
      lastFocus = document.activeElement;
      $("#dr-t").innerHTML = title; $("#dr-b").innerHTML = body; $("#dr-f").innerHTML = foot || ""; $("#dr-f").hidden = !foot;
      if (!scrim) { scrim = document.createElement("div"); scrim.className = "dscrim"; document.body.appendChild(scrim); scrim.addEventListener("click", DSP.drawer.close); }
      scrim.hidden = false; drawer.classList.add("on"); setTimeout(function () { $("#dr-x").focus(); }, 30);
      return drawer;
    },
    close: function () { if (!drawer) return; drawer.classList.remove("on"); if (scrim) scrim.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); document.dispatchEvent(new CustomEvent("dsp:drawerclose")); },
    el: function () { return drawer; }
  };
  DSP.csv = function (name, rows) {
    var out = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? "" : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(","); }).join("\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([out], { type: "text/csv" })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  DSP.openDialog = function (d) { if (d.showModal) d.showModal(); else d.setAttribute("open", ""); };
  DSP.closeDialog = function (d) { if (d.close) d.close(); else d.removeAttribute("open"); };
})();
