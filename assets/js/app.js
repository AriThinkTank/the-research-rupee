/* ==========================================================================
   APP — tabs, widgets, the Lab, the notebook.
   ========================================================================== */

const SEC_COL = ["#8a4566", "#4f8a86", "#62749a", "#e0a548", "#b5835a", "#c99ab1", "#7ea77a", "#9a8fc0", "#6fafc0", "#bdb7ae", "#ddd8d0"];
const SEC_SHORT = ["Cons. Discretionary", "Health Care", "Industrials", "IT", "Energy", "Materials", "Utilities", "Cons. Staples", "Comm. Services", "Real Estate", "Financials"];
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const GDP_FY25 = 3.307e7;                 // Rs crore, MoSPI first revised estimate (approx.)
const DST_PRIVATE_FY25 = 0.512 * 276196;  // Rs crore

/* ------------------------------------------------------------- notebook */
const NB = {
  items: JSON.parse(localStorage.getItem("rr-notebook") || "[]"),
  add(key, tab, text) {
    const i = this.items.findIndex(x => x.key === key);
    const isNew = i < 0;
    const item = { key, tab, text, t: Date.now() };
    if (isNew) this.items.push(item); else this.items[i] = item;
    localStorage.setItem("rr-notebook", JSON.stringify(this.items));
    this.render();
    if (isNew) { toast("Added to your notebook: " + text.replace(/<[^>]+>/g, "").slice(0, 90) + "…"); const c = $("#nb-count"); c.classList.add("bump"); setTimeout(() => c.classList.remove("bump"), 350); }
  },
  render() {
    $("#nb-count").textContent = this.items.length;
    const html = this.items.length ? this.items.map(x => `<div class="nb-item"><div class="nb-t"><a href="#${x.tab}" data-tab="${x.tab}">${TAB_NAMES[x.tab] || x.tab}</a></div>${x.text}</div>`).join("")
      : `<div class="nb-empty">Nothing yet. Move a slider or flip a toggle anywhere in the dashboard and your findings will appear here.</div>`;
    $("#nb-list").innerHTML = html;
    const inl = $("#nb-inline"); if (inl) inl.innerHTML = html;
  },
  text() { return this.items.map(x => "• " + x.text.replace(/<[^>]+>/g, "")).join("\n\n"); }
};
const TAB_NAMES = { start: "Start", treadmill: "01 The Treadmill", payers: "02 Who Pays", indiainc: "03 Inside India Inc.", sectors: "04 Sector Bets", price: "05 Price of Research", mirror: "06 Global Mirror", lab: "07 Pathways Lab", actions: "08 Findings → Actions", method: "09 Method" };

function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove("on"), 2600); }
function fill(input) { const a = +input.min, b = +input.max; input.style.setProperty("--fill", ((input.value - a) / (b - a) * 100) + "%"); }
function seg(el, cb) {
  el = typeof el === "string" ? $(el) : el;
  el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; el.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); cb(b.dataset.v); });
}
function debounce(fn, ms) { let h; return (...a) => { clearTimeout(h); h = setTimeout(() => fn(...a), ms); }; }
const src = k => `<a href="${SRC[k].url}" target="_blank" rel="noopener">${SRC[k].label}</a>`;

/* ------------------------------------------------------------- router */
const inited = {};
const INIT = {};
function show(tab) {
  if (!document.getElementById("tab-" + tab)) tab = "start";
  $$(".tab").forEach(t => t.classList.toggle("on", t.id === "tab-" + tab));
  $$(".tabs a").forEach(a => a.classList.toggle("on", a.dataset.tab === tab));
  const active = $(`.tabs a[data-tab="${tab}"]`); if (active) active.scrollIntoView({ block: "nearest", inline: "center" });
  if (!inited[tab] && INIT[tab]) { inited[tab] = true; INIT[tab](); }
  if (tab === "actions") drawArgLinks();
  LAB.visible = tab === "lab";
  window.scrollTo({ top: 0 });
}
window.addEventListener("hashchange", () => show(location.hash.slice(1)));
document.addEventListener("click", e => {
  const a = e.target.closest("[data-tab]");
  if (a && a.getAttribute("href")) { e.preventDefault(); if (location.hash.slice(1) === a.dataset.tab) show(a.dataset.tab); else location.hash = a.dataset.tab; closeNB(); }
});

/* ===================================================================== 00 */
INIT.start = () => {
  const k = [
    { v: 2.76, d: 2, pre: "₹", suf: " lakh cr", k: "R&D spending, FY25 (DST estimate)<br><b>4.6× FY11</b>" },
    { v: 0.87, d: 2, suf: "%", k: "of GDP. Korea <b>5.1%</b>, China <b>2.8%</b>" },
    { v: 466, d: 0, k: "of India's 1,000 largest listed firms report <b>any</b> R&D" },
    { v: 59.5, d: 1, suf: "%", k: "of their R&D comes from <b>just ten</b> companies" },
    { v: 10.7, d: 1, suf: "%", k: "listed R&D growth without Tata Motors — <b>below GDP's 13.4%</b>" },
    { v: 354, d: 0, k: "researchers per million people. Korea: <b>8,714</b>" }
  ];
  $("#kpis").innerHTML = k.map((x, i) => `<div class="kpi"><div class="v"><span id="kv${i}">0</span><small>${x.suf || ""}</small></div><div class="k">${x.k}</div></div>`).join("");
  k.forEach((x, i) => countUp($("#kv" + i), x.v, { decimals: x.d, prefix: x.pre, dur: 1200 + i * 150 }));

  const F = [
    { n: "F1", t: "India is on a treadmill.", s: "R&D quadrupled but GDP grew almost as fast. Reaching 2% by 2047 needs R&D to outgrow GDP by about 3½ points every year.", tab: "treadmill", a: [5] },
    { n: "F2", t: "The gap is mostly a business gap.", s: "Firms do about half of India's R&D, against 78–94% in high-intensity economies. 90% of the gap to China is business R&D.", tab: "payers", a: [2, 5] },
    { n: "F3", t: "Corporate R&D is narrow.", s: "534 of the top 1,000 listed firms report none. Ten firms do 60%. One group does 35%, much of it abroad. The sectors where research is widespread are growing slowest.", tab: "indiainc", a: [2, 3] },
    { n: "F4", t: "We cannot see it clearly.", s: "No standard template, research capitalised into assets, standalone and consolidated mixed. Absence of a number is not absence of R&D.", tab: "indiainc", a: [1] },
    { n: "F5", t: "The price signal was switched off.", s: "The R&D deduction fell from 200% to 100%. A rupee of research now costs a profitable firm a full rupee, and a loss-making one gets nothing.", tab: "price", a: [3] },
    { n: "F6", t: "Money can outrun people.", s: "354 researchers per million. Spending that grows faster than the research workforce bids up salaries before it buys research.", tab: "lab", a: [4] }
  ];
  const A = [
    { n: "A1", t: "Measure it properly", s: "Standard definition, disclosure template, separate P&L line, a national corporate R&D portal (report recs a, b, c, f).", tab: "actions" },
    { n: "A2", t: "Broaden participation", s: "Bring mid-sized, manufacturing and unlisted firms in; co-funded programmes; study MNC centres and GCCs (recs d, e, g).", tab: "lab" },
    { n: "A3", t: "Restore a price signal", s: "A refundable credit that reaches young and loss-making firms, not only profitable incumbents.", tab: "price" },
    { n: "A4", t: "Deploy money and grow talent together", s: "Disburse the RDI corpus at pace and match it with researcher growth.", tab: "lab" },
    { n: "A5", t: "Keep the state in — but not alone", s: "Public R&D growth is necessary; on its own it cannot reach 2%.", tab: "payers" }
  ];
  $("#flow").innerHTML = `<div class="flow-col"><h4>What the data show</h4>${F.map((f, i) => `<a class="flow-card" href="#${f.tab}" data-tab="${f.tab}" data-f="${i}"><div class="n">${f.n}</div><div><b>${f.t}</b><span>${f.s}</span><span class="go">See the evidence →</span></div></a>`).join("")}</div>
    <div class="flow-col"><h4>What should follow</h4>${A.map((a, i) => `<a class="flow-card act" href="#${a.tab}" data-tab="${a.tab}" data-a="${i + 1}"><div class="n">${a.n}</div><div><b>${a.t}</b><span>${a.s}</span><span class="go">Test it →</span></div></a>`).join("")}</div>`;
  $$("#flow [data-f]").forEach(c => {
    c.addEventListener("mouseenter", () => { const f = F[+c.dataset.f]; $$("#flow [data-a]").forEach(a => a.classList.toggle(f.a.includes(+a.dataset.a) ? "lit" : "dim", true)); });
    c.addEventListener("mouseleave", () => $$("#flow [data-a]").forEach(a => a.classList.remove("lit", "dim")));
  });
  $$("#flow [data-a]").forEach(c => {
    c.addEventListener("mouseenter", () => { const n = +c.dataset.a; $$("#flow [data-f]").forEach(el => el.classList.toggle(F[+el.dataset.f].a.includes(n) ? "lit" : "dim", true)); });
    c.addEventListener("mouseleave", () => $$("#flow [data-f]").forEach(el => el.classList.remove("lit", "dim")));
  });
};

