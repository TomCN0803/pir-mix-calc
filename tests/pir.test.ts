import {
  parsePir,
  calcPrecise,
  predictQ,
  recommendD,
  calcEstimate,
} from "../miniprogram/utils/pir";

describe("parsePir", () => {
  test.each([
    ["2", 0.02],
    ["2%", 0.02],
    ["0.02", 0.02],
    ["0.5%", 0.005],
    [" 1 % ", 0.01],
    ["0.5", 0.5], // 无 %、≤ 1 → 视为小数；下游校验会 reject
  ])("parsePir(%j) === %p", (input, expected) => {
    expect(parsePir(input)).toBeCloseTo(expected as number, 6);
  });

  test("数字入参也支持", () => {
    expect(parsePir(2)).toBeCloseTo(0.02, 6);
  });

  test("非法输入抛错", () => {
    expect(() => parsePir("abc")).toThrow();
    expect(() => parsePir("-1")).toThrow();
    expect(() => parsePir("0")).toThrow();
    expect(() => parsePir("")).toThrow();
  });
});

describe("calcPrecise", () => {
  // 设计文档 §4.3.5 的 3 个 worked example
  test("例 1.1：厂商标定例子", () => {
    const r = calcPrecise({ mode: "precise", vOut: 11356, vCannon: 1000, pir: 0.02, vFinal: 1000 });
    expect(r.vChem).toBeCloseTo(227.12, 2);
    expect(r.vWater).toBeCloseTo(772.88, 2);
    expect(r.R).toBeCloseTo(11.36, 2);
    expect(r.warnings).toEqual([]);
  });

  test("例 1.2：500 ml 工况", () => {
    const r = calcPrecise({ mode: "precise", vOut: 11356, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.vChem).toBeCloseTo(113.56, 2);
    expect(r.vWater).toBeCloseTo(386.44, 2);
  });

  test("例 1.3：0.5% 低 PIR 日常洗", () => {
    const r = calcPrecise({ mode: "precise", vOut: 8000, vCannon: 1000, pir: 0.005, vFinal: 500 });
    expect(r.vChem).toBeCloseTo(20, 2);
    expect(r.vWater).toBeCloseTo(480, 2);
    expect(r.R).toBeCloseTo(8.0, 2);
  });

  test("硬错误：V_out < V_cannon", () => {
    expect(() =>
      calcPrecise({ mode: "precise", vOut: 800, vCannon: 1000, pir: 0.02, vFinal: 500 }),
    ).toThrow(/出水量/);
  });

  test("硬错误：V_final > V_cannon", () => {
    expect(() =>
      calcPrecise({ mode: "precise", vOut: 11356, vCannon: 1000, pir: 0.02, vFinal: 1500 }),
    ).toThrow(/配制量/);
  });

  test("硬错误：R × p ≥ 1（PIR 过高）", () => {
    expect(() =>
      calcPrecise({ mode: "precise", vOut: 11356, vCannon: 1000, pir: 0.5, vFinal: 500 }),
    ).toThrow(/PIR/);
  });

  test("硬错误：vFinal ≤ 0", () => {
    expect(() =>
      calcPrecise({ mode: "precise", vOut: 11356, vCannon: 1000, pir: 0.02, vFinal: 0 }),
    ).toThrow();
  });
});

describe("predictQ", () => {
  test("参考点 D=1.25, P=120 → 7 L/min", () => {
    expect(predictQ(1.25, 120)).toBeCloseTo(7.0, 4);
  });
  test("D=1.4, P=120", () => {
    // 7 × (1.4/1.25)² ≈ 7 × 1.2544 = 8.78
    expect(predictQ(1.4, 120)).toBeCloseTo(8.78, 1);
  });
});

describe("recommendD", () => {
  test("Q=8, P=120 → 1.4 mm（例 2.4 入口）", () => {
    // raw = 1.25 × √(8/7) × 1 ≈ 1.336，最接近 1.4
    expect(recommendD(8, 120)).toBe(1.4);
  });
  test("Q=7, P=120 → 1.25 mm", () => {
    expect(recommendD(7, 120)).toBe(1.25);
  });
  test("Q=10, P=120 → 1.5 mm", () => {
    // raw = 1.25 × √(10/7) ≈ 1.494
    expect(recommendD(10, 120)).toBe(1.5);
  });
});

describe("calcEstimate", () => {
  // 设计文档 §4.4.8 的 5 个 worked example
  test("例 2.1：中等家用机 K5 标准", () => {
    const r = calcEstimate({
      mode: "estimate",
      d: 1.25,
      p: 120,
      vCannon: 1000,
      pir: 0.02,
      vFinal: 500,
    });
    expect(r.R).toBeCloseTo(12.0, 2);
    expect(r.vChem).toBeCloseTo(120, 1);
    expect(r.vWater).toBeCloseTo(380, 1);
    expect(r.warnings).toEqual([]);
  });

  test("例 2.2：K5 高压版 D=1.4 P=145 PIR=1%", () => {
    const r = calcEstimate({
      mode: "estimate",
      d: 1.4,
      p: 145,
      vCannon: 1000,
      pir: 0.01,
      vFinal: 500,
    });
    expect(r.R).toBeCloseTo(8.7, 1);
    expect(r.vChem).toBeCloseTo(43.5, 1);
    expect(r.vWater).toBeCloseTo(456.5, 1);
  });

  test("例 2.3：小喷芯便携机 D=1.0 P=100 PIR=2%", () => {
    const r = calcEstimate({
      mode: "estimate",
      d: 1.0,
      p: 100,
      vCannon: 1000,
      pir: 0.02,
      vFinal: 500,
    });
    expect(r.R).toBeCloseTo(20.54, 1);
    expect(r.vChem).toBeCloseTo(205.4, 1);
    expect(r.vWater).toBeCloseTo(294.6, 1);
  });

  test("例 2.4：仅填 Q，自动推荐 D", () => {
    const r = calcEstimate({
      mode: "estimate",
      q: 8,
      p: 120,
      vCannon: 1000,
      pir: 0.02,
      vFinal: 500,
    });
    expect(r.vChem).toBeCloseTo(95.7, 1);
    expect(r.vWater).toBeCloseTo(404.3, 1);
    expect(r.warnings.some((w) => w.includes("推荐"))).toBe(true);
  });

  test("例 2.5：D=1.25 但 Q=12 触发 sanity warning", () => {
    const r = calcEstimate({
      mode: "estimate",
      d: 1.25,
      q: 12,
      p: 120,
      vCannon: 1000,
      pir: 0.02,
      vFinal: 500,
    });
    expect(r.R).toBeCloseTo(12.0, 2);
    expect(r.warnings.some((w) => w.includes("偏差"))).toBe(true);
  });

  test("硬错误：D 与 Q 都为空", () => {
    expect(() => calcEstimate({ mode: "estimate", vCannon: 1000, pir: 0.02, vFinal: 500 })).toThrow(
      /喷芯|流量/,
    );
  });

  test("D 越界 → 夹紧并 warning", () => {
    // pir=0.005 避免夹紧后 R×pir≥1 的硬错误（d=0.6→R≈52, 52×0.005=0.26<1）
    const r = calcEstimate({ mode: "estimate", d: 0.3, vCannon: 1000, pir: 0.005, vFinal: 500 });
    expect(r.warnings.some((w) => w.includes("喷芯"))).toBe(true);
    // 夹紧到 0.6
    const ref = calcEstimate({ mode: "estimate", d: 0.6, vCannon: 1000, pir: 0.005, vFinal: 500 });
    expect(r.R).toBeCloseTo(ref.R, 4);
  });

  test("P 越界 → 夹紧并 warning", () => {
    const r = calcEstimate({
      mode: "estimate",
      d: 1.25,
      p: 300,
      vCannon: 1000,
      pir: 0.02,
      vFinal: 500,
    });
    expect(r.warnings.some((w) => w.includes("压力"))).toBe(true);
  });

  test("硬错误：R × p ≥ 1", () => {
    // 选个极端：D 很小、PIR 很高
    expect(() =>
      calcEstimate({ mode: "estimate", d: 0.6, p: 250, pir: 0.5, vCannon: 1000, vFinal: 500 }),
    ).toThrow(/PIR/);
  });
});
