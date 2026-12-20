// ============================================================
// SHIP LIBRARY: archive browser
// ============================================================
(function () {
  const ALL = [...P, ...F],
    $ = (id) => document.getElementById(id),
    esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
    isP = (o) => P.includes(o),
    find = (n) => ALL.find((x) => x.n === n);
  const row = (k, v, c) =>
    `<div class="r"><span>${k}</span><span${c ? ` class="${c}"` : ""}>${v}</span></div>`;
  const lkId = (id, t) => `<a href="#" data-go="${esc(id)}">${esc(t)}</a>`,
    lk = (o) => lkId(o.n, o.n);
  const near = (o) =>
    P.filter((p) => p !== o)
      .map((p) => [p, dist(o, p)])
      .sort((a, b) => a[1] - b[1]);
  const kind = (o) => (isP(o) ? "Planet" : o.type === "Sol Planet" ? "Planet (Sol)" : o.type);
  const OBJS = F.filter((o) => !o.sol && o.type !== "Outpost"),
    POSTS = F.filter((o) => o.type === "Outpost"),
    SOLS = F.filter((o) => o.sol);
  const catOf = (r) => CATS.find((c) => c.key === r.key),
    cnt = (c) => REG.filter((r) => r.key === c.key).length + (c.key === "gov" ? P.length : 0);
  const FOLD = { _planets: "Charted Planets", _objs: "Objects of Note", _posts: "Outposts" },
    SYS = "The Hedgemonical System";
  let cur = "_home",
    route = decodeURIComponent(location.hash.slice(1)) || "_home";
  function crumbs(id) {
    const c = [],
      a = (t, g) => c.push(g ? lkId(g, t) : `<b>${esc(t)}</b>`),
      o = find(id),
      r = REG.find((x) => x.n === id),
      ct = CATS.find((x) => x.id === id);
    if (o) {
      if (o.sol) a("Sol System", "_sol");
      else {
        const f = isP(o) ? "_planets" : o.type === "Outpost" ? "_posts" : "_objs";
        a(SYS, "_sys");
        a(FOLD[f], f);
      }
      a(o.n);
    } else if (r) {
      a("Archive Home", "_home");
      a(catOf(r).n, catOf(r).id);
      a(r.n);
    } else if (ct) {
      a("Archive Home", "_home");
      a(ct.n);
    } else if (id === "_sys") a(SYS);
    else if (id === "_sol") a("Sol System");
    else if (FOLD[id]) {
      a(SYS, "_sys");
      a(FOLD[id]);
    } else if (id === "_acs") {
      a("Archive Home", "_home");
      a("ACS Standard");
    } else a("Archive Home");
    return c.join(" <i>&gt;</i> ");
  }
  function index() {
    const f = $("lq").value.toLowerCase();
    let h = "";
    const hd = (t) => (h += `<div class="h">${t}</div>`),
      it = (id, n, tag) => {
        if (f && !(n + " " + tag).toLowerCase().includes(f)) return;
        h += `<div data-id="${esc(id)}"${id === cur ? ' class="on"' : ""}><span>${esc(n)}</span><small>${esc(tag)}</small></div>`;
      };
    hd("ARCHIVE");
    it("_home", "Archive Home", "");
    CATS.forEach((c) => it(c.id, c.n, cnt(c)));
    it("_acs", "ACS Standard", "");
    hd("STAR CHARTS");
    it("_sys", SYS, "");
    it("_sol", "Sol System", "");
    hd("RECORDS");
    REG.forEach((r) => it(r.n, r.n, catOf(r).n.split(" ")[0].toUpperCase()));
    hd("CHARTED PLANETS");
    P.forEach((o) => it(o.n, o.n, ""));
    hd("OBJECTS OF NOTE");
    OBJS.forEach((o) => it(o.n, o.n, o.out ? "OUTSIDE LIMIT" : o.type.toUpperCase()));
    hd("OUTPOSTS");
    POSTS.forEach((o) => it(o.n, o.n, ""));
    hd("SOL SYSTEM");
    SOLS.forEach((o) => it(o.n, o.n, o.type === "Star" ? "STAR" : ""));
    $("llist").innerHTML = h;
  }
  function where(o) {
    const n = near(o),
      c = o.type === "Comet";
    let h =
      "<h3>LOCATION</h3>" +
      row("POSITION", c ? "Variable (orbiting)" : `${o.x}, ${o.y}, ${o.z}`) +
      row("REGION", regionOf(o));
    if (o.links) h += row("LANE", o.links.map(lk).join(" ↔ "));
    if (o.link) h += row("LINKED TO", lk(find(o.link)));
    h +=
      "<h3>NEAREST PLANETS</h3>" +
      n
        .slice(0, isP(o) ? 5 : 3)
        .map(([p, d]) => row(lk(p), d.toFixed(1) + " ly"))
        .join("");
    if (isP(o))
      h += row("<i>farthest</i>", lk(n[n.length - 1][0]) + " — " + n[n.length - 1][1].toFixed(1) + " ly");
    const rl = REG.filter((r) => r.planet === o.n || r.loc === o.n);
    if (rl.length) h += "<h3>ARCHIVE RECORDS</h3>" + rl.map((r) => row(lkId(r.n, r.n), catOf(r).n)).join("");
    return h + `<div class="mut"><a href="#" data-nav="${esc(o.n)}">SHOW ON NAV MAP ›</a></div>`;
  }
  function entry(o) {
    let h = `<h2>${esc(o.n.toUpperCase())}</h2>`,
      i = P.indexOf(o);
    if (i >= 0) {
      const [st, pop, spc] = PLN[i];
      h += row("CLASS", "Planet");
      if (st === "X") h += '<div class="note red">NO PUBLIC RECORD.</div>';
      else if (st === "R")
        h +=
          row("STATUS", "R — Restricted") +
          '<div class="note">Access requires Vanguard authorization. No further data available.</div>';
      else {
        h += row("STATUS", st + " — " + ACS[st][0]) + row("POPULATION", pop + " · " + POPT[pop]);
        if (spc) h += row("SPECIES", spc + " · " + spName(spc));
        h += `<div class="note">${ACS[st][1]}</div>`;
      }
      if (LORE[o.n]) h += `<div class="lore">${LORE[o.n]}</div>`;
    } else
      h +=
        row("CLASS", kind(o)) +
        (SOL[o.n] || []).map(([k, v]) => row(k, v)).join("") +
        `<div class="note">${o.desc}</div>`;
    return h + where(o);
  }
  function rec(r) {
    const pl = find(r.planet),
      lo = find(r.loc);
    return (
      `<h2>${esc(r.n.toUpperCase())}</h2>` +
      row("FILE", catOf(r).n) +
      row("TYPE", r.role) +
      row("STATUS", r.status) +
      (pl ? row("WORLD", lk(pl)) : "") +
      (lo
        ? row(r.key === "lost" ? "LAST SEEN" : r.key === "threat" ? "OPERATES NEAR" : "BASED AT", lk(lo))
        : "") +
      `<div class="note">${r.desc}</div>` +
      (r.sample
        ? '<div class="mut">SAMPLE RECORD. A placeholder showing the format. Replace it in REG in data.js.</div>'
        : "")
    );
  }
  function cat(c) {
    let h = `<h2>${c.n.toUpperCase()}</h2><div class="note">${c.d}</div>`;
    if (c.key === "gov")
      h +=
        "<h3>BY WORLD</h3>" +
        P.map((p, i) => row(lk(p), GOVT[PLN[i][0]], "RX".includes(PLN[i][0]) ? "red" : "")).join("");
    const rs = REG.filter((r) => r.key === c.key);
    return (
      h +
      `<h3>FILED RECORDS (${rs.length})</h3>` +
      (rs.length
        ? rs.map((r) => row(lkId(r.n, r.n), r.status)).join("")
        : '<div class="note">No records filed.</div>')
    );
  }
  const folder = (t, a, f) => `<h2>${t.toUpperCase()}</h2>` + a.map((o) => row(lk(o), f(o))).join("");
  const IDX = [
    ["_sys", SYS, "Charted planets, outposts and anomalies.", ""],
    ["_sol", "Sol System", "Humanity\u2019s origin, now lost.", ""],
    ...CATS.map((c) => [c.id, c.n, c.d, cnt(c)]),
    ["_acs", "ACS Standard", "How every world is classified.", ""],
  ];
  const SHELF = [
    ["STAR CHARTS", ["_sys", "_sol"]],
    ["PEOPLE & POWER", ["_mil", "_gov", "_pol"]],
    ["DISORDER & DANGER", ["_gang", "_threat"]],
    ["THE MISSING", ["_lost"]],
    ["REFERENCE", ["_acs"]],
  ];
  const home = () =>
    `<h2>SHIP LIBRARY</h2><div class="note">Archive terminal online. Records match the Nav Computer.</div><div class="lore"><b>LOG:</b> Earth is destroyed. All survivors were transferred to Arcker.</div>` +
    SHELF.map(
      ([t, ids]) =>
        `<h3>${t}</h3>` +
        ids
          .map((id) => {
            const x = IDX.find((y) => y[0] === id);
            return row(lkId(id, x[1]), x[2] + (x[3] !== "" ? ` <i>(${x[3]})</i>` : ""));
          })
          .join(""),
    ).join("");
  const sys = () =>
    `<h2>THE HEDGEMONICAL SYSTEM</h2><div class="note">${P.length} charted planets, ${POSTS.length} waystation outposts, and a scattering of anomalies, all measured outward from ${lk(find("Aurelion"))}. Beyond the System Limit lies uncharted space.</div>` +
    row(lkId("_planets", "Charted Planets"), P.length) +
    row(lkId("_objs", "Objects of Note"), OBJS.length) +
    row(lkId("_posts", "Outposts"), POSTS.length);
  const sol = () =>
    `<h2>SOL SYSTEM</h2><div class="note">Humanity\u2019s original home, far out at the edge of the chart. Earth was destroyed and every survivor was moved to ${lk(find("Arcker"))}.</div>` +
    SOLS.map((o) => row(lk(o), (SOL[o.n] || [["", ""]])[0][1])).join("");
  const acs = () => {
    let h =
      '<h2>ASCENDANT CARTOGRAPHIC STANDARD</h2><div class="note">The Hegemony\'s classification scheme for every charted world.</div><h3>STATUS</h3>';
    for (const k in ACS) if (k !== "X") h += row(k + " — " + ACS[k][0], ACS[k][1]);
    return (
      h +
      "<h3>POPULATION INDEX</h3>" +
      POPT.map((t, i) => row(i, t)).join("") +
      "<h3>SPECIES CODES</h3>" +
      Object.entries(SPC)
        .map(([k, v]) => row(k, v))
        .join("") +
      row("NAT-#", "Native species, unnamed (discovery #)")
    );
  };
  const PG = {
    _home: home,
    _sys: sys,
    _sol: sol,
    _acs: acs,
    _planets: () => folder("Charted Planets", P, (o) => ""),
    _objs: () => folder("Objects of Note", OBJS, (o) => o.type),
    _posts: () => folder("Outposts", POSTS, (o) => o.links.map((x) => x.n).join(" ↔ ")),
    ...Object.fromEntries(CATS.map((c) => [c.id, () => cat(c)])),
  };
  function show() {
    let id = route;
    const o = find(id),
      r = REG.find((x) => x.n === id);
    if (!o && !r && !PG[id]) id = "_home";
    cur = id;
    $("page").innerHTML = o ? entry(o) : r ? rec(r) : PG[id]();
    $("crumbs").innerHTML = crumbs(id);
    $("page").scrollTop = 0;
    index();
  }
  const go = (id) => {
    route = id;
    show();
  };
  window.libOpen = go;
  $("llist").onclick = (e) => {
    const d = e.target.closest("[data-id]");
    if (d) go(d.dataset.id);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-go]");
    if (a) {
      e.preventDefault();
      go(a.dataset.go);
    }
  });
  $("lq").oninput = index;
  show();
})();
