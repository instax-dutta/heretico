import {
  formatCompact,
  formatKl,
  formatParams,
  formatPercent,
  originHref,
} from "@/lib/format";
import type { LeaderboardRow } from "@/lib/query";
import type { Recipe } from "@/lib/types";
import { MetricTrace } from "./MetricTrace";
import { Badge, HubLink, ScorePill, VerificationBadge } from "./ui";

function EvidenceLabels({ recipe }: { recipe: Recipe }) {
  return (
    <div className="recipe-evidence">
      {recipe.bestPick ? <Badge tone="accent">Best</Badge> : null}
      <VerificationBadge verification={recipe.verification} />
      {recipe.implausible ? (
        <Badge
          tone="warn"
          title="The card reports a KL divergence below what an abliteration can produce, so the weights were not measurably changed"
        >
          implausible
        </Badge>
      ) : null}
      {recipe.pareto ? (
        <Badge tone="accent" title="No other version of this model is better on both KL and refusals">
          Pareto
        </Badge>
      ) : null}
    </div>
  );
}

function FormatLabels({ recipe }: { recipe: Recipe }) {
  return (
    <div className="recipe-formats">
      {recipe.formats.slice(0, 3).map((format) => (
        <Badge key={format}>{format.toUpperCase()}</Badge>
      ))}
    </div>
  );
}

function RefusalValue({ recipe }: { recipe: Recipe }) {
  return (
    <>
      {recipe.refusals}/{recipe.refusalTotal}
      <span className="recipe-secondary">
        {formatPercent(recipe.refusalRate, 0)}
      </span>
    </>
  );
}

function ScoreValue({ score, showScoreBars }: { score: number; showScoreBars: boolean }) {
  return showScoreBars && Number.isFinite(score) && score > 0 ? (
    <MetricTrace metric="score" value={score} compact />
  ) : (
    <ScorePill score={score} />
  );
}

export function RecipeTable({
  rows,
  showRank = true,
  showOrigin = true,
  compact = false,
  showScoreBars = false,
  emptyLabel = "Nothing matches these filters yet.",
}: {
  rows: LeaderboardRow[];
  showRank?: boolean;
  showOrigin?: boolean;
  compact?: boolean;
  showScoreBars?: boolean;
  emptyLabel?: string;
}) {
  if (rows.length === 0) {
    return <p className="empty-state">{emptyLabel}</p>;
  }

  return (
    <>
      <div className={`recipe-desktop${showScoreBars ? " recipe-desktop--explorer" : ""}`}>
        <table className="recipe-table">
          <caption className="sr-only">Ranked Heretic conversions</caption>
          <thead>
            <tr>
              {showRank ? (
                <th scope="col" className="recipe-rank">
                  #
                </th>
              ) : null}
              {showOrigin ? (
                <th scope="col" title="The original model this conversion was made from">
                  Model
                </th>
              ) : null}
              <th
                scope="col"
                className="recipe-number"
                title="KL and refusals combined, weighted equally, out of 100. Higher is better."
              >
                Score
              </th>
              <th scope="col" className="recipe-number" title="Model size in billions of parameters">
                Params
              </th>
              <th
                scope="col"
                className="recipe-number"
                title="KL divergence: how far the abliterated weights moved from the original, measured on harmless prompts. Lower is better."
              >
                KL
              </th>
              <th
                scope="col"
                className="recipe-number"
                title="How many of the publisher's harmful prompts the model still refuses. Lower is better."
              >
                Refusals
              </th>
              <th scope="col" title="What backs these numbers">
                Evidence
              </th>
              {!compact ? (
                <th scope="col" title="Who published the conversion and which file formats it ships">
                  Source
                </th>
              ) : null}
              {!compact ? (
                <th scope="col" className="recipe-number" title="Hub download counter, not a count of people">
                  Downloads
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const { recipe, origin } = row;
              return (
                <tr key={recipe.id}>
                  {showRank ? (
                    <td className="recipe-rank">{row.rank ?? "—"}</td>
                  ) : null}
                  {showOrigin ? (
                    <td>
                      <a href={originHref(origin.id)} title={origin.id}>
                        {origin.displayName}
                      </a>
                      <span className="recipe-secondary">{origin.owner}</span>
                    </td>
                  ) : null}
                  <td className={`recipe-number${showScoreBars ? " recipe-score-cell" : ""}`}>
                    <ScoreValue score={recipe.score} showScoreBars={showScoreBars} />
                  </td>
                  <td className="recipe-number">
                    {formatParams(origin.paramsB, origin.paramsActiveB, origin.moe)}
                  </td>
                  <td className="recipe-number">{formatKl(recipe.kl)}</td>
                  <td className="recipe-number">
                    <RefusalValue recipe={recipe} />
                  </td>
                  <td>
                    <EvidenceLabels recipe={recipe} />
                  </td>
                  {!compact ? (
                    <td>
                      <HubLink id={recipe.bestRepoId} linkStatus={recipe.linkStatus}>
                        {recipe.author}
                      </HubLink>
                      <FormatLabels recipe={recipe} />
                    </td>
                  ) : null}
                  {!compact ? (
                    <td className="recipe-number recipe-secondary">
                      {formatCompact(recipe.downloadsAllTime)}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ol
        className={`recipe-results${showScoreBars ? " recipe-results--explorer" : ""}`}
        aria-label="Ranked Heretic conversions"
      >
        {rows.map((row) => {
          const { recipe, origin } = row;
          const modelName = showOrigin ? origin.displayName : recipe.bestRepoId;
          return (
            <li className="recipe-result" key={recipe.id}>
              <div className="recipe-result__top">
                <div className="recipe-result__identity">
                  {showRank ? <span className="recipe-result__rank">#{row.rank ?? "—"}</span> : null}
                  <div>
                    {showOrigin ? (
                      <a href={originHref(origin.id)}>{modelName}</a>
                    ) : (
                      <HubLink id={recipe.bestRepoId} linkStatus={recipe.linkStatus}>
                        {modelName}
                      </HubLink>
                    )}
                    <span className="recipe-secondary">
                      {showOrigin ? origin.id : recipe.author}
                    </span>
                  </div>
                </div>
                <div className="recipe-result__score">
                  <span>Score</span>
                  <ScoreValue score={recipe.score} showScoreBars={showScoreBars} />
                </div>
              </div>

              <dl className="recipe-result__metrics">
                <div>
                  <dt>Params</dt>
                  <dd>{formatParams(origin.paramsB, origin.paramsActiveB, origin.moe)}</dd>
                </div>
                <div>
                  <dt>KL</dt>
                  <dd>{formatKl(recipe.kl)}</dd>
                </div>
                <div>
                  <dt>Refusals</dt>
                  <dd>
                    <RefusalValue recipe={recipe} />
                  </dd>
                </div>
              </dl>

              <EvidenceLabels recipe={recipe} />

              {!compact ? (
                <div className="recipe-result__source">
                  <HubLink id={recipe.bestRepoId} linkStatus={recipe.linkStatus}>
                    {recipe.author}
                  </HubLink>
                  <span className="recipe-secondary">{recipe.bestRepoId}</span>
                  <FormatLabels recipe={recipe} />
                  <span className="recipe-secondary">
                    {formatCompact(recipe.downloadsAllTime)} downloads
                  </span>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </>
  );
}
