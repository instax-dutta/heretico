import type { Metadata } from "next";
import { BookOpen } from "@phosphor-icons/react/ssr";
import { Glossary } from "@/components/Glossary";
import { LeaderboardExplorer } from "@/components/LeaderboardExplorer";
import { getLeaderboardRows, getSnapshot } from "@/lib/dataset";
import { compareLeaderboardRows } from "@/lib/query";

export const metadata: Metadata = {
  title: "Leaderboard",
  description:
    "Compare published Heretic conversions by weight drift and remaining refusals. One row is one ablation attempt, so extra quant files cannot climb the list.",
  alternates: { canonical: "/leaderboard/" },
};

export default function LeaderboardPage() {
  const snapshot = getSnapshot();
  const rows = getLeaderboardRows();
  const ranked = rows
    .filter((row) => row.recipe.score > 0)
    .sort((a, b) => compareLeaderboardRows(a, b));
  const initialRows = ranked.slice(0, 50);
  const versions = [...new Set(snapshot.recipes.map((recipe) => recipe.hereticVersion))]
    .filter((version): version is string => Boolean(version))
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));

  return (
    <div className="explorer-page">
      <header className="page-header">
        <p className="eyebrow">Published conversions</p>
        <h1>Leaderboard</h1>
        <p>
          Compare published Heretic conversions by weight drift and remaining refusals. One row is
          one ablation attempt, so extra quant files cannot climb the list. Only ranked conversions
          with both metrics appear by default.
        </p>
        <a className="page-header__link" href="#glossary">
          <BookOpen size={15} weight="bold" aria-hidden="true" />
          How to read these results
        </a>
      </header>

      <LeaderboardExplorer
        initialRows={initialRows}
        families={snapshot.families.map((family) => ({ slug: family.slug, label: family.label }))}
        versions={versions}
        total={rows.length}
      />

      <div id="glossary" className="explorer-glossary">
        <Glossary title="Column and evidence glossary" />
      </div>
    </div>
  );
}
