(function () {
  "use strict";

  var activity = 0, speaking = 0;
  var frameEl = document.querySelector(".cam-frame");
  function syncClasses() {
    if (!frameEl) { return; }
    frameEl.classList.toggle("thinking", activity === 1);
    frameEl.classList.toggle("speaking", speaking === 1);
  }
  Object.defineProperty(window, "NEXUS_HOLO_ACTIVITY", {
    get: function () { return activity; },
    set: function (v) { activity = v ? 1 : 0; syncClasses(); }
  });
  Object.defineProperty(window, "NEXUS_HOLO_SPEAK", {
    get: function () { return speaking; },
    set: function (v) { speaking = v ? 1 : 0; syncClasses(); }
  });

  // Visage de Néa (image intégrée dans assets/face.js)
  var big = document.getElementById("holoBig");
  if (big && window.NEA_FACE) { big.src = window.NEA_FACE; }

  // Petit logo filaire animé dans l'en-tête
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

  function startWire(canvas, mesh, scaleFactor) {
    var ctx = canvas.getContext("2d");
    var nu = mesh.nu, nv = mesh.nv, pts = mesh.points;
    var edges = buildEdges(nu, nv);
    function resize() {
      var dpr = window.devicePixelRatio || 1;
      var size = canvas.clientWidth || 44;
      canvas.width = Math.max(1, Math.round(size * dpr));
      canvas.height = Math.max(1, Math.round(size * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    function frame(t) {
      var size = canvas.clientWidth || 44;
      var cx = size / 2, cy = size / 2, scale = size * scaleFactor;
      var ang = t * 0.0009 * (1 + activity * 1.6);
      var c = Math.cos(ang), s = Math.sin(ang);
      ctx.clearRect(0, 0, size, size);
      ctx.lineWidth = 1;
      ctx.shadowColor = "#4fd8ff";
      ctx.shadowBlur = 5 + activity * 8;
      for (var e = 0; e < edges.length; e++) {
        var p = pts[edges[e][0]], q = pts[edges[e][1]];
        var x1 = p[0] * c + p[2] * s, z1 = -p[0] * s + p[2] * c;
        var x2 = q[0] * c + q[2] * s, z2 = -q[0] * s + q[2] * c;
        var k = Math.max(0, Math.min(1, ((z1 + z2) / 2 + 0.95) / 1.9));
        ctx.strokeStyle = "rgba(" + Math.round(18 + 111 * k) + "," + Math.round(60 + 166 * k) + "," + Math.round(110 + 145 * k) + "," + (0.25 + 0.75 * k).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(cx + scale * x1, cy - scale * p[1]);
        ctx.lineTo(cx + scale * x2, cy - scale * q[1]);
        ctx.stroke();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  fetch("assets/hologram.json")
    .then(function (r) { return r.json(); })
    .then(function (mesh) {
      var small = document.getElementById("holoCanvas");
      if (small) { startWire(small, mesh, 0.42); }
    })
    .catch(function () { });
})();