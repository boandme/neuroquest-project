# Project name
TapCurve

# Tagline
A 30-second tapping test and a dose log, fitted to a levodopa pharmacokinetic-pharmacodynamic model, to show when each Parkinson's dose switches on and when it wears off.

# About the project

## Inspiration
Levodopa is the main treatment for Parkinson's disease. As the disease progresses, many people notice that a dose fades before the next one is due. Neurologists adjust dose timing based on what patients remember about their day and a short exam in clinic, which is a single snapshot of the day.

What caught my attention is that this response can be measured. In the pharmacology literature, finger-tapping rate is the outcome used to model levodopa's effect over time (Holford & Nutt, 2008), and tapping can be done at home. The BRAIN test, an online keyboard test where you alternate two keys for 30 seconds, correlates with UPDRS motor scores (r = −0.53) and varied by only 6.0% between repeat tests in controls (Noyce et al., 2014). A smartphone version done unsupervised at home separated OFF from ON medication (p < 0.0005) (Broeder et al., 2023). The apps I found either log doses and self-rated ON/OFF, or run a tap test. I couldn't find one that combines the two into the question a person actually has: how long does each of my doses last?

## What it does
TapCurve is a website with four parts.

- **Tap test.** You alternate between two targets with one index finger for 30 seconds, using the S and ; keys or two large on-screen circles on a touchscreen. It reports the BRAIN-style kinesia score (correct alternating taps), dwell time, rhythm and accuracy, and saves the result with the time and hand.
- **Diary.** You log the time of each levodopa dose, plus its size relative to your usual dose. Everything is stored in your own browser, with export and import.
- **My curve.** It fits a personal pharmacokinetic-pharmacodynamic (PK/PD) model to your tests and doses and reports:
  - how long after a dose the benefit crosses the ON threshold ("switches on after"),
  - how long it stays above ("each dose lasts"),
  - how long you spend below threshold before the next dose,
  - each with an 80% bootstrap range, plus a dose-by-dose table and a chart of the fitted curve over your tests.
  It also checks whether there is any real dose effect in your data and says "no clear dose effect yet" when there isn't. It suggests the time of day when your next test would be most informative. It produces a printable report with questions to take to your neurologist. It never suggests a dose or timing change.
- **What the curve says about the brain.** The fitted effect-site half-time is placed on a scale next to the two groups in one study Holford & Nutt summarise (patients with motor fluctuations 0.48 ± 0.35 h, stable responders 2.72 ± 1.17 h). Holford & Nutt link a shorter half-time to the loss of dopamine neurons that buffer each dose. Simulated person A fits at 35 minutes, beside the fluctuating group; person B at 2 h 25 min, beside the stable group. It is shown as a comparison, not a diagnosis.
- **Demo.** Two simulated people, one whose doses wear off and one with a smooth response. Each gets a week of noisy tap tests generated from parameters inside published ranges, and the same fitting pipeline fits them from scratch, so the whole flow can be seen without a week of data. A simulated week can be copied into your own diary to edit doses and tests and watch the curve change.

## Scientific background
- **Bradykinesia and tapping.** Slowness of movement is a core motor sign of Parkinson's. Alternating finger tapping is a sensitive, repeatable way to measure it. The BRAIN test's kinesia score differed between people with Parkinson's and controls and correlated with UPDRS motor scores (Noyce et al., 2014).
- **Levodopa pharmacokinetics.** Immediate-release carbidopa-levodopa has a plasma half-life of about 1.5 h in people with Parkinson's, and concentrations peak within about an hour (Mittur et al., 2017, Tables 1–2).
- **The response lags the blood level.** The motor effect follows an "effect compartment" that equilibrates with plasma, linked to the effect by a sigmoid Emax curve. In Holford & Nutt's summary of studies that used tapping rate as the outcome, fluctuating patients had a short equilibration half-time (about half an hour) and a steep curve, while stable patients had hours. That is why the benefit of each dose rises and falls sharply in people with wearing-off.

## How we built it
I built it as a Next.js (App Router, TypeScript) site with Tailwind CSS. There are two API route handlers: `/api/fit` fits a diary and `/api/demo` generates a simulated diary. The live site is a static build on GitHub Pages that runs them in the browser, so the diary never leaves the device. There are no external services or keys.

The model, written from scratch in TypeScript:
1. **PK (fixed at population values).** C(t) = D·ka/(ka−ke)·(e^(−ke·t) − e^(−ka·t)), with an elimination half-life of 1.5 h and an absorption half-life of 0.25 h (peak at about 45 minutes). Doses add by superposition.
2. **Effect compartment.** dCe/dt = (ln2/Teq)(C − Ce), solved in closed form as a sum of three exponentials. A test checks it against numerical integration.
3. **PD.** taps(t) = E0 + trend·days + Emax·Ce^h/(EC50^h + Ce^h). The trend term absorbs the practice effect that Broeder et al. saw over the first three days.
4. **Fitting.** Maximum a posteriori estimation with a Nelder–Mead simplex from six starting points. I put weak log-normal priors on Teq, the Hill coefficient and EC50, centred inside the ranges in Holford & Nutt's Table 1, because a handful of home tests can't pin down six parameters alone.
5. **Uncertainty.** A residual bootstrap with 40 refits gives the 80% ranges and the shaded band.
6. **Is it real?** The fit is compared with a no-drug model (baseline plus trend) by BIC. Below ΔBIC = 2 the page says there's no clear dose effect.
7. **Next test.** The suggested time is where the bootstrap band is widest, near a dose.

