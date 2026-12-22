// Attendance sums in whole numbers. The limit is 75% per course (NUST handbook, see docs/part-00-results.md).
// At or above the limit when 4A >= 3T. Can miss floor(4A/3) - T. Below it, attend 3T - 4A in a row.

export function describeAttendance(attended: number, total: number): string {
  if (total === 0) return "no classes yet.";
  const numbers = `${attended}/${total}, ${Math.floor((100 * attended) / total)}%.`;
  if (4 * attended >= 3 * total) {
    return `${numbers} Can miss ${Math.floor((4 * attended) / 3) - total} more.`;
  }
  return `${numbers} Below 75%: attend the next ${3 * total - 4 * attended} in a row.`;
}
