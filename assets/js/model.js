/* ==========================================================================
   MODEL — India's R&D system, base year to FY2047.

   A small system-dynamics model with an agent layer. Everything is annual.

   STOCKS
     Public R&D (central + state + higher education)        grows at gPub
     Listed-company R&D: the 1,000 real NSE firms (agents)   each firm grows,
                                                             new firms enter
     Other business R&D (unlisted firms, MNC R&D centres,    grows at gOther
       GCCs, research organisations)
     Researchers (FTE)                                       grows at gRes
     Knowledge capital                                       perpetual inventory

   LEVERS (what policy can move)
     Tax price of R&D   B-index = (1 − w·t − c)/(1 − t). Business R&D moves
                        towards (B/B0)^ε with partial adjustment λ a year.
     RDI deployment     rupees actually disbursed × additionality α. Lending is
                        capped by the fund (₹1 lakh crore corpus); loans are
                        repaid over ~10 years and the repayments are relent.
     Participation      entry rate of listed firms that do no R&D today
     Talent             researcher growth; spending above what researchers
                        can absorb partly leaks into higher salaries
     Ideas feed growth  optional loop: knowledge capital lifts GDP growth

   The model is arithmetic, not a forecast. Uncertainty is shown by
   re-running it many times with shocks drawn around the chosen settings.
   ========================================================================== */

const T_CORP = 0.2517;               // concessional corporate rate incl. surcharge & cess
const END_YEAR = 2046;               // FY47 = fiscal year ending March 2047

function bIndex(w, t = T_CORP, c = 0) { return (1 - w * t - c) / (1 - t); }

/* seeded RNG so a scenario always draws the same firms */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

const DEFAULTS = {
  gdp: 10.5,          // nominal GDP growth, %
  infl: 4.0,          // GDP deflator, %
  gPub: 10.5,         // public + higher-ed R&D growth, % (FY21–25: 9.4% central+state; 13.6% incl. HE)
  gListed: 10.7,      // underlying growth of R&D-active listed firms (ex-Tata trend)
  gOther: 15.0,       // unlisted / MNC / GCC R&D growth, %
  w: 100,             // weighted deduction, %
  credit: 0,          // refundable credit, % of qualifying R&D
  lossShare: 30,      // share of business R&D in firms without taxable profit, %
  eps: -1.0,          // long-run user-cost elasticity
  rdi: 20000,         // RDI money budgeted a year, Rs crore (2026-27: 20,000)
  corpus: 100000,     // total RDI fund, Rs crore (₹1 lakh crore); lending cannot exceed what is not out on loan
  deploy: 40,         // share of allocation actually disbursed, %
  alpha: 0.6,         // extra business R&D per rupee disbursed
  entry: 1.0,         // participation multiplier (1 = today's entry rate)
  gRes: 6.0,          // researcher growth, %
  ideas: false,       // knowledge capital feeds GDP growth
  tataLens: "domestic"// count Tata Motors at its domestic R&D in the agent layer
};

const PRESETS = {
  status:   { name: "Status quo", blurb: "Today's trends continue. Plain 100% deduction, RDI money deployed slowly, the same handful of firms carry the load.", p: {} },
  budget:   { name: "State pushes harder", blurb: "Government lifts its own R&D growth to 15% a year. Everything else as today. Tests whether the state can do it alone.", p: { gPub: 15 } },
  korea:    { name: "Korea route", blurb: "Champions carry the load: big firms grow R&D fast (16%), a 150% deduction returns, the state coordinates.", p: { gListed: 16, w: 150, deploy: 60 } },
  ireland:  { name: "Ireland route", blurb: "Import the R&D base: a 30% refundable credit and fast growth of MNC centres and GCCs (17% a year).", p: { credit: 30, gOther: 17 } },
  israel:   { name: "Israel route", blurb: "Fix the lab-to-market pipeline: RDI money fully deployed with high additionality, many new firms start doing R&D.", p: { deploy: 100, alpha: 1.2, entry: 3, gOther: 17 } },
  broad:    { name: "Broad base (the report's path)", blurb: "The NSE–PSA recommendations together: wider participation, refundable credit for small and loss-making firms, faster RDI deployment, more researchers.", p: { entry: 3, credit: 15, deploy: 80, alpha: 0.9, gRes: 8, gListed: 12, gOther: 17 } }
};

/* ------------------------------------------------------------------------
   Agent layer: the real 1,000 listed firms, FY25 values.
   ------------------------------------------------------------------------ */
