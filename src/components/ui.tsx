import type { ReactNode } from "react";
import {
  CaretRight,
  Info,
  LockSimple,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react/ssr";
import { formatScore, huggingFaceUrl } from "@/lib/format";
import type { LinkStatus, Verification } from "@/lib/types";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`panel ${className}`.trim()}>{children}</div>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <dl className="stat">
      <dt className="stat__label">{label}</dt>
      <dd className="stat__value">{value}</dd>
      {hint ? <dd className="stat__hint">{hint}</dd> : null}
    </dl>
  );
}

export function Badge({
  children,
  tone = "neutral",
  title,
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "good" | "warn" | "accent";
  title?: string;
  className?: string;
}) {
  return (
    <span
      title={title}
      className={["badge", `badge--${tone}`, className].filter(Boolean).join(" ")}
    >
      {children}
    </span>
  );
}

export function scoreTone(score: number): "good" | "neutral" | "warn" {
  if (score >= 95) return "good";
  if (score >= 85) return "neutral";
  return "warn";
}

export function ScorePill({ score }: { score: number }) {
  return (
    <Badge tone={scoreTone(score)} className="score-pill">
      {formatScore(score, 2)}
    </Badge>
  );
}

/** Provenance state, not an independent evaluation of the publisher's claims. */
export function VerificationBadge({ verification }: { verification: Verification }) {
  if (verification === "verified") {
    return (
      <Badge
        tone="good"
        title="The publishing repository ships model weights and reports a physically plausible KL divergence. This is a provenance check, not an independent evaluation."
      >
        <ShieldCheck size={11} weight="bold" aria-hidden="true" />
        weights present
        <span className="sr-only">
          The publishing repository ships model weights and reports a physically plausible KL
          divergence; this is a provenance check, not an independent evaluation.
        </span>
      </Badge>
    );
  }
  if (verification === "publisher") {
    return (
      <Badge tone="neutral" title="These metrics come from the publisher's own model card.">
        publisher-reported
      </Badge>
    );
  }
  return (
    <Badge
      tone="warn"
      title="No corroboration beyond this card: the repository does not publish model weights, or its KL is below what an abliteration can produce. The numbers may still be correct."
    >
      <WarningCircle size={11} weight="bold" aria-hidden="true" />
      unverified
    </Badge>
  );
}

/** One line of plain language under a metrics table. */
export function MetricLegend() {
  return (
    <p className="metric-legend">
      <Info size={14} weight="bold" aria-hidden="true" />
      <span>
        <strong className="metric-trace">KL</strong> = how far the weights moved from the
        original, lower is better ·{" "}
        <strong className="metric-trace">Refusals</strong> = how many harmful prompts it still
        refuses, lower is better ·{" "}
        <strong className="metric-trace">Score</strong> = both combined out of 100, higher is
        better · <strong className="metric-trace">Params</strong> = model size in billions of
        parameters
      </span>
    </p>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="breadcrumbs">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`}>
            {index > 0 ? <CaretRight size={11} aria-hidden="true" /> : null}
            {item.href ? (
              <a href={item.href}>{item.label}</a>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * A link to a Hugging Face repo, rendered conditionally on its link status.
 * Dead targets stay plain text; gated targets keep an explicit warning badge.
 */
export function HubLink({
  id,
  linkStatus,
  children,
  className,
}: {
  id: string;
  linkStatus: LinkStatus;
  children: ReactNode;
  className?: string;
}) {
  const classes = ["hub-link", className].filter(Boolean).join(" ");
  if (linkStatus === "dead") {
    return <span className={classes}>{children}</span>;
  }
  return (
    <a
      href={huggingFaceUrl(id)}
      className={classes}
      rel="noreferrer"
      target="_blank"
    >
      {children}
      {linkStatus === "gated" && (
        <Badge
          tone="warn"
          title="This repository exists on Hugging Face but is gated or private. You need to be logged in and approved to view it."
        >
          <LockSimple size={10} weight="bold" aria-hidden="true" />
          gated
        </Badge>
      )}
    </a>
  );
}
