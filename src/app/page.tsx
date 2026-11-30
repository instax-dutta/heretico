import type { Metadata } from "next";
import { ArrowRight } from "@phosphor-icons/react/ssr";
import { FeaturedModel } from "@/components/FeaturedModel";
import { Glossary } from "@/components/Glossary";
import { QuickPaths } from "@/components/QuickPaths";
import { RecipeTable } from "@/components/RecipeTable";
import { SearchForm } from "@/components/SearchForm";
import { MetricLegend, Stat } from "@/components/ui";
import { getSnapshot, getTopRows } from "@/lib/dataset";
import { familyHref, formatCompact, formatDate, formatScore } from "@/lib/format";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const snapshot = getSnapshot();
  const top = getTopRows(10);
  const featured = top.find((row) => row.recipe.verification === "verified") ?? null;

  // A "family" of one model is not a family: it is a model whose name the
  // classifier could not place. Showing those next to Qwen and Llama makes the
  // browse grid noise, so they live on the families page instead.
  const families = [...snapshot.families]
    .filter((family) => family.originCount >= 2)
    .sort((a, b) => b.originCount - a.originCount || a.label.localeCompare(b.label))
    .slice(0, 12);
  const smallFamilies = snapshot.families.filter((family) => family.originCount < 2).length;

  const originFamily = new Map(snapshot.origins.map((origin) => [origin.id, origin.familySlug]));
  const measuredByFamily = new Map<string, number>();
  for (const recipe of snapshot.recipes) {
    const slug = originFamily.get(recipe.originId);
    if (slug) measuredByFamily.set(slug, (measuredByFamily.get(slug) ?? 0) + 1);
  }
  const scoreByRecipe = new Map(snapshot.recipes.map((recipe) => [recipe.id, recipe.score]));

  return (
    <div className="home">
      <section className={featured ? "hero" : "hero hero--single"} aria-labelledby="home-title">
        <div className="hero__copy">
          <h1 className="hero__title" id="home-title">
            Find the cleanest Heretic version of any open-weight model.
          </h1>
          <p className="hero__lede">
            Search the original model name. We group every conversion we discover, show the
            strongest evidence, and explain what the numbers mean.
          </p>
          <p className="hero__definition">
            Heretic is a tool that removes a model’s refusal behavior; abliteration is the name for
            that weight-changing process.
          </p>
          <div className="hero__search">
            <SearchForm id="home-model-search" submitLabel="Search models" />
          </div>
          <p className="hero__helper" id="home-search-help">
            Use the base model name, not “uncensored” or “Heretic”. For example, search Qwen3-4B.
          </p>
          <div className="hero__actions">
            <a
              className="button-primary"
              href="/methodology/#plain-language"
              aria-label="New here? Read the plain-language guide"
            >
              New here?
              <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </a>
            <a className="hero__secondary" href="/methodology/">
              How ranking works
              <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </a>
          </div>
        </div>
        {featured ? <FeaturedModel row={featured} /> : null}
      </section>

      <section className="data-strip" aria-label="Directory summary">
        <Stat label="Canonical models" value={formatCompact(snapshot.totals.origins)} hint="original models grouped" />
        <Stat
          label="Measured conversions"
          value={formatCompact(snapshot.totals.recipes)}
          hint={`${formatCompact(snapshot.totals.rankedRecipes)} ranked`}
        />
        <Stat
          label="Verified repositories"
          value={formatCompact(snapshot.totals.verifiedRepos)}
          hint={`${formatCompact(snapshot.totals.repos)} discovered`}
        />
        <Stat
          label="Last refreshed"
          value={<time dateTime={snapshot.updatedAt}>{formatDate(snapshot.updatedAt)}</time>}
        />
      </section>

      <QuickPaths />

      <section aria-labelledby="cleanest-title">
        <div className="section-heading">
          <div>
            <h2 id="cleanest-title">Cleanest conversions</h2>
            <p>
              Highest-scoring verified conversions across all model families. Compare like with
              like using size and family filters.
            </p>
          </div>
          <a href="/leaderboard/">Open leaderboard</a>
        </div>
        <div className="table-shell">
          <RecipeTable rows={top} compact />
          <MetricLegend />
        </div>
      </section>

      <section aria-labelledby="families-title">
        <div className="section-heading">
          <div>
            <h2 id="families-title">Browse by model family</h2>
            <p>
              Families group generations of the same model line. Pick one to compare every base
              model and its best conversion.
            </p>
          </div>
          <a href="/families/">All families</a>
        </div>
        <div className="family-grid">
          {families.map((family) => {
            const topReportedScore = family.bestRecipeId
              ? scoreByRecipe.get(family.bestRecipeId) ?? null
              : null;
            return (
              <a className="family-tile" href={familyHref(family.slug)} key={family.slug}>
                <strong>{family.label}</strong>
                <span>{family.originCount} models</span>
                <span>{measuredByFamily.get(family.slug) ?? 0} measured conversions</span>
                <span className="family-tile__score">
                  Top reported score <b>{formatScore(topReportedScore, 2)}</b>
                </span>
              </a>
            );
          })}
        </div>
        {smallFamilies > 0 ? (
          <p className="family-note">
            {smallFamilies} more groups hold a single model each. They are on the{" "}
            <a href="/families/">families page</a>.
          </p>
        ) : null}
      </section>

      <section className="trust-section" aria-labelledby="trust-title">
        <div className="trust-section__copy">
          <h2 id="trust-title">What these numbers can and cannot say</h2>
          <p>
            Every metric is self-reported by the publisher. We never re-run an evaluation.
            Verification means the repository ships real weights and reports a physically
            plausible KL value; it does not prove the number is true.
          </p>
          <a className="button-secondary" href="/methodology/">
            Read the full methodology
            <ArrowRight size={15} weight="bold" aria-hidden="true" />
          </a>
        </div>
        <Glossary title="Plain-language glossary" />
      </section>
    </div>
  );
}