/* ===================================================================== 01 */
INIT.treadmill = () => {
  // two runners: R&D and GDP, both indexed to FY11 = 100 (log scale)
  const G0 = GERD_SERIES[0], gdpOf = r => r.gerd / (r.int / 100);
  const run = GERD_SERIES.map(r => ({ ...r, ri: r.gerd / G0.gerd * 100, gi: gdpOf(r) / gdpOf(G0) * 100 }));
  const g = new Plot("#c-gerd", { w: 640, h: 360, x: [2009.4, 2026], y: [80, 640], ylog: true, m: { l: 50, r: 96 } });
  g.axes({ yticks: [100, 200, 400], yfmt: v => v, xticks: [2010, 2013, 2016, 2019, 2022, 2025], xfmt: fmt.fy });
  const rp = run.map(r => [r.y, r.ri]), gp = run.map(r => [r.y, r.gi]);
  g.band(run.map(r => [r.y, Math.min(r.ri, r.gi), Math.max(r.ri, r.gi)]), { color: "var(--gold)", opacity: .22 });
  g.line(gp, { color: "var(--slate)", width: 2.5, dash: "7 5" });
  g.line(rp, { animate: 1200 });
  g.dots(rp, { r: 4, hollow: i => run[i].proj || run[i].derived });
  const last = run.at(-1);
  g.text(g.X(last.y) + 8, g.Y(last.ri) - 2, "R&D ×" + (last.ri / 100).toFixed(1), { cls: "anno", color: "var(--wine)" });
  g.text(g.X(last.y) + 8, g.Y(last.gi) + 14, "GDP ×" + (last.gi / 100).toFixed(1), { cls: "anno", color: "var(--slate)" });
  g.text(g.X(2014.2), g.Y(118), "R&D falls behind GDP", { cls: "anno", color: "var(--gold-ink)" });
  g.vline(2020.5, { label: "survey widened", color: "var(--ink-32)" });
  g.crosshair(run.map(r => r.y), y => { const r = run.find(q => q.y === y); return `<b>${r.fy}</b>${r.proj ? " (DST projection)" : r.derived ? " (derived)" : ""}<br>R&D ${fmt.cr(r.gerd)} · index ${r.ri.toFixed(0)}<br>GDP index ${r.gi.toFixed(0)}<br>intensity <b>${r.int.toFixed(2)}%</b> = gap between the lines`; });

  // the moving finish line: at each period's pace, when would India reach 2%?
  const at = fy => GERD_SERIES.find(r => r.fy === fy);
  const uniq = [["FY11", "FY24"], ["FY11", "FY14"], ["FY14", "FY18"], ["FY18", "FY20"], ["FY20", "FY21"], ["FY21", "FY24"], ["FY24", "FY26"]].map(([a, b]) => [at(a), at(b)]);
  const rows = uniq.map(([a, b]) => {
    const r = Math.pow(b.int / a.int, 1 / (b.y - a.y)) - 1;
    const eta = r > 0 ? b.y + 1 + Math.log(2 / b.int) / Math.log(1 + r) : Infinity;
    return { a, b, r, eta, flag: a.fy === "FY21" ? "survey widened" : b.proj ? "DST projection" : a.fy === "FY11" && b.fy === "FY24" ? "whole record" : "" };
  });
  const E = new Plot("#c-int", { w: 640, h: 360, x: [2025, 2160], y: [0, rows.length], m: { l: 120, r: 30, t: 28 } });
  E.axes({ yticks: [], xticks: [2030, 2047, 2075, 2100, 2125, 2150], xfmt: v => v, xlabel: "year India would reach 2% →" });
  E.vline(2047, { label: "2047", color: "var(--gold-ink)" });
  rows.forEach((r, i) => {
    const y = E.Y(rows.length - i - 0.5);
    E.text(E.m.l - 12, y + 5, `${r.a.fy}→${r.b.fy}`, { anchor: "end", cls: "lbl" });
    if (!isFinite(r.eta) || r.eta > 2160) {
      E.text(E.X(2026), y + 5, isFinite(r.eta) ? `${Math.round(r.eta)} — off the chart` : "never: intensity was falling", { cls: "anno", color: "var(--neg)" });
      return;
    }
    S("line", { x1: E.X(2025), x2: E.X(r.eta), y1: y, y2: y, stroke: "var(--ink-20)", "stroke-width": 2 }, E.g);
    const d = S("circle", { cx: E.X(r.eta), cy: y, r: 8, fill: r.flag ? "var(--paper)" : "var(--wine)", stroke: "var(--wine)", "stroke-width": 2.5 }, E.g);
    E.hover(d, `<b>${r.a.fy} → ${r.b.fy}</b><br>intensity grew ${(r.r * 100).toFixed(1)}% a year<br>at that pace: 2% in <b>${Math.round(r.eta)}</b>${r.flag ? "<br><i>" + r.flag + "</i>" : ""}`);
    E.text(E.X(r.eta) + 13, y + 5, Math.round(r.eta) + (r.flag ? " · " + r.flag : ""), { cls: "anno", color: "var(--ink-50)" });
  });
  // ranks
  $("#ranks").innerHTML = RANKS.map(r => `<div class="rank-row"><div class="r ${r.v > 30 ? "bad" : ""}">${r.v}</div><div class="k">${r.k}<small>of ${r.of} · ${SRC[r.src].label.split(",")[0]}</small></div></div>`).join("");

  // widget
  const T = $("#tm-target"), Yr = $("#tm-year"), G = $("#tm-gdp");
  const upd = () => {
    [T, Yr, G].forEach(fill);
    const I0 = BASE.gerd / BASE.gdp * 100, y0 = BASE.y + 1; // FY26 → calendar end year
    const tgt = +T.value, yr = +Yr.value, gy = +G.value / 100, n = yr - y0;
    $("#tm-target-v").textContent = tgt.toFixed(1) + "%"; $("#tm-year-v").textContent = "FY" + String(yr % 100).padStart(2, "0"); $("#tm-gdp-v").textContent = (gy * 100).toFixed(1) + "%";
    const req = requiredGrowth(I0, tgt, n, gy);
    $("#tm-req").textContent = (req * 100).toFixed(1) + "%";
    const hist = [
      { k: "Needed, every year to " + "FY" + String(yr % 100).padStart(2, "0"), v: req * 100, c: "var(--wine)", self: true },
      { k: "GERD, FY14–FY24 (10 years)", v: (Math.pow(244768 / 79356, 1 / 10) - 1) * 100, c: "var(--slate)" },
      { k: "Listed firms ex-Tata, FY21–25", v: 10.7, c: "var(--ink-32)" },
      { k: "Nominal GDP assumed", v: gy * 100, c: "var(--gold)" },
      { k: "China GERD, 2000–2014 (nominal yuan)", v: 21.0, c: "var(--teal)" }
    ];
    barList("#tm-bars", hist, { fmt: v => v.toFixed(1) + "%", max: 25 });
    // chart: required path vs momentum path
    const ys = [], need = [], mom = [];
    for (let y = BASE.y; y <= 2046; y++) {
      const t = y - BASE.y; ys.push(y);
      need.push([y, y < y0 - 1 ? I0 : Math.min(4, I0 * Math.pow((1 + req) / (1 + gy), Math.max(0, y - (y0 - 1))))]);
      mom.push([y, I0 * Math.pow(1.119 / (1 + gy), t)]);
    }
    const c = new Plot("#c-treadmill", { w: 760, h: 300, x: [BASE.y, 2046], y: [0, Math.max(3.2, tgt + 0.4)], m: { l: 50, r: 30 } });
    c.axes({ yfmt: v => v.toFixed(1) + "%", xfmt: fmt.fy, xticks: [2025, 2030, 2035, 2040, 2046] });
    c.hline(tgt, { label: "your target " + tgt.toFixed(1) + "%", color: "var(--gold)" });
    c.area(need, 0, { color: "var(--wine)", opacity: .08 });
    c.line(need, { color: "var(--wine)", width: 3.5 });
    c.line(mom, { color: "var(--slate)", width: 2.5, dash: "7 5" });
    c.text(c.X(2046) - 4, c.Y(mom.at(-1)[1]) + 22, "at India's 10-year pace: " + mom.at(-1)[1].toFixed(2) + "%", { anchor: "end", cls: "anno", color: "var(--slate)" });
    c.text(c.X(yr - 1) - 4, c.Y(tgt) + 22, "required path", { anchor: "end", cls: "anno", color: "var(--wine)" });
    const gap = (req - gy) * 100;
    const histR = hist[1].v;
    const verdict = `<span class="tag">Verdict</span>To go from <b>${I0.toFixed(2)}%</b> to <b>${tgt.toFixed(1)}%</b> by FY${String(yr % 100).padStart(2, "0")} with GDP growing ${(gy * 100).toFixed(1)}%, R&D spending must grow <b>${(req * 100).toFixed(1)}% a year for ${n} years</b> — ${gap.toFixed(1)} points faster than GDP, every year. ` +
      (req * 100 > histR + 0.5 ? `That is <b>${(req * 100 - histR).toFixed(1)} points above</b> India's own ten-year record of ${histR.toFixed(1)}%. At that record, intensity would end near ${mom.at(-1)[1].toFixed(2)}%.` : `That is within India's ten-year record of ${histR.toFixed(1)}% — the question is whether it can be sustained.`);
    $("#tm-verdict").innerHTML = verdict;
    NB.add("treadmill", "treadmill", `To reach <b>${tgt.toFixed(1)}%</b> of GDP by FY${String(yr % 100).padStart(2, "0")} at ${(gy * 100).toFixed(1)}% nominal GDP growth, India's R&D must grow <b>${(req * 100).toFixed(1)}% a year</b>, against ${histR.toFixed(1)}% over FY14–FY24. At its own pace, intensity reaches only ~${mom.at(-1)[1].toFixed(2)}% by FY47.`);
  };
  [T, Yr, G].forEach(i => i.addEventListener("input", debounce(upd, 60)));
  upd();
};

