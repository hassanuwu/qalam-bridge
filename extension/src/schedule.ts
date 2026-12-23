// When automatic checks run (docs/nust-permission.md). Change the times here only.
export const CHECK_EVERY_MINUTES = 15;
const CHECK_DAYS = [1, 2, 3, 4, 5]; // Monday to Friday
const CHECK_FROM = 8 * 60; // 08:00 Karachi, in minutes after midnight
const CHECK_UNTIL = 19 * 60; // 19:00 Karachi, not included

// Pakistan has no daylight saving, so a fixed +05:00 gives Karachi time.
export function isCheckTime(ms: number): boolean {
  const karachi = new Date(ms + 5 * 60 * 60 * 1000);
  const minute = karachi.getUTCHours() * 60 + karachi.getUTCMinutes();
  return CHECK_DAYS.includes(karachi.getUTCDay()) && minute >= CHECK_FROM && minute < CHECK_UNTIL;
}
