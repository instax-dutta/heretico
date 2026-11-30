import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/PageIntro";
import { FamilyModels } from "@/components/ModelExplorer";
import { RecipeTable } from "@/components/RecipeTable";
import { Breadcrumbs, MetricLegend, Stat } from "@/components/ui";
import { getFamily, getFamilyOrigins, getLeaderboardRows, getSnapshot } from "@/lib/dataset";
import { familyHref, formatCompact, formatParams, originHref } from "@/lib/format";
import { compareLeaderboardRows, type LeaderboardRow } from "@/lib/query";

export const dynamicParams = false;

export function generateStaticParams(): { slug: string }[] {
  return getSnapshot().families.map((family) => ({ slug: family.slug }));
}

export async function generateMetadata({ params }: PageProps<"/families/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const family = getFamily(slug);
  if (!family) return {};
  return {
    title: `${family.label} Heretic models`,
    description: `Heretic (abliterated) conversions of ${family.label} models, ranked by KL divergence and refusal rate across ${family.originCount} base models.`,
    alternates: { canonical: familyHref(slug) },
  };
}

export default async function FamilyPage({ params }: PageProps<"/families/[slug]">) {
  const { slug } = await params;
  const family = getFamily(slug);
  if (!family) notFound();

  const origins = getFamilyOrigins(slug);
  const rows = getLeaderboardRows()
    .filter((row) => row.origin.familySlug === slug && row.recipe.bestPick)
    .sort((a, b) => compareLeaderboardRows(a, b));
  const ranked: LeaderboardRow[] = rows.map((row, index) => ({ ...row, rank: index + 1 }));
  const hasMeasurements = origins.some((origin) => origin.recipeCount > 0);
  const unmeasured = origins.filter((origin) => origin.recipeCount === 0);

  return (
    <div className="detail-page">
      <Breadcrumbs items={[{ label: "Families", href: "/families/" }, { label: family.label }]} />
      <PageIntro
        title={family.label}
        description="Compare every base model in this family and its best published Heretic conversion."
      >
        <div className="detail-summary">
          <Stat label="Models" value={origins.length} />
          <Stat label="Measured conversions" value={family.rankedRecipeCount} />
          <Stat label="Downloads" value={formatCompact(family.downloadsAllTime)} hint="all time" />
        </div>
      </PageIntro>

      <section className="detail-section" aria-labelledby="family-best-title">
        <div className="section-heading">
          <div>
            <h2 id="family-best-title">Best conversion per model</h2>
            <p>One row per base model. The full list of attempts is on each model page.</p>
          </div>
        </div>
        <div className="table-shell">
          <RecipeTable
            rows={ranked}
            emptyLabel={
              hasMeasurements
                ? "Measurements exist, but no conversion has enough provenance for a verified best recommendation."
                : "No model in this family has both published KL and refusal numbers."
            }
          />
          <MetricLegend />
        </div>
      </section>

      <section className="detail-section" aria-labelledby="family-models-title">
        <div className="section-heading">
          <div>
            <h2 id="family-models-title">All models in this family</h2>
            <p>Open a model to inspect every measured version and downloadable artifact.</p>
          </div>
        </div>
        <FamilyModels
          measured={origins
            .filter((origin) => origin.recipeCount > 0)
            .map((origin) => ({
              id: origin.id,
              displayName: origin.displayName,
              owner: origin.owner,
              paramsB: origin.paramsB,
              paramsActiveB: origin.paramsActiveB,
              moe: origin.moe,
            }))}
        />
        {unmeasured.length > 0 ? (
          <details className="panel unmeasured-panel">
            <summary>Unmeasured models ({unmeasured.length})</summary>
            <p>
              These models have conversions, but their publishers did not report both KL and
              refusal numbers.
            </p>
            <ol className="model-directory" aria-label="Unmeasured models in this family">
              {unmeasured.map((origin) => (
                <li key={origin.id}>
                  <a href={originHref(origin.id)}>
                    <div>
                      <strong>{origin.displayName}</strong>
                      <span className="model-directory__id">{origin.id}</span>
                    </div>
                    <span className="model-directory__params">
                      {formatParams(origin.paramsB, origin.paramsActiveB, origin.moe)}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </details>
        ) : null}
      </section>

      <a className="page-header__link" href="/methodology/">
        How ranking works
      </a>
    </div>
  );
}