/* ===================================================================== 02 */
INIT.payers = () => {
  // average vs marginal rupee
  const SS = SECTOR_SHARE;
  $("#mr-from").innerHTML = SS.years.slice(0, -1).map((y, i) => `<button data-v="${i}" class="${i === 0 ? "on" : ""}">${y}</button>`).join("");
  const drawMarg = from => {
    const to = SS.years.length - 1, d = SS.total[to] - SS.total[from];
    const items = SS.series.map(s => ({ k: s.k, c: s.c, avg: s.v[from], marg: (s.v[to] * SS.total[to] - s.v[from] * SS.total[from]) / d }));
    const M = new Plot("#c-share", { w: 640, h: 320, x: [0, 80], y: [0, items.length], m: { l: 140, r: 40, t: 16 } });
    M.axes({ yticks: [], xfmt: v => v + "%", xlabel: "% of R&D →" });
    items.forEach((it, i) => {
      const y = M.Y(items.length - i - 0.5);
      M.text(M.m.l - 12, y + 5, it.k, { anchor: "end", cls: "lbl" });
      S("rect", { x: M.X(0), y: y - 16, width: M.X(it.avg) - M.X(0), height: 13, fill: it.c, opacity: .35 }, M.g);
      S("rect", { x: M.X(0), y: y + 1, width: Math.max(0, M.X(Math.max(0, it.marg)) - M.X(0)), height: 13, fill: it.c }, M.g);
      M.text(M.X(Math.max(it.avg, it.marg)) + 8, y + 3, `${it.avg.toFixed(0)}% → ${it.marg.toFixed(0)}%`, { cls: "anno", color: "var(--ink-70)" });
    });
    $("#lg-share").innerHTML = `<span><i style="background:var(--ink-32);opacity:.5"></i>share of all R&D in ${SS.years[from]}</span><span><i style="background:var(--ink-70)"></i>share of every <b>new</b> rupee, ${SS.years[from]}→${SS.years[to]}</span>`;
    const pv = items[0];
    $("#mr-verdict").innerHTML = `<span class="tag">Read it this way</span>Of every new rupee of R&D between ${SS.years[from]} and ${SS.years[to]}, private firms supplied <b>${pv.marg.toFixed(0)} paise</b> — though they did only ${pv.avg.toFixed(0)}% of R&D in ${SS.years[from]}. The central government supplied <b>${items[1].marg.toFixed(0)} paise</b>. When the marginal share runs ahead of the average share, the mix is shifting toward that performer. ${from <= 1 ? "Part of the private jump after FY21 is DST's wider survey counting firms it missed before; start from FY22 to see the pace on a like-for-like basis." : ""}`;
    NB.add("marginal-" + SS.years[from], "payers", `Of each new R&D rupee ${SS.years[from]}→${SS.years[to]}, private firms supplied ${pv.marg.toFixed(0)} paise (vs ${pv.avg.toFixed(0)}% of the level in ${SS.years[from]}); central government ${items[1].marg.toFixed(0)} paise.`);
  };
  seg("#mr-from", v => drawMarg(+v)); drawMarg(0);

  // plane
  const ctry = COUNTRIES.map(c => ({ ...c, pub: c.int * (1 - c.biz / 100) }));
  const PUB = $("#pl-pub"), BIZ = $("#pl-biz");
  $("#pl-presets").innerHTML = ["Today", "China's mix", "Korea's mix", "Double the state"].map((k, i) => `<button data-i="${i}">${k}</button>`).join("");
  $("#pl-presets").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const india = ctry.find(c => c.self);
    const set = [[india.pub, india.biz], [india.pub, 77.7], [india.pub, 81.4], [india.pub * 2, india.biz]][+b.dataset.i];
    PUB.value = set[0].toFixed(2); BIZ.value = set[1]; upd();
  });
  const upd = () => {
    [PUB, BIZ].forEach(fill);
    const pub = +PUB.value, biz = +BIZ.value;
    const I = pub / (1 - biz / 100);
    $("#pl-pub-v").textContent = pub.toFixed(2) + "%"; $("#pl-biz-v").textContent = biz + "%"; $("#pl-out").textContent = I.toFixed(2) + "%";
    const c = new Plot("#c-plane", { w: 760, h: 440, x: [30, 100], y: [0, 7.5], m: { l: 50, r: 70, t: 30 } });
    c.axes({ yfmt: v => v + "%", xfmt: v => v + "%", xlabel: "share of R&D performed by business →", ylabel: "R&D intensity, % of GDP" });
    [0.25, 0.43, 0.65, 0.95].forEach(q => {
      const pts = []; for (let b = 30; b <= 96; b += 0.5) { const v = q / (1 - b / 100); if (v <= 7.5) pts.push([b, v]); }
      c.line(pts, { color: "var(--ink-20)", width: 1.6, dash: "4 4" });
      c.text(c.X(60) + 6, c.Y(q / 0.4) + 4, "public " + q + "% of GDP", { cls: "anno halo", color: "var(--ink-50)" });
    });
    ctry.forEach(k => {
      if (k.self) return;
      const dot = S("circle", { cx: c.X(k.biz), cy: c.Y(k.int), r: 8, fill: "var(--slate)" }, c.g);
      c.hover(dot, `<b>${k.c}</b> (${k.yr})<br>intensity ${k.int}%<br>business ${k.biz}%<br>non-business ${k.pub.toFixed(2)}% of GDP`);
      const right = k.c === "Japan";
      c.text(c.X(k.biz) + (right ? 12 : -12), c.Y(k.int) + 5, k.c, { anchor: right ? "start" : "end", cls: "lbl" });
    });
    const india = ctry.find(k => k.self);
    S("circle", { cx: c.X(india.biz), cy: c.Y(india.int), r: 7, fill: "none", stroke: "var(--wine)", "stroke-width": 2, "stroke-dasharray": "3 2" }, c.g);
    c.text(c.X(india.biz) + 12, c.Y(india.int) + 18, "India today", { cls: "anno", color: "var(--ink-50)" });
    const yy = Math.min(7.4, I);
    S("line", { x1: c.X(india.biz), y1: c.Y(india.int), x2: c.X(biz), y2: c.Y(yy), stroke: "var(--wine)", "stroke-width": 2, "stroke-dasharray": "4 3" }, c.g);
    S("circle", { cx: c.X(biz), cy: c.Y(yy), r: 12, fill: "var(--wine)", stroke: "var(--gold)", "stroke-width": 4 }, c.g);
    c.text(c.X(biz) + 18, c.Y(yy) + 6, "India: " + I.toFixed(2) + "%", { cls: "big", color: "var(--wine)" });
    const need2 = 1 - pub / 2;
    $("#pl-verdict").innerHTML = `<span class="tag">Verdict</span>With public R&D at <b>${pub.toFixed(2)}% of GDP</b> and business doing <b>${biz}%</b>, intensity is <b>${I.toFixed(2)}%</b>. ` +
      (need2 > 0 && need2 < 1 ? `To reach 2% with this public effort, business must perform <b>${(need2 * 100).toFixed(0)}%</b> of all R&D — business R&D of about <b>${(2 - pub).toFixed(2)}% of GDP</b>, ${((2 - pub) / 0.41).toFixed(1)}× today's.` : `This public effort alone exceeds 2%.`);
    NB.add("plane", "payers", `With public R&D at ${pub.toFixed(2)}% of GDP, business would need to perform <b>${(need2 * 100).toFixed(0)}%</b> of India's R&D for intensity to reach 2% — business R&D of ~${(2 - pub).toFixed(2)}% of GDP, about <b>${((2 - pub) / 0.41).toFixed(1)}×</b> today's 0.41%.`);
  };
  [PUB, BIZ].forEach(i => i.addEventListener("input", debounce(upd, 40)));
  upd();

  // gap
  const peers = ctry.filter(c => !c.self);
  $("#gap-peers").innerHTML = peers.map((c, i) => `<button data-v="${c.c}" class="${c.c === "China" ? "on" : ""}">${c.c}</button>`).join("");
  const drawGap = name => {
    const india = ctry.find(c => c.self), peer = ctry.find(c => c.c === name);
    const all = [...peers.map(c => c), india];
    const max = Math.max(...all.map(c => c.int)) * 1.08;
    const c = new Plot("#c-gap", { w: 1100, h: 330, x: [0, max], y: [0, all.length], m: { l: 150, r: 90, t: 10, b: 36 } });
    c.axes({ yticks: [], xfmt: v => v + "%" });
    all.sort((a, b) => b.int - a.int).forEach((k, i) => {
      const y = c.Y(i + 0.82), h = c.Y(i + 0.18) - y, hi = k.c === name || k.self;
      const b1 = S("rect", { x: c.X(0), y, width: c.X(k.int * k.biz / 100) - c.X(0), height: h, fill: "var(--wine)", opacity: hi ? 1 : .35 }, c.g);
      const b2 = S("rect", { x: c.X(k.int * k.biz / 100), y, width: c.X(k.int) - c.X(k.int * k.biz / 100), height: h, fill: "var(--gold)", opacity: hi ? 1 : .35 }, c.g);
      c.hover(b1, `<b>${k.c}</b><br>business R&D ${(k.int * k.biz / 100).toFixed(2)}% of GDP`);
      c.hover(b2, `<b>${k.c}</b><br>non-business R&D ${k.pub.toFixed(2)}% of GDP`);
      c.text(c.m.l - 12, y + h / 2 + 5, k.c, { anchor: "end", cls: "lbl", weight: hi ? 700 : 400 });
      c.text(c.X(k.int) + 8, y + h / 2 + 5, k.int.toFixed(2) + "%", { cls: "anno", color: "var(--ink)" });
    });
    S("rect", { x: c.X(max) - 250, y: c.h - 18, width: 14, height: 14, fill: "var(--wine)" }, c.g); c.text(c.X(max) - 230, c.h - 6, "business", { cls: "anno", color: "var(--ink-70)" });
    S("rect", { x: c.X(max) - 140, y: c.h - 18, width: 14, height: 14, fill: "var(--gold)" }, c.g); c.text(c.X(max) - 120, c.h - 6, "non-business", { cls: "anno", color: "var(--ink-70)" });
    const gB = peer.int * peer.biz / 100 - india.int * india.biz / 100, gP = peer.pub - india.pub, gT = peer.int - india.int;
    $("#gap-verdict").innerHTML = `<span class="tag">Verdict</span>India is <b>${gT.toFixed(2)} points</b> of GDP behind ${name}. <b>${(gB / gT * 100).toFixed(0)}%</b> of that gap is business R&D (${gB.toFixed(2)} pts) and <b>${(gP / gT * 100).toFixed(0)}%</b> is non-business R&D (${gP.toFixed(2)} pts). ` +
      (gP > 0 ? `Even India's public and university research, at ${india.pub.toFixed(2)}% of GDP, is below ${name}'s ${peer.pub.toFixed(2)}%.` : `${name}'s state does less than India's — its whole advantage is in firms.`);
    NB.add("gap-" + name, "payers", `Of India's ${gT.toFixed(2)}-point intensity gap with ${name}, <b>${(gB / gT * 100).toFixed(0)}%</b> is business R&D and ${(gP / gT * 100).toFixed(0)}% is public/university R&D.`);
  };
  seg("#gap-peers", drawGap); drawGap("China");
};

