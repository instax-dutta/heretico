import type { ReactNode } from "react";
import { ArrowUpRight } from "@phosphor-icons/react/ssr";
import type { LinkStatus } from "@/lib/types";
import { HubLink } from "./ui";

export function EvidencePanel({
  id,
  title,
  children,
  evidence,
  sourceId,
  sourceStatus,
  sourceLabel = "Open source repository",
}: {
  id: string;
  title: string;
  children: ReactNode;
  evidence?: string | null;
  sourceId?: string;
  sourceStatus?: LinkStatus;
  sourceLabel?: string;
}) {
  return (
    <section className="panel evidence-panel" aria-labelledby={id}>
      <div className="evidence-panel__header">
        <h2 id={id}>{title}</h2>
        {sourceId && sourceStatus ? (
          <HubLink
            id={sourceId}
            linkStatus={sourceStatus}
            className="evidence-panel__source"
          >
            {sourceLabel}
            <ArrowUpRight size={15} weight="bold" aria-hidden="true" />
          </HubLink>
        ) : null}
      </div>
      <div className="evidence-panel__body">{children}</div>
      {evidence ? (
        <details className="evidence-snippet">
          <summary>Evidence from the model card</summary>
          <pre>{evidence}</pre>
        </details>
      ) : null}
    </section>
  );
}
