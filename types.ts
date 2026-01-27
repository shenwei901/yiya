
export interface RawRecord {
  shopName: string;
  date: string; 
  period: string; 
  platform: string;
  revenue: number; 
  adSpend: number; 
  orders: number;
  completionRate: number;
  [key: string]: any;
}

export interface FinancialEntry {
  cost: number;           // 成本
  systemProfit: number;   // 系统利润 (输入)
  rebateRate: number;     // 返点比例 (%)
  commissionRate: number; // 扣点比例 (%)
}

export interface ProfitRecord extends RawRecord {
  manualCost: number;     
  systemProfitInput: number; 
  rebateRate: number;
  commissionRate: number;
  rebateAmount: number;    // 成本 * 返点率
  commissionAmount: number; // 销售数据 * 扣点率
  netProfit: number;       // 系统利润 - 推广费 - 扣点 + 返点
  profitMargin: number;    // 新毛利 / 销售数据
}

export type ViewType = 'dashboard' | 'shop-data' | 'promotion-data' | 'new-profit-data' | 'daily-profit' | 'import' | 'future-queen-import' | 'costs' | 'profit-table' | 'settings';
