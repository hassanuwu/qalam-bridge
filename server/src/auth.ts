// Checks the device token in constant time: both sides are hashed to 32 bytes first,
// so neither the length nor the content of the real token leaks through timing.

async function sha256(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

export async function deviceTokenMatches(authorization: string | null, expected: string): Promise<boolean> {
  if (!expected) throw new Error("DEVICE_TOKEN secret is not set");
  const given = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : "";
  const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i]! ^ b[i]!;
  return difference === 0;
}
