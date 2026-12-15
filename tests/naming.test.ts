import { describe, expect, it } from "vitest";
import { formatParams } from "@/lib/format";
import {
  detectFormats,
  familyFor,
  parseParams,
  quantLabel,
  sizeClassFor,
} from "@/lib/naming";

describe("parseParams", () => {
  it.each([
    ["Qwen/Qwen3-4B-Instruct-2507", 4, null, false],
    ["Qwen/Qwen3.8-27B", 27, null, false],
    ["google/gemma-3-12b-it", 12, null, false],
    ["Qwen/Qwen3-30B-A3B", 30, 3, true],
    ["mistralai/Mixtral-8x7B-Instruct-v0.1", 56, 7, true],
    ["meta-llama/Llama-3.1-405B-Instruct", 405, null, false],
    ["openai/gpt-oss-20b", 20, null, false],
    ["google/gemma-4-E2B-it", 2, 2, false],
    ["jegreene/Swift-1.5-Qwen3.8-27B-heretic-GSQ-RCO-GGUF", 27, null, false],
    ["PocketDoc/Hemmingway-1", null, null, false],
    ["Qwen/Qwen2.5-7B-Instruct-1M", 7, null, false],
    ["zai-org/GLM-4.6", null, null, false],
  ])("%s -> %sB total / %sB active (moe=%s)", (name, total, active, moe) => {
    const result = parseParams(name);
    expect(result.totalB).toBe(total);
    expect(result.activeB).toBe(active);
    expect(result.moe).toBe(moe);
  });

  it("marks Gemma effective notation", () => {
    expect(parseParams("gemma-4-E4B-it").effective).toBe(true);
  });
});

describe("sizeClassFor", () => {
  it.each([
    [null, "unknown"],
    [0.5, "sub-1b"],
    [1, "1-4b"],
    [3.9, "1-4b"],
    [4, "4-9b"],
    [8.9, "4-9b"],
    [9, "9-15b"],
    [14.9, "9-15b"],
    [15, "15-32b"],
    [31, "15-32b"],
    [32, "32-70b"],
    [69, "32-70b"],
    [70, "70b-plus"],
    [405, "70b-plus"],
  ])("%s -> %s", (params, expected) => {
    expect(sizeClassFor(params as number | null)).toBe(expected);
  });
});

