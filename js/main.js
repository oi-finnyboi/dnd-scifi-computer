// ============================================================
// VIEW SWITCHER: moves between Home, Nav Computer and Library
// ============================================================
(function () {
  const V = {
    home: document.getElementById("hm"),
    nav: document.getElementById("app"),
    lib: document.getElementById("libApp"),
  };
  function view(v) {
    for (const k in V) V[k].hidden = k !== v;
    dispatchEvent(new Event("resize"));
    if (v === "home") homeRefresh();
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-lib],[data-nav],[data-home]");
    if (!a || a.classList.contains("off")) return;
    e.preventDefault();
    if (a.dataset.home !== undefined) view("home");
    else if (a.dataset.lib !== undefined) {
      view("lib");
      libOpen(a.dataset.lib);
    } else {
      view("nav");
      if (a.dataset.nav) navOpen(a.dataset.nav);
    }
  });
})();