/* ===================================================================== 03 */
const LENS = { v: "domestic" };
function lensVal(f) { // FY25 value under lens
  if (/Tata Motors Passenger/.test(f[1])) return LENS.v === "consolidated" ? f[7] : LENS.v === "domestic" ? CORP.tata.domestic : 0;
  return f[7];
}
INIT.indiainc = () => {
  seg("#lens", v => { LENS.v = v; drawInc(); });
  // field
  const cv = $("#field"), ctx = cv.getContext("2d"), tip = $("#field-tip");
  const COLS = 50, CW = cv.width / COLS, CH = cv.height / 20;
  let mode = "sector", query = "";
  const growth = f => (f[3] > 0 && f[7] > 0) ? Math.pow(f[7] / f[3], 1 / 4) - 1 : null;
  const drawField = () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    FIRMS.forEach((f, i) => {
      const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, v = lensVal(f);
      const match = query && f[1].toLowerCase().includes(query);
      ctx.globalAlpha = query && !match ? 0.18 : 1;
      let col = SEC_COL[f[2]];
      if (mode === "size") col = v > 0 ? `rgba(122,53,86,${0.18 + 0.82 * Math.min(1, Math.log10(v + 1) / Math.log10(34000))})` : null;
      if (mode === "growth") { const g = /Tata Motors/.test(f[1]) && LENS.v !== "consolidated" ? null : growth(f); col = v <= 0 ? null : g === null ? "#e3a74a" : g >= 0 ? `rgba(63,122,90,${0.3 + Math.min(.7, g * 2.5)})` : `rgba(165,72,75,${0.3 + Math.min(.7, -g * 2.5)})`; }
      if (v > 0 && col) { ctx.fillStyle = col; ctx.fillRect(x + 2, y + 2, CW - 4, CH - 4); }
      else { ctx.strokeStyle = mode === "sector" ? SEC_COL[f[2]] : "rgba(42,36,38,.25)"; ctx.lineWidth = 1.2; ctx.strokeRect(x + 3, y + 3, CW - 6, CH - 6); }
      if (match) { ctx.globalAlpha = 1; ctx.strokeStyle = "#e3a74a"; ctx.lineWidth = 3; ctx.strokeRect(x + 1, y + 1, CW - 2, CH - 2); }
    });
    ctx.globalAlpha = 1;
    $("#field-legend").innerHTML = mode === "sector" ? SEC_SHORT.map((s, i) => `<span><i style="background:${SEC_COL[i]}"></i>${s}</span>`).join("") + `<span><i style="border:1.5px solid var(--ink-50)"></i>empty = no R&D reported</span>`
      : mode === "size" ? `<span><i style="background:rgba(122,53,86,.2)"></i>₹1 cr</span><span><i style="background:rgba(122,53,86,.55)"></i>₹100 cr</span><span><i style="background:rgba(122,53,86,1)"></i>₹30,000 cr+</span>`
      : `<span><i style="background:rgba(63,122,90,.9)"></i>growing (CAGR FY21–25)</span><span><i style="background:rgba(165,72,75,.9)"></i>shrinking</span><span><i style="background:#e3a74a"></i>new since FY21, or not comparable</span>`;
  };
  cv.addEventListener("mousemove", e => {
    const r = cv.getBoundingClientRect(), sx = cv.width / r.width;
    const i = Math.floor((e.clientY - r.top) * sx / CH) * COLS + Math.floor((e.clientX - r.left) * sx / CW);
    const f = FIRMS[i]; if (!f) { tip.style.opacity = 0; return; }
    const v = lensVal(f), g = growth(f);
    tip.innerHTML = `<b>#${f[0]} ${f[1]}</b><br>${FIRM_SECTORS[f[2]]}<br>FY25 R&D: ${v > 0 ? fmt.cr(v) : "none reported"}<br>FY21→25: ${f.slice(3).map(x => fmt.int(x)).join(" · ")}${g !== null ? `<br>growth ${(g * 100).toFixed(1)}% a year` : ""}${/Tata Motors/.test(f[1]) ? "<br>Consolidated incl. JLR; domestic FY25 ₹5,137 cr" : ""}`;
    tip.style.opacity = 1; const left = e.clientX - r.left + 14; tip.style.left = (left > r.width - 280 ? left - 300 : left) + "px"; tip.style.top = (e.clientY - r.top + 12) + "px";
  });
  cv.addEventListener("mouseleave", () => tip.style.opacity = 0);
  seg("#field-mode", v => { mode = v; drawField(); if (v === "growth") NB.add("field-growth", "indiainc", "Among listed R&D spenders, growth FY21–25 is mixed: many large spenders in materials, IT and pharma grew slowly; the five-year rise is carried by a few automobile, defence and pharma names."); });
  $("#field-search").addEventListener("input", e => { query = e.target.value.trim().toLowerCase(); drawField(); });
  INC.drawField = drawField;

  // iceberg
  $$("#ice-checks input").forEach(i => i.addEventListener("change", drawIce));
  drawIce();

  // firm explorer
  const sel = $("#fx-sector");
  sel.innerHTML = `<option value="-1">All sectors</option>` + FIRM_SECTORS.map((s, i) => `<option value="${i}">${s}</option>`).join("");
  ["#fx-search", "#fx-sector", "#fx-only"].forEach(s => $(s).addEventListener("input", drawFirms));
  drawInc();
};
const INC = {};
function drawInc() {
  const vals = FIRMS.map(lensVal).filter(v => v > 0).sort((a, b) => b - a);
  const tot = vals.reduce((a, b) => a + b, 0);
  const share = n => vals.slice(0, n).reduce((a, b) => a + b, 0) / tot * 100;
  // Gini among spenders
  let cum = 0, B = 0; const asc = [...vals].reverse(); asc.forEach(v => { cum += v; B += cum; });
  const gini = 1 - 2 * (B / (cum * asc.length)) + 1 / asc.length;
  const lensTxt = { consolidated: "as reported", domestic: "Tata Motors at domestic R&D", exclude: "without Tata Motors" }[LENS.v];
  const kp = [
    { v: fmt.crShort(tot), k: `listed-company R&D, FY25<br><b>${lensTxt}</b>` },
    { v: share(10).toFixed(1) + "%", k: "held by the top 10 spenders" },
    { v: (tot / GDP_FY25 * 100).toFixed(2) + "%", k: "of GDP — national GERD is <b>0.87%</b>" },
    { v: gini.toFixed(2), k: "Gini among spenders <b>(1 = one firm does everything)</b>" },
    { v: "534", k: "of 1,000 report <b>no</b> R&D at all" }
  ];
  $("#inc-kpis").innerHTML = kp.map(x => `<div class="kpi"><div class="v">${x.v}</div><div class="k">${x.k}</div></div>`).join("");

  // lorenz
  const L = new Plot("#c-lorenz", { w: 640, h: 360, x: [1, 500], xlog: true, y: [0, 100], m: { l: 50, r: 20 } });
  L.axes({ xticks: [1, 2, 5, 10, 20, 50, 100, 200, 500], xfmt: v => v, yfmt: v => v + "%", xlabel: "top N firms (log scale) →" });
  const pts = []; let c = 0; vals.forEach((v, i) => { c += v; pts.push([i + 1, c / tot * 100]); });
  L.area(pts, 0, { opacity: .1 }); L.line(pts, { animate: 900 });
  [1, 10, 50].forEach(n => { const y = share(n); L.dots([[n, y]], { r: 7, tip: () => `<b>Top ${n}</b><br>${y.toFixed(1)}% of listed R&D` }); L.text(L.X(n) + 10, L.Y(y) + 20, `top ${n}: ${y.toFixed(0)}%`, { cls: "anno", color: "var(--wine-dark)" }); });
  if (LENS.v === "consolidated") L.text(L.X(1) + 10, L.Y(share(1)) - 12, "Tata Motors alone", { cls: "anno", color: "var(--gold-ink)" });

  // race
  const R = new Plot("#c-race", { w: 640, h: 360, x: [0, 4], y: [90, 190], m: { l: 50, r: 120 } });
  R.axes({ xticks: [0, 1, 2, 3, 4], xfmt: i => CORP.years[i] });
  const idx = a => a.map((v, i) => [i, v / a[0] * 100]);
  const gdp = [0, 1, 2, 3, 4].map(i => [i, 100 * Math.pow(1 + CORP.nominalGdpCagr / 100, i)]);
  const lines = [[idx(CORP.total), "All listed", "var(--wine)", LENS.v === "consolidated"], [idx(CORP.exTata), "Excl. Tata Motors", "var(--teal)", LENS.v !== "consolidated"], [gdp, "Nominal GDP", "var(--gold)", true]];
  lines.forEach(([p, n, col, hi]) => { R.line(p, { color: col, width: hi ? 4 : 2, dash: n === "Nominal GDP" ? "7 5" : null }); R.text(R.X(4) + 8, R.Y(p.at(-1)[1]) + 5, n + " " + p.at(-1)[1].toFixed(0), { cls: "anno", color: col }); });
  R.crosshair([0, 1, 2, 3, 4], i => `<b>${CORP.years[i]}</b><br>All listed: ${fmt.cr(CORP.total[i])}<br>Excl. Tata: ${fmt.cr(CORP.exTata[i])}<br>GDP index: ${gdp[i][1].toFixed(0)}`);

  const indiaLoc = CORP.total.at(-1) - (CORP.tata.consolidated - CORP.tata.domestic);
  const H = {
    consolidated: ["As reported, listed R&D grew 16% a year — faster than GDP.", `But one firm's consolidated accounts — Tata Motors with Jaguar Land Rover — make up <b>35%</b> of the total, and most of JLR's research happens in Britain. Flip the lens to see what is left.`],
    domestic: ["Counted where the research is done, India Inc.'s R&D is a third smaller.", `With Tata Motors at its Indian R&D of ₹5,137 crore, listed R&D falls from ₹95,441 crore to about <b>${fmt.cr(indiaLoc)}</b>. The top ten now hold <b>${share(10).toFixed(0)}%</b>. Excluding the group, listed R&D grew <b>10.7% a year</b> over FY21–25, below nominal GDP growth of 13.4% — so as a share of the economy it shrank.`],
    exclude: ["Take out one group and listed R&D grew slower than the economy.", `Without Tata Motors, the remaining 465 spenders grew R&D at <b>10.7% a year</b> over FY21–25 against <b>13.4%</b> nominal GDP growth. R&D as a share of their sales fell from 0.97% to 0.69%. The "corporate R&D boom" is, outside one group, a slow drift down relative to the economy.`]
  }[LENS.v];
  $("#inc-insight-h").innerHTML = H[0]; $("#inc-insight-p").innerHTML = H[1];
  NB.add("lens-" + LENS.v, "indiainc", LENS.v === "consolidated" ? "As reported, one group (Tata Motors, consolidated with JLR) is 35% of all R&D reported by India's top 1,000 listed firms." :
    LENS.v === "domestic" ? `Counting Tata Motors at its Indian R&D (₹5,137 cr), listed-company R&D is ~${fmt.cr(indiaLoc)}, not ₹95,441 cr; top ten = ${share(10).toFixed(0)}%.` :
    "Excluding Tata Motors, listed-company R&D grew 10.7% a year in FY21–25 — slower than nominal GDP (13.4%). R&D/sales fell from 0.97% to 0.69%.");

  drawChurn(); drawClass(); drawLadder(); drawFirms(); if (INC.drawField) INC.drawField();
}
// value of firm f in year index yi (0 = FY21 … 4 = FY25) under the lens
function lensAt(f, yi) {
  if (/Tata Motors Passenger/.test(f[1])) return LENS.v === "consolidated" ? f[3 + yi] : LENS.v === "domestic" ? f[3 + yi] * CORP.tata.domestic / CORP.tata.consolidated : 0;
  return f[3 + yi];
}
function drawChurn() {
  const tata = f => /Tata Motors Passenger/.test(f[1]);
  const top10 = new Set(FIRMS.filter(f => !tata(f)).sort((a, b) => b[7] - a[7]).slice(0, 9).map(f => f[1]));
  let start = 0, end = 0; const d = { tata: 0, top: 0, rest: 0, entry: 0, exit: 0 };
  FIRMS.forEach(f => {
    const a = lensAt(f, 0), b = lensAt(f, 4); start += a; end += b;
    if (a > 0 && b > 0) d[tata(f) ? "tata" : top10.has(f[1]) ? "top" : "rest"] += b - a;
    else if (a === 0 && b > 0) d.entry += b; else if (a > 0 && b === 0) d.exit -= a;
  });
  const steps = [["FY21", start, "total"], ["Tata|Motors", d.tata], ["Next 9|big", d.top], ["Other|continuing", d.rest], ["Firms that|started", d.entry], ["Firms that|stopped", d.exit], ["FY25", end, "total"]];
  const mx = Math.max(start, end) * 1.08, mn = Math.floor(Math.min(start, end) * 0.75 / 10000) * 10000;
  const W = new Plot("#c-corpint", { w: 640, h: 340, x: [0, steps.length], y: [mn, mx], m: { l: 56, t: 20, b: 56 } });
  W.axes({ xticks: [], yfmt: v => "₹" + (v / 1000).toFixed(0) + "k" });
  W.text(W.m.l + 4, W.h - W.m.b - 6, "axis starts at ₹" + (mn / 1000) + "k", { cls: "anno", color: "var(--ink-32)" });
  let run = 0;
  steps.forEach(([k, v, t], i) => {
    const x = W.X(i + 0.5), w = 52;
    let y0, y1, col;
    if (t) { y0 = mn; y1 = v; run = v; col = "var(--wine)"; } else { y0 = run; y1 = run + v; run += v; col = v >= 0 ? "var(--teal)" : "var(--neg)"; }
    const r = S("rect", { x: x - w / 2, y: W.Y(Math.max(y0, y1)), width: w, height: Math.max(1, Math.abs(W.Y(y0) - W.Y(y1))), fill: col, opacity: t ? 1 : .85 }, W.g);
    W.hover(r, `<b>${k.replace("|", " ")}</b><br>${t ? fmt.cr(v) : (v >= 0 ? "+" : "−") + fmt.cr(Math.abs(v))}`);
    W.text(x, W.Y(Math.max(y0, y1)) - 7, t ? fmt.crShort(v) : (v >= 0 ? "+" : "−") + fmt.crShort(Math.abs(v)), { anchor: "middle", cls: "anno", color: "var(--ink-70)" });
    k.split("|").forEach((ln, j) => W.text(x, W.h - W.m.b + 20 + j * 15, ln, { anchor: "middle", cls: "anno", color: "var(--ink-50)" }));
  });
  const gr = end - start, ex = d.entry + d.exit;
  $("#churn-note").innerHTML = `Of the <b>${fmt.cr(gr)}</b> rise, <b>${Math.round((d.tata + d.top) / gr * 100)}%</b> came from ten firms that already spent heavily. New entrants added ${fmt.cr(d.entry)}; firms that stopped took away ${fmt.cr(-d.exit)}. Net renewal: <b>${Math.round(ex / gr * 100)}%</b> of growth. Corporate R&D in India grows by incumbents spending more, not by new firms starting.`;
}
function drawClass() {
  const g = CORP.nominalGdpCagr / 100, c = { fast: [0, 0], slow: [0, 0], cut: [0, 0], stop: [0, 0], start: [0, 0] };
  FIRMS.forEach(f => {
    const a = lensAt(f, 0), b = lensAt(f, 4);
    if (a > 0) { const k = b === 0 ? "stop" : Math.pow(b / a, .25) - 1 >= g ? "fast" : b >= a ? "slow" : "cut"; c[k][0]++; c[k][1] += b - a; }
    else if (b > 0) { c.start[0]++; c.start[1] += b; }
  });
  const n21 = c.fast[0] + c.slow[0] + c.cut[0] + c.stop[0];
  barList("#c-sustain", [
    { k: "Outgrew GDP (>13.4% a yr)", v: c.fast[0], c: "var(--teal)" },
    { k: "Grew, but slower than GDP", v: c.slow[0], c: "var(--sand)" },
    { k: "Spent less in FY25", v: c.cut[0], c: "var(--rose)" },
    { k: "Stopped reporting R&D", v: c.stop[0], c: "var(--neg)" },
    { k: "New: none in FY21, some in FY25", v: c.start[0], c: "var(--gold)" }
  ], { fmt: v => v + " firms" });
  $("#class-note").innerHTML = `Of the ${n21} firms that reported R&D in FY21, <b>${Math.round(c.fast[0] / n21 * 100)}%</b> outgrew the economy by FY25. <b>${Math.round((c.slow[0] + c.cut[0] + c.stop[0]) / n21 * 100)}%</b> fell behind it, cut back or stopped. For intensity to rise, the first group has to become the majority.`;
}
function drawLadder() {
  const bands = [[0, 5, "under ₹5 cr"], [5, 25, "₹5–25 cr"], [25, 100, "₹25–100 cr"], [100, 500, "₹100–500 cr"], [500, 2000, "₹500–2,000 cr"], [2000, 1e9, "over ₹2,000 cr"]];
  const vals = FIRMS.map(f => lensAt(f, 4)).filter(v => v > 0), tot = vals.reduce((a, b) => a + b, 0);
  const rows = bands.map(([lo, hi, k]) => { const v = vals.filter(x => x >= lo && x < hi); return { k, n: v.length / vals.length * 100, r: v.reduce((a, b) => a + b, 0) / tot * 100, c: v.length }; });
  const L = new Plot("#c-decile", { w: 640, h: 340, x: [-60, 60], y: [0, rows.length], m: { l: 20, r: 20, t: 30, b: 34 } });
  L.text(L.X(-30), 18, "← share of spending firms", { anchor: "middle", cls: "anno", color: "var(--slate)" });
  L.text(L.X(30), 18, "share of rupees →", { anchor: "middle", cls: "anno", color: "var(--wine)" });
  rows.forEach((r, i) => {
    const y = L.Y(rows.length - i - 0.5);
    const a = S("rect", { x: L.X(-r.n), y: y - 12, width: L.X(0) - L.X(-r.n), height: 24, fill: "var(--slate)", opacity: .75 }, L.g);
    const b = S("rect", { x: L.X(0), y: y - 12, width: L.X(r.r) - L.X(0), height: 24, fill: "var(--wine)", opacity: .85 }, L.g);
    [a, b].forEach(n => L.hover(n, `<b>${r.k}</b><br>${r.c} firms — ${r.n.toFixed(0)}% of spenders<br>${r.r.toFixed(1)}% of all listed R&D`));
    L.text(L.X(0), y - 16, r.k, { anchor: "middle", cls: "anno", color: "var(--ink-70)" });
    L.text(L.X(-r.n) - 6, y + 5, r.n.toFixed(0) + "%", { anchor: "end", cls: "anno", color: "var(--slate)" });
    L.text(L.X(r.r) + 6, y + 5, r.r.toFixed(r.r < 1 ? 1 : 0) + "%", { cls: "anno", color: "var(--wine)" });
  });
  S("line", { x1: L.X(0), x2: L.X(0), y1: 26, y2: L.h - L.m.b, stroke: "var(--ink-32)" }, L.g);
}
function drawFirms() {
  const q = $("#fx-search").value.trim().toLowerCase(), s = +$("#fx-sector").value, only = $("#fx-only").checked;
  let rows = FIRMS.filter(f => (!q || f[1].toLowerCase().includes(q)) && (s < 0 || f[2] === s) && (!only || lensVal(f) > 0));
  rows = rows.slice().sort((a, b) => lensVal(b) - lensVal(a));
  const n = rows.length; rows = rows.slice(0, 250);
  const spark = f => { const v = f.slice(3), m = Math.max(...v) || 1; return `<svg width="64" height="18" viewBox="0 0 64 18"><path d="${v.map((x, i) => (i ? "L" : "M") + (i * 15 + 2) + "," + (17 - x / m * 15)).join("")}" fill="none" stroke="${SEC_COL[f[2]]}" stroke-width="2"/></svg>`; };
  $("#t-firms").innerHTML = `<tr><th>Company</th><th>M-cap rank</th><th>Sector</th><th>FY21</th><th>FY22</th><th>FY23</th><th>FY24</th><th>FY25</th><th>CAGR</th><th>Trend</th></tr>` +
    rows.map(f => { const v25 = lensVal(f); const g = f[3] > 0 && f[7] > 0 ? (Math.pow(f[7] / f[3], .25) - 1) * 100 : null;
      return `<tr class="${/Tata Motors/.test(f[1]) ? "hl" : ""}"><td>${f[1]}</td><td>${f[0]}</td><td style="font-family:var(--sans);font-size:14px">${SEC_SHORT[f[2]]}</td>${f.slice(3, 7).map(x => `<td>${x ? fmt.int(x) : "·"}</td>`).join("")}<td><b>${v25 ? fmt.int(v25) : "·"}</b></td><td class="${g === null ? "" : g >= 13.4 ? "pos" : "neg"}">${g === null ? "—" : g.toFixed(1) + "%"}</td><td>${spark(f)}</td></tr>`; }).join("") +
    (n > 250 ? `<tr><td colspan="10" style="font-family:var(--mono);color:var(--ink-50)">Showing the top 250 of ${n} by FY25 R&D. Search or filter to see others.</td></tr>` : "");
}
function drawIce() {
  const jlr = $("#ice-checks [data-k=jlr]").checked, psu = $("#ice-checks [data-k=psu]").checked;
  const listed = CORP.total.at(-1) - (jlr ? CORP.tata.consolidated - CORP.tata.domestic : 0) - (psu ? CORP.psu.at(-1) : 0);
  const share = listed / DST_PRIVATE_FY25 * 100;
  const c = new Plot("#c-ice", { w: 1100, h: 200, x: [0, 145000], y: [0, 2], m: { l: 190, r: 40, t: 10, b: 36 } });
  c.axes({ yticks: [], xfmt: v => "₹" + (v / 1e5).toFixed(2) + "L", xticks: [0, 25000, 50000, 75000, 100000, 125000] });
  const bar = (row, a, b, col, label, tipTxt) => { const r = S("rect", { x: c.X(a), y: c.Y(row + .85), width: c.X(b) - c.X(a), height: c.Y(row + .15) - c.Y(row + .85), fill: col }, c.g); c.hover(r, tipTxt); if (label) c.text(c.X(a) + 10, c.Y(row + .5) + 5, label, { cls: "anno", color: "#fff" }); };
  c.text(c.m.l - 12, c.Y(1.5) + 5, "DST private R&D, FY25", { anchor: "end", cls: "lbl" });
  bar(1, 0, DST_PRIVATE_FY25, "var(--slate)", fmt.cr(DST_PRIVATE_FY25), "51.2% of ₹2.76 lakh crore (DST estimate)");
  c.text(c.m.l - 12, c.Y(0.5) + 5, "Top-1,000 listed (adjusted)", { anchor: "end", cls: "lbl" });
  bar(0, 0, listed, "var(--wine)", fmt.cr(listed), "Listed-company R&D after your adjustments");
  if (DST_PRIVATE_FY25 > listed) bar(0, listed, DST_PRIVATE_FY25, "rgba(42,36,38,.1)", "", "Not visible in listed filings: unlisted firms, MNC R&D centres, GCCs, research organisations");
  c.text(c.X(DST_PRIVATE_FY25) - 8, c.Y(0.5) + 5, "unseen: " + fmt.crShort(Math.max(0, DST_PRIVATE_FY25 - listed)), { anchor: "end", cls: "anno", color: "var(--ink-70)" });
  $("#ice-verdict").innerHTML = `<span class="tag">Verdict</span>With these adjustments, India's 1,000 largest listed firms account for about <b>${share.toFixed(0)}%</b> of the private R&D DST counts. ` +
    (share < 55 ? `Most private R&D in India — <b>${fmt.cr(DST_PRIVATE_FY25 - listed)}</b> — is done by firms whose R&D no stock-market filing shows: unlisted companies, multinational research centres and global capability centres. That is why the report's recommendation (g), to study unlisted and foreign firms, matters as much as any other.` : `That is close to the report's "two-thirds", but only because overseas research and public-sector firms are still counted.`);
  NB.add("iceberg", "indiainc", `After removing JLR's overseas R&D and listed PSUs, India's top 1,000 listed firms account for only ~<b>${share.toFixed(0)}%</b> of DST-measured private R&D — not two-thirds. Most private R&D is invisible in stock-market filings.`);
}

