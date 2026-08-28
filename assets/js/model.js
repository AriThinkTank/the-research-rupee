/* ==========================================================================
   MODEL — India's R&D system, 2023-24 to 2040.

   Five blocks, each with a published source for its behavioural parameter:

   1. Tax price.   B-index = (1 - w*t)/(1 - t); the implied subsidy rate is
                   1 - B. Business R&D responds to the log change in B with
                   elasticity eps (default -1.0, long run).
   2. Adjustment.  Geometric partial adjustment at rate lambda. lambda = 0.10
                   reproduces a short-run elasticity near -0.1 against a
                   long-run elasticity of -1.0.
   3. Direct aid.  Each rupee of direct support induces alpha rupees of
                   business R&D. alpha is interpolated across the OECD
                   firm-size gradient (1.4 / 1.0 / 0.4), ramped to full
                   disbursement over three years.
   4. Capital.     Perpetual inventory, 15% depreciation, one-year build lag.
   5. Return.      An annual output flow equal to the social rate of return
                   times the additional R&D capital stock.

   The model is deterministic and transparent. It is not a forecast. It
   answers one question only: on these published parameters, what does a
   given set of choices imply?
   ========================================================================== */

const CORP_TAX = 0.2517;   // concessional regime, s.115BAA, incl. surcharge and cess

function bIndex(weighted, t = CORP_TAX) {
  return (1 - weighted * t) / (1 - t);
}
function impliedSubsidy(weighted, t = CORP_TAX) {
  return 1 - bIndex(weighted, t);
}

/* alpha: additional business R&D per rupee of direct support.
   Linear interpolation between the OECD estimate for firms of 250+
   employees (0.4) and a blend of the two smaller size classes (~1.2). */
function incrementality(smeShare) {
  return 0.4 + 0.8 * Math.min(1, Math.max(0, smeShare));
}

const DEFAULTS = {
  gdpGrowth: 10.0,        // nominal, % p.a.
  pubGrowth: 9.0,         // government and public sector R&D, nominal % p.a.
  bizTrend: 12.5,         // autonomous business R&D growth, nominal % p.a.
  weighted: 100,          // s.35(2AB) deduction, %
  coverage: 50,           // share of business R&D facing the incentive, %
  directSupport: 20000,   // Rs crore per year
  smeShare: 25,           // share of direct support to firms under 250 staff, %
  eps: -1.0,              // user-cost elasticity of business R&D
  lambda: 10,             // adjustment speed, % per year
  resGrowth: 7.0,         // FTE researchers, % p.a.
  socialReturn: 55,       // % per year on the R&D capital stock
  deflator: 4.0           // GDP deflator, % p.a., for real comparisons
};

const STATUS_QUO = { ...DEFAULTS };

function run(p) {
  const y0 = 2023, y1 = 2040;
  const G0 = 117968;                 // government + public sector, Rs cr, FY2023-24
  const P0 = 126800;                 // private industry, Rs cr, FY2023-24
  const GDP0 = 244768 / 0.0084;      // Rs cr, implied by DST's own ratio
  const RES0 = 5.0e5;                // FTE researchers

  const g   = p.gdpGrowth / 100;
  const gg  = p.pubGrowth / 100;
  const gb  = p.bizTrend / 100;
  const cov = p.coverage / 100;
  const lam = p.lambda / 100;
  const alpha = incrementality(p.smeShare / 100);
  const defl  = p.deflator / 100;

  // Long-run multiplier on business R&D from the tax regime, relative to the
  // 100% deduction baseline. dlogB > 0 means research got dearer.
  const dlogB = cov * Math.log(bIndex(p.weighted / 100) / bIndex(1.00));
  const Mtax  = Math.exp(p.eps * dlogB);

  const rows = [];
  let G = G0, Ptrend = P0, m = 1, K = 0, RES = RES0, GDP = GDP0;

  // seed the capital stock at its steady state on the FY2023-24 flow
  K = 244768 / (PARAMS.depreciation + 0.10);

  for (let y = y0; y <= y1; y++) {
    if (y > y0) {
      GDP    *= (1 + g);
      G      *= (1 + gg);
      Ptrend *= (1 + gb);
      RES    *= (1 + p.resGrowth / 100);
      m = Math.pow(m, 1 - lam) * Math.pow(Mtax, lam);   // partial adjustment
    }

    // direct support ramps to full disbursement over three years
    const ramp = y <= y0 ? 0 : Math.min(1, (y - y0) / 3);
    const P = Ptrend * m + alpha * p.directSupport * ramp;
    const gerd = G + P;

    if (y > y0) K = (1 - PARAMS.depreciation) * K + rows.at(-1).gerd;

    const realIdx = Math.pow(1 + defl, y - y0);
    rows.push({
      y, gdp: GDP, gov: G, biz: P, gerd,
      intensity: gerd / GDP * 100,
      researchers: RES,
      perResearcher: gerd / RES,                       // Rs crore per FTE
      perResearcherReal: gerd / RES / realIdx,
      K, m, alpha
    });
  }

  // real growth rate of GERD, averaged over the projection
  const nYears = rows.length - 1;
  const realGrowth = Math.pow(rows.at(-1).gerd / rows[0].gerd, 1 / nYears) / (1 + defl) - 1;

  return { rows, alpha, Mtax, dlogB, subsidy: impliedSubsidy(p.weighted / 100), realGrowth };
}

