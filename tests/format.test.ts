import { round1, formatRelativeTime } from '../miniprogram/utils/format';

describe('round1', () => {
  test.each([
    [113.56, 113.6],
    [113.55, 113.6],
    [113.54, 113.5],
    [0.05, 0.1],   // 浮点：0.05 实际是 0.05000000000000000277…，仍向上
    [20, 20],
  ])('round1(%p) = %p', (input, expected) => {
    expect(round1(input)).toBe(expected);
  });
});

describe('formatRelativeTime', () => {
  // 固定参考时间 2026-05-12 14:00 本地
  const NOW = new Date('2026-05-12T14:00:00').getTime();

  test('今天 → HH:MM', () => {
    const t = new Date('2026-05-12T09:30:00').getTime();
    expect(formatRelativeTime(t, NOW)).toBe('09:30');
  });

  test('昨天 → 昨天', () => {
    const t = new Date('2026-05-11T20:00:00').getTime();
    expect(formatRelativeTime(t, NOW)).toBe('昨天');
  });

  test('前天 → 前天', () => {
    const t = new Date('2026-05-10T20:00:00').getTime();
    expect(formatRelativeTime(t, NOW)).toBe('前天');
  });

  test('更早 → M/D', () => {
    const t = new Date('2026-04-20T08:00:00').getTime();
    expect(formatRelativeTime(t, NOW)).toBe('4/20');
  });
});
