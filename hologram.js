(function () {
  "use strict";

  var activity = 0;
  Object.defineProperty(window, "NEXUS_HOLO_ACTIVITY", {
    get: function () { return activity; },
    set: function (v) { activity = v ? 1 : 0; }
  });

  function buildEdges(nu, nv) {
    var edges = [];
    for (var j = 0; j < nv - 1; j++) {
      for (var i = 0; i < nu; i++) {
        var a = j * nu + i;
        edges.push([a, j * nu + (i + 1) % nu]);
        edges.push([a, a + nu]);
      }
    }
    for (var i2 = 0; i2 < nu; i2++) {
      edges.push([(nv - 1) * nu + i2, (nv - 1) * nu + (i2 + 1) % nu]);
    }
    return edges;
  }

  function startRenderer(canvas, mesh, scaleFactor) {
    var ctx = canvas.getContext("2d");
    var nu = mesh.nu, nv = mesh.nv, pts = mesh.points, eyes = mesh.eyes || [];
    var edges = buildEdges(nu, nv);

    function resize() {
      var dpr = window.devicePixelRatio || 1;
      var size = canvas.clientWidth || 52;
      canvas.width = Math.max(1, Math.round(size * dpr));
      canvas.height = Math.max(1, Math.round(size * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    function frame(t) {
      var size = canvas.clientWidth || 52;
      var cx = size / 2, cy = size / 2, scale = size * scaleFactor;
      var boost = activity;
      var ang = t * 0.0009 * (1 + boost * 1.6);
      var c = Math.cos(ang), s = Math.sin(ang);
      var blinkPhase = t % 4200;
      var blink = blinkPhase < 130 ? 0.18 : 1;
      ctx.clearRect(0, 0, size, size);
      ctx.lineWidth = 1;
      ctx.shadowColor = "#4fd8ff";
      ctx.shadowBlur = 6 + boost * 12;
      for (var e = 0; e < edges.length; e++) {
        var p = pts[edges[e][0]], q = pts[edges[e][1]];
        var x1 = p[0] * c + p[2] * s, z1 = -p[0] * s + p[2] * c;
        var x2 = q[0] * c + q[2] * s, z2 = -q[0] * s + q[2] * c;
        var z = (z1 + z2) / 2;
        var k = Math.max(0, Math.min(1, (z + 0.95) / 1.9));
        k = Math.min(1, k + boost * 0.25);
        ctx.strokeStyle = "rgba(" + Math.round(18 + 111 * k) + "," + Math.round(60 + 166 * k) + "," + Math.round(110 + 145 * k) + "," + (0.25 + 0.75 * k).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(cx + scale * x1, cy - scale * p[1]);
        ctx.lineTo(cx + scale * x2, cy - scale * q[1]);
        ctx.stroke();
      }
      for (var m = 0; m < eyes.length; m++) {
        var ep = eyes[m];
        var ex = ep[0] * c + ep[2] * s, ez = -ep[0] * s + ep[2] * c;
        if (ez <= 0) { continue; }
        ctx.fillStyle = "#d8f6ff";
        ctx.shadowColor = "#8feaff";
        ctx.shadowBlur = 10 + boost * 14;
        ctx.beginPath();
        ctx.arc(cx + scale * ex, cy - scale * ep[1], Math.max(0.5, size * 0.045 * blink * (1 + boost * 0.35)), 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function fallback(canvas) {
    canvas.style.display = "none";
    var img = document.createElement("img");
    img.src = "assets/avatar.svg";
    img.className = canvas.className || "logo";
    img.alt = "Nexus Prime";
    canvas.parentNode.insertBefore(img, canvas);
  }

  fetch("assets/hologram.json")
    .then(function (r) { return r.json(); })
    .then(function (mesh) {
      var small = document.getElementById("holoCanvas");
      var big = document.getElementById("holoBig");
      var ok = false;
      if (small) { startRenderer(small, mesh, 0.42); ok = true; }
      if (big) { startRenderer(big, mesh, 0.40); ok = true; }
      if (!ok) { if (small) { fallback(small); } if (big) { fallback(big); } }
    })
    .catch(function () {
      var small = document.getElementById("holoCanvas");
      var big = document.getElementById("holoBig");
      if (small) { fallback(small); }
      if (big) { fallback(big); }
    });
})();