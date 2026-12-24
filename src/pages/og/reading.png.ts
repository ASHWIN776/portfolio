import type { APIRoute } from "astro";
import { renderReadingImage } from "../../utils/og/timeline";

export const GET: APIRoute = async () =>
  new Response(new Uint8Array(await renderReadingImage()), {
    headers: { "Content-Type": "image/png" },
  });
