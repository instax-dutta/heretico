import { formatCompact, formatDate, repoHref } from "@/lib/format";
import type { RepoRecord } from "@/lib/types";
import { MetricTrace } from "./MetricTrace";
import { Badge, HubLink } from "./ui";

function confidenceLabel(repo: RepoRecord): string {
  switch (repo.metrics.confidence) {
    case "high":
      return "published";
    case "medium":
      return "published (weak match)";
    case "inherited":
      return "inherited";
    default:
      return "none";
  }
}

function RepoName({ repo }: { repo: RepoRecord }) {
  const name = repo.id.split("/").pop() ?? repo.id;
  return repo.metrics.confidence === "none" ? (
    <HubLink id={repo.id} linkStatus={repo.linkStatus} className="artifact-repo__name">
      {name}
    </HubLink>
  ) : (
    <a href={repoHref(repo.id)} className="artifact-repo__name">
      {name}
    </a>
  );
}

function Formats({ repo }: { repo: RepoRecord }) {
  return (
    <div className="artifact-formats">
      {repo.formats.map((format) => (
        <Badge key={format}>{format.toUpperCase()}</Badge>
      ))}
      {repo.quant ? <Badge>{repo.quant}</Badge> : null}
    </div>
  );
}

function Metrics({ repo }: { repo: RepoRecord }) {
  return (
    <div className="artifact-metrics">
      <span className="artifact-confidence">{confidenceLabel(repo)}</span>
      <MetricTrace metric="kl" value={repo.metrics.kl} />
      <MetricTrace
        metric="refusals"
        value={repo.metrics.refusals}
        total={repo.metrics.refusalTotal}
      />
    </div>
  );
}

export function ArtifactList({ repos }: { repos: RepoRecord[] }) {
  if (repos.length === 0) {
    return <p className="empty-state">No downloadable artifacts are listed for this model.</p>;
  }

  return (
    <div className="artifact-ledger">
      <div className="artifact-desktop">
        <table className="artifact-table">
          <caption className="sr-only">Heretic artifacts</caption>
          <thead>
            <tr>
              <th scope="col">Repository</th>
              <th scope="col">Type</th>
              <th scope="col">Formats</th>
              <th scope="col">Metrics</th>
              <th scope="col" className="artifact-number">Downloads</th>
              <th scope="col" className="artifact-number">Updated</th>
            </tr>
          </thead>
          <tbody>
            {repos.map((repo) => (
              <tr key={repo.id}>
                <td>
                  <div className="artifact-repo">
                    <RepoName repo={repo} />
                    <span className="artifact-repo__author">{repo.author}</span>
                  </div>
                </td>
                <td>{repo.kind}</td>
                <td><Formats repo={repo} /></td>
                <td><Metrics repo={repo} /></td>
                <td className="artifact-number">{formatCompact(repo.downloadsAllTime)}</td>
                <td className="artifact-number artifact-date">{formatDate(repo.lastModified)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ol className="artifact-results" aria-label="Heretic artifacts">
        {repos.map((repo) => (
          <li className="artifact-result" key={repo.id}>
            <div className="artifact-result__top">
              <div className="artifact-repo">
                <RepoName repo={repo} />
                <span className="artifact-repo__author">{repo.author}</span>
              </div>
              <span className="artifact-result__kind">{repo.kind}</span>
            </div>
            <Formats repo={repo} />
            <Metrics repo={repo} />
            <div className="artifact-result__footer">
              <span>{formatCompact(repo.downloadsAllTime)} downloads</span>
              <span>Updated {formatDate(repo.lastModified)}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
