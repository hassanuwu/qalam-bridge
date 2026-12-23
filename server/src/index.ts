// The Worker's entry point. The OAuth provider guards /mcp and serves sign-in (metadata, token endpoint);
// everything else, including /sync and /signed-out with their own device token, goes to the default handler.
import { OAuthProvider, type OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { handleAuthorize } from "./consent.ts";
import { MCP_RESOURCE, ORIGIN } from "./config.ts";
import { handleMcp } from "./mcp.ts";
import { checkFees } from "./fees.ts";
import { checkNoSync } from "./nosync.ts";
import { handleSignedOut } from "./signedout.ts";
import { handleSync } from "./sync.ts";

type ProviderEnv = Cloudflare.Env & { OAUTH_PROVIDER: OAuthHelpers };
const SCOPE = "attendance:read";

const provider = new OAuthProvider<ProviderEnv>({
  apiRoute: "/mcp",
  apiHandler: { fetch: (request, env) => handleMcp(request, env) },
  defaultHandler: {
    async fetch(request, env) {
      const { pathname } = new URL(request.url);
      if (pathname === "/sync" && request.method === "POST") return handleSync(request, env, fetch);
      if (pathname === "/signed-out" && request.method === "POST") return handleSignedOut(request, env, fetch);
      if (pathname === "/authorize") return handleAuthorize(request, env);
      return new Response("Not found", { status: 404 });
    },
  },
  authorizeEndpoint: "/authorize",
  tokenEndpoint: "/token",
  // No clientRegistrationEndpoint: Claude signs in with CIMD, so strangers cannot register clients.
  clientIdMetadataDocumentEnabled: true,
  clientIdMetadataDocumentFallback: false, // no stored copies, so CIMD lookups never write to KV
  scopesSupported: [SCOPE],
  requiredScopes: [SCOPE],
  resourceMetadata: { resource: MCP_RESOURCE, authorization_servers: [ORIGIN] },
});

export default {
  fetch: (request, env, ctx) => provider.fetch(request, env as ProviderEnv, ctx),
  // Runs every day at 19:00 Karachi: fee reminders every day, the no-sync warning on class days only.
  async scheduled(controller, env): Promise<void> {
    const now = controller.scheduledTime;
    const weekday = new Date(now + 5 * 60 * 60 * 1000).getUTCDay(); // Karachi: 0 is Sunday
    const noSync = weekday >= 1 && weekday <= 5 ? await checkNoSync(env, now, fetch) : "none";
    const fees = await checkFees(env, now, fetch);
    if (noSync === "failed" || fees === "failed") throw new Error("an alert could not be sent"); // shows as a failed run in the dashboard
  },
} satisfies ExportedHandler<Cloudflare.Env>;
