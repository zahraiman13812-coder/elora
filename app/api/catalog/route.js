import { settings } from "../../../lib/control.js";
import { catalog, samples, config } from "../../../lib/catalog.js";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const rows = process.env.DATABASE_URL ? await catalog() : [];
    const { site } = await settings();
    const demo = !rows.length && site.sampleMode !== "off";
    const extras =
      site.sampleMode === "on" ||
      (site.sampleMode === "auto" && process.env.SHOW_SAMPLES === "true")
        ? samples.filter((s) => !rows.some((r) => r.slug === s.slug))
        : [];
    return Response.json(
      {
        products: demo ? samples : [...rows, ...extras],
        demo,
        config: demo
          ? { ...config(site), enabled: false, shipping: null }
          : config(site),
      },
      { headers },
    );
  } catch (e) {
    console.error("catalog unavailable", e.code);
    return Response.json(
      { error: "اتصال به کاتالوگ برقرار نشد." },
      { status: 503, headers },
    );
  }
}
