import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import FamilyPage, {
  dynamicParams as familyDynamicParams,
  generateStaticParams as familyStaticParams,
} from "@/app/families/[slug]/page";
import FamiliesPage from "@/app/families/page";
import HomePage from "@/app/page";
import MethodologyPage from "@/app/methodology/page";
import ModelPage, {
  dynamicParams as modelDynamicParams,
  generateMetadata as modelMetadata,
  generateStaticParams as modelStaticParams,
} from "@/app/models/[...id]/page";
import RepoPage, {
  dynamicParams as repoDynamicParams,
  generateMetadata as repoMetadata,
  generateStaticParams as repoStaticParams,
} from "@/app/repo/[...id]/page";
import { ArtifactList } from "@/components/ArtifactList";
import { EvidencePanel } from "@/components/EvidencePanel";
import { MethodologyNav } from "@/components/MethodologyNav";
import { PageIntro } from "@/components/PageIntro";
import {
  getFamily,
  getMeasuredRepos,
  getOrigin,
  getRecipe,
  getRepo,
  getReposForOrigin,
  getSnapshot,
  pathSegments,
} from "@/lib/dataset";
import { originHref, repoHref } from "@/lib/format";
import { SITE_URL } from "@/lib/site";

const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
const cssRules = Array.from(css.matchAll(/([^{}]+)\{([^{}]*)\}/g));

