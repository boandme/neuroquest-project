import type { Metadata } from "next";

export const metadata: Metadata = { title: "Method · TapCurve" };

function Eq({ children }: { children: React.ReactNode }) {
  return <p className="my-3 overflow-x-auto bg-paper border-l-4 border-ink px-4 py-3 font-mono text-sm">{children}</p>;
}

export default function Method() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 leading-relaxed">
      <h1 className="text-3xl font-bold sm:text-4xl">From taps and dose times to a response curve</h1>

      <h2 className="mt-12 border-t-2 border-ink pt-3 text-2xl font-bold">1. The measurement</h2>
      <p className="mt-2">
        The tap test follows the BRAIN test: alternate two targets (the S and ; keys, or two on-screen circles) with one index finger
        for 30 seconds. TapCurve reports the kinesia score (correct alternating taps), akinesia time (mean dwell per tap), rhythm
        (variance of inter-tap intervals) and an accuracy score weighted like BRAIN&apos;s dysmetria score (1 for a correct target, 2 for
        a repeated target, 3 for a miss). In the validation study the kinesia score correlated with UPDRS motor scores (r = −0.53)
        and varied by 6.0% between repeat tests in controls (Noyce et al. 2014). The curve is fitted to the kinesia score.
      </p>

      <h2 className="mt-12 border-t-2 border-ink pt-3 text-2xl font-bold">2. Pharmacokinetics (fixed)</h2>
      <p className="mt-2">
        Each dose is absorbed and eliminated from one compartment. In relative units, one usual dose gives:
      </p>
      <Eq>C(t) = D · ka/(ka − ke) · (e^(−ke·t) − e^(−ka·t)),  ke = ln2 / 1.5 h,  ka = ln2 / 0.25 h</Eq>
      <p>
        The 1.5-hour elimination half-life matches immediate-release carbidopa-levodopa in people with Parkinson&apos;s (1.5 ± 0.2–0.4 h),
        and the resulting peak at about 45 minutes lies within the reported median times to peak of 0.5–1.3 h (Mittur et al. 2017,
        Table 2). These are held fixed: a few home tests can&apos;t estimate plasma kinetics. Doses add by superposition.
      </p>

      <h2 className="mt-12 border-t-2 border-ink pt-3 text-2xl font-bold">3. Pharmacodynamics (fitted)</h2>
      <p className="mt-2">
        Levodopa&apos;s motor effect lags plasma levels. This is modelled with an effect compartment that equilibrates with plasma with
        half-time T<sub>eq</sub>, and a sigmoid E<sub>max</sub> link, the structure used for levodopa and tapping rate (Holford &amp; Nutt 2008):
      </p>
      <Eq>dCe/dt = (ln2/Teq) · (C − Ce)</Eq>
      <Eq>taps(t) = E0 + trend · days + Emax · Ce^h / (EC50^h + Ce^h)</Eq>
      <p>
        The trend term absorbs the practice effect: home tapping frequency rose over the first three days before levelling off in Broeder
        et al. (2023). Six parameters are estimated by maximum a posteriori fitting (Nelder–Mead simplex, several starts), with weak
        log-normal priors on T<sub>eq</sub> (median 0.8 h), h (median 3) and EC50 relative to one dose&apos;s peak. These are centred
        inside the ranges in Holford &amp; Nutt&apos;s Table 1, where fluctuating patients had T<sub>eq</sub> of roughly half an hour and
        stable patients hours.
      </p>

      <h2 className="mt-12 border-t-2 border-ink pt-3 text-2xl font-bold">4. What gets reported</h2>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        <li>
          <strong>ON threshold</strong>: half of the largest drug benefit in the window. <strong>Switches on</strong> is the time from a
          dose until the benefit crosses it; <strong>lasts</strong> is how long it stays above; <strong>below threshold before next
          dose</strong> is the time from dropping below until the next dose (intervals over 8 hours, such as overnight, are skipped).
        </li>
        <li>
          <strong>Uncertainty</strong>: a residual bootstrap. Residuals are resampled onto the fitted curve, the model is refitted 40
          times, and the 10th–90th percentiles are shown. When the refits all fall to one side of the main fit, the range is
          widened to include the main estimate, so a range never leaves out the number printed above it.
        </li>
        <li>
          <strong>Is there a dose effect at all?</strong> The fit is compared with a model with no drug effect (baseline plus trend) by
          BIC. Below ΔBIC = 2 the page says there is no clear dose effect yet.
        </li>
        <li>
          <strong>Most useful next test</strong>: the time of day, near a dose, where the bootstrap band is widest.
        </li>
        <li>
          <strong>ON/OFF diary</strong>: the fitted curve read in the half-hour periods of the Parkinson&apos;s home diary (Hauser et al., 2000). A
          period is ON when the curve at its midpoint is at or above the ON threshold. Waking hours are not logged, so each day runs from one hour
          before its first dose to four hours after its last; hours OFF per day are averaged over complete days. Unlike the paper diary it says
          nothing about dyskinesia, and it is modelled from tapping, not reported by the person.
        </li>
        <li>
          <strong>What the curve says about the brain</strong>: the fitted effect-site half-time placed next to the two groups in Holford
          &amp; Nutt&apos;s Table 1 (row [24]): patients with motor fluctuations 0.48 ± 0.35 h, stable responders 2.72 ± 1.17 h. The label
          says which group mean it is closer to on a log scale, or &ldquo;between&rdquo; near the midpoint.
        </li>
      </ul>

      <h2 className="mt-12 border-t-2 border-ink pt-3 text-2xl font-bold">5. Validation</h2>
      <p className="mt-2">The automated tests check, among other things, that:</p>
      <ul className="mt-3 list-disc space-y-1.5 pl-6">
        <li>the closed-form effect-site solution matches numerical integration of the differential equation;</li>
        <li>the plasma curve peaks under an hour and halves every 1.5 h;</li>
        <li>for simulated people, the fit detects the dose effect, tells a wearing-off responder from a smooth one, and recovers the true
          duration and pre-dose gap within 25 minutes;</li>
        <li>tapping unrelated to dose times is not reported as a dose effect, and fewer than 8 tests are refused.</li>
      </ul>

      <h2 className="mt-12 border-t-2 border-ink pt-3 text-2xl font-bold">6. Limits</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-6">
        <li>Population pharmacokinetics; meals, protein and gastric emptying change absorption and are not modelled.</li>
        <li>Tapping reflects bradykinesia in one hand. It doesn&apos;t measure tremor, dyskinesia, gait or non-motor symptoms.</li>
        <li>The simulated people are generated by the same model, so they show the method working, not clinical accuracy. A clinical
          study comparing curves with clinician ratings would be the next step.</li>
        <li>It is not a medical device and makes no treatment recommendations.</li>
      </ul>

      <h2 className="mt-12 border-t-2 border-ink pt-3 text-2xl font-bold">References</h2>
      <ol className="mt-3 list-decimal space-y-2 pl-6 text-sm">
        <li>Noyce AJ, Nagy A, Acharya S, et al. Bradykinesia-Akinesia Incoordination Test: validating an online keyboard test of upper limb function. <i>PLoS One</i> 2014;9(4):e96260. <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4004565">PMC4004565</a></li>
        <li>Broeder S, Roussos G, De Vleeschhauwer J, et al. A smartphone-based tapping task as a marker of medication response in Parkinson&apos;s disease: a proof of concept study. <i>J Neural Transm</i> 2023. <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10237522">PMC10237522</a></li>
        <li>Holford N, Nutt JG. Disease progression, drug action and Parkinson&apos;s disease: why time cannot be ignored. <i>Eur J Clin Pharmacol</i> 2008;64(2):207–216. <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3390311">PMC3390311</a></li>
        <li>Mittur A, Gupta S, Modi NB. Pharmacokinetics of Rytary, an extended-release capsule formulation of carbidopa–levodopa. <i>Clin Pharmacokinet</i> 2017;56(9):999–1014. <a className="text-brand underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5563351">PMC5563351</a></li>
              <li>Hauser RA, Friedlander J, Zesiewicz TA, et al. A home diary to assess functional status in patients with Parkinson&apos;s disease with motor fluctuations and dyskinesia. <i>Clin Neuropharmacol</i> 2000;23(2):75-81. <a className="text-brand underline" href="https://pubmed.ncbi.nlm.nih.gov/10803796/">PubMed 10803796</a></li>
      </ol>
    </article>
  );
}
