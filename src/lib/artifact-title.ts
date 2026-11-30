import type { Origin, RepoRecord } from "./types";

function readableFallback(value: string): string {
  return value.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
}

export function artifactTitle(
  repo: RepoRecord,
  origin?: Pick<Origin, "displayName" | "name" | "id"> | null,
): string {
  const model =
    origin?.displayName.trim() ||
    repo.originId?.split("/").pop()?.trim() ||
    readableFallback(repo.id.split("/").pop() ?? "") ||
    "Heretic artifact";
  const format = repo.formats.length
    ? repo.formats.length === 1
      ? repo.formats[0].toUpperCase()
      : `${repo.formats[0].toUpperCase()} +${repo.formats.length - 1}`
    : null;
  return [model, format, repo.quant?.trim(), repo.author.trim() ? `by ${repo.author.trim()}` : null]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
}
