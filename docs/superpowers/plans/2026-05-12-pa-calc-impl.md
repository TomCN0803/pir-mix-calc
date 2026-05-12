# PA 配液计算器实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按 `docs/superpowers/specs/2026-05-11-pa-calc-design.md` 实现一款微信原生小程序「PA 配液计算器」V1，含计算页 / 历史列表 / 历史详情 / 关于四页，纯前端、本地存储，零后端。

**Architecture:** TypeScript 写小程序源码（IDE 插件编译为 JS）。所有计算逻辑放在 `miniprogram/utils/pir.ts` 等纯函数模块中，**不引用 `wx.*`**，可直接被 Node + Jest 跑单元测试覆盖。`wx.*` 调用收敛在 `miniprogram/utils/storage.ts`。UI 用微信原生 WXML/WXSS + 原生 tabBar，仅抽一个 `labeled-input` 自定义组件复用。

**Tech Stack:** 微信小程序原生（WXML/WXSS） · TypeScript · Jest + ts-jest · 无第三方运行时依赖。

---

## 文件结构总览

```
pir_mix_calc/
├── package.json                                    # T1
├── tsconfig.json                                   # T1
├── jest.config.js                                  # T1
├── project.config.json                             # T1
├── .gitignore                                      # 已存在
├── docs/superpowers/
│   ├── specs/2026-05-11-pa-calc-design.md         # 已存在（设计文档）
│   └── plans/2026-05-12-pa-calc-impl.md           # 本文件
├── tests/
│   ├── setup.ts                                    # T1   wx 全局 mock
│   ├── pir.test.ts                                 # T3-T6
│   ├── format.test.ts                              # T7
│   └── storage.test.ts                             # T8
└── miniprogram/
    ├── app.ts                                      # T9
    ├── app.json                                    # T9
    ├── app.wxss                                    # T9
    ├── utils/
    │   ├── constants.ts                            # T2
    │   ├── pir.ts                                  # T3-T6
    │   ├── format.ts                               # T7
    │   └── storage.ts                              # T8
    ├── components/
    │   └── labeled-input/                          # T10
    │       ├── index.ts
    │       ├── index.wxml
    │       ├── index.wxss
    │       └── index.json
    └── pages/
        ├── calc/                                   # T11
        ├── history/                                # T12
        ├── history-detail/                         # T13
        └── about/                                  # T14
```

每个 page 目录恒含 `index.ts / index.wxml / index.wxss / index.json` 四件套。

---

## Task 1: 项目脚手架与依赖

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `jest.config.js`
- Create: `project.config.json`
- Create: `tests/setup.ts`

- [ ] **Step 1: 初始化 package.json**

写入 `package.json`：

```json
{
  "name": "pir-mix-calc",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch"
  },
  "devDependencies": {
    "@types/jest": "^29.5.0",
    "jest": "^29.7.0",
    "miniprogram-api-typings": "^4.0.0",
    "ts-jest": "^29.1.0",
    "typescript": "^5.4.0"
  }
}
```

