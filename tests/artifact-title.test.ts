import { describe, expect, it } from "vitest";
import { artifactTitle } from "@/lib/artifact-title";
import { getOrigin, getRepo } from "@/lib/dataset";

describe("artifactTitle", () => {
  it("uses the real origin, format, quant and author instead of the repository slug", () => {
    const repo = getRepo("claymorecrystal/gemma-4-12b-it-uncensored-GGUF")!;
    const origin = getOrigin(repo.originId!)!;
    expect(artifactTitle(repo, origin)).toBe(
      "Gemma 4 12B IT · GGUF · Q2_K · by claymorecrystal",
    );
  });

  it("uses the declared origin when the display name is unavailable", () => {
    const repo = getRepo("claymorecrystal/gemma-4-12b-it-uncensored-GGUF")!;
    expect(artifactTitle(repo, null)).toBe("Gemma 4 12B IT · GGUF · Q2_K · by claymorecrystal");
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
    expect(artifactTitle(repo, null)).toBe("Unresolved Model Heretic · GGUF + Safetensors · by author");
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
    expect(artifactTitle(repo, null)).toBe("Gemma 4 12B IT");
  });

  it("uses a real quantization from the repository name when the structured field is absent", () => {
    const repo = getRepo("00001a/gemma-4-26B-A4B-it-uncensored-heretic-ara-MLX-6bit-int6-affine")!;
    const origin = getOrigin(repo.originId!)!;
    expect(repo.quant).toBeNull();
    expect(artifactTitle(repo, origin)).toBe(
      "Gemma 4 26B A4B IT · MLX + Safetensors · INT6 affine (6-bit) · by 00001a",
    );
  });

  it("keeps a standalone 6Bit publisher label without inventing INT6", () => {
    const repo = getRepo("ailexleon/Dark-Nexus-27B-v3.0-uncensored-heretic-mlx-6Bit")!;
    const origin = getOrigin(repo.originId!)!;
    expect(repo.quant).toBeNull();
    expect(artifactTitle(repo, origin)).toBe(
      "Dark Nexus 27B v3.0 · MLX + Safetensors · 6-bit · by ailexleon",
    );
  });

  it("does not treat decimal name fragments as a 6-bit label", () => {
    const repo = {
      ...getRepo("ailexleon/Dark-Nexus-27B-v3.0-uncensored-heretic-mlx-6Bit")!,
      id: "author/model-2.6bit",
      originId: null,
      author: "author",
      formats: [],
      quant: null,
    };
    expect(artifactTitle(repo, null)).not.toContain("6-bit");
  });
});