/* ===================================================================== 04 */
INIT.price = () => {
  const W = $("#tx-w"), C = $("#tx-c"), Tt = $("#tx-t"), E = $("#tx-e");
  let firm = "profit";
  seg("#tx-firm", v => { firm = v; upd(); });
  const biz = DST_PRIVATE_FY25;
  const upd = () => {
    [W, C, Tt, E].forEach(fill);
    const w = +W.value / 100, c = +C.value / 100, t = +Tt.value / 100, eps = +E.value;
    $("#tx-w-v").textContent = W.value + "%"; $("#tx-c-v").textContent = C.value + "%"; $("#tx-t-v").textContent = (+Tt.value).toFixed(2) + "%"; $("#tx-e-v").textContent = eps.toFixed(1);
    const Bp = bIndex(w, t, c), Bl = 1 - c, B = firm === "profit" ? Bp : Bl;
    const coin = $("#tx-coin"); coin.innerHTML = `<span>₹${Math.round(B * 100)}</span>`; coin.style.setProperty("--p", (B * 100) + "%");
    const items = [
      { k: "India to FY17 (200%)", v: bIndex(2, 0.3461) * 100 },
      { k: "India FY18–20 (150%)", v: bIndex(1.5, 0.3494) * 100 },
      { k: "India today (100%)", v: 100 },
      { k: "Ireland — profitable (30% credit)", v: bIndex(1, 0.125, 0.30) * 100, c: "var(--teal)" },
      { k: "Ireland — loss-making", v: 70, c: "var(--teal)" },
      { k: "Your design — " + (firm === "profit" ? "profitable" : "loss-making"), v: B * 100, self: true, c: "var(--gold)" }
    ];
    barList("#tx-bars", items, { fmt: v => "₹" + v.toFixed(0), max: 110 });
    // aggregate response: 70% profitable, 30% loss-making
    const Bmix = 0.7 * Bp + 0.3 * Bl;
    const mult = Math.pow(Bmix, eps), induced = biz * (mult - 1);
    const cost = Math.max(0, 1 - Bmix) * 0.6 * biz * mult;
    const bang = cost > 1 ? induced / cost : null;
    $("#tx-verdict").innerHTML = `<span class="tag">What this design does</span>` + (Bmix >= 0.999 ? `No support: a rupee of R&D costs firms a rupee. Business R&D follows its own trend.` :
      `For ${firm === "profit" ? "a profitable" : "a loss-making"} firm, ₹100 of research costs <b>₹${(B * 100).toFixed(0)}</b>. Across business R&D (70% profitable, 30% not), the long-run effect is about <b>${((mult - 1) * 100).toFixed(0)}% more business R&D</b> — roughly <b>${fmt.cr(induced)}</b> a year at today's scale — for about <b>${fmt.cr(cost)}</b> a year of revenue forgone. That is <b>₹${bang.toFixed(2)}</b> of extra R&D per rupee of tax support` +
      (bang < 1 ? ` — below 1, so much of the money pays for R&D that would have happened anyway.` : ` — above 1, so the incentive more than pays for itself in research terms.`) +
      (c === 0 && firm === "loss" ? ` <b>Note:</b> a deduction gives a loss-making firm nothing this year; only a refundable credit reaches it.` : ""));
    NB.add("tax", "price", Bmix >= 0.999 ? "India's 100% deduction gives a B-index of 1.00: R&D gets no tax advantage over any other cost, and loss-making firms get nothing." :
      `A ${W.value}% deduction plus ${C.value}% refundable credit cuts the cost of ₹100 of R&D to ₹${(Bp * 100).toFixed(0)} (profitable) / ₹${(Bl * 100).toFixed(0)} (loss-making); at elasticity ${eps}, ~${((mult - 1) * 100).toFixed(0)}% more business R&D for ${fmt.cr(cost)}/yr forgone (₹${bang.toFixed(2)} per ₹1).`);
  };
  [W, C, Tt, E].forEach(i => i.addEventListener("input", debounce(upd, 40)));
  upd();
};

/* ===================================================================== 05 */
INIT.mirror = () => {
  const interp = (pts, y) => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * (y - a) / (b - a); } return null; };
  const start = { China: 2000, Korea: 1985, Israel: 1995 };
  const I0 = 0.90, y0 = 2025;
  const draw = who => {
    const c = new Plot("#c-ghost", { w: 1100, h: 400, x: [2024, 2047], y: [0, 3.5], m: { l: 56, r: 150 } });
    c.axes({ yfmt: v => v.toFixed(1) + "%", xfmt: fmt.fy, xticks: [2025, 2030, 2035, 2040, 2046] });
    c.hline(2, { label: "2%", color: "var(--gold)" }); c.hline(1, { color: "var(--ink-20)" });
    const india = COUNTRY_PATHS.India.pts.filter(p => p[0] >= 2023);
    c.line(india, { color: "var(--wine)", width: 4 });
    const ghosts = {};
    ["China", "Korea", "Israel", "trend"].forEach(k => {
      const pts = [];
      for (let t = 0; t <= 21; t++) {
        let r;
        if (k === "trend") r = Math.pow(0.90 / 0.71, t / 12);
        else { const a = interp(COUNTRY_PATHS[k].pts, start[k]), b = interp(COUNTRY_PATHS[k].pts, start[k] + t); if (b === null || start[k] + t > COUNTRY_PATHS[k].pts.at(-1)[0]) break; r = b / a; }
        pts.push([y0 + t, I0 * r]);
      }
      ghosts[k] = pts;
      const on = k === who;
      c.line(pts, { color: on ? "var(--gold)" : "var(--ink-20)", width: on ? 4 : 2, dash: on ? null : "4 4", animate: on ? 1400 : 0 });
      c.text(c.X(pts.at(-1)[0]) + 8, c.Y(pts.at(-1)[1]) + 5, (k === "trend" ? "India's trend" : "at " + k + "'s pace") + " " + pts.at(-1)[1].toFixed(2) + "%", { cls: "anno", color: on ? "var(--gold-ink)" : "var(--ink-32)" });
    });
    const g = ghosts[who], hit1 = g.find(p => p[1] >= 1), hit2 = g.find(p => p[1] >= 2);
    if (hit2) { c.vline(hit2[0], { color: "var(--gold)", label: fmt.fy(hit2[0]) }); }
    const label = who === "trend" ? "India's own FY14–FY26 pace" : `${who}'s pace from ${start[who]}`;
    $("#ghost-verdict").innerHTML = `<span class="tag">Verdict</span>At <b>${label}</b>, India's intensity would reach 1% in <b>${hit1 ? fmt.fy(hit1[0]) : "—"}</b> and 2% in <b>${hit2 ? fmt.fy(hit2[0]) : "not by FY47"}</b>. ` +
      (who === "China" ? `China multiplied its intensity 2.3× in 14 years — while its GDP was growing over 10% a year in real terms. Its firms, not its state, did most of the climbing: business performs 78% of Chinese R&D.` :
       who === "Korea" ? `Korea's climb came from conglomerates competing in export markets, under a state that coordinated but did not perform the research.` :
       who === "Israel" ? `Israel's rise from a higher base shows that once a private venture pipeline exists, intensity can keep climbing for decades.` :
       `India's own pace, about 2% a year in ratio terms, gets to roughly ${g.at(-1)[1].toFixed(2)}% by FY47. The treadmill wins.`);
    NB.add("ghost-" + who, "mirror", `If India's intensity grew at ${label}, it would reach 2% in ${hit2 ? fmt.fy(hit2[0]) : "— not by FY47"}.`);
  };
  seg("#ghost-pick", draw); draw("China");

  $("#models").innerHTML = MODELS.map(m => `<div class="model"><h3>${m.c}</h3>
    <div class="row"><b>The constraint it faced</b>${m.constraint}</div>
    <div class="row"><b>What it did</b>${m.tool}</div>
    <div class="row"><b>Result</b>${m.result}</div>
    <div class="lesson">${m.lesson}</div>
    <button class="play" data-preset="${m.key}">Try the ${m.c} route in the Lab →</button></div>`).join("");
  $("#models").addEventListener("click", e => { const b = e.target.closest("[data-preset]"); if (!b) return; LAB.pending = b.dataset.preset; location.hash = "lab"; });
};

