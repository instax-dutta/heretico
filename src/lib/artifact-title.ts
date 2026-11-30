import { quantLabel } from "./naming";
import type { Origin, RepoRecord } from "./types";

function readableFallback(value: string): string {
  return value.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
}

function readableModel(value: string): string {
  const readable = readableFallback(value).replace(/\bit\b/gi, "IT");
  return readable ? readable.charAt(0).toUpperCase() + readable.slice(1) : "Heretic artifact";
}

function formatLabel(formats: string[]): string | null {
  if (formats.length === 0) return null;
  const labels = formats.map((format) => {
    const label = format.toLowerCase();
    return label.length <= 4 ? label.toUpperCase() : label.charAt(0).toUpperCase() + label.slice(1);
  });
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return labels.join(" + ");
  return `${labels[0]} +${labels.length - 1} more`;
}

function artifactQuant(repo: RepoRecord): string | null {
  const name = repo.id.split("/").pop() ?? "";
  const sixBit = /(?:^|[-_\s])6bit(?:$|[-_\s])/i.test(name);
  const quant = repo.quant?.trim() || quantLabel(name) || (sixBit ? "6-bit" : null);
  if (!quant) return null;
  return `${quant}${/\baffine\b/i.test(name) ? " affine" : ""}${sixBit && quant.toLowerCase() !== "6-bit" ? " (6-bit)" : ""}`;
}

export function artifactTitle(
  repo: RepoRecord,
  origin?: Pick<Origin, "displayName" | "name" | "id"> | null,
): string {
  const model = readableModel(
    origin?.displayName.trim() ||
      origin?.name.trim() ||
      repo.originId?.split("/").pop()?.trim() ||
      repo.id.split("/").pop() ||
      "Heretic artifact",
  );
  return [
    model,
    formatLabel(repo.formats),
    artifactQuant(repo),
    repo.author.trim() ? `by ${repo.author.trim()}` : null,
  ]
    .filter((part): part is string => Boolean(part))
    .join(" · ");
}
