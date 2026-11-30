import type { ClientIndex } from "./query";
import type { Origin } from "./types";

export type IndexLoadStatus = "loading" | "ready" | "failed";

export async function readClientIndex(
  response: Response,
  expected?: { origins?: number; recipes?: number },
): Promise<ClientIndex> {
  if (!response.ok) throw new Error(`Full index request failed (${response.status})`);
  const value: unknown = await response.json();
  const valid =
    typeof value === "object" &&
    value !== null &&
    (value as Record<string, unknown>).schemaVersion === 1 &&
    typeof (value as Record<string, unknown>).updatedAt === "string" &&
    typeof (value as Record<string, unknown>).totals === "object" &&
    (value as Record<string, unknown>).totals !== null &&
    Array.isArray((value as Record<string, unknown>).origins) &&
    Array.isArray((value as Record<string, unknown>).recipes) &&
    Array.isArray((value as Record<string, unknown>).families);
  if (
    !valid ||
    (expected?.origins !== undefined &&
      (value as { origins: unknown[] }).origins.length !== expected.origins) ||
    (expected?.recipes !== undefined &&
      (value as { recipes: unknown[] }).recipes.length !== expected.recipes)
  ) {
    throw new Error("Invalid full index response");
  }
  return value as ClientIndex;
}

/** Deep links must never filter the small prerendered subset before the full index arrives. */
export function queryForIndex<T>(status: IndexLoadStatus, requested: T, fallback: T): T {
  return status === "ready" ? requested : fallback;
}

export function originHasMeasurements(origin: Pick<Origin, "rankedCount" | "recipeCount">): boolean {
  return origin.rankedCount > 0 || origin.recipeCount > 0;
}
