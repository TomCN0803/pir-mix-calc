import { getHistory, deleteHistory, setLastForm } from '../../utils/storage';
import type { HistoryEntry } from '../../utils/storage';
import { round1 } from '../../utils/format';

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
