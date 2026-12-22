# Review (strict judge pass)

| Criterion | Weight | Score | Notes |
|---|---|---|---|
| Scientific accuracy | 30% | 9 | Effect-compartment sigmoid-Emax model with PK from published IR carbidopa-levodopa values; closed form checked against ODE; priors inside Holford & Nutt ranges |
| Innovation & creativity | 25% | 9 | Personal levodopa response curve from home tapping + dose times; next-best-test suggestion |
| Potential impact | 20% | 8 | Objective home data on wearing-off for neurology visits, no wearable needed |
| Execution & quality | 15% | 8 | 15 tests incl. recovery and negative control; tap test, diary, report, demo |
| Presentation | 10% | 8 | Live hero chart, clear cards, printable report |

Weaknesses found and fixed:
1. Implausible "lasts 2 min" for first doses of the day (weak response). Now labelled "weak or no ON" and turned into a neurologist question; Hill prior tightened (sd 0.45, cap 10).
2. Judges couldn't explore "My curve" without a week of their own data. Added "Copy into my diary" on the demo page.
3. Overnight intervals counted as wearing-off, and chart "last day" view showed mostly night. Overnight (>8 h) intervals excluded; last-day view now spans the dosing day.

Checks: `npm run build` passes, 15/15 tests pass, no secrets, all four PMC references return 200 and were read to confirm the cited figures. End-to-end flows (empty state, demo copy, fit, other-hand empty state, bad API input 400) checked with Playwright.
