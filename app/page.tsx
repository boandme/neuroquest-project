import Link from "next/link";
import { HeroChart } from "@/components/HeroChart";

export default function Home() {
  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 lg:grid-cols-2 lg:items-center lg:py-16">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-coral">For people with Parkinson&apos;s on levodopa</p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              How long does each dose <span className="text-brand">really</span> last?
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted">
              Take a 30-second tapping test a few times a day and log your doses. TapCurve fits your own levodopa response curve and
              shows when each dose switches on, how long it lasts, and how long you spend below threshold before the next dose.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/test" className="btn btn-primary !px-5 !py-3 text-base">Try the tap test</Link>
              <Link href="/demo" className="btn btn-ghost !px-5 !py-3 text-base">See a simulated week</Link>
            </div>
            <p className="mt-4 text-sm text-muted">No account. Your diary stays in your browser.</p>
          </div>
          <HeroChart />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-2xl font-semibold tracking-tight">The gap between clinic visits</h2>
        <p className="mt-3 max-w-3xl text-muted">
          As Parkinson&apos;s progresses, many people find that a dose wears off before the next one is due. Decisions about dose timing
          usually rest on memory and a short clinic exam, which may not reflect the rest of the day. Tapping speed is a measurable
          window into how a dose is working, and it can be tested at home.
        </p>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand tabular">r = −0.53</p>
            <figcaption className="mt-2 text-sm text-muted">
              Correlation between the BRAIN keyboard tapping score and UPDRS motor scores in Parkinson&apos;s. Repeat-test variation in
              controls was 6%. <span className="block mt-1 text-xs">Noyce et al., PLoS One 2014</span>
            </figcaption>
          </figure>
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand tabular">p &lt; 0.0005</p>
            <figcaption className="mt-2 text-sm text-muted">
              Unsupervised smartphone tapping at home was slower and smaller OFF medication than ON, with good-to-excellent test-retest
              reliability. <span className="block mt-1 text-xs">Broeder et al., J Neural Transm 2023</span>
            </figcaption>
          </figure>
          <figure className="card p-5">
            <p className="text-4xl font-semibold text-brand">taps/min</p>
            <figcaption className="mt-2 text-sm text-muted">
              Tapping rate is the outcome used in pharmacokinetic-pharmacodynamic models of levodopa&apos;s effect over time.{" "}
              <span className="block mt-1 text-xs">Holford &amp; Nutt, Eur J Clin Pharmacol 2008</span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-2xl font-semibold tracking-tight">How it works</h2>
          <ol className="mt-6 grid gap-5 md:grid-cols-3">
            {[
              ["1", "Tap", "Alternate two targets with one finger for 30 seconds, on a keyboard or touchscreen. You get the BRAIN-style kinesia, dwell, rhythm and accuracy scores."],
              ["2", "Log", "Record the time of each levodopa dose. Test before your first dose and at different times between doses for a few days."],
              ["3", "See your curve", "A PK/PD model with an effect compartment is fitted to your data, with bootstrap uncertainty and a check that the dose effect is real."],
            ].map(([n, t, d]) => (
              <li key={n} className="rounded-xl border border-line p-5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{n}</span>
                <h3 className="mt-3 font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="rounded-2xl bg-brand px-6 py-8 text-white sm:px-10">
          <h2 className="text-2xl font-semibold">Built to be honest about uncertainty</h2>
          <ul className="mt-3 max-w-3xl list-disc space-y-1.5 pl-5 text-white/90">
            <li>It says &quot;no clear dose effect yet&quot; when the tests can&apos;t support a curve.</li>
            <li>Every summary comes with an 80% range, and the app suggests the most informative time for your next test.</li>
            <li>It never recommends a dose or a schedule. It gives you questions to take to your neurologist.</li>
          </ul>
          <Link href="/method" className="btn mt-5 bg-white text-brand hover:bg-brand-soft">Read the method</Link>
        </div>
      </section>
    </>
  );
}
