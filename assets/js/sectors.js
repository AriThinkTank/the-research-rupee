/* ==========================================================================
   SECTOR BETS — sector statistics from the 1,000 firms, and a simulator for
   where a public R&D rupee buys the most.

   For each sector s, from the firm data (Tata Motors at its domestic R&D):
     B      FY25 R&D, Rs crore
     g0     FY21–25 growth of R&D (Tata Motors left out, no domestic history)
     breadth share of the sector's listed firms that do any R&D
     top3   share of sector R&D held by its three largest spenders
     effN   effective number of spenders = 1 / Herfindahl index
     idle   listed firms in the sector that report no R&D

   Simulator. A public co-funding rupee x_s placed in sector s induces
       induced_s(x) = α_s · K_s · (1 − e^(−x / K_s))
   α_s  additionality of the first rupee: 0.4 + 1.0·(1 − top3_s). Money that
        lands in concentrated sectors mostly reaches big firms, which the OECD
        finds add about ₹0.4 per rupee; dispersed sectors reach smaller firms,
        which add ₹1.0–1.4.
   K_s  absorptive capacity, Rs crore a year: 0.35·B_s + 12·idle_s·propensity_s.
        Existing R&D teams can absorb some money; idle firms in R&D-prone
        sectors can absorb more by starting. Past K_s, each rupee buys less.
   New R&D firms drawn in: 0.25·idle_s·min(1, propensity_s)·(1 − e^(−x/K_s)).
   Goal value = w_scale·induced + w_spill·σ·spill_s·induced
              + w_self·strat_s·induced + w_breadth·₹100 cr·new firms
   The optimiser hands out the budget in small slices, each to whichever
   sector adds the most value next. Because every curve bends, that greedy
   rule finds the best split.
   ========================================================================== */

const SECTOR_JUDGEMENT = {   // editable judgements, 0–1, with reasons
  "Consumer Discretionary": { spill: 0.5, strat: 0.6, why: "Automobiles and EVs: batteries, power electronics and software spill into other sectors; EV supply chains are import-heavy." },
  "Health Care":            { spill: 0.6, strat: 0.9, why: "China supplied 73.7% of India's API and intermediate imports in FY25 (NSE–PSA report); biotech knowledge spills widely." },
  "Industrials":            { spill: 0.6, strat: 0.9, why: "Defence, aerospace and capital goods: dual-use technologies, long supplier chains." },
  "IT":                     { spill: 0.7, strat: 0.5, why: "Software and AI diffuse into every sector; India already earns from IT services, so the self-reliance gap is smaller." },
  "Energy":                 { spill: 0.4, strat: 0.8, why: "Energy-transition technologies; high import dependence in oil, gas and solar supply chains." },
  "Materials":              { spill: 0.4, strat: 0.6, why: "Speciality chemicals and metals feed pharma, electronics and autos." },
  "Utilities":              { spill: 0.3, strat: 0.5, why: "Grid and storage R&D; mostly applied, limited spillover." },
  "Consumer Staples":       { spill: 0.2, strat: 0.2, why: "Product and process development; little strategic exposure." },
  "Communication Services": { spill: 0.5, strat: 0.5, why: "Telecom equipment and networks; spillovers through digital infrastructure." }
};
const SIM_SECTORS = Object.keys(SECTOR_JUDGEMENT);
const NEW_FIRM_VALUE = 100;   // Rs crore-equivalent value placed on each firm that starts R&D

