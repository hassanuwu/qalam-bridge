// The Worker's entry point: sends each request to its handler.
import { handleSync } from "./sync.ts";

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/sync" && request.method === "POST") return handleSync(request, env, fetch);
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Cloudflare.Env>;
