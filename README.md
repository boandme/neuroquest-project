# TapCurve

**Live site: https://boandme.github.io/tapcurve/**

For people with Parkinson's who feel a levodopa dose wearing off before the next one, and who want something concrete to
bring to their neurologist. Take a 30-second tapping test a few times a day and log your doses. TapCurve fits your own
response curve and shows when each dose switches on, how long it lasts, how long you are OFF before the next one, and your
days laid out like the paper ON/OFF home diary, with hours OFF per day. Print the summary and take it to your visit.

![Report for a simulated person: each dose fades 1 h 22 min before the next, with the ON/OFF diary below](docs/screenshots/04-curve-wearing-off.png)

## How it works

- **Tap:** a BRAIN-style alternating two-target test (keyboard or touchscreen) gives speed, dwell, rhythm and accuracy scores.
- **Model:** one-compartment levodopa pharmacokinetics with fixed published half-lives, an effect compartment and a sigmoid
  Emax response, fitted to your tests by maximum a posteriori estimation, with a learning trend.
- **Honesty checks:** a residual bootstrap gives 80% ranges on every number; a BIC comparison with a no-drug model decides
  whether there is a dose effect at all; the app suggests the most informative time for your next test.
- **ON/OFF diary:** the fitted curve read in half-hour periods, ON when it is above half of the full dose benefit.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # model, fitting, scoring and diary tests
```

- `lib/pk.ts`: one-compartment PK, effect compartment, sigmoid Emax
- `lib/fit.ts`: MAP fit (Nelder-Mead), residual bootstrap, BIC check, dose summaries, next-test suggestion
- `lib/onoff.ts`: the curve as half-hour ON/OFF periods and hours OFF per day
- `lib/tap.ts`: BRAIN-style tap scoring; `lib/simulate.ts`: simulated demo diaries
- `app/api/fit`, `app/api/demo`: API route handlers (stateless)

Hosted on GitHub Pages: every push to `main` builds the static site, where the API handlers (`route.api.ts`) run in the
browser. On a Node host, `npm run build && npm start` serves the same handlers as API routes. No environment variables. The
diary lives in the browser's localStorage.

## Sources

Noyce et al., PLoS One 2014 (BRAIN test); Broeder et al., J Neural Transm 2023 (smartphone tapping ON vs OFF);
Holford & Nutt, Eur J Clin Pharmacol 2008 (levodopa PK/PD and tapping); Hauser et al., Clin Neuropharmacol 2000 (home
diary). Full references are on the Method page.

## Limits

Educational prototype, not a medical device. It never recommends doses or timing changes. Tapping measures one hand's speed,
not tremor, dyskinesia or how you feel; waking hours are estimated from dose times. The demo diaries are simulated, not real
patients.