function sectorStats() {
  const tata = f => /Tata Motors Passenger/.test(f[1]);
  const all = FIRM_SECTORS.map((name, idx) => {
    const fs = FIRMS.filter(f => f[2] === idx);
    const vals = fs.map(f => tata(f) ? CORP.tata.domestic : f[7]).filter(v => v > 0).sort((a, b) => b - a);
    const B = vals.reduce((a, b) => a + b, 0);
    const g21 = fs.filter(f => !tata(f)).reduce((a, f) => a + f[3], 0), g25 = fs.filter(f => !tata(f)).reduce((a, f) => a + f[7], 0);
    const g0 = g21 > 0 ? Math.pow(g25 / g21, 1 / 4) - 1 : null;
    const hhi = B ? vals.reduce((a, v) => a + (v / B) ** 2, 0) : 1;
    return { name, idx, n: fs.length, active: vals.length, B, g0, breadth: vals.length / fs.length,
      top1: B ? vals[0] / B : 0, top3: B ? vals.slice(0, 3).reduce((a, b) => a + b, 0) / B : 1,
      effN: B ? 1 / hhi : 0, idle: fs.length - vals.length, median: vals.length ? vals[Math.floor(vals.length / 2)] : 0 };
  });
  const overall = all.reduce((a, s) => a + s.active, 0) / all.reduce((a, s) => a + s.n, 0);
  all.forEach(s => { s.prop = s.breadth / overall; s.alpha = 0.4 + 1.0 * (1 - s.top3); s.K = 0.35 * s.B + 12 * s.idle * Math.min(1.5, s.prop); });
  return { all, overall };
}

const SB = { stats: null, budget: 10000, sigma: 1.6, w: { scale: 1, spill: 0.5, self: 0.5, breadth: 0.5 }, strategy: "optimal", own: {}, judge: JSON.parse(JSON.stringify(SECTOR_JUDGEMENT)) };

function sim(s) { return SB.stats.all.find(x => x.name === s); }
function induced(s, x) { const k = sim(s); return k.alpha * k.K * (1 - Math.exp(-x / k.K)); }
function newFirms(s, x) { const k = sim(s); return 0.25 * k.idle * Math.min(1, k.prop) * (1 - Math.exp(-x / k.K)); }
function value(s, x) {
  const i = induced(s, x), j = SB.judge[s], w = SB.w;
  return w.scale * i + w.spill * SB.sigma * j.spill * i + w.self * j.strat * i + w.breadth * NEW_FIRM_VALUE * newFirms(s, x);
}
function allocate(kind) {
  const B = SB.budget, out = {}; SIM_SECTORS.forEach(s => out[s] = 0);
  if (kind === "equal") SIM_SECTORS.forEach(s => out[s] = B / SIM_SECTORS.length);
  else if (kind === "money") { const T = SIM_SECTORS.reduce((a, s) => a + sim(s).B, 0); SIM_SECTORS.forEach(s => out[s] = B * sim(s).B / T); }
  else if (kind === "own") { const T = SIM_SECTORS.reduce((a, s) => a + (SB.own[s] ?? 1), 0); SIM_SECTORS.forEach(s => out[s] = B * (SB.own[s] ?? 1) / T); }
  else { const step = B / 400; for (let i = 0; i < 400; i++) { let best = null, gain = -1; SIM_SECTORS.forEach(s => { const g = value(s, out[s] + step) - value(s, out[s]); if (g > gain) { gain = g; best = s; } }); out[best] += step; } }
  return out;
}
function score(al) {
  let v = 0, ind = 0, nf = 0;
  SIM_SECTORS.forEach(s => { v += value(s, al[s]); ind += induced(s, al[s]); nf += newFirms(s, al[s]); });
  return { v, ind, nf, perRupee: ind / SB.budget, valuePer: v / SB.budget };
}
function project(al, years = 10) {   // FY35: mean-reverting growth, not straight lines
  const gL = 0.115, out = {};
  SIM_SECTORS.forEach(s => {
    const k = sim(s); let b = k.B;
    for (let t = 1; t <= years; t++) b *= 1 + gL + ((k.g0 ?? gL) - gL) * Math.exp(-t / 4);
    out[s] = { base: b, add: induced(s, al[s]) * Math.pow(1.105, years) };
  });
  return out;
}

/* ------------------------------------------------------------------ UI */
INIT.sectors = () => {
  SB.stats = sectorStats();
  renderQuiz("#quiz-sec", [8]);
  drawMomentum(); drawDependence(); setupStress(); setupBets();
};

