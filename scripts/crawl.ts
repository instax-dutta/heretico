/**
 * Crawl the Hugging Face Hub and write `data/raw.json` (metadata + parsed card).
 *
 * Incremental: a repo whose `sha` is unchanged reuses its cached parse, so a
 * refresh only fetches new or edited READMEs. Discovery (`/api/models`) provides
 * live repo existence and gated flags for discovered repos, while direct
 * `/api/models/<id>` verification runs on published origins and a rotating
 * slice of verified repos so the crawler never exhausts the Hub rate limit.
 *
 *   npm run crawl -- --limit 300          # dev sample
 *   npm run crawl -- --concurrency 8      # be gentle
 *   npm run crawl -- --refresh            # ignore the cache
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { discoverHereticModels, checkLink, fetchReadme, toRawRepo, type HFRawModel } from "./lib/hf";
import { mapLimit } from "./lib/pool";
import { loadCard, type CardCacheEntry } from "./lib/incremental";
import {
  freshStatusStaggered,
  pruneLinkCache,
  readLinkCache,
  selectOldestExpired,
  staggeredSeedTimestamp,
  writeLinkCache,
  type LinkCache,
} from "./lib/link-cache";
import { classifyRepos } from "../src/lib/ingest/classify";
import { parseCard } from "../src/lib/parse/card";
import type { LinkStatus, ParsedCard, RawRepo } from "../src/lib/types";

interface RawFile {
  crawledAt: string;
  discovery: { tagged: number; named: number };
  repos: (RawRepo & { discoveredBy: "tag" | "name"; hasReadme: boolean })[];
  cards: Record<string, ParsedCard | null>;
  /** Whether each published origin id resolves to a live HF page. */
  originLinkStatus: Record<string, LinkStatus>;
}

const ROOT = process.cwd();
const RAW_PATH = join(ROOT, "data", "raw.json");
const CACHE_DIR = join(ROOT, "data", "cache", "cards");
const MAX_REPO_LINK_CHECKS = 400;

function arg(name: string, fallback: string): string {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  return process.argv[index + 1] ?? fallback;
}

function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

function cachePath(id: string): string {
  return join(CACHE_DIR, `${id.replace(/[^A-Za-z0-9_.-]+/g, "__")}.json`);
}

function readCache(id: string): CardCacheEntry | null {
  const path = cachePath(id);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as CardCacheEntry;
  } catch {
    return null;
  }
}

function writeCache(id: string, value: CardCacheEntry): void {
  const path = cachePath(id);
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(value));
  renameSync(tmp, path);
}

