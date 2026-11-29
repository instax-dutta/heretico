import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const refresh = parse(readFileSync(".github/workflows/refresh.yml", "utf8"));
const dependabot = parse(readFileSync(".github/dependabot.yml", "utf8"));

function step(job: string, name: string) {
  return refresh.jobs[job].steps.find((candidate: { name?: string }) => candidate.name === name);
}

describe("refresh workflow regressions", () => {
  it("checks freshness against main after the refresh has pushed its snapshot", () => {
    const checkout = refresh.jobs["verify-freshness"].steps.find(
      (candidate: { uses?: string }) => candidate.uses?.startsWith("actions/checkout@"),
    );
    expect(checkout?.with?.ref).toBe("main");
  });

  it("fails the refresh when the new snapshot cannot be pushed", () => {
    const commit = step("refresh", "Commit refreshed snapshot");
    expect(commit.run).toMatch(/if ! git push; then[\s\S]*?exit 1/);
  });

  it("saves the link cache after the link gate has updated it", () => {
    const steps = refresh.jobs.refresh.steps as { name?: string; uses?: string }[];
    const save = steps.findIndex(
      (candidate) => candidate.name === "Save the crawl cache" || candidate.uses?.startsWith("actions/cache/save@"),
    );
    const links = steps.findIndex((candidate) => candidate.name === "Check HF links");
    expect(save).toBeGreaterThan(links);
  });

  it("stops proposing the TypeScript major that typescript-eslint rejects", () => {
    const npm = dependabot.updates.find(
      (update: { "package-ecosystem"?: string }) => update["package-ecosystem"] === "npm",
    );
    expect(npm.ignore).toContainEqual({
      "dependency-name": "typescript",
      "update-types": ["version-update:semver-major"],
    });
  });
});

describe("auto-merge policy regressions", () => {
  it("does not wait on its own check", () => {
    const workflow = parse(readFileSync(".github/workflows/dependabot-auto-merge.yml", "utf8"));
    const wait = workflow.jobs["auto-merge"].steps.find(
      (candidate: { name?: string }) => candidate.name === "Wait for CI, then merge only if it passed",
    );
    expect(wait.run).toContain('select(.name != "auto-merge")');
    expect(wait.run).not.toMatch(/^\s*gh pr checks --watch/m);
  });

  it("keeps workflow-editing bumps pending when the workflows token is absent", () => {
    const workflow = readFileSync(".github/workflows/dependabot-auto-merge.yml", "utf8");
    expect(workflow).toContain("AUTOMERGE_TOKEN");
    expect(workflow).toContain('startswith(".github/workflows/")');
  });
});