function drawMomentum() {
  const S0 = SB.stats.all.filter(s => s.g0 !== null && s.B > 50);
  const c = new Plot("#c-momentum", { w: 760, h: 500, x: [0, 50], y: [10, 85], m: { l: 56, r: 30, t: 44, b: 52 } });
  c.axes({ xfmt: v => v + "%", yfmt: v => v + "%", xlabel: "R&D growth a year, FY21–25 →", ylabel: "share of the sector's firms doing any R&D ↑" });
  c.vline(13.4, { color: "var(--gold-ink)" });
  c.text(c.X(13.4) + 6, c.Y(13), "nominal GDP 13.4%", { cls: "anno", color: "var(--gold-ink)" });
  c.hline(SB.stats.overall * 100, { label: "all sectors " + (SB.stats.overall * 100).toFixed(0) + "%", color: "var(--ink-32)" });
  const q = (x, y, t, an) => c.text(c.X(x), c.Y(y), t, { cls: "anno", color: "var(--ink-32)", anchor: an });
  q(12.8, 82, "BROAD BUT SLOW", "end"); q(49, 82, "BROAD AND FAST", "end"); q(12.8, 37, "NARROW AND SLOW", "end"); q(49, 37, "NARROW BUT FAST", "end");
  const maxB = Math.max(...S0.map(s => s.B)), placed = [];
  [...S0].sort((a, b) => b.B - a.B).forEach(s => {
    const x = Math.min(49, s.g0 * 100), y = s.breadth * 100, r = 6 + 24 * Math.sqrt(s.B / maxB);
    const dot = S("circle", { cx: c.X(x), cy: c.Y(y), r, fill: SEC_COL[s.idx], opacity: .72, stroke: "#fff", "stroke-width": 1.5 }, c.g);
    c.hover(dot, `<b>${s.name}</b><br>FY25 R&D ${fmt.cr(s.B)}<br>growth ${(s.g0 * 100).toFixed(1)}% a year${s.g0 > .49 ? " (off scale)" : ""}<br>${s.active} of ${s.n} firms do R&D<br>effective number of spenders ${s.effN.toFixed(1)}`);
    let lx = c.X(x) + r + 5, ly = c.Y(y) + 4;
    while (placed.some(p => Math.abs(p[1] - ly) < 15 && Math.abs(p[0] - lx) < 110)) ly += 15;
    placed.push([lx, ly]);
    c.text(lx, ly, SEC_SHORT[s.idx], { cls: "lbl" });
  });
  const tot = S0.reduce((a, s) => a + s.B, 0), ov = SB.stats.overall, gdp = 0.134;
  const quad = (b, f) => S0.filter(s => (s.breadth > ov) === b && (s.g0 >= gdp) === f);
  const bs = quad(true, false), bf = quad(true, true), nf = quad(false, true);
  const share = arr => Math.round(arr.reduce((a, s) => a + s.B, 0) / tot * 100);
  const names = arr => arr.map(s => s.name).join(", ");
  $("#momentum-insight").innerHTML = `Sectors left of the gold line grew R&D more slowly than the economy, so their weight in it fell. <b>${names(bs)}</b> — where research is most widespread — sit there, and together they hold <b>${share(bs)}%</b> of listed R&D. Health Care, the pharmaceutical core of Indian research, grew just <b>${(sim("Health Care").g0 * 100).toFixed(1)}%</b> a year.` +
    (bf.length ? ` The only broad and fast sector${bf.length > 1 ? "s are" : " is"} <b>${names(bf)}</b>, with ${share(bf)}% of R&D between ${bf.length > 1 ? "them" : "it"}.` : "") +
    (nf.length ? ` The fastest growers — ${names(nf)} — start from tiny, concentrated bases.` : "") +
    ` India's R&D grows where it is narrow and slows where it is broad. Intensity will not rise until the broad sectors speed up.`;
  NB.add("momentum", "sectors", `Sectors where research is widespread (${names(bs)}) hold ${share(bs)}% of listed R&D but grew slower than GDP in FY21–25.`);
}

