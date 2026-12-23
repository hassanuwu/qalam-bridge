// POST /signed-out: the extension found Qalam signed out during an automatic check and has paused.
// It calls this once per pause, so Hassan's phone gets one alert instead of one every 15 minutes.
import { fireAlert } from "./alert.ts";
import { deviceTokenMatches } from "./auth.ts";
import type { SyncEnv } from "./sync.ts";

export const SIGNED_OUT_TEXT =
  "Qalam signed you out, so automatic checks have stopped. Sign in to Qalam on the laptop and press Sync now.";

export async function handleSignedOut(request: Request, env: SyncEnv, fetchFn: typeof fetch): Promise<Response> {
  if (!(await deviceTokenMatches(request.headers.get("Authorization"), env.DEVICE_TOKEN))) {
    return new Response("wrong or missing device token", { status: 401 });
  }
  const status = await fireAlert(env, SIGNED_OUT_TEXT, fetchFn);
  return new Response(null, { status: status === 200 ? 204 : 502 });
}
