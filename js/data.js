// ============================================================
// SHARED DATA: planets, objects, outposts, Sol, ACS records (PLN), archive records (REG), ship state (SHIP), flight-path maths. EDIT DATA HERE.
// ============================================================
// SHARED SHIP DATA. Single source of truth for Home, the Nav Computer and the Library.
// Edit planets, objects, outposts and ACS records here and both systems update.
const raw = [
  ["Arcker", 38, 8, -18],
  ["Beldaruit", 44, 12, -22],
  ["Caslleneux", 41, 4, -26],
  ["Darbelyn", -30, 22, 40],
  ["Elyndenter", 70, -30, 15],
  ["Fymte", -65, 10, -35],
  ["Gymentie", 15, 55, 30],
  ["Halleux", -20, -48, 10],
  ["Ildassta", 85, 25, -50],
  ["Jenerdaf", -80, -20, 45],
  ["Keptemin", 5, -70, -45],
  ["Luyre", -45, 60, -10],
  ["Megreyen", 60, 45, 50],
  ["Nox", -10, 5, -85],
  ["Orelessta", -90, 40, -20],
  ["Pejerua", 30, -45, 70],
  ["Quartos", -55, -60, -60],
  ["Ros", 95, -5, 30],
  ["Salba", -25, 30, 75],
  ["Tuferin", 50, -70, -30],
  ["Undertath", -70, 70, 35],
  ["Vlder", 36, 14, -24],
  ["Won", 0, -20, -30],
  ["Xynbote", -40, -10, 95],
  ["Ygnte", 75, 60, -5],
  ["Zelda", -100, -55, 5],
];
const CL = new Set(["Arcker", "Beldaruit", "Caslleneux", "Vlder"]),
  c0 = [39.7, 9.5, -22.5],
  S = 1.7,
  r1 = (v) => Math.round(v * 10) / 10;
const P = raw.map(([n, x, y, z]) =>
  CL.has(n)
    ? { n, x: r1(c0[0] * S + x - c0[0]), y: r1(c0[1] * S + y - c0[1]), z: r1(c0[2] * S + z - c0[2]) }
    : { n, x: r1(x * S), y: r1(y * S), z: r1(z * S) },
);
// Arcker, Beldaruit, Caslleneux and Vlder: neighbours, but spaced well apart (about 55-80 ly between each pair)
const OV = {
  Arcker: [40, 12, -10],
  Beldaruit: [105, 30, -35],
  Caslleneux: [70, 0, -85],
  Vlder: [60, 50, -60],
};
P.forEach((o) => {
  if (OV[o.n]) {
    o.x = OV[o.n][0];
    o.y = OV[o.n][1];
    o.z = OV[o.n][2];
  }
});
const SC = 1.3;
P.forEach((o) => {
  o.x = r1(o.x * SC);
  o.y = r1(o.y * SC);
  o.z = r1(o.z * SC);
});
const AR = P.find((o) => o.n === "Arcker");
const LORE = {
  Arcker: "REFUGE WORLD: after Earth was destroyed, every surviving inhabitant was transferred here.",
};
// ---- space objects
const gs = () => Math.random() + Math.random() + Math.random() - 1.5;
const F = [
  {
    n: "Kessler Belt",
    type: "Asteroid Belt",
    col: "#c9a27a",
    desc: "A dense ring of rock and ice, tilted off the galactic plane. Hazardous to unshielded ships; rich in ore.",
    c: { x: -100, y: -70, z: -160 },
  },
  {
    n: "Crimson Veil",
    type: "Nebula",
    col: "#ff5c9a",
    desc: "A vast glowing cloud of ionized gas. Sensors are unreliable inside.",
    x: -250,
    y: 60,
    z: -200,
  },
  {
    n: "The Maw",
    type: "Black Hole",
    col: "#ff9a3c",
    desc: "Stellar-mass black hole with a bright accretion disc. Keep well clear.",
    x: 250,
    y: -90,
    z: -210,
  },
  {
    n: "PSR Ember",
    type: "Pulsar",
    col: "#7fd8ff",
    desc: "A rapidly spinning neutron star sweeping radiation beams across space.",
    x: -260,
    y: -120,
    z: 170,
  },
  {
    n: "Vagrant",
    type: "Comet",
    col: "#bff3ff",
    desc: "A long-period comet on a wide orbit through the system. Position changes over time.",
    x: 0,
    y: 0,
    z: 0,
  },
  {
    n: "Gate Alpha",
    type: "Wormhole",
    col: "#b58cff",
    desc: "One mouth of a stable wormhole. Linked to Gate Omega.",
    x: 170,
    y: 110,
    z: 230,
    link: "Gate Omega",
  },
  {
    n: "Gate Omega",
    type: "Wormhole",
    col: "#b58cff",
    desc: "The far mouth of the wormhole linked to Gate Alpha.",
    x: -190,
    y: -150,
    z: -240,
    link: "Gate Alpha",
  },
  {
    n: "Outpost Null",
    type: "Derelict Station",
    col: "#e8fff4",
    desc: "An abandoned station drifting silent. Faint power signature detected.",
    x: -20,
    y: -170,
    z: -60,
  },
  {
    n: "Wanderer",
    type: "Rogue Planet",
    col: "#7a8f9a",
    desc: "A cold planet with no star, drifting between systems.",
    x: 230,
    y: 150,
    z: 90,
  },
  {
    n: "Static Tempest",
    type: "Ion Storm",
    col: "#5aa8ff",
    desc: "A churning region of charged particles. Electronics fail inside.",
    x: 80,
    y: 150,
    z: -230,
  },
];
for (const o of F) {
  o.x *= SC;
  o.y *= SC;
  o.z *= SC;
  if (o.c) {
    o.c.x *= SC;
    o.c.y *= SC;
    o.c.z *= SC;
  }
}
const S0 = { x: 6400, y: 210, z: 4550 };
const K = 3,
  so = (n, r, ang, col, rad, ex, desc) => {
    r *= K;
    rad *= 2;
    return Object.assign(
      {
        n,
        type: "Sol Planet",
        sol: true,
        col,
        rad,
        desc,
        x: r1(S0.x + r * Math.cos(ang)),
        y: r1(S0.y + Math.sin(ang * 3) * 1.5),
        z: r1(S0.z + r * Math.sin(ang)),
      },
      ex || {},
    );
  };
