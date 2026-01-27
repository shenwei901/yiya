
import React, { useState } from 'react';
import { FinancialEntry, RawRecord } from '../types';

interface CostManagerProps {
  rawRecords: RawRecord[];
  periods: string[];
  platforms: string[];
  entries: Record<string, FinancialEntry>;
  selectedPeriod: string;
  onPeriodChange: (p: string) => void;
  onUpdate: (key: string, field: keyof FinancialEntry, val: number) => void;
}

const normalizePeriod = (p: string) => p ? p.replace(/\s+/g, '').trim() : '';

const CostManager: React.FC<CostManagerProps> = ({ 
  rawRecords,
  periods, 
  platforms,
  entries, 
  selectedPeriod, 
  onPeriodChange, 
  onUpdate 
}) => {
  // 使用refs来管理批量设置的输入框
  const batchRebateRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  const batchCommissionRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  
  // 渲染前再次清洗，确保选项唯一
  // Fix: Explicitly cast Array.from result to string[] to resolve 'unknown' type errors for sort parameters a and b.
  const uniquePeriods = (Array.from(new Set(periods.map(normalizePeriod))) as string[]).sort((a, b) => {
    const getVal = (s: string) => {
      const match = s.match(/(\d+)月(\d+)日/);
      return match ? parseInt(match[1]) * 100 + parseInt(match[2]) : 0;
    };
    return getVal(a) - getVal(b);
  });

  const getShopsForPlatform = (platform: string) => {
    return Array.from(new Set(
      rawRecords
        .filter(r => r.platform === platform && normalizePeriod(r.period) === normalizePeriod(selectedPeriod))
        .map(r => r.shopName)
    )).sort();
  };

  if (rawRecords.length === 0) {
    return (
      <div className="bg-white p-20 rounded-[2.5rem] border-2 border-dashed border-slate-200 text-center shadow-soft-xl">
        <h3 className="text-xl font-black text-slate-800">未检测到经营数据</h3>
        <p className="text-slate-400 text-sm mt-2 font-medium">请先前往“数据导入”上传报表。</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8 pb-10">
      <div className="bg-white p-6 lg:p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-5">
          <div className="flex flex-col space-y-1.5">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-indigo-600">录入周期 (已强制合并显示)</span>
            <select 
              value={normalizePeriod(selectedPeriod)} 
              onChange={(e) => onPeriodChange(e.target.value)}
              className="px-5 py-3 bg-white border-2 border-indigo-100 rounded-2xl text-sm font-black outline-none focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 transition-all shadow-sm"
            >
              {uniquePeriods.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="text-center sm:text-right bg-indigo-50/50 p-4 rounded-3xl border border-indigo-100">
          <p className="text-[10px] text-indigo-500 font-black uppercase tracking-widest leading-none">
            数据核查
          </p>
          <p className="text-[11px] text-indigo-700 font-bold mt-2">
            当前显示 [{normalizePeriod(selectedPeriod)}] 的店铺，记录已根据周期名进行唯一化处理。
          </p>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-soft-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1000px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                <th className="px-8 py-5 sticky left-0 bg-slate-50 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">平台 / 店铺名称</th>
                <th className="px-6 py-5">销售成本 (元)</th>
                <th className="px-6 py-5">系统利润 (元)</th>
                <th className="px-6 py-5">返点 (%)</th>
                <th className="px-6 py-5">扣点 (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {platforms.map(platform => {
                const platformShops = getShopsForPlatform(platform);
                if (platformShops.length === 0) return null;

                return (
                  <React.Fragment key={platform}>
                    <tr className="bg-slate-900 text-white">
                      <td colSpan={5} className="px-8 py-3 text-[10px] font-black uppercase tracking-widest sticky left-0 bg-slate-900 z-10">
                        {platform}
                      </td>
                    </tr>
                    {/* 平台批量设置行 */}
                    <tr className="bg-slate-50">
                      <td className="px-8 py-4">
                        <span className="text-[9px] font-black text-slate-500 uppercase tracking-wider">批量设置</span>
                      </td>
                      <td className="px-6 py-4">
                        {/* 不支持批量设置销售成本 */}
                      </td>
                      <td className="px-6 py-4">
                        {/* 不支持批量设置系统利润 */}
                      </td>
                      <td className="px-6 py-4 space-y-2">
                        <div className="flex items-center space-x-2">
                          <input 
                            type="number"
                            key={`batch-rebate-${platform}`}
                            placeholder="0"
                            className="w-full max-w-[80px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-indigo-600 outline-none transition-all"
                            ref={(el) => {
                              batchRebateRefs.current[platform] = el;
                            }}
                          />
                          <button 
                            onClick={() => {
                              const input = batchRebateRefs.current[platform];
                              if (input) {
                                const value = parseFloat(input.value) || 0;
                                if (value >= 0) {
                                  platformShops.forEach(shop => {
                                    const entryKey = `${shop}-${normalizePeriod(selectedPeriod)}-${platform}`;
                                    onUpdate(entryKey, 'rebateRate', value);
                                  });
                                  input.value = '';
                                }
                              }
                            }}
                            className="px-3 py-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-xl text-[9px] font-black uppercase tracking-wider transition-colors"
                          >
                            应用
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 space-y-2">
                        <div className="flex items-center space-x-2">
                          <input 
                            type="number"
                            key={`batch-commission-${platform}`}
                            placeholder="0"
                            className="w-full max-w-[80px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-rose-500 outline-none transition-all"
                            ref={(el) => {
                              batchCommissionRefs.current[platform] = el;
                            }}
                          />
                          <button 
                            onClick={() => {
                              const input = batchCommissionRefs.current[platform];
                              if (input) {
                                const value = parseFloat(input.value) || 0;
                                if (value >= 0) {
                                  platformShops.forEach(shop => {
                                    const entryKey = `${shop}-${normalizePeriod(selectedPeriod)}-${platform}`;
                                    onUpdate(entryKey, 'commissionRate', value);
                                  });
                                  input.value = '';
                                }
                              }
                            }}
                            className="px-3 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl text-[9px] font-black uppercase tracking-wider transition-colors"
                          >
                            应用
                          </button>
                        </div>
                      </td>
                    </tr>
                    {platformShops.map(shop => {
                      const entryKey = `${shop}-${normalizePeriod(selectedPeriod)}-${platform}`;
                      const entry = entries[entryKey] || { cost: 0, systemProfit: 0, rebateRate: 0, commissionRate: 0 };
                      
                      return (
                        <tr key={entryKey} className="hover:bg-indigo-50/20 transition-colors group">
                          <td className="px-8 py-5 sticky left-0 bg-white group-hover:bg-[#f8f9ff] z-10 border-r border-slate-100 shadow-[2px_0_5px_rgba(0,0,0,0.01)]">
                            <span className="text-xs font-bold text-slate-700">{shop}</span>
                          </td>
                          <td className="px-6 py-5">
                            <input 
                              type="number"
                              value={entry.cost || ''}
                              onChange={(e) => onUpdate(entryKey, 'cost', parseFloat(e.target.value) || 0)}
                              className="w-full max-w-[160px] px-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black outline-none transition-all"
                              placeholder="0.00"
                            />
                          </td>
                          <td className="px-6 py-5">
                            <input 
                              type="number"
                              value={entry.systemProfit || ''}
                              onChange={(e) => onUpdate(entryKey, 'systemProfit', parseFloat(e.target.value) || 0)}
                              className="w-full max-w-[160px] px-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-emerald-600 outline-none transition-all"
                              placeholder="0.00"
                            />
                          </td>
                          <td className="px-6 py-5">
                            <input 
                              type="number"
                              value={entry.rebateRate || ''}
                              onChange={(e) => onUpdate(entryKey, 'rebateRate', parseFloat(e.target.value) || 0)}
                              className="w-full max-w-[100px] px-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-indigo-600 outline-none transition-all"
                              placeholder="0"
                            />
                          </td>
                          <td className="px-6 py-5">
                            <input 
                              type="number"
                              value={entry.commissionRate || ''}
                              onChange={(e) => onUpdate(entryKey, 'commissionRate', parseFloat(e.target.value) || 0)}
                              className="w-full max-w-[100px] px-4 py-3 bg-white border border-slate-200 rounded-2xl text-xs font-black text-rose-500 outline-none transition-all"
                              placeholder="0"
                            />
                          </td>
                        </tr>
                      );
                    })}
                    {/* 平台合计行 */}
                    <tr className="bg-slate-100">
                      <td className="px-8 py-5 sticky left-0 bg-slate-100 z-10 border-r border-slate-100 shadow-[2px_0_5px_rgba(0,0,0,0.01)]">
                        <span className="text-xs font-black text-slate-700">{platform} 合计</span>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-xs font-bold text-slate-700">
                          ¥{platformShops.reduce((sum, shop) => {
                            const entryKey = `${shop}-${normalizePeriod(selectedPeriod)}-${platform}`;
                            const entry = entries[entryKey] || { cost: 0 };
                            return sum + entry.cost;
                          }, 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-xs font-bold text-emerald-600">
                          ¥{platformShops.reduce((sum, shop) => {
                            const entryKey = `${shop}-${normalizePeriod(selectedPeriod)}-${platform}`;
                            const entry = entries[entryKey] || { systemProfit: 0 };
                            return sum + entry.systemProfit;
                          }, 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        {/* 返点率合计不具有实际意义，所以不显示 */}
                      </td>
                      <td className="px-6 py-5">
                        {/* 扣点率合计不具有实际意义，所以不显示 */}
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
            <tfoot>
              {/* 总合计行 */}
              <tr className="bg-indigo-50">
                <td className="px-8 py-6 sticky left-0 bg-indigo-50 z-30 border-r border-slate-100 shadow-[2px_0_5px_rgba(0,0,0,0.02)]">
                  <span className="text-xs font-black text-indigo-600 uppercase">全部平台合计</span>
                </td>
                <td className="px-6 py-6">
                  <span className="text-xs font-bold text-slate-700">
                    ¥{platforms.reduce((totalSum, platform) => {
                      const platformShops = getShopsForPlatform(platform);
                      return totalSum + platformShops.reduce((sum, shop) => {
                        const entryKey = `${shop}-${normalizePeriod(selectedPeriod)}-${platform}`;
                        const entry = entries[entryKey] || { cost: 0 };
                        return sum + entry.cost;
                      }, 0);
                    }, 0).toLocaleString()}
                  </span>
                </td>
                <td className="px-6 py-6">
                  <span className="text-xs font-bold text-emerald-600">
                    ¥{platforms.reduce((totalSum, platform) => {
                      const platformShops = getShopsForPlatform(platform);
                      return totalSum + platformShops.reduce((sum, shop) => {
                        const entryKey = `${shop}-${normalizePeriod(selectedPeriod)}-${platform}`;
                        const entry = entries[entryKey] || { systemProfit: 0 };
                        return sum + entry.systemProfit;
                      }, 0);
                    }, 0).toLocaleString()}
                  </span>
                </td>
                <td className="px-6 py-6">
                  {/* 返点率合计不具有实际意义，所以不显示 */}
                </td>
                <td className="px-6 py-6">
                  {/* 扣点率合计不具有实际意义，所以不显示 */}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CostManager;
