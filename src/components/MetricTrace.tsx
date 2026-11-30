import { formatKl, formatPercent, formatScore } from "@/lib/format";
import { klTracePercent, refusalTracePercent, scoreTracePercent } from "@/lib/metric-trace";

type MetricTraceProps = { compact?: boolean } & (
  | { metric: "kl"; value: number | null }
  | { metric: "refusals"; value: number | null; total: number | null }
  | { metric: "score"; value: number | null }
);

export function MetricTrace(props: MetricTraceProps) {
  let label: string;
  let display: string;
  let direction: string;
  let percent: number | null;
  let overCap = false;

  if (props.metric === "kl") {
    label = "KL divergence";
    direction = "Lower is better · logarithmic scale · bar caps at KL 10";
    percent = klTracePercent(props.value);
    overCap = props.value !== null && Number.isFinite(props.value) && props.value > 10;
    display = percent === null ? "Unavailable" : `${formatKl(props.value)}${overCap ? " (over cap)" : ""}`;
  } else if (props.metric === "refusals") {
    label = "Refusals";
    direction = "Lower is better";
    percent = refusalTracePercent(props.value, props.total);
    display =
      percent === null
        ? "Unavailable"
        : `${props.value}/${props.total} · ${formatPercent(percent / 100, 0)}`;
  } else {
    label = "Score";
    direction = "Higher is better · cleanliness, not capability";
    percent = scoreTracePercent(props.value);
    display =
      percent === null ? "Unavailable" : props.value === 0 ? "0.00" : formatScore(props.value, 2);
  }

  const unavailable = percent === null;

  return (
    <div
      className={`metric metric--${props.metric}${props.compact ? " metric--compact" : ""}`}
      data-unavailable={unavailable || undefined}
      data-over-cap={overCap || undefined}
    >
      <div className="metric__heading">
        <span className="metric__label">{label}</span>
        <strong className="metric__value">{display}</strong>
      </div>
      {props.compact ? null : <p className="metric__direction">{direction}</p>}
      <div
        className="metric__track"
        role="img"
        aria-label={`${label}: ${display}. ${direction}`}
      >
        {unavailable ? null : (
          <span className="metric__fill" style={{ width: `${percent}%` }} />
        )}
      </div>
    </div>
  );
}
