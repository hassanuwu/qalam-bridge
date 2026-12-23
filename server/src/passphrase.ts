// The approval page is unlocked by a generated passphrase of at least 8 random words (docs/decisions.md).
// Only its SHA-256 is stored (secret OWNER_PASSPHRASE_HASH, lowercase hex). That many random words cannot be
// guessed, so no slow hash or attempt counter is needed.

// Spaces and case do not matter, so a passphrase typed on a phone still matches.
export function normalizePassphrase(value: string): string {
  return value.trim().toLowerCase().split(/\s+/).join(" ");
}

async function sha256(value: string): Promise<ArrayBuffer> {
  return crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
}

export async function passphraseMatches(given: string, expectedHex: string): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(expectedHex)) throw new Error("OWNER_PASSPHRASE_HASH secret is not a SHA-256 hex digest");
  const expected = new Uint8Array(expectedHex.match(/../g)!.map((byte) => parseInt(byte, 16)));
  return crypto.subtle.timingSafeEqual(await sha256(normalizePassphrase(given)), expected);
}
