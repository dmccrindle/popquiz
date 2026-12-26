import { fetchLiveJson } from "@/lib/featured-store";
import { emptyFeatured, serializeFeatured } from "@/lib/featured";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONTENT_TYPE = "application/json; charset=utf-8";

export async function GET() {
  try {
    const json = (await fetchLiveJson()) ?? serializeFeatured(emptyFeatured());
    return new Response(json, {
      headers: {
        "Content-Type": CONTENT_TYPE,
        "Cache-Control": "public, max-age=300",
        // Lets Vercel's edge absorb traffic instead of reading Firestore every time.
        "Vercel-CDN-Cache-Control": "max-age=60",
      },
    });
  } catch (e) {
    console.error("featured.json read failed:", e);
    // An error, not an empty file: the app then keeps its last good copy.
    return new Response(JSON.stringify({ error: "Temporarily unavailable." }), {
      status: 503,
      headers: { "Content-Type": CONTENT_TYPE, "Cache-Control": "no-store" },
    });
  }
}
