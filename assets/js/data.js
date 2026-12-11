/* ==========================================================================
   DATA — The Research Rupee
   --------------------------------------------------------------------------
   HOW TO UPDATE THIS FILE
   1. Change VINTAGE when you add new data.
   2. Add a new row to GERD_SERIES when DST publishes a new year. Mark
      projections with proj:true and remove the flag once the actual figure
      is published. The simulator takes its base year from the LAST row
      that is not a projection (see BASE below), so the model re-anchors
      itself automatically.
   3. Add new country values to COUNTRIES and COUNTRY_PATHS.
   4. Every number carries a source key that points into SRC. Add new
      sources there; the Method tab lists them all automatically.
   ========================================================================== */

const VINTAGE = {
  label: "December 2026",
  note: "DST R&D Statistics 2025-26 (released July 2026); NSE–PSA Corporate R&D report (December 2026); GII 2026; NBS China 2025 communiqué (October 2026); OECD MSTI March 2026 release; Union Budget 2026-27."
};

const SRC = {
  nse:      { label: "NSE Economic Policy & Research for the Office of the PSA, Corporate R&D: scale, intensity and participation (Dec 2026)", url: "https://www.psa.gov.in/" },
  dstRds:   { label: "DST, Research & Development Statistics 2025-26", url: "https://dst.gov.in/document/reports/research-development-statistics-glance-2025-26" },
  dstGlance:{ label: "DST, R&D Statistics at a Glance 2025-26 (PDF)", url: "https://dst.gov.in/sites/default/files/RD%20STATISTICS%20AT%20A%20GLANCE%202025-26.pdf" },
  dstTables:{ label: "DST, S&T Indicators Tables 2025-26 (PDF)", url: "https://dst.gov.in/sites/default/files/ST%20INDICATORS%20TABLES%202025-26.pdf" },
  policyEdge:{ label: "The Policy Edge, Private industry lifts India's R&D spending as intensity reaches 0.84%", url: "https://www.policyedge.in/p/private-industry-lifts-indias-rd-spending-as-research-intensity-reaches-084" },
  budget27: { label: "Business Standard, Budget 2026: Govt tops up RDI fund with ₹20,000 crore", url: "https://www.business-standard.com/budget/news/budget-2026-govt-tops-up-rdi-fund-with-rs-20000-crore-126020201198_1.html" },
  prsBudget:{ label: "PRS Legislative Research, Union Budget 2026-27 Analysis", url: "https://prsindia.org/budgets/parliament/union-budget-2026-27-analysis" },
  gii2026:  { label: "WIPO, Global Innovation Index 2026 — India economy profile", url: "https://www.wipo.int/edocs/gii-ranking/2026/in.pdf" },
  wipi2025: { label: "WIPO, World Intellectual Property Indicators 2025 — patents highlights", url: "https://www.wipo.int/web-publications/world-intellectual-property-indicators-2025-highlights/en/patents-highlights.html" },
  nbs2025:  { label: "National Bureau of Statistics of China, Communiqué on National Expenditures on S&T in 2025", url: "https://www.stats.gov.cn/english/PressRelease/202610/t20261019_1965621.html" },
  oecd2026: { label: "OECD, Overall R&D growth stable; government R&D budgets decline and reorient towards defence (March 2026)", url: "https://www.oecd.org/en/data/insights/statistical-releases/2026/03/oecd-overall-rd-growth-stable-government-rd-budgets-decline-and-reorient-towards-defence.html" },
  oecdMsti: { label: "OECD, Main Science and Technology Indicators", url: "https://www.oecd.org/en/data/datasets/main-science-and-technology-indicators.html" },
  scoreboard:{ label: "European Commission JRC, EU Industrial R&D Investment Scoreboard", url: "https://iri.jrc.ec.europa.eu/scoreboard" },
  tataJrc:  { label: "EC IP Helpdesk, EU Scoreboard: Tata Motors boosts R&D investment 44%", url: "https://intellectual-property-helpdesk.ec.europa.eu/news-events/news/eu-industrial-rd-investment-scoreboard-tata-motors-boosts-rd-investment-44-2025-01-28_en" },
  itAct45:  { label: "Income Tax Department, Income-tax Act 2025, section 45 (expenditure on scientific research)", url: "https://incometaxindia.gov.in/w/section-35-64" },
  oecdTax:  { label: "OECD, Measuring R&D Tax Support (2019) — B-index method", url: "https://www.oecd.org/content/dam/oecd/en/publications/reports/2019/10/measuring-r-d-tax-support_6b578b94/d16e6072-en.pdf" },
  oecdImpact:{ label: "OECD, The Impact of R&D Tax Incentives, DSTI/CIIE/STP(2022)3", url: "https://one.oecd.org/document/DSTI/CIIE/STP(2022)3/FINAL/en/pdf" },
  bloom2002:{ label: "Bloom, Griffith & Van Reenen (2002), Do R&D tax credits work?, J. Public Economics", url: "https://doi.org/10.1016/S0047-2727(01)00086-X" },
  bsv2013:  { label: "Bloom, Schankerman & Van Reenen (2013), Identifying technology spillovers, Econometrica", url: "https://doi.org/10.3982/ECTA9466" },
  romer:    { label: "Romer (1990), Endogenous technological change, J. Political Economy", url: "https://doi.org/10.1086/261725" },
  frascati: { label: "OECD, Frascati Manual 2015", url: "https://www.oecd.org/en/publications/frascati-manual-2015_9789264239012-en.html" },
  irlCredit:{ label: "Irish Revenue, Research and Development (R&D) Corporation Tax Credit", url: "https://www.revenue.ie/en/companies-and-charities/reliefs-and-exemptions/research-and-development-rd-tax-credit/index.aspx" },
  yozma:    { label: "Avnimelech & Teubal (2006), Creating VC industries that co-evolve with high-tech: Israel's Yozma, Research Policy", url: "https://doi.org/10.1016/j.respol.2006.09.009" },
  chinaLine:{ label: "China Ministry of Finance (2018) revised financial-statement format — separate 'R&D expenses' line", url: "https://www.mof.gov.cn/" },
  mospi:    { label: "MoSPI, National Accounts Statistics", url: "https://mospi.gov.in/" }
};