function initFirms(lens) {
  const active = FIRMS.filter(f => f[7] > 0).length;
  const secActive = {}, secCount = {};
  FIRMS.forEach(f => { secCount[f[2]] = (secCount[f[2]] || 0) + 1; if (f[7] > 0) secActive[f[2]] = (secActive[f[2]] || 0) + 1; });
  const avg = active / FIRMS.length;
  return FIRMS.map(f => {
    let v = f[7];
    if (lens === "domestic" && /Tata Motors Passenger/.test(f[1])) v = CORP.tata.domestic;
    const prop = ((secActive[f[2]] || 0) / secCount[f[2]]) / avg;   // sector propensity
    return { rank: f[0], name: f[1], sec: f[2], v, v0: v, prop, born: v > 0 ? 0 : null };
  });
}

/* ------------------------------------------------------------------------
   One deterministic-or-stochastic run.
   shock = null → central run. shock = rng → noisy run.
   ------------------------------------------------------------------------ */
function simulate(p, opts = {}) {
  const r = opts.rng || rng(opts.seed || 7);
  const noisy = !!opts.noisy;
  const keepFirms = !!opts.keepFirms;

  const firms = initFirms(p.tataLens);
  const listed0 = firms.reduce((a, f) => a + f.v, 0);

  // Base year split. PSU R&D (Rs 8,704 cr) sits in DST's central sector, so it
  // is netted out of "public" to avoid counting it twice.
  const gerd0 = BASE.gerd, gdp0 = BASE.gdp;
  const pub0 = gerd0 * (BASE.pubShare + BASE.heShare) - CORP.psu.at(-1);
  const other0 = Math.max(0, gerd0 - pub0 - listed0);
  const res0 = PEOPLE.fteResearchers * Math.pow(1.06, BASE.y - 2023);
  const perRes0 = gerd0 / res0;

  // tax price
  const B0 = bIndex(1.0);
  const loss = p.lossShare / 100;
  // profit-making firms get deduction + credit; loss-makers get only a refundable credit
  const Bprof = bIndex(p.w / 100, T_CORP, p.credit / 100);
  const Bloss = 1 - p.credit / 100;              // no taxable profit: deduction worth ~0 today
  const Bnew = (1 - loss) * Bprof + loss * Bloss;
  const epsRun = noisy ? p.eps + (r() - 0.5) * 0.6 : p.eps;
  const Mtax = Math.exp(epsRun * Math.log(Bnew / B0));   // long-run multiplier
  const lam = 0.2;

  const rows = [];
  let gdp = gdp0, pub = pub0, other = other0, res = res0, K = gerd0 / (0.15 + 0.10);
  let m = 1, gdpShock = 0, fiscalCum = 0, rdiCum = 0, rdiOut = 0;

  const baseEntry = 0.03;     // FY21–25: about 18 of ~600 non-spenders started each year
  const exitRate = 0.01;

  for (let y = BASE.y; y <= END_YEAR; y++) {
    const t = y - BASE.y;
    if (t > 0) {
      gdpShock = noisy ? 0.6 * gdpShock + gauss(r) * 0.012 : 0;
      let g = p.gdp / 100 + gdpShock;
      if (p.ideas) {
        // Ideas loop: extra knowledge capital above the base path adds growth.
        const kGap = (K - rows[0].K * Math.pow(1 + p.gdp / 100, t)) / gdp;
        g += 0.3 * Math.max(-0.02, Math.min(0.03, kGap * 0.25));
      }
      gdp *= 1 + g;
      pub *= 1 + p.gPub / 100 + (noisy ? gauss(r) * 0.01 : 0);
      m = Math.pow(m, 1 - lam) * Math.pow(Mtax, lam);
      const mPrev = rows[t - 1].m;
      const taxStep = m / mPrev;
      const oShock = noisy ? gauss(r) * 0.025 : 0;
      other *= (1 + p.gOther / 100 + oShock) * taxStep;
      res *= 1 + p.gRes / 100;

      // firms
      const gL = p.gListed / 100 + (noisy ? gauss(r) * 0.02 : 0);
      for (const f of firms) {
        if (f.v > 0) {
          const idio = noisy ? gauss(r) * 0.08 : 0;
          f.v *= (1 + gL + idio) * taxStep;
          if (r() < exitRate * (f.v < 5 ? 1.5 : 0.3)) f.v = 0;
        } else if (f.sec !== 10 || r() < 0.02) {
          const taxEntry = Math.pow(B0 / Bnew, 1.5);   // cheaper R&D pulls more firms in
          const pr = baseEntry * p.entry * f.prop * taxEntry;
          if (r() < pr) { f.v = Math.exp(Math.log(8) + gauss(r) * 0.9) * Math.pow(1 + p.gListed / 100, t); f.born = t; }
        }
      }
    }

    const listed = firms.reduce((a, f) => a + f.v, 0);
    // RDI: a revolving fund. Disbursement ramps up over three years, and can never
    // exceed what is left of the corpus once loans outstanding are counted.
    // Loans are repaid at 10% of the outstanding book a year; repayments can be lent again.
    const ramp = t === 0 ? 0 : Math.min(1, t / 3);
    rdiOut *= 0.9;
    const disb = Math.max(0, Math.min(p.rdi * (p.deploy / 100) * ramp, p.corpus - rdiOut));
    rdiOut += disb;
    const rdiInduced = p.alpha * disb;
    rdiCum += disb;

    const biz = listed + other + rdiInduced;
    const gerd = pub + biz;

    // tax expenditure: subsidy rate × qualifying business R&D (60% qualifies)
    const subsidy = Math.max(0, 1 - Bnew);
    const taxCost = subsidy * biz * 0.6;
    fiscalCum += taxCost;

    // absorption: real spend per researcher can rise ~3% a year with productivity
    const defl = Math.pow(1 + p.infl / 100, t);
    const capacity = res * perRes0 * Math.pow(1.03, t) * defl;
    const excess = Math.max(0, gerd - capacity);
    const effective = gerd - 0.6 * excess;     // 60% of the excess bids up wages
    const leak = excess > 0 ? 0.6 * excess / gerd : 0;
    if (t > 0) K = 0.85 * K + rows[t - 1].effective;

    // concentration
    let top10 = 0, n = 0;
    if (!noisy || keepFirms) {
      const vals = firms.map(f => f.v).filter(v => v > 0).sort((a, b) => b - a);
      n = vals.length;
      top10 = vals.slice(0, 10).reduce((a, b) => a + b, 0) / (listed || 1);
    } else { n = firms.reduce((a, f) => a + (f.v > 0), 0); }

    rows.push({
      y, fy: "FY" + String((y + 1) % 100).padStart(2, "0"), t,
      gdp, pub, listed, other, rdi: rdiInduced, disb, biz, gerd,
      int: gerd / gdp * 100, effInt: effective / gdp * 100,
      bizShare: biz / gerd * 100, pubInt: pub / gdp * 100, bizInt: biz / gdp * 100,
      res, perMillion: res / (1.45e9 * Math.pow(1.007, t)) * 1e6,
      active: n, top10: top10 * 100, effective, leak: leak * 100, K, m, taxCost, fiscalCum, rdiCum,
      firms: keepFirms ? firms.map(f => f.v) : null
    });
  }
  return { rows, Bnew, Bprof, Bloss, Mtax, firms: keepFirms ? firms : null, listed0, other0, pub0 };
}

