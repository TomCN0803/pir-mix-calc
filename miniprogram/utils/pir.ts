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