- [ ] **Step 2: 写 tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noImplicitAny": true,
    "lib": ["ES2020"],
    "types": ["miniprogram-api-typings", "jest"],
    "outDir": "./dist",
    "rootDir": "./"
  },
  "include": ["miniprogram/**/*.ts", "tests/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: 写 jest.config.js**

```js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/setup.ts'],
  testMatch: ['<rootDir>/tests/**/*.test.ts']
};
```

- [ ] **Step 4: 写 tests/setup.ts（wx 全局 mock）**

```ts
type Store = Record<string, unknown>;
const store: Store = {};

(global as unknown as { wx: unknown }).wx = {
  setStorageSync: (k: string, v: unknown) => { store[k] = v; },
  getStorageSync: (k: string) => (k in store ? store[k] : ''),
  removeStorageSync: (k: string) => { delete store[k]; },
  // 测试用：清空（在 beforeEach 中调用）
  __clearStorageForTest: () => { for (const k of Object.keys(store)) delete store[k]; },
};
```

- [ ] **Step 5: 写 project.config.json**

```json
{
  "miniprogramRoot": "miniprogram/",
  "compileType": "miniprogram",
  "appid": "touristappid",
  "projectname": "pir-mix-calc",
  "setting": {
    "useCompilerPlugins": ["typescript"],
    "es6": true,
    "minified": true
  },
  "libVersion": "3.4.0"
}
```

- [ ] **Step 6: 安装依赖并确认 jest 能起来**

Run:
```bash
npm install
npx jest --listTests
```

Expected: `npm install` 完成无错；`npx jest --listTests` 输出空列表（还没测试文件），不报错退出 0。

- [ ] **Step 7: Commit**

```bash
git add package.json tsconfig.json jest.config.js project.config.json tests/setup.ts package-lock.json
git commit -m "chore: 项目脚手架（TS + Jest + 小程序 project.config）"
```

---

## Task 2: utils/constants.ts（可调常数）

**Files:**
- Create: `miniprogram/utils/constants.ts`

- [ ] **Step 1: 写常数模块**

```ts
// 估算模式经验锚点（K5 类设备 + 中等 PA 壶校准）
export const R_REF = 12;
export const D_REF = 1.25;     // mm
export const P_REF = 120;      // bar

// 输入校验范围
export const D_MIN = 0.6, D_MAX = 3.0;
export const P_MIN = 40, P_MAX = 250;
export const PIR_HARD_MIN = 0.0005;  // 0.05%
export const PIR_HARD_MAX = 0.05;    // 5%
export const PIR_SOFT_MIN = 0.005;   // 0.5%（低于此提示常用范围）
export const PIR_SOFT_MAX = 0.03;    // 3%

// 常见喷芯口径（用于 recommendD 的 snap）
export const COMMON_D = [1.0, 1.1, 1.25, 1.4, 1.5, 1.6];

// Sanity check 阈值
export const Q_DEVIATION_THRESHOLD = 0.4;

// 历史
export const HISTORY_LIMIT = 50;

// 存储 key
export const STORAGE_KEY_HISTORY = 'pa_calc.history.v1';
export const STORAGE_KEY_LAST_FORM = 'pa_calc.lastForm.v1';

// 默认值
export const DEFAULT_P = 120;
```

- [ ] **Step 2: Commit**

```bash
git add miniprogram/utils/constants.ts
git commit -m "feat(utils): 可调常数模块"
```

---

## Task 3: utils/pir.ts — parsePir（TDD）

**Files:**
- Create: `miniprogram/utils/pir.ts`
- Create: `tests/pir.test.ts`

- [ ] **Step 1: 写失败测试**

`tests/pir.test.ts`:

```ts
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/pir.test.ts`
Expected: FAIL，错误信息含 "Cannot find module" 或 "parsePir is not a function"。

- [ ] **Step 3: 实现 parsePir**

`miniprogram/utils/pir.ts`:

```ts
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
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/pir.test.ts`
Expected: 7 个 test 全 PASS。

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/pir.ts tests/pir.test.ts
git commit -m "feat(pir): parsePir 解析 PIR 输入字符串"
```

---

## Task 4: utils/pir.ts — calcPrecise（TDD）

**Files:**
- Modify: `miniprogram/utils/pir.ts`
- Modify: `tests/pir.test.ts`

- [ ] **Step 1: 在 pir.test.ts 追加 calcPrecise 测试**

```ts
import { calcPrecise } from '../miniprogram/utils/pir';

describe('calcPrecise', () => {
  // 设计文档 §4.3.5 的 3 个 worked example
  test('例 1.1：厂商标定例子', () => {
    const r = calcPrecise({ mode: 'precise', vOut: 11356, vCannon: 1000, pir: 0.02, vFinal: 1000 });
    expect(r.vChem).toBeCloseTo(227.12, 2);
    expect(r.vWater).toBeCloseTo(772.88, 2);
    expect(r.R).toBeCloseTo(11.36, 2);
    expect(r.warnings).toEqual([]);
  });

  test('例 1.2：500 ml 工况', () => {
    const r = calcPrecise({ mode: 'precise', vOut: 11356, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.vChem).toBeCloseTo(113.56, 2);
    expect(r.vWater).toBeCloseTo(386.44, 2);
  });

  test('例 1.3：0.5% 低 PIR 日常洗', () => {
    const r = calcPrecise({ mode: 'precise', vOut: 8000, vCannon: 1000, pir: 0.005, vFinal: 500 });
    expect(r.vChem).toBeCloseTo(20, 2);
    expect(r.vWater).toBeCloseTo(480, 2);
    expect(r.R).toBeCloseTo(8.0, 2);
  });

  test('硬错误：V_out < V_cannon', () => {
    expect(() =>
      calcPrecise({ mode: 'precise', vOut: 800, vCannon: 1000, pir: 0.02, vFinal: 500 })
    ).toThrow(/出水量/);
  });

  test('硬错误：V_final > V_cannon', () => {
    expect(() =>
      calcPrecise({ mode: 'precise', vOut: 11356, vCannon: 1000, pir: 0.02, vFinal: 1500 })
    ).toThrow(/配制量/);
  });

  test('硬错误：R × p ≥ 1（PIR 过高）', () => {
    expect(() =>
      calcPrecise({ mode: 'precise', vOut: 11356, vCannon: 1000, pir: 0.5, vFinal: 500 })
    ).toThrow(/PIR/);
  });

  test('硬错误：vFinal ≤ 0', () => {
    expect(() =>
      calcPrecise({ mode: 'precise', vOut: 11356, vCannon: 1000, pir: 0.02, vFinal: 0 })
    ).toThrow();
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/pir.test.ts -t calcPrecise`
Expected: FAIL「calcPrecise is not exported」类。

- [ ] **Step 3: 在 pir.ts 追加类型与 calcPrecise 实现**

在 `pir.ts` 顶部追加类型定义，然后追加函数：

```ts
export type Mode = 'precise' | 'estimate';

export interface PreciseInput {
  mode: 'precise';
  vOut: number;
  vCannon: number;
  pir: number;
  vFinal: number;
}

export interface EstimateInput {
  mode: 'estimate';
  d?: number;
  p?: number;
  q?: number;
  vCannon: number;
  pir: number;
  vFinal: number;
}

export interface CalcResult {
  vChem: number;       // ml，未四舍五入；展示层做 toFixed
  vWater: number;
  R: number;
  warnings: string[];
}

function validateCommon(vCannon: number, vFinal: number): void {
  if (!(vCannon > 0)) throw new Error('PA 壶容量必须大于 0');
  if (!(vFinal > 0)) throw new Error('配制量必须大于 0');
  if (vFinal > vCannon) throw new Error('配制量不能超过壶容');
}

export function calcPrecise(input: PreciseInput): CalcResult {
  validateCommon(input.vCannon, input.vFinal);
  if (input.vOut < input.vCannon) {
    throw new Error('实测出水量不应小于 PA 壶容量，请检查实验数据');
  }
  const R = input.vOut / input.vCannon;
  if (R * input.pir >= 1) {
    throw new Error('PIR 过高 / 稀释比过大，物理上无法满足。请降低 PIR 或检查数据');
  }
  const vChem = input.vFinal * R * input.pir;
  const vWater = input.vFinal - vChem;
  return { vChem, vWater, R, warnings: [] };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/pir.test.ts`
Expected: 全部 PASS（包含 Task 3 的 7 个 + 本任务 7 个 = 14 个）。

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/pir.ts tests/pir.test.ts
git commit -m "feat(pir): calcPrecise 精确模式公式 + 校验"
```

---

## Task 5: utils/pir.ts — predictQ + recommendD（TDD）

**Files:**
- Modify: `miniprogram/utils/pir.ts`
- Modify: `tests/pir.test.ts`

- [ ] **Step 1: 追加测试**

```ts
import { predictQ, recommendD } from '../miniprogram/utils/pir';

describe('predictQ', () => {
  test('参考点 D=1.25, P=120 → 7 L/min', () => {
    expect(predictQ(1.25, 120)).toBeCloseTo(7.0, 4);
  });
  test('D=1.4, P=120', () => {
    // 7 × (1.4/1.25)² ≈ 7 × 1.2544 = 8.78
    expect(predictQ(1.4, 120)).toBeCloseTo(8.78, 1);
  });
});

describe('recommendD', () => {
  test('Q=8, P=120 → 1.4 mm（例 2.4 入口）', () => {
    // raw = 1.25 × √(8/7) × 1 ≈ 1.336，最接近 1.4
    expect(recommendD(8, 120)).toBe(1.4);
  });
  test('Q=7, P=120 → 1.25 mm', () => {
    expect(recommendD(7, 120)).toBe(1.25);
  });
  test('Q=10, P=120 → 1.5 mm', () => {
    // raw = 1.25 × √(10/7) ≈ 1.494
    expect(recommendD(10, 120)).toBe(1.5);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/pir.test.ts -t "predictQ|recommendD"`
Expected: FAIL「is not exported」类。

- [ ] **Step 3: 在 pir.ts 追加实现**

```ts
import { COMMON_D, D_REF, P_REF, R_REF } from './constants';

export function predictQ(d: number, p: number): number {
  return 7.0 * Math.pow(d / D_REF, 2) * Math.sqrt(p / P_REF);
}

export function recommendD(q: number, p: number): number {
  const raw = D_REF * Math.sqrt(q / 7) * Math.pow(p / P_REF, -0.25);
  return COMMON_D.reduce((best, d) =>
    Math.abs(d - raw) < Math.abs(best - raw) ? d : best
  );
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/pir.test.ts`
Expected: 全 PASS。

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/pir.ts tests/pir.test.ts
git commit -m "feat(pir): predictQ + recommendD 辅助函数"
```

---

## Task 6: utils/pir.ts — calcEstimate（TDD）

**Files:**
- Modify: `miniprogram/utils/pir.ts`
- Modify: `tests/pir.test.ts`

- [ ] **Step 1: 追加测试**

```ts
import { calcEstimate } from '../miniprogram/utils/pir';

describe('calcEstimate', () => {
  // 设计文档 §4.4.8 的 5 个 worked example
  test('例 2.1：中等家用机 K5 标准', () => {
    const r = calcEstimate({ mode: 'estimate', d: 1.25, p: 120, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.R).toBeCloseTo(12.0, 2);
    expect(r.vChem).toBeCloseTo(120, 1);
    expect(r.vWater).toBeCloseTo(380, 1);
    expect(r.warnings).toEqual([]);
  });

  test('例 2.2：K5 高压版 D=1.4 P=145 PIR=1%', () => {
    const r = calcEstimate({ mode: 'estimate', d: 1.4, p: 145, vCannon: 1000, pir: 0.01, vFinal: 500 });
    expect(r.R).toBeCloseTo(8.70, 1);
    expect(r.vChem).toBeCloseTo(43.5, 1);
    expect(r.vWater).toBeCloseTo(456.5, 1);
  });

  test('例 2.3：小喷芯便携机 D=1.0 P=100 PIR=2%', () => {
    const r = calcEstimate({ mode: 'estimate', d: 1.0, p: 100, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.R).toBeCloseTo(20.54, 1);
    expect(r.vChem).toBeCloseTo(205.4, 1);
    expect(r.vWater).toBeCloseTo(294.6, 1);
  });

  test('例 2.4：仅填 Q，自动推荐 D', () => {
    const r = calcEstimate({ mode: 'estimate', q: 8, p: 120, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.vChem).toBeCloseTo(95.7, 1);
    expect(r.vWater).toBeCloseTo(404.3, 1);
    expect(r.warnings.some(w => w.includes('推荐'))).toBe(true);
  });

  test('例 2.5：D=1.25 但 Q=12 触发 sanity warning', () => {
    const r = calcEstimate({ mode: 'estimate', d: 1.25, q: 12, p: 120, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.R).toBeCloseTo(12.0, 2);
    expect(r.warnings.some(w => w.includes('偏差'))).toBe(true);
  });

  test('硬错误：D 与 Q 都为空', () => {
    expect(() =>
      calcEstimate({ mode: 'estimate', vCannon: 1000, pir: 0.02, vFinal: 500 })
    ).toThrow(/喷芯|流量/);
  });

  test('D 越界 → 夹紧并 warning', () => {
    const r = calcEstimate({ mode: 'estimate', d: 0.3, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.warnings.some(w => w.includes('喷芯'))).toBe(true);
    // 夹紧到 0.6
    const ref = calcEstimate({ mode: 'estimate', d: 0.6, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.R).toBeCloseTo(ref.R, 4);
  });

  test('P 越界 → 夹紧并 warning', () => {
    const r = calcEstimate({ mode: 'estimate', d: 1.25, p: 300, vCannon: 1000, pir: 0.02, vFinal: 500 });
    expect(r.warnings.some(w => w.includes('压力'))).toBe(true);
  });

  test('硬错误：R × p ≥ 1', () => {
    // 选个极端：D 很小、PIR 很高
    expect(() =>
      calcEstimate({ mode: 'estimate', d: 0.6, p: 250, pir: 0.5, vCannon: 1000, vFinal: 500 })
    ).toThrow(/PIR/);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/pir.test.ts -t calcEstimate`
Expected: FAIL「is not exported」类。

- [ ] **Step 3: 在 pir.ts 追加 calcEstimate**

```ts
import {
  D_MIN, D_MAX, P_MIN, P_MAX, DEFAULT_P,
  Q_DEVIATION_THRESHOLD,
} from './constants';

function clamp(x: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, x));
}

export function calcEstimate(input: EstimateInput): CalcResult {
  if (input.d == null && input.q == null) {
    throw new Error('请至少填喷芯口径或洗车机流量');
  }
  validateCommon(input.vCannon, input.vFinal);

  const warnings: string[] = [];

  // P 默认 + 夹紧
  let p = input.p ?? DEFAULT_P;
  if (p < P_MIN || p > P_MAX) {
    const clamped = clamp(p, P_MIN, P_MAX);
    warnings.push(`压力 ${p} bar 超出常见范围，已按 ${clamped} bar 计算`);
    p = clamped;
  }

  // D：用户填了就夹紧；没填则用 Q 推
  let d: number;
  let dAutoRecommended = false;
  if (input.d != null) {
    if (input.d < D_MIN || input.d > D_MAX) {
      const clamped = clamp(input.d, D_MIN, D_MAX);
      warnings.push(`喷芯口径 ${input.d} mm 超出常见范围，已按 ${clamped} mm 计算`);
      d = clamped;
    } else {
      d = input.d;
    }
  } else {
    d = recommendD(input.q!, p);
    warnings.push(`已根据流量推荐喷芯口径 ${d} mm，可手动修改`);
    dAutoRecommended = true;
  }

  // Sanity check：D 与 Q 同时给（且 D 非自动推荐）时
  if (!dAutoRecommended && input.q != null) {
    const qPred = predictQ(d, p);
    const dev = Math.abs(input.q - qPred) / qPred;
    if (dev > Q_DEVIATION_THRESHOLD) {
      warnings.push(
        `输入流量 ${input.q} L/min 与该喷芯理论流量 ${qPred.toFixed(1)} L/min 偏差 ${(dev * 100).toFixed(0)}%，请核对喷芯口径或洗车机参数`
      );
    }
  }

  const R = R_REF * Math.pow(D_REF / d, 2) * Math.sqrt(P_REF / p);

  if (R * input.pir >= 1) {
    throw new Error('PIR 过高 / 稀释比过大，物理上无法满足。请降低 PIR 或检查数据');
  }

  const vChem = input.vFinal * R * input.pir;
  const vWater = input.vFinal - vChem;
  return { vChem, vWater, R, warnings };
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/pir.test.ts`
Expected: 全部 PASS（≈ 27 个 test）。

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/pir.ts tests/pir.test.ts
git commit -m "feat(pir): calcEstimate 估算模式（含 sanity check / 自动推荐 D）"
```

---

## Task 7: utils/format.ts（TDD）

**Files:**
- Create: `miniprogram/utils/format.ts`
- Create: `tests/format.test.ts`

- [ ] **Step 1: 写失败测试**

`tests/format.test.ts`:

```ts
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
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/format.test.ts`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现 format.ts**

```ts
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
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/format.test.ts`
Expected: 全 PASS。

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/format.ts tests/format.test.ts
git commit -m "feat(utils): format（round1 + 相对时间）"
```

---

## Task 8: utils/storage.ts（TDD with wx mock）

**Files:**
- Create: `miniprogram/utils/storage.ts`
- Create: `tests/storage.test.ts`

- [ ] **Step 1: 写失败测试**

`tests/storage.test.ts`:

```ts
import {
  getHistory, addHistory, deleteHistory,
  getLastForm, setLastForm, clearLastForm,
} from '../miniprogram/utils/storage';
import type { HistoryEntry } from '../miniprogram/utils/storage';
import type { PreciseInput, CalcResult } from '../miniprogram/utils/pir';
import { HISTORY_LIMIT } from '../miniprogram/utils/constants';

declare const wx: { __clearStorageForTest: () => void };

beforeEach(() => {
  wx.__clearStorageForTest();
});

const mkInput = (i: number): PreciseInput => ({
  mode: 'precise', vOut: 11000 + i, vCannon: 1000, pir: 0.02, vFinal: 500,
});
const mkResult = (i: number): CalcResult => ({
  vChem: 100 + i, vWater: 400 - i, R: 11 + i / 100, warnings: [],
});
const mkEntry = (i: number, ts: number): HistoryEntry => ({
  id: `id-${i}`, createdAt: ts, input: mkInput(i), result: mkResult(i),
});

describe('history storage', () => {
  test('空时返回空数组', () => {
    expect(getHistory()).toEqual([]);
  });

  test('addHistory 后能取回；最新在前', () => {
    addHistory(mkEntry(1, 1000));
    addHistory(mkEntry(2, 2000));
    const list = getHistory();
    expect(list.length).toBe(2);
    expect(list[0].id).toBe('id-2');
    expect(list[1].id).toBe('id-1');
  });

  test('deleteHistory 按 id 删除', () => {
    addHistory(mkEntry(1, 1000));
    addHistory(mkEntry(2, 2000));
    deleteHistory('id-1');
    const list = getHistory();
    expect(list.map(e => e.id)).toEqual(['id-2']);
  });

  test('超过 HISTORY_LIMIT 时 FIFO 截断', () => {
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) {
      addHistory(mkEntry(i, 1000 + i));
    }
    const list = getHistory();
    expect(list.length).toBe(HISTORY_LIMIT);
    // 最早的 5 条被丢
    expect(list[list.length - 1].id).toBe('id-5');
    expect(list[0].id).toBe(`id-${HISTORY_LIMIT + 4}`);
  });
});

describe('lastForm storage', () => {
  test('空时返回 null', () => {
    expect(getLastForm()).toBeNull();
  });

  test('set / get 一致', () => {
    const input = mkInput(7);
    setLastForm(input);
    expect(getLastForm()).toEqual(input);
  });

  test('clearLastForm 后变 null', () => {
    setLastForm(mkInput(7));
    clearLastForm();
    expect(getLastForm()).toBeNull();
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/storage.test.ts`
Expected: FAIL。

- [ ] **Step 3: 实现 storage.ts**

```ts
import {
  STORAGE_KEY_HISTORY, STORAGE_KEY_LAST_FORM, HISTORY_LIMIT,
} from './constants';
import type { PreciseInput, EstimateInput, CalcResult } from './pir';

export interface HistoryEntry {
  id: string;
  createdAt: number;
  input: PreciseInput | EstimateInput;
  result: CalcResult;
}

function readArray(key: string): HistoryEntry[] {
  const raw = wx.getStorageSync(key);
  if (!raw || !Array.isArray(raw)) return [];
  return raw as HistoryEntry[];
}

export function getHistory(): HistoryEntry[] {
  return readArray(STORAGE_KEY_HISTORY);
}

export function addHistory(entry: HistoryEntry): void {
  const list = getHistory();
  list.unshift(entry);
  if (list.length > HISTORY_LIMIT) list.length = HISTORY_LIMIT;
  wx.setStorageSync(STORAGE_KEY_HISTORY, list);
}

export function deleteHistory(id: string): void {
  const list = getHistory().filter(e => e.id !== id);
  wx.setStorageSync(STORAGE_KEY_HISTORY, list);
}

export function clearHistory(): void {
  wx.removeStorageSync(STORAGE_KEY_HISTORY);
}

export function getLastForm(): PreciseInput | EstimateInput | null {
  const v = wx.getStorageSync(STORAGE_KEY_LAST_FORM);
  if (!v || typeof v !== 'object') return null;
  return v as PreciseInput | EstimateInput;
}

export function setLastForm(input: PreciseInput | EstimateInput): void {
  wx.setStorageSync(STORAGE_KEY_LAST_FORM, input);
}

export function clearLastForm(): void {
  wx.removeStorageSync(STORAGE_KEY_LAST_FORM);
}

// 工具：生成 id（不依赖 crypto）
export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest`
Expected: 全部测试 PASS。

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/storage.ts tests/storage.test.ts
git commit -m "feat(utils): storage 历史记录与 lastForm 封装"
```

---

## Task 9: 小程序 app shell + tabBar

**Files:**
- Create: `miniprogram/app.ts`
- Create: `miniprogram/app.json`
- Create: `miniprogram/app.wxss`

- [ ] **Step 1: 写 app.json**

```json
{
  "pages": [
    "pages/calc/index",
    "pages/history/index",
    "pages/history-detail/index",
    "pages/about/index"
  ],
  "window": {
    "backgroundTextStyle": "light",
    "navigationBarBackgroundColor": "#FFFFFF",
    "navigationBarTitleText": "PA 配液",
    "navigationBarTextStyle": "black"
  },
  "tabBar": {
    "color": "#6B7280",
    "selectedColor": "#0A0A0A",
    "backgroundColor": "#FFFFFF",
    "borderStyle": "black",
    "list": [
      { "pagePath": "pages/calc/index",    "text": "计算" },
      { "pagePath": "pages/history/index", "text": "历史" },
      { "pagePath": "pages/about/index",   "text": "关于" }
    ]
  },
  "style": "v2",
  "sitemapLocation": "sitemap.json"
}
```

- [ ] **Step 2: 写 app.ts**

```ts
App({});
```

- [ ] **Step 3: 写 app.wxss（全局主题 token）**

```css
/* 设计文档 §7 风格规范 */
page {
  --bg: #FFFFFF;
  --card: #FAFAFA;
  --border: #E5E7EB;
  --text: #0A0A0A;
  --text-sub: #6B7280;
  --text-dim: #9CA3AF;
  --accent: #0A0A0A;
  --warn-bg: #FFFBEB;
  --warn-border: #FDE68A;
  --warn-text: #92400E;
  --error-bg: #FEF2F2;
  --error-border: #FECACA;
  --error-text: #991B1B;
  --error-strong: #DC2626;

  background: var(--bg);
  color: var(--text);
  font-size: 28rpx;
  font-feature-settings: 'tnum';
}

.page {
  padding: 24rpx;
  box-sizing: border-box;
  min-height: 100vh;
}

.btn-primary {
  display: block;
  width: 100%;
  padding: 24rpx 0;
  text-align: center;
  background: var(--accent);
  color: #fff;
  border-radius: 16rpx;
  font-weight: 600;
  font-size: 30rpx;
  border: none;
}
.btn-primary[disabled] { background: #D4D4D8; color: #fff; }

.btn-ghost {
  display: block;
  width: 100%;
  padding: 22rpx 0;
  text-align: center;
  background: transparent;
  color: var(--text-sub);
  border: 2rpx solid var(--border);
  border-radius: 16rpx;
  font-size: 28rpx;
}

.alert {
  display: flex;
  gap: 16rpx;
  padding: 20rpx 24rpx;
  border-radius: 12rpx;
  margin-bottom: 20rpx;
  font-size: 26rpx;
  line-height: 1.5;
  border: 2rpx solid transparent;
}
.alert-warn  { background: var(--warn-bg);  border-color: var(--warn-border);  color: var(--warn-text); }
.alert-error { background: var(--error-bg); border-color: var(--error-border); color: var(--error-text); }
.alert .ic { font-weight: 700; flex-shrink: 0; }

.disclaimer { font-size: 22rpx; color: var(--text-dim); line-height: 1.6; margin-top: 16rpx; }
```

- [ ] **Step 4: 写 sitemap.json（避免警告）**

`miniprogram/sitemap.json`:

```json
{ "rules": [{ "action": "allow", "page": "*" }] }
```

- [ ] **Step 5: Commit**

```bash
git add miniprogram/app.ts miniprogram/app.json miniprogram/app.wxss miniprogram/sitemap.json
git commit -m "feat: 小程序 app shell + 全局主题 + 原生 tabBar"
```

---

## Task 10: components/labeled-input

**Files:**
- Create: `miniprogram/components/labeled-input/index.ts`
- Create: `miniprogram/components/labeled-input/index.wxml`
- Create: `miniprogram/components/labeled-input/index.wxss`
- Create: `miniprogram/components/labeled-input/index.json`

字段：左侧 label（含可选「选填」徽标）、右侧 input（数字键盘）+ 单位；错误态红边框；focus 黑边框。

- [ ] **Step 1: index.json**

```json
{ "component": true, "usingComponents": {} }
```

- [ ] **Step 2: index.wxml**

```xml
<view class="li {{error ? 'li--error' : ''}}">
  <view class="li__label">
    <text>{{label}}</text>
    <text wx:if="{{optional}}" class="li__opt">选填</text>
  </view>
  <view class="li__right">
    <input
      class="li__input"
      type="digit"
      value="{{value}}"
      placeholder="{{placeholder}}"
      bindinput="onInput"
      bindfocus="onFocus"
      bindblur="onBlur"
    />
    <text class="li__unit" wx:if="{{unit}}">{{unit}}</text>
  </view>
</view>
<view wx:if="{{errorMsg}}" class="li__errmsg">{{errorMsg}}</view>
```

- [ ] **Step 3: index.wxss**

```css
.li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 24rpx;
  border: 2rpx solid var(--border);
  border-radius: 16rpx;
  margin-bottom: 16rpx;
  background: #fff;
}
.li--error { border-color: var(--error-strong); }

.li__label {
  display: flex;
  align-items: center;
  color: var(--text-sub);
  font-size: 26rpx;
}
.li__opt {
  font-size: 20rpx;
  color: var(--text-dim);
  border: 2rpx solid var(--border);
  border-radius: 6rpx;
  padding: 2rpx 8rpx;
  margin-left: 12rpx;
}

.li__right {
  display: flex;
  align-items: baseline;
  gap: 8rpx;
  max-width: 60%;
}
.li__input {
  text-align: right;
  font-weight: 600;
  font-size: 30rpx;
  min-height: 40rpx;
  flex: 1;
}
.li__unit {
  color: var(--text-dim);
  font-size: 24rpx;
  flex-shrink: 0;
}

.li__errmsg {
  color: var(--error-strong);
  font-size: 22rpx;
  margin: -8rpx 8rpx 16rpx;
}
```

- [ ] **Step 4: index.ts**

```ts
Component({
  properties: {
    label:       { type: String, value: '' },
    value:       { type: String, value: '' },
    unit:        { type: String, value: '' },
    placeholder: { type: String, value: '' },
    optional:    { type: Boolean, value: false },
    error:       { type: Boolean, value: false },
    errorMsg:    { type: String, value: '' },
  },
  methods: {
    onInput(e: WechatMiniprogram.Input) {
      this.triggerEvent('input', { value: e.detail.value });
    },
    onFocus() { this.triggerEvent('focus'); },
    onBlur()  { this.triggerEvent('blur');  },
  },
});
```

- [ ] **Step 5: Commit**

```bash
git add miniprogram/components/
git commit -m "feat(component): labeled-input 通用输入字段"
```

---

## Task 11: pages/calc — 计算页

**Files:**
- Create: `miniprogram/pages/calc/index.ts`
- Create: `miniprogram/pages/calc/index.wxml`
- Create: `miniprogram/pages/calc/index.wxss`
- Create: `miniprogram/pages/calc/index.json`

行为参考设计文档 §6.2。模式分段切换（精确/估算）；输入由 labeled-input 渲染；点「计算」执行 `calcPrecise`/`calcEstimate`，成功后展示结果 + 写 history + 写 lastForm；onShow 从 lastForm 回填。

- [ ] **Step 1: index.json**

```json
{
  "navigationBarTitleText": "PA 配液计算器",
  "usingComponents": {
    "labeled-input": "/components/labeled-input/index"
  }
}
```

- [ ] **Step 2: index.wxml**

```xml
<view class="page">
  <!-- 模式分段 -->
  <view class="seg">
    <view class="seg__item {{mode === 'precise' ? 'is-on' : ''}}" data-mode="precise" bindtap="switchMode">精确</view>
    <view class="seg__item {{mode === 'estimate' ? 'is-on' : ''}}" data-mode="estimate" bindtap="switchMode">估算</view>
  </view>

  <!-- 共用字段 -->
  <labeled-input label="PA 壶容量" unit="ml" value="{{form.vCannon}}" data-key="vCannon" bind:input="onField" />
  <labeled-input label="目标 PIR" unit="%" value="{{form.pir}}" placeholder="如 2 或 0.5" data-key="pir" bind:input="onField" />
  <labeled-input label="配制量" unit="ml" value="{{form.vFinal}}" data-key="vFinal" bind:input="onField" />

  <!-- 精确模式独有 -->
  <block wx:if="{{mode === 'precise'}}">
    <labeled-input label="实测出水量" unit="ml" value="{{form.vOut}}" data-key="vOut" bind:input="onField" />
  </block>

  <!-- 估算模式独有 -->
  <block wx:if="{{mode === 'estimate'}}">
    <labeled-input label="喷芯口径" unit="mm" value="{{form.d}}" placeholder="如 1.25" data-key="d" bind:input="onField" />
    <labeled-input label="压力" unit="bar" optional="{{true}}" value="{{form.p}}" placeholder="默认 120" data-key="p" bind:input="onField" />
    <labeled-input label="流量" unit="L/min" optional="{{true}}" value="{{form.q}}" placeholder="可选" data-key="q" bind:input="onField" />
  </block>

  <!-- 错误 / 警告 -->
  <view wx:if="{{errorMsg}}" class="alert alert-error">
    <text class="ic">!</text><text>{{errorMsg}}</text>
  </view>
  <view wx:for="{{warnings}}" wx:key="*this" class="alert alert-warn">
    <text class="ic">!</text><text>{{item}}</text>
  </view>

  <button class="btn-primary" bindtap="onCompute">计算</button>

  <!-- 结果区 -->
  <view wx:if="{{result}}" class="result">
    <view class="result__row">
      <text class="result__k">药剂</text>
      <text class="result__v">{{result.vChemFmt}}<text class="result__u">ml</text></text>
    </view>
    <view class="result__row">
      <text class="result__k">加水</text>
      <text class="result__v">{{result.vWaterFmt}}<text class="result__u">ml</text></text>
    </view>
    <view class="result__meta" bindtap="toggleDetail">
      R = {{result.RFmt}} · 计算明细 {{detailOpen ? '▴' : '▾'}}
    </view>
    <view wx:if="{{detailOpen}}" class="result__detail">
      <text>V_chem 原始 = {{result.vChemRaw}} ml</text>
      <text>V_water 原始 = {{result.vWaterRaw}} ml</text>
    </view>
  </view>

  <view wx:if="{{mode === 'estimate'}}" class="disclaimer">
    估算模式基于经验校准的物理公式，实际值受 PA 壶旋钮档位、文丘里管设计、橡胶圈磨损、洗车机标称参数偏差等影响，误差可能 ±30%。介意精度请用精确模式做一次喷水实验校准。
  </view>
</view>
```

- [ ] **Step 3: index.wxss**

```css
.seg {
  display: flex;
  background: #F4F4F5;
  border-radius: 16rpx;
  padding: 6rpx;
  margin-bottom: 24rpx;
}
.seg__item {
  flex: 1;
  text-align: center;
  padding: 16rpx 0;
  border-radius: 12rpx;
  font-size: 26rpx;
  color: var(--text-sub);
}
.seg__item.is-on {
  background: #fff;
  color: var(--text);
  font-weight: 600;
  box-shadow: 0 1rpx 4rpx rgba(0,0,0,0.05);
}

.result {
  background: var(--card);
  border: 2rpx solid var(--border);
  border-radius: 24rpx;
  padding: 24rpx;
  margin-top: 24rpx;
}
.result__row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 12rpx 0;
}
.result__k { color: var(--text-sub); font-size: 26rpx; }
.result__v { font-weight: 700; font-size: 40rpx; }
.result__u { color: var(--text-sub); font-size: 22rpx; font-weight: 500; margin-left: 4rpx; }
.result__meta { font-size: 22rpx; color: var(--text-sub); margin-top: 12rpx; }
.result__detail {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-top: 12rpx;
  font-size: 22rpx;
  color: var(--text-sub);
  border-top: 2rpx solid var(--border);
  padding-top: 12rpx;
}
```

- [ ] **Step 4: index.ts**

```ts
import { parsePir, calcPrecise, calcEstimate } from '../../utils/pir';
import type { PreciseInput, EstimateInput, CalcResult } from '../../utils/pir';
import { addHistory, getLastForm, setLastForm, newId } from '../../utils/storage';
import { round1 } from '../../utils/format';

interface FormState {
  vCannon: string;
  pir: string;
  vFinal: string;
  vOut: string;
  d: string;
  p: string;
  q: string;
}

interface DisplayResult {
  vChemFmt: string;
  vWaterFmt: string;
  RFmt: string;
  vChemRaw: string;
  vWaterRaw: string;
}

const EMPTY_FORM: FormState = {
  vCannon: '1000', pir: '2', vFinal: '500',
  vOut: '', d: '', p: '', q: '',
};

Page({
  data: {
    mode: 'precise' as 'precise' | 'estimate',
    form: { ...EMPTY_FORM },
    errorMsg: '',
    warnings: [] as string[],
    result: null as DisplayResult | null,
    detailOpen: false,
  },

  onShow() {
    this.hydrateFromLastForm();
  },

  hydrateFromLastForm() {
    const last = getLastForm();
    if (!last) return;
    const form: FormState = { ...EMPTY_FORM };
    form.vCannon = String(last.vCannon);
    form.pir = pirToInputStr(last.pir);
    form.vFinal = String(last.vFinal);
    if (last.mode === 'precise') {
      form.vOut = String(last.vOut);
    } else {
      if (last.d != null) form.d = String(last.d);
      if (last.p != null) form.p = String(last.p);
      if (last.q != null) form.q = String(last.q);
    }
    this.setData({ mode: last.mode, form, errorMsg: '', warnings: [], result: null });
  },

  switchMode(e: WechatMiniprogram.TouchEvent) {
    const mode = e.currentTarget.dataset.mode as 'precise' | 'estimate';
    this.setData({ mode, errorMsg: '', warnings: [], result: null });
  },

  onField(e: WechatMiniprogram.CustomEvent<{ value: string }>) {
    const key = e.currentTarget.dataset.key as keyof FormState;
    this.setData({ [`form.${key}`]: e.detail.value });
  },

  toggleDetail() {
    this.setData({ detailOpen: !this.data.detailOpen });
  },

  onCompute() {
    try {
      const { mode, form } = this.data;
      const pir = parsePir(form.pir);
      const vCannon = mustNumber(form.vCannon, 'PA 壶容量');
      const vFinal = mustNumber(form.vFinal, '配制量');

      let result: CalcResult;
      let input: PreciseInput | EstimateInput;
      if (mode === 'precise') {
        const vOut = mustNumber(form.vOut, '实测出水量');
        input = { mode: 'precise', vOut, vCannon, pir, vFinal };
        result = calcPrecise(input);
      } else {
        input = {
          mode: 'estimate',
          d: form.d ? Number(form.d) : undefined,
          p: form.p ? Number(form.p) : undefined,
          q: form.q ? Number(form.q) : undefined,
          vCannon, pir, vFinal,
        };
        result = calcEstimate(input);
      }

      const display: DisplayResult = {
        vChemFmt: round1(result.vChem).toFixed(1),
        vWaterFmt: round1(result.vWater).toFixed(1),
        RFmt: result.R.toFixed(2),
        vChemRaw: result.vChem.toFixed(4),
        vWaterRaw: result.vWater.toFixed(4),
      };

      this.setData({ errorMsg: '', warnings: result.warnings, result: display, detailOpen: false });

      // 持久化
      setLastForm(input);
      addHistory({ id: newId(), createdAt: Date.now(), input, result });
    } catch (err) {
      this.setData({ errorMsg: (err as Error).message, warnings: [], result: null });
    }
  },
});

function mustNumber(s: string, label: string): number {
  const n = Number(s);
  if (!isFinite(n) || n <= 0) throw new Error(`${label}必须是大于 0 的数字`);
  return n;
}

function pirToInputStr(p: number): string {
  // 把内部小数 PIR 转回用户友好的百分数字符串（如 0.02 → "2"）
  return String(Number((p * 100).toFixed(4)));
}
```

- [ ] **Step 5: 在微信开发者工具中预览**

Run: 在微信开发者工具打开项目（替换为自己的 AppID），进入「计算」页：
- 默认值（PIR=2, V_cannon=1000, V_final=500）+ 输入 V_out=11356 → 点计算 → 应得「药剂 113.6 ml / 加水 386.4 ml / R = 11.36」
- 切到估算 → D=1.25 → 计算 → 应得「药剂 120.0 ml / 加水 380.0 ml / R = 12.00」
- 故意填 V_out=500（< 1000）→ 应弹红色 alert
- 估算只填 Q=8 → 应得 95.7 / 404.3 + 黄色「已根据流量推荐喷芯口径 1.4 mm」

如果交互正常但数字不一致，先回到 jest 验证 utils 没问题，再排查 page 层。

- [ ] **Step 6: Commit**

```bash
git add miniprogram/pages/calc/
git commit -m "feat(page): 计算页（输入表单 + 结果 + 警告）"
```

---

## Task 12: pages/history — 历史列表

**Files:**
- Create: `miniprogram/pages/history/index.ts`
- Create: `miniprogram/pages/history/index.wxml`
- Create: `miniprogram/pages/history/index.wxss`
- Create: `miniprogram/pages/history/index.json`

紧凑列表，每行可点跳详情。空态有提示。

- [ ] **Step 1: index.json**

```json
{ "navigationBarTitleText": "历史记录", "usingComponents": {} }
```

- [ ] **Step 2: index.wxml**

```xml
<view class="page">
  <view wx:if="{{items.length === 0}}" class="empty">
    <text>还没有计算记录</text>
    <text class="empty__sub">在「计算」页点一次「计算」即可</text>
  </view>

  <view wx:for="{{items}}" wx:key="id" class="row" data-id="{{item.id}}" bindtap="openDetail">
    <view class="row__lead">
      <view class="row__top">
        <text class="row__recipe">{{item.recipeFmt}}<text class="row__u"> ml</text></text>
        <text class="row__tag">{{item.modeLabel}}</text>
      </view>
      <text class="row__sub">{{item.subLine}}</text>
    </view>
    <text class="row__time">{{item.timeFmt}}</text>
    <text class="row__chev">›</text>
  </view>
</view>
```

- [ ] **Step 3: index.wxss**

```css
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding-top: 200rpx;
  gap: 12rpx;
  color: var(--text-sub);
}
.empty__sub { font-size: 22rpx; color: var(--text-dim); }

.row {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 20rpx 24rpx;
  border: 2rpx solid var(--border);
  border-radius: 20rpx;
  margin-bottom: 12rpx;
  background: #fff;
}
.row__lead { flex: 1; min-width: 0; }
.row__top { display: flex; align-items: baseline; gap: 12rpx; }
.row__recipe { font-weight: 700; font-size: 28rpx; }
.row__u { color: var(--text-sub); font-weight: 500; font-size: 22rpx; }
.row__tag {
  font-size: 20rpx; padding: 2rpx 10rpx; border-radius: 6rpx;
  background: #F4F4F5; color: var(--text); font-weight: 600;
}
.row__sub {
  display: block;
  color: var(--text-sub); font-size: 22rpx; margin-top: 6rpx;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.row__time { color: var(--text-dim); font-size: 22rpx; flex-shrink: 0; }
.row__chev { color: var(--text-dim); font-size: 32rpx; padding: 0 8rpx; }
```

- [ ] **Step 4: index.ts**

```ts
import { getHistory } from '../../utils/storage';
import type { HistoryEntry } from '../../utils/storage';
import { round1, formatRelativeTime } from '../../utils/format';

interface DisplayItem {
  id: string;
  recipeFmt: string;
  modeLabel: string;
  subLine: string;
  timeFmt: string;
}

Page({
  data: { items: [] as DisplayItem[] },

  onShow() {
    const list = getHistory();
    this.setData({ items: list.map(toDisplay) });
  },

  openDetail(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string;
    wx.navigateTo({ url: `/pages/history-detail/index?id=${encodeURIComponent(id)}` });
  },
});

function toDisplay(e: HistoryEntry): DisplayItem {
  const { input, result } = e;
  const pirPercent = (input.pir * 100).toFixed(input.pir < 0.01 ? 2 : 1).replace(/\.0$/, '');
  const subParts: string[] = [
    `PIR ${pirPercent}%`,
    `${input.vCannon}ml`,
  ];
  if (input.mode === 'estimate' && input.d != null) {
    subParts.push(`D ${input.d}`);
  }
  subParts.push(`R ${result.R.toFixed(2)}`);

  return {
    id: e.id,
    recipeFmt: `${round1(result.vChem).toFixed(1)} + ${round1(result.vWater).toFixed(1)}`,
    modeLabel: input.mode === 'precise' ? '精确' : '估算',
    subLine: subParts.join(' · '),
    timeFmt: formatRelativeTime(e.createdAt),
  };
}
```

- [ ] **Step 5: 在开发者工具验证**

完成 Task 11 后已经会写历史。打开「历史」tab → 应能看到刚才计算的几条；点任意一条 → 跳到详情页（Task 13 完成前会报「页面不存在」，这是预期的）。

- [ ] **Step 6: Commit**

```bash
git add miniprogram/pages/history/
git commit -m "feat(page): 历史列表（紧凑卡片 + 跳详情）"
```

---

## Task 13: pages/history-detail — 历史详情

**Files:**
- Create: `miniprogram/pages/history-detail/index.ts`
- Create: `miniprogram/pages/history-detail/index.wxml`
- Create: `miniprogram/pages/history-detail/index.wxss`
- Create: `miniprogram/pages/history-detail/index.json`

- [ ] **Step 1: index.json**

```json
{ "navigationBarTitleText": "历史详情", "usingComponents": {} }
```

- [ ] **Step 2: index.wxml**

```xml
<view wx:if="{{!entry}}" class="page">
  <view class="empty">记录不存在或已被删除</view>
</view>

<view wx:else class="page">
  <view class="meta">{{timeFmt}} · {{modeLabel}}</view>

  <view class="section">
    <view class="section__title">配方</view>
    <view class="kv"><text class="k">药剂</text><text class="v">{{result.vChemFmt}}<text class="u">ml</text></text></view>
    <view class="kv"><text class="k">加水</text><text class="v">{{result.vWaterFmt}}<text class="u">ml</text></text></view>
  </view>

  <view class="section">
    <view class="section__title">参数</view>
    <view wx:for="{{paramRows}}" wx:key="k" class="kv">
      <text class="k">{{item.k}}</text><text class="v-sm">{{item.v}}</text>
    </view>
  </view>

  <view wx:for="{{warnings}}" wx:key="*this" class="alert alert-warn">
    <text class="ic">!</text><text>{{item}}</text>
  </view>

  <button class="btn-primary" bindtap="onRecalc">再算一次</button>
  <button class="btn-ghost" bindtap="onDelete">删除</button>
</view>
```

- [ ] **Step 3: index.wxss**

```css
.meta { color: var(--text-sub); font-size: 24rpx; margin-bottom: 24rpx; }

.section { margin-bottom: 24rpx; }
.section__title {
  font-size: 22rpx;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-sub);
  margin-bottom: 12rpx;
}

.kv {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  padding: 18rpx 24rpx;
  border: 2rpx solid var(--border);
  border-radius: 16rpx;
  margin-bottom: 10rpx;
  background: #fff;
}
.k { color: var(--text-sub); font-size: 26rpx; }
.v { font-weight: 700; font-size: 32rpx; }
.v-sm { font-weight: 600; font-size: 28rpx; }
.u { color: var(--text-sub); font-size: 22rpx; font-weight: 500; margin-left: 4rpx; }

.btn-ghost { margin-top: 16rpx; }

.empty { padding-top: 200rpx; text-align: center; color: var(--text-sub); }
```

- [ ] **Step 4: index.ts**

```ts
import { getHistory, deleteHistory, setLastForm } from '../../utils/storage';
import type { HistoryEntry } from '../../utils/storage';
import { round1, formatRelativeTime } from '../../utils/format';

Page({
  data: {
    entry: null as HistoryEntry | null,
    timeFmt: '',
    modeLabel: '',
    result: null as { vChemFmt: string; vWaterFmt: string } | null,
    paramRows: [] as { k: string; v: string }[],
    warnings: [] as string[],
  },

  onLoad(query: Record<string, string | undefined>) {
    const id = query.id;
    if (!id) return;
    const entry = getHistory().find(e => e.id === id);
    if (!entry) return;

    const { input, result } = entry;
    const rows: { k: string; v: string }[] = [
      { k: 'PIR',      v: `${(input.pir * 100).toFixed(input.pir < 0.01 ? 2 : 1).replace(/\.0$/, '')}%` },
      { k: 'V_cannon', v: `${input.vCannon} ml` },
      { k: 'V_final',  v: `${input.vFinal} ml` },
    ];
    if (input.mode === 'precise') {
      rows.push({ k: 'V_out', v: `${input.vOut} ml` });
    } else {
      if (input.d != null) rows.push({ k: 'D', v: `${input.d} mm` });
      if (input.p != null) rows.push({ k: 'P', v: `${input.p} bar` });
      if (input.q != null) rows.push({ k: 'Q', v: `${input.q} L/min` });
    }
    rows.push({ k: 'R', v: result.R.toFixed(2) });

    this.setData({
      entry,
      timeFmt: new Date(entry.createdAt).toLocaleString(),
      modeLabel: input.mode === 'precise' ? '精确模式' : '估算模式',
      result: {
        vChemFmt: round1(result.vChem).toFixed(1),
        vWaterFmt: round1(result.vWater).toFixed(1),
      },
      paramRows: rows,
      warnings: result.warnings,
    });
  },

  onRecalc() {
    if (!this.data.entry) return;
    setLastForm(this.data.entry.input);
    wx.switchTab({ url: '/pages/calc/index' });
  },

  onDelete() {
    if (!this.data.entry) return;
    const id = this.data.entry.id;
    wx.showModal({
      title: '删除',
      content: '确定要删除这条记录？',
      confirmText: '删除',
      confirmColor: '#DC2626',
      success: (res) => {
        if (res.confirm) {
          deleteHistory(id);
          wx.navigateBack();
        }
      },
    });
  },
});
```

- [ ] **Step 5: 在开发者工具验证**

- 从历史列表点一条 → 进入详情，参数完整
- 「再算一次」→ 跳「计算」tab，表单按记录回填
- 「删除」→ 弹原生确认 → 确认 → 列表少一条

- [ ] **Step 6: Commit**

```bash
git add miniprogram/pages/history-detail/
git commit -m "feat(page): 历史详情（再算一次 + 删除）"
```

---

## Task 14: pages/about — 关于页

**Files:**
- Create: `miniprogram/pages/about/index.ts`
- Create: `miniprogram/pages/about/index.wxml`
- Create: `miniprogram/pages/about/index.wxss`
- Create: `miniprogram/pages/about/index.json`

静态内容：PIR 科普 + 公式说明 + 免责声明 + 版本号 + 反馈方式。

- [ ] **Step 1: index.json**

```json
{ "navigationBarTitleText": "关于", "usingComponents": {} }
```

- [ ] **Step 2: index.wxml**

```xml
<view class="page about">
  <view class="block">
    <view class="block__h">什么是 PIR</view>
    <text>PIR（Panel Impact Ratio）= 落在车身漆面的混合水流中，药剂所占的体积比。是药剂厂商指定使用浓度的标准方式。</text>
  </view>

  <view class="block">
    <view class="block__h">精确模式公式</view>
    <text>R = V_out / V_cannon</text>
    <text>V_chem = V_final × R × p</text>
    <text>V_water = V_final − V_chem</text>
  </view>

  <view class="block">
    <view class="block__h">估算模式公式</view>
    <text>R = R_ref × (D_ref / D)² × √(P_ref / P)</text>
    <text>锚点：R_ref = 12, D_ref = 1.25 mm, P_ref = 120 bar（中等家用机校准）</text>
  </view>

  <view class="alert alert-warn">
    <text class="ic">!</text>
    <text>估算模式基于经验校准，误差可能 ±30%。介意精度请用精确模式做一次喷水实验校准。</text>
  </view>

  <view class="meta">
    <text>v1.0.0</text>
    <text class="dim">反馈：github.com/TomCN0803/pir_mix_calc/issues</text>
  </view>
</view>
```

- [ ] **Step 3: index.wxss**

```css
.about .block { margin-bottom: 32rpx; display: flex; flex-direction: column; gap: 12rpx; }
.about .block__h { font-weight: 700; font-size: 30rpx; margin-bottom: 4rpx; }
.about text { color: var(--text); font-size: 26rpx; line-height: 1.6; }
.about .meta { display: flex; flex-direction: column; gap: 8rpx; margin-top: 32rpx; padding-top: 24rpx; border-top: 2rpx solid var(--border); font-size: 22rpx; }
.about .meta .dim { color: var(--text-sub); }
```

- [ ] **Step 4: index.ts**

```ts
Page({});
```

- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/about/
git commit -m "feat(page): 关于页"
```

---

## Task 15: 端到端冒烟测试 + 验收

- [ ] **Step 1: 跑全套单元测试**

Run: `npx jest`
Expected: 所有 test PASS（应有 ~35 个）。任何失败先修。

- [ ] **Step 2: 在微信开发者工具按设计文档 §12 验收清单走一遍**

打开开发者工具，导入项目，替换为自己的 AppID。逐项验证：

**模式 1（精确）三例：**
- V_out=11356, V_cannon=1000, p=2%, V_final=1000 → 227.1 / 772.9（误差 < 0.01 ml；UI 显示 1 位小数）
- V_out=11356, V_cannon=1000, p=2%, V_final=500 → 113.6 / 386.4
- V_out=8000, V_cannon=1000, p=0.5%, V_final=500 → 20.0 / 480.0

**模式 2（估算）五例：**
- D=1.25, P=120, p=2%, V_final=500 → 120.0 / 380.0
- D=1.4, P=145, p=1%, V_final=500 → 43.5 / 456.5
- D=1.0, P=100, p=2%, V_final=500 → 205.4 / 294.6
- 仅 Q=8, P=120, p=2%, V_final=500 → 95.7 / 404.3 + 「自动推荐 D=1.4」warning
- D=1.25, Q=12, P=120, p=2%, V_final=500 → 120.0 / 380.0 + 「偏差 71%」warning

**硬错误：**
- V_out < V_cannon → 红 alert 阻断
- V_final > V_cannon → 红 alert 阻断
- 估算 D 与 Q 都为空 → 红 alert 阻断

**历史 / 详情：**
- 算一次 → 历史列表新增一条（最新在顶）
- 点列表行 → 进详情；显示完整参数
- 「再算一次」→ 回「计算」tab；表单已被回填
- 「删除」→ 弹确认框 → 列表少一条
- 算 51+ 次后，列表始终保持 50 条上限

**视觉：**
- tabBar 在底部，三个 tab 切换正常
- 计算页警告/错误：黄色 / 红色卡片样式
- 选填字段（估算的 P / Q）有「选填」徽标

- [ ] **Step 3: 修复发现的问题（如有）**

每修一项做一个 commit。

- [ ] **Step 4: 总收尾 commit（如有 README/版本号补充）**

```bash
git status
# 若仍有变化：
git add -A
git commit -m "chore: V1 验收完成"
```

---

## 完成定义（DoD）

- `npx jest` 全 PASS
- 设计文档 §12 验收清单 8 个例子 + 所有硬错误场景全部通过手工冒烟
- 项目能在微信开发者工具中真机预览（用户替换 AppID 后）
- 所有代码已 commit 到 main
