import {
  COMMON_D,
  D_REF,
  P_REF,
  Q_REF,
  R_REF,
  D_MIN,
  D_MAX,
  P_MIN,
  P_MAX,
  DEFAULT_P,
  Q_DEVIATION_THRESHOLD,
} from "./constants";

export function parsePir(input: string | number): number {
  const raw = typeof input === "number" ? String(input) : input.trim();
  const hasPercent = raw.includes("%");
  const n = parseFloat(raw.replace(/\s|%/g, ""));
  if (!isFinite(n) || n <= 0) {
    throw new Error("PIR 必须是正数");
  }
  if (hasPercent) return n / 100;
  return n > 1 ? n / 100 : n;
}

export type Mode = "precise" | "estimate";

export interface PreciseInput {
  mode: "precise";
  vOut: number;
  vCannon: number;
  pir: number;
  vFinal: number;
}

// NOTE: spec §5.1 把 d 写成必填，但实际上 d 与 q 至少填一项即可（例 2.4 自动推荐 D）。
// 此处放宽为可选，运行时 calcEstimate 会校验「d 与 q 都为空」并抛错。
export interface EstimateInput {
  mode: "estimate";
  d?: number;
  p?: number;
  q?: number;
  vCannon: number;
  pir: number;
  vFinal: number;
}

export interface CalcResult {
  vChem: number; // ml，未四舍五入；展示层做 toFixed
  vWater: number;
  R: number;
  warnings: string[];
}

function validateCommon(vCannon: number, vFinal: number): void {
  if (!(vCannon > 0)) throw new Error("PA 壶容量必须大于 0");
  if (!(vFinal > 0)) throw new Error("配制量必须大于 0");
  if (vFinal > vCannon) throw new Error("配制量不能超过壶容");
}

export function calcPrecise(input: PreciseInput): CalcResult {
  validateCommon(input.vCannon, input.vFinal);
  if (input.vOut < input.vCannon) {
    throw new Error("实测出水量不应小于 PA 壶容量，请检查实验数据");
  }
  const R = input.vOut / input.vCannon;
  if (R * input.pir >= 1) {
    throw new Error("PIR 过高 / 稀释比过大，物理上无法满足。请降低 PIR 或检查数据");
  }
  const vChem = input.vFinal * R * input.pir;
  const vWater = input.vFinal - vChem;
  return { vChem, vWater, R, warnings: [] };
}

export function predictQ(d: number, p: number): number {
  return Q_REF * Math.pow(d / D_REF, 2) * Math.sqrt(p / P_REF);
}

export function recommendD(q: number, p: number): number {
  const raw = D_REF * Math.sqrt(q / Q_REF) * Math.pow(p / P_REF, -0.25);
  return COMMON_D.reduce((best, d) => (Math.abs(d - raw) < Math.abs(best - raw) ? d : best));
}

function clamp(x: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, x));
}

export function calcEstimate(input: EstimateInput): CalcResult {
  if (input.d == null && input.q == null) {
    throw new Error("请至少填喷芯口径或洗车机流量");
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
        `输入流量 ${input.q} L/min 与该喷芯理论流量 ${qPred.toFixed(1)} L/min 偏差 ${(dev * 100).toFixed(0)}%，请核对喷芯口径或洗车机参数`,
      );
    }
  }

  const R = R_REF * Math.pow(D_REF / d, 2) * Math.sqrt(P_REF / p);

  if (R * input.pir >= 1) {
    throw new Error("PIR 过高 / 稀释比过大，物理上无法满足。请降低 PIR 或检查数据");
  }

  const vChem = input.vFinal * R * input.pir;
  const vWater = input.vFinal - vChem;
  return { vChem, vWater, R, warnings };
}
