/* ==========================================================================
   APP — renders the static panels, then drives the simulator.
   ========================================================================== */

const $ = id => document.getElementById(id);

/* ------------------------------------------------------------ 01 POSITION */

function drawGerd() {
  const solid = GERD.filter(d => !d.est);
  lineChart($("c-gerd"), {
    w: cw($("c-gerd"), 600), h: 280,
    series: [{
      color: "var(--wine)", width: 1.9, dots: true,
      area: "rgba(98,13,60,0.07)",
      values: GERD.map(d => ({ x: d.y, y: d.gerd / 1e5, hollow: d.est || d.proj }))
    }],
    yFmt: v => v.toFixed(1),
    xTicks: [2010, 2013, 2016, 2019, 2022, 2025].map(y => ({ x: y, label: "'" + String(y).slice(2) })),
    bands: [{ from: 2023.5, to: 2025.4, fill: "rgba(241,162,34,0.13)", label: "projected" }]
  });
}

function drawIntensity() {
  lineChart($("c-intensity"), {
    w: cw($("c-intensity"), 600), h: 280,
    yMax: 2.2, ySteps: 4,
    series: [{
      color: "var(--wine)", width: 1.9, dots: true,
      values: GERD.map(d => ({ x: d.y, y: d.int, hollow: d.est || d.proj }))
    }],
    yFmt: v => v.toFixed(1) + "%",
    xTicks: [2010, 2013, 2016, 2019, 2022, 2025].map(y => ({ x: y, label: "'" + String(y).slice(2) })),
    rules: [
      { y: 1.0, color: "var(--gold)", label: "1% of GDP" },
      { y: 2.0, color: "var(--gold)", label: "2% — DST's stated medium-term goal" }
    ]
  });
}

/* --------------------------------------------------------- 02 COMPOSITION */

function drawComposition() {
  splitBars($("c-priv"), {
    w: cw($("c-priv"), 600), rowH: 56, labelW: 74,
    rows: PRIVATE_SHARE.map(r => ({
      name: r.fy,
      parts: [
        { v: r.v, color: "var(--cat-1)", label: "Private industry" },
        { v: 100 - r.v, color: "var(--cat-2)", label: "Government and public sector", dark: true }
      ]
    }))
  });

  splitBars($("c-mnc"), {
    w: cw($("c-mnc"), 600), rowH: 56, labelW: 74,
    rows: MNC_SHARE.map(r => ({
      name: r.fy,
      parts: [
        { v: r.mnc, color: "var(--cat-5)", label: "Multinational corporations" },
        { v: r.dom, color: "var(--cat-2)", label: "Domestic firms", dark: true }
      ]
    }))
  });
}

/* ---------------------------------------------------------- 03 COMPARISON */

function drawComparison() {
  barChart($("c-cmp-int"), {
    w: cw($("c-cmp-int"), 600), rowH: 34, labelW: 118, valW: 52,
    items: INTENSITY_CMP, fmt: v => v.toFixed(2) + "%"
  });

  dotPlot($("c-cmp-res"), {
    w: cw($("c-cmp-res"), 600), items: RESEARCHERS_CMP,
    fmt: v => v.toLocaleString("en-IN")
  });

  barChart($("c-corp"), {
    w: cw($("c-corp"), 600), rowH: 32, labelW: 118, valW: 58,
    items: CORPORATE.blocs.map(b => ({ c: b.c, v: b.share, color: "var(--cat-5)" })),
    fmt: v => v.toFixed(1) + "%"
  });

  barChart($("c-sect"), {
    w: cw($("c-sect"), 600), rowH: 32, labelW: 118, valW: 52,
    items: CORPORATE.sectors.map((s, i) => ({
      c: s.s, v: s.v,
      color: ["var(--cat-1)", "var(--cat-3)", "var(--cat-4)", "var(--cat-6)", "var(--ink-32)"][i]
    })),
    fmt: v => v.toFixed(1) + "%"
  });
}

/* --------------------------------------------------------------- 04 PRICE */

function drawBIndex() {
  stepChart($("c-bindex"), {
    w: cw($("c-bindex"), 600), h: 230, xMin: 2011, xMax: 2026, yMax: 60,
    xTicks: [2011, 2014, 2017, 2020, 2023, 2026],
    yFmt: v => v.toFixed(0) + "%",
    steps: TAX_REGIMES.map(r => ({
      from: r.from, to: r.to,
      v: impliedSubsidy(r.w, r.t) * 100,
      label: r.label
    }))
  });
}

/* ---------------------------------------------------------- 06 ALLOCATION */