function text(markup: string): string {
  return markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function ruleBodies(selector: string): string[] {
  return cssRules
    .filter((rule) => rule[1].split(",").map((entry) => entry.trim()).includes(selector))
    .map((rule) => rule[2]);
}

function ruleBody(selector: string): string {
  return ruleBodies(selector)[0] ?? "";
}

function modelProps(id: string) {
  return { params: Promise.resolve({ id: pathSegments(id) }) } as Parameters<typeof ModelPage>[0];
}

function repoProps(id: string) {
  return { params: Promise.resolve({ id: pathSegments(id) }) } as Parameters<typeof RepoPage>[0];
}

function familyProps(slug: string) {
  return { params: Promise.resolve({ slug }) } as Parameters<typeof FamilyPage>[0];
}

describe("detail page primitives", () => {
  it("renders a semantic page introduction with supporting content", () => {
    const markup = renderToStaticMarkup(
      createElement(
        PageIntro,
        {
          title: "Model families",
          description: "Browse generations of the same model line.",
        },
        createElement("a", { href: "/models/" }, "Find a model"),
      ),
    );
    expect(markup).toContain('<header class="page-header page-intro"');
    expect(markup).toContain("<h1>Model families</h1>");
    expect(text(markup)).toContain("Browse generations of the same model line.");
    expect(markup).toContain('href="/models/"');
  });

  it("escapes evidence snippets and preserves dead and gated source behavior", () => {
    const dead = renderToStaticMarkup(
      // React 19's createElement types require required children in the props object.
      // eslint-disable-next-line react/no-children-prop
      createElement(EvidencePanel, {
        id: "dead-evidence",
        title: "Published metrics",
        evidence: "<unsafe & snippet>",
        sourceId: "author/dead-repo",
        sourceStatus: "dead",
        children: "Metrics",
      }),
    );
    expect(dead).toContain("&lt;unsafe &amp; snippet&gt;");
    expect(dead).not.toContain("https://huggingface.co/author/dead-repo");
    expect(text(dead)).toContain("Open source repository");

    const gated = renderToStaticMarkup(
      // eslint-disable-next-line react/no-children-prop
      createElement(EvidencePanel, {
        id: "gated-evidence",
        title: "Published metrics",
        sourceId: "author/gated-repo",
        sourceStatus: "gated",
        children: "Metrics",
      }),
    );
    expect(gated).toContain('href="https://huggingface.co/author/gated-repo"');
    expect(text(gated)).toContain("gated");
  });

  it("keeps artifact routes internal only for measured repositories", () => {
    const measured = getRepo("aasis001/Qwen2.5-1.5B-Instruct-heretic-ara")!;
    const unmeasured = {
      ...measured,
      id: "author/Unmeasured-Repo",
      metrics: { ...measured.metrics, confidence: "none" as const, kl: null, refusals: null },
      linkStatus: "dead" as const,
    };
    const invalid = {
      ...measured,
      id: "author/Invalid-Metrics",
      metrics: { ...measured.metrics, kl: Number.POSITIVE_INFINITY },
    };
    const markup = renderToStaticMarkup(
      createElement(ArtifactList, { repos: [measured, unmeasured, invalid] }),
    );
    expect(markup).toContain('class="artifact-desktop"');
    expect(markup).toContain('class="artifact-results"');
    expect(markup).toContain(`href="${repoHref(measured.id)}"`);
    expect(markup).not.toContain(`href="${repoHref(unmeasured.id)}"`);
    expect(markup).not.toContain("https://huggingface.co/author/unmeasured-repo");
    expect(text(markup)).toContain("Unmeasured-Repo");
    expect(text(markup)).toContain("aasis001");
    expect(markup.match(/Unavailable/g)?.length).toBeGreaterThanOrEqual(2);
    expect(markup).not.toContain("metric--compact");
  });

  it("keeps both artifact metric labels visible at mobile sizes", () => {
    expect(css).toMatch(/\.artifact-metrics \.metric__label\s*\{[^}]*display:\s*block;/);
    expect(css).toMatch(/\.artifact-metrics \.metric__label\s*\{[^}]*font-size:\s*12px;/);
  });

  it("keeps new mobile detail metadata at the 12px floor", () => {
    const selectors = [
      ".lineage-strip span",
      ".detail-summary .stat__label",
      ".detail-summary .stat__hint",
      ".evidence-facts dt",
      ".provenance-list dt",
      ".best-conversion__score .metric__label",
      ".best-conversion__score .metric__direction",
      ".best-conversion__metrics .metric__label",
      ".best-conversion__metrics .metric__direction",
      ".artifact-detail__metrics .metric__label",
      ".artifact-detail__metrics .metric__direction",
      ".family-row__facts dt",
      ".artifact-confidence",
      ".artifact-result__kind",
      ".artifact-date",
    ];
    for (const selector of selectors) {
      expect(ruleBodies(selector).some((body) => /font-size:\s*12px;/.test(body)), selector).toBe(true);
    }
  });

  it("links methodology navigation to every required section", () => {
    const markup = renderToStaticMarkup(createElement(MethodologyNav));
    expect(markup).toContain('aria-label="On this page"');
    for (const [id, label] of [
      ["plain-language", "In plain language"],
      ["ranked", "What gets ranked"],
      ["score", "The score"],
      ["best-pareto", "Best and Pareto"],
      ["verification", "Verification"],
      ["data-sources", "Data sources"],
      ["caveats", "Caveats"],
    ]) {
      expect(markup).toContain(`href="#${id}"`);
      expect(text(markup)).toContain(label);
    }
  });

  it("offsets methodology fragments below the sticky header", () => {
    expect(css).toMatch(/\.methodology-section\s*\{[^}]*scroll-margin-top:/);
  });

  it("keeps wide benchmark tables inside their scroll shell", () => {
    expect(css).toMatch(/\.benchmark-table table\s*\{[^}]*min-width:\s*560px;/);
    expect(css).not.toMatch(/\.benchmark-table\s*\{[^}]*min-width:/);
  });

  it("gives mobile artifact repository links a 44px touch target", () => {
    expect(css).toMatch(/\.artifact-result \.artifact-repo__name\s*\{[^}]*min-height:\s*44px;/);
    expect(css).toMatch(/\.artifact-result \.artifact-repo\s*\{[^}]*min-width:\s*0;/);
  });

  it("switches artifact ledgers from mobile rows to a desktop table", () => {
    expect(css).toMatch(/\.artifact-desktop\s*\{\s*display:\s*none;/);
    expect(css).toMatch(/\.artifact-results\s*\{\s*display:\s*grid;/);
    expect(css).toMatch(
      /@media\s*\(min-width:\s*900px\)\s*\{\s*\.artifact-desktop\s*\{\s*display:\s*block;\s*\}\s*\.artifact-results\s*\{\s*display:\s*none;/,
    );
  });
});

describe("home newcomer entry", () => {
  it("defines Heretic and abliteration before asking a newcomer to search", () => {
    const markup = renderToStaticMarkup(HomePage());
    expect(markup).toContain("Find the cleanest Heretic version of any open-weight model.");
    const definition = "Heretic is a tool that removes a model’s refusal behavior; abliteration is the name for that weight-changing process.";
    expect(markup).toContain(definition);
    expect(markup.indexOf(definition)).toBeLessThan(markup.indexOf('id="home-model-search"'));
    expect(markup).toContain("New here?");
    expect(markup).toContain('href="/methodology/#plain-language"');
  });
});

describe("family directory pages", () => {
  it("renders a bounded, searchable family directory rather than every group", () => {
    const markup = renderToStaticMarkup(FamiliesPage());
    expect(markup.match(/class="family-row"/g)).toHaveLength(24);
    expect(markup).toContain('type="search"');
    expect(markup).toContain("Search families");
    expect(markup).toContain('aria-label="Pagination"');
    expect(text(markup)).toContain("Page 1 of");
  });

  it("renders an editorial family index with measured counts and two-decimal top reported scores", () => {
    const markup = renderToStaticMarkup(FamiliesPage());
    const family = getFamily("qwen-3-5")!;
    const topReported = family.bestRecipeId ? getRecipe(family.bestRecipeId) : null;
    expect(markup).toContain("Model families");
    expect(markup).toContain('href="/families/qwen-3-5/"');
    expect(text(markup)).toContain(`${family.originCount} models`);
    expect(text(markup)).toContain(`${family.rankedRecipeCount} ranked conversions`);
    expect(text(markup)).toContain("Top reported score");
    expect(topReported).not.toBeNull();
    expect(text(markup)).toContain(topReported!.score.toFixed(2));
    expect(text(markup)).toContain("single model each");
    expect(markup).not.toContain("family-tile");
  });

  it("does not label an unverified raw top score as a verified family best", () => {
    const family = getFamily("qwen-3")!;
    const topReported = getRecipe(family.bestRecipeId!)!;
    expect(topReported.score).toBe(100);
    expect(topReported.verification).toBe("unverified");
    expect(topReported.bestPick).toBe(false);

    const verifiedBest = getSnapshot().recipes.find((recipe) => recipe.id === "rcp_0e56b993")!;
    expect(verifiedBest.score).toBe(98.93);
    expect(verifiedBest.verification).toBe("verified");
    expect(verifiedBest.bestPick).toBe(true);

    for (const markup of [
      renderToStaticMarkup(FamiliesPage()),
      renderToStaticMarkup(HomePage()),
    ]) {
      expect(text(markup)).toContain("Top reported score");
      expect(text(markup)).not.toContain("Best score");
      expect(text(markup)).toContain("100.00");
    }
  });

  it("renders best-per-model evidence, the full model list, and the unmeasured state", async () => {
    const markup = renderToStaticMarkup(await FamilyPage(familyProps("qwen-3-5")));
    expect(text(markup)).toContain("Best conversion per model");
    expect(text(markup)).toContain("All models in this family");
    expect(text(markup)).toContain(
      "These models have conversions, but their publishers did not report both KL and refusal numbers.",
    );
    expect(markup).toContain("recipe-desktop");
    expect(markup).toContain('href="/models/qwen/qwen3.5-0.8b/"');
    expect(markup).toContain('href="/methodology/"');
    expect(markup).toContain("<details class=\"panel unmeasured-panel\"");
    expect(markup).toContain("Search models in this family");
    expect(markup.match(/class="model-directory"/g)).toHaveLength(2);
  });

  it("uses the measured-but-unverified empty state when a family has no verified best", async () => {
    const markup = renderToStaticMarkup(await FamilyPage(familyProps("goetia")));
    expect(text(markup)).toContain(
      "Measurements exist, but no conversion has enough provenance for a verified best recommendation.",
    );
    expect(text(markup)).not.toContain(
      "No model in this family has both published KL and refusal numbers.",
    );
  });

  it("does not list measured but unverified origins as unmeasured", async () => {
    const measured = getOrigin("Qwen/Qwen3-32B")!;
    expect(measured.bestRecipeId).toBeNull();
    expect(measured.recipeCount).toBeGreaterThan(0);
    const markup = renderToStaticMarkup(await FamilyPage(familyProps("qwen-3")));
    const panel = markup.match(
      /<details class="panel unmeasured-panel"[\s\S]*?<\/details>/,
    )?.[0];
    expect(panel).toBeDefined();
    expect(text(panel!)).not.toMatch(/(?:^|, )Qwen3-32B(?:,|$)/);
  });

  it("does not offer a measured-model search when the family has no measurements", async () => {
    const family = getSnapshot().families.find(
      (candidate) => candidate.originCount > 0 && candidate.rankedRecipeCount === 0,
    );
    expect(family).toBeDefined();
    const markup = renderToStaticMarkup(await FamilyPage(familyProps(family!.slug)));
    expect(text(markup)).toContain("No measured models in this family");
    expect(markup).not.toContain("Search models in this family");
    expect(markup).toContain("<details class=\"panel unmeasured-panel\"");
  });

  it("keeps family routes static, closed, and lowercase", () => {
    expect(familyDynamicParams).toBe(false);
    expect(familyStaticParams()).toContainEqual({ slug: "qwen-3-5" });
  });
});

describe("model detail page", () => {
  const origin = getOrigin("Nanbeige/Nanbeige4.1-3B")!;

  it("renders lineage, best evidence, measured versions, and the artifact ledger", async () => {
    const markup = renderToStaticMarkup(await ModelPage(modelProps(origin.id)));
    const best = getRecipe(origin.bestRecipeId!)!;
    const allRepoCount = getReposForOrigin(origin.id).length;
    expect(best.repoIds.length).not.toBe(allRepoCount);
    expect(text(markup)).toContain("Best verified conversion");
    expect(text(markup)).toContain("Base model");
    expect(text(markup)).toContain("Conversion");
    expect(text(markup)).toContain("Artifacts in this conversion");
    expect(text(markup)).toContain(`${best.repoIds.length} repositories`);
    expect(text(markup)).not.toContain(`Downloadable artifacts ${allRepoCount} repositories`);
    expect(text(markup)).toContain("All measured versions");
    expect(text(markup)).toContain("Artifacts");
    expect(text(markup)).toContain(
      "Metrics are published by the author. Score measures conversion cleanliness, not model capability.",
    );
    expect(markup).toContain("metric--score");
    expect(markup).toContain("artifact-desktop");
  });

  it("distinguishes measured but unverified models from unmeasured models", async () => {
    const measured = getOrigin("Qwen/Qwen3-32B")!;
    expect(measured.bestRecipeId).toBeNull();
    expect(measured.recipeCount).toBeGreaterThan(0);
    const markup = renderToStaticMarkup(await ModelPage(modelProps(measured.id)));
    expect(text(markup)).toContain("No verified best conversion");
    expect(text(markup)).toContain("All measured versions");
    expect(text(markup)).toContain("No verified best");
    expect(text(markup)).not.toContain("No measured conversion");
    expect(text(markup)).not.toContain("No ranked conversion yet");
    expect(text(markup)).not.toContain(
      "No Heretic conversion of this model has published KL and refusal numbers yet",
    );
    expect(markup).not.toContain("Best verified conversion");
    expect(markup).toContain("artifact-results");
  });

  it("keeps a truly unmeasured model explicit without inventing a best conversion", async () => {
    const unmeasured = getSnapshot().origins.find(
      (candidate) => candidate.recipeCount === 0 && getReposForOrigin(candidate.id).length > 0,
    );
    expect(unmeasured).toBeDefined();
    const markup = renderToStaticMarkup(await ModelPage(modelProps(unmeasured!.id)));
    expect(text(markup)).toContain("No measured conversion yet");
    expect(text(markup)).toContain("cannot be ranked");
    expect(text(markup)).toContain("No measured conversion");
    expect(markup).not.toContain("Best verified conversion");
    expect(markup).toContain("artifact-results");
  });

  it("preserves the Dataset JSON-LD and lowercase canonical URL", async () => {
    const markup = renderToStaticMarkup(await ModelPage(modelProps(origin.id)));
    const json = markup.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    expect(json).toBeDefined();
    const dataset = JSON.parse(json!);
    expect(dataset["@type"]).toBe("Dataset");
    expect(dataset.url).toBe(`${SITE_URL}${originHref(origin.id)}`);
    expect(dataset.dateModified).toBe(getSnapshot().updatedAt);
  });

  it("keeps two-decimal score evidence in metadata", async () => {
    const metadata = await modelMetadata(modelProps(origin.id));
    expect(metadata.alternates?.canonical).toBe(originHref(origin.id));
    expect(metadata.description).toContain("99.99/100");
    expect(metadata.description).not.toContain("100.0/100");
  });

  it("keeps model routes static, closed, and lowercase", () => {
    expect(modelDynamicParams).toBe(false);
    expect(modelStaticParams()).toContainEqual({ id: ["nanbeige", "nanbeige4.1-3b"] });
  });
});

describe("artifact and methodology pages", () => {
  it("renders published metrics, provenance, verbatim evidence, benchmarks, and lineage", async () => {
    const repo = getRepo("aasis001/Qwen2.5-1.5B-Instruct-heretic-ara")!;
    const markup = renderToStaticMarkup(await RepoPage(repoProps(repo.id)));
    expect(text(markup)).toContain("Published metrics");
    expect(text(markup)).toContain("Provenance");
    expect(text(markup)).toContain("Base model");
    expect(text(markup)).toContain("Conversion");
    expect(text(markup)).toContain("Artifact");
    expect(markup).toContain(repo.metrics.evidence!);
    expect(text(markup)).toContain("Published benchmarks");
    expect(text(markup)).toContain("These never affect the ranking.");
    expect(text(markup)).toContain(
      "Metrics are self-reported by the publisher; the directory does not re-run evaluations.",
    );
    expect(markup).toContain("metric--kl");
    expect(markup).toMatch(
      /<div class="table-shell benchmark-table" tabindex="0" role="region" aria-label="Published benchmark comparison">/,
    );
  });

  it("renders a human-readable artifact H1 and keeps the full repository id secondary", async () => {
    const repo = getRepo("claymorecrystal/gemma-4-12b-it-uncensored-GGUF")!;
    const markup = renderToStaticMarkup(await RepoPage(repoProps(repo.id)));
    expect(markup).toContain(
      "<h1>Gemma 4 12B IT · GGUF · Q2_K · by claymorecrystal</h1>",
    );
    expect(markup).toContain('<span class="page-intro__canonical">claymorecrystal/gemma-4-12b-it-uncensored-GGUF</span>');
    const metadata = await repoMetadata(repoProps(repo.id));
    expect(metadata.title).toBe(
      "Gemma 4 12B IT · GGUF · Q2_K · by claymorecrystal - claymorecrystal/gemma-4-12b-it-uncensored-GGUF",
    );
  });

  it("keeps metadata titles unique when readable artifact titles collide", async () => {
    const first = getRepo("mradermacher/Ada-Gemma-4-26B-A4B-it-abliterated-i1-GGUF")!;
    const second = getRepo("mradermacher/Boulesis-26B-A4B-i1-GGUF")!;
    const firstMetadata = await repoMetadata(repoProps(first.id));
    const secondMetadata = await repoMetadata(repoProps(second.id));
    expect(firstMetadata.title).not.toBe(secondMetadata.title);
    expect(firstMetadata.title).toContain(first.id);
    expect(secondMetadata.title).toContain(second.id);
  });

  it("never invents a denominator for a real artifact with a null original total", async () => {
    const repo = getRepo("claymorecrystal/gemma-4-12b-it-uncensored-GGUF")!;
    expect(repo.metrics.originalRefusals).toBe(99);
    expect(repo.metrics.originalRefusalTotal).toBeNull();
    const markup = renderToStaticMarkup(await RepoPage(repoProps(repo.id)));
    expect(markup).toContain("<dt>Original refusals</dt><dd>99</dd>");
    expect(markup).not.toContain("99/100");
  });

  it("preserves artifact metadata, static params, and lowercase canonical paths", async () => {
    const repo = getMeasuredRepos()[0];
    const metadata = await repoMetadata(repoProps(repo.id));
    expect(repoDynamicParams).toBe(false);
    expect(metadata.alternates?.canonical).toBe(repoHref(repo.id));
    expect(repoStaticParams()).toContainEqual({ id: pathSegments(repo.id) });
  });

  it("renders the methodology guide without changing the score formula", () => {
    const markup = renderToStaticMarkup(MethodologyPage());
    expect(text(markup)).toContain("How ranking works");
    expect(text(markup)).toContain("The score");
    expect(text(markup)).toContain("Pareto");
    expect(markup).toContain(
      "score     = 100 × (0.5 × (1 − rate) + 0.5 × retention)",
    );
    expect(markup).toMatch(
      /<pre class="formula-panel" tabindex="0" role="region" aria-label="Conversion score formula">/,
    );
    expect(markup).toContain('id="plain-language"');
    expect(markup).toContain('id="data-sources"');
    expect(text(markup)).toContain("The directory never re-runs an evaluation");
    expect(text(markup)).toContain(
      "shows a best verified version when the published provenance supports one",
    );
    expect(text(markup)).not.toContain("best verified version of every model");
    expect(ruleBody(".methodology-guide")).toMatch(/max-width:\s*50ch;/);
    expect(ruleBody(".formula-panel")).toMatch(/max-width:\s*100%;/);
    expect(ruleBodies(".methodology-callout").some((body) => /max-width:\s*100%;/.test(body))).toBe(true);
  });
});