function drawDependence() {
  const S0 = SB.stats.all.filter(s => s.active >= 3).sort((a, b) => b.active - a.active);
  const c = new Plot("#c-depend", { w: 760, h: 420, x: [1, 150], xlog: true, y: [0, S0.length], m: { l: 160, r: 40, t: 20, b: 44 } });
  c.axes({ yticks: [], xticks: [1, 2, 5, 10, 20, 50, 100], xlabel: "number of firms (log scale) →" });
  S0.forEach((s, i) => {
    const y = c.Y(i + 0.5);
    S("line", { x1: c.X(Math.max(1, s.effN)), x2: c.X(s.active), y1: y, y2: y, stroke: "var(--ink-20)", "stroke-width": 6, "stroke-linecap": "round" }, c.g);
    const a = S("circle", { cx: c.X(s.active), cy: y, r: 8, fill: "var(--paper)", stroke: SEC_COL[s.idx], "stroke-width": 3 }, c.g);
    const b = S("circle", { cx: c.X(Math.max(1, s.effN)), cy: y, r: 8, fill: SEC_COL[s.idx] }, c.g);
    c.hover(a, `<b>${s.name}</b><br>${s.active} firms report R&D`);
    c.hover(b, `<b>${s.name}</b><br>behaves like ${s.effN.toFixed(1)} equal-sized spenders<br>top firm holds ${(s.top1 * 100).toFixed(0)}%`);
    c.text(c.m.l - 12, y + 5, SEC_SHORT[s.idx], { anchor: "end", cls: "lbl" });
    c.text(c.X(s.active) + 14, y + 5, `${s.active} → ${s.effN.toFixed(1)}`, { cls: "anno", color: "var(--ink-50)" });
  });
  const worst = [...S0].sort((a, b) => a.effN / a.active - b.effN / b.active)[0];
  $("#depend-insight").innerHTML = `A sector with 30 R&D-active firms of very different sizes behaves, for policy purposes, like far fewer. The filled dot is the <i>effective number of spenders</i> — how many equal-sized firms would give the same concentration. <b>${worst.name}</b> has ${worst.active} active firms but behaves like <b>${worst.effN.toFixed(1)}</b>. A long gap means one or two decisions in a boardroom can move the whole sector's R&D.`;
}

function setupStress() {
  const firms = FIRMS.map(f => ({ f, v: /Tata Motors Passenger/.test(f[1]) ? CORP.tata.domestic : f[7] })).filter(x => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 25);
  $("#st-firm").innerHTML = firms.map((x, i) => `<option value="${i}">${x.f[1]} — ${fmt.cr(x.v)}</option>`).join("");
  const upd = () => {
    const x = firms[+$("#st-firm").value], sh = +$("#st-shock").value / 100; fill($("#st-shock"));
    $("#st-shock-v").textContent = (sh > 0 ? "+" : "") + Math.round(sh * 100) + "%";
    const sec = sim(FIRM_SECTORS[x.f[2]]), total = SB.stats.all.reduce((a, s) => a + s.B, 0);
    const d = x.v * sh, medians = Math.abs(d) / (sec.median || 20);
    $("#st-out").innerHTML = `<div class="st-grid"><div><div class="big-num">${(d / sec.B * 100).toFixed(1)}%</div><div class="rd-k">change in ${sec.name} R&D</div></div>
      <div><div class="big-num">${(d / total * 100).toFixed(1)}%</div><div class="rd-k">change in all listed R&D</div></div>
      <div><div class="big-num">${Math.round(medians)}</div><div class="rd-k">typical ${sec.name.toLowerCase()} spenders' R&D (median ${fmt.cr(sec.median)})</div></div></div>
      <p class="verdict"><span class="tag">Read it this way</span>If <b>${x.f[1]}</b> ${sh < 0 ? "cut" : "raised"} its R&D by ${Math.abs(Math.round(sh * 100))}%, the change — ${fmt.cr(Math.abs(d))} — would equal the entire R&D budgets of about <b>${Math.round(medians)}</b> typical firms in its sector. Policy that counts firms and policy that counts rupees are aiming at very different targets.</p>`;
    NB.add("stress", "sectors", `A ${Math.abs(Math.round(sh * 100))}% ${sh < 0 ? "cut" : "rise"} in ${x.f[1]}'s R&D moves ${sec.name} R&D by ${(d / sec.B * 100).toFixed(1)}% — equal to the whole R&D of ~${Math.round(medians)} typical firms in that sector.`);
  };
  $("#st-firm").addEventListener("change", upd); $("#st-shock").addEventListener("input", debounce(upd, 40)); upd();
}