function drawAllocation() {
  barChart($("c-incr"), {
    w: cw($("c-incr"), 600), rowH: 38, labelW: 150, valW: 60,
    max: 1.6,
    items: INCREMENTALITY.map((d, i) => ({
      c: d.size, v: d.v,
      color: ["var(--positive)", "var(--cat-3)", "var(--negative)"][i]
    })),
    fmt: v => "\u00d7" + v.toFixed(1)
  });

  barChart($("c-returns"), {
    w: cw($("c-returns"), 600), rowH: 36, labelW: 168, valW: 52, max: 100,
    items: [
      { c: "Private return to R&D", v: 14, color: "var(--cat-5)" },
      { c: "Social return, private R&D", v: 55, color: "var(--cat-1)" },
      { c: "Social return, total R&D", v: 67, color: "var(--cat-3)" },
      { c: "Social return, public R&D", v: 80, color: "var(--gold)" }
    ],
    fmt: v => v + "%"
  });
}

/* ----------------------------------------------------------- 05 SIMULATOR */

const P = { ...DEFAULTS };

const KNOBS = [
  ["k-direct",  "directSupport", "v-direct",  v => "\u20b9" + Number(v).toLocaleString("en-IN") + " cr"],
  ["k-sme",     "smeShare",      "v-sme",     v => v + "%"],
  ["k-pub",     "pubGrowth",     "v-pub",     v => Number(v).toFixed(1) + "%"],
  ["k-res",     "resGrowth",     "v-res",     v => Number(v).toFixed(1) + "%"],
  ["k-gdp",     "gdpGrowth",     "v-gdp",     v => Number(v).toFixed(2) + "%"],
  ["k-biz",     "bizTrend",      "v-biz",     v => Number(v).toFixed(1) + "%"],
  ["k-eps",     "eps",           "v-eps",     v => "\u2212" + Math.abs(v).toFixed(2)],
  ["k-lambda",  "lambda",        "v-lambda",  v => v + "%/yr"],
  ["k-cov",     "coverage",      "v-cov",     v => v + "%"],
  ["k-social",  "socialReturn",  "v-social",  v => v + "%"]
];

const PRESETS = {
  statusquo: {},
  restore:   { weighted: 200 },
  rdi:       { directSupport: 60000, smeShare: 65 },
  all:       { weighted: 200, directSupport: 60000, smeShare: 65, pubGrowth: 13, resGrowth: 11 }
};

function syncControls() {
  KNOBS.forEach(([id, key, out, fmt]) => {
    const input = $(id);
    if (input) input.value = P[key];
    const o = $(out);
    if (o) o.textContent = fmt(P[key]);
  });
  document.querySelectorAll("#seg-weighted button").forEach(b =>
    b.setAttribute("aria-pressed", String(+b.dataset.v === P.weighted)));
  $("v-weighted").textContent = P.weighted + "%";
  $("v-subsidy").textContent = (impliedSubsidy(P.weighted / 100) * 100).toFixed(1) + "%";
  $("v-alpha").textContent = "\u20b9" + incrementality(P.smeShare / 100).toFixed(2);
  const hl = Math.log(0.5) / Math.log(1 - P.lambda / 100);
  $("v-halflife").textContent = hl.toFixed(1) + " years";
}

function bar(b) {
  const pct = Math.min(100, b.v / 1.4 * 100);
  const cls = b.v >= 1.05 ? "bad" : b.v >= 0.75 ? "warn" : "";
  return `<div class="bar-row">
    <div class="bar-top"><span class="bar-name">${b.name}</span><span class="bar-val">${b.txt}</span></div>
    <div class="bar-track">
      <div class="bar-fill ${cls}" style="width:${pct.toFixed(1)}%"></div>
      <div class="bar-mark" style="left:${(1 / 1.4 * 100).toFixed(1)}%"></div>
    </div>
    <div class="bar-note">${b.note}</div>
  </div>`;
}

function delta(v, base, fmt, invert) {
  if (v == null || base == null) return "";
  const d = v - base;
  if (Math.abs(d) < 1e-9) return `<span class="dim">unchanged</span>`;
  const good = invert ? d < 0 : d > 0;
  return `<span class="${good ? "up" : "down"}">${d > 0 ? "+" : "\u2212"}${fmt(Math.abs(d))}</span>`;
}

