// The Worker's entry point. The OAuth provider guards /mcp and serves sign-in (metadata, token endpoint);
// everything else, including /sync with its own device token, goes to the default handler.
import { OAuthProvider, type OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { handleAuthorize } from "./consent.ts";
import { MCP_RESOURCE, ORIGIN } from "./config.ts";
import { handleMcp } from "./mcp.ts";
import { checkNoSync } from "./nosync.ts";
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
  async scheduled(controller, env): Promise<void> {
    const result = await checkNoSync(env, controller.scheduledTime, fetch);
    if (result === "failed") throw new Error("no-sync warning could not be sent"); // shows as a failed run in the dashboard
  },
} satisfies ExportedHandler<Cloudflare.Env>;
