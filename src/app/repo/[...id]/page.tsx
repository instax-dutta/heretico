import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaretRight } from "@phosphor-icons/react/ssr";
import { EvidencePanel } from "@/components/EvidencePanel";
import { MetricTrace } from "@/components/MetricTrace";
import { PageIntro } from "@/components/PageIntro";
import { Badge, Breadcrumbs, HubLink } from "@/components/ui";
import { artifactTitle } from "@/lib/artifact-title";
import { getMeasuredRepos, getOrigin, getRecipe, getRepo, pathSegments } from "@/lib/dataset";
import {
  formatCompact,
  formatDate,
  formatPercent,
  originHref,
  repoHref,
} from "@/lib/format";
import type { RepoRecord } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams(): { id: string[] }[] {
  // Only artifacts that published numbers get a page. See `getMeasuredRepos`.
  return getMeasuredRepos().map((repo) => ({ id: pathSegments(repo.id) }));
}

export async function generateMetadata({ params }: PageProps<"/repo/[...id]">): Promise<Metadata> {
  const { id } = await params;
  const repo = getRepo(id.join("/"));
  if (!repo) return {};
  const origin = repo.originId ? getOrigin(repo.originId) : undefined;
  return {
    title: `${artifactTitle(repo, origin)} - Heretic artifact`,
    description: `Provenance, formats and published KL/refusal metrics for ${repo.id}${
      origin ? `, a Heretic conversion of ${origin.id}` : ""
    }.`,
    alternates: { canonical: repoHref(repo.id) },
  };
}

function Confidence({ repo }: { repo: RepoRecord }) {
  const label =
    repo.metrics.confidence === "inherited"
      ? "Inherited from the parent conversion"
      : repo.metrics.confidence === "none"
        ? "No published metrics"
        : "Published on the model card";
  if (repo.metrics.sourceRepoId) {
    return (
      <span>
        {label} —{" "}
        <a className="underline" href={repoHref(repo.metrics.sourceRepoId)}>
          source
        </a>
      </span>
    );
  }
  return <span>{label}</span>;
}

