(function () {
  "use strict";
  var DSP = window.DSP, $ = DSP.$;
  $("#brand").innerHTML = DSP.logo + "<span>Dispatch</span>";
  if (DSP.session()) { /* already signed in: skip the form */ }
  var k = DSP.kpis();
  $("#si-big").textContent = k.total + " deliveries across " + DSP.zones.length + " zones today.";
  $("#si-sub").textContent = k.delayed + " are running late and " + k.unassigned + " are waiting for a rider. Sign in to sort them out.";
  $("#form").addEventListener("submit", function (e) {
    e.preventDefault();
    var em = $("#email").value.trim(), pw = $("#pass").value, okE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em), okP = pw.length >= 6;
    $("#g-email").classList.toggle("bad", !okE); $("#g-pass").classList.toggle("bad", !okP);
    $("#email").setAttribute("aria-invalid", String(!okE)); $("#pass").setAttribute("aria-invalid", String(!okP));
    if (!okE) return $("#email").focus(); if (!okP) return $("#pass").focus();
    var nm = em.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    DSP.signIn({ name: nm, role: "Dispatcher", email: em }); location.href = "overview.html";
  });
  ["email", "pass"].forEach(function (id) { $("#" + id).addEventListener("input", function () { $("#g-" + (id === "pass" ? "pass" : "email")).classList.remove("bad"); }); });
  $("#demo").addEventListener("click", function () { DSP.signIn({ name: "Maryam Siddiqui", role: "Shift lead", email: "demo@dispatch.example" }); location.href = "overview.html"; });
  var img = $(".si-photo img");
  if (img) { var fail = function () { img.parentNode.classList.add("noimg"); img.remove(); }; img.addEventListener("error", fail); if (img.complete && !img.naturalWidth) fail(); }
})();