const GOAL_PRESETS = {
  balanced:  { n: "Balanced", w: { scale: 1, spill: 0.5, self: 0.5, breadth: 0.5 } },
  intensity: { n: "Raise intensity fast", w: { scale: 1, spill: 0, self: 0, breadth: 0 } },
  self:      { n: "Self-reliance", w: { scale: 0.5, spill: 0.2, self: 1, breadth: 0.2 } },
  broad:     { n: "Broaden the base", w: { scale: 0.4, spill: 0.2, self: 0.2, breadth: 1 } },
  spill:     { n: "Spillovers for growth", w: { scale: 0.5, spill: 1, self: 0.2, breadth: 0.3 } }
};
function setupBets() {
  $("#sb-goals").innerHTML = Object.entries(GOAL_PRESETS).map(([k, g]) => `<button data-k="${k}" class="${k === "balanced" ? "on" : ""}">${g.n}</button>`).join("");
  $("#sb-goals").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; $$("#sb-goals button").forEach(x => x.classList.toggle("on", x === b)); SB.w = { ...GOAL_PRESETS[b.dataset.k].w }; syncW(); runBets(); });
  const syncW = () => Object.keys(SB.w).forEach(k => { const i = $("#sb-w-" + k); i.value = SB.w[k]; fill(i); $("#sb-wv-" + k).textContent = (+SB.w[k]).toFixed(1); });
  Object.keys(SB.w).forEach(k => $("#sb-w-" + k).addEventListener("input", e => { SB.w[k] = +e.target.value; $$("#sb-goals button").forEach(x => x.classList.remove("on")); syncW(); runBetsD(); }));
  $("#sb-budget").addEventListener("input", e => { SB.budget = +e.target.value; runBetsD(); });
  $("#sb-sigma").addEventListener("input", e => { SB.sigma = +e.target.value; runBetsD(); });
  seg("#sb-strategy", v => { SB.strategy = v; $("#sb-own").style.display = v === "own" ? "" : "none"; runBets(); });
  $("#sb-own").innerHTML = SIM_SECTORS.map(s => `<label class="ctl mini"><span>${SEC_SHORT[FIRM_SECTORS.indexOf(s)]} <b id="sb-ov-${FIRM_SECTORS.indexOf(s)}"></b></span><input type="range" min="0" max="10" step="1" value="1" data-s="${s}"></label>`).join("");
  $$("#sb-own input").forEach(i => i.addEventListener("input", () => { SB.own[i.dataset.s] = +i.value; runBetsD(); }));
  $("#sb-own").style.display = "none";
  // assumptions table
  $("#sb-judge").innerHTML = `<tr><th>Sector</th><th>Spillover 0–1</th><th>Strategic 0–1</th><th>Why this default</th></tr>` + SIM_SECTORS.map(s => `<tr><td><span class="sw" style="background:${SEC_COL[FIRM_SECTORS.indexOf(s)]}"></span>${s}</td>
    <td><input type="number" min="0" max="1" step="0.1" value="${SB.judge[s].spill}" data-s="${s}" data-k="spill"></td>
    <td><input type="number" min="0" max="1" step="0.1" value="${SB.judge[s].strat}" data-s="${s}" data-k="strat"></td>
    <td class="why">${SB.judge[s].why}</td></tr>`).join("");
  $$("#sb-judge input").forEach(i => i.addEventListener("input", () => { SB.judge[i.dataset.s][i.dataset.k] = Math.max(0, Math.min(1, +i.value || 0)); runBetsD(); }));
  syncW(); runBets();
}
const runBetsD = debounce(() => runBets(), 60);

