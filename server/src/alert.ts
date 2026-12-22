// Starts one run of the Claude scheduled task, which notifies the phone.
// Request shape from https://platform.claude.com/docs/en/api/claude-code/routines-fire (checked 23 December 2026).

export type AlertEnv = {
  CLAUDE_TASK_URL: string;
  CLAUDE_TASK_TOKEN: string;
};

// Returns the HTTP status, or 0 when the request never got an answer. Only 200 means sent.
export async function fireAlert(env: AlertEnv, text: string, fetchFn: typeof fetch): Promise<number> {
  try {
    const response = await fetchFn(env.CLAUDE_TASK_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.CLAUDE_TASK_TOKEN}`,
        "anthropic-version": "2023-06-01",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    });
    await response.body?.cancel(); // the body is not needed; release the connection
    return response.status;
  } catch {
    return 0; // network failure: the caller keeps the alert pending
  }
}
