import type { ClientIndex } from "./query";
import type { Origin } from "./types";

export type IndexLoadStatus = "loading" | "ready" | "failed";

export async function readClientIndex(response: Response): Promise<ClientIndex> {
  if (!response.ok) throw new Error(`Full index request failed (${response.status})`);
  return response.json() as Promise<ClientIndex>;
}

/** Deep links must never filter the small prerendered subset before the full index arrives. */
export function queryForIndex<T>(status: IndexLoadStatus, requested: T, fallback: T): T {
  return status === "ready" ? requested : fallback;
}

export function originHasMeasurements(origin: Pick<Origin, "rankedCount" | "recipeCount">): boolean {
  return origin.rankedCount > 0 || origin.recipeCount > 0;
}
