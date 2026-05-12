import { getHistory } from '../../utils/storage';
import type { HistoryEntry } from '../../utils/storage';
import { round1, formatRelativeTime, formatPirPercent } from '../../utils/format';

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
  const subParts: string[] = [
    `PIR ${formatPirPercent(input.pir)}%`,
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