describe("familyFor", () => {
  it.each([
    ["Qwen/Qwen4-35B-A3B", "Qwen 4", "qwen-4"],
    ["OpenUncensored/Qwen4-35B-A3B-Uncensored", "Qwen 4", "qwen-4"],
    ["Pranavz/qwen-4b-2507-rp-mahou", "Qwen", "qwen"],
    ["Qwen/Qwen3.8-27B", "Qwen 3.8", "qwen-3-8"],
    ["OpenIntelligenceNet/Qwen-3.8-27B-Heretic", "Qwen 3.8", "qwen-3-8"],
    ["Qwen/Qwen3-8B", "Qwen 3", "qwen-3"],
    ["nightmedia/Qwen3-6B-HiveMind-Heretic-qx86-hi-mlx", "Qwen 3", "qwen-3"],
    ["Qwen/Qwen3-4B-Instruct-2507", "Qwen 3", "qwen-3"],
    ["ricoh-ai/Qwen-3-VL-Ricoh-8B-20260227", "Qwen 3", "qwen-3"],
    ["haniqwafi/qwen-2.5-coder-custom-16bit-heretic", "Qwen 2.5", "qwen-2-5"],
    ["addansee/Qwen1.5-1.8B-Chat-heretic", "Qwen 1.5", "qwen-1-5"],
    ["deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B", "Qwen", "qwen"],
    ["google/gemma-4-12b-it", "Gemma 4", "gemma-4"],
    ["google/gemma-3-12b-it", "Gemma 3", "gemma-3"],
    ["google/gemma-3n-E4B-it", "Gemma 3", "gemma-3"],
    ["google/medgemma-4b-it", "Gemma", "gemma"],
    ["google/medgemma-27b-it", "Gemma", "gemma"],
    ["google/functiongemma-270m-it", "Gemma", "gemma"],
    ["meta-llama/Llama-3.3-70B-Instruct", "Llama 3.3", "llama-3-3"],
    ["meta-llama/Llama-3.2-3B-Instruct", "Llama 3.2", "llama-3-2"],
    ["meta-llama/Llama-2-7b-chat-hf", "Llama 2", "llama-2"],
    ["mistralai/Mistral-Nemo-Instruct-2407", "Mistral Nemo", "mistral-nemo"],
    ["mistralai/Ministral-3-14B-Instruct-2512", "Ministral", "ministral"],
    ["microsoft/Phi-3.5-mini-instruct", "Phi 3", "phi-3"],
    ["deepseek-ai/DeepSeek-V4.1-Flash-1214", "DeepSeek V4.1", "deepseek-v4-1"],
    ["deepseek-ai/DeepSeek-V4-Flash-0731", "DeepSeek V4", "deepseek-v4"],
    ["deepseek-ai/DeepSeek-V2-Lite", "DeepSeek V2", "deepseek-v2"],
    ["zai-org/GLM-5.3-Flash", "GLM 5.3", "glm-5-3"],
    ["zai-org/GLM-5-Base", "GLM 5", "glm-5"],
    ["zai-org/GLM-4-32B-0414", "GLM 4", "glm-4"],
    ["LiquidAI/LFM3-1.7B", "LFM 3", "lfm-3"],
    ["LiquidAI/LFM2.5-1.2B-Instruct", "LFM 2.5", "lfm-2-5"],
    ["LiquidAI/LFM2-24B-A2B", "LFM 2", "lfm-2"],
    ["openbmb/MiniCPM5-2B", "MiniCPM 5", "minicpm-5"],
    ["Huihui-ai/Huihui-MiniCPM5-2B-abliterated", "MiniCPM 5", "minicpm-5"],
    ["openbmb/MiniCPM-V-4.7-35B-A3B", "MiniCPM", "minicpm"],
    ["Nanbeige/Nanbeige4.2-3B", "Nanbeige 4", "nanbeige-4"],
    ["AnkitAI/Parable-Nanbeige4.2-3B-Claude-Fable-5", "Nanbeige 4", "nanbeige-4"],
    ["llm-jp/llm-jp-4.1-32b-a3b-thinking", "LLM-jp", "llm-jp"],
    ["openai/gpt-oss-20b", "GPT-OSS", "gpt-oss"],
    ["PocketDoc/Hemmingway-1", "Hemmingway", "hemmingway"],
    ["Cydonia-24B-v4.3", "Cydonia", "cydonia"],
  ])("%s -> %s (%s)", (name, label, slug) => {
    expect(familyFor(name)).toEqual({ label, slug });
  });

  it("falls back to a stable token for unknown vendors", () => {
    expect(familyFor("acme/Widget-9B")).toEqual({ label: "Widget", slug: "widget" });
  });
});

describe("detectFormats", () => {
  it("derives formats from files, not just names", () => {
    expect(
      detectFormats({
        name: "mradermacher/Foo-GGUF",
        tags: ["gguf"],
        files: ["Foo-Q4_K_M.gguf", "Foo-Q8_0.gguf"],
      }),
    ).toEqual(["gguf"]);
  });

  it("detects mlx, fp8, lora and safetensors", () => {
    expect(
      detectFormats({ name: "x/Bar-mlx-8bit", tags: ["mlx"], files: ["model.safetensors"] }),
    ).toEqual(["mlx", "safetensors"]);
    expect(detectFormats({ name: "x/Baz-NVFP4", tags: [], files: ["model.safetensors"] })).toEqual([
      "nvfp4",
      "safetensors",
    ]);
    expect(
      detectFormats({ name: "x/Quux-LoRA", tags: [], files: ["adapter_config.json"] }),
    ).toEqual(["lora"]);
  });

  it("never returns an empty list", () => {
    expect(detectFormats({ name: "x/Plain", tags: [], files: ["config.json"] })).toEqual(["other"]);
  });
});

describe("quantLabel", () => {
  it("extracts common GGUF quant labels", () => {
    expect(quantLabel("Foo-IQ3_XS.gguf")).toBe("IQ3_XS");
    expect(quantLabel("Foo-Q4_K_M.gguf")).toBe("Q4_K_M");
    expect(quantLabel("Foo-Q8_0.gguf")).toBe("Q8_0");
    expect(quantLabel("Foo-BF16")).toBe("BF16");
    expect(quantLabel("Foo-6bit-int6-affine")).toBe("INT6");
    expect(quantLabel("no quant here")).toBeNull();
  });
});

describe("formatParams (lib/format)", () => {
  it("renders MoE and dense sizes", () => {
    expect(formatParams(30, 3, true)).toBe("30B · 3B active");
    expect(formatParams(4, null, false)).toBe("4B");
    expect(formatParams(null, null, false)).toBe("—");
  });
});
