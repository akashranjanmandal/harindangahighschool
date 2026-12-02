import { readMedia } from "@/lib/media";
import { resize, variantOf } from "@/lib/media-resize";

const FOREVER = "public, max-age=31536000, immutable";

/* Streams an uploaded photo or document from the database.
   Content never changes for an id, so browsers and Cloudflare may cache it
   for a year — after the first visit, files load instantly.
   `?w=640` returns a smaller copy of a photo (Cloudflare only). */
export async function GET(req, { params }) {
  const { id } = await params;
  if (!/^[a-z0-9]{10,40}$/.test(id)) return new Response("Not found", { status: 404 });

  const variant = process.env.NEXT_PUBLIC_IMAGE_CDN === "worker" ? variantOf(req.url) : null;
  // Cloudflare's edge cache; absent elsewhere. It only stores on a custom domain.
  const cache = globalThis.caches?.default;
  const u = new URL(req.url);
  const key = `${u.origin}/media/${id}${variant ? `?w=${variant.width}&q=${variant.quality}` : ""}`;
  const hit = await cache?.match(key);
  if (hit) return hit;

  const file = await readMedia(id);
  if (!file) return new Response("Not found", { status: 404 });

  const small = variant && file.mime.startsWith("image/") ? await resize(file.body, variant) : null;
  const body = small || file.body;
  const res = new Response(body, {
    headers: {
      "Content-Type": small ? "image/webp" : file.mime,
      "Content-Length": String(body.byteLength),
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      // If resizing failed, don't let the full-size fallback stick for a year.
      "Cache-Control": variant && !small && file.mime.startsWith("image/") ? "public, max-age=300" : FOREVER,
      "X-Content-Type-Options": "nosniff",
    },
  });
  if (cache && (small || !variant)) await cache.put(key, res.clone());
  return res;
}
