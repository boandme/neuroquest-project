import Link from "next/link";
import { HeroChart } from "@/components/HeroChart";

export default function Home() {
  return (
    <>
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-12 lg:items-start lg:gap-12 lg:py-16">
          <div className="lg:col-span-5">
            <h1 className="text-4xl font-bold leading-tight sm:text-5xl">How long does each levodopa dose last for you?</h1>
            <p className="mt-4 text-lg text-muted">
              For people with Parkinson&apos;s who feel a dose wearing off before the next one. Take a 30-second tapping test a few times a day
              and log your doses. TapCurve turns them into your own response curve and an ON/OFF diary you can print for your neurologist.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href="/test" className="btn btn-primary text-lg">Take the tap test</Link>
              <Link href="/demo" className="font-semibold text-brand underline underline-offset-4 hover:decoration-2">See a simulated week</Link>
            </div>
            <p className="mt-4 text-muted">No account. Your diary stays in this browser.</p>
          </div>
          <div className="lg:col-span-7"><HeroChart /></div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12">
        <h2 className="text-3xl font-bold">The gap between clinic visits</h2>
        <p className="mt-3 text-lg text-muted">
          Decisions about dose timing usually rest on memory and a short clinic exam, which may not reflect the rest of the day. Tapping speed is a
          measurable window into how a dose is working, and it can be tested at home.
        </p>
        <table className="mt-6 w-full text-left [&_td]:[overflow-wrap:anywhere]">
          <caption className="sr-only">Evidence for home tapping tests</caption>
          <thead className="border-b-2 border-ink">
            <tr><th scope="col" className="py-2 pr-4 font-semibold">Finding</th><th scope="col" className="py-2 font-semibold">Source</th></tr>
          </thead>
          <tbody className="align-top">
            <tr className="border-b border-line">
              <td className="py-3 pr-4">The BRAIN keyboard tapping score tracks UPDRS motor scores in Parkinson&apos;s (<span className="tabular">r = −0.53</span>); repeat tests in controls varied by 6%.</td>
              <td className="py-3 text-muted">Noyce et al., PLoS One 2014</td>
            </tr>
            <tr className="border-b border-line">
              <td className="py-3 pr-4">Unsupervised smartphone tapping at home was slower and smaller OFF medication than ON (<span className="tabular">p &lt; 0.0005</span>), with good to excellent test-retest reliability.</td>
              <td className="py-3 text-muted">Broeder et al., J Neural Transm 2023</td>
            </tr>
            <tr className="border-b border-line">
              <td className="py-3 pr-4">Tapping rate is the outcome used in pharmacokinetic-pharmacodynamic models of levodopa&apos;s effect over time.</td>
              <td className="py-3 text-muted">Holford &amp; Nutt, Eur J Clin Pharmacol 2008</td>
            </tr>
            <tr>
              <td className="py-3 pr-4">Home diaries in half-hour periods, with OFF time per day as the outcome, are how wearing-off is measured in studies.</td>
              <td className="py-3 text-muted">Hauser et al., Clin Neuropharmacol 2000</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section className="border-y border-line bg-paper">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-3xl font-bold">A few days of tests, one page for the visit</h2>
          <ol className="mt-6 grid grid-cols-1 gap-0 sm:grid-cols-2 lg:grid-cols-4" aria-label="From tests to a visit summary">
            {[
              ["Day 1 to 3", "Tap", "Alternate two big targets with one finger for 30 seconds, 4 to 6 times a day: before your first dose, then at different times between doses."],
              ["Each dose", "Log", "Record the time of each levodopa dose. After every test TapCurve tells you if the dose before it is missing."],
              ["After 8 tests", "Read", "A pharmacokinetic-pharmacodynamic model is fitted to your tests, with an 80% range on every number and a check that the dose effect is real."],
              ["Before the visit", "Print", "One page: your timings, an ON/OFF diary of your days, and questions for your neurologist."],
            ].map(([when, t, d]) => (
              <li key={t} className="relative border-t-4 border-ink py-4 pr-6">
                <span aria-hidden="true" className="absolute -top-[11px] left-0 h-4 w-4 bg-ink" />
                <p className="clock text-sm text-muted">{when}</p>
                <h3 className="mt-1 text-xl font-bold">{t}</h3>
                <p className="mt-1 text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-12">
        <h2 className="text-3xl font-bold">Honest about uncertainty</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-lg">
          <li>It says &quot;no clear dose effect yet&quot; when the tests can&apos;t support a curve.</li>
          <li>Every summary comes with an 80% range, and the app suggests the most informative time for your next test.</li>
          <li>It never recommends a dose or a schedule. It gives you questions to take to your neurologist.</li>
        </ul>
        <Link href="/method" className="btn btn-ghost mt-6">Read the method</Link>
      </section>
    </>
  );
}