/* -------------------------------------------------------------------------
   1. India GERD and intensity. Rs crore, current prices.
   ------------------------------------------------------------------------- */
const GERD_SERIES = [
  { fy: "FY11", y: 2010, gerd:  60197, int: 0.77, src: "dstRds" },
  { fy: "FY14", y: 2013, gerd:  79356, int: 0.71, src: "dstRds" },
  { fy: "FY18", y: 2017, gerd: 113825, int: 0.70, src: "dstRds" },
  { fy: "FY20", y: 2019, gerd: 133000, int: 0.66, src: "nse" },
  { fy: "FY21", y: 2020, gerd: 127381, int: 0.64, src: "dstRds" },
  { fy: "FY22", y: 2021, gerd: 195000, int: 0.82, src: "nse", derived: true },
  { fy: "FY23", y: 2022, gerd: 213000, int: 0.79, src: "nse", derived: true },
  { fy: "FY24", y: 2023, gerd: 244768, int: 0.84, src: "dstRds" },
  { fy: "FY25", y: 2024, gerd: 276196, int: 0.87, src: "dstRds", proj: true },
  { fy: "FY26", y: 2025, gerd: 313007, int: 0.90, src: "dstRds", proj: true }
];

/* Sector of performance, % share of GERD. NSE report Table 1 (from DST). */
const SECTOR_SHARE = {
  years: ["FY20", "FY21", "FY22", "FY23", "FY24", "FY25*", "FY26*"],
  total: [1.33, 1.27, 1.95, 2.13, 2.45, 2.76, 3.13],      // Rs lakh crore
  series: [
    { k: "Private sector",   v: [33.8, 36.4, 42.6, 44.7, 48.4, 51.2, 53.9], c: "var(--wine)" },
    { k: "Central sector",   v: [52.3, 48.1, 40.7, 38.0, 35.0, 32.3, 29.6], c: "var(--slate)" },
    { k: "Higher education", v: [ 7.5,  8.8, 12.4, 12.9, 12.6, 12.7, 12.8], c: "var(--gold)" },
    { k: "State sector",     v: [ 6.5,  6.7,  4.3,  4.3,  4.0,  3.8,  3.7], c: "var(--teal)" }
  ],
  src: "nse"
};

