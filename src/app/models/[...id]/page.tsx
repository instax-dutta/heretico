import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaretRight } from "@phosphor-icons/react/ssr";
import { ArtifactList } from "@/components/ArtifactList";
import { EvidencePanel } from "@/components/EvidencePanel";
import { MetricTrace } from "@/components/MetricTrace";
import { PageIntro } from "@/components/PageIntro";
import { RecipeTable } from "@/components/RecipeTable";
import { Badge, Breadcrumbs, HubLink, MetricLegend, VerificationBadge } from "@/components/ui";
import {
  getFamily,
  getOrigin,
  getRecipesForOrigin,
  getReposForOrigin,
  getSnapshot,
  pathSegments,
} from "@/lib/dataset";
import {
  familyHref,
  formatCompact,
  formatParams,
  formatPercent,
  huggingFaceUrl,
  originHref,
} from "@/lib/format";
import type { LeaderboardRow } from "@/lib/query";
import { SITE_URL } from "@/lib/site";
import type { Origin, Recipe } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams(): { id: string[] }[] {
  // Lowercase: every published URL is lowercase and indexed, and Pages is
  // case-sensitive, so a mixed-case directory would be a duplicate page.
  return getSnapshot().origins.map((origin) => ({ id: pathSegments(origin.id) }));
}

export async function generateMetadata({
  params,
}: PageProps<"/models/[...id]">): Promise<Metadata> {
  const { id } = await params;
  const origin = getOrigin(id.join("/"));
  if (!origin) return {};
  const best = origin.bestScore !== null ? ` Best Heretic conversion scores ${origin.bestScore.toFixed(2)}/100.` : "";
  return {
    title: `${origin.displayName} Heretic versions`,
    description: `Every Heretic (abliterated) version of ${origin.id}, ranked by KL divergence and refusal rate.${best}`,
    alternates: { canonical: originHref(origin.id) },
  };
}

function toRows(recipes: Recipe[], origin: Origin): LeaderboardRow[] {
  return recipes.map((recipe, index) => ({
    recipe,
    origin,
    rank: recipe.score > 0 ? index + 1 : null,
    familyRank: null,
  }));
}

/**
 * The machine-readable answer to "which Heretic version of this model should I
 * use". Assistants cite this instead of scraping the prose, so the score, the
 * two source metrics and their provenance travel together.
 */