async function main(): Promise<void> {
  const limit = Number(arg("limit", "0"));
  const concurrency = Math.max(1, Number(arg("concurrency", "15")) || 15);
  const linkConcurrency = Math.min(concurrency, 8);
  const refresh = flag("refresh");
  const token = process.env.HF_TOKEN;

  mkdirSync(CACHE_DIR, { recursive: true });

  console.log("Discovering Heretic models (tag pass, then name pass)…");
  const discovery = await discoverHereticModels({
    token,
    onPage: (count) => process.stdout.write(`  ${count} models\r`),
  });
  process.stdout.write("\n");

  let models: HFRawModel[] = discovery.merged;
  if (limit > 0) models = models.slice(0, limit);
  console.log(
    `Discovered ${discovery.tagged.length} tagged + ${discovery.named.length} named = ${discovery.merged.length} unique; enriching ${models.length}`,
  );
  // Anonymous Hub access is rate limited hard, and a 429 during the crawl drops
  // every repo whose README failed, which silently shrinks the published index.
  if (!token) {
    console.warn(
      "  ! HF_TOKEN is not set. The Hub will rate-limit this crawl and repos whose\n" +
        "    README fails are dropped from the index. Set the HF_TOKEN secret.",
    );
  }

  let reused = 0;
  let fetched = 0;
  let errors = 0;
  let linkDead = 0;
  let unverified = 0;
  let done = 0;
  const cards: Record<string, ParsedCard | null> = {};
  const repos: (RawFile["repos"][number] | undefined)[] = new Array(models.length);
  // One liveness answer per id, shared by repos and published origins.
  const linkCache: LinkCache = refresh ? {} : readLinkCache();
  const startedAt = Date.now();
  const remember = (id: string, status: LinkStatus): void => {
    linkCache[id] = { status, checkedAt: new Date().toISOString() };
  };

  await mapLimit(models, concurrency, async (model, index) => {
    const raw = toRawRepo(model);
    const cached = refresh ? null : readCache(raw.id);
    let card: ParsedCard | null = null;
    let result: import("./lib/incremental").CardLoaderResult | null = null;

    try {
      result = await loadCard(
        raw,
        cached,
        (id) => fetchReadme(id, { token }, model.siblings !== undefined ? raw.files : undefined),
        (markdown, options) =>
          parseCard(markdown, {
            selfId: options.selfId,
            declaredBaseModels: raw.declaredBaseModels,
          }),
      );
      card = result.card;
      if (result.fetched) {
        writeCache(raw.id, result.entry);
        fetched += 1;
      } else {
        if (result.entry !== cached) writeCache(raw.id, result.entry);
        reused += 1;
      }
    } catch (error) {
      // Leave the previous cache entry in place so a transient failure does not
      // turn a parsed repo into a missing one on the next run.
      errors += 1;
      console.warn(`\n  ! ${raw.id}: ${(error as Error).message}`);
      card = cached?.card ?? null;
    }

    // Discovery just returned this repo from `/api/models` with `gated` expanded.
    // Re-check directly only if it fetched a README (proving ok), was previously
    // marked dead, or wait for its rotating direct spot-check below.
    let linkStatus: LinkStatus;
    if (result?.fetched && result.entry.markdown != null) {
      linkStatus = "ok";
      remember(raw.id, "ok");
    } else if (linkCache[raw.id]?.status === "dead") {
      const checked = await checkLink(model.id, { token });
      if (checked === "dead") {
        remember(raw.id, "dead");
        linkDead += 1;
        done += 1;
        if (done % 100 === 0 || done === models.length) {
          process.stdout.write(
            `  ${done}/${models.length} repos (${fetched} fetched, ${reused} cached, ${errors} failed, ${linkDead} dead)\n`,
          );
        }
        return;
      }
      if (checked === "unknown") {
        unverified += 1;
        linkStatus = raw.gated ? "gated" : "ok";
      } else {
        linkStatus = checked;
        remember(raw.id, checked);
      }
    } else {
      const discoveryStatus: LinkStatus = raw.gated ? "gated" : "ok";
      const cachedStatus = refresh ? null : freshStatusStaggered(linkCache, raw.id, startedAt);
      if (cachedStatus) {
        linkStatus = raw.gated ? "gated" : cachedStatus;
      } else {
        linkStatus = discoveryStatus;
        if (!linkCache[raw.id]) {
          linkCache[raw.id] = {
            status: discoveryStatus,
            checkedAt: staggeredSeedTimestamp(raw.id, startedAt),
          };
        }
      }
    }

    raw.linkStatus = linkStatus;
    cards[raw.id] = card;
    repos[index] = {
      ...raw,
      discoveredBy: model.discoveredBy,
      hasReadme: card !== null,
    };

    // Workers finish out of order, so count completions rather than positions.
    done += 1;
    if (done % 100 === 0 || done === models.length) {
      process.stdout.write(
        `  ${done}/${models.length} repos (${fetched} fetched, ${reused} cached, ${errors} failed, ${linkDead} dead)\n`,
      );
    }
  });
  process.stdout.write("\n");

  let keptRepos = repos.filter((repo): repo is RawFile["repos"][number] => Boolean(repo));

  // Classify in memory so link checks target only verified repos and published
  // origins instead of wasting Hub quota on unpublished entries.
  const classifications = classifyRepos(
    keptRepos.map((repo) => ({ repo, card: cards[repo.id] ?? null })),
  );
  const verifiedRepos = keptRepos.filter((repo) => {
    const c = classifications.get(repo.id);
    return Boolean(c?.verified && c.originId);
  });
  const verifiedById = new Map(verifiedRepos.map((repo) => [repo.id, repo]));

  const repoChecks = refresh
    ? verifiedRepos.map((r) => r.id).slice(0, MAX_REPO_LINK_CHECKS)
    : selectOldestExpired(
        verifiedRepos.map((r) => r.id),
        linkCache,
        startedAt,
        MAX_REPO_LINK_CHECKS,
      );

  if (repoChecks.length > 0) {
    console.log(`Spot-checking ${repoChecks.length} of ${verifiedRepos.length} verified repo links…`);
    const deadSet = new Set<string>();
    await mapLimit(repoChecks, linkConcurrency, async (repoId) => {
      const status = await checkLink(repoId, { token });
      if (status === "unknown") {
        unverified += 1;
        return;
      }
      remember(repoId, status);
      if (status === "dead") {
        deadSet.add(repoId);
        linkDead += 1;
        return;
      }
      const record = verifiedById.get(repoId);
      if (record) record.linkStatus = status;
    });
    if (deadSet.size > 0) {
      keptRepos = keptRepos.filter((repo) => !deadSet.has(repo.id));
      for (const id of deadSet) delete cards[id];
    }
  }

  // Re-evaluate published origin ids after any dead-repo drop.
  const finalClassifications = classifyRepos(
    keptRepos.map((repo) => ({ repo, card: cards[repo.id] ?? null })),
  );
  const publishedOriginIds = new Set<string>();
  for (const repo of keptRepos) {
    const c = finalClassifications.get(repo.id);
    if (c?.verified && c.originId) publishedOriginIds.add(c.originId);
  }

  const originLinkStatus: Record<string, LinkStatus> = {};
  if (publishedOriginIds.size > 0) {
    const toCheck: string[] = [];
    for (const id of publishedOriginIds) {
      const cached = refresh ? null : freshStatusStaggered(linkCache, id, startedAt);
      if (cached) originLinkStatus[id] = cached;
      else toCheck.push(id);
    }
    if (toCheck.length > 0) {
      console.log(
        `Checking ${toCheck.length} published origin links (${publishedOriginIds.size - toCheck.length} cached)…`,
      );
      await mapLimit(toCheck, linkConcurrency, async (originId) => {
        const status = await checkLink(originId, { token });
        if (status === "unknown") {
          // Unverified, not dead: keep the last answer rather than claiming the
          // origin is gone, and leave it out of the cache so it retries.
          unverified += 1;
          originLinkStatus[originId] = linkCache[originId]?.status ?? "ok";
          return;
        }
        originLinkStatus[originId] = status;
        remember(originId, status);
      });
    } else {
      console.log(`Reused cached status for ${publishedOriginIds.size} published origin links.`);
    }
  }

  const activeIds = new Set<string>([
    ...keptRepos.map((repo) => repo.id),
    ...publishedOriginIds,
  ]);
  const prunedCache = pruneLinkCache(linkCache, activeIds, startedAt);

  const output: RawFile = {
    crawledAt: new Date().toISOString(),
    discovery: { tagged: discovery.tagged.length, named: discovery.named.length },
    repos: keptRepos,
    cards,
    originLinkStatus,
  };

  mkdirSync(dirname(RAW_PATH), { recursive: true });
  const tmp = `${RAW_PATH}.tmp`;
  writeFileSync(tmp, JSON.stringify(output));
  renameSync(tmp, RAW_PATH);
  writeLinkCache(prunedCache);
  console.log(
    `Wrote ${RAW_PATH} (${output.repos.length} repos, ${errors} fetch errors, ` +
      `${linkDead} dead dropped, ${unverified} unverified)`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