F.push(
  {
    n: "Aurelion",
    type: "Star",
    col: "#6aa6ff",
    pal: ["rgba(200,225,255,.8)", "rgba(74,140,255,.75)", "rgba(50,110,255,.2)", "rgba(30,70,255,0)"],
    rad: 12,
    key: true,
    desc: "The central sun of the map, a dim, steady blue star. Every charted route is measured outward from here.",
    x: 0,
    y: 0,
    z: 0,
  },
  {
    n: "Sol",
    type: "Star",
    sol: true,
    key: true,
    col: "#fff0a0",
    rad: 16,
    desc: "Humanity's original star, far out at the edge of the chart. Its system was the cradle of the species.",
    x: S0.x,
    y: S0.y,
    z: S0.z,
  },
  so("Mercury", 6, 0.5, "#b5a79a", 1.6, 0, "Scorched innermost world of the Sol system."),
  so("Venus", 10, 2, "#e8c07a", 2.2, 0, "Cloud-wrapped furnace world, second from Sol."),
  so(
    "Earth",
    15,
    4,
    "#4aa3ff",
    2.8,
    { ruin: true, key: true },
    "Humanity's homeworld, now a shattered debris field. Every surviving inhabitant was transferred to Arcker before the end.",
  ),
  so("Mars", 20, 1, "#d2623c", 2, 0, "The red world. Its old colonies stand empty."),
  {
    n: "Sol Main Belt",
    type: "Asteroid Belt",
    sol: true,
    col: "#c9a27a",
    desc: "The old asteroid belt between Mars and Jupiter, still full of rock.",
    x: S0.x + 28 * K,
    y: S0.y,
    z: S0.z,
  },
  so("Jupiter", 38, 5.2, "#d9b48c", 5.5, 0, "Gas giant, king of the Sol system, with a swarm of moons."),
  so("Saturn", 50, 3, "#e3d29a", 4.8, { ring: true }, "Ringed gas giant."),
  so("Uranus", 62, 0.2, "#8fe0e6", 3.4, 0, "Pale ice giant tipped on its side."),
  so("Neptune", 72, 2.4, "#4a6bff", 3.3, 0, "Distant, windswept ice giant."),
  so("Pluto", 84, 5, "#c8b6a6", 1.4, 0, "Small frozen world at the rim of the system."),
);
F.push({
  n: "Ancient Prison",
  type: "Ancient Structure",
  col: "#b8c2c8",
  desc: "A vast grey cuboid drifting alone past Gate Alpha and Gate Omega, beyond the Hedgemonical System Limit. It exists outside the system and was never part of it. It is older than any record. Whatever it holds was sealed in, and the seals were never meant to be opened from the outside.",
  x: -445,
  y: -81,
  z: 445,
  out: true,
});
const OUT = [
  ["Haven’s Rest", "Arcker", "Beldaruit"],
  ["Kestrel Watch", "Arcker", "Vlder"],
  ["Lantern Post", "Vlder", "Caslleneux"],
  ["Ironbridge", "Beldaruit", "Ildassta"],
  ["Salt Hollow", "Caslleneux", "Won"],
  ["Cairn Station", "Won", "Nox"],
  ["Ashgate", "Won", "Halleux"],
  ["Tallow Dock", "Halleux", "Keptemin"],
  ["Verge Point", "Keptemin", "Tuferin"],
  ["Quiet Harbor", "Tuferin", "Elyndenter"],
  ["Redline Depot", "Elyndenter", "Ros"],
  ["Pale Beacon", "Ros", "Megreyen"],
  ["Drift Anchorage", "Megreyen", "Ygnte"],
  ["Stonewake", "Gymentie", "Megreyen"],
  ["Brasswind", "Gymentie", "Luyre"],
  ["Last Light", "Luyre", "Orelessta"],
  ["Marrow Yard", "Orelessta", "Fymte"],
  ["Tinker’s Rest", "Fymte", "Quartos"],
  ["Vesper Gate", "Darbelyn", "Salba"],
  ["Coldfire Dock", "Darbelyn", "Jenerdaf"],
  ["Gannet Reach", "Jenerdaf", "Xynbote"],
  ["Hollow Spur", "Xynbote", "Salba"],
  ["Nightjar", "Luyre", "Undertath"],
  ["Sable Crossing", "Pejerua", "Elyndenter"],
];
F.push(
  ...OUT.map(([n, a, b], i) => {
    const A = P.find((o) => o.n === a),
      B = P.find((o) => o.n === b),
      t = 0.4 + ((i * 0.37) % 1) * 0.2;
    return {
      n,
      type: "Outpost",
      col: "#ffc857",
      links: [A, B],
      desc: "A small waystation on the lane between " + a + " and " + b + ". Fuel, repairs, and rumours.",
      x: r1(A.x + (B.x - A.x) * t + ((i % 3) - 1) * 9),
      y: r1(A.y + (B.y - A.y) * t + (((i * 5) % 7) - 3) * 3),
      z: r1(A.z + (B.z - A.z) * t + (((i * 7) % 5) - 2) * 6),
    };
  }),
);
{
  const c = F[0].c;
  F[0].x = c.x + 95 * SC;
  F[0].y = c.y;
  F[0].z = c.z;
}
// ---- Destination log (Ascendant Cartographic Standard)
const ACS = {
  S: ["Sovereign", "Full Hegemony member world. Citizens have rights."],
  P: ["Protectorate", "Under Hegemony governance. Limited rights. Resource-contributing."],
  F: ["Frontier", "Unclaimed or newly contacted. Under observation."],
  D: ["Desolate", "No significant population. Catalogued for potential use."],
  R: ["Restricted", "Access requires Vanguard clearance. Reason not publicly stated."],
  X: ["Expunged", "Officially does not exist. Removed from public star charts."],
};
const POPT = [
  "Uninhabited",
  "Fewer than 10,000",
  "10,000 \u2013 999,999",
  "1M \u2013 99M",
  "100M \u2013 9.9B",
  "10B \u2013 999B",
  "Uncounted / Suppressed data",
];
const SPC = {
  HUM: "Human",
  MIX: "Multiple species, none dominant",
  NON: "No sapient species present",
  UNK: "Unknown (survey incomplete or classified)",
  ELD: "Eldritch presence detected",
};
const spName = (c) =>
  c.startsWith("NAT-") ? "Native species, unnamed (discovery #" + c.slice(4) + ")" : SPC[c] || c;