function datasetLd(origin: Origin, best: Recipe | null, updatedAt: string): string {
  const json = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `Heretic conversions of ${origin.id}`,
    description: `Abliterated (Heretic) versions of ${origin.id}, ranked by KL divergence from the original model and remaining refusal rate. Metrics are self-reported by each publisher and are never re-measured.`,
    url: `${SITE_URL}/models/${origin.id.toLowerCase()}/`,
    // An assistant citing this needs to know how old it is; without a date it
    // will present a ranking that refreshes daily as if it were permanent.
    dateModified: updatedAt,
    temporalCoverage: new Date(updatedAt).toISOString().slice(0, 10),
    creator: { "@type": "Organization", name: "Heretic Directory", url: SITE_URL },
    isAccessibleForFree: true,
    ...(best
      ? {
          variableMeasured: [
            { "@type": "PropertyValue", name: "score", value: best.score, maxValue: 100 },
            { "@type": "PropertyValue", name: "klDivergence", value: best.kl },
            { "@type": "PropertyValue", name: "refusals", value: best.refusals },
            { "@type": "PropertyValue", name: "refusalTotal", value: best.refusalTotal },
          ],
          distribution: {
            "@type": "DataDownload",
            encodingFormat: "text/html",
            contentUrl: huggingFaceUrl(best.bestRepoId),
          },
        }
      : {}),
  });
  // Embedded inside a <script> tag, so `<` must not be able to close it early.
  // Origin ids are already constrained to [A-Za-z0-9_.-], which makes this
  // unreachable today; escaping it means it stays unreachable if that ever
  // loosens.
  return json.replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export default async function ModelPage({ params }: PageProps<"/models/[...id]">) {
  const { id } = await params;
  const originId = id.join("/");
  const origin = getOrigin(originId);
  if (!origin) notFound();

  const recipes = getRecipesForOrigin(originId);
  const allRepos = getReposForOrigin(originId);
  // One origin can hold 300+ uploads. The full set stays in the snapshot and in
  // /data/index.json; the table shows the most used, so the page stays readable.
  const ARTIFACT_LIMIT = 50;
  const repos = allRepos.slice(0, ARTIFACT_LIMIT);
  const best = recipes.find((recipe) => recipe.bestPick) ?? null;
  const bestRepo = best ? allRepos.find((repo) => repo.id === best.bestRepoId) : null;
  const family = getFamily(origin.familySlug);
  const unmeasured = allRepos.filter((repo) => repo.metrics.confidence === "none");

  return (
    <div className="detail-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: datasetLd(origin, best, getSnapshot().updatedAt) }} />
      <Breadcrumbs
        items={[
          { label: "Models", href: "/models/" },
          { label: origin.family, href: family ? familyHref(family.slug) : undefined },
          { label: origin.displayName },
        ]}
      />
      <PageIntro
        title={origin.displayName}
        description={
          recipes.length > 0
            ? `Every published abliteration we discovered for ${origin.displayName}, grouped into ${recipes.length} measured conversion attempts.`
            : `No published abliteration of ${origin.displayName} reports both KL and refusal numbers yet, so none can be ranked. The files below are still listed.`
        }
      >
        <div className="identity-line">
          <span className="page-intro__canonical">{origin.id}</span>
          <HubLink
            id={origin.id}
            linkStatus={origin.linkStatus}
            className="page-header__link"
          >
            Original model on Hugging Face
          </HubLink>
        </div>
        <div className="badge-row">
          <Badge>{formatParams(origin.paramsB, origin.paramsActiveB, origin.moe)}</Badge>
          <Badge>{origin.family}</Badge>
          <Badge>{allRepos.length} Heretic artifacts</Badge>
          <Badge>{recipes.length} measured conversions</Badge>
          <Badge>{formatCompact(origin.downloadsAllTime)} downloads</Badge>
        </div>
        <ol className="lineage-strip" aria-label="Model lineage">
          <li>
            <div>
              <span>Base model</span>
              <strong>{origin.displayName}</strong>
            </div>
          </li>
          <li>
            <CaretRight size={15} weight="bold" aria-hidden="true" />
            <div>
              <span>Conversion</span>
              <strong>
                {best?.bestRepoId ?? (recipes.length > 0 ? "No verified best" : "No measured conversion")}
              </strong>
            </div>
          </li>
          <li>
            <CaretRight size={15} weight="bold" aria-hidden="true" />
            <div>
              <span>{best ? "Artifacts in this conversion" : "Downloadable artifacts"}</span>
              <strong>
                {best
                  ? `${best.repoIds.length} ${best.repoIds.length === 1 ? "repository" : "repositories"}`
                  : `${allRepos.length} ${allRepos.length === 1 ? "repository" : "repositories"}`}
              </strong>
            </div>
          </li>
        </ol>
      </PageIntro>

      {best && bestRepo ? (
        <EvidencePanel
          id="best-conversion"
          title="Best verified conversion"
          evidence={bestRepo.metrics.evidence}
          sourceId={best.bestRepoId}
          sourceStatus={bestRepo.linkStatus}
        >
          <div className="best-conversion__score">
            <MetricTrace metric="score" value={best.score} />
          </div>
          <div className="best-conversion__metrics">
            <MetricTrace metric="kl" value={best.kl} />
            <MetricTrace
              metric="refusals"
              value={best.refusals}
              total={best.refusalTotal}
            />
          </div>
          <div className="evidence-labels" aria-label="Evidence labels">
            {best.pareto ? (
              <Badge tone="accent" title="No other version of this model is better on both KL and refusals">
                Pareto
              </Badge>
            ) : null}
            <VerificationBadge verification={best.verification} />
          </div>
          <dl className="evidence-facts">
            <div>
              <dt>Repository</dt>
              <dd className="evidence-facts__repo">{best.bestRepoId}</dd>
            </div>
            <div>
              <dt>Author</dt>
              <dd>{best.author}</dd>
            </div>
            <div>
              <dt>Heretic version</dt>
              <dd>{best.hereticVersion ? `v${best.hereticVersion}` : "Not reported"}</dd>
            </div>
            <div>
              <dt>Formats</dt>
              <dd className="badge-row">
                {best.formats.length > 0 ? (
                  best.formats.map((format) => <Badge key={format}>{format.toUpperCase()}</Badge>)
                ) : (
                  <span>weights</span>
                )}
              </dd>
            </div>
            <div>
              <dt>Refusal rate</dt>
              <dd>{formatPercent(best.refusalRate, 0)}</dd>
            </div>
            <div>
              <dt>Downloads</dt>
              <dd>{formatCompact(best.downloadsAllTime)}</dd>
            </div>
          </dl>
          <p className="evidence-caveat">
            Metrics are published by the author. Score measures conversion cleanliness, not
            model capability.
          </p>
        </EvidencePanel>
      ) : recipes.length > 0 ? (
        <section className="panel unmeasured-panel" aria-labelledby="model-unverified-title">
          <h2 id="model-unverified-title">No verified best conversion</h2>
          <p>
            This model has published measurements, but none of its conversions has enough
            provenance for a verified best recommendation. Compare the measured versions below.
          </p>
        </section>
      ) : (
        <section className="panel unmeasured-panel" aria-labelledby="model-unmeasured-title">
          <h2 id="model-unmeasured-title">No measured conversion yet</h2>
          <p>
            No Heretic conversion of this model has published KL and refusal numbers yet, so it
            cannot be ranked. The artifacts below are still listed with their provenance.
          </p>
        </section>
      )}

      {recipes.length > 0 ? (
        <section className="detail-section" aria-labelledby="measured-versions-title">
          <div className="section-heading">
            <div>
              <h2 id="measured-versions-title">All measured versions</h2>
              <p>
                Higher score is better. One row per ablation attempt; artifacts of the same
                attempt are grouped under it.
              </p>
            </div>
          </div>
          <div className="table-shell">
            <RecipeTable rows={toRows(recipes, origin)} showOrigin={false} />
            <MetricLegend />
          </div>
        </section>
      ) : null}

      <section className="detail-section" aria-labelledby="model-artifacts-title">
        <div className="section-heading">
          <div>
            <h2 id="model-artifacts-title">Artifacts</h2>
            <p>{allRepos.length} downloadable repositories, ordered by all-time downloads.</p>
          </div>
        </div>
        {allRepos.length > repos.length ? (
          <p className="artifact-limit-note">
            Showing the {repos.length} most downloaded of {allRepos.length}. Every artifact is
            listed in{" "}
            <a href="/data/index.json">the dataset</a>.
          </p>
        ) : null}
        <ArtifactList repos={repos} />
        {unmeasured.length > 0 ? (
          <p className="artifact-limit-note">
            {unmeasured.length} artifact{unmeasured.length === 1 ? "" : "s"} publish no KL/refusal
            pair and cannot be ranked on their own.
          </p>
        ) : null}
      </section>

      <a className="page-header__link" href="/methodology/">
        How ranking works
      </a>
    </div>
  );
}
