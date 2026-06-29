export interface CalculatorInputs {
  buffPrice: number;
  steamPrice: number;
  cooldownDays?: number;
}

export interface CalculatorResult {
  grossRevenue: number;            // 扣除手续费前收入 = steamPrice
  totalFeeRate: number;            // 总手续费率
  steamFee: number;                // Steam 市场服务费
  platformFee: number;             // Steam 平台服务费
  netRevenue: number;              // 扣除手续费后 = steamPrice x (1 - totalFeeRate)
  actualValue: number;             // 实际价值
  cost: number;                    // BUFF买入价
  profit: number;                  // 利润
  roiPercent: number;              // 利润率
  discountRate: number | null;     // 折扣率 = cost / netRevenue * 100
  isProfitable: boolean;           // 是否值得购买
}

// 费率设置
export interface FeeSettings {
  marketFeeRate: number;    // Steam 市场服务费率 (默认 0.10)
  platformFeeRate: number;  // Steam 平台服务费率 (默认 0.05)
}

// 应用设置
export interface AppSettings {
  feeSettings: FeeSettings;
  defaultCooldownDays: number;
  language: string;  // 'zh-CN' | 'en-US'
}

// 饰品磨损度
export type WearLevel = 'FN' | 'MW' | 'FT' | 'WW' | 'BS';

// 饰品类别
export type SkinCategory =
  | 'Rifle'
  | 'Pistol'
  | 'SMG'
  | 'Shotgun'
  | 'Sniper'
  | 'Knife'
  | 'Gloves'
  | 'Other';

// 记录类型：计算记录 vs 购入记录
export type RecordType = 'calculation' | 'purchase';

// 记录状态
export type RecordStatus =
  | 'calculated'   // 仅计算，未购入
  | 'purchased'    // 已购入，进入冷却
  | 'cooldown'     // 冷却中
  | 'sellable'     // 冷却结束，可出售
  | 'sold';        // 已售出

// 旧版记录状态（仅用于数据迁移）
export type LegacyRecordStatus = 'pending' | 'sold';

// 一条饰品倒余额记录
export interface SkinRecord {
  id: string;
  recordType: RecordType;
  status: RecordStatus;
  category: SkinCategory;
  series: string;               // 系列，如 AK-47、M4A4
  name: string;                 // 皮肤名称
  wear: WearLevel;              // 磨损级别
  wearValue: number | null;     // 具体磨损值，如 0.1543
  buyPrice: number;             // BUFF买入价
  steamPrice: number;           // Steam 市场参考价（预期/计算时）
  actualSellPrice: number | null;  // 实际卖出价
  cooldownDays: number;
  buyDate: string;              // 购买日期 ISO 字符串
}

// 旧版数据结构（仅用于数据迁移）
export interface LegacySkinRecord {
  id: string;
  category: SkinCategory;
  name: string;
  wear: WearLevel;
  buyPrice: number;
  expectedSellPrice: number;
  actualSellPrice: number | null;
  cooldownDays: number;
  buyDate: string;
  status: LegacyRecordStatus;
}

// 视图类型
export type ViewType = 'calculator' | 'history' | 'params' | 'settings';

// ─── 皮肤字典（P4 参数管理） ───

// 每个系列下的皮肤名称列表
export interface SkinDictionary {
  [category: string]: SeriesEntry[];
}

export interface SeriesEntry {
  series: string;
  skinNames: string[];
}

// 排序选项
export type SortField = 'buyDate' | 'discountRate' | 'profit';
export type SortDirection = 'asc' | 'desc';

// 筛选状态
export interface FilterState {
  category: SkinCategory | '';
  series: string;
  status: RecordStatus | '';
  discountRateMin: string;
  discountRateMax: string;
  sortField: SortField;
  sortDirection: SortDirection;
}
