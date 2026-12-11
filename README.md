# The Research Rupee

An interactive dashboard on India's research and development system, built for
the High-Tech Geopolitics Programme at the Takshashila Institution.

It is organised as nine tabs, not one long page:

| Tab | What it argues | What you can do |
|---|---|---|
| 00 Start | The whole argument on one screen: six findings → five actions | Hover a finding to see which actions follow from it |
| 01 The Treadmill | Spending quadrupled; intensity barely moved | Two runners (R&D vs GDP); the moving finish line (when 2% arrives at each period's pace); the required-growth widget |
| 02 Who Pays | The gap is mostly business — but public R&D is low too | Average vs marginal rupee by performer; move India on the intensity map; decompose the gap to any peer |
| 03 Inside India Inc. | 466 firms, ten names, one automobile group | Tata Motors lens; all 1,000 firms as squares; concentration curve; spending ladder; growth waterfall; the class of FY21; the iceberg; firm explorer |
| 04 Sector Bets | Research is widespread in the slow sectors; co-funding hits diminishing returns | Momentum vs breadth map; effective number of spenders; one-boardroom stress test; allocate a co-funding budget across sectors for your goals |
| 05 Price of Research | A rupee of R&D now costs a firm a full rupee | Design a deduction/credit; see cost per ₹100, induced R&D and revenue forgone |
| 06 Global Mirror | Nobody reached 2% the same way; everyone did it through firms | Race India against China's, Korea's or Israel's pace |
| 07 Pathways Lab | A stock-and-flow simulator with the 1,000 real firms as agents | 15 levers, 6 route presets, animated run to FY47, Monte Carlo bands, auto-written verdict and recommendations |
| 08 Findings → Actions | Evidence → findings → recommendations (report a–g + ★ additions) | Hover to trace chains; "guess first" cards that reveal the number after you commit to a guess |
| 09 Method & Data | Every formula, assumption, limit and source | — |

A **notebook** (top right) records what each reader discovers as they move sliders
and toggles, with the numbers, and exports it as a draft post.

## Deploying to GitHub Pages

The site is static: no build step, no dependencies (fonts from Google Fonts).
Push to GitHub, then **Settings → Pages → Deploy from a branch → `main` / root**.
`.nojekyll` is included. To preview locally: `python -m http.server` in this folder.

## Files

| Path | Contents |
|---|---|
| `index.html` | All copy and structure, one `<section>` per tab |
| `assets/css/style.css` | Takshashila design language, sized for legibility at distance |
| `assets/js/data.js` | Every national and international series, each with a source key |
| `assets/js/firms.js` | The 1,000 listed firms, FY21–FY25 R&D (NSE–PSA report, Annexure Table 7) |
| `assets/js/charts.js` | Dependency-free SVG plotting kit |
| `assets/js/model.js` | The simulator: system dynamics + agents + Monte Carlo + narrative rules |
| `assets/js/app.js` | Tabs, widgets, the Lab, the notebook, the guess-first cards |
| `assets/js/sectors.js` | Sector statistics from the firm data and the Sector Bets allocation simulator; `SECTOR_JUDGEMENT` holds the editable spillover/strategic scores |

## Updating as time passes

1. **New DST year.** Add a row to `GERD_SERIES` and a column to `SECTOR_SHARE` in
   `data.js`. Mark DST projections `proj: true`. The simulator's base (`BASE`) is
   taken from the first projected year, so it re-anchors automatically.
2. **New corporate R&D report.** Replace the rows of `firms.js` (format:
   `[m-cap rank, name, sector index, FY-4 … FY0]`) and update the `CORP` block in
   `data.js`. Tab 03 and the Lab's agent layer redraw from the new data.
3. **New country data.** Edit `COUNTRIES` and `COUNTRY_PATHS`.
4. **New budget or scheme.** Edit `PROGRAMMES` and the `rdi` (yearly budget) and `corpus` (fund size) defaults in `model.js`.
5. Change `VINTAGE` at the top of `data.js`. Every source added to `SRC` appears
   on the Method tab automatically.

## The model, briefly

- **Public R&D** (central, state, higher education) grows at a set rate.
- **Listed firms**: the real 1,000 NSE companies. Active firms grow at a trend plus
  noise; ~1% of small spenders stop each year; non-spenders start with probability
  3% × participation lever × sector propensity × tax price.
- **Other business R&D** (unlisted, MNC centres, GCCs) = DST private minus the
  listed firms, growing at its own rate.
- **Tax price**: B-index `(1 − w·t − c)/(1 − t)` for profitable firms; `1 − c`
  for loss-makers. R&D moves towards `(B/B₀)^ε` with 20% annual adjustment.
- **RDI fund**: a ₹1 lakh crore revolving fund. Yearly budget × share disbursed is lent until loans outstanding reach the fund size; about 10% of the loan book is repaid each year and can be lent again; each rupee lent adds α of business R&D.
- **Talent**: real spend per researcher can rise 3% a year; 60% of any excess
  bids up pay ("effective" intensity).
- **Ideas loop** (optional): knowledge capital above baseline lifts GDP growth.
- **Uncertainty**: 120 runs with shocks to GDP, growth rates, firms and ε.

The model is a disciplined "what if", not a forecast. Behavioural parameters are
from OECD/US evidence; no Indian estimate of the user-cost elasticity exists.

## Sources

DST *R&D Statistics 2025-26*; NSE–PSA *Corporate R&D* (Dec 2026); WIPO GII 2026
and WIPI 2025; NBS China 2025 communiqué; OECD MSTI and March 2026 release;
Union Budget 2026-27; OECD *Measuring R&D Tax Support*; Bloom, Griffith & Van
Reenen (2002). Full list with links on the Method tab.
