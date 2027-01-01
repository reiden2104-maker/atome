(function () {
  "use strict";

  var canvas = document.getElementById("holoFace");
  if (!canvas) { return; }
  var ctx = canvas.getContext("2d");

  var mesh = null;
  var edges = null;
  var P = null, SX = null, SY = null, SZ = null;
  var NB = 9; // buckets de profondeur pour le filaire

  // Impulsion de syllabe appelee a chaque limite de mot de la synthese vocale.
  var mouthOpen = 0, talkPulse = 0;
  window.NEXUS_HOLO_TALK = function () { talkPulse = 1; };
  var blinkStart = -1e9, nextBlink = 2600;

  function buildEdges(nu, nv) {
    var e = [];
    for (var j = 0; j < nv - 1; j++) {
      for (var i = 0; i < nu; i++) {
        var a = j * nu + i;
        e.push([a, j * nu + (i + 1) % nu]);
        e.push([a, a + nu]);
      }
    }
    for (var i2 = 0; i2 < nu; i2++) {
      e.push([(nv - 1) * nu + i2, (nv - 1) * nu + (i2 + 1) % nu]);
    }
    return e;
  }

  function readState() {
    var thinking = 0, speaking = 0;
    try {
      thinking = window.NEXUS_HOLO_ACTIVITY ? 1 : 0;
      speaking = window.NEXUS_HOLO_SPEAK ? 1 : 0;
    } catch (e) { }
    return { thinking: thinking, speaking: speaking };
  }

  var dpr = 1, S = 340;
  function resize() {
    var w = canvas.clientWidth || 340;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    S = w;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(w * dpr));
  }
  resize();
  window.addEventListener("resize", resize);

  // Deforme la copie des points : bouche (m) et clignement (b).
  // Les decalages doivent rester identiques a apply_mouth de hologram.py.
  function deform(base, regions, m, b) {
    var i, p;
    for (i = 0; i < base.length; i++) {
      P[i][0] = base[i][0]; P[i][1] = base[i][1]; P[i][2] = base[i][2];
    }
    var ru = regions.mouthUpper, rl = regions.mouthLower, jaw = regions.jaw;
    var eL = regions.eyeL, eR = regions.eyeR;
    for (i = 0; i < ru.length; i++) { p = P[ru[i]]; p[0] *= 1 + 0.05 * m; p[1] += 0.012 * m; }
    for (i = 0; i < rl.length; i++) { p = P[rl[i]]; p[0] *= 1 + 0.05 * m; p[1] -= 0.055 * m; p[2] -= 0.012 * m; }
    for (i = 0; i < jaw.length; i++) { p = P[jaw[i]]; p[0] *= 1 + 0.04 * m; p[1] -= 0.09 * m; p[2] -= 0.02 * m; }
    if (b > 0.01) {
      var k = b * 0.8, cL = mesh.eyes[0], cR = mesh.eyes[1];
      for (i = 0; i < eL.length; i++) { p = P[eL[i]]; p[1] += (cL[1] - p[1]) * k; }
      for (i = 0; i < eR.length; i++) { p = P[eR[i]]; p[1] += (cR[1] - p[1]) * k; }
    }
  }

  function transformFeatures(m, b) {
    var f = {}, key, arr, i;
    for (key in mesh.features) {
      if (!Object.prototype.hasOwnProperty.call(mesh.features, key)) { continue; }
      arr = mesh.features[key];
      var out = new Array(arr.length);
      for (i = 0; i < arr.length; i++) {
        var p = arr[i];
        var x = p[0], y = p[1], z = p[2];
        if (key === "lipLower" || key === "mouthLine") {
          x *= 1 + 0.05 * m; y -= 0.055 * m; z -= 0.012 * m;
        } else if (key === "lipUpper") {
          x *= 1 + 0.05 * m; y += 0.012 * m;
        } else if (key === "eyeL" || key === "eyeR") {
          y += (0.12 - y) * (b * 0.85);
        }
        out[i] = [x, y, z];
      }
      f[key] = out;
    }
    return f;
  }

  function frame(t) {
    requestAnimationFrame(frame);
    if (!mesh || !P) { return; }

    var st = readState();

    // Bouche : oscillation continue quand elle parle + impulsions sur les mots.
    var target;
    if (st.speaking) {
      target = Math.max(0.20 + 0.45 * Math.abs(Math.sin(t * 0.011)), talkPulse * 0.9);
    } else {
      target = 0;
    }
    talkPulse *= 0.86;
    mouthOpen += (target - mouthOpen) * (st.speaking ? 0.45 : 0.10);

    // Clignement des yeux.
    if (t > nextBlink) { blinkStart = t; nextBlink = t + 2400 + Math.random() * 3600; }
    var bt = (t - blinkStart) / 240;
    var b = (bt >= 0 && bt <= 1) ? Math.sin(Math.PI * bt) : 0;

    deform(mesh.points, mesh.regions, mouthOpen, b);
    var feats = transformFeatures(mouthOpen, b);

    // Rotation : oscillation lente de la tete, plus ample quand elle reflechit.
    var amp = st.thinking ? 0.55 : 0.34;
    var speed = st.thinking ? 0.0016 : 0.00042;
    var yaw = amp * Math.sin(t * speed);
    var pitch = 0.05 * Math.sin(t * 0.0005) + (st.thinking ? 0.09 : 0);
    var cyw = Math.cos(yaw), syw = Math.sin(yaw);
    var cp = Math.cos(pitch), sp = Math.sin(pitch);

    var n = P.length, i;
    for (i = 0; i < n; i++) {
      var p = P[i];
      var x1 = p[0] * cyw + p[2] * syw;
      var z1 = -p[0] * syw + p[2] * cyw;
      var y2 = p[1] * cp - z1 * sp;
      var z2 = p[1] * sp + z1 * cp;
      var s = 3.2 / (3.2 - z2);
      SX[i] = x1 * s; SY[i] = y2 * s; SZ[i] = z2;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, S, S);
    // tremblement holographique
    ctx.translate(0, Math.random() < 0.045 ? (Math.random() * 2 - 1) * 1.2 : 0);

    var scale = S * 0.40 * (1 + 0.008 * Math.sin(t * 0.002)); // respiration
    var cx = S / 2, cyy = S * 0.52;

    // 1) coque pleine : triangles tries par profondeur (painter), ombrage Lambert
    var tris = mesh.triangles;
    var depths = new Float32Array(tris.length);
    for (i = 0; i < tris.length; i++) {
      var tr = tris[i];
      depths[i] = (SZ[tr[0]] + SZ[tr[1]] + SZ[tr[2]]) / 3;
    }
    var order = new Array(tris.length);
    for (i = 0; i < tris.length; i++) { order[i] = i; }
    order.sort(function (a, b2) { return depths[a] - depths[b2]; });
    var LX = -0.35, LY = 0.55, LZ = 0.72;
    for (i = 0; i < order.length; i++) {
      var tr2 = tris[order[i]];
      var a = tr2[0], b3 = tr2[1], c = tr2[2];
      var ax = SX[a], ay = SY[a], az = SZ[a];
      var bx = SX[b3], by = SY[b3], bz = SZ[b3];
      var cx2 = SX[c], cy2 = SY[c];
      var ux = bx - ax, uy = by - ay, uz = bz - az;
      var vx = cx2 - ax, vy = cy2 - ay, vz = SZ[c] - az;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      var nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      var inten = Math.abs((nx * LX + ny * LY + nz * LZ) / nl);
      var front = Math.max(0, Math.min(1, (depths[order[i]] + 0.95) / 1.9));
      var alpha = 0.05 + 0.20 * front + (st.speaking ? 0.05 : 0);
      ctx.fillStyle = "rgba(" + Math.round(8 + 70 * inten) + "," + Math.round(22 + 150 * inten) + "," + Math.round(38 + 190 * inten) + "," + alpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(cx + scale * ax, cyy - scale * ay);
      ctx.lineTo(cx + scale * bx, cyy - scale * by);
      ctx.lineTo(cx + scale * cx2, cyy - scale * cy2);
      ctx.closePath();
      ctx.fill();
    }

    // 2) filaire bucket par profondeur
    var buckets = [];
    for (i = 0; i < NB; i++) { buckets.push(new Path2D()); }
    for (i = 0; i < edges.length; i++) {
      var e = edges[i];
      var k = Math.max(0, Math.min(1, ((SZ[e[0]] + SZ[e[1]]) / 2 + 0.95) / 1.9));
      var path = buckets[Math.round(k * (NB - 1))];
      path.moveTo(cx + scale * SX[e[0]], cyy - scale * SY[e[0]]);
      path.lineTo(cx + scale * SX[e[1]], cyy - scale * SY[e[1]]);
    }
    if (st.speaking) {
      // aberration chromatique quand elle parle
      ctx.save(); ctx.translate(-1.4, 0);
      ctx.lineWidth = 1;
      for (i = 5; i < NB; i++) { ctx.strokeStyle = "rgba(255,90,140,0.14)"; ctx.stroke(buckets[i]); }
      ctx.restore();
      ctx.save(); ctx.translate(1.4, 0);
      for (i = 5; i < NB; i++) { ctx.strokeStyle = "rgba(90,140,255,0.14)"; ctx.stroke(buckets[i]); }
      ctx.restore();
    }
    for (i = 0; i < NB; i++) { // halo large
      var kk = i / (NB - 1);
      ctx.strokeStyle = "rgba(90,210,255," + (0.05 + 0.10 * kk).toFixed(3) + ")";
      ctx.lineWidth = 3.4;
      ctx.stroke(buckets[i]);
    }
    for (i = 0; i < NB; i++) { // coeur fin
      var k2 = i / (NB - 1);
      var boost = st.speaking ? 0.15 : (st.thinking ? 0.08 : 0);
      ctx.strokeStyle = "rgba(" + Math.round(30 + 130 * k2) + "," + Math.round(90 + 165 * k2) + "," + Math.round(140 + 115 * k2) + "," + Math.min(1, 0.16 + 0.72 * k2 + boost).toFixed(3) + ")";
      ctx.lineWidth = 1;
      ctx.stroke(buckets[i]);
    }

    // fonction de projection d'un point isole (espace objet -> ecran)
    function projectPoint(p) {
      var x1 = p[0] * cyw + p[2] * syw;
      var z1 = -p[0] * syw + p[2] * cyw;
      var y2 = p[1] * cp - z1 * sp;
      var z2 = p[1] * sp + z1 * cp;
      var s = 3.2 / (3.2 - z2);
      return [cx + scale * x1 * s, cyy - scale * y2 * s, s];
    }
    function projectCurve(arr) {
      var path = new Path2D();
      for (var i2 = 0; i2 < arr.length; i2++) {
        var q = projectPoint(arr[i2]);
        if (i2 === 0) { path.moveTo(q[0], q[1]); } else { path.lineTo(q[0], q[1]); }
      }
      return path;
    }

    // 3) bande de balayage du projecteur holographique
    var bandY = cyy + Math.sin(t * 0.0011) * S * 0.36;
    var bandA = 0.05 + 0.05 * st.speaking + 0.04 * st.thinking;
    var grad = ctx.createLinearGradient(0, bandY - 16, 0, bandY + 16);
    grad.addColorStop(0, "rgba(110,220,255,0)");
    grad.addColorStop(0.5, "rgba(110,220,255," + bandA.toFixed(3) + ")");
    grad.addColorStop(1, "rgba(110,220,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, bandY - 16, S, 32);

    // 4) bouche ouverte : interieur sombre entre les levres
    if (mouthOpen > 0.05) {
      var mid = feats.mouthLine[Math.floor(feats.mouthLine.length / 2)];
      var mc = projectPoint(mid);
      var mrx = scale * 0.085 * (1 + 0.25 * mouthOpen) * mc[2];
      var mry = scale * (0.010 + 0.045 * mouthOpen) * mc[2];
      ctx.beginPath();
      ctx.ellipse(mc[0], mc[1], mrx, mry, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(1,6,12,0.92)";
      ctx.fill();
      ctx.strokeStyle = "rgba(160,230,255,0.5)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // 5) traits du visage lumineux
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    var featKeys = ["browL", "browR", "nose", "noseBase", "lipUpper", "lipLower", "mouthLine"];
    var fi;
    for (fi = 0; fi < featKeys.length; fi++) {
      ctx.strokeStyle = "rgba(90,215,255,0.28)";
      ctx.lineWidth = 4.2;
      ctx.stroke(projectCurve(feats[featKeys[fi]]));
    }
    for (fi = 0; fi < featKeys.length; fi++) {
      ctx.strokeStyle = "rgba(205,244,255," + (st.speaking ? "1" : "0.82") + ")";
      ctx.lineWidth = 1.5;
      ctx.stroke(projectCurve(feats[featKeys[fi]]));
    }

    // 6) yeux lumineux (se ferment au clignement via les polylignes deformees)
    for (var ei = 0; ei < 2; ei++) {
      var ec = projectPoint(mesh.eyes[ei]);
      var r = scale * 0.14 * ec[2] * (1 + 0.18 * st.speaking);
      var g = ctx.createRadialGradient(ec[0], ec[1], 0, ec[0], ec[1], r);
      g.addColorStop(0, "rgba(230,250,255,0.95)");
      g.addColorStop(0.35, "rgba(140,225,255,0.55)");
      g.addColorStop(1, "rgba(80,190,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ec[0], ec[1], r, 0, Math.PI * 2);
      ctx.fill();
      var eyePath = projectCurve(feats[ei === 0 ? "eyeL" : "eyeR"]);
      eyePath.closePath();
      ctx.fillStyle = "rgba(215,246,255,0.9)";
      ctx.fill(eyePath);
      ctx.strokeStyle = "rgba(230,250,255,0.9)";
      ctx.lineWidth = 1.2;
      ctx.stroke(eyePath);
    }
  }

  fetch("assets/hologram.json")
    .then(function (r) { return r.json(); })
    .then(function (m) {
      mesh = m;
      edges = buildEdges(m.nu, m.nv);
      P = new Array(m.points.length);
      for (var i = 0; i < m.points.length; i++) { P[i] = [0, 0, 0]; }
      SX = new Float32Array(m.points.length);
      SY = new Float32Array(m.points.length);
      SZ = new Float32Array(m.points.length);
    })
    .catch(function () {
      canvas.style.display = "none";
      var img = document.createElement("img");
      img.id = "holoBig";
      img.alt = "Lucy Ai";
      img.src = "assets/avatar.svg";
      canvas.parentNode.insertBefore(img, canvas);
    });

  requestAnimationFrame(frame);
})();
