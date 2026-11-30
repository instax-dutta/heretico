import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { getRecipe, getSnapshot } from "@/lib/dataset";
import { familyHref, formatCompact, formatScore } from "@/lib/format";

export const metadata: Metadata = {
  title: "Families",
  description:
    "Heretic conversions grouped by model family: Qwen, Gemma, Llama, Mistral, GPT-OSS and more, with the number of ranked conversions in each.",
  alternates: { canonical: "/families/" },
};

export default function FamiliesPage() {
  const snapshot = getSnapshot();
  const families = [...snapshot.families].sort(
    (a, b) => b.originCount - a.originCount || a.label.localeCompare(b.label),
  );
  const singles = families.filter((family) => family.originCount < 2).length;

  return (
    <div className="family-index">
      <PageIntro
        title="Model families"
        description="Browse generations of the same model line. Each family page compares base models and their best conversion."
      />

      {singles > 0 ? (
        <p className="family-note">
          The {singles} groups at the bottom hold a single model each: the name could not be
          placed in a known family, so it became a group of its own.
        </p>
      ) : null}

      <ol className="family-directory" aria-label="Model families">
        {families.map((family) => {
          const topReported = family.bestRecipeId ? getRecipe(family.bestRecipeId) : null;
          return (
            <li key={family.slug}>
              <a className="family-row" href={familyHref(family.slug)}>
                <div className="family-row__identity">
                  <strong>{family.label}</strong>
                  <span>{family.originCount} models</span>
                </div>
                <dl className="family-row__facts">
                  <div>
                    <dt>Measured</dt>
                    <dd>{family.rankedRecipeCount} ranked conversions</dd>
                  </div>
                  <div>
                    <dt>Top reported score</dt>
                    <dd className="family-row__score">{formatScore(topReported?.score ?? null, 2)}</dd>
                  </div>
                  <div className="family-row__downloads">
                    <dt>Downloads</dt>
                    <dd>{formatCompact(family.downloadsAllTime)}</dd>
                  </div>
                </dl>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
