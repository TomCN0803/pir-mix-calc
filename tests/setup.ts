type Store = Record<string, unknown>;
const store: Store = {};

(global as unknown as { wx: unknown }).wx = {
  setStorageSync: (k: string, v: unknown) => {
    store[k] = v;
  },
  getStorageSync: (k: string) => (k in store ? store[k] : ""),
  removeStorageSync: (k: string) => {
    delete store[k];
  },
  // 测试用：清空（在 beforeEach 中调用）
  __clearStorageForTest: () => {
    for (const k of Object.keys(store)) delete store[k];
  },
};