/* first year in which intensity reaches a target, or null */
function yearReaching(rows, target) {
  const hit = rows.find(r => r.intensity >= target);
  return hit ? hit.y : null;
}

/* -------------------------------------------------------------------------
   Constraint diagnostics. Each returns a 0-1 strain score plus a caption.
   The gauge names whichever binds first — that is the point of the exercise.
   ------------------------------------------------------------------------- */

function diagnose(res, base, p) {
  const last = res.rows.at(-1), lastB = base.rows.at(-1);

  // 1. Fiscal room: extra public R&D in the final year as a share of GDP,
  //    scored against 0.6% — roughly today's whole public research effort again.
  const extraPublic = (last.gov - lastB.gov) / last.gdp * 100;
  const fiscal = clamp(extraPublic / 0.6);

  // 2. Research workforce. Strain runs in both directions: money arriving
  //    faster than people who can spend it, or people outrunning the money.
  const ratio = last.perResearcherReal / res.rows[0].perResearcher;
  const people = clamp(Math.max((ratio - 1) / 0.5, (0.85 - ratio) / 0.3));
  const peopleTxt = ratio >= 1
    ? "\u00d7" + ratio.toFixed(2) + " real spend per researcher"
    : "\u00d7" + ratio.toFixed(2) + " real spend per researcher";
  const peopleNote = ratio >= 1.05
    ? "Money is arriving faster than researchers. Scored against a 50% rise in real spend per head."
    : ratio <= 0.9
      ? "Researchers are growing faster than the money to equip them. Scored against a 15% fall."
      : "Spending and the research workforce are growing at a similar pace.";

  // 3. Absorption: sustained real growth in GERD. China's fastest decade ran
  //    near 15% real; that is the reference for a system at full stretch.
  const absorb = clamp(res.realGrowth / 0.15);

  // 4. Disbursement: annual direct support against the FY2025-26 allocation.
  const disb = clamp(p.directSupport / (STATUS_QUO.directSupport * 3));

  const bars = [
    { key: "fiscal", name: "Fiscal room", v: fiscal,
      txt: (extraPublic >= 0 ? "+" : "\u2212") + Math.abs(extraPublic).toFixed(2) + "% of GDP by " + last.y,
      note: "Extra public R&D above the baseline. Scored against 0.6% of GDP, about today's whole public effort again." },
    { key: "people", name: "Research workforce", v: people, txt: peopleTxt, note: peopleNote },
    { key: "absorb", name: "Absorption", v: absorb,
      txt: (res.realGrowth * 100).toFixed(1) + "% real GERD growth a year",
      note: "Sustained to " + last.y + ". Scored against 15% a year, the pace of China's fastest decade." },
    { key: "disb", name: "Disbursement", v: disb,
      txt: "\u20b9" + Math.round(p.directSupport).toLocaleString("en-IN") + " cr a year in direct support",
      note: "Scored against three times the \u20b920,000 crore allocated to the RDI Scheme for FY2025-26." }
  ];

  const worst = bars.reduce((a, b) => (b.v > a.v ? b : a));
  let verdict;
  if (worst.v < 0.6) verdict = "Nothing binds \u2014 this scenario is within reach";
  else if (worst.v < 0.9) verdict = worst.name + " is tightening";
  else if (worst.v < 1.1) verdict = worst.name + " is the binding constraint";
  else verdict = worst.name + " breaks first";

  return { bars, verdict, worst };
}

function clamp(v) { return Math.min(1.4, Math.max(0, v)); }

/* ------------------------------------------------------------------------
   Return on the additional R&D capital built, against the additional spend.
   Nominal flows, discounted at a stated nominal rate.
   ------------------------------------------------------------------------ */

function returns(res, base, p, discount = 0.10) {
  const rho = p.socialReturn / 100;
  let pvBenefit = 0, pvCost = 0, extraSpendTotal = 0, extraPublic = 0;
  const extraDirect = (p.directSupport - STATUS_QUO.directSupport) * (res.rows.length - 1);
  res.rows.forEach((r, i) => {
    const b = base.rows[i];
    const t = r.y - res.rows[0].y;
    const df = Math.pow(1 + discount, -t);
    pvBenefit += rho * (r.K - b.K) * df;
    pvCost    += (r.gerd - b.gerd) * df;
    extraSpendTotal += r.gerd - b.gerd;
    extraPublic     += r.gov - b.gov;
  });
  return {
    pvBenefit, pvCost, extraSpendTotal,
    extraPublic: extraPublic + extraDirect,
    bcr: pvCost > 1 ? pvBenefit / pvCost : null,
    npv: pvBenefit - pvCost
  };
}

/* ------------------------------------------------------------- formatting */

const fmtCr = v => {
  if (Math.abs(v) >= 1e5) return "\u20b9" + (v / 1e5).toFixed(2) + " lakh cr";
  return "\u20b9" + Math.round(v).toLocaleString("en-IN") + " cr";
};
const fmtPct = v => v.toFixed(2) + "%";
const fmtX = v => "\u00d7" + v.toFixed(2);
