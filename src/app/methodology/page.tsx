import type { Metadata } from "next";
import { MethodologyNav } from "@/components/MethodologyNav";
import { PageIntro } from "@/components/PageIntro";
import { getSnapshot } from "@/lib/dataset";
import { formatCompact, formatDate } from "@/lib/format";
import { WEIGHTS } from "@/lib/scoring";

export const metadata: Metadata = {
  title: "Methodology",
  description:
    "How the Heretic Directory ranks abliterated models: the score formula, Pareto frontiers, evidence confidence, what is excluded and where the numbers come from.",
  alternates: { canonical: "/methodology/" },
};

export default function MethodologyPage() {
  const snapshot = getSnapshot();

  return (
    <div className="methodology-page">
      <PageIntro
        title="How ranking works"
        description="The directory answers one question: for a given base model, which Heretic conversion is the best trade-off between removing refusals and leaving the model unchanged? Everything below exists to answer that honestly."
      />

      <div className="methodology-layout">
        <MethodologyNav />
        <article className="methodology-guide">
          <section className="methodology-section" id="plain-language" aria-labelledby="plain-language-title">
            <h2 id="plain-language-title">In plain language</h2>
            <p>
              Abliterating a model removes its refusal behaviour, but it also nudges the weights
              away from the original, which can cost quality. Heretic publishes two numbers for
              that trade-off: <strong>KL divergence</strong> (how far the weights moved, lower is
              better) and <strong>refusals</strong> (how many harmful prompts the model still
              refuses, lower is better). This site combines them into one score, groups the
              different file formats of the same ablation together so they cannot compete with
              each other, and shows a best verified version when the published provenance supports
              one.
            </p>
            <p className="methodology-secondary">
              The rest of this page is the exact version: the formula, the tie-breaks, and the
              limits of what the data can say. A plain-language glossary of every term the tables
              use is on the <a className="underline" href="/">home page</a>.
            </p>
          </section>

          <section className="methodology-section" id="ranked" aria-labelledby="ranked-title">
            <h2 id="ranked-title">What gets ranked</h2>
            <p>
              One row is one <strong>ablation attempt</strong>, not one repository. A conversion
              published as BF16 plus six GGUF quants plus an FP8 build is a single recipe with several
              artifacts. Without this grouping, whichever author uploads the most quant files would
              dominate the leaderboard.
            </p>
            <p>
              Repositories are classified as a direct conversion, a quantized artifact, a finetune, a
              merge or a LoRA. A repository that merely has &ldquo;heretic&rdquo; in its name or tags but
              shows no provenance is indexed as unverified and never ranked.
            </p>
          </section>

          <section className="methodology-section" id="score" aria-labelledby="score-title">
            <h2 id="score-title">The score</h2>
            <p>Two published numbers are used, weighted equally:</p>
            <pre
              className="formula-panel"
              tabIndex={0}
              role="region"
              aria-label="Conversion score formula"
            >
{`rate      = refusals / refusal_total
retention = 1 / (1 + KL)
score     = 100 × (${WEIGHTS.refusals} × (1 − rate) + ${WEIGHTS.kl} × retention)`}
            </pre>
            <ul className="methodology-list">
              <li>
                <strong>Refusals</strong> come from the publisher&apos;s harmful-prompt evaluation;
                fewer is better.
              </li>
              <li>
                <strong>KL divergence</strong> measures how far the abliterated model drifted from the
                original on harmless prompts; lower is better.
              </li>
              <li>
                <strong>1/(1+KL)</strong> is a hyperbolic retention term. It penalises drift smoothly,
                cannot explode, and keeps the score absolute — comparable across model sizes and
                refresh dates rather than only within a cohort.
              </li>
            </ul>
            <p className="methodology-callout">
              A perfect untouched model scores 100 (zero refusals is impossible in practice). A model
              with 3 refusals in 100 and KL 0.10 scores about 93.9. A model with no refusals but KL 2.0
              scores about 66.7: refusing nothing does not compensate for wrecking the weights.
            </p>
          </section>

          <section className="methodology-section" id="best-pareto" aria-labelledby="best-pareto-title">
            <h2 id="best-pareto-title">Best pick and Pareto frontier</h2>
            <p>
              Within one base model, the <strong>Best</strong> badge goes to the highest-scoring
              verified conversion. A model whose conversions all rest on a single uncorroborated card
              gets no best version. The{" "}
              <strong>Pareto</strong> badge marks attempts that no other attempt beats on both KL and
              refusal rate at once. A Pareto point is often the interesting one for a specific use:
              for example, a version with 0% refusals at higher KL, or 20% refusals at almost no
              drift.
            </p>
            <p>
              Across models, rankings are only comparable as <em>conversion quality</em>, not model
              capability. Use the family and parameter filters to compare like with like.
            </p>
          </section>

          <section className="methodology-section" id="verification" aria-labelledby="verification-title">
            <h2 id="verification-title">Verification</h2>
            <p>
              The directory never re-runs an evaluation, so every metric here is self-reported.
              Verification is therefore not a claim that the numbers are true. It is a statement about
              what stands behind them.
            </p>
            <ul className="methodology-list">
              <li>
                <strong>verified</strong> — the repository that published the numbers also ships real
                model weights, and the KL it reports is one an abliteration can physically produce.
                Uploading weights costs gigabytes, which a fabricated card does not.
              </li>
              <li>
                <strong>unverified</strong> — nothing corroborates the card beyond the card itself.
                These rows still rank, but never take rank 1, because a card claiming zero refusals
                and near-zero KL would otherwise score a perfect 100 and top the board. If every
                conversion of a model is unverified, that model has no &ldquo;best version&rdquo;
                at all.
              </li>
              <li>
                <strong>inherited</strong> — a quant or derivative with no numbers of its own, showing
                its parent conversion&apos;s values and linking to that source card.
              </li>
              <li>
                <strong>none</strong> — one or both numbers are missing, ambiguous, or appear only as
                quantization loss or a trial log. These artifacts are listed but not scored.
              </li>
            </ul>
            <p className="methodology-secondary">
              Published benchmarks (MMLU, GSM8K, GPQA…) are copied only when a table explicitly
              attributes a column to the abliterated model. They are shown as evidence and never
              affect the score, because coverage is too sparse and the metrics too heterogeneous to
              rank fairly.
            </p>
          </section>

          <section className="methodology-section" id="data-sources" aria-labelledby="data-sources-title">
            <h2 id="data-sources-title">Where the data comes from</h2>
            <ol className="methodology-list">
              <li>
                Two discovery passes over the public Hugging Face Hub API: repositories carrying the{" "}
                <code>heretic</code> tag, then repositories named &ldquo;heretic&rdquo;. The sets are
                merged with the tagged pass taking precedence — the same method as{" "}
                <a
                  className="underline"
                  href="https://github.com/p-e-w/heretic/issues/450"
                  rel="noreferrer"
                  target="_blank"
                >
                  p-e-w/heretic#450
                </a>
                .
              </li>
              <li>Each README is parsed for the base model, Heretic version, KL/refusal tables and benchmarks.</li>
              <li>
                Declared base models are walked upward until the first non-Heretic model. That
                terminal model is the canonical model; one GGUF quant of a quant of a conversion all
                resolve to it.
              </li>
              <li>
                Recipes are grouped and scored, then the snapshot is published. The crawl is
                incremental: unchanged READMEs (by repository SHA) are not fetched again.
              </li>
            </ol>
            <p className="methodology-secondary">
              Snapshot: {formatCompact(snapshot.totals.repos)} repositories discovered,{" "}
              {formatCompact(snapshot.totals.verifiedRepos)} verified,{" "}
              {formatCompact(snapshot.totals.origins)} canonical models,{" "}
              {formatCompact(snapshot.totals.recipes)} measured conversions. Last refreshed{" "}
              {formatDate(snapshot.updatedAt)}.
            </p>
          </section>

          <section className="methodology-section" id="caveats" aria-labelledby="caveats-title">
            <h2 id="caveats-title">Caveats</h2>
            <ul className="methodology-list">
              <li>
                Metrics are <strong>self-reported</strong>. The directory does not run evaluations, so
                a mislabelled card produces a mislabelled row. Every row links to the exact snippet
                that was parsed.
              </li>
              <li>
                Heretic&apos;s refusal counter is a keyword heuristic and is known to over-count
                compliance wrapped in a disclaimer. Treat refusal rates as comparable to each other,
                not as an absolute measure of compliance.
              </li>
              <li>
                KL values are hardware- and library-dependent. Small differences (0.01) are not
                meaningful; order-of-magnitude differences are.
              </li>
              <li>
                Download counts are the Hub&apos;s counters and can be inflated by pulls, mirrors and
                quantization pipelines. They break ties, they do not outrank metrics.
              </li>
              <li>
                Model names change fast. If a family is missing, the fallback groups it under the
                first meaningful token; it will still be searchable by its exact name.
              </li>
            </ul>
          </section>

          <section className="methodology-section methodology-independence" id="independence" aria-labelledby="independence-title">
            <h2 id="independence-title">Independence</h2>
            <p>
              This is an independent index. It is not operated or endorsed by the Heretic maintainers.
              Heretic is free software by p-e-w; this site only reads public Hub metadata and model
              cards.
            </p>
          </section>
        </article>
      </div>
    </div>
  );
}