// per planet, in alphabetical order (Arcker = row 1): [status, population index, species, note, true classification]
const PLN = [
  ["S", 5, null, "The homeworld. Hegemony seat of power."],
  ["S", 4, null, "Secondary core world. Wealthy, loyal."],
  ["S", 3, null, "Tertiary core world. Military academy planet."],
  ["P", 4, "HUM", "Major resource contributor. HUM population. Restless."],
  ["P", 3, "NAT-1", "NAT-1 dominant species. \u201cCooperative.\u201d"],
  ["P", 3, "MIX", "MIX population. Trade hub. Useful as cover."],
  ["P", 2, "NAT-2", "NAT-2. Stripped of most leadership."],
  ["P", 2, "HUM", "HUM diaspora population. Technically volunteers."],
  ["F", 1, "NAT-3", "Recently contacted. NAT-3. Conclave very interested."],
  ["F", 0, "NON", "Surveyed. Flagged for future use."],
  ["F", 1, "UNK", "UNK. Survey teams keep going silent."],
  ["D", 0, "NON", "Rich in raw materials. Extraction imminent."],
  ["D", 0, "NON", "Formerly inhabited. \u201cNatural disaster.\u201d"],
  ["D", 0, "NON", "Extreme environment. Occasional research outpost."],
  ["R", 6, null, "Act 2 planet. No public data.", "LAB-?"],
  ["R", 2, null, "Prison network hub. The ancient facility is here."],
  ["R", 1, null, "Unknown. Vanguard patrols heavy."],
  ["R", 0, null, "\u201cEnvironmental hazard.\u201d"],
  ["R", 3, null, "Officially quarantined for 30 years."],
  ["D", 0, "NON", "Former Frontier world. Something went wrong."],
  ["D", 0, "NON", "Debris field. Was a planet."],
  ["X", 6, null, "Earth. Not on any public chart."],
  ["X", 1, null, "Remnant population. No one is supposed to know they survived."],
  ["X", 0, "NON", "Former CON site. Closed.", "CON-\u2205"],
  ["X", 2, null, "The Hegemony\u2019s largest secret. Even most Marshals don\u2019t have clearance."],
  ["R", null, "ELD", "No population index filed. Conclave records only."],
];
const regionOf = (o) =>
  o.sol
    ? "Sol System"
    : o.out || Math.hypot(o.x, o.y, o.z) > 400 * SC
      ? "Outside the Hedgemonical System Limit"
      : "Hedgemonical System";
