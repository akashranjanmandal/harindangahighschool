import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// Only these sizes are produced, so nobody can request endless variations.
const WIDTHS = [32, 48, 64, 96, 128, 256, 384, 480, 640, 828, 1080, 1280, 1600, 1920, 2400];
const QUALITIES = [70, 75, 82];

export function variantOf(url) {
  const p = new URL(url).searchParams;
  const width = Number(p.get("w"));
  if (!WIDTHS.includes(width)) return null;
  const q = Number(p.get("q"));
  return { width, quality: QUALITIES.includes(q) ? q : 75 };
}

/* Returns a smaller WebP copy using Cloudflare Images, or null if that
   is not possible, in which case the original is served. */
export async function resize(body, { width, quality }) {
  try {
    const { env } = getCloudflareContext();
    if (!env.IMAGES) return null;
    const out = await env.IMAGES.input(new Response(body).body)
      .transform({ width, fit: "scale-down" })
      .output({ format: "image/webp", quality });
    return await out.response().arrayBuffer();
  } catch (e) {
    console.error("resize failed", e);
    return null;
  }
}
