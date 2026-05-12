export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

// 把内部小数 PIR 格式化为带 % 的字符串（不含 % 符号本身）
//   0.02   → "2"
//   0.005  → "0.5"
//   0.0005 → "0.05"
// < 1% 时多保留 1 位小数防止精度丢失。
export function formatPirPercent(pir: number): string {
  const decimals = pir < 0.01 ? 2 : 1;
  return (pir * 100).toFixed(decimals).replace(/\.?0+$/, "");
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
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  if (diffDays === 1) return "昨天";
  if (diffDays === 2) return "前天";
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
