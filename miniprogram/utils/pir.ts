export function parsePir(input: string | number): number {
  const raw = typeof input === 'number' ? String(input) : input.trim();
  const hasPercent = raw.includes('%');
  const n = parseFloat(raw.replace(/\s|%/g, ''));
  if (!isFinite(n) || n <= 0) {
    throw new Error('PIR 必须是正数');
  }
  if (hasPercent) return n / 100;
  return n > 1 ? n / 100 : n;
}
