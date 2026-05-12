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
  // 防连点：与 list[0] 输入完全相同时跳过（计算函数仍会执行，仅历史不重复）
  if (list.length > 0 && JSON.stringify(list[0].input) === JSON.stringify(entry.input)) {
    return;
  }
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