export default async function RepoPage({ params }: PageProps<"/repo/[...id]">) {
  const { id } = await params;
  const repo = getRepo(id.join("/"));
  if (!repo) notFound();
  const origin = repo.originId ? getOrigin(repo.originId) : undefined;
  const recipe = repo.recipeId ? getRecipe(repo.recipeId) : undefined;
  const repoName = repo.id.split("/").pop() ?? repo.id;
  const title = artifactTitle(repo, origin);

  return (
    <div className="detail-page">
      <Breadcrumbs
        items={[
          { label: "Models", href: "/models/" },
          ...(origin ? [{ label: origin.displayName, href: originHref(origin.id) }] : []),
          { label: repoName },
        ]}
      />
      <PageIntro
        title={title}
        description={
          origin
            ? `Published metrics and provenance for this Heretic artifact of ${origin.displayName}.`
            : "Published metrics and provenance for this Heretic artifact."
        }
      >
        <div className="identity-line">
          <span className="page-intro__canonical">{repo.id}</span>
          <HubLink id={repo.id} linkStatus={repo.linkStatus} className="page-header__link">
            Open on Hugging Face
          </HubLink>
        </div>
        <div className="badge-row">
          <Badge tone="accent">{repo.kind}</Badge>
          {repo.formats.map((format) => (
            <Badge key={format}>{format.toUpperCase()}</Badge>
          ))}
          {repo.quant ? <Badge>{repo.quant}</Badge> : null}
          {repo.gated ? <Badge tone="warn">gated</Badge> : null}
        </div>
        <ol className="lineage-strip" aria-label="Artifact lineage">
          <li>
            <div>
              <span>Base model</span>
              <strong>{origin?.displayName ?? repo.originId ?? "Not resolved"}</strong>
            </div>
          </li>
          <li>
            <CaretRight size={15} weight="bold" aria-hidden="true" />
            <div>
              <span>Conversion</span>
              <strong>{recipe?.bestRepoId ?? "Not resolved"}</strong>
            </div>
          </li>
          <li>
            <CaretRight size={15} weight="bold" aria-hidden="true" />
            <div>
              <span>Artifact</span>
              <strong>{repoName}</strong>
            </div>
          </li>
        </ol>
      </PageIntro>

      <div className="artifact-detail-grid">
        <EvidencePanel
          id="published-metrics"
          title="Published metrics"
          evidence={repo.metrics.evidence}
          sourceId={repo.id}
          sourceStatus={repo.linkStatus}
          sourceLabel="Source card"
        >
          <div className="artifact-detail__metrics">
            <MetricTrace metric="kl" value={repo.metrics.kl} />
            <MetricTrace
              metric="refusals"
              value={repo.metrics.refusals}
              total={repo.metrics.refusalTotal}
            />
          </div>
          <dl className="evidence-facts">
            <div>
              <dt>Original refusals</dt>
              <dd>
                {repo.metrics.originalRefusals !== null
                  ? repo.metrics.originalRefusalTotal === null
                    ? repo.metrics.originalRefusals
                    : `${repo.metrics.originalRefusals}/${repo.metrics.originalRefusalTotal}`
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Refusal rate</dt>
              <dd>
                {repo.metrics.refusals !== null && repo.metrics.refusalTotal
                  ? formatPercent(repo.metrics.refusals / repo.metrics.refusalTotal, 0)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Heretic version</dt>
              <dd>{repo.hereticVersion ? `v${repo.hereticVersion}` : "—"}</dd>
            </div>
            <div>
              <dt>Confidence / source</dt>
              <dd><Confidence repo={repo} /></dd>
            </div>
          </dl>
        </EvidencePanel>

        <section className="panel provenance-panel" aria-labelledby="provenance-title">
          <div className="evidence-panel__header">
            <h2 id="provenance-title">Provenance</h2>
          </div>
          <dl className="provenance-list">
            <div>
              <dt>Canonical model</dt>
              <dd>
                {origin ? (
                  <a href={originHref(origin.id)}>{origin.id}</a>
                ) : (
                  repo.originId ?? "—"
                )}
              </dd>
            </div>
            <div>
              <dt>Declared parent(s)</dt>
              <dd className="provenance-list__mono">
                {repo.declaredBaseModels.length > 0 ? repo.declaredBaseModels.join(", ") : "—"}
              </dd>
            </div>
            <div>
              <dt>Classification</dt>
              <dd>{repo.classificationEvidence}</dd>
            </div>
            <div>
              <dt>Created / updated</dt>
              <dd>
                {formatDate(repo.createdAt)} / {formatDate(repo.lastModified)}
              </dd>
            </div>
            <div>
              <dt>Downloads</dt>
              <dd>
                {formatCompact(repo.downloadsAllTime)} all time ·{" "}
                {formatCompact(repo.downloads30d)} last 30 days
              </dd>
            </div>
            <div>
              <dt>License</dt>
              <dd>{repo.license ?? "—"}</dd>
            </div>
          </dl>
        </section>
      </div>

      {repo.benchmarks.length > 0 ? (
        <section className="detail-section" aria-labelledby="benchmarks-title">
          <div className="section-heading">
            <div>
              <h2 id="benchmarks-title">Published benchmarks</h2>
              <p>Copied from the model card. These never affect the ranking.</p>
            </div>
          </div>
          <div
            className="table-shell benchmark-table"
            tabIndex={0}
            role="region"
            aria-label="Published benchmark comparison"
          >
            <table>
              <caption className="sr-only">Published benchmark comparison</caption>
              <thead>
                <tr>
                  <th scope="col">Metric</th>
                  <th scope="col" className="artifact-number">This model</th>
                  <th scope="col" className="artifact-number">Original</th>
                  <th scope="col" className="artifact-number">Delta</th>
                </tr>
              </thead>
              <tbody>
                {repo.benchmarks.map((benchmark) => (
                  <tr key={benchmark.metric}>
                    <td>{benchmark.metric}</td>
                    <td className="artifact-number">{benchmark.value}</td>
                    <td className="artifact-number">{benchmark.baseValue ?? "—"}</td>
                    <td className="artifact-number">
                      {benchmark.baseValue !== undefined
                        ? (benchmark.value - benchmark.baseValue).toFixed(1)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <p className="detail-caveat">
        {repo.metrics.refusals !== null && repo.metrics.refusalTotal
          ? `Refusal rate ${formatPercent(repo.metrics.refusals / repo.metrics.refusalTotal, 0)}. `
          : ""}
        Metrics are self-reported by the publisher; the directory does not re-run evaluations.
      </p>
      <a className="page-header__link" href="/methodology/">
        How ranking works
      </a>
    </div>
  );
}