function runBets() {
  fill($("#sb-budget")); fill($("#sb-sigma"));
  $("#sb-budget-v").textContent = "₹" + fmt.int(SB.budget) + " cr"; $("#sb-sigma-v").textContent = SB.sigma.toFixed(1) + "×";
  SIM_SECTORS.forEach(s => { const i = FIRM_SECTORS.indexOf(s), el = $("#sb-ov-" + i); if (el) el.textContent = SB.own[s] ?? 1; });
  const strategies = { optimal: allocate("optimal"), money: allocate("money"), equal: allocate("equal"), own: allocate("own") };
  const names = { optimal: "Best for your goals", money: "Follow the money", equal: "Equal split", own: "Your own split" };
  const sc = {}; Object.keys(strategies).forEach(k => sc[k] = score(strategies[k]));

  // 1. saturation curves: average R&D induced per rupee as spend grows
  const xmax = Math.max(20000, SB.budget);
  const c = new Plot("#c-satur", { w: 760, h: 400, x: [0, xmax], y: [0, 1.1], m: { l: 56, r: 150, t: 30 } });
  c.axes({ xticks: ticks(0, xmax, 5).filter(v => v < xmax * 0.97), yticks: [0, 0.25, 0.5, 0.75, 1], xfmt: v => "₹" + (v / 1000) + "k", yfmt: v => "₹" + v.toFixed(2), xlabel: "public money put into one sector, ₹ crore a year →", ylabel: "extra R&D per ₹1 put in, on average" });
  const ends = [];
  SIM_SECTORS.forEach(s => {
    const k = sim(s), pts = []; for (let x = 100; x <= xmax; x += xmax / 80) pts.push([x, induced(s, x) / x]);
    c.line(pts, { color: SEC_COL[k.idx], width: 2.6 });
    ends.push({ y: pts.at(-1)[1], s, k });
  });
  ends.sort((a, b) => b.y - a.y); let last = -99;
  ends.forEach(e => { let y = c.Y(e.y) + 4; if (y - last < 15) y = last + 15; last = y; c.text(c.X(xmax) + 6, y, SEC_SHORT[e.k.idx], { cls: "anno", color: SEC_COL[e.k.idx] }); });
  c.vline(SB.budget / SIM_SECTORS.length, { color: "var(--ink-32)" });
  c.text(c.X(SB.budget / SIM_SECTORS.length) + 6, c.Y(1.05), "equal split: ₹" + fmt.int(SB.budget / SIM_SECTORS.length) + " cr each", { cls: "anno", color: "var(--ink-50)" });

  // 2. strategy comparison
  barList("#sb-compare", Object.keys(strategies).map(k => ({ k: names[k], v: sc[k].valuePer, self: k === SB.strategy, c: k === SB.strategy ? "var(--wine)" : "var(--ink-32)" })), { fmt: v => "₹" + v.toFixed(2) });

  // 3. composition bars
  $("#sb-mix").innerHTML = Object.keys(strategies).map(k => `<div class="mix-row ${k === SB.strategy ? "on" : ""}"><div class="mix-k">${names[k]}</div><div class="mix-bar">${SIM_SECTORS.map(s => { const w = strategies[k][s] / SB.budget * 100; return w < 0.3 ? "" : `<span style="width:${w}%;background:${SEC_COL[FIRM_SECTORS.indexOf(s)]}" title="${s}: ₹${fmt.int(strategies[k][s])} cr (${w.toFixed(0)}%)"></span>`; }).join("")}</div></div>`).join("") +
    `<div class="legend">${SIM_SECTORS.map(s => `<span><i style="background:${SEC_COL[FIRM_SECTORS.indexOf(s)]}"></i>${SEC_SHORT[FIRM_SECTORS.indexOf(s)]}</span>`).join("")}</div>`;

  // 4. ranking table
  const al = strategies[SB.strategy];
  const rows = SIM_SECTORS.map(s => { const k = sim(s); return { s, k, first: value(s, 1000) / 1000, ind: induced(s, al[s]), x: al[s], nf: newFirms(s, al[s]) }; }).sort((a, b) => b.first - a.first);
  $("#sb-rank").innerHTML = `<tr><th>Sector</th><th>First ₹1 buys</th><th>Capacity ₹cr/yr</th><th>Goal value per ₹ (first ₹1,000 cr)</th><th>Gets (this strategy)</th><th>Extra R&D</th><th>New R&D firms</th></tr>` +
    rows.map(r => `<tr><td><span class="sw" style="background:${SEC_COL[r.k.idx]}"></span>${r.s}</td><td>₹${r.k.alpha.toFixed(2)}</td><td>${fmt.int(r.k.K)}</td><td><b>${r.first.toFixed(2)}</b></td><td>₹${fmt.int(r.x)} cr</td><td>₹${fmt.int(r.ind)} cr</td><td>${r.nf.toFixed(0)}</td></tr>`).join("");

  // 5. FY35 projection
  const pr = project(al), base0 = SIM_SECTORS.reduce((a, s) => a + pr[s].base, 0), add0 = SIM_SECTORS.reduce((a, s) => a + pr[s].add, 0);
  const gdp35 = GDP_FY25 * Math.pow(1.105, 10);
  const items = SIM_SECTORS.map(s => ({ s, ...pr[s] })).sort((a, b) => (b.base + b.add) - (a.base + a.add));
  const mx = Math.max(...items.map(i => i.base + i.add));
  $("#sb-proj").innerHTML = items.map(i => { const idx = FIRM_SECTORS.indexOf(i.s); return `<div class="bl-row"><div class="bl-k">${SEC_SHORT[idx]}</div><div class="bl-track"><div class="bl-bar" style="width:${i.base / mx * 100}%;background:${SEC_COL[idx]};display:inline-block"></div><div class="bl-bar" style="width:${i.add / mx * 100}%;background:${SEC_COL[idx]};opacity:.4;display:inline-block"></div></div><div class="bl-v">${fmt.crShort(i.base + i.add)}</div></div>`; }).join("");
  $("#sb-proj-k").innerHTML = `Listed-company R&D in FY35: <b>${fmt.cr(base0)}</b> on trend (${(base0 / gdp35 * 100).toFixed(2)}% of GDP) → <b>${fmt.cr(base0 + add0)}</b> with this strategy (${((base0 + add0) / gdp35 * 100).toFixed(2)}% of GDP). Faint bar = what the co-funding adds.`;

  // 6. verdict
  const top = rows[0], opt = strategies.optimal, optTop = [...SIM_SECTORS].sort((a, b) => opt[b] - opt[a]).slice(0, 3);
  const marg = SIM_SECTORS.reduce((m, s2) => Math.max(m, sim(s2).alpha * Math.exp(-al[s2] / sim(s2).K)), 0);
  const gain = (sc.optimal.valuePer / sc.money.valuePer - 1) * 100;
  const goal = Object.entries(GOAL_PRESETS).find(([, g]) => JSON.stringify(g.w) === JSON.stringify(SB.w));
  $("#sb-verdict").innerHTML = `<span class="tag">Verdict</span>For <b>${goal ? goal[1].n.toLowerCase() : "your goals"}</b>, the first rupee does most in <b>${top.s}</b>. Spread ₹${fmt.int(SB.budget)} crore a year in the best way and most of it goes to <b>${optTop.join(", ")}</b>. ` +
    `That buys <b>${gain >= 0 ? gain.toFixed(0) + "% more" : Math.abs(gain).toFixed(0) + "% less"}</b> goal value per rupee than following the money — giving each sector a share in proportion to the R&D it already does. ` +
    `On average each public rupee adds <b>${sc[SB.strategy].perRupee.toFixed(2)}</b> rupees of R&D under this strategy; the <i>next</i> rupee would add only <b>${(marg * 100).toFixed(0)} paise</b>. ${marg < 0.4 ? "At this budget money is no longer the main constraint: what limits returns is capacity — researchers and firms ready to do research." : marg < 0.7 ? "Returns are bending: more money still helps, but less each time." : "There is still plenty of room: extra money would be well used."}`;
  NB.add("bets-" + (goal ? goal[0] : "custom"), "sectors", `Sector bets (${goal ? goal[1].n : "custom goals"}, ₹${fmt.int(SB.budget)} cr/yr): best first rupee in ${top.s}; optimal split favours ${optTop.join(", ")} and beats "follow the money" by ${gain.toFixed(0)}% per rupee.`);
}