// ---- Sol System basic facts (shown in the Library and in the Nav info panel)
const SOL = {
  Sol: [
    ["CLASS", "G2V yellow dwarf star"],
    ["AGE", "About 4.6 billion years"],
    ["PLANETS", "8, plus several dwarf planets"],
  ],
  Mercury: [
    ["CLASS", "Terrestrial, airless"],
    ["ORBIT", "0.39 AU from Sol"],
    ["MOONS", "None"],
  ],
  Venus: [
    ["CLASS", "Terrestrial, toxic atmosphere"],
    ["ORBIT", "0.72 AU from Sol"],
    ["MOONS", "None"],
  ],
  Earth: [
    ["CLASS", "Terrestrial, destroyed"],
    ["ORBIT", "1.00 AU from Sol"],
    ["MOONS", "Luna (now debris)"],
    ["SURVIVORS", "All relocated to Arcker"],
  ],
  Mars: [
    ["CLASS", "Terrestrial, cold desert"],
    ["ORBIT", "1.52 AU from Sol"],
    ["MOONS", "2 (Phobos, Deimos)"],
    ["COLONIES", "Abandoned"],
  ],
  "Sol Main Belt": [
    ["CLASS", "Asteroid belt"],
    ["ORBIT", "2.2 to 3.2 AU from Sol"],
    ["NOTABLE", "Dwarf planet Ceres"],
  ],
  Jupiter: [
    ["CLASS", "Gas giant"],
    ["ORBIT", "5.20 AU from Sol"],
    ["MOONS", "90+ known"],
  ],
  Saturn: [
    ["CLASS", "Gas giant, ringed"],
    ["ORBIT", "9.54 AU from Sol"],
    ["MOONS", "140+ known"],
  ],
  Uranus: [
    ["CLASS", "Ice giant"],
    ["ORBIT", "19.2 AU from Sol"],
    ["MOONS", "28 known"],
  ],
  Neptune: [
    ["CLASS", "Ice giant"],
    ["ORBIT", "30.1 AU from Sol"],
    ["MOONS", "16 known"],
  ],
  Pluto: [
    ["CLASS", "Dwarf planet"],
    ["ORBIT", "39.5 AU from Sol"],
    ["MOONS", "5 known"],
  ],
};
// ---- Archive records. key = category. planet / loc must match a planet or object name (optional).
const GOVT = {
  S: "Sovereign member government",
  P: "Hegemony-appointed administration",
  F: "None recognised (under observation)",
  D: "None",
  R: "RESTRICTED",
  X: "NO PUBLIC RECORD",
};
const CATS = [
  {
    id: "_mil",
    key: "mil",
    n: "Military Leaders",
    d: "Commanders and officers of each world\u2019s forces.",
  },
  { id: "_gov", key: "gov", n: "Governments", d: "The governing body of each charted world." },
  { id: "_pol", key: "pol", n: "Politicians", d: "Elected and appointed officials, councillors and envoys." },
  { id: "_gang", key: "gang", n: "Troublemakers & Gangs", d: "Gangs, syndicates and persons of interest." },
  {
    id: "_threat",
    key: "threat",
    n: "Active Threats",
    d: "Pirates, raiders, wayward ships and other hazards to travel.",
  },
  {
    id: "_lost",
    key: "lost",
    n: "Lost Vessels & Individuals",
    d: "Ships and people whose whereabouts are unknown.",
  },
];
const REG = [
  {
    key: "mil",
    n: "Sample: Academy Commandant",
    planet: "Caslleneux",
    role: "Commandant, military academy",
    status: "Active",
    desc: "Placeholder entry showing the record format.",
    sample: 1,
  },
  {
    key: "pol",
    n: "Sample: Colonial Envoy",
    planet: "Fymte",
    role: "Hegemony envoy",
    status: "Serving",
    desc: "Placeholder entry showing the record format.",
    sample: 1,
  },
  {
    key: "gang",
    n: "Sample: Dockside Syndicate",
    planet: "Halleux",
    loc: "Tallow Dock",
    role: "Smuggling ring",
    status: "Under watch",
    desc: "Placeholder entry showing the record format.",
    sample: 1,
  },
  {
    key: "threat",
    n: "Sample: Raider Band",
    loc: "Kessler Belt",
    role: "Space pirates",
    status: "Active",
    desc: "Placeholder entry showing the record format.",
    sample: 1,
  },
  {
    key: "threat",
    n: "Sample: Drifting Freighter",
    loc: "Static Tempest",
    role: "Wayward ship",
    status: "Active",
    desc: "Placeholder entry showing the record format.",
    sample: 1,
  },
  {
    key: "lost",
    n: "Sample: Lost Survey Vessel",
    loc: "Crimson Veil",
    role: "Vessel",
    status: "Missing",
    desc: "Placeholder entry showing the record format.",
    sample: 1,
  },
  {
    key: "lost",
    n: "Sample: Missing Surveyor",
    planet: "Keptemin",
    loc: "Outpost Null",
    role: "Individual",
    status: "Missing",
    desc: "Placeholder entry showing the record format.",
    sample: 1,
  },
];
const ALLO = [...P, ...F];
// ---- Ship state. Edit the placeholders below. route, userLog and navLog are saved in the browser automatically.
const SHIP = {
  name: "UNNAMED VESSEL",
  reg: "Hegemony registry pending",
  cruise: 1,
  systems: [
    ["HULL", 100, "Structural integrity of the frame and outer plating."],
    ["SHIELDS", 100, "Deflector grid against debris, radiation and weapons fire."],
    ["REACTOR", 100, "Primary power generation for every ship system."],
    ["ENGINES", 100, "Main drive and manoeuvring thrusters."],
    ["LIFE SUPPORT", 100, "Air, water, pressure and temperature for everyone aboard."],
    ["COMMS", 100, "Long-range transceivers and hailing systems."],
    ["SENSORS", 100, "Scanners and the navigation sensor array."],
  ],
  fuel: { cur: 100, max: 100, perLy: 0.05 }, // perLy = fuel units burned per light year (placeholder rate)
  log: [
    { txt: "Earth is destroyed. All survivors were transferred to Arcker." },
    { txt: "Navigation computer and ship library online." },
  ],
  route: null,
  userLog: [],
  navLog: [],
};
try {
  Object.assign(SHIP, JSON.parse(localStorage.getItem("shipState") || "{}"));
} catch (e) {}
function saveShip() {
  try {
    localStorage.setItem(
      "shipState",
      JSON.stringify({ route: SHIP.route, userLog: SHIP.userLog, navLog: SHIP.navLog }),
    );
  } catch (e) {}
}
function addLog(txt) {
  SHIP.userLog.push({ ts: Date.now(), kind: "note", txt });
  saveShip();
}
// Commit a course: creates a navigation record and a journey log entry.
function setCourse(a, b) {
  const sp = spiralPath(a, b),
    rec = {
      id: SHIP.navLog.length + 1,
      ts: Date.now(),
      from: a.n,
      to: b.n,
      direct: Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
      path: sp.len,
      hits: sp.hits.map((o) => o.n),
    };
  SHIP.navLog.push(rec);
  SHIP.route = { from: a.n, to: b.n, rec: rec.id };
  SHIP.userLog.push({
    ts: rec.ts,
    kind: "course",
    ref: rec.id,
    txt: `Course set: ${a.n} to ${b.n}. Direct distance ${rec.direct.toFixed(1)} ly, path length ${rec.path.toFixed(1)} ly.`,
  });
  saveShip();
  return rec;
}
function clearCourse() {
  const r = SHIP.route;
  if (!r) return;
  SHIP.userLog.push({
    ts: Date.now(),
    kind: "course",
    ref: r.rec,
    txt: `Course cleared: ${r.from} to ${r.to}.`,
  });
  SHIP.route = null;
  saveShip();
}
// ---- Flight path maths (shared by Nav, Home)
function fmt(h) {
  let m = Math.round(h * 60);
  const y = Math.floor(m / 525600);
  m -= y * 525600;
  const d = Math.floor(m / 1440);
  m -= d * 1440;
  const hh = Math.floor(m / 60);
  m -= hh * 60;
  return y ? y + "y " + d + "d " + hh + "h" : (d ? d + "d " : "") + hh + "h " + m + "m";
}
const PHI = (1 + Math.sqrt(5)) / 2,
  HIT = 22;
