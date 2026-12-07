/** Plain-sentence facts about daily query counts. Days are [label, count], oldest first. */
export function busiestDays(days: [string, number][]) {
  const count = Math.max(0, ...days.map((d) => d[1]));
  return count > 0 ? { count, days: days.filter((d) => d[1] === count).map((d) => d[0]) } : null;
}
export function nameDays(names: string[]) {
  if (names.length < 2) return names[0] ?? "";
  return names.length > 3 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} more` : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
/** Compares the later half of the range with the half before it (an odd middle day is left out). */
export function usageTrend(days: [string, number][]) {
  const half = Math.floor(days.length / 2);
  const sum = (d: [string, number][]) => d.reduce((a, x) => a + x[1], 0);
  const before = sum(days.slice(0, half)), after = sum(days.slice(days.length - half));
  const verdict = after > before ? "Yes" : after < before ? "No" : "About the same";
  return `${verdict}: ${after} queries in the last ${half} days, against ${before} in the ${half} days before.`;
}
