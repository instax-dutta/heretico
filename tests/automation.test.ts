import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";

const refresh = parse(readFileSync(".github/workflows/refresh.yml", "utf8"));
const dependabot = parse(readFileSync(".github/dependabot.yml", "utf8"));

function step(job: string, name: string) {
  return refresh.jobs[job].steps.find((candidate: { name?: string }) => candidate.name === name);
}

describe("refresh workflow regressions", () => {
  it("refreshes every 24 hours off redundant multi-tick cron scheduling", () => {
    expect(refresh.on.schedule[0].cron).toContain(",");
    const gate = step("cadence", "Is the snapshot due?");
    expect(gate.run).toContain("ageH >= 23");
    expect(gate.run).toContain("Number.isFinite(ageH)");
    expect(refresh.jobs.refresh.outputs.should_deploy).toBe(
      "${{ steps.changes.outputs.should_deploy }}",
    );
    expect(refresh.jobs.deploy.if).toBe("needs.refresh.outputs.should_deploy == 'true'");
  });

  it("verifies tests against the refreshed snapshot before committing", () => {
    const steps = refresh.jobs.refresh.steps as { name?: string; run?: string }[];
    const snapshot = steps.findIndex((candidate) => candidate.name === "Build snapshot");
    const postTest = steps.findIndex(
      (candidate) => candidate.name === "Verify tests against refreshed snapshot",
    );
    const commit = steps.findIndex((candidate) => candidate.name === "Commit refreshed snapshot");
    expect(postTest).toBeGreaterThan(snapshot);
    expect(commit).toBeGreaterThan(postTest);
  });

  it("cancels a stale in-flight refresh when new work lands", () => {
    expect(refresh.concurrency["cancel-in-progress"]).toBe(true);
  });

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

  it("checks Dependabot monthly and caps each ecosystem at one open PR", () => {
    const npm = dependabot.updates.find(
      (update: { "package-ecosystem"?: string }) => update["package-ecosystem"] === "npm",
    );
    const actions = dependabot.updates.find(
      (update: { "package-ecosystem"?: string }) => update["package-ecosystem"] === "github-actions",
    );
    expect(npm.schedule.interval).toBe("monthly");
    expect(actions.schedule.interval).toBe("monthly");
    expect(npm["open-pull-requests-limit"]).toBe(1);
    expect(actions["open-pull-requests-limit"]).toBe(1);
    expect(actions.groups.actions.patterns).toEqual(["*"]);
    expect(actions.groups.actions["update-types"]).toBeUndefined();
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