/* Business-enterprise share of GERD, long run. NSE Fig. 3 (DST). */
const BUSINESS_SHARE_LONG = [
  { fy: "FY91", v: 24.3 }, { fy: "FY14-24 avg", v: 42.1 }, { fy: "FY24", v: 49.3 }, { fy: "FY25*", v: 51.9 }
];

/* -------------------------------------------------------------------------
   2. Countries. Intensity (% GDP) and share of GERD performed by business.
   pub = intensity * (1 - business share): R&D done outside business.
   ------------------------------------------------------------------------- */
const COUNTRIES = [
  { c: "Israel",        code: "ISR", int: 6.8,  biz: 94.0, yr: 2024, src: "oecd2026", model: "Commercialise research: Yozma VC" },
  { c: "Korea",         code: "KOR", int: 5.1,  biz: 81.4, yr: 2024, src: "oecd2026", model: "Chaebol-led indigenous R&D" },
  { c: "Japan",         code: "JPN", int: 3.6,  biz: 79.0, yr: 2024, src: "oecdMsti" },
  { c: "United States", code: "USA", int: 3.45, biz: 77.4, yr: 2023, src: "oecdMsti" },
  { c: "China",         code: "CHN", int: 2.80, biz: 77.7, yr: 2025, src: "nbs2025", model: "State-directed, firm-executed" },
  { c: "India",         code: "IND", int: 0.84, biz: 49.3, yr: 2024, src: "dstRds", self: true }
];

/* Intensity paths for the "ghost race". Rounded published values. */
const COUNTRY_PATHS = {
  China:  { src: "nbs2025", pts: [[2000,0.89],[2002,1.06],[2005,1.31],[2008,1.44],[2010,1.71],[2012,1.91],[2014,2.02],[2016,2.10],[2018,2.14],[2020,2.40],[2022,2.54],[2024,2.68],[2025,2.80]] },
  Korea:  { src: "oecdMsti", pts: [[1985,1.4],[1990,1.7],[1995,2.2],[2000,2.2],[2005,2.6],[2010,3.5],[2015,4.0],[2020,4.8],[2024,5.1]] },
  Israel: { src: "oecdMsti", pts: [[1995,2.6],[2000,3.9],[2005,4.0],[2010,3.9],[2015,4.3],[2020,5.4],[2024,6.8]] },
  India:  { src: "dstRds",   pts: [[2010,0.77],[2013,0.71],[2017,0.70],[2019,0.66],[2020,0.64],[2021,0.82],[2022,0.79],[2023,0.84],[2024,0.87],[2025,0.90]] }
};

/* Three country models. NSE report Textbox 3. */
const MODELS = [
  { c: "Ireland", key: "ireland", constraint: "Too little R&D capital in a small open economy",
    tool: "Fiscal certainty: 12.5% corporate tax, refundable R&D credit (25% → 30% in 2024 → 35% from 2027), 10% Knowledge Development Box",
    result: "Foreign-owned firms do 84% of business R&D; top 10 firms do 58%",
    lesson: "You can import an R&D base, but it stays concentrated and footloose." , src: "irlCredit" },
  { c: "South Korea", key: "korea", constraint: "Foreign firms stopped transferring advanced technology",
    tool: "National R&D Programme (1982), R&D tax credits, state–chaebol coordination, export discipline",
    result: "GERD about 5% of GDP; top 20 firms do about 57% of industrial R&D",
    lesson: "Big domestic champions can carry national intensity — if they are made to compete abroad.", src: "oecd2026" },
  { c: "Israel", key: "israel", constraint: "Strong science, weak pipeline from lab to market",
    tool: "Office of the Chief Scientist grants; Yozma (1993): US$100 mn, 40% state stake in VC funds with a buy-out option after 5 years",
    result: "GERD 6.8% of GDP; business performs over 90% of it",
    lesson: "Time-limited, exit-oriented co-investment can crowd in private capital and then step away.", src: "yozma" }
];

