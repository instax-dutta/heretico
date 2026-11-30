import { createServer } from "node:http";
import { existsSync, readdirSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { assert, readJson, run } from "./util.mjs";

if (process.env.SMOKE_SKIP_BUILD === "1" && existsSync(path.resolve("out"))) {
  console.log("SMOKE_SKIP_BUILD=1: using existing out/ export.");
} else {
  run("npm", ["run", "build"]);
}

const OUT = path.resolve("out");
const snapshot = readJson("data/snapshot.json");
assert(existsSync(OUT), "next build did not produce out/");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".json": "application/json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    let file = path.join(OUT, pathname);
    if (pathname.endsWith("/")) file = path.join(file, "index.html");
    if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`;
    if (!existsSync(file)) {
      response.writeHead(404, { "content-type": "text/plain" });
      response.end("not found");
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
    response.end(body);
  } catch (error) {
    response.writeHead(500, { "content-type": "text/plain" });
    response.end(String(error));
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

async function get(pathname) {
  const response = await fetch(`${base}${pathname}`);
  const body = await response.text();
  return { status: response.status, body };
}

try {
  const checks = [
    [
      "/",
      [
        "Find the cleanest Heretic version",
        "og.png?v=",
        "Cleanest conversions",
        "Browse by model family",
        "What these numbers can and cannot say",
        "Plain-language glossary",
      ],
    ],
    ["/leaderboard/", ["Leaderboard", "ranked conversions", "KL"]],
    ["/models/", ["Models", "Best score"]],
    ["/families/", ["Model families", "ranked conversions"]],
    ["/methodology/", ["How ranking works", "The score", "Pareto"]],
  ];

  for (const [url, needles] of checks) {
    const { status, body } = await get(url);
    assert(status === 200, `${url} returned ${status}`);
    for (const needle of needles) {
      assert(body.includes(needle), `${url} is missing "${needle}"`);
    }
  }

  for (const url of ["/", "/methodology/"]) {
    const { body } = await get(url);
    assert(body.includes("With gratitude to p-e-w"), `${url} is missing the farewell notice`);
    assert(
      body.includes("https://github.com/p-e-w/heretic/issues/601"),
      `${url} is missing the farewell notice link`,
    );
  }

  const dataResponse = await fetch(`${base}/data/index.json`);
  assert(dataResponse.ok, "browser index is not served");
  const browserIndex = await dataResponse.json();
  assert(browserIndex.recipes.length === snapshot.recipes.length, "browser index is truncated");
  assert(browserIndex.origins.length === snapshot.origins.length, "browser index lacks origins");

  const rankedOrigin = snapshot.origins.find((origin) => origin.bestRecipeId);
  assert(rankedOrigin, "no ranked origin to smoke test");
  const originPage = await get(`/models/${rankedOrigin.id.toLowerCase()}/`);
  assert(originPage.status === 200, `model page returned ${originPage.status}`);
  assert(originPage.body.includes("Best verified conversion"), "model page is missing the best conversion block");
  assert(
    originPage.body.includes(rankedOrigin.displayName),
    "model page does not render the model name",
  );

  const repo = snapshot.repos[0];
  const repoPage = await get(`/repo/${repo.id.toLowerCase()}/`);
  assert(repoPage.status === 200, `repo page returned ${repoPage.status}`);
  assert(repoPage.body.includes("Published metrics"), "repo page is missing the metrics block");
  assert(repoPage.body.includes(repo.id.split("/").pop()), "repo page does not render the repo name");

  const family = snapshot.families[0];
  const familyPage = await get(`/families/${family.slug}/`);
  assert(familyPage.status === 200, `family page returned ${familyPage.status}`);
  assert(familyPage.body.includes(family.label), "family page does not render the family label");

  const missing = await get("/models/does/not/exist/");
  assert(missing.status === 404, "unknown model route must 404");

  // GitHub Pages refuses to publish a site larger than 1 GB. The export grows
  // with the index (roughly 1 MB a day), so hitting the wall should be a warning
  // with time to act, not a deploy that fails with no explanation.
  function walk(dir) {
    let bytes = 0;
    let files = 0;
    let payloads = 0;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const nested = walk(full);
        bytes += nested.bytes;
        files += nested.files;
        payloads += nested.payloads;
      } else if (entry.isFile()) {
        bytes += statSync(full).size;
        files += 1;
        if (entry.name === "index.txt" || (entry.name.startsWith("__next.") && entry.name.endsWith(".txt"))) {
          payloads += 1;
        }
      }
    }
    return { bytes, files, payloads };
  }
  const { bytes, files, payloads } = walk(OUT);
  const sizeMb = bytes / (1024 * 1024);
  console.log(
    `Export is ${sizeMb.toFixed(0)} MB across ${files} files (GitHub Pages caps a site at 1024 MB).`,
  );

  // `scripts/prune-rsc-payloads.ts` deletes these so the export fits the host.
  // They come back if the prune stops running, or if a `<Link>` is reintroduced
  // and quietly depends on files that no longer exist.
  if (payloads > 0) {
    assert(
      false,
      `${payloads} RSC payload files are still in the export. ` +
        `The prune did not run, or next/link came back: internal navigation must use plain anchors.`,
    );
  }
  for (const required of ["llms.txt", "robots.txt"]) {
    assert(existsSync(path.join(OUT, required)), `out/${required} was pruned but must be published`);
  }
  if (sizeMb > 900) {
    assert(
      false,
      `The export is ${sizeMb.toFixed(0)} MB, inside 124 MB of the GitHub Pages cap. ` +
        `Drop the /repo/ pages for inherited-metric artifacts or move to a host without the limit.`,
    );
  }
  if (sizeMb > 700) {
    console.log(
      `::warning::Export is ${sizeMb.toFixed(0)} MB of the 1024 MB GitHub Pages cap. ` +
        `At the current growth that is a few months of headroom.`,
    );
  }

  console.log(`App smoke checked ${checks.length + 5} routes against ${snapshot.totals.origins} origins.`);
  console.log("APP SMOKE PASSED");
} finally {
  server.close();
}