/* ===================================================================== 06 LAB */
const LAB = { p: { ...DEFAULTS }, preset: "status", t: 22, playing: false, visible: false, res: null, mc: null, base: null, pending: null };
const LEVERS = [
  { g: "Economy", items: [
    { k: "gdp", n: "Nominal GDP growth", min: 7, max: 13, step: 0.5, u: "%", d: "The denominator. Faster growth makes intensity harder to raise." },
    { k: "ideas", n: "Ideas feed growth (Romer loop)", type: "toggle", d: "Extra knowledge capital lifts GDP growth. Watch what that does to the ratio." } ] },
  { g: "Public R&D", items: [
    { k: "gPub", n: "Government + university R&D growth", min: 4, max: 20, step: 0.5, u: "%", d: "Central, state and higher education. FY21–25: central + state 9.4% a year; with higher education 13.6% (partly a wider survey)." } ] },
  { g: "Business R&D", items: [
    { k: "gListed", n: "Listed R&D-active firms: growth", min: 4, max: 22, step: 0.5, u: "%", d: "Each spender's trend. Ex-Tata FY21–25: 10.7%." },
    { k: "gOther", n: "Unlisted, MNC centres & GCCs: growth", min: 4, max: 25, step: 0.5, u: "%", d: "Private R&D that stock-market filings do not show. DST private R&D grew 32% a year FY21–25, much of it wider survey coverage." } ] },
  { g: "Participation", items: [
    { k: "entry", n: "Firms starting R&D (× today's rate)", min: 0.5, max: 5, step: 0.25, u: "×", d: "Today about 3% of non-spending listed firms start each year. Co-funding, awareness and disclosure norms raise it (report rec. d, e)." } ] },
  { g: "Tax price of R&D", items: [
    { k: "w", n: "Weighted deduction", min: 100, max: 250, step: 25, u: "%", d: "100% = plain deduction (today). 200% = pre-FY18." },
    { k: "credit", n: "Refundable credit", min: 0, max: 40, step: 5, u: "%", d: "Paid even to firms without taxable profit. Ireland: 30%." },
    { k: "lossShare", n: "Business R&D in loss-making firms", min: 10, max: 50, step: 5, u: "%", d: "These firms cannot use a deduction." },
    { k: "eps", n: "Responsiveness (elasticity)", min: -1.5, max: -0.2, step: 0.1, u: "", d: "How much R&D rises when its after-tax price falls 1%." } ] },
  { g: "RDI Scheme", items: [
    { k: "corpus", n: "Size of the fund", min: 0, max: 300000, step: 25000, u: "cr", d: "The RDI fund is ₹1 lakh crore. Lending stops when this much is out on loan; repayments (about 10% of the loan book a year) can be lent again." },
    { k: "rdi", n: "Budgeted a year", min: 0, max: 50000, step: 2500, u: "cr", d: "Budget 2026-27 allocated ₹20,000 cr of the ₹1 lakh crore fund for the year; ₹3,000 cr had been released by December 2026." },
    { k: "deploy", n: "Share actually disbursed", min: 0, max: 100, step: 5, u: "%", d: "Allocated money that never reaches firms induces nothing." },
    { k: "alpha", n: "Extra R&D per ₹ disbursed", min: 0.2, max: 1.5, step: 0.1, u: "×", d: "Additionality. Loans crowd in less than grants." } ] },
  { g: "Talent", items: [
    { k: "gRes", n: "Researcher (FTE) growth", min: 2, max: 12, step: 0.5, u: "%", d: "From 5.07 lakh. If money outruns people, part of it bids up salaries." } ] }
];
const lvFmt = (l, v) => l.u === "cr" ? "₹" + fmt.int(v) + " cr" : l.u === "×" ? (+v).toFixed(2).replace(/\.?0+$/, "") + "×" : l.u === "%" ? (+v).toFixed(1).replace(/\.0$/, "") + "%" : (+v).toFixed(1);

INIT.lab = () => {
  // presets
  $("#presets").innerHTML = Object.entries(PRESETS).map(([k, v]) => `<button data-k="${k}" class="${k === "status" ? "on" : ""}">${v.name}</button>`).join("");
  $("#presets").addEventListener("click", e => { const b = e.target.closest("button"); if (b) applyPreset(b.dataset.k); });
  // levers
  $("#levers").innerHTML = LEVERS.map(g => `<div class="lv-group"><h4>${g.g}</h4>${g.items.map(l => l.type === "toggle"
    ? `<div class="ctl" id="lv-${l.k}"><label class="toggle"><input type="checkbox" data-k="${l.k}"> ${l.n}</label><small>${l.d}</small></div>`
    : `<label class="ctl" id="lv-${l.k}"><span>${l.n} <b id="lvv-${l.k}"></b></span><input type="range" data-k="${l.k}" min="${l.min}" max="${l.max}" step="${l.step}"><small>${l.d}</small></label>`).join("")}</div>`).join("");
  $$("#levers input").forEach(i => i.addEventListener("input", () => {
    const k = i.dataset.k; LAB.p[k] = i.type === "checkbox" ? i.checked : +i.value;
    $$("#presets button").forEach(b => b.classList.remove("on")); LAB.preset = null; $("#preset-blurb").textContent = "Custom settings.";
    syncLevers(); rerun();
  }));
  buildSFD();
  LAB.base = simulate(DEFAULTS).rows;
  $("#play").addEventListener("click", () => LAB.playing ? stopPlay() : play());
  $("#reset").addEventListener("click", () => applyPreset("status"));
  $("#scrub").addEventListener("input", e => { stopPlay(); LAB.t = +e.target.value; frame(); });
  applyPreset(LAB.pending || "status"); LAB.pending = null;
  requestAnimationFrame(particleLoop);
};
window.addEventListener("hashchange", () => { if (location.hash === "#lab" && inited.lab && LAB.pending) { applyPreset(LAB.pending); LAB.pending = null; } });

function syncLevers() {
  LEVERS.forEach(g => g.items.forEach(l => {
    const i = $(`#levers input[data-k="${l.k}"]`);
    if (l.type === "toggle") i.checked = !!LAB.p[l.k]; else { i.value = LAB.p[l.k]; fill(i); $("#lvv-" + l.k).textContent = lvFmt(l, LAB.p[l.k]); }
  }));
}
function applyPreset(k) {
  LAB.preset = k; LAB.p = { ...DEFAULTS, ...PRESETS[k].p };
  $$("#presets button").forEach(b => b.classList.toggle("on", b.dataset.k === k));
  $("#preset-blurb").innerHTML = `<b>${PRESETS[k].name}.</b> ${PRESETS[k].blurb}`;
  syncLevers(); rerun(true);
}
const rerun = debounce((autoplay) => {
  LAB.res = simulate(LAB.p, { keepFirms: true });
  LAB.mc = monteCarlo(LAB.p, 120);
  LAB.read = readRun(LAB.p, LAB.res, LAB.mc);
  if (autoplay) play(); else { LAB.t = 22; frame(); story(); }
  const r = LAB.read, last = LAB.res.rows.at(-1);
  NB.add("lab-" + (LAB.preset || "custom"), "lab", `<b>${LAB.preset ? PRESETS[LAB.preset].name : "Custom run"}:</b> intensity ${last.int.toFixed(2)}% by FY47; 2% ${r.y2 ? "in " + r.y2.fy : "not reached"}; P(2% by FY47) = ${Math.round(r.p2_47 * 100)}%; business share ${last.bizShare.toFixed(0)}%; R&D-active listed firms ${last.active}.`);
}, 120);

function play() {
  LAB.playing = true; $("#play").textContent = "❚❚ Pause"; LAB.t = 0; $("#lab-story").innerHTML = `<p style="color:var(--ink-50)">Running FY25 → FY47…</p>`; $("#lab-recs").innerHTML = "";
  const t0 = performance.now(), dur = 7000;
  const step = now => {
    if (!LAB.playing) return;
    const f = Math.max(0, Math.min(1, (now - t0) / dur)), t = Math.round(f * 22);
    if (t !== LAB.t || f === 0) { LAB.t = t; frame(); }
    if (f < 1) requestAnimationFrame(step); else { stopPlay(); story(); }
  };
  requestAnimationFrame(step);
}
function stopPlay() { LAB.playing = false; $("#play").textContent = "▶ Run"; }

function frame() {
  const R = LAB.res.rows, t = Math.min(LAB.t, R.length - 1), r = R[t];
  $("#scrub").value = t; fill($("#scrub")); $("#year").textContent = r.fy; $("#field-year").textContent = r.fy;
  updateSFD(r);
  const mcp = LAB.mc.prob(2.0, END_YEAR);
  $("#lab-kpis").innerHTML = [
    [r.int.toFixed(2) + "%", "R&D intensity, " + r.fy, r.int >= 2],
    [r.bizShare.toFixed(0) + "%", "done by business (Korea 81%)", r.bizShare >= 70],
    [r.active, "of 1,000 listed firms do R&D (466 today)", r.active >= 600],
    [r.top10.toFixed(0) + "%", "of listed R&D in the top 10", r.top10 < 45],
    [Math.round(mcp * 100) + "%", "chance of 2% by FY47 (all runs)", mcp >= 0.5]
  ].map(([v, k, good]) => `<div><div class="v ${good ? "good" : ""}">${v}</div><div class="k">${k}</div></div>`).join("");
  drawFan(t); drawLabField(t); drawStack(t);
}

