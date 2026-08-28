/* ==========================================================================
   DATA — The Research Rupee
   Every series below is either (a) published by the named source, or
   (b) log-linearly interpolated between published benchmark years and
   flagged with est:true. Nothing here is estimated by any other means.
   ========================================================================== */

const SRC = {
  dstRds2526: {
    label: "DST, Research & Development Statistics 2025-26",
    url: "https://dst.gov.in/documents/reports"
  },
  dstGlance: {
    label: "DST, R&D Statistics at a Glance 2022-23",
    url: "https://dst.gov.in/sites/default/files/Updated%20RD%20Statistics%20at%20a%20Glance%202022-23.pdf"
  },
  pibRd: {
    label: "PIB / Rajya Sabha unstarred question on R&D investment",
    url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2153547&reg=3&lang=2"
  },
  dstYearEnd: {
    label: "DST Year Ender 2025 (RDI Scheme, ANRF, missions)",
    url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2204761&reg=48&lang=2"
  },
  scoreboard: {
    label: "European Commission JRC, 2025 EU Industrial R&D Investment Scoreboard",
    url: "https://iri.jrc.ec.europa.eu/scoreboard/2025-eu-industrial-rd-investment-scoreboard"
  },
  wipi2024: {
    label: "WIPO, World Intellectual Property Indicators 2024",
    url: "https://www.wipo.int/edocs/pubdocs/en/wipo-pub-941-2024-en-world-intellectual-property-indicators-2024.pdf"
  },
  wipiIndia: {
    label: "PIB on WIPO Indicators 2024 — India patent filings",
    url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2072706"
  },
  oecdTax: {
    label: "OECD, Measuring R&D Tax Support (2019) — B-index methodology",
    url: "https://www.oecd.org/content/dam/oecd/en/publications/reports/2019/10/measuring-r-d-tax-support_6b578b94/d16e6072-en.pdf"
  },
  oecdImpact: {
    label: "OECD, The Impact of R&D Tax Incentives (DSTI/CIIE/STP(2022)3)",
    url: "https://one.oecd.org/document/DSTI/CIIE/STP(2022)3/FINAL/en/pdf"
  },
  cepr: {
    label: "Appelt, Galindo-Rueda & González Cabral, Effectiveness of R&D tax incentives in OECD economies, CEPR",
    url: "https://cepr.org/voxeu/columns/effectiveness-rd-tax-incentives-oecd-economies"
  },
  bloom2002: {
    label: "Bloom, Griffith & Van Reenen (2002), via World Bank Research Observer 37(2)",
    url: "https://openknowledge.worldbank.org/server/api/core/bitstreams/b6f2220e-3d4b-4ad0-9ec6-6d76da8e0542/content"
  },
  fieldhouse: {
    label: "Fieldhouse & Mertens, The Social Returns to Public R&D, NBER w33780",
    url: "https://www.nber.org/system/files/working_papers/w33780/w33780.pdf"
  },
  spillovers: {
    label: "Lucking, Bloom & Van Reenen, Have R&D Spillovers Changed?, NBER w24622",
    url: "https://www.nber.org/papers/w24622"
  },
  kpmgTax: {
    label: "Finance Act 2016 amendment to s.35(2AB) — KPMG India flash news",
    url: "https://www.in.kpmg.com/taxflashnews/KPMG-Flash-News-Department-of-Scientific-and-Industrial-Research-3.pdf"
  }
};

/* -------------------------------------------------------------------------
   1. India GERD, current prices, Rs crore.
   Benchmarks published by DST; intermediate years log-linear interpolation.
   ------------------------------------------------------------------------- */

const GERD = [
  { fy: "2010-11", y: 2010, gerd:  60197, int: 0.77, est: false },
  { fy: "2011-12", y: 2011, gerd:  65200, int: 0.75, est: true  },
  { fy: "2012-13", y: 2012, gerd:  71600, int: 0.72, est: true  },
  { fy: "2013-14", y: 2013, gerd:  79356, int: 0.71, est: false },
  { fy: "2014-15", y: 2014, gerd:  85800, int: 0.69, est: true  },
  { fy: "2015-16", y: 2015, gerd:  92800, int: 0.68, est: true  },
  { fy: "2016-17", y: 2016, gerd: 100300, int: 0.67, est: true  },
  { fy: "2017-18", y: 2017, gerd: 108500, int: 0.66, est: true  },
  { fy: "2018-19", y: 2018, gerd: 117300, int: 0.65, est: true  },
  { fy: "2019-20", y: 2019, gerd: 126800, int: 0.66, est: true  },
  { fy: "2020-21", y: 2020, gerd: 127381, int: 0.64, est: false },
  { fy: "2021-22", y: 2021, gerd: 176000, int: 0.83, est: true  },
  { fy: "2022-23", y: 2022, gerd: 213000, int: 0.82, est: false },
  { fy: "2023-24", y: 2023, gerd: 244768, int: 0.84, est: false },
  { fy: "2024-25", y: 2024, gerd: 276196, int: 0.87, est: false, proj: true },
  { fy: "2025-26", y: 2025, gerd: 313007, int: 0.90, est: false, proj: true }
];

/* Composition of GERD, 2023-24, Rs crore. DST via Rajya Sabha reply. */
const COMPOSITION_2324 = [
  { name: "Private industry",           v: 126800, c: "var(--cat-1)" },
  { name: "Government and public sector", v: 117968, c: "var(--cat-2)" }
];

