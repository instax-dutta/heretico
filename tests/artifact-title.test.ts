import { describe, expect, it } from "vitest";
import { artifactTitle } from "@/lib/artifact-title";
import { getOrigin, getRepo } from "@/lib/dataset";

describe("artifactTitle", () => {
  it("uses the real origin, format, quant and author instead of the repository slug", () => {
    const repo = getRepo("claymorecrystal/gemma-4-12b-it-uncensored-GGUF")!;
    const origin = getOrigin(repo.originId!)!;
    expect(artifactTitle(repo, origin)).toBe(
      "gemma-4-12B-it · GGUF · Q2_K · by claymorecrystal",
    );
  });

  it("uses the declared origin when the display name is unavailable", () => {
    const repo = getRepo("claymorecrystal/gemma-4-12b-it-uncensored-GGUF")!;
    expect(artifactTitle(repo, null)).toBe("gemma-4-12B-it · GGUF · Q2_K · by claymorecrystal");
  });

  it("falls back to a readable repository name and keeps available format details", () => {
    const repo = {
      ...getRepo("claymorecrystal/gemma-4-12b-it-uncensored-GGUF")!,
      id: "author/Unresolved_Model-Heretic",
      originId: null,
      author: "author",
      formats: ["gguf", "safetensors"],
      quant: null,
    };
    expect(artifactTitle(repo, null)).toBe("Unresolved Model Heretic · GGUF +1 · by author");
  });

  it("omits missing details rather than inventing them", () => {
    const repo = {
      ...getRepo("claymorecrystal/gemma-4-12b-it-uncensored-GGUF")!,
      id: "google/gemma-4-12B-it",
      originId: null,
      author: "",
      formats: [],
      quant: null,
    };
    expect(artifactTitle(repo, null)).toBe("gemma 4 12B it");
  });
});
