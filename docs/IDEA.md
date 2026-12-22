# TapCurve: your own levodopa response curve from a 30-second tapping test

## Problem
Levodopa is the main treatment for Parkinson's disease, but as the disease progresses many people
notice that each dose wears off before the next one is due ("wearing-off"). Neurologists adjust dose
timing based on what patients remember about their day, plus the occasional clinic examination, which
is a single snapshot that may not reflect the person's day at home.

The response to each dose can be measured. In pharmacokinetic-pharmacodynamic (PK/PD) studies, finger
tapping rate (taps/min) is the outcome used to model levodopa's effect over time. People with
fluctuations have a shorter effect-site equilibration half-time and a steeper concentration-effect
relationship than stable patients (Holford & Nutt, Eur J Clin Pharmacol 2008,
[PMC3390311](https://pmc.ncbi.nlm.nih.gov/articles/PMC3390311), Table 1).

Tapping can be done at home. The BRAIN test (alternately tapping S and ; for 30 s) is a validated online
keyboard test. Its kinesia score correlates with UPDRS motor scores (r = -0.53), and in repeated testing
of controls its coefficient of variation is 6.0% (Noyce et al., PLoS One 2014,
[PMC4004565](https://pmc.ncbi.nlm.nih.gov/articles/PMC4004565)). A smartphone two-target tapping task
done unsupervised at home separated OFF from ON (p < 0.0005) and had good-to-excellent test-retest
reliability during ON. Tap frequency also rose over the first three days (a learning effect) before
plateauing (Broeder et al., J Neural Transm 2023,
[PMC10237522](https://pmc.ncbi.nlm.nih.gov/articles/PMC10237522)).

Existing apps either log doses and self-rated ON/OFF (Parki, Neptune Care, MyTherapy) or run a tap
test. None fits a personal dose-response model that answers "how long does each of my doses actually
last, and when does it run out?"

## Who it helps
People with Parkinson's disease on levodopa (and their care partners) who suspect wearing-off, and
the neurologists they see. It gives them a printable, objective one-page summary to discuss together.

## Solution
A web app with three parts:
1. **Tap test**: a BRAIN-style 30-second alternating two-target test, on keyboard (S / ;) or touch.
   It reports kinesia score (taps/30 s), akinesia time (mean key dwell), incoordination (inter-tap
   interval variance) and accuracy, with the hand recorded.
2. **Dose log**: times of each levodopa dose (relative amount only, as written by the prescriber;
   the app never suggests doses).
3. **My curve**: a server API fits a personal PK/PD model to the person's tests and doses.
   - PK: one-compartment model with first-order absorption, population values fixed, so the
     amount in the body after any dose schedule is known in relative units.
   - PD: effect compartment (k_e0) plus sigmoid Emax:
     taps = E0 + trend·day + Emax · Ce^h / (EC50^h + Ce^h). The trend term absorbs the learning effect.
   - Fitting: maximum a posteriori (weakly informative priors from Holford & Nutt's table ranges)
     by Nelder-Mead, residual bootstrap for uncertainty, and a check against a no-drug-effect model
     (ΔBIC), so it can say "no dose effect detectable yet".
   - Outputs: onset, peak and duration of benefit per dose, how long before the next dose the effect
     falls below half, and a "best time to test next" suggestion where the curve is least certain.
   - Printable report for the neurologist with "questions to ask", never advice to change doses.
4. **Demo patients**: simulated people (stable vs fluctuating) with parameters inside published ranges,
   clearly labelled as simulated, so judges can see the whole flow in one click. Tests check that the
   fitter recovers the known parameters from simulated noisy data.

Everything a person enters stays in their browser (localStorage). The API is stateless.

## Novelty (uniqueness check)
Searches: "Parkinson's finger tapping app levodopa dose timing wearing-off personal pharmacodynamic
model", "levodopa wearing-off tracker app github tapping test dose log", "seizure forecasting devpost
hackathon". I found tap-test apps, dose and symptom diaries, research ON/OFF classifiers, and a
single-patient self-tracking case report (JPD 2018). I found no tool that fits an individual levodopa
PK/PD curve from home tapping and dose times.

## Ideas considered
1. TapCurve: personal levodopa response curve from tapping + dose log (chosen)
2. Seizure diary multiday-cycle forecaster (Seer app already does this)
3. Migraine trigger n-of-1 case-crossover analyser (N1-Headache exists)
4. Demyelination / Uhthoff conduction simulator for MS education
5. Spiral-drawing tremor frequency analyser (many existing apps/projects)
6. Visual field self-check for hemianopia
7. Concussion return-to-learn planner
8. Interactive Hodgkin-Huxley lab with toxins and drugs

## Scoring (NeuroQuest weights; 0-10)
| Idea | Scientific accuracy 30% | Innovation 25% | Impact 20% | Execution 15% | Presentation 10% | Weighted |
|---|---|---|---|---|---|---|
| TapCurve | 9 | 9 | 8 | 8 | 8 | **8.55** |
| Seizure cycles | 8 | 6 | 8 | 8 | 7 | 7.40 |
| Demyelination sim | 9 | 6 | 5 | 8 | 8 | 7.20 |
| Migraine n-of-1 | 7 | 6 | 7 | 8 | 7 | 6.90 |

## Critique and refinement
**Round 1. "A judge without Parkinson's can't see it work."** Added demo patients simulated from
published parameter ranges, plus a live tap test the judge can take, which is analysed by the same
pipeline. The fitter is validated on simulated data with known truth.

**Round 2. "Tapping is noisy: learning effects, fatigue, hand differences."** The model includes a
per-day trend (learning effect reported by Broeder 2023), fits one hand at a time, shows residuals, and
refuses to summarise until there are enough tests spread around doses.

**Round 3. "PK/PD parameters aren't identifiable from a few home tests, and this could tempt people
to change doses."** PK is fixed at population values. Only a few PD parameters are estimated with
priors, and summaries are reported with bootstrap intervals. The app suggests the most informative
next test time. It never recommends a dose or timing change: the report frames findings as questions
for the neurologist, with a clear "educational prototype, not a medical device" notice.

## Final scope
- Next.js + TypeScript + Tailwind. Pages: `/` landing, `/test` tap test, `/diary` doses + tests,
  `/curve` fitted response + report, `/demo` simulated patients, `/method`.
- `lib/pk.ts` (dosing superposition, effect compartment), `lib/fit.ts` (MAP Nelder-Mead, bootstrap,
  BIC), `lib/tap.ts` (BRAIN-style scores), `lib/simulate.ts`.
- API: `POST /api/fit`, `POST /api/score`.
