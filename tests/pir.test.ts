import { parsePir } from '../miniprogram/utils/pir';

describe('parsePir', () => {
  test.each([
    ['2', 0.02],
    ['2%', 0.02],
    ['0.02', 0.02],
    ['0.5%', 0.005],
    [' 1 % ', 0.01],
    ['0.5', 0.5],   // 无 %、≤ 1 → 视为小数；下游校验会 reject
  ])('parsePir(%j) === %p', (input, expected) => {
    expect(parsePir(input)).toBeCloseTo(expected as number, 6);
  });

  test('数字入参也支持', () => {
    expect(parsePir(2)).toBeCloseTo(0.02, 6);
  });

  test('非法输入抛错', () => {
    expect(() => parsePir('abc')).toThrow();
    expect(() => parsePir('-1')).toThrow();
    expect(() => parsePir('0')).toThrow();
    expect(() => parsePir('')).toThrow();
  });
});
