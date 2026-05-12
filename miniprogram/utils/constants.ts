// 估算模式经验锚点（K5 类设备 + 中等 PA 壶校准）
export const R_REF = 12;
export const D_REF = 1.25;     // mm
export const P_REF = 120;      // bar
export const Q_REF = 7.0;      // L/min（D_REF + P_REF 下的参考流量）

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
