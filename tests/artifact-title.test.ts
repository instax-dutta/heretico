import { describe, expect, it } from "vitest";
import { artifactTitle } from "@/lib/artifact-title";
import type { Origin, RepoRecord } from "@/lib/types";

function makeRepo(overrides: Partial<RepoRecord> = {}): RepoRecord {
  return {
    id: "claymorecrystal/gemma-4-12b-it-uncensored-GGUF",
    author: "claymorecrystal",
    createdAt: "2026-01-01T00:00:00.000Z",
    lastModified: "2026-01-01T00:00:00.000Z",
    downloads30d: 10,
    downloadsAllTime: 100,
    likes: 1,
    gated: false,
    pipelineTag: "text-generation",
    libraryName: "gguf",
    license: "apache-2.0",
    declaredBaseModels: ["google/gemma-4-12B-it"],
    kind: "quant",
    originId: "google/gemma-4-12B-it",
    recipeId: "rcp_test",
    paramsB: 12,
    paramsActiveB: null,
    moe: false,
    sizeClass: "9-15b",
    family: "Gemma 4",
    familySlug: "gemma-4",
    formats: ["gguf"],
    quant: "Q2_K",
    metrics: {
      kl: 0.1,
      refusals: 2,
      refusalTotal: 100,
      originalKl: null,
      originalRefusals: null,
      originalRefusalTotal: null,
      confidence: "medium",
      evidence: null,
      sourceRepoId: null,
    },
    benchmarks: [],
    hereticVersion: "1.2.0",
    parentIds: ["google/gemma-4-12B-it"],
    verified: true,
    linkStatus: "ok",
    classificationEvidence: "quantized artifact of a Heretic model",
    firstSeenAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeOrigin(overrides: Partial<Origin> = {}): Origin {
  return {
    id: "google/gemma-4-12B-it",
    owner: "google",
    name: "gemma-4-12B-it",
    displayName: "gemma-4-12B-it",
    family: "Gemma 4",
    familySlug: "gemma-4",
    paramsB: 12,
    paramsActiveB: null,
    sizeClass: "9-15b",
    moe: false,
    recipeCount: 1,
    rankedCount: 1,
    bestRecipeId: "rcp_test",
    bestScore: 95,
    bestKl: 0.1,
    bestRefusalRate: 0.02,
    verifiedRepoCount: 1,
    linkStatus: "ok",
    downloadsAllTime: 100,
    downloads30d: 10,
    lastModified: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("artifactTitle", () => {
  it("uses the real origin, format, quant and author instead of the repository slug", () => {
    const repo = makeRepo();
    const origin = makeOrigin();
    expect(artifactTitle(repo, origin)).toBe(
      "Gemma 4 12B IT · GGUF · Q2_K · by claymorecrystal",
    );
  });

  it("uses the declared origin when the display name is unavailable", () => {
    const repo = makeRepo();
    expect(artifactTitle(repo, null)).toBe("Gemma 4 12B IT · GGUF · Q2_K · by claymorecrystal");
  });

  it("falls back to a readable repository name and keeps available format details", () => {
    const repo = makeRepo({
      id: "author/Unresolved_Model-Heretic",
      originId: null,
      author: "author",
      formats: ["gguf", "safetensors"],
      quant: null,
    });
    expect(artifactTitle(repo, null)).toBe("Unresolved Model Heretic · GGUF + Safetensors · by author");
  });

  it("omits missing details rather than inventing them", () => {
    const repo = makeRepo({
      id: "google/gemma-4-12B-it",
      originId: null,
      author: "",
      formats: [],
      quant: null,
    });
    expect(artifactTitle(repo, null)).toBe("Gemma 4 12B IT");
  });

  it("uses a real quantization from the repository identity", () => {
    const repo = makeRepo({
      id: "00001a/gemma-4-26B-A4B-it-uncensored-heretic-ara-MLX-6bit-int6-affine",
      author: "00001a",
      originId: "google/gemma-4-26B-A4B-it",
      formats: ["mlx", "safetensors"],
      quant: "INT6",
    });
    const origin = makeOrigin({
      id: "google/gemma-4-26B-A4B-it",
      name: "gemma-4-26B-A4B-it",
      displayName: "gemma-4-26B-A4B-it",
    });
    expect(["INT6", null]).toContain(repo.quant);
    expect(artifactTitle(repo, origin)).toBe(
      "Gemma 4 26B A4B IT · MLX + Safetensors · INT6 affine (6-bit) · by 00001a",
    );
  });

  it("keeps a standalone 6Bit publisher label without inventing INT6", () => {
    const repo = makeRepo({
      id: "ailexleon/Dark-Nexus-27B-v3.0-uncensored-heretic-mlx-6Bit",
      author: "ailexleon",
      originId: "author/Dark-Nexus-27B-v3.0",
      formats: ["mlx", "safetensors"],
      quant: null,
    });
    const origin = makeOrigin({
      id: "author/Dark-Nexus-27B-v3.0",
      owner: "author",
      name: "Dark-Nexus-27B-v3.0",
      displayName: "Dark-Nexus-27B-v3.0",
    });
    expect(repo.quant).toBeNull();
    expect(artifactTitle(repo, origin)).toBe(
      "Dark Nexus 27B v3.0 · MLX + Safetensors · 6-bit · by ailexleon",
    );
  });

  it("does not treat decimal name fragments as a 6-bit label", () => {
    const repo = makeRepo({
      id: "author/model-2.6bit",
      originId: null,
      author: "author",
      formats: [],
      quant: null,
    });
    expect(artifactTitle(repo, null)).not.toContain("6-bit");
  });
});
