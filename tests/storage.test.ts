import { HISTORY_LIMIT } from "../miniprogram/utils/constants";
import type { PreciseInput, CalcResult } from "../miniprogram/utils/pir";
import {
  getHistory,
  addHistory,
  deleteHistory,
  getLastForm,
  setLastForm,
  clearLastForm,
} from "../miniprogram/utils/storage";
import type { HistoryEntry } from "../miniprogram/utils/storage";

declare const wx: { __clearStorageForTest: () => void };

beforeEach(() => {
  wx.__clearStorageForTest();
});

const mkInput = (i: number): PreciseInput => ({
  mode: "precise",
  vOut: 11000 + i,
  vCannon: 1000,
  pir: 0.02,
  vFinal: 500,
});
const mkResult = (i: number): CalcResult => ({
  vChem: 100 + i,
  vWater: 400 - i,
  R: 11 + i / 100,
  warnings: [],
});
const mkEntry = (i: number, ts: number): HistoryEntry => ({
  id: `id-${i}`,
  createdAt: ts,
  input: mkInput(i),
  result: mkResult(i),
});

describe("history storage", () => {
  test("空时返回空数组", () => {
    expect(getHistory()).toEqual([]);
  });

  test("addHistory 后能取回；最新在前", () => {
    addHistory(mkEntry(1, 1000));
    addHistory(mkEntry(2, 2000));
    const list = getHistory();
    expect(list.length).toBe(2);
    expect(list[0].id).toBe("id-2");
    expect(list[1].id).toBe("id-1");
  });

  test("deleteHistory 按 id 删除", () => {
    addHistory(mkEntry(1, 1000));
    addHistory(mkEntry(2, 2000));
    deleteHistory("id-1");
    const list = getHistory();
    expect(list.map((e) => e.id)).toEqual(["id-2"]);
  });

  test("与 list[0] 输入完全相同时跳过（防连点同样输入挤掉历史）", () => {
    addHistory(mkEntry(1, 1000));
    addHistory(mkEntry(1, 2000)); // 同 input，不同 id/ts → 应被跳过
    const list = getHistory();
    expect(list.length).toBe(1);
    expect(list[0].id).toBe("id-1");
  });

  test("输入不同时正常追加", () => {
    addHistory(mkEntry(1, 1000));
    addHistory(mkEntry(2, 2000)); // 不同 input → 写入
    addHistory(mkEntry(2, 3000)); // 与 list[0] 同 input → 跳过
    const list = getHistory();
    expect(list.length).toBe(2);
    expect(list[0].id).toBe("id-2");
  });

  test("超过 HISTORY_LIMIT 时 FIFO 截断", () => {
    for (let i = 0; i < HISTORY_LIMIT + 5; i++) {
      addHistory(mkEntry(i, 1000 + i));
    }
    const list = getHistory();
    expect(list.length).toBe(HISTORY_LIMIT);
    // 最早的 5 条被丢
    expect(list[list.length - 1].id).toBe("id-5");
    expect(list[0].id).toBe(`id-${HISTORY_LIMIT + 4}`);
  });
});

describe("lastForm storage", () => {
  test("空时返回 null", () => {
    expect(getLastForm()).toBeNull();
  });

  test("set / get 一致", () => {
    const input = mkInput(7);
    setLastForm(input);
    expect(getLastForm()).toEqual(input);
  });

  test("clearLastForm 后变 null", () => {
    setLastForm(mkInput(7));
    clearLastForm();
    expect(getLastForm()).toBeNull();
  });
});
