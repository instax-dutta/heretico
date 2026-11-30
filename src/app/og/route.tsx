import { ImageResponse } from "next/og";
import { SITE_HOST } from "@/lib/site";

export const dynamic = "force-static";
export const contentType = "image/png";

/**
 * The social card, generated from the snapshot so it can never advertise
 * numbers the site has moved past.
 *
 * This is a route handler rather than the `opengraph-image` file convention:
 * that convention emits its URL with a cache-busting query string, which
 * resolves to no file on a static host, so every share 404s its image. A route
 * handler emits a plain file that `scripts/build-og.ts` moves to /og.png.
 */
export async function GET() {
  const { getSnapshot } = await import("@/lib/dataset");
  const snapshot = getSnapshot();
  const n = (value: number) => value.toLocaleString("en-US");

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#07111f",
          color: "#eef3f8",
          padding: "56px 72px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                display: "flex",
                width: 64,
                height: 64,
                flexDirection: "column",
                justifyContent: "center",
                gap: 4,
                border: "1px solid #36516d",
                borderRadius: 12,
                background: "#07111f",
                padding: 12,
              }}
            >
              <div style={{ width: 36, height: 8, borderRadius: 3, background: "#ff7849" }} />
              <div style={{ width: 24, height: 8, borderRadius: 3, background: "#ff7849" }} />
              <div style={{ width: 8, height: 8, borderRadius: 3, background: "#74e2bd" }} />
            </div>
            <div style={{ display: "flex", fontSize: 30, letterSpacing: "-0.025em" }}>
              <span style={{ color: "#eef3f8", fontWeight: 650 }}>Heretic</span>
              <span style={{ color: "#8fa3b8", fontWeight: 450 }}>{" Directory"}</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              maxWidth: 1000,
              flexDirection: "column",
              fontSize: 74,
              fontWeight: 650,
              letterSpacing: "-0.035em",
              lineHeight: 1.02,
            }}
          >
            <span>Find the cleanest</span>
            <span>Heretic version of</span>
            <span>any open-weight model.</span>
          </div>

          <div
            style={{
              display: "flex",
              maxWidth: 920,
              color: "#8fa3b8",
              fontSize: 29,
              lineHeight: 1.3,
            }}
          >
            By how little the weights drifted, and how few refusals remain.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 72,
            borderTop: "1px solid #22364b",
            paddingTop: 24,
          }}
        >
          {[
            [n(snapshot.totals.origins), "Canonical base models", "#eef3f8"],
            [n(snapshot.totals.rankedRecipes), "Measured ablations", "#eef3f8"],
            [n(snapshot.totals.verifiedRepos), "Verified repositories", "#74e2bd"],
          ].map(([value, label, color]) => (
            <div key={label} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ color, fontSize: 46, fontWeight: 650, letterSpacing: "-0.03em" }}>
                {value}
              </div>
              <div style={{ color: "#8fa3b8", fontSize: 21 }}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 18 }}>
          <span style={{ color: "#8fa3b8" }}>
            Metrics are self-reported by each publisher and never re-measured.
          </span>
          <span style={{ color: "#ff7849", fontWeight: 600 }}>{SITE_HOST}</span>
        </div>

        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            right: 0,
            bottom: 0,
            left: 0,
            display: "flex",
            height: 12,
            alignItems: "flex-start",
            justifyContent: "space-between",
            borderTop: "1px solid #22364b",
          }}
        >
          {Array.from({ length: 13 }, (_, index) => (
            <div
              key={index}
              style={{ width: 1, height: index % 3 === 0 ? 8 : 4, background: "#36516d" }}
            />
          ))}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