function update() {
  const base = run(STATUS_QUO);
  const res  = run(P);
  const last = res.rows.at(-1), lastB = base.rows.at(-1);

  $("o-int").innerHTML = last.intensity.toFixed(2) + "<small>%</small>";
  $("o-int-d").innerHTML = delta(last.intensity, lastB.intensity, v => v.toFixed(2) + " pp");

  const y1 = yearReaching(res.rows, 1.0), y1b = yearReaching(base.rows, 1.0);
  const y2 = yearReaching(res.rows, 2.0), y2b = yearReaching(base.rows, 2.0);
  $("o-y1").textContent = y1 || "after 2040";
  $("o-y2").textContent = y2 || "after 2040";
  $("o-y1-d").innerHTML = (y1 && y1b) ? delta(y1, y1b, v => v + " yr", true)
    : (y1 ? `<span class="up">baseline never reaches it</span>` : `<span class="dim">not on this path</span>`);
  $("o-y2-d").innerHTML = y2 ? "" : `<span class="dim">not on this path</span>`;

  $("o-gerd").textContent = fmtCr(last.gerd).replace("\u20b9", "\u20b9");
  $("o-gerd-d").innerHTML = delta(last.gerd, lastB.gerd, v => fmtCr(v));

  /* main path chart */
  lineChart($("c-sim"), {
    w: cw($("c-sim"), 700), h: 300,
    xMin: 2023, xMax: 2040, yMin: 0, yMax: 2.3, ySteps: 4,
    yFmt: v => v.toFixed(1) + "%",
    xTicks: [2025, 2030, 2035, 2040].map(y => ({ x: y, label: String(y) })),
    rules: [
      { y: 1.0, color: "var(--gold)", label: "1%" },
      { y: 2.0, color: "var(--gold)", label: "2%" }
    ],
    series: [
      { color: "var(--ink-32)", width: 1.5, dash: "4 3",
        values: base.rows.map(r => ({ x: r.y, y: r.intensity })) },
      { color: "var(--wine)", width: 2.2, area: "rgba(98,13,60,0.07)",
        values: res.rows.map(r => ({ x: r.y, y: r.intensity })),
        endLabel: last.intensity.toFixed(2) + "%" }
    ]
  });

  /* researcher path */
  const perM = res.rows.map(r => ({
    x: r.y,
    y: r.researchers / (PARAMS.pop0 * Math.pow(1 + PARAMS.popGrowth, r.y - 2023)) * 1e6
  }));
  lineChart($("c-res"), {
    w: cw($("c-res"), 560), h: 210, yMin: 0,
    yMax: Math.max(1200, niceMax(Math.max(...perM.map(p => p.y)))),
    yFmt: v => Math.round(v).toLocaleString("en-IN"),
    xTicks: [2025, 2030, 2035, 2040].map(y => ({ x: y, label: String(y) })),
    series: [{
      color: "var(--wine)", width: 2, area: "rgba(98,13,60,0.06)", values: perM,
      endLabel: Math.round(perM.at(-1).y).toLocaleString("en-IN")
    }]
  });

  /* constraint gauge */
  const dg = diagnose(res, base, P);
  $("o-verdict").textContent = dg.verdict;
  $("o-bars").innerHTML = dg.bars.map(bar).join("");

  /* the bill */
  const ret = returns(res, base, P);
  $("o-public").textContent = Math.abs(ret.extraPublic) < 1 ? "none" : fmtCr(ret.extraPublic);
  $("o-extra").textContent  = Math.abs(ret.extraSpendTotal) < 1 ? "none" : fmtCr(ret.extraSpendTotal);
  $("o-alpha").textContent  = "\u20b9" + res.alpha.toFixed(2);
  $("o-pv").textContent     = Math.abs(ret.pvBenefit) < 1 ? "\u2014" : fmtCr(ret.pvBenefit);
  $("o-bcr").textContent    = ret.bcr ? ret.bcr.toFixed(2) : "\u2014";

  syncControls();
}

function wire() {
  KNOBS.forEach(([id, key]) => {
    const input = $(id);
    if (!input) return;
    input.addEventListener("input", e => { P[key] = parseFloat(e.target.value); update(); });
  });
  document.querySelectorAll("#seg-weighted button").forEach(b =>
    b.addEventListener("click", () => { P.weighted = +b.dataset.v; update(); }));
  document.querySelectorAll(".presets button").forEach(b =>
    b.addEventListener("click", () => {
      Object.assign(P, DEFAULTS, PRESETS[b.dataset.preset] || {});
      update();
    }));
}

/* ------------------------------------------------------------------ boot */

function drawStatic() {
  drawGerd(); drawIntensity(); drawComposition();
  drawComparison(); drawBIndex(); drawAllocation();
}

drawStatic();
wire();
update();

let t;
window.addEventListener("resize", () => {
  clearTimeout(t);
  t = setTimeout(() => { drawStatic(); update(); }, 180);
});
