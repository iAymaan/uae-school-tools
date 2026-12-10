export const fridayIsClosed = (day, period, last) => day === 4 && last > 0 && period >= last;
export function blockedSlots({ periods, blocked, fridayLast }) {
  const result = new Set(blocked);
  for (let p = 0; p < periods; p++) if (fridayIsClosed(4, p, fridayLast)) result.add(`4:${p}`);
  return [...result];
}
