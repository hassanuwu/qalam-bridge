// The Worker's entry point: sends each request to its handler, and runs the daily check.
import { checkNoSync } from "./nosync.ts";
import { handleSync } from "./sync.ts";

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/sync" && request.method === "POST") return handleSync(request, env, fetch);
    return new Response("Not found", { status: 404 });
  },
  async scheduled(controller, env): Promise<void> {
    const result = await checkNoSync(env, controller.scheduledTime, fetch);
    if (result === "failed") throw new Error("no-sync warning could not be sent"); // shows as a failed run in the dashboard
  },
} satisfies ExportedHandler<Cloudflare.Env>;