/* ------------------------------------------------------------------------
   Monte Carlo: n noisy runs → percentile bands and probabilities.
   ------------------------------------------------------------------------ */
function monteCarlo(p, n = 120) {
  const runs = [];
  for (let i = 0; i < n; i++) runs.push(simulate(p, { noisy: true, rng: rng(1000 + i * 7919) }).rows);
  const T = runs[0].length;
  const band = [];
  for (let t = 0; t < T; t++) {
    const v = runs.map(r => r[t].int).sort((a, b) => a - b);
    const q = k => v[Math.min(v.length - 1, Math.floor(k * v.length))];
    band.push({ y: runs[0][t].y, p10: q(0.1), p25: q(0.25), p50: q(0.5), p75: q(0.75), p90: q(0.9) });
  }
  const prob = (target, year) => {
    const idx = runs[0].findIndex(r => r.y === year);
    return runs.filter(r => r.slice(0, idx + 1).some(x => x.int >= target)).length / runs.length;
  };
  const yearsTo = target => runs.map(r => { const h = r.find(x => x.int >= target); return h ? h.y : null; });
  return { band, prob, yearsTo, runs };
}

function firstYear(rows, key, target) { const h = rows.find(r => r[key] >= target); return h ? h : null; }

/* Analytic helper used across tabs:
   the nominal R&D growth needed to move intensity from I0 to I1 in n years */
function requiredGrowth(I0, I1, n, gGdp) { return (1 + gGdp) * Math.pow(I1 / I0, 1 / n) - 1; }