// Golden (Fibonacci) spiral lying flat on the map plane (the grid): pole at the start, radius grows by PHI every quarter turn,
// ends exactly on the destination. Height eases from the start's to the destination's. Handedness and turn count are chosen
// so the spiral cuts through as many bodies as possible on the way.
function spiralVariant(a, b, sg, turns) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z,
    D = Math.hypot(dx, dz),
    th0 = Math.atan2(dz, dx),
    N = 240,
    T = turns * 2 * Math.PI,
    pts = [];
  let len = 0;
  for (let i = 0; i <= N; i++) {
    const th = -T * (1 - i / N),
      k = D > 1 ? Math.pow(PHI, (2 * th) / Math.PI) : i / N,
      r = D * k,
      ang = th0 + sg * th;
    let p =
      D > 1
        ? [a.x + r * Math.cos(ang), a.y + dy * k, a.z + r * Math.sin(ang)]
        : [a.x, a.y + (dy * i) / N, a.z];
    if (i === 0) p = [a.x, a.y, a.z];
    if (i) {
      const q0 = pts[i - 1];
      len += Math.hypot(p[0] - q0[0], p[1] - q0[1], p[2] - q0[2]);
    }
    pts.push(p);
  }
  return { pts, len };
}
function hitsOf(pts, skip) {
  const res = [];
  for (const o of ALLO) {
    if (skip.includes(o)) continue;
    let bi = -1,
      bd = HIT;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i],
        d = Math.hypot(p[0] - o.x, p[1] - o.y, p[2] - o.z);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    if (bi >= 0) res.push([o, bi]);
  }
  return res.sort((x, y) => x[1] - y[1]).map((r) => r[0]);
}
let routeKey = "",
  routeCache = null;
function spiralPath(a, b) {
  const key = [a.n, b.n, a.x | 0, a.y | 0, a.z | 0, b.x | 0, b.y | 0, b.z | 0].join();
  if (key === routeKey) return routeCache;
  let best = null;
  for (const turns of [2, 1.5, 2.5, 3])
    for (const sg of [1, -1]) {
      const v = spiralVariant(a, b, sg, turns),
        h = hitsOf(v.pts, [a, b]);
      if (!best || h.length > best.hits.length) {
        v.hits = h;
        best = v;
      }
    }
  routeKey = key;
  routeCache = best;
  return best;
}
