import type { ReactNode } from "react";
import { CaretDown, SlidersHorizontal } from "@phosphor-icons/react/ssr";

export function FilterBar({
  primary,
  advanced,
  variant = "default",
}: {
  primary: ReactNode;
  advanced: ReactNode;
  variant?: "default" | "models";
}) {
  return (
    <section
      className={`filter-bar${variant === "models" ? " filter-bar--models" : ""}`}
      aria-label="Filter results"
    >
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
    </section>
  );
}
