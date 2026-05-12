import { round1, formatPirPercent } from "../../utils/format";
import { parsePir, calcPrecise, calcEstimate } from "../../utils/pir";
import type { PreciseInput, EstimateInput, CalcResult } from "../../utils/pir";
import { addHistory, getLastForm, setLastForm, newId } from "../../utils/storage";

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
  vCannon: "1000",
  pir: "2",
  vFinal: "500",
  vOut: "",
  d: "",
  p: "",
  q: "",
};

Page({
  data: {
    mode: "precise" as "precise" | "estimate",
    form: { ...EMPTY_FORM },
    errorMsg: "",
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
    if (last.mode === "precise") {
      form.vOut = String(last.vOut);
    } else {
      if (last.d != null) form.d = String(last.d);
      if (last.p != null) form.p = String(last.p);
      if (last.q != null) form.q = String(last.q);
    }
    this.setData({ mode: last.mode, form, errorMsg: "", warnings: [], result: null });
  },

  switchMode(e: WechatMiniprogram.TouchEvent) {
    const mode = e.currentTarget.dataset.mode as "precise" | "estimate";
    this.setData({ mode, errorMsg: "", warnings: [], result: null });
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
      const vCannon = mustNumber(form.vCannon, "PA 壶容量");
      const vFinal = mustNumber(form.vFinal, "配制量");

      let result: CalcResult;
      let input: PreciseInput | EstimateInput;
      if (mode === "precise") {
        const vOut = mustNumber(form.vOut, "实测出水量");
        input = { mode: "precise", vOut, vCannon, pir, vFinal };
        result = calcPrecise(input);
      } else {
        input = {
          mode: "estimate",
          d: form.d ? Number(form.d) : undefined,
          p: form.p ? Number(form.p) : undefined,
          q: form.q ? Number(form.q) : undefined,
          vCannon,
          pir,
          vFinal,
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

      this.setData({ errorMsg: "", warnings: result.warnings, result: display, detailOpen: false });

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
  // 始终输出带 % 的字符串，避免 sub-1% 值（如 0.0005）回填后被 parsePir 误读为小数。
  // 如 0.02 → "2%"；0.0005 → "0.05%"。
  return `${formatPirPercent(p)}%`;
}
