import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { FamilyExplorer } from "@/components/ModelExplorer";
import { getRecipe, getSnapshot } from "@/lib/dataset";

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
          The {singles} groups hold a single model each: the name could not be placed in a known
          family, so it became a group of its own.
        </p>
      ) : null}

      <FamilyExplorer
        families={families.map((family) => ({
          ...family,
          topReportedScore: family.bestRecipeId ? getRecipe(family.bestRecipeId)?.score ?? null : null,
        }))}
      />
    </div>
  );
}
