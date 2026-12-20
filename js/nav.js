// ============================================================
// NAV COMPUTER: 3D / 2D star map and route plotting
// ============================================================
(function () {
  const solBelt = Array.from({ length: 160 }, () => {
    const a = Math.random() * 6.283,
      r = (28 + gs() * 4) * K;
    return [S0.x + r * Math.cos(a), S0.y + gs() * 4, S0.z + r * Math.sin(a), Math.random()];
  });
  const BC = F[0].c,
    belt = [];
  for (let i = 0; i < 800; i++) {
    const t = Math.random() * 6.283,
      r = (95 + gs() * 22) * SC,
      h = gs() * 9 * SC,
      x = Math.cos(t) * r,
      z = Math.sin(t) * r,
      ct = Math.cos(0.35),
      st = Math.sin(0.35);
    belt.push([BC.x + x, BC.y + h * ct - z * st, BC.z + h * st + z * ct, Math.random()]);
  }
  F[0].x = belt[0][0];
  F[0].y = belt[0][1];
  F[0].z = belt[0][2];
  {
    const t = 0,
      r = 95 * SC;
    F[0].x = BC.x + r;
    F[0].y = BC.y;
    F[0].z = BC.z;
  }
  const blobs = (c, R, n, cols) =>
    Array.from({ length: n }, () => ({
      x: c.x + gs() * R * 1.6,
      y: c.y + gs() * R * 1.1,
      z: c.z + gs() * R * 1.6,
      s: R * (0.35 + Math.random() * 0.4),
      a: 0.1 + Math.random() * 0.2,
      k: Math.floor(Math.random() * cols),
      ph: Math.random() * 6.28,
    }));
  const nebB = blobs(F[1], 90 * SC, 150, 2),
    ionB = blobs(F[9], 45 * SC, 60, 1);
  function spr(r, g_, b) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"),
      gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g_},${b},.6)`);
    gr.addColorStop(1, `rgba(${r},${g_},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return c;
  }
  const nebS = [spr(255, 70, 140), spr(130, 80, 255)],
    ionS = [spr(70, 150, 255)];
  const cv = document.getElementById("c"),
    g = cv.getContext("2d");
  let W, H, dpr;
  function rs() {
    dpr = devicePixelRatio || 1;
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener("resize", rs);
  rs();
  let LA = 1,
    dest = null,
    routePts = [],
    routeHits = [],
    vy = 0,
    vp = 0,
    keys = {},
    yaw = 0.6,
    pitch = 0.35,
    zoom = 1,
    tgt = { x: 20, y: -10, z: 0 },
    goal = { x: 20, y: -10, z: 0 },
    sel = null,
    drag = null,
    moved = 0,
    auto = true,
    flat = false,
    fk = 0,
    tw = null,
    cam3 = { y: 0.6, p: 0.35 };
  const stars = [];
  for (let i = 0; i < 900; i++) {
    const u = Math.random() * 2 - 1,
      t = Math.random() * 6.283,
      r = Math.sqrt(1 - u * u);
    stars.push([r * Math.cos(t) * 40000, u * 40000, r * Math.sin(t) * 40000, Math.random()]);
  }
  const unit = () => (zoom * Math.min(W, H)) / 360;
  function proj(x, y, z) {
    x -= tgt.x;
    y -= tgt.y;
    z -= tgt.z;
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    let X = x * cy - z * sy,
      Z = x * sy + z * cy,
      Y = y * cp - Z * sp;
    Z = y * sp + Z * cp;
    const d = Math.max(500, 700 / zoom),
      f0 = (d / (d + Z)) * unit(),
      f = f0 + (unit() - f0) * fk;
    return { x: W / 2 + X * f, y: H / 2 - Y * f, z: Z, f, ok: d + Z > 20 || fk > 0.99 };
  }
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  function line(a, b, col, w) {
    const p = proj(a[0], a[1], a[2]),
      q = proj(b[0], b[1], b[2]);
    if (!p.ok || !q.ok) return;
    g.strokeStyle = col;
    g.lineWidth = w || 1;
    g.beginPath();
    g.moveTo(p.x, p.y);
    g.lineTo(q.x, q.y);
    g.stroke();
  }
  function circ(c, r, col, n) {
    g.strokeStyle = col;
    g.beginPath();
    let pen = 0;
    for (let a = 0; a <= (n || 64); a++) {
      const t = (a / (n || 64)) * 6.283,
        p = proj(c.x + Math.cos(t) * r, c.y, c.z + Math.sin(t) * r);
      if (!p.ok) {
        pen = 0;
        continue;
      }
      pen ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
      pen = 1;
    }
    g.stroke();
  }
  function circP(r, ax, col, n) {
    g.strokeStyle = col;
    g.beginPath();
    let pen = 0;
    for (let a = 0; a <= n; a++) {
      const t = (a / n) * 6.283,
        u = Math.cos(t) * r,
        v = Math.sin(t) * r,
        p = ax ? proj(u, v, 0) : proj(0, v, u);
      if (!p.ok) {
        pen = 0;
        continue;
      }
      pen ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y);
      pen = 1;
    }
    g.stroke();
  }
  function label(o, p, col, on, r) {
    if (on || LA > 0) {
      g.globalAlpha = on ? 1 : LA;
      g.fillStyle = on ? "#ffc857" : col;
      g.fillText(o.n.toUpperCase(), p.x + r + 4, p.y + 4);
      g.globalAlpha = 1;
    }
    if (on) {
      g.strokeStyle = "#ffc857";
      g.lineWidth = 1;
      g.strokeRect(p.x - r - 3, p.y - r - 3, 2 * r + 6, 2 * r + 6);
    }
    o._s = p;
  }
  function blobDraw(arr, S_, t) {
    g.globalCompositeOperation = "lighter";
    for (const b of arr) {
      const p = proj(b.x, b.y, b.z);
      if (!p.ok) continue;
      const s = Math.min(500, b.s * p.f * unit() * 0 + b.s * p.f * 2);
      g.globalAlpha = b.a * (0.75 + 0.25 * Math.sin(t * 1.5 + b.ph));
      g.drawImage(S_[b.k], p.x - s / 2, p.y - s / 2, s, s);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  }
  const comet = F[4],
    pulsar = F[3];
  function draw() {
    if (!W || !H) {
      requestAnimationFrame(draw);
      return;
    }
    const t = performance.now() / 1000;
    LA = Math.max(0, Math.min(1, (zoom - 0.12) / 0.18));
    fk += ((flat ? 1 : 0) - fk) * 0.12;
    if (Math.abs((flat ? 1 : 0) - fk) < 0.003) fk = flat ? 1 : 0;
    if (tw) {
      yaw += (tw.y - yaw) * 0.14;
      pitch += (tw.p - pitch) * 0.14;
      vy = vp = 0;
      if (Math.abs(tw.y - yaw) < 0.004 && Math.abs(tw.p - pitch) < 0.004) {
        yaw = tw.y;
        pitch = tw.p;
        if (!flat) tw = null;
      }
    }
    if (auto && !drag && !flat && !tw) yaw += 0.0012;
    if (drag) {
      vy *= 0.6;
      vp *= 0.6;
    } else {
      yaw += vy;
      pitch += vp;
      vy *= 0.94;
      vp *= 0.94;
      if (Math.abs(vy) < 1e-5) vy = 0;
      if (Math.abs(vp) < 1e-5) vp = 0;
    }
    if (drag && drag.b === 2 && !flat) {
      const cy = Math.cos(yaw),
        sy = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch),
        m = 3 / Math.sqrt(zoom),
        f = (keys.w ? 1 : 0) - (keys.s ? 1 : 0),
        r = (keys.d ? 1 : 0) - (keys.a ? 1 : 0),
        u = (keys.e ? 1 : 0) - (keys.q ? 1 : 0);
      if (f || r || u) {
        tgt.x += (sy * cp * f + cy * r - sy * sp * u) * m;
        tgt.y += (sp * f + cp * u) * m;
        tgt.z += (cy * cp * f - sy * r - cy * sp * u) * m;
        goal = { x: tgt.x, y: tgt.y, z: tgt.z };
        auto = false;
      }
    }
    const ct = t * 0.12;
    comet.x = 300 * SC * Math.cos(ct);
    comet.z = 170 * SC * Math.sin(ct);
    comet.y = 60 * SC * Math.sin(ct * 1.3);
    if (sel === comet) {
      goal.x = comet.x;
      goal.y = comet.y;
      goal.z = comet.z;
    }
    for (const k of ["x", "y", "z"]) tgt[k] += (goal[k] - tgt[k]) * 0.08;
    for (const o of P) o._s = null;
    for (const o of F) o._s = null;
    g.fillStyle = "#02070a";
    g.fillRect(0, 0, W, H);
    for (const s of stars) {
      const p = proj(s[0], s[1], s[2]);
      if (p.ok) {
        g.fillStyle = `rgba(150,255,210,${0.15 + s[3] * 0.35})`;
        g.fillRect(p.x, p.y, 1.2, 1.2);
      }
    }
    g.lineWidth = 1;
    for (let r = 60; r <= 240; r += 60) circ({ x: 0, y: 0, z: 0 }, r, "rgba(42,138,99,.35)");
    for (let r = 480; r <= 1440; r += 240) circ({ x: 0, y: 0, z: 0 }, r, "rgba(42,138,99,.3)", 128);
    for (let r = 2000; r <= 10000; r += 2000) circ({ x: 0, y: 0, z: 0 }, r, "rgba(42,138,99,.22)", 256);
    for (let i = -10000; i <= 10000; i += 2000) {
      line([i, 0, -10000], [i, 0, 10000], "rgba(42,138,99,.08)");
      line([-10000, 0, i], [10000, 0, i], "rgba(42,138,99,.08)");
    }
    for (let i = -1440; i <= 1440; i += 240) {
      line([i, 0, -1440], [i, 0, 1440], "rgba(42,138,99,.14)");
      line([-1440, 0, i], [1440, 0, i], "rgba(42,138,99,.14)");
    }
    g.font = '11px "Courier New",monospace';
    g.fillStyle = "rgba(42,138,99,.8)";
    for (let r = 240; r <= 1440; r += r < 480 ? 240 : 240) {
      const lp = proj(r, 0, 0);
      if (lp.ok) g.fillText(r + " ly", lp.x + 4, lp.y - 4);
    }
    for (let r = 2000; r <= 10000; r += 2000) {
      const lp = proj(r, 0, 0);
      if (lp.ok) g.fillText(r + " ly", lp.x + 4, lp.y - 4);
    }
    for (let i = -240; i <= 240; i += 60) {
      line([i, 0, -240], [i, 0, 240], "rgba(42,138,99,.2)");
      line([-240, 0, i], [240, 0, i], "rgba(42,138,99,.2)");
    }
    g.font = '12px "Courier New",monospace';
    // space objects
    blobDraw(nebB, nebS, t);
    blobDraw(ionB, ionS, t * 4);
    for (const b of belt) {
      const p = proj(b[0], b[1], b[2]);
      if (p.ok) {
        g.fillStyle = `rgba(201,162,122,${0.35 + b[3] * 0.5})`;
        const s = 0.8 + b[3] * 1.4;
        g.fillRect(p.x, p.y, s, s);
      }
    }
    g.lineWidth = 1;
    g.setLineDash([6, 8]);
    circ({ x: 0, y: 0, z: 0 }, 400 * SC, "rgba(255,200,87,.35)", 160);
    circP(400 * SC, 1, "rgba(255,200,87,.16)", 160);
    circP(400 * SC, 0, "rgba(255,200,87,.16)", 160);
    g.setLineDash([]);
    {
      const lp = proj(400 * SC * Math.cos(0.8), 0, 400 * SC * Math.sin(0.8));
      if (lp.ok) {
        g.fillStyle = "rgba(255,200,87,.7)";
        g.font = '11px "Courier New",monospace';
        g.fillText("HEDGEMONICAL SYSTEM LIMIT", lp.x + 6, lp.y - 6);
        g.font = '12px "Courier New",monospace';
      }
    }
    for (const r of [6, 10, 15, 20, 38, 50, 62, 72, 84].map((v) => v * K))
      circ(S0, r, "rgba(255,240,170,.16)", 96);
    for (const b of solBelt) {
      const p = proj(b[0], b[1], b[2]);
      if (p.ok) {
        g.fillStyle = `rgba(201,162,122,${0.35 + b[3] * 0.5})`;
        g.fillRect(p.x, p.y, 1.4, 1.4);
      }
    }
    for (const o of F) {
      const p = proj(o.x, o.y, o.z);
      if (!p.ok) continue;
      const on = o === sel;
      let r = 6;
      switch (o.type) {
        case "Black Hole": {
          const R = 16;
          g.fillStyle = "rgba(255,154,60,.7)";
          for (let a = 0; a < 120; a++) {
            const th = (a / 120) * 6.283,
              q = proj(o.x + Math.cos(th) * R, o.y + Math.sin(th) * R * 0.25, o.z + Math.sin(th) * R * 0.6);
            g.fillRect(q.x, q.y, 1.6, 1.6);
          }
          g.fillStyle = "#000";
          g.strokeStyle = "#ff9a3c";
          g.beginPath();
          g.arc(p.x, p.y, Math.max(4, 7 * p.f * unit()), 0, 6.283);
          g.fill();
          g.stroke();
          r = 9;
          break;
        }
        case "Pulsar": {
          const a = 0.5 + 0.5 * Math.sin(t * 6);
          g.fillStyle = `rgba(127,216,255,${0.4 + 0.6 * a})`;
          g.beginPath();
          g.arc(p.x, p.y, 3 + 3 * a, 0, 6.283);
          g.fill();
          const ax = Math.cos(t * 2),
            az = Math.sin(t * 2);
          line(
            [o.x - ax * 35, o.y + 10, o.z - az * 35],
            [o.x + ax * 35, o.y - 10, o.z + az * 35],
            `rgba(127,216,255,${0.2 + 0.5 * a})`,
            1.5,
          );
          break;
        }
        case "Comet": {
          for (let i = 0; i < 14; i++) {
            const tt = ct - i * 0.025,
              q = proj(300 * SC * Math.cos(tt), 60 * SC * Math.sin(tt * 1.3), 170 * SC * Math.sin(tt));
            g.fillStyle = `rgba(191,243,255,${0.7 - i * 0.05})`;
            g.beginPath();
            g.arc(q.x, q.y, Math.max(0.5, 3 - i * 0.2), 0, 6.283);
            g.fill();
          }
          g.fillStyle = "#fff";
          g.beginPath();
          g.arc(p.x, p.y, 3, 0, 6.283);
          g.fill();
          break;
        }
        case "Wormhole": {
          for (let i = 1; i <= 3; i++) {
            g.strokeStyle = `rgba(181,140,255,${0.8 - i * 0.2})`;
            g.beginPath();
            g.ellipse(
              p.x,
              p.y,
              (4 + i * 4 + 2 * Math.sin(t * 3 + i)) * Math.max(0.6, p.f * unit()),
              (3 + i * 3) * Math.max(0.6, p.f * unit()),
              0,
              0,
              6.283,
            );
            g.stroke();
          }
          if (o.n === "Gate Alpha") {
            const q = F[6];
            g.setLineDash([4, 6]);
            line([o.x, o.y, o.z], [q.x, q.y, q.z], "rgba(181,140,255,.35)");
            g.setLineDash([]);
          }
          r = 14;
          break;
        }
        case "Derelict Station": {
          g.strokeStyle = "#e8fff4";
          g.strokeRect(p.x - 4, p.y - 4, 8, 8);
          g.beginPath();
          g.moveTo(p.x - 9, p.y);
          g.lineTo(p.x + 9, p.y);
          g.moveTo(p.x, p.y - 9);
          g.lineTo(p.x, p.y + 9);
          g.stroke();
          if (Math.sin(t * 2) > 0.7) {
            g.fillStyle = "#ff5050";
            g.fillRect(p.x - 1, p.y - 1, 3, 3);
          }
          r = 9;
          break;
        }
        case "Rogue Planet": {
          g.fillStyle = "#10181c";
          g.strokeStyle = "#7a8f9a";
          g.beginPath();
          g.arc(p.x, p.y, 6, 0, 6.283);
          g.fill();
          g.stroke();
          break;
        }
        case "Ion Storm": {
          if (Math.random() < 0.15) {
            const q = proj(o.x + gs() * 60, o.y + gs() * 40, o.z + gs() * 60);
            g.strokeStyle = "#bfe0ff";
            g.beginPath();
            g.moveTo(p.x, p.y);
            g.lineTo(q.x, q.y);
            g.stroke();
          }
          r = 8;
          break;
        }
        case "Star": {
          const R = Math.max(o.rad * p.f * unit(), o.rad > 10 ? 7 : 4),
            fl = 1 + 0.05 * Math.sin(t * 3 + o.rad),
            gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, R * 5 * fl);
          const pl = o.pal || ["rgba(255,255,235,1)", o.col, "rgba(255,190,80,.35)", "rgba(255,150,40,0)"];
          gr.addColorStop(0, pl[0]);
          gr.addColorStop(0.12, pl[1]);
          gr.addColorStop(0.3, pl[2]);
          gr.addColorStop(1, pl[3]);
          g.fillStyle = gr;
          g.beginPath();
          g.arc(p.x, p.y, R * 5 * fl, 0, 6.283);
          g.fill();
          r = R;
          break;
        }
        case "Sol Planet": {
          const R = Math.max(2.2, o.rad * p.f * unit());
          if (o.ruin) {
            g.fillStyle = "#14202c";
            g.beginPath();
            g.arc(p.x, p.y, R, 0, 6.283);
            g.fill();
            g.strokeStyle = o.col;
            g.lineWidth = 2;
            g.beginPath();
            g.arc(p.x, p.y, R, 0.5, 4.2);
            g.stroke();
            g.lineWidth = 1;
            g.strokeStyle = `rgba(255,80,70,${0.4 + 0.4 * Math.sin(t * 3)})`;
            g.setLineDash([3, 4]);
            g.beginPath();
            g.arc(p.x, p.y, R * 2.6, 0, 6.283);
            g.stroke();
            g.setLineDash([]);
            g.fillStyle = "rgba(180,170,160,.85)";
            for (let i = 0; i < 26; i++) {
              const a = i * 2.4 + t * 0.15 * (1 + (i % 3) * 0.3),
                rr = R * (1.5 + ((i * 0.37) % 1) * 2.4);
              g.fillRect(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr * 0.6, 1.6, 1.6);
            }
          } else {
            g.fillStyle = o.col;
            g.beginPath();
            g.arc(p.x, p.y, R, 0, 6.283);
            g.fill();
            if (o.ring) {
              g.strokeStyle = "rgba(230,210,160,.8)";
              g.beginPath();
              g.ellipse(p.x, p.y, R * 2, R * 0.7, -0.3, 0, 6.283);
              g.stroke();
            }
          }
          r = o.ruin ? R * 2.6 : R + 2;
          o._r = r;
          break;
        }
        case "Ancient Structure": {
          const hx = 5,
            hy = 9,
            hz = 5,
            ra = t * 0.25,
            cr = Math.cos(ra),
            sr = Math.sin(ra),
            V = [];
          for (const sx of [-1, 1])
            for (const sy of [-1, 1])
              for (const sz of [-1, 1]) {
                const lx = sx * hx,
                  lz = sz * hz;
                V.push(proj(o.x + lx * cr - lz * sr, o.y + sy * hy, o.z + lx * sr + lz * cr));
              }
          if (V.every((v) => v.ok)) {
            const FC = [
              [[0, 1, 3, 2], 120],
              [[4, 5, 7, 6], 150],
              [[0, 1, 5, 4], 90],
              [[2, 3, 7, 6], 175],
              [[0, 2, 6, 4], 110],
              [[1, 3, 7, 5], 140],
            ]
              .map(([ix, c]) => ({ ix, c, z: ix.reduce((a, i) => a + V[i].z, 0) }))
              .sort((a, b) => b.z - a.z);
            g.lineWidth = 1;
            g.strokeStyle = "#d5dde2";
            for (const f of FC) {
              g.fillStyle = `rgb(${f.c},${f.c + 4},${f.c + 8})`;
              g.beginPath();
              f.ix.forEach((i, k) => (k ? g.lineTo(V[i].x, V[i].y) : g.moveTo(V[i].x, V[i].y)));
              g.closePath();
              g.fill();
              g.stroke();
            }
          }
          r = Math.max(10, hy * p.f * unit());
          o._r = r;
          break;
        }
        case "Outpost": {
          for (const A of o.links) line([A.x, A.y, A.z], [o.x, o.y, o.z], "rgba(255,200,87,.2)");
          const s_ = Math.max(3, 2.2 * p.f * unit());
          g.fillStyle = `rgba(255,200,87,${0.7 + 0.3 * Math.sin(t * 2 + o.x)})`;
          g.beginPath();
          g.moveTo(p.x, p.y - s_);
          g.lineTo(p.x + s_, p.y);
          g.lineTo(p.x, p.y + s_);
          g.lineTo(p.x - s_, p.y);
          g.closePath();
          g.fill();
          r = s_ + 3;
          o._r = r + 4;
          break;
        }
        case "Nebula":
          r = 8;
          break;
        case "Asteroid Belt": {
          g.strokeStyle = o.col;
          g.setLineDash([2, 3]);
          g.beginPath();
          g.arc(p.x, p.y, 5, 0, 6.283);
          g.stroke();
          g.setLineDash([]);
          r = 7;
          break;
        }
      }
      if (
        ((o.type === "Sol Planet" && zoom < 0.7) || (o.type === "Outpost" && zoom < 0.9)) &&
        !on &&
        !o.key
      ) {
        o._s = p;
        continue;
      }
      label(o, p, o.ruin ? "#ff6a5a" : o.col, on, r);
    }
    // planets
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        const d = dist(P[i], P[j]);
        if (d < 30) line([P[i].x, P[i].y, P[i].z], [P[j].x, P[j].y, P[j].z], "rgba(93,255,176,.35)");
      }
    if (sel && !sel.type)
      for (const o of P) {
        if (o !== sel) line([sel.x, sel.y, sel.z], [o.x, o.y, o.z], "rgba(255,200,87,.25)");
      }
    if (dest && sel && dest !== sel) {
      refreshEta();
      g.save();
      g.lineCap = "round";
      g.setLineDash([0.1, 9]);
      g.lineDashOffset = -t * 14;
      g.strokeStyle = "#ff3b3b";
      g.lineWidth = 3;
      g.beginPath();
      let pen = false;
      for (const pt of routePts) {
        const w = proj(pt[0], pt[1], pt[2]);
        if (!w.ok) {
          pen = false;
          continue;
        }
        pen ? g.lineTo(w.x, w.y) : g.moveTo(w.x, w.y);
        pen = true;
      }
      g.stroke();
      g.setLineDash([]);
      for (const o of routeHits) {
        const hp = proj(o.x, o.y, o.z);
        if (hp.ok) {
          g.strokeStyle = "#ff3b3b";
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(hp.x, hp.y, 10, 0, 6.283);
          g.stroke();
        }
      }
      const dp = proj(dest.x, dest.y, dest.z);
      if (dp.ok) {
        g.strokeStyle = "#ff3b3b";
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(dp.x, dp.y, 13 + 2 * Math.sin(t * 4), 0, 6.283);
        g.stroke();
      }
      g.restore();
    }
    const pts = P.map((o) => ({ o, p: proj(o.x, o.y, o.z), b: proj(o.x, 0, o.z) }))
      .filter((e) => e.p.ok)
      .sort((a, b) => b.p.z - a.p.z);
    for (const { o, p, b } of pts) {
      g.strokeStyle = "rgba(93,255,176,.2)";
      g.beginPath();
      g.moveTo(p.x, p.y);
      g.lineTo(b.x, b.y);
      g.stroke();
      const on = o === sel,
        r = (on ? 6 : 4) * Math.min(1.6, Math.max(0.6, p.f * unit()));
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
      gr.addColorStop(0, on ? "rgba(255,200,87,.9)" : "rgba(93,255,176,.8)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(p.x, p.y, r * 3, 0, 6.283);
      g.fill();
      g.fillStyle = on ? "#ffc857" : "#e8fff4";
      g.beginPath();
      g.arc(p.x, p.y, r * 0.6, 0, 6.283);
      g.fill();
      if (on) {
        g.strokeStyle = "#ffc857";
        g.strokeRect(p.x - r * 1.8, p.y - r * 1.8, r * 3.6, r * 3.6);
      }
      if (on || LA > 0) {
        g.globalAlpha = on ? 1 : LA;
        g.fillStyle = on ? "#ffc857" : "#5dffb0";
        g.fillText(o.n.toUpperCase(), p.x + r * 2 + 2, p.y + 4);
        g.globalAlpha = 1;
      }
      o._s = p;
    }
    requestAnimationFrame(draw);
  }
  draw();
  // UI
  const list = document.getElementById("list"),
    info = document.getElementById("info"),
    q = document.getElementById("q");
  function renderList() {
    const f = q.value.toLowerCase();
    list.innerHTML = "";
    const add = (o, tag) => {
      if (!o.n.toLowerCase().includes(f) && !(o.type || "").toLowerCase().includes(f)) return;
      const d = document.createElement("div");
      d.className = o === sel ? "on" : "";
      d.innerHTML = `<span>${o.n}</span><small>${tag}</small>`;
      d.onclick = () => select(o);
      list.appendChild(d);
    };
    const h = (t) => {
      const d = document.createElement("div");
      d.className = "h";
      d.textContent = t;
      list.appendChild(d);
    };
    h("PLANETS");
    P.forEach((o, i) => add(o, String(i + 1).padStart(2, "0")));
    h("OBJECTS");
    F.filter((o) => !o.sol && o.type !== "Outpost").forEach((o) =>
      add(o, o.out ? "OUTSIDE LIMIT" : o.type.toUpperCase()),
    );
    h("OUTPOSTS");
    F.filter((o) => o.type === "Outpost").forEach((o) => add(o, ""));
    h("SOL SYSTEM");
    F.filter((o) => o.sol).forEach((o) =>
      add(o, o.ruin ? "DESTROYED" : o.type === "Sol Planet" ? "" : o.type.toUpperCase()),
    );
  }
  function select(o) {
    sel = o;
    const c = o.c || o;
    goal = { x: c.x, y: c.y, z: c.z };
    auto = false;
    renderList();
    const near = P.filter((p) => p !== o)
      .map((p) => [p, dist(o, p)])
      .sort((a, b) => a[1] - b[1]);
    if (o.type) {
      info.innerHTML =
        `<b>OBJECT: ${o.n.toUpperCase()}</b><br>TYPE: ${o.type}<br>REGION: ${o.sol ? "Sol System" : Math.hypot(o.x, o.y, o.z) > 400 * SC ? "Outside the Hedgemonical System Limit" : "Hedgemonical System"}<br><br>${o.desc}<br><br>NEAREST PLANETS:<br>` +
        near
          .slice(0, 3)
          .map(([p, d]) => `${p.n} — ${d.toFixed(1)} ly`)
          .join("<br>");
    } else
      info.innerHTML =
        `<b>TARGET: ${o.n.toUpperCase()}</b><br>POS ${o.x}, ${o.y}, ${o.z}<br>REGION: Hedgemonical System<br><br>NEAREST:<br>` +
        near
          .slice(0, 5)
          .map(([p, d]) => `${p.n} — ${d.toFixed(1)} ly`)
          .join("<br>") +
        `<br><br>FARTHEST:<br>${near[near.length - 1][0].n} — ${near[near.length - 1][1].toFixed(1)} ly` +
        (LORE[o.n] ? "<br><br><b>" + LORE[o.n] + "</b>" : "");
  }
  q.oninput = renderList;
  renderList();
  const nav = document.getElementById("nav"),
    nFrom = document.getElementById("nFrom"),
    nTo = document.getElementById("nTo"),
    nMsg = document.getElementById("nMsg"),
    nEta = document.getElementById("nEta"),
    nDist = document.getElementById("nDist"),
    nPath = document.getElementById("nPath"),
    nHits = document.getElementById("nHits"),
    SPEED = 1,
    ALL = [...P, ...F];
  document.getElementById("names").innerHTML = ALL.map(
    (o) => `<option value="${o.n}">${o.type || "Planet"}</option>`,
  ).join("");
  const logEl = document.getElementById("log");
  let pv = true,
    logKey = "",
    logAct = null;
  const lrow = (k, v, c) =>
    `<div class="r"><span>${k}</span><span${c ? ' class="' + c + '"' : ""}>${v}</span></div>`;
  function buildLog(o) {
    const head = `<h2>DESTINATION LOG</h2>` + lrow("DESTINATION", o.n.toUpperCase());
    const i = P.indexOf(o);
    if (i >= 0) {
      const [st, pop, spc, note, tc] = PLN[i];
      let h = head;
      if (pv) {
        if (st === "X") h += '<div class="note red">NO PUBLIC RECORD.</div>';
        else if (st === "R")
          h +=
            lrow("STATUS", "R \u2014 Restricted") +
            '<div class="note">Access requires Vanguard authorization. No further data available.</div>';
        else {
          h +=
            lrow("STATUS", st + " \u2014 " + ACS[st][0]) + lrow("POPULATION", pop + " \u00b7 " + POPT[pop]);
          if (spc) h += lrow("SPECIES", spc + " \u00b7 " + spName(spc));
          h += '<div class="note">' + ACS[st][1] + "</div>";
        }
      }
      return h;
    }
    const rg = o.sol
      ? "Sol System"
      : o.out || Math.hypot(o.x, o.y, o.z) > 400 * SC
        ? "Outside the Hedgemonical System Limit"
        : "Hedgemonical System";
    let h = head + lrow("TYPE", o.type === "Sol Planet" ? "Planet (Sol)" : o.type) + lrow("REGION", rg);
    return (
      h +
      '<div class="note">' +
      o.desc +
      '</div><div class="mut">Not part of the 26 ACS-classified planets.</div>'
    );
  }
  function syncLog(a) {
    logAct = a;
    const key = a ? a.n + "|" + pv : "";
    if (key === logKey) return;
    logKey = key;
    if (!a) {
      logEl.hidden = true;
      return;
    }
    logEl.hidden = false;
    logEl.innerHTML = '<button class="mn" title="Minimise"></button>' + buildLog(a);
  }
  const nSet = document.getElementById("nSet");
  function refreshEta() {
    {
      const ok = !!(dest && sel && dest !== sel),
        act = ok && SHIP.route && SHIP.route.from === sel.n && SHIP.route.to === dest.n,
        tx = act ? "COURSE SET \u2713" : "SET COURSE";
      nSet.disabled = !ok || !!act;
      if (nSet.textContent !== tx) nSet.textContent = tx;
    }
    syncLog(dest && dest !== sel ? dest : null);
    if (!dest || !sel || dest === sel) {
      routePts = [];
      routeHits = [];
      nEta.textContent = "—";
      nDist.textContent = "—";
      nPath.textContent = "—";
      nHits.textContent = "—";
      return;
    }
    const d = dist(sel, dest),
      sp = spiralPath(sel, dest);
    routePts = sp.pts;
    routeHits = sp.hits;
    nDist.textContent = d.toFixed(1) + " ly";
    nPath.textContent = sp.len.toFixed(1) + " ly";
    nEta.textContent = fmt(sp.len / SPEED);
    nHits.textContent = sp.hits.length ? sp.hits.map((o) => o.n).join(", ") : "nothing in range";
  }
  function updateRoute() {
    const v = nTo.value.trim().toLowerCase();
    nMsg.textContent = "";
    dest = ALL.find((o) => o.n.toLowerCase() === v) || null;
    if (!dest && v) {
      const m = ALL.filter((o) => o.n.toLowerCase().startsWith(v));
      if (m.length === 1) dest = m[0];
    }
    if (dest && dest === sel) {
      nMsg.textContent = "Destination is the start location.";
      dest = null;
    } else if (dest)
      nMsg.textContent = sel
        ? "Fibonacci spiral path plotted to " + dest.n + "."
        : "Choose a starting location first.";
    else if (v) nMsg.textContent = "No planet or object with that name.";
    refreshEta();
  }
  function clearNav() {
    sel = null;
    dest = null;
    nFrom.value = "";
    nTo.value = "";
    nMsg.textContent = "";
    refreshEta();
    info.innerHTML =
      "Left-click a planet or object to lock navigation target.<br><br><b>LOG:</b> Earth is destroyed. All survivors were transferred to Arcker.";
    renderList();
  }
  nSet.onclick = () => {
    if (dest && sel && dest !== sel) {
      setCourse(sel, dest);
      nMsg.textContent = "Course set to " + dest.n + ". See the Home screen and Destination Record.";
      refreshEta();
    }
  };
  nTo.addEventListener("input", updateRoute);
  nFrom.addEventListener("input", () => {
    const v = nFrom.value.trim().toLowerCase();
    let m = ALL.find((o) => o.n.toLowerCase() === v) || null;
    if (!m && v) {
      const c = ALL.filter((o) => o.n.toLowerCase().startsWith(v));
      if (c.length === 1) m = c[0];
    }
    if (m && m !== sel) {
      _sel(m);
      updateRoute();
    } else {
      updateRoute();
      if (!m && v) nMsg.textContent = "No planet or object with that name.";
    }
  });
  document.getElementById("nClose").onclick = () => {
    nTo.value = "";
    dest = null;
    nMsg.textContent = "";
    refreshEta();
  };
  const _sel = select;
  select = function (o) {
    _sel(o);
    if (document.activeElement !== nFrom) nFrom.value = o.n;
    info.innerHTML +=
      (SOL[o.n] ? "<br><br>" + SOL[o.n].map(([k, v]) => k + ": " + v).join("<br>") : "") +
      '<br><br><a href="#" data-lib="' +
      o.n +
      '">OPEN IN LIBRARY ›</a>';
    updateRoute();
  };
  cv.addEventListener("contextmenu", (e) => e.preventDefault());
  addEventListener("keydown", (e) => {
    if (document.activeElement.tagName !== "INPUT") keys[e.key.toLowerCase()] = true;
  });
  addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
  });
  addEventListener("blur", () => {
    keys = {};
  });
  cv.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, b: e.button === 2 ? 2 : e.pointerType === "touch" ? 3 : 0 };
    moved = 0;
    vy = vp = 0;
    cv.setPointerCapture(e.pointerId);
    cv.style.cursor = drag.b === 2 ? "move" : "grabbing";
  });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    moved += Math.abs(dx) + Math.abs(dy);
    if (drag.b === 0) {
      auto = false;
      const cy = Math.cos(yaw),
        sy = Math.sin(yaw),
        cp = Math.cos(pitch),
        sp = Math.sin(pitch),
        u = unit();
      const mv = [
        (-dx / u) * cy + (dy / u) * (-sy * sp),
        (dy / u) * cp,
        (dx / u) * sy + (dy / u) * (-cy * sp),
      ];
      tgt.x += mv[0];
      tgt.y += mv[1];
      tgt.z += mv[2];
      goal = { x: tgt.x, y: tgt.y, z: tgt.z };
    } else if (!flat) {
      auto = false;
      const fl = Math.cos(pitch) < 0 ? -1 : 1;
      vy = dx * 0.006 * fl;
      vp = dy * 0.006;
      yaw += vy;
      pitch += vp;
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  cv.addEventListener("pointerup", (e) => {
    cv.style.cursor = "crosshair";
    if (drag && drag.b !== 2 && moved < 5) {
      const r = cv.getBoundingClientRect();
      let best = null,
        bd = 24;
      for (const o of [...P, ...F]) {
        if (!o._s) continue;
        const d = Math.max(
          0,
          Math.hypot(o._s.x - (e.clientX - r.left), o._s.y - (e.clientY - r.top)) - (o._r || 0),
        );
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best) select(best);
      else clearNav();
    }
    drag = null;
  });
  cv.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom = Math.max(0.008, Math.min(14, zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
    },
    { passive: false },
  );

  {
    const h = decodeURIComponent(location.hash.slice(1)),
      o = h && ALL.find((x) => x.n === h);
    if (o) {
      select(o);
      zoom = o.sol ? 0.3 : 1;
    }
  }
  window.navOpen = (n) => {
    const o = ALL.find((x) => x.n === n);
    if (o) {
      select(o);
      zoom = o.sol ? 0.3 : 1;
    }
  };
  if (SHIP.route && !location.hash) {
    const a = ALL.find((x) => x.n === SHIP.route.from);
    if (a) {
      select(a);
      nTo.value = SHIP.route.to;
      updateRoute();
    }
  }
  const HINT3 = document.getElementById("hint").innerHTML,
    v3 = document.getElementById("v3"),
    v2 = document.getElementById("v2");
  function setFlat(v) {
    if (v === flat) return;
    flat = v;
    auto = false;
    if (v) {
      cam3 = { y: yaw, p: pitch };
      tw = { y: Math.round(yaw / 6.2832) * 6.2832, p: Math.PI / 2 };
    } else tw = { y: cam3.y, p: cam3.p };
    v3.classList.toggle("on", !v);
    v2.classList.toggle("on", v);
    document.getElementById("hint").innerHTML = v
      ? "LEFT CLICK SELECT · LEFT DRAG PAN<br>SCROLL ZOOM · TOP-DOWN 2D VIEW"
      : HINT3;
  }
  v3.onclick = () => setFlat(false);
  v2.onclick = () => setFlat(true);
  {
    const app = document.getElementById("app");
    for (const [id, cls, ch] of [
      ["dockL", "hideL", ["\u2039", "\u203a"]],
      ["dockR", "hideR", ["\u203a", "\u2039"]],
    ]) {
      const b = document.getElementById(id);
      b.onclick = () => {
        b.textContent = app.classList.toggle(cls) ? ch[1] : ch[0];
      };
    }
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".mn");
      if (b) b.parentElement.classList.toggle("min");
    });
  }
})();
