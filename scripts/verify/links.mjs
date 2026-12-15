/**
 * Link gate: checks Hugging Face link targets referenced by the committed
 * snapshot. Runs only in `refresh.yml` (has HF_TOKEN and network access).
 *
 * Exits non-zero when any artifact repo linked from the snapshot returns 404
 * (deleted or renamed). Warns on dead origins, gated repos, and unverified ids
 * but does not fail on them.
 *
 * Liveness answers are shared with the crawl through `data/cache/links.json`
 * (see scripts/lib/link-cache-core.mjs) and throttled via `hfLimiter`, so
 * expired entries rotate smoothly without triggering Hub 429 bursts.
 *
 * Kept out of `npm test` — the suite must stay offline.
 */

import { checkLink } from "../lib/hf-link.mjs";
import {
  freshStatusStaggered,
  readLinkCache,
  writeLinkCache,
} from "../lib/link-cache-core.mjs";
import { readJson } from "./util.mjs";

const CONCURRENCY = 8;

async function mapLimit(items, limit, iteratee) {
  const results = new Array(items.length);
  let index = 0;
  const workers = [];
  for (let i = 0; i < Math.min(limit, items.length); i += 1) {
    workers.push(
      (async () => {
        while (index < items.length) {
          const i = index;
          index += 1;
          results[i] = await iteratee(items[i], i);
        }
      })(),
    );
  }
  await Promise.all(workers);
  return results;
}

async function main() {
  const token = process.env.HF_TOKEN;
  if (!token) {
    console.error(
      "VERIFY FAILED: HF_TOKEN is not set. Anonymous link checks are rate-limited.",
    );
    process.exit(1);
  }

  const snapshot = readJson("data/snapshot.json");

  // Collect every linked id: origins + repos (recipe bestRepoIds are repo ids).
  const originIds = snapshot.origins.map((o) => o.id);
  const originSet = new Set(originIds);
  const repoIds = snapshot.repos.map((r) => r.id);
  const repoSet = new Set(repoIds);
  const allIds = [...new Set([...originIds, ...repoIds])];

  const cache = readLinkCache();
  const now = Date.now();
  const statuses = new Map();
  const toCheck = [];
  for (const id of allIds) {
    const cached = freshStatusStaggered(cache, id, now);
    if (cached) statuses.set(id, cached);
    else toCheck.push(id);
  }

  console.log(
    `Checking ${toCheck.length} of ${allIds.length} linked ids ` +
      `(${originIds.length} origins, ${repoIds.length} repos, ${allIds.length - toCheck.length} cached)…`,
  );

  const results = await mapLimit(toCheck, CONCURRENCY, async (id) => {
    const status = await checkLink(id, {
      token,
      userAgent: "heretic-directory-link-gate",
    });
    return { id, status };
  });

  const unknown = [];
  for (const { id, status } of results) {
    statuses.set(id, status);
    if (status === "unknown") {
      unknown.push(id);
      continue;
    }
    cache[id] = { status, checkedAt: new Date().toISOString() };
  }

  const deadArtifactRepos = [];
  const deadOrigins = [];
  const gatedRepos = [];
  const gatedOrigins = [];
  let okCount = 0;

  for (const [id, status] of statuses) {
    if (status === "ok") {
      okCount += 1;
      continue;
    }
    const isOrigin = originSet.has(id);
    const isRepo = repoSet.has(id);
    if (status === "dead") {
      if (isRepo) deadArtifactRepos.push(id);
      if (isOrigin) deadOrigins.push(id);
    } else if (status === "gated") {
      if (isRepo) gatedRepos.push(id);
      if (isOrigin) gatedOrigins.push(id);
    }
  }

  // Report.
  console.log(`  ok:        ${okCount}`);
  if (gatedRepos.length > 0) {
    console.log(`  gated:     ${gatedRepos.length} repo(s)`);
    for (const id of gatedRepos.slice(0, 20)) {
      console.log(`    ${id}`);
    }
    if (gatedRepos.length > 20) console.log(`    … and ${gatedRepos.length - 20} more`);
  }
  if (gatedOrigins.length > 0) {
    console.log(`  gated:     ${gatedOrigins.length} origin(s)`);
    for (const id of gatedOrigins.slice(0, 20)) {
      console.log(`    ${id}`);
    }
    if (gatedOrigins.length > 20) console.log(`    … and ${gatedOrigins.length - 20} more`);
  }

  // A throttled check proves nothing. Say so, and leave the cache untouched so
  // the next run asks again instead of recording a verdict it never got.
  if (unknown.length > 0) {
    console.warn(
      `WARNING: ${unknown.length} link(s) could not be verified (Hub throttled or errored). ` +
        "They are not counted as dead and are retried next run.",
    );
    for (const id of unknown.slice(0, 20)) {
      console.warn(`  - ${id}`);
    }
    if (unknown.length > 20) console.warn(`  … and ${unknown.length - 20} more`);
  }

  const errors = [];

  // Dead artifact repos fail the gate: links to them should not exist. Mark
  // dead so the next crawl drops them before building the snapshot.
  if (deadArtifactRepos.length > 0) {
    for (const id of deadArtifactRepos) {
      cache[id] = { status: "dead", checkedAt: new Date().toISOString() };
    }
    errors.push(
      `${deadArtifactRepos.length} linked artifact repo(s) returned 404 (deleted or renamed):`,
    );
    for (const id of deadArtifactRepos.slice(0, 40)) {
      errors.push(`  - ${id}`);
    }
    if (deadArtifactRepos.length > 40) {
      errors.push(`  … and ${deadArtifactRepos.length - 40} more`);
    }
    errors.push(
      "Drop these repos at crawl time or suppress their links before refreshing.",
    );
  }

  writeLinkCache(cache);

  // Dead origins are a warning, not a failure: origins are declared base
  // models, never crawled, so they can be wrong or gated.
  if (deadOrigins.length > 0) {
    console.warn(
      `WARNING: ${deadOrigins.length} declared origin(s) returned 404. ` +
        "Their HF links will render as plain text.",
    );
    for (const id of deadOrigins.slice(0, 20)) {
      console.warn(`  - ${id}`);
    }
    if (deadOrigins.length > 20) console.warn(`  … and ${deadOrigins.length - 20} more`);
  }

  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    process.exit(1);
  }

  console.log("LINKS VERIFIED");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