/* -------------------------------------------------------------------------
   3. Corporate R&D (NSE–PSA report). Rs crore.
   ------------------------------------------------------------------------- */
const CORP = {
  years: ["FY21", "FY22", "FY23", "FY24", "FY25"],
  total:      [52800, 61200, 74200, 86000, 95400],
  exTata:     [41127, 45900, 54000, 56600, 61872],
  privateCos: [47326, 54500, 66700, 77700, 86737],
  psu:        [ 5449,  6800,  7500,  8300,  8704],
  intensity: {   // Table 2
    sales:   [0.97, 0.84, 0.58, 0.65, 0.69],
    expense: [0.51, 0.49, 0.48, 0.52, 0.53],
    pat:     [7.81, 5.72, 6.37, 5.58, 5.51],
    ebitda:  [1.74, 1.77, 1.90, 1.72, 1.70],
    gdp:     [0.27, 0.26, 0.28, 0.29, 0.29]
  },
  nominalGdpCagr: 13.4,
  cagr: 16.0, cagrExTata: 10.7, cagrPrivate: 16.4, cagrPsu: 12.4,
  spenders: 466, sample: 1000, privSpenders: 428, privTotal: 932, psuSpenders: 38, psuTotal: 68,
  turnoverLakhCr: 194.6,
  top: { t10: 59.5, t20: 70.9, t50: 85.4, t10fy21: 52.2, t20fy21: 66.1, t50fy21: 85.9 },
  tata: { consolidated: 33569, domestic: 5137, shareOfTotal: 35.2 },
  top10: [
    ["Tata Motors (consolidated, incl. JLR)", 33569, "Consumer Discretionary"],
    ["Reliance Industries", 4185, "Energy"],
    ["Sun Pharmaceutical", 3248, "Health Care"],
    ["Mahindra & Mahindra", 3143, "Consumer Discretionary"],
    ["Dr. Reddy's Laboratories", 2738, "Health Care"],
    ["Tata Consultancy Services", 2630, "IT"],
    ["Hindustan Aeronautics", 2482, "Industrials"],
    ["Lupin", 1767, "Health Care"],
    ["HCL Technologies", 1658, "IT"],
    ["Bharat Electronics", 1407, "Industrials"]
  ],
  /* Table 6 — sector totals, Rs crore */
  sectors: [
    { s: "Consumer Discretionary", v: [18238, 22418, 28909, 39313, 45508], exTata: [6589, 7079, 8644, 9915, 11939], avg: 576 },
    { s: "Health Care",            v: [14231, 16393, 16495, 17919, 19175], avg: 274 },
    { s: "Industrials",            v: [ 5721,  6154,  7185,  7884,  8523], avg: 99 },
    { s: "IT",                     v: [ 5354,  5687,  8584,  7242,  7513], avg: 215 },
    { s: "Energy",                 v: [ 4148,  4280,  4954,  5874,  6590], avg: 659 },
    { s: "Materials",              v: [ 4264,  5068,  5746,  5805,  5808], avg: 45 },
    { s: "Utilities",              v: [  259,   553,   576,   967,  1193], avg: 108 },
    { s: "Consumer Staples",       v: [  511,   584,  1600,   735,   936], avg: 23 },
    { s: "Communication Services", v: [   45,    89,   183,   240,   191], avg: 48 },
    { s: "Real Estate",            v: [    5,     5,    13,     7,     4], avg: 0 },
    { s: "Financials",             v: [    1,     0,     0,     0,     0], avg: 0 }
  ],
  /* Decile (by total income): share of R&D and R&D % of net sales, FY25 */
  deciles: {
    share:     [79, 8, 4, 4, 1, 1, 1, 0.4, 0.4, 1],
    intensity: [0.7, 0.5, 0.5, 0.8, 0.4, 0.5, 0.6, 0.6, 0.6, 6.9]
  },
  /* Sustainability-linked R&D, BRSR, ~1,160 companies, FY25 */
  sustain: [
    ["0%", 64.6], ["0.1–10%", 11.4], ["10–20%", 3.8], ["20–30%", 2.4], ["30–40%", 1.7],
    ["40–90%", 4.5], ["90–100%", 11.6]
  ]
};

