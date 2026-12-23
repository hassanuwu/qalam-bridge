// /authorize: the page where Hassan lets Claude read his attendance, unlocked by the passphrase.
// The OAuth provider checks the client, redirect URI and PKCE; this page only decides yes or no.
import { AuthorizationError, CimdFetchError, type OAuthHelpers } from "@cloudflare/workers-oauth-provider";
import { clientAllowed, consentPage, message, OWNER_ID, PAGE_HEADERS } from "./consent-page.ts";
import { passphraseMatches } from "./passphrase.ts";

export async function handleAuthorize(request: Request, env: Cloudflare.Env & { OAUTH_PROVIDER: OAuthHelpers }): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER;
  try {
    if (request.method === "GET") {
      if (!clientAllowed(new URL(request.url).searchParams.get("client_id"))) return message(400, "This app is not allowed to connect.");
      const authRequest = await oauth.parseAuthRequest(request);
      const details = await oauth.describeConsent(authRequest);
      const consent = await oauth.beginConsent(authRequest);
      for (const [name, value] of Object.entries(PAGE_HEADERS)) consent.headers.set(name, value);
      return new Response(consentPage(details, consent.handle), { headers: consent.headers });
    }
    if (request.method !== "POST") return message(405, "Method not allowed.");

    const form = await request.formData();
    const handle = String(form.get("handle") ?? "");
    if (form.get("decision") !== "approve") {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }
    if (!(await passphraseMatches(String(form.get("passphrase") ?? ""), env.OWNER_PASSPHRASE_HASH))) {
      return message(403, "Wrong passphrase. Go back to Claude and connect again.");
    }
    const approved = await oauth.approveConsent(request, handle);
    const { redirectTo } = await oauth.completeAuthorization({
      request: approved.request, // from storage, not from the form
      userId: OWNER_ID,
      metadata: {},
      scope: approved.request.scope,
      props: {},
    });
    approved.headers.set("Location", redirectTo);
    return new Response(null, { status: 302, headers: approved.headers });
  } catch (error) {
    if (error instanceof AuthorizationError && error.redirectTo) return Response.redirect(error.redirectTo, 302);
    if (error instanceof AuthorizationError) return message(400, `${error.description} Go back to Claude and connect again.`);
    if (error instanceof CimdFetchError) return message(400, "This app could not be verified.");
    throw error;
  }
}
