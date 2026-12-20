// ============================================================
// HOME SCREEN: status, fuel, course, alerts, journey log
// ============================================================
(function () {
  const $ = (id) => document.getElementById(id),
    esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"),
    find = (n) => ALLO.find((x) => x.n === n),
    isP = (o) => P.includes(o);
  const cv = $("hc"),
    g = cv.getContext("2d"),
    view = { z: 1, px: 0, py: 0 },
    stack = [];
  let W = 0,
    H = 0,
    R = null,
    rk = "";
  const HAZ = {
    "Black Hole": "extreme gravity",
    "Ion Storm": "electronics fail inside",
    "Asteroid Belt": "collision risk",
    Pulsar: "radiation beams",
    Nebula: "sensors unreliable",
    Wormhole: "transit hazard",
    "Derelict Station": "unknown power signature",
  };
  const lvl = (v) => (v >= 80 ? ["NOMINAL", ""] : v >= 30 ? ["DEGRADED", "hot"] : ["CRITICAL", "red"]);
  const row = (k, v, c) =>
      `<div class="r"><span>${k}</span><span${c ? ` class="${c}"` : ""}>${v}</span></div>`,
    br = (v, c) => `<div class="br ${c}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>`;
  const fdt = (ts) => new Date(ts).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }),
    etime = (e) => (e.ts ? fdt(e.ts) : "Before departure"),
    en = (n) => "ENTRY " + String(n).padStart(3, "0");
  const entries = () => [...SHIP.log, ...SHIP.userLog].map((e, i) => ({ ...e, n: i + 1 }));
  function alertsFor(a, b, sp) {
    const al = [],
      st = PLN[P.indexOf(b)],
      left = SHIP.fuel.cur - sp.len * SHIP.fuel.perLy;
    for (const o of sp.hits)
      if (HAZ[o.type]) al.push(["hot", `CAUTION: course passes ${esc(o.n)} (${o.type}): ${HAZ[o.type]}.`]);
    if (HAZ[b.type]) al.push(["hot", `Destination is a ${b.type}: ${HAZ[b.type]}.`]);
    if (st && st[0] === "R") al.push(["red", "DESTINATION RESTRICTED: Vanguard authorization required."]);
    if (st && st[0] === "X") al.push(["red", "DESTINATION HAS NO PUBLIC RECORD."]);
    if (regionOf(b).startsWith("Outside"))
      al.push(["red", "Destination lies outside the Hedgemonical System Limit."]);
    if (left < 0) al.push(["red", "INSUFFICIENT FUEL for this course."]);
    return al;
  }
  const sysAlerts = () =>
    SHIP.systems.filter((s) => s[1] < 80).map(([n, v]) => [lvl(v)[1], `${n} ${lvl(v)[0]} (${v}%).`]);
  const alHtml = (al) =>
    al.length
      ? al.map(([c, t]) => `<div class="a ${c}">⚠ ${t}</div>`).join("")
      : '<div class="dim">No active alerts.</div>';
  // ---- map view (zoom + pan)
  function updZ() {
    $("hZl").textContent = view.z.toFixed(1) + "×";
  }
  function zoomAt(mx, my, f) {
    const z = view.z,
      nz = Math.max(0.3, Math.min(80, z * f)),
      cx = W / 2,
      cy = H / 2,
      bx = (mx - view.px - cx) / z + cx,
      by = (my - view.py - cy) / z + cy;
    view.px = mx - cx - (bx - cx) * nz;
    view.py = my - cy - (by - cy) * nz;
    view.z = nz;
    updZ();
  }
  function resetView() {
    view.z = 1;
    view.px = view.py = 0;
    updZ();
  }
  function fit() {
    if (!R || !W) return;
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (const p of R.sp.pts) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      z0 = Math.min(z0, p[2]);
      z1 = Math.max(z1, p[2]);
    }
    const wide = W > 760,
      l = wide ? 280 : 20,
      r = wide ? 330 : 20,
      t = wide ? 70 : 20,
      b = wide ? 110 : 20,
      aw = W - l - r - 60,
      ah = H - t - b - 60,
      rx = Math.max(x1 - x0, 40),
      rz = Math.max(z1 - z0, 40);
    R.s = Math.max(0.001, Math.min(aw / rx, ah / rz));
    R.ox = l + 30 + (aw - rx * R.s) / 2 - x0 * R.s;
    R.oz = t + 30 + (ah - rz * R.s) / 2 - z0 * R.s;
  }
  function rs() {
    const d = devicePixelRatio || 1;
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = W * d;
    cv.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    fit();
  }
  // ---- panels
  function refresh() {
    const r = SHIP.route,
      a = r && find(r.from),
      b = r && find(r.to);
    R = a && b ? { a, b, sp: spiralPath(a, b), d: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) } : null;
    $("hHail").hidden = !!R;
    const k = R ? r.from + ">" + r.to + "#" + r.rec : "";
    if (k !== rk) {
      rk = k;
      resetView();
    }
    fit();
    $("hShip").textContent = SHIP.name + " · " + SHIP.reg;
    $("hSys").innerHTML = SHIP.systems
      .map(([n, v]) => {
        const [w, c] = lvl(v);
        return row(n, `<span class="${c}">${w}</span> ${v}%`) + br(v, c);
      })
      .join("");
    const f = SHIP.fuel,
      fp = (f.cur / f.max) * 100,
      fc = fp >= 40 ? "" : fp >= 15 ? "hot" : "red",
      use = R ? R.sp.len * f.perLy : 0,
      left = f.cur - use;
    $("hFuel").innerHTML =
      row("TANK", `${f.cur.toFixed(0)} / ${f.max}`) +
      br(fp, fc) +
      (R
        ? row("EST. USE", use.toFixed(1)) +
          row("ON ARRIVAL", Math.max(0, left).toFixed(1), left < 0 ? "red" : left < f.max * 0.15 ? "hot" : "")
        : '<div class="dim">No course set.</div>');
    const al = [...(R ? alertsFor(R.a, R.b, R.sp) : []), ...sysAlerts()];
    $("hAlert").innerHTML = alHtml(al);
    const w = al.some((x) => x[0] === "red")
      ? ["ALERT", "bad"]
      : al.length
        ? ["CAUTION", "warn"]
        : ["ALL SYSTEMS NOMINAL", ""];
    $("hState").textContent = w[0];
    $("hState").className = w[1];
    $("hCourse").innerHTML = R
      ? row("FROM", esc(R.a.n)) +
        row("TO", esc(R.b.n)) +
        row("DIRECT", R.d.toFixed(1) + " ly") +
        row("PATH", R.sp.len.toFixed(1) + " ly") +
        row("ETA", fmt(R.sp.len / SHIP.cruise), "hot") +
        row("VIA", R.sp.hits.length ? R.sp.hits.map((o) => esc(o.n)).join(", ") : "nothing in range") +
        '<button class="btn" data-act="clear">CLEAR COURSE</button>'
      : '<div class="dim">No course set. Plot one in the Nav Computer and press SET COURSE.</div>';
    $("hLog").innerHTML = entries()
      .slice(-4)
      .reverse()
      .map(
        (e) =>
          `<div><small>${en(e.n)}</small>${esc(e.txt.slice(0, 70))}${e.txt.length > 70 ? "…" : ""}</div>`,
      )
      .join("");
    if (stack.length) showOv(1);
  }
  // ---- fuel / battery icons
  function batt(p, used, cls) {
    p = Math.max(0, Math.min(100, p));
    const c = p >= 40 ? "#5dffb0" : p >= 15 ? "#ffc857" : "#ff6a5a";
    let s = `<svg viewBox="0 0 216 80" class="batt ${cls || ""}"><rect x="2" y="6" width="198" height="68" rx="7" fill="none" stroke="${c}" stroke-width="3"/><rect x="203" y="27" width="10" height="26" rx="2" fill="${c}"/>`;
    for (let i = 0; i < 10; i++) {
      const x = 9 + i * 18.5,
        fr = Math.max(0, Math.min(1, p / 10 - i));
      if (used > 0 && p < (i + 1) * 10 && p + used > i * 10)
        s += `<rect x="${x}" y="14" width="16" height="52" rx="2" fill="rgba(255,106,90,.12)" stroke="#ff6a5a" stroke-width="1.5" stroke-dasharray="3 2"/>`;
      if (fr > 0)
        s += `<rect x="${x}" y="14" width="${16 * fr}" height="52" rx="2" fill="${c}"${p < 15 && i === Math.ceil(p / 10) - 1 ? ' class="blink"' : ""}/>`;
    }
    return s + "</svg>";
  }
  const DROP =
    '<svg viewBox="0 0 24 32" class="drop"><path d="M12 2C12 2 3 14 3 20a9 9 0 0 0 18 0C21 14 12 2 12 2Z" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>';
  // ---- full screens
  const SCR = {
    status: () => {
      const w = SHIP.systems.reduce((m, s) => Math.min(m, s[1]), 100),
        al = sysAlerts();
      return {
        t: "SHIP STATUS",
        h:
          row("VESSEL", esc(SHIP.name)) +
          row("REGISTRY", esc(SHIP.reg)) +
          row("OVERALL", `<span class="${lvl(w)[1]}">${lvl(w)[0]}</span>`) +
          row("ACTIVE FAULTS", al.length || "None") +
          SHIP.systems
            .map(
              ([n, v, d]) =>
                `<div class="blk">${row(n, `<span class="${lvl(v)[1]}">${lvl(v)[0]} · ${v}%</span>`)}${br(v, lvl(v)[1])}<div class="dim">${esc(d || "")}</div></div>`,
            )
            .join(""),
      };
    },
    fuel: () => {
      const f = SHIP.fuel,
        fp = (f.cur / f.max) * 100,
        c = fp >= 40 ? "" : fp >= 15 ? "hot" : "red";
      const lp = R ? (Math.max(0, f.cur - R.sp.len * f.perLy) / f.max) * 100 : 0,
        up = R ? Math.min(((R.sp.len * f.perLy) / f.max) * 100, fp) : 0;
      let h =
        `<div class="ficons"><div><div class="cap">${DROP} NOW</div>${batt(fp, 0)}<div>${fp.toFixed(0)}%</div></div>` +
        (R
          ? `<div><div class="cap">${DROP} ON ARRIVAL</div>${batt(lp, up)}<div>${lp.toFixed(0)}%</div></div>`
          : "") +
        "</div>" +
        row("TANK", `${f.cur.toFixed(1)} / ${f.max}`) +
        row("FILL LEVEL", fp.toFixed(0) + "%", c) +
        row("BURN RATE", f.perLy + " per light year") +
        row("RANGE ON CURRENT FUEL", (f.cur / f.perLy).toFixed(0) + " ly") +
        row("RANGE ON A FULL TANK", (f.max / f.perLy).toFixed(0) + " ly") +
        "<h3>CURRENT COURSE</h3>";
      if (R) {
        const use = R.sp.len * f.perLy,
          left = f.cur - use,
          stops = R.sp.hits.filter((o) => o.type === "Outpost");
        h +=
          row("ROUTE", esc(R.a.n) + " to " + esc(R.b.n)) +
          row("PATH LENGTH", R.sp.len.toFixed(1) + " ly") +
          row("EST. FUEL USE", use.toFixed(1)) +
          row(
            "ON ARRIVAL",
            Math.max(0, left).toFixed(1),
            left < 0 ? "red" : left < f.max * 0.15 ? "hot" : "",
          ) +
          row("REFUEL STOPS ON COURSE", stops.length ? stops.map((o) => esc(o.n)).join(", ") : "None");
        if (left < 0) h += '<div class="red">⚠ INSUFFICIENT FUEL for this course.</div>';
      } else h += '<div class="dim">No course set.</div>';
      return {
        t: "FUEL",
        h:
          h +
          `<h3>ICON KEY</h3><div class="fkey"><div>${batt(80, 0, "sm")} GOOD 40%+</div><div>${batt(25, 0, "sm")} LOW 15 TO 40%</div><div>${batt(8, 0, "sm")} CRITICAL UNDER 15%</div><div>${batt(60, 30, "sm")} DASHED = USED ON COURSE</div></div><div class="dim" style="margin-top:14px">Burn rate is a placeholder. Edit SHIP.fuel in data.js.</div>`,
      };
    },
    log: () => ({
      t: "JOURNEY LOG",
      h:
        '<textarea id="hLogIn" placeholder="Write a new log entry..."></textarea><div class="acts"><button class="btn" data-act="add">ADD ENTRY</button></div>' +
        entries()
          .reverse()
          .map(
            (e) =>
              `<div class="li" data-open="entry" data-arg="${e.n}"><small>${en(e.n)} · ${etime(e)}${e.kind === "course" ? " · COURSE" : ""}</small>${esc(e.txt.split("\n")[0].slice(0, 110))}</div>`,
          )
          .join(""),
    }),
    entry: (a) => {
      const E = entries(),
        e = E.find((x) => x.n == a);
      if (!e) return { t: "JOURNEY LOG", h: "Entry not found." };
      return {
        t: en(e.n),
        h:
          row("RECORDED", etime(e)) +
          row(
            "TYPE",
            e.kind === "course" ? "Course record" : e.kind === "note" ? "Pilot entry" : "System entry",
          ) +
          `<div class="txt">${esc(e.txt)}</div><div class="acts">${e.n > 1 ? `<button class="btn" data-open="entry" data-arg="${e.n - 1}" data-swap>‹ OLDER</button>` : ""}${e.n < E.length ? `<button class="btn" data-open="entry" data-arg="${e.n + 1}" data-swap>NEWER ›</button>` : ""}${e.ref ? `<button class="btn" data-open="rec" data-arg="${e.ref}">VIEW NAVIGATION RECORD</button>` : ""}</div>`,
      };
    },
    recs: () => ({
      t: "DESTINATION RECORD",
      h:
        '<div class="dim">Every course set from the Nav Computer is logged here, newest first.</div>' +
        (SHIP.navLog.length
          ? [...SHIP.navLog]
              .reverse()
              .map(
                (r) =>
                  `<div class="li" data-open="rec" data-arg="${r.id}"><small>RECORD #${String(r.id).padStart(3, "0")} · ${fdt(r.ts)}${SHIP.route && SHIP.route.rec === r.id ? " · ACTIVE" : ""}</small>${esc(r.from)} → ${esc(r.to)} · ${r.direct.toFixed(1)} ly direct</div>`,
              )
              .join("")
          : '<div class="note" style="margin-top:14px">No navigation records yet. Use SET COURSE in the Nav Computer.</div>'),
    }),
    rec: (a) => {
      const r = SHIP.navLog.find((x) => x.id == a),
        A = r && find(r.from),
        B = r && find(r.to);
      if (!r || !A || !B) return { t: "DESTINATION RECORD", h: "Record not found." };
      const sp = spiralPath(A, B),
        al = alertsFor(A, B, sp),
        act = SHIP.route && SHIP.route.rec === r.id;
      return {
        t: "RECORD #" + String(r.id).padStart(3, "0"),
        h:
          row("SET AT", fdt(r.ts)) +
          row("STATUS", act ? "ACTIVE COURSE" : "Past course", act ? "hot" : "") +
          row("FROM", esc(r.from)) +
          row("DESTINATION", esc(r.to)) +
          row("DIRECT DISTANCE", r.direct.toFixed(1) + " ly") +
          row("PATH LENGTH", r.path.toFixed(1) + " ly") +
          row("ESTIMATED TIME", fmt(r.path / SHIP.cruise)) +
          row("EST. FUEL USE", (r.path * SHIP.fuel.perLy).toFixed(1)) +
          row("PASSES THROUGH", r.hits.length ? r.hits.map(esc).join(", ") : "nothing in range") +
          "<h3>ALERTS ON THIS COURSE</h3>" +
          alHtml(al) +
          `<div class="acts"><a class="btn" href="#" data-lib="${esc(r.to)}">OPEN DESTINATION IN LIBRARY</a><a class="btn" href="#" data-nav="${esc(r.to)}">SHOW ON NAV MAP</a></div>`,
      };
    },
  };
  function showOv(keep) {
    const o = stack[stack.length - 1],
      ov = $("hOv");
    ov.hidden = !o;
    if (!o) return;
    const s = SCR[o.k](o.a),
      b = $("hOvB"),
      sc = b.scrollTop;
    $("hOvT").textContent = s.t;
    b.innerHTML = s.h;
    b.scrollTop = keep ? sc : 0;
    $("hOvBack").textContent = stack.length > 1 ? "‹ BACK" : "‹ CLOSE";
  }
  $("hOvBack").onclick = () => {
    stack.pop();
    showOv();
  };
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && stack.length && !$("hm").hidden) {
      stack.pop();
      showOv();
    }
  });
  $("hm").addEventListener("click", (e) => {
    if (stack.length && (e.target.id === "hOv" || e.target.id === "hOvB")) {
      stack.pop();
      showOv();
      return;
    }
    const z = e.target.closest("[data-z]");
    if (z) {
      const k = z.dataset.z;
      if (k === "fit") resetView();
      else zoomAt(W / 2, H / 2, k === "in" ? 1.4 : 1 / 1.4);
      return;
    }
    const c = e.target.closest("[data-act]");
    if (c) {
      if (c.dataset.act === "clear") {
        clearCourse();
        refresh();
      } else {
        const i = $("hLogIn"),
          v = i && i.value.trim();
        if (v) {
          addLog(v);
          refresh();
          showOv();
        }
      }
      return;
    }
    const o = e.target.closest("[data-open]");
    if (o) {
      e.preventDefault();
      const t = { k: o.dataset.open, a: o.dataset.arg };
      if (o.dataset.swap !== undefined) stack[stack.length - 1] = t;
      else stack.push(t);
      showOv();
    }
  });
  // ---- canvas input
  const ptrs = new Map();
  cv.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.15 : 1 / 1.15);
    },
    { passive: false },
  );
  cv.addEventListener("pointerdown", (e) => {
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
  });
  cv.addEventListener("pointermove", (e) => {
    const o = ptrs.get(e.pointerId);
    if (!o) return;
    if (ptrs.size === 1) {
      view.px += e.clientX - o[0];
      view.py += e.clientY - o[1];
    } else if (ptrs.size === 2) {
      const q = [...ptrs].find(([k]) => k !== e.pointerId)[1],
        d0 = Math.hypot(o[0] - q[0], o[1] - q[1]),
        d1 = Math.hypot(e.clientX - q[0], e.clientY - q[1]),
        r = cv.getBoundingClientRect();
      if (d0) zoomAt((e.clientX + q[0]) / 2 - r.left, (e.clientY + q[1]) / 2 - r.top, d1 / d0);
    }
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  });
  for (const t of ["pointerup", "pointercancel"]) cv.addEventListener(t, (e) => ptrs.delete(e.pointerId));
  // ---- draw
  function nice(v) {
    const p = Math.pow(10, Math.floor(Math.log10(v))),
      m = v / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  function draw() {
    requestAnimationFrame(draw);
    if (cv.offsetParent === null) return;
    if (cv.clientWidth !== W || cv.clientHeight !== H) rs();
    g.fillStyle = "#02070a";
    g.fillRect(0, 0, W, H);
    if (!R || !W) return;
    const t = performance.now() / 1000,
      z = view.z,
      cx = W / 2,
      cy = H / 2,
      X = (x) => cx + (R.ox + x * R.s - cx) * z + view.px,
      Z = (q) => cy + (R.oz + q * R.s - cy) * z + view.py,
      se = R.s * z,
      st = nice(110 / se),
      wx = (sx) => ((sx - view.px - cx) / z + cx - R.ox) / R.s,
      wz = (sy) => ((sy - view.py - cy) / z + cy - R.oz) / R.s;
    g.lineWidth = 1;
    g.strokeStyle = "rgba(42,138,99,.2)";
    g.fillStyle = "rgba(42,138,99,.8)";
    g.font = '10px "Courier New",monospace';
    for (let x = Math.floor(wx(0) / st) * st; X(x) < W; x += st) {
      g.beginPath();
      g.moveTo(X(x), 0);
      g.lineTo(X(x), H);
      g.stroke();
    }
    for (let q = Math.floor(wz(0) / st) * st; Z(q) < H; q += st) {
      g.beginPath();
      g.moveTo(0, Z(q));
      g.lineTo(W, Z(q));
      g.stroke();
    }
    g.fillText("GRID " + st + " ly", W > 760 ? 286 : 24, W > 760 ? 64 : H - 8);
    const hit = new Set(R.sp.hits),
      vis = ALLO.filter((o) => o.type !== "Comet" && X(o.x) > 0 && X(o.x) < W && Z(o.z) > 0 && Z(o.z) < H);
    g.font = '11px "Courier New",monospace';
    for (const o of vis) {
      const k = o === R.a || o === R.b || hit.has(o),
        x = X(o.x),
        y = Z(o.z);
      g.fillStyle = isP(o) ? "rgba(93,255,176,.8)" : o.col || "#5dffb0";
      g.globalAlpha = k ? 1 : 0.6;
      g.beginPath();
      g.arc(x, y, isP(o) ? 3 : 2, 0, 6.283);
      g.fill();
      if (k || vis.length <= 28) {
        g.globalAlpha = k ? 1 : 0.45;
        g.fillStyle = k ? "#ffc857" : "#5dffb0";
        g.fillText(o.n.toUpperCase(), x + 7, y + 4);
      }
      g.globalAlpha = 1;
    }
    g.save();
    g.lineCap = "round";
    g.setLineDash([0.1, 9]);
    g.lineDashOffset = -t * 14;
    g.strokeStyle = "#ff3b3b";
    g.lineWidth = 3;
    g.beginPath();
    R.sp.pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), Z(p[2])) : g.moveTo(X(p[0]), Z(p[2]))));
    g.stroke();
    g.restore();
    g.strokeStyle = "#ff3b3b";
    g.lineWidth = 1.5;
    for (const o of hit) {
      g.beginPath();
      g.arc(X(o.x), Z(o.z), 9, 0, 6.283);
      g.stroke();
    }
    g.strokeStyle = "#ffc857";
    g.strokeRect(X(R.a.x) - 7, Z(R.a.z) - 7, 14, 14);
    g.strokeStyle = "#ff3b3b";
    g.beginPath();
    g.arc(X(R.b.x), Z(R.b.z), 13 + 2 * Math.sin(t * 4), 0, 6.283);
    g.stroke();
  }
  setInterval(() => ($("hClock").textContent = "SHIP TIME " + new Date().toTimeString().slice(0, 8)), 1000);
  addEventListener("resize", rs);
  window.homeRefresh = () => {
    refresh();
  };
  refresh();
  rs();
  updZ();
  draw();
})();