/* ------------------------------------------------------------------------
   Narrative + recommendations from a run.
   ------------------------------------------------------------------------ */
function readRun(p, res, mc) {
  const R = res.rows, last = R.at(-1), first = R[0];
  const y1 = firstYear(R, "int", 1.0), y15 = firstYear(R, "int", 1.5), y2 = firstYear(R, "int", 2.0);
  const p1_30 = mc.prob(1.0, 2029), p2_47 = mc.prob(2.0, END_YEAR), p15_35 = mc.prob(1.5, 2034);
  const lines = [];
  const fy = r => r ? r.fy : null;

  lines.push(`<b>Where it lands.</b> On these settings India's R&D intensity moves from <b>${first.int.toFixed(2)}%</b> in ${first.fy} to <b>${last.int.toFixed(2)}%</b> by FY47. ` +
    (y2 ? `It crosses 2% in <b>${fy(y2)}</b>.` : y15 ? `It crosses 1.5% in <b>${fy(y15)}</b> but never reaches 2%.` : y1 ? `It crosses 1% in <b>${fy(y1)}</b> but stalls below 1.5%.` : `It never reaches 1%.`));

  lines.push(`<b>How likely.</b> Across ${mc.runs.length} runs with shocks to growth, firm behaviour and the tax response, the chance of reaching 1% by FY30 is <b>${Math.round(p1_30 * 100)}%</b>, 1.5% by FY35 is <b>${Math.round(p15_35 * 100)}%</b>, and 2% by FY47 is <b>${Math.round(p2_47 * 100)}%</b>.`);

  lines.push(`<b>Who carries it.</b> Business performs <b>${last.bizShare.toFixed(0)}%</b> of R&D by FY47 (${first.bizShare.toFixed(0)}% today). Korea is at 81%, China 78%, Israel 94%. ` +
    (last.bizShare < 65 ? `A system this state-heavy has never sustained 2% anywhere.` : `That is the shape of every high-intensity economy.`));

  lines.push(`<b>How narrow.</b> R&D-active listed firms go from <b>${first.active}</b> to <b>${last.active}</b> of 1,000; the top ten hold <b>${last.top10.toFixed(0)}%</b> of listed R&D (${first.top10.toFixed(0)}% today).`);

  if (last.leak > 3) lines.push(`<b>Where it leaks.</b> Money outruns people: by FY47 about <b>${last.leak.toFixed(0)}%</b> of spending bids up researcher pay rather than buying more research. Measured intensity ${last.int.toFixed(2)}%, effective ${last.effInt.toFixed(2)}%.`);

  const recs = [];
  if (last.bizShare < 65) recs.push({ k: "e", t: "Broaden business participation", why: `Business share ends at ${last.bizShare.toFixed(0)}%. Public money alone cannot carry intensity: every 1 point of GDP needs about four of business R&D in peer economies.` });
  if (last.top10 > 50) recs.push({ k: "e", t: "Bring mid-sized firms in", why: `The top ten still hold ${last.top10.toFixed(0)}% of listed R&D. National intensity hangs on a few balance sheets and one automobile group.` });
  if (res.Bnew > 0.95) recs.push({ k: "tax", t: "Restore a price signal for R&D", why: `The B-index is ${res.Bnew.toFixed(2)} — a rupee of R&D costs a firm almost a full rupee. A refundable credit reaches loss-making and young firms; a deduction does not.` });
  if (p.deploy < 60) recs.push({ k: "rdi", t: "Deploy the RDI corpus, not just allocate it", why: `Only ${p.deploy}% of the yearly budget reaches firms in this run. Of the ₹1 lakh crore fund, money that is not lent adds no research.` });
  if (last.leak > 3) recs.push({ k: "talent", t: "Grow researchers with the money", why: `${last.leak.toFixed(0)}% of spending leaks into wages by FY47. Raise researcher growth above ${p.gRes}% a year — India has 354 per million against Korea's 8,714.` });
  recs.push({ k: "a-c", t: "Measure it properly", why: "A standard R&D definition, a common template (revenue, capital, total, % of sales) and a separate P&L line — none of these simulations can be checked against reality without them." });
  recs.push({ k: "f", t: "Build a national corporate R&D portal", why: "So that the next run of this model starts from filed numbers, firm by firm, rather than from a PDF annexure." });

  return { lines, recs, y1, y15, y2, p1_30, p2_47, p15_35 };
}
