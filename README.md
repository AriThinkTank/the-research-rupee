# The Research Rupee

An interactive ledger of India's research and development system, built for the
High-Tech Geopolitics Programme at the Takshashila Institution.

The page sets out what India spends on research, who spends it, what it buys,
and what a different set of policy choices would buy. The simulator is
calibrated on published parameters and reproduces the Department of Science and
Technology's own projections for FY2024-25 and FY2025-26 without being fitted
to them.

## Deploying to GitHub Pages

The site is static. There is no build step, no package manager and no external
JavaScript dependency. Fonts load from Google Fonts; everything else is local.

```bash
git init
git add .
git commit -m "The Research Rupee"
git branch -M main
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

Then in the repository, go to **Settings → Pages**, set **Source** to *Deploy
from a branch*, branch `main`, folder `/ (root)`, and save. The site appears at
`https://<user>.github.io/<repo>/` within a minute or two.

A `.nojekyll` file is included so that GitHub serves the `assets/` directory
unprocessed.

To preview locally, open `index.html` directly in a browser, or run
`python3 -m http.server` from this directory.

## Files

| Path | Contents |
|---|---|
| `index.html` | All page copy and structure |
| `assets/css/style.css` | Takshashila design language |
| `assets/js/data.js` | Every series, with its source and an `est` flag for interpolated years |
| `assets/js/charts.js` | Dependency-free SVG chart drawing |
| `assets/js/model.js` | The simulation model, about 200 lines |
| `assets/js/app.js` | Rendering and control wiring |

## The model

Five blocks, each with a published behavioural parameter.

**1. Tax price.** The B-index is `(1 − w·t)/(1 − t)`, where `w` is the weighted
deduction multiple under section 35(2AB) and `t` the corporate tax rate. The
implied subsidy rate is `1 − B`. On the concessional rate of 25.17%, the three
Indian regimes give implied subsidies of 50.6% (200%), 26.9% (150%) and zero
(100%). Method from OECD, *Measuring R&D Tax Support* (2019).

**2. Response and adjustment.** Business R&D responds to the log change in the
B-index with a user-cost elasticity, default −1.0 in the long run, approached
by geometric partial adjustment at 10% a year. That pair reproduces the
short-run elasticity of about −0.1 and the long-run elasticity of about −1.0
estimated by Bloom, Griffith and Van Reenen (2002). The implied half-life is
6.6 years. A coverage setting scales the shock down to reflect that only part
of business R&D qualifies for and claims the deduction.

**3. Direct support.** Each rupee induces `α` rupees of additional business
R&D, where `α` is interpolated linearly across the OECD firm-size gradient:
1.4 below 50 employees, 1.0 at 50–249, 0.4 at 250 and above. Disbursement ramps
to full effect over three years.

**4. Capital stock.** Perpetual inventory, 15% depreciation, one-year build lag.

**5. Return.** An annual output flow equal to the social rate of return
(default 55%) applied to the additional R&D capital stock, discounted at 10%
nominal.

### Constraint diagnostics

The gauge scores four constraints and names whichever binds first.

- **Fiscal room** — extra public R&D in the terminal year as a share of GDP,
  scored against 0.6%, roughly today's whole public research effort again.
- **Research workforce** — real spend per full-time researcher against the
  FY2023-24 level. Strain runs in both directions: money outrunning people, or
  people outrunning the money to equip them.
- **Absorption** — sustained real growth in GERD, scored against 15% a year,
  the pace of China's fastest decade.
- **Disbursement** — annual direct support against three times the ₹20,000
  crore allocated to the RDI Scheme for FY2025-26.

## Limits, stated plainly

- Every behavioural parameter is drawn from OECD or United States evidence.
  None has been estimated on Indian data. There is no public Indian estimate of
  the user-cost elasticity of business R&D, and one was not invented here.
- DST widened its survey frame after 2020-21 to cover multinational enterprises
  and firms outside the older DSIR recognition framework. Part of the measured
  rise in private R&D is new coverage rather than new spending. The published
  tables do not quantify the break, so no correction is applied. No series here
  should be read as continuous across 2020-21.
- Two different figures for the private share of GERD in 2023-24 appear in
  circulation from the same DST report — 51.8% and 45.2%, apparently on
  different definitions of private industry. The higher figure is used, and the
  discrepancy is flagged on the page.
- Years between published DST benchmarks are log-linear interpolations and are
  drawn hollow.
- Implied nominal GDP is derived from DST's own GERD-to-ratio arithmetic rather
  than from a separate national accounts series, so the intensity figures are
  internally consistent with the source but will differ slightly from CSO data.
- There is no sector detail, no general equilibrium, and no feedback from
  research output back to GDP. The model is arithmetic, not a forecast.
- Nothing on the page claims that any observed co-movement is causal.

## Sources

Data

- DST, *Research & Development Statistics 2025-26*
- DST, *R&D Statistics at a Glance 2022-23*
- PIB and Rajya Sabha replies on R&D investment, July 2026
- European Commission JRC, *2025 EU Industrial R&D Investment Scoreboard*
- WIPO, *World Intellectual Property Indicators 2024* and *2025*

Method

- OECD, *Measuring R&D Tax Support* (2019) — B-index
- OECD, *The Impact of R&D Tax Incentives*, DSTI/CIIE/STP(2022)3
- Appelt, Galindo-Rueda and González Cabral, *Effectiveness of R&D tax
  incentives in OECD economies*, CEPR
- Bloom, Griffith and Van Reenen (2002) — user-cost elasticity
- Bloom, Schankerman and Van Reenen (2013) — social returns
- Lucking, Bloom and Van Reenen, *Have R&D Spillovers Changed?*, NBER w24622
- Fieldhouse and Mertens, *The Social Returns to Public R&D*, NBER w33780

## Corrections

The model is deliberately short and readable so that its assumptions can be
argued with. Corrections to the data, the calibration or the reasoning are
welcome.