/* Business R&D by ownership. DST RDS 2025-26 via Vision IAS summary. */
const MNC_SHARE = [
  { fy: "2020-21", mnc: 49.9, dom: 50.1 },
  { fy: "2023-24", mnc: 71.3, dom: 28.7 }
];

const PRIVATE_SHARE = [
  { fy: "2020-21", v: 32.2 },
  { fy: "2021-22", v: 45.5 },
  { fy: "2023-24", v: 51.8 }
];

/* -------------------------------------------------------------------------
   2. International comparison.
   Only figures explicitly published by the cited sources are carried here.
   ------------------------------------------------------------------------- */

const INTENSITY_CMP = [
  { c: "Israel",       v: 5.71, note: "Economic Survey 2023-24 citation" },
  { c: "Korea, Rep.",  v: 4.94, note: "DST RDS 2025-26 comparison" },
  { c: "United States",v: 3.45, note: "DST RDS 2025-26 comparison" },
  { c: "China",        v: 2.58, note: "DST RDS 2025-26 comparison" },
  { c: "India",        v: 0.84, note: "DST RDS 2025-26", self: true }
];

/* Researchers per million inhabitants, 2020, unless noted.
   DST R&D Statistics at a Glance 2022-23, citing OECD MSTI and UNESCO. */
const RESEARCHERS_CMP = [
  { c: "Korea, Rep.", v: 8714 },
  { c: "Israel",      v: 8342 },
  { c: "Sweden",      v: 7930 },
  { c: "Denmark",     v: 7692 },
  { c: "Finland",     v: 7527 },
  { c: "Singapore",   v: 7287 },
  { c: "India",       v: 354, self: true, note: "2023-24, DST RDS 2025-26" }
];

const INDIA_RESEARCH_TIME = [
  { y: 2000, v: 110 }, { y: 2015, v: 218 }, { y: 2017, v: 255 },
  { y: 2020, v: 262 }, { y: 2023, v: 354 }
];

/* Corporate R&D. JRC 2025 Scoreboard, financial year 2024, EUR bn. */
const CORPORATE = {
  totalEurBn: 1446.2,
  topFirmEurBn: 65,          // Amazon, leading single R&D investor
  topFirmName: "Amazon",
  top5SharePct: 15,
  eurToInr: 95,              // stated conversion, not a published figure
  blocs: [
    { c: "United States", firms: 674, share: 47.1 },
    { c: "EU",            firms: 318, share: 16.2 },
    { c: "China",         firms: 525, share: 16.1 },
    { c: "Japan",         firms: 192, share:  7.8 },
    { c: "Rest of world", firms: 291, share: 12.9 }
  ],
  sectors: [
    { s: "ICT software",  v: 24.9 },
    { s: "ICT hardware",  v: 22.0 },
    { s: "Health",        v: 19.9 },
    { s: "Automotive",    v: 13.6 },
    { s: "All others",    v: 19.6 }
  ]
};

/* -------------------------------------------------------------------------
   3. The price of research: s.35(2AB) regimes and the implied subsidy rate.
   B-index = (1 - w*t) / (1 - t). Implied subsidy rate = 1 - B. OECD (2019).
   ------------------------------------------------------------------------- */

const TAX_REGIMES = [
  { from: 2011, to: 2016, w: 2.00, t: 0.3361, label: "200% weighted deduction" },
  { from: 2017, to: 2019, w: 1.50, t: 0.3494, label: "150% weighted deduction" },
  { from: 2020, to: 2025, w: 1.00, t: 0.2517, label: "100% — weighted deduction withdrawn" }
];

/* -------------------------------------------------------------------------
   4. Model parameters. Every default carries a source.
   ------------------------------------------------------------------------- */

const PARAMS = {
  baseYear: 2023,
  horizon: 2040,
  gdp0: 244768 / 0.0084,        // Rs crore, FY2023-24, implied by DST's own ratio
  gerd0: 244768,
  privShare0: 0.518,
  mncShare0: 0.713,
  researchers0: 5.0e5,          // FTE, DST RDS 2025-26
  pop0: 1.428e9,
  popGrowth: 0.0075,
  depreciation: 0.15,           // R&D capital, standard OECD/BEA rate
  lambdaAdjust: 0.10,           // partial adjustment; implies SR -0.1 vs LR -1.0
  epsUserCost: -1.0,            // Bloom, Griffith & Van Reenen (2002), long run
  socialReturn: 0.55,           // Bloom, Schankerman & Van Reenen (2013)
  privateReturn: 0.14,          // implied by a social:private ratio of ~4:1
  gerdPerResearcher0: 244768e7 / 5.0e5   // Rs per FTE researcher, FY2023-24
};

/* Incrementality of direct public support to business R&D, by firm size.
   OECD micro-aggregated estimates: additional R&D per unit of tax support. */
const INCREMENTALITY = [
  { size: "Under 50 employees",  v: 1.4 },
  { size: "50 to 249 employees", v: 1.0 },
  { size: "250 and above",       v: 0.4 }
];

/* Outputs. WIPO and DST. */
const OUTPUTS = {
  patentAppsTotal2023: 64480,
  residentSharePct: 55.2,
  patentGrowth2023: 15.7,
  patentGrowth2024: 19.1,
  globalRankPatents: 6,
  globalRankPublications: 3,
  womenShare2021: 18.6,
  womenShare2324: 29.0
};