function drawFan(t) {
  const R = LAB.res.rows, band = LAB.mc.band, base = LAB.base;
  const ymax = Math.max(2.6, Math.ceil(Math.max(...band.map(b => b.p90)) * 2) / 2);
  const c = new Plot("#c-fan", { w: 640, h: 380, x: [BASE.y, END_YEAR], y: [0, ymax], m: { l: 50, r: 70 } });
  c.axes({ yfmt: v => v.toFixed(1) + "%", xfmt: fmt.fy, xticks: [2025, 2030, 2035, 2040, 2046] });
  c.hline(2, { label: "2%", color: "var(--gold)" }); c.hline(1, { color: "var(--ink-20)", label: "1%" });
  const b = band.slice(0, t + 1);
  c.band(b.map(x => [x.y, x.p10, x.p90]), { opacity: .12 });
  c.band(b.map(x => [x.y, x.p25, x.p75]), { opacity: .2 });
  c.line(base.map(x => [x.y, x.int]), { color: "var(--slate)", width: 2, dash: "6 5" });
  c.line(R.slice(0, t + 1).map(x => [x.y, x.int]), { width: 4 });
  if (LAB.p.gRes < 99) c.line(R.slice(0, t + 1).map(x => [x.y, x.effInt]), { color: "var(--wine-mid)", width: 1.8, dash: "2 4" });
  const r = R[t]; c.dots([[r.y, r.int]], { r: 7 }); c.text(c.X(r.y) + 10, c.Y(r.int) - 10, r.int.toFixed(2) + "%", { cls: "big", color: "var(--wine)" });
  c.text(c.X(END_YEAR) + 4, c.Y(base.at(-1).int) + 4, "status quo", { cls: "anno", color: "var(--slate)" });
  c.crosshair(R.slice(0, t + 1).map(x => x.y), y => { const i = y - BASE.y, x = R[i], q = band[i]; return `<b>${x.fy}</b><br>central ${x.int.toFixed(2)}%<br>80% range ${q.p10.toFixed(2)}–${q.p90.toFixed(2)}%<br>effective ${x.effInt.toFixed(2)}%<br>status quo ${base[i].int.toFixed(2)}%`; });
}
function drawLabField(t) {
  const cv = $("#labfield"), ctx = cv.getContext("2d"), res = LAB.res, vals = res.rows[t].firms;
  const COLS = 50, CW = cv.width / COLS, CH = cv.height / 20;
  ctx.clearRect(0, 0, cv.width, cv.height);
  res.firms.forEach((f, i) => {
    const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, v = vals[i];
    if (v > 0) {
      const isNew = f.v0 <= 0 && f.born !== null && f.born <= t;
      const a = 0.35 + 0.65 * Math.min(1, Math.log10(v + 1) / 4.2);
      ctx.globalAlpha = a; ctx.fillStyle = isNew ? "#e3a74a" : SEC_COL[f.sec];
      ctx.fillRect(x + 1.5, y + 1.5, CW - 3, CH - 3); ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = f.v0 > 0 ? "rgba(165,72,75,.7)" : "rgba(42,36,38,.18)"; ctx.lineWidth = 1; ctx.strokeRect(x + 2.5, y + 2.5, CW - 5, CH - 5);
    }
  });
  $("#labfield-legend").innerHTML = `<span><i style="background:var(--wine)"></i>R&D-active today (sector colour)</span><span><i style="background:var(--gold)"></i>started R&D in this run</span><span><i style="border:1.5px solid var(--neg)"></i>stopped</span><span><i style="border:1.5px solid var(--ink-20)"></i>no R&D</span>`;
}
function drawStack(t) {
  const R = LAB.res.rows.slice(0, t + 1), all = LAB.res.rows;
  const ymax = Math.ceil(Math.max(...all.map(r => r.gerd)) / 1e5 * 1.1);
  const c = new Plot("#c-stack", { w: 640, h: 340, x: [BASE.y, END_YEAR], y: [0, ymax], m: { l: 50, r: 20 } });
  c.axes({ yfmt: v => v, xfmt: fmt.fy, xticks: [2025, 2030, 2035, 2040, 2046] });
  const layers = [["pub", "Government & universities", "var(--slate)"], ["listed", "Listed firms (agents)", "var(--wine)"], ["other", "Unlisted, MNC & GCC", "var(--rose)"], ["rdi", "Induced by RDI", "var(--gold)"]];
  let base = R.map(() => 0);
  layers.forEach(([k, , col]) => { const top = R.map((r, i) => base[i] + r[k] / 1e5); c.band(R.map((r, i) => [r.y, base[i], top[i]]), { color: col, opacity: .9 }); base = top; });
  $("#lg-stack").innerHTML = layers.map(l => `<span><i style="background:${l[2]}"></i>${l[1]}</span>`).join("");
}
function story() {
  const r = LAB.read;
  $("#lab-story").innerHTML = r.lines.map(l => `<p>${l}</p>`).join("");
  $("#lab-recs").innerHTML = r.recs.map(x => `<div class="rec"><div class="rk">${x.k === "tax" || x.k === "rdi" || x.k === "talent" ? "★ dashboard" : "Report rec. " + x.k}</div><b>${x.t}</b><p>${x.why}</p></div>`).join("");
}

