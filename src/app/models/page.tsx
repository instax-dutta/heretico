import type { Metadata } from "next";
import { BookOpen } from "@phosphor-icons/react/ssr";
import { Glossary } from "@/components/Glossary";
import { ModelExplorer } from "@/components/ModelExplorer";
import { getSnapshot } from "@/lib/dataset";

export const metadata: Metadata = {
  title: "Find a model",
  description:
    "Search the original model you already run. Every Heretic conversion and derivative is grouped under that canonical model.",
  alternates: { canonical: "/models/" },
};

export default function ModelsPage() {
  const snapshot = getSnapshot();
  const origins = [...snapshot.origins].sort(
    (a, b) => (b.bestScore ?? -1) - (a.bestScore ?? -1) || b.downloadsAllTime - a.downloadsAllTime,
  );

  return (
    <div className="explorer-page">
      <header className="page-header">
        <p className="eyebrow">Models</p>
        <h1>Find a model</h1>
        <p>
          Search the original model you already run. Every Heretic conversion and derivative is
          grouped under that canonical model.
        </p>
        <p className="page-header__helper">Search Qwen3-4B, not Qwen3-4B-Uncensored-Heretic.</p>
        <a className="page-header__link" href="#glossary">
          <BookOpen size={15} weight="bold" aria-hidden="true" />
          How to read these results
        </a>
      </header>

      <ModelExplorer
        initialOrigins={origins.slice(0, 100)}
        families={snapshot.families.map((family) => ({ slug: family.slug, label: family.label }))}
        total={origins.length}
      />

      <div id="glossary" className="explorer-glossary">
        <Glossary title="Column and evidence glossary" />
      </div>
    </div>
  );
}