/* -------------------------------------------------------------------------
   4. Tax price of research.
   B-index = (1 − w·t − c)/(1 − t). OECD (2019). c = credit rate (refundable).
   ------------------------------------------------------------------------- */
const TAX_HISTORY = [
  { period: "to FY17",   w: 2.00, t: 0.3461, label: "200% weighted deduction" },
  { period: "FY18–FY20", w: 1.50, t: 0.3494, label: "150% weighted deduction" },
  { period: "FY21 on",   w: 1.00, t: 0.2517, label: "100% — plain deduction" }
];

/* -------------------------------------------------------------------------
   5. People, outputs, programmes.
   ------------------------------------------------------------------------- */
const PEOPLE = {
  fteResearchers: 507000, perMillion: 354, perMillion2021: 262, womenShare: 29.0, womenShare2021: 18.6,
  korea: 8714, israel: 8342, src: "dstGlance"
};

const RANKS = [
  { k: "Absolute R&D spend", v: 7,  of: "world", src: "nse" },
  { k: "GII 2026 — innovation outputs", v: 25, of: "139", src: "gii2026" },
  { k: "GII 2026 — overall", v: 38, of: "139", src: "gii2026" },
  { k: "R&D intensity (DST basis)", v: 45, of: "world", src: "nse" },
  { k: "GII 2026 — innovation inputs", v: 49, of: "139", src: "gii2026" },
  { k: "R&D intensity (WIPO basis)", v: 55, of: "world", src: "nse" }
];

const PROGRAMMES = [
  { k: "RDI Scheme corpus", v: "₹1 lakh crore", note: "Long-term, low or nil interest finance for private R&D in sunrise sectors", src: "nse" },
  { k: "RDI allocation, Budget 2026-27", v: "₹20,000 crore", note: "Largest line in the Ministry of S&T's ₹23,125 crore central schemes", src: "budget27" },
  { k: "ANRF, 2023–28", v: "₹50,000 crore", note: "₹14,000 crore from the Centre; the rest expected from non-government sources", src: "nse" },
  { k: "Bio-pharma Shakti", v: "₹10,000 crore", note: "Announced in the FY27 Budget", src: "nse" },
  { k: "IndiaAI Mission, FY25–29", v: "₹10,000+ crore", note: "Compute capacity, start-ups, responsible deployment", src: "nse" }
];

/* Base for the simulator: last year that is not a projection, plus DST's own
   estimate for the year after (so the model starts from the latest estimate). */
const BASE = (() => {
  const est = GERD_SERIES.filter(r => r.proj)[0] || GERD_SERIES.at(-1);
  const sIdx = SECTOR_SHARE.years.findIndex(y => y.replace("*", "") === est.fy);
  const share = k => SECTOR_SHARE.series.find(s => s.k === k).v[sIdx] / 100;
  return {
    fy: est.fy, y: est.y,
    gerd: est.gerd,
    gdp: est.gerd / (est.int / 100),
    privShare: share("Private sector"),
    pubShare: share("Central sector") + share("State sector"),
    heShare: share("Higher education")
  };
})();