/* ---- stock and flow diagram ---- */
const SFD = { pipes: [], parts: [] };
function buildSFD() {
  const s = $("#sfd"); s.innerHTML = "";
  const defs = S("defs", {}, s);
  const mk = S("marker", { id: "arr", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto" }, defs);
  S("path", { d: "M0,0 L10,5 L0,10 z", fill: "var(--wine-mid)" }, mk);
  const cloud = (x, y, txt) => { S("ellipse", { class: "cloud", cx: x, cy: y, rx: 62, ry: 17 }, s); const t = S("text", { class: "cloud-t", x, y: y + 4, "text-anchor": "middle" }, s); t.textContent = txt; };
  cloud(150, 22, "Budgets"); cloud(450, 22, "Firms' cash flow"); cloud(750, 22, "Global capital");
  cloud(800, 380, "Depreciation 15%");
  // pipes
  const pipe = (id, d) => { S("path", { class: "pipe", d }, s); const p = S("path", { class: "pipe-in", d }, s); SFD.pipes.push({ id, p, rate: 0.5, parts: [] }); return p; };
  pipe("pub", "M150,40 L150,92"); pipe("listed", "M450,40 L450,92"); pipe("other", "M750,40 L750,92");
  pipe("kp", "M150,192 L150,260 Q150,300 200,300 L340,330".replace("L340,330", "L330,300 Q340,300 360,330"));
  pipe("kl", "M450,192 L450,330"); pipe("ko", "M750,192 L750,260 Q750,300 700,300 L570,300 Q560,300 540,330");
  pipe("dep", "M560,380 L738,380");
  const stocks = [
    { id: "pub", x: 40, y: 92, w: 220, t: "Public R&D", col: "var(--slate)" },
    { id: "listed", x: 340, y: 92, w: 220, t: "Listed firms' R&D", col: "var(--wine)" },
    { id: "other", x: 640, y: 92, w: 220, t: "Unlisted · MNC · GCC", col: "var(--rose)" },
    { id: "K", x: 340, y: 330, w: 220, t: "Knowledge capital", col: "var(--teal)" }
  ];
  SFD.stocks = {};
  stocks.forEach(k => {
    const g = S("g", { class: "stock" }, s);
    S("rect", { class: "shell", x: k.x, y: k.y, width: k.w, height: 100 }, g);
    const f = S("rect", { class: "fill", x: k.x + 2, y: k.y + 98, width: k.w - 4, height: 0, fill: k.col, opacity: .85 }, g);
    const t = S("text", { class: "t", x: k.x + 10, y: k.y - 8 }, g); t.textContent = k.t;
    const v = S("text", { class: "v", x: k.x + k.w - 10, y: k.y + 26, "text-anchor": "end" }, g);
    SFD.stocks[k.id] = { ...k, f, v };
  });
  // valves
  const valve = (x, y, lever, label) => {
    const g = S("g", { class: "valve", transform: `translate(${x},${y})` }, s);
    S("polygon", { points: "-12,-9 12,9 12,-9 -12,9" }, g);
    const t = S("text", { x: 18, y: 4 }, g); t.textContent = label;
    g.addEventListener("click", () => { const el = $("#lv-" + lever); el.scrollIntoView({ block: "center", behavior: "smooth" }); el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); });
    return t;
  };
  SFD.vl = {
    pub: valve(150, 64, "gPub", ""), listed: valve(450, 64, "entry", ""), other: valve(750, 64, "gOther", ""),
    talent: valve(450, 262, "gRes", "")
  };
  // GDP box + researchers
  const box = (x, y, w, h, t) => { S("rect", { x, y, width: w, height: h, fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": 1.5, "stroke-dasharray": "5 3" }, s); const tt = S("text", { x: x + 10, y: y + 20, class: "gauge-t" }, s); tt.textContent = t; const v = S("text", { x: x + 10, y: y + 46, class: "big", fill: "var(--ink)", style: "font:700 19px var(--mono)" }, s); return v; };
  SFD.gdp = box(30, 340, 220, 70, "GDP — the denominator");
  SFD.res = box(640, 216, 220, 62, "Researchers (FTE)");
  S("path", { class: "link", d: "M340,395 Q290,420 252,395" }, s);
  const l1 = S("text", { class: "loop", x: 262, y: 440, fill: "var(--teal)" }, s); l1.textContent = "R1 ideas → growth";
  S("path", { class: "link", d: "M640,250 Q540,250 470,262" }, s);
  const l2 = S("text", { class: "loop", x: 488, y: 210, fill: "var(--neg)" }, s); l2.textContent = "B2 talent ceiling";
  const l3 = S("text", { class: "loop", x: 34, y: 330, fill: "var(--slate)" }, s); l3.textContent = "B1 ÷ GDP: growth dilutes the ratio";
  SFD.intensity = S("text", { x: 880, y: 455, "text-anchor": "end", style: "font:700 30px var(--mono)", fill: "var(--wine)" }, s);
  const it = S("text", { x: 880, y: 425, "text-anchor": "end", class: "gauge-t" }, s); it.textContent = "intensity = R&D ÷ GDP";
  // particles
  SFD.pipes.forEach(pp => { const L = pp.p.getTotalLength(); pp.L = L; for (let i = 0; i < Math.max(3, Math.round(L / 45)); i++) pp.parts.push({ d: i / Math.max(3, Math.round(L / 45)), c: S("circle", { class: "particle", r: 5 }, s) }); });
}
function updateSFD(r) {
  const R = LAB.res.rows, maxV = Math.max(...R.map(x => Math.max(x.pub, x.listed, x.other + x.rdi))), maxK = Math.max(...R.map(x => x.K));
  const set = (id, v, max) => { const k = SFD.stocks[id], h = Math.max(2, 96 * v / max); k.f.setAttribute("y", k.y + 98 - h); k.f.setAttribute("height", h); k.v.textContent = "₹" + (v / 1e5).toFixed(2) + "L cr"; };
  set("pub", r.pub, maxV); set("listed", r.listed, maxV); set("other", r.other + r.rdi, maxV); set("K", r.K, maxK);
  SFD.vl.pub.textContent = lvFmt({ u: "%" }, LAB.p.gPub) + "/yr";
  SFD.vl.listed.textContent = "entry " + lvFmt({ u: "×" }, LAB.p.entry) + " · B " + LAB.res.Bnew.toFixed(2);
  SFD.vl.other.textContent = lvFmt({ u: "%" }, LAB.p.gOther) + "/yr";
  SFD.vl.talent.textContent = r.leak > 1 ? r.leak.toFixed(0) + "% leaks to wages" : "absorbed";
  SFD.vl.talent.setAttribute("fill", r.leak > 3 ? "var(--neg)" : "var(--wine-dark)");
  SFD.gdp.textContent = "₹" + (r.gdp / 1e5).toFixed(0) + " lakh cr";
  SFD.res.textContent = (r.res / 1e5).toFixed(1) + " lakh · " + Math.round(r.perMillion) + "/mn";
  SFD.intensity.textContent = r.int.toFixed(2) + "%";
  const g = t => t > 0 ? R[t].gerd / R[t - 1].gerd - 1 : 0.1;
  const rate = (a, b) => Math.max(0.15, Math.min(2.2, (b / a - 1) * 10));
  const t = r.t, prev = R[Math.max(0, t - 1)];
  const rates = { pub: 1 + LAB.p.gPub / 10 - 0.5, listed: rate(prev.listed || 1, r.listed || 1) + .4, other: rate(prev.other, r.other) + .4, kp: .8, kl: .8, ko: .8, dep: .5 };
  SFD.pipes.forEach(pp => pp.rate = rates[pp.id] ?? .6);
}
function particleLoop() {
  if (LAB.visible && SFD.pipes.length) {
    SFD.pipes.forEach(pp => pp.parts.forEach(q => {
      q.d = (q.d + 0.0025 * pp.rate) % 1;
      const pt = pp.p.getPointAtLength(q.d * pp.L); q.c.setAttribute("cx", pt.x); q.c.setAttribute("cy", pt.y);
    }));
  }
  requestAnimationFrame(particleLoop);
}

/* ===================================================================== 07 */
const AM = {
  E: [
    ["E1", "GERD ×4 since FY11; intensity 0.77% → 0.84%", "treadmill"],
    ["E2", "Business does 49% of R&D; 78–94% in Korea, China, US, Israel", "payers"],
    ["E3", "Non-business R&D is 0.43% of GDP vs 0.6–0.95% in peers", "payers"],
    ["E4", "534 of the top 1,000 listed firms report no R&D", "indiainc"],
    ["E5", "Top 10 = 59.5%; Tata Motors (incl. JLR) = 35%", "indiainc"],
    ["E6", "Ex-Tata listed R&D grew 10.7%/yr vs GDP 13.4%", "indiainc"],
    ["E7", "No disclosure template; Ind AS 38 capitalisation; standalone vs consolidated", "indiainc"],
    ["E8", "Deduction 200% → 100%: B-index 0.47 → 1.00", "price"],
    ["E9", "354 researchers per million vs Korea's 8,714", "method"],
    ["E10", "Broad-research sectors (Health Care, Materials, IT) grew R&D slower than GDP", "sectors"],
    ["E11", "Growth FY21–25 came from incumbents; new entrants added little", "indiainc"],
    ["E12", "Co-funding yield falls from ~88 to ~61 paise per rupee as budgets rise", "sectors"]
  ],
  F: [
    ["F1", "A treadmill: R&D must outgrow GDP by ~3½ pts a year to reach 2% by 2047", ["E1"]],
    ["F2", "The gap is mostly a business gap; the state cannot close it alone", ["E2", "E3"]],
    ["F3", "Corporate R&D is narrow, concentrated and slower than GDP", ["E4", "E5", "E6", "E10", "E11"]],
    ["F4", "Corporate R&D cannot be seen clearly", ["E7", "E5"]],
    ["F5", "The price signal for R&D was removed", ["E8"]],
    ["F6", "Money can outrun the research workforce", ["E9", "E12"]]
  ],
  R: [
    ["a", "Standardise the definition of R&D (Frascati-based)", ["F4"]],
    ["b", "A standard disclosure template: revenue, capital, total, % of sales; standalone & consolidated", ["F4"]],
    ["c", "A separate R&D line in financial statements, as China did in 2018", ["F4"]],
    ["d", "Sensitise companies; recognise high-quality disclosure", ["F3", "F4"]],
    ["e", "Broaden participation: mid-sized and manufacturing firms, co-funded R&D", ["F2", "F3"]],
    ["f", "A national corporate R&D portal for benchmarking", ["F4"]],
    ["g", "Study unlisted and foreign companies operating in India", ["F2", "F4"]],
    ["★1", "A refundable R&D credit that reaches young and loss-making firms", ["F5", "F3"]],
    ["★2", "Disburse the RDI corpus at pace; publish its additionality", ["F1", "F2"]],
    ["★3", "Grow researchers in step with spending", ["F6"]],
    ["★4", "Keep public R&D growing — necessary, not sufficient", ["F1", "F2"]]
  ]
};
INIT.actions = () => {
  const col = (h, arr, cls, sub) => `<div class="am-col"><h4>${h}</h4>${arr.map(x => `<div class="am-card ${cls}" data-id="${x[0]}"><span class="tag">${x[0]}</span>${sub ? ` <a href="#${x[2]}" data-tab="${x[2]}" style="font:12px var(--mono)">see →</a>` : ""}<b>${x[1]}</b></div>`).join("")}</div>`;
  $("#am-cols").innerHTML = col("Evidence", AM.E, "", true) + col("Findings", AM.F, "") + col("Recommendations", AM.R, "rec");
  const links = []; AM.F.forEach(f => f[2].forEach(e => links.push([e, f[0]]))); AM.R.forEach(r => r[2].forEach(f => links.push([f, r[0]])));
  AM.links = links;
  $$(".am-card").forEach(c => {
    c.addEventListener("mouseenter", () => {
      const id = c.dataset.id, on = new Set([id]);
      let grow = true; while (grow) { grow = false; links.forEach(([a, b]) => { if (on.has(a) && !on.has(b) && isDown(id, a)) { on.add(b); grow = true; } if (on.has(b) && !on.has(a) && isUp(id, b)) { on.add(a); grow = true; } }); }
      $$(".am-card").forEach(x => { x.classList.toggle("lit", on.has(x.dataset.id)); x.classList.toggle("dim", !on.has(x.dataset.id)); });
      $$("#argmap-svg path").forEach(p => p.classList.toggle("lit", on.has(p.dataset.a) && on.has(p.dataset.b)));
    });
    c.addEventListener("mouseleave", () => { $$(".am-card").forEach(x => x.classList.remove("lit", "dim")); $$("#argmap-svg path").forEach(p => p.classList.remove("lit")); });
  });
  // directional closure helpers
  const order = id => id.startsWith("E") ? 0 : id.startsWith("F") ? 1 : 2;
  function isDown(src, node) { return order(node) >= order(src); }
  function isUp(src, node) { return order(node) <= order(src); }
  window.addEventListener("resize", debounce(drawArgLinks, 150));
  drawArgLinks();

  renderQuiz("#quiz-main", [3, 4, 5, 6, 7, 8]);
  NB.render();
};
function drawArgLinks() {
  const svg = $("#argmap-svg"); if (!svg || !AM.links) return; svg.innerHTML = "";
  const box = $("#argmap").getBoundingClientRect();
  AM.links.forEach(([a, b]) => {
    const A = $(`.am-card[data-id="${a}"]`), B = $(`.am-card[data-id="${b}"]`); if (!A || !B) return;
    const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
    if (!ra.width) return;
    const x1 = ra.right - box.left, y1 = ra.top + ra.height / 2 - box.top, x2 = rb.left - box.left, y2 = rb.top + rb.height / 2 - box.top, mx = (x1 + x2) / 2;
    S("path", { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, "data-a": a, "data-b": b }, svg);
  });
}


/* ------------------------------------------------------------- guess first
   Discovery cards: the reader commits to a guess before the number appears. */
const QUIZ = [
  { q: "Of India's 1,000 largest listed companies, what share report any R&D spending at all?", min: 0, max: 100, step: 1, u: "%", a: 46.6, start: 75,
    why: "466 of 1,000. In the other 534 there is not a single rupee of identifiable R&D in the filings.", tab: "indiainc" },
  { q: "What share of India's GDP goes to research and development?", min: 0, max: 4, step: 0.05, u: "%", a: 0.84, start: 2,
    why: "0.84% in FY24 (DST). China is at 2.80%, Korea 5.1%, Israel 6.8%.", tab: "treadmill" },
  { q: "Leave out Tata Motors. How fast did the R&D of the other listed companies grow each year, FY21–25?", min: 0, max: 30, step: 0.5, u: "%", a: 10.7, start: 18,
    why: "10.7% a year, while nominal GDP grew 13.4%. As a share of the economy, the rest of corporate R&D shrank.", tab: "indiainc" },
  { q: "How much of all R&D reported by the top 1,000 listed firms comes from just ten companies?", min: 0, max: 100, step: 1, u: "%", a: 59.5, start: 30,
    why: "59.5%, up from 52.2% in FY21. Concentration is rising, not falling.", tab: "indiainc" },
  { q: "Take out R&D done abroad and by public-sector firms. What share of India's private R&D do the top 1,000 listed firms account for?", min: 0, max: 100, step: 1, u: "%", a: 41, start: 70,
    why: "About 41% of DST's private R&D. Most private research in India happens in firms no stock-market filing can see: unlisted companies, MNC research centres, GCCs.", tab: "indiainc" },
  { q: "How many full-time researchers does India have per million people?", min: 0, max: 3000, step: 10, u: "", a: 354, start: 1200,
    why: "354 (DST, 2024). Korea has 8,714 — about 25 times as many.", tab: "lab" },
  { q: "After tax, what does ₹100 of R&D cost a profitable Indian company today?", min: 40, max: 110, step: 1, u: "₹", a: 100, start: 70, pre: true,
    why: "₹100. Since FY21 the R&D deduction is 100%: research gets no tax advantage over any other cost. Before FY18 it cost about ₹47.", tab: "price" },
  { q: "Of the gap in R&D intensity between India and China, what share is business R&D?", min: 0, max: 100, step: 1, u: "%", a: 90, start: 50,
    why: "About 90%. India's public R&D is lower than China's too, but the gap is overwhelmingly in firms.", tab: "payers" },
  { q: "Which listed sector has the highest share of its companies doing any R&D?", choices: ["IT", "Health Care", "Materials", "Industrials"], a: "Materials",
    why: "Materials — 71% of chemicals, metals and cement firms report R&D, slightly ahead of Health Care (69%). IT, the sector people associate with innovation, is at about half.", tab: "sectors" }
];
function renderQuiz(sel, ids) {
  const el = $(sel); if (!el) return;
  const fmtA = (q, v) => q.pre ? q.u + v : (+v).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + q.u;
  el.innerHTML = ids.map(i => { const q = QUIZ[i]; return `<div class="quiz" data-i="${i}">
      <div class="qz-q">${q.q}</div>
      ${q.choices ? `<div class="seg qz-choices">${q.choices.map(c => `<button data-v="${c}">${c}</button>`).join("")}</div>`
        : `<label class="ctl"><span>Your guess <b class="qz-g">${fmtA(q, q.start)}</b></span><input type="range" min="${q.min}" max="${q.max}" step="${q.step}" value="${q.start}"></label>`}
      <button class="ghost-btn qz-go">Reveal</button>
      <div class="qz-a"></div></div>`; }).join("");
  el.querySelectorAll(".quiz").forEach(card => {
    const q = QUIZ[+card.dataset.i], inp = card.querySelector("input[type=range]");
    let choice = null;
    if (inp) { fill(inp); inp.addEventListener("input", () => { fill(inp); card.querySelector(".qz-g").textContent = fmtA(q, inp.value); }); }
    card.querySelectorAll(".qz-choices button").forEach(b => b.addEventListener("click", () => { choice = b.dataset.v; card.querySelectorAll(".qz-choices button").forEach(x => x.classList.toggle("on", x === b)); }));
    card.querySelector(".qz-go").addEventListener("click", () => {
      let verdict;
      if (q.choices) { if (!choice) { toast("Pick an answer first."); return; } verdict = choice === q.a ? "Right." : `Not quite — you said ${choice}.`; }
      else {
        const g = +inp.value, off = Math.abs(g - q.a) / (q.max - q.min);
        verdict = off < 0.04 ? "Spot on." : off < 0.12 ? `Close — you guessed ${fmtA(q, g)}.` : `You guessed ${fmtA(q, g)}. ${g > q.a ? "Lower than you thought." : "Higher than you thought."}`;
        inp.disabled = true;
      }
      card.classList.add("done");
      card.querySelector(".qz-a").innerHTML = `<div class="qz-num">${q.choices ? q.a : fmtA(q, q.a)}</div><p><b>${verdict}</b> ${q.why} <a href="#${q.tab}" data-tab="${q.tab}">See why →</a></p>`;
      card.querySelector(".qz-go").remove();
      NB.add("quiz-" + card.dataset.i, q.tab, `${q.q.replace(/\?$/, "")}: <b>${q.choices ? q.a : fmtA(q, q.a)}</b>. ${q.why}`);
    });
  });
}

/* ===================================================================== 08 */
INIT.method = () => {
  $("#vintage-note").textContent = VINTAGE.note;
  $(".basefy").textContent = BASE.fy;
  $("#sources").innerHTML = Object.values(SRC).map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.label}</a></li>`).join("");
};

/* ------------------------------------------------------------- boot */
function openNB() { $("#notebook").classList.add("open"); $("#notebook").setAttribute("aria-hidden", "false"); }
function closeNB() { $("#notebook").classList.remove("open"); $("#notebook").setAttribute("aria-hidden", "true"); }
document.addEventListener("DOMContentLoaded", () => {
  $$(".vintage").forEach(e => e.textContent = VINTAGE.label);
  $("#nb-open").addEventListener("click", openNB);
  $("#nb-close").addEventListener("click", closeNB);
  document.addEventListener("click", e => { if (e.target.closest(".nb-link")) { e.preventDefault(); openNB(); } });
  $("#nb-clear").addEventListener("click", () => { NB.items = []; localStorage.removeItem("rr-notebook"); NB.render(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeNB(); });
  NB.render();
  show(location.hash.slice(1) || "start");
});
