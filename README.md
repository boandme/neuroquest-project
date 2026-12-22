# TapCurve

A 30-second tapping test plus a dose log, fitted to a levodopa pharmacokinetic-pharmacodynamic model, to show when each
Parkinson's medication dose switches on, how long it lasts and how long is spent below threshold before the next dose.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # model, fitting and scoring tests
```

- `lib/pk.ts`: one-compartment PK, effect compartment, sigmoid Emax
- `lib/fit.ts`: MAP fit (Nelder-Mead), residual bootstrap, BIC check, dose summaries, next-test suggestion
- `lib/tap.ts`: BRAIN-style tap scoring; `lib/simulate.ts`: simulated demo diaries
- `app/api/fit`, `app/api/demo`: server API routes (stateless)

Deploys to Vercel with no configuration and no environment variables. The diary lives in the browser's localStorage.

Educational prototype, not a medical device. It never recommends doses or timing changes.
