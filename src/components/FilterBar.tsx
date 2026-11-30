import type { ReactNode } from "react";
import { CaretDown, SlidersHorizontal } from "@phosphor-icons/react/ssr";

export function FilterBar({
  primary,
  advanced,
  variant = "default",
  disabled = false,
}: {
  primary: ReactNode;
  advanced: ReactNode;
  variant?: "default" | "models";
  disabled?: boolean;
}) {
  return (
    <section
      className={`filter-bar${variant === "models" ? " filter-bar--models" : ""}`}
      aria-label="Filter results"
    >
      <fieldset className="filter-bar__fields" disabled={disabled}>
        <div className="filter-bar__primary">{primary}</div>
        <details className="filter-bar__advanced">
          <summary>
            <span>
              <SlidersHorizontal size={15} weight="bold" aria-hidden="true" />
              Advanced filters
            </span>
            <CaretDown className="filter-bar__caret" size={15} weight="bold" aria-hidden="true" />
          </summary>
          <div className="filter-bar__advanced-fields">{advanced}</div>
        </details>
      </fieldset>
    </section>
  );
}
