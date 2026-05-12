export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function formatRelativeTime(ts: number, now: number = Date.now()): string {
  const today0 = startOfDay(now);
  const target0 = startOfDay(ts);
  const diffDays = Math.round((today0 - target0) / DAY_MS);

  if (diffDays === 0) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  if (diffDays === 1) return '昨天';
  if (diffDays === 2) return '前天';
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
