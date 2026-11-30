import type { ReactNode } from "react";
import { ArrowCounterClockwise } from "@phosphor-icons/react/ssr";

export function ResultSummary({
  count,
  singular,
  plural,
  total,
  totalLabel,
  loading,
  onReset,
  resetDisabled,
  children,
}: {
  count: number;
  singular: string;
  plural: string;
  total: number;
  totalLabel: string;
  loading: boolean;
  onReset: () => void;
  resetDisabled: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="result-summary" aria-busy={loading}>
      <p className="result-summary__count" aria-live="polite">
        <strong>{count.toLocaleString("en-US")}</strong> {count === 1 ? singular : plural}
        <span>
          {" "}of {total.toLocaleString("en-US")} {totalLabel}
        </span>
        {loading ? <span className="result-summary__loading">Loading full index…</span> : null}
      </p>
      <div className="result-summary__actions">
        {children}
        <button
          type="button"
          className="button-quiet"
          disabled={resetDisabled}
          onClick={onReset}
        >
          <ArrowCounterClockwise size={14} weight="bold" aria-hidden="true" />
          Reset filters
        </button>
      </div>
    </div>
  );
}