The tap test uses keyboard and pointer events with `performance.now()` timing, ignores key auto-repeat, and scores misses and repeated targets with the BRAIN dysmetria weights.

There are 17 automated tests (Vitest). They check the closed-form PK/PD solution, the optimizer, tap scoring and input validation. Most importantly, they check that the fitter recovers known truth from simulated noisy diaries: it detects the dose effect, tells the wearing-off person from the smooth one, and estimates duration and pre-dose gap within 25 minutes of the true curve. They also check that tapping unrelated to doses is not reported as a dose effect.

## Challenges we ran into
- **Too many parameters, too little data.** With 20–30 tests, the Hill coefficient ran off to extreme values and made every dose look like a switch. Tightening its prior and capping it fixed the shape without hiding the difference between fast and slow responders.
- **Overnight is not wearing-off.** My first version counted the gap between the evening dose and the next morning as a 10-hour "wearing-off" period. Intervals longer than 8 hours are now excluded.
- **Not overclaiming.** It is easy to draw a beautiful curve through noise. I added the BIC comparison and a test with tapping that has nothing to do with doses, to make sure the app says "no clear dose effect yet" instead of inventing one.
- **First doses of the day.** The model sometimes shows the morning dose barely reaching threshold, because there is no carry-over from a previous dose. That can be a real pattern, but it can also come from sparse data. The table now labels it "weak or no ON" rather than showing a misleading two-minute duration, and the report turns it into a question for the neurologist.
- **Honest demo data.** I don't have patient data, so the demo uses clearly labelled simulated people generated by the same model. It shows the method works; it isn't evidence of clinical accuracy.

## Accomplishments that we're proud of
- A complete loop from measurement to model to report. A fit, including 40 bootstrap refits, takes under half a second.
- Recovery tests against known truth, plus a negative-control test, built into the test suite.
- Every number comes with a range, and the app can say "not enough data" or "no clear effect yet".
- Safety by design: no dose suggestions anywhere, questions for the neurologist instead, and data that stays on the device.

## What I learned
- How levodopa's short half-life and the effect-compartment lag combine to produce wearing-off, and why fluctuating patients have steeper, faster responses.
- Practical model fitting: identifiability, priors as regularisation, multi-start optimisation, bootstrap intervals and model comparison with BIC.
- How the BRAIN test is scored, and how much care goes into a "simple" timing task (key auto-repeat, dwell time, misses).
- That communicating uncertainty to patients is as much design work as maths.

## What's next
- A pilot with people with Parkinson's, comparing TapCurve's curves with clinician ratings and with patients' own ON/OFF diaries.
- Meal logging, since protein and gastric emptying change levodopa absorption.
- Support for extended-release formulations and adjunct medicines with their own PK.
- Optional sharing of the printable report with a clinician.

## Real-world applications
- People with Parkinson's and their care partners preparing for a neurology appointment, with an objective picture of how each dose behaves across the day.
- Neurologists who want home data between visits without a wearable device.
- Researchers who need a low-cost, repeatable at-home measure of medication response.

TapCurve is an educational prototype, not a medical device. It does not give medical advice, and the demo people are simulated.

# References
1. Noyce AJ, Nagy A, Acharya S, Hadavi S, Bestwick JP, Fearnley J, Lees AJ, Giovannoni G. Bradykinesia-Akinesia Incoordination Test: validating an online keyboard test of upper limb function. PLoS One. 2014;9(4):e96260. https://pmc.ncbi.nlm.nih.gov/articles/PMC4004565
2. Broeder S, Roussos G, De Vleeschhauwer J, D'Cruz N, Orban de Xivry JJ, Nieuwboer A. A smartphone-based tapping task as a marker of medication response in Parkinson's disease: a proof of concept study. J Neural Transm. 2023. https://pmc.ncbi.nlm.nih.gov/articles/PMC10237522
3. Holford N, Nutt JG. Disease progression, drug action and Parkinson's disease: why time cannot be ignored. Eur J Clin Pharmacol. 2008;64(2):207–216. https://pmc.ncbi.nlm.nih.gov/articles/PMC3390311
4. Mittur A, Gupta S, Modi NB. Pharmacokinetics of Rytary, an extended-release capsule formulation of carbidopa–levodopa. Clin Pharmacokinet. 2017;56(9):999–1014. https://pmc.ncbi.nlm.nih.gov/articles/PMC5563351

No patient data is used. The demo diaries are simulated.

# Built with
Next.js, React, TypeScript, Tailwind CSS, Node.js, SVG, Vitest, Playwright, GitHub Pages

# Links
- GitHub: https://github.com/boandme/tapcurve
- Website: https://boandme.github.io/tapcurve/
