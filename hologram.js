(function () {
  "use strict";

  var activity = 0, speaking = 0;
  Object.defineProperty(window, "NEXUS_HOLO_ACTIVITY", {
    get: function () { return activity; },
    set: function (v) { activity = v ? 1 : 0; }
  });
  Object.defineProperty(window, "NEXUS_HOLO_SPEAK", {
    get: function () { return speaking; },
    set: function (v) { speaking = v ? 1 : 0; }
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

  function buildTris(nu, nv) {
    var tris = [];
    for (var j = 0; j < nv - 1; j++) {
      for (var i = 0; i < nu; i++) {
        var a = j * nu + i;
        var b = j * nu + (i + 1) % nu;
        tris.push([a, b, a + nu]);
        tris.push([b, b + nu, a + nu]);
      }
    }
    return tris;
  }

  function makeResize(canvas, ctx, fallbackSize) {
    return function resize() {
      var dpr = window.devicePixelRatio || 1;
      var size = canvas.clientWidth || fallbackSize;
      canvas.width = Math.max(1, Math.round(size * dpr));
      canvas.height = Math.max(1, Math.round(size * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
  }

  // Petit logo filaire dans l'en-tête
  function startWire(canvas, mesh, scaleFactor) {
    var ctx = canvas.getContext("2d");
    var nu = mesh.nu, nv = mesh.nv, pts = mesh.points, eyes = mesh.eyes || [];
    var edges = buildEdges(nu, nv);
    var resize = makeResize(canvas, ctx, 44);
    resize();
    window.addEventListener("resize", resize);
    function frame(t) {
      var size = canvas.clientWidth || 44;
      var cx = size / 2, cy = size / 2, scale = size * scaleFactor;
      var boost = activity;
      var ang = t * 0.0009 * (1 + boost * 1.6);
      var c = Math.cos(ang), s = Math.sin(ang);
      ctx.clearRect(0, 0, size, size);
      ctx.lineWidth = 1;
      ctx.shadowColor = "#4fd8ff";
      ctx.shadowBlur = 5 + boost * 8;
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

  // Grande tête 3D pleine, ombrée, avec mâchoire animée pendant la parole
  function startSolid(canvas, mesh) {
    var ctx = canvas.getContext("2d");
    var nu = mesh.nu, nv = mesh.nv, pts = mesh.points, eyes = mesh.eyes || [];
    var tris = mesh.triangles || buildTris(nu, nv);
    var n = pts.length;
    var jawW = new Array(n);
    for (var i = 0; i < n; i++) {
      var w = (-0.30 - pts[i][1]) / 0.7;
      jawW[i] = Math.max(0, Math.min(1, w));
    }
    var L = [-0.4, 0.55, 0.75];
    var ll = Math.sqrt(L[0]*L[0] + L[1]*L[1] + L[2]*L[2]);
    L = [L[0]/ll, L[1]/ll, L[2]/ll];
    var resize = makeResize(canvas, ctx, 320);
    resize();
    window.addEventListener("resize", resize);
    var X = new Array(n), Y = new Array(n), Z = new Array(n);
    function frame(t) {
      var size = canvas.clientWidth || 320;
      var cx = size / 2, cy = size / 2, scale = size * 0.40;
      var boost = activity;
      var ang = t * 0.0007 * (1 + boost * 1.6);
      var c = Math.cos(ang), s = Math.sin(ang);
      var mouth = speaking ? Math.abs(Math.sin(t * 0.02)) : 0;
      for (var i = 0; i < n; i++) {
        var p = pts[i];
        var xr = p[0] * c + p[2] * s;
        var zr = -p[0] * s + p[2] * c;
        var yr = p[1];
        var w = jawW[i];
        if (mouth > 0 && w > 0) { yr -= mouth * 0.10 * w; zr += mouth * 0.035 * w; }
        X[i] = xr; Y[i] = yr; Z[i] = zr;
      }
      var faces = [];
      for (var f = 0; f < tris.length; f++) {
        var a = tris[f][0], b = tris[f][1], cc = tris[f][2];
        var ax = X[a], ay = Y[a], az = Z[a];
        var bx = X[b], by = Y[b], bz = Z[b];
        var cxp = X[cc], cyp = Y[cc], czp = Z[cc];
        var ux = bx - ax, uy = by - ay, uz = bz - az;
        var vx = cxp - ax, vy = cyp - ay, vz = czp - az;
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        var nl = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1;
        var inten = Math.abs((nx * L[0] + ny * L[1] + nz * L[2]) / nl);
        faces.push({ d: (az + bz + czp) / 3, i: [a, b, cc], s: inten });
      }
      faces.sort(function (p, q) { return p.d - q.d; });
      ctx.clearRect(0, 0, size, size);
      ctx.shadowColor = "#4fd8ff";
      ctx.shadowBlur = 8 + boost * 10;
      ctx.lineWidth = 0.6;
      for (var k = 0; k < faces.length; k++) {
        var fc = faces[k];
        var sh = Math.min(1, fc.s * (1 + boost * 0.3));
        ctx.fillStyle = "rgb(" + Math.round(8 + 70 * sh) + "," + Math.round(18 + 170 * sh) + "," + Math.round(34 + 200 * sh) + ")";
        ctx.strokeStyle = "rgba(95,220,255," + (0.10 + 0.25 * sh).toFixed(2) + ")";
        ctx.beginPath();
        ctx.moveTo(cx + scale * X[fc.i[0]], cy - scale * Y[fc.i[0]]);
        ctx.lineTo(cx + scale * X[fc.i[1]], cy - scale * Y[fc.i[1]]);
        ctx.lineTo(cx + scale * X[fc.i[2]], cy - scale * Y[fc.i[2]]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      var blinkPhase = t % 4200;
      var blink = blinkPhase < 130 ? 0.18 : 1;
      ctx.fillStyle = "#d8f6ff";
      ctx.shadowColor = "#8feaff";
      ctx.shadowBlur = 12 + boost * 12;
      for (var m = 0; m < eyes.length; m++) {
        var ep = eyes[m];
        var ex = ep[0] * c + ep[2] * s, ez = -ep[0] * s + ep[2] * c;
        if (ez <= 0) { continue; }
        ctx.beginPath();
        ctx.arc(cx + scale * ex, cy - scale * ep[1], Math.max(0.5, size * 0.035 * blink * (1 + boost * 0.3)), 0, Math.PI * 2);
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
      if (big) { startSolid(big, mesh); }
      if (small) { startWire(small, mesh, 0.42); }
      if (!big && !small) { if (small) { fallback(small); } }
    })
    .catch(function () {
      var small = document.getElementById("holoCanvas");
      var big = document.getElementById("holoBig");
      if (small) { fallback(small); }
      if (big) { fallback(big); }
    });
})();