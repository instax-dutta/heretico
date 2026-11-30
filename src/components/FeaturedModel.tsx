import { ArrowRight, ArrowUpRight } from "@phosphor-icons/react/ssr";
import { formatParams, originHref } from "@/lib/format";
import type { LeaderboardRow } from "@/lib/query";
import { MetricTrace } from "./MetricTrace";
import { Badge, HubLink, VerificationBadge } from "./ui";

export function FeaturedModel({ row }: { row: LeaderboardRow }) {
  const { recipe, origin } = row;

  return (
    <section className="model-passport" aria-labelledby="featured-model-title">
      <header className="model-passport__header">
        <div>
          <p className="eyebrow">Best verified conversion</p>
          <h2 id="featured-model-title">{origin.displayName}</h2>
          <p className="model-passport__canonical">{origin.id}</p>
        </div>
        {row.rank !== null ? <Badge tone="accent">Rank #{row.rank}</Badge> : null}
      </header>

      <div className="model-passport__score">
        <MetricTrace metric="score" value={recipe.score} />
      </div>

      <div className="model-passport__metrics">
        <MetricTrace metric="kl" value={recipe.kl} />
        <MetricTrace
          metric="refusals"
          value={recipe.refusals}
          total={recipe.refusalTotal}
        />
      </div>

      <div className="model-passport__evidence" aria-label="Evidence labels">
        {recipe.bestPick ? <Badge tone="accent">Best</Badge> : null}
        <VerificationBadge verification={recipe.verification} />
        {recipe.pareto ? (
          <Badge tone="accent" title="No other version of this model is better on both KL and refusals">
            Pareto
          </Badge>
        ) : null}
      </div>

      <dl className="model-passport__facts">
        <div>
          <dt>Repository</dt>
          <dd>
            <HubLink
              id={recipe.bestRepoId}
              linkStatus={recipe.linkStatus}
              className="model-passport__repo"
            >
              {recipe.bestRepoId}
            </HubLink>
            <span className="model-passport__author">by {recipe.author}</span>
          </dd>
        </div>
        <div>
          <dt>Parameters</dt>
          <dd>{formatParams(origin.paramsB, origin.paramsActiveB, origin.moe)}</dd>
        </div>
        <div>
          <dt>Formats</dt>
          <dd className="model-passport__formats">
            {recipe.formats.slice(0, 3).map((format) => (
              <Badge key={format}>{format.toUpperCase()}</Badge>
            ))}
          </dd>
        </div>
      </dl>

      <div className="model-passport__actions">
        <a className="button-primary" href={originHref(origin.id)}>
          View model
          <ArrowRight size={15} weight="bold" aria-hidden="true" />
        </a>
        <HubLink
          id={recipe.bestRepoId}
          linkStatus={recipe.linkStatus}
          className="model-passport__source"
        >
          Source repository
          <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
        </HubLink>
      </div>

      <p className="model-passport__note">
        Score measures conversion cleanliness, not model capability.
      </p>
    </section>
  );
}
