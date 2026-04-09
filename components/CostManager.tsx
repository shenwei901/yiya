
import React, { useState, useMemo } from 'react';
import { FinancialEntry, RawRecord } from '../types';

interface CostManagerProps {
  rawRecords: RawRecord[];
  periods: string[];
  platforms: string[];
  entries: Record<string, FinancialEntry>;
  selectedPeriod: string;
  onPeriodChange: (p: string) => void;
  onUpdate: (key: string, field: keyof FinancialEntry, val: number) => void;
  onSave?: () => void;
  currentProjectId?: string;
}

const normalizePeriod = (p: string) => {
  if (!p) return '';
  // 移除空白字符和括号内容
  let cleaned = p.replace(/\s+/g, '').replace(/\([^)]*\)/g, '').trim();
  // 保持年份，区分不同年份的数据
  return cleaned;
};

const CostManager: React.FC<CostManagerProps> = ({ 
  rawRecords,
  periods, 
  platforms,
  entries, 
  selectedPeriod, 
  onPeriodChange, 
  onUpdate,
  onSave,
  currentProjectId
}) => {
  // 使用refs来管理批量设置的输入框
  const batchRebateRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  const batchCommissionRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  
  // 计算当前周期的所有店铺数据
  const currentPeriodData = useMemo(() => {
    const normalizedPeriod = normalizePeriod(selectedPeriod);
    return rawRecords.filter(r => normalizePeriod(r.period) === normalizedPeriod);
  }, [rawRecords, selectedPeriod]);
  
  // 按平台分组店铺
  const shopsByPlatform = useMemo(() => {
    const result: Record<string, string[]> = {};
    
    currentPeriodData.forEach(record => {
      const platform = record.platform;
      const shopName = record.shopName;
      
      // 过滤掉空的店铺名称
      if (!shopName || shopName.trim() === '') {
        return;
      }
      
      if (!result[platform]) {
        result[platform] = [];
      }
      
      if (!result[platform].includes(shopName)) {
        result[platform].push(shopName);
      }
    });
    
    // 对每个平台的店铺进行排序
    Object.keys(result).forEach(platform => {
      result[platform].sort();
    });
    
    return result;
  }, [currentPeriodData]);
  
  // 获取指定平台的店铺列表
  const getShopsForPlatform = (platform: string) => {
    return shopsByPlatform[platform] || [];
  };

  if (rawRecords.length === 0) {
    return (
      <div className="bg-white p-20 rounded-2xl border-2 border-dashed border-slate-200 text-center shadow-xl">
        <h3 className="text-2xl font-black text-slate-800">未检测到经营数据</h3>
        <p className="text-slate-400 text-sm mt-2 font-medium">请先前往“数据导入”上传报表。</p>
      </div>
    );
  }

  // 打印调试信息
  console.log('=== Cost Manager 调试信息 ===');
  console.log('当前选择的周期:', selectedPeriod);
  console.log('当前周期的记录数:', currentPeriodData.length);
  console.log('按平台分组的店铺:', shopsByPlatform);
  console.log('所有平台:', platforms);

  return (
    <div className="space-y-6 lg:space-y-8 pb-10">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 lg:p-8 rounded-2xl shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-5">
          <div className="flex flex-col space-y-1.5">
            <span className="text-[10px] font-black text-white/80 uppercase tracking-widest">录入周期</span>
            <select 
              value={selectedPeriod} 
              onChange={(e) => onPeriodChange(e.target.value)}
              className="px-5 py-3 bg-white border-2 border-white/30 rounded-2xl text-sm font-black outline-none focus:ring-4 focus:ring-white/20 focus:border-white/50 transition-all shadow-lg"
            >
              {periods.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-center sm:text-right bg-white/10 backdrop-blur-sm p-4 rounded-2xl border border-white/20">
            <p className="text-[10px] text-white/80 font-black uppercase tracking-widest leading-none">
              数据统计
            </p>
            <p className="text-[11px] text-white font-bold mt-2">
              当前周期共有 {Object.values(shopsByPlatform).flat().length} 个店铺
            </p>
          </div>
          {onSave && (
            <button
              onClick={onSave}
              className="px-6 py-4 bg-white text-indigo-600 hover:bg-slate-100 rounded-2xl text-sm font-black transition-all shadow-lg flex items-center transform hover:scale-105 duration-300"
            >
              保存并同步
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1000px]">
            <thead className="bg-gradient-to-r from-indigo-600 to-purple-600">
              <tr className="text-[10px] font-black text-white/90 uppercase tracking-widest">
                <th className="px-8 py-5 sticky left-0 bg-indigo-600 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)]">平台 / 店铺名称</th>
                <th className="px-6 py-5">销售成本 (元)</th>
                <th className="px-6 py-5">系统利润 (元)</th>
                {currentProjectId !== 'future_queen' && <th className="px-6 py-5">返点 (%)</th>}
                <th className="px-6 py-5">扣点 (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {platforms.map(platform => {
                const platformShops = getShopsForPlatform(platform);
                if (platformShops.length === 0) return null;

                return (
                  <React.Fragment key={platform}>
                    <tr className="bg-gradient-to-r from-slate-800 to-slate-900 text-white">
                      <td colSpan={5} className="px-8 py-4 text-[10px] font-black uppercase tracking-widest sticky left-0 bg-slate-800 z-10">
                        {platform} ({platformShops.length} 个店铺)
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
                      {currentProjectId !== 'future_queen' && (
                        <td className="px-6 py-4 space-y-2">
                          <div className="flex items-center space-x-2">
                            <input 
                              type="number"
                              key={`batch-rebate-${platform}`}
                              placeholder="0"
                              className="w-full max-w-[80px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-indigo-600 outline-none transition-all shadow-sm focus:ring-2 focus:ring-indigo-200"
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
                              className="px-3 py-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-xl text-[9px] font-black uppercase tracking-wider transition-colors shadow-sm"
                            >
                              应用
                            </button>
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4 space-y-2">
                        <div className="flex items-center space-x-2">
                          <input 
                            type="number"
                            key={`batch-commission-${platform}`}
                            placeholder="0"
                            className="w-full max-w-[80px] px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-black text-rose-500 outline-none transition-all shadow-sm focus:ring-2 focus:ring-rose-200"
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
                            className="px-3 py-2 bg-rose-100 hover:bg-rose-200 text-rose-700 rounded-xl text-[9px] font-black uppercase tracking-wider transition-colors shadow-sm"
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
                        <tr key={entryKey} className="hover:bg-indigo-50/30 transition-all duration-300 transform hover:scale-[1.002] group">
                          <td className="px-8 py-5 sticky left-0 bg-white group-hover:bg-[#f8f9ff] z-10 border-r border-slate-200 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">
                            <span className="text-sm font-bold text-slate-800">{shop}</span>
                          </td>
                          <td className="px-6 py-5">
                            <input 
                              type="number"
                              value={entry.cost || ''}
                              onChange={(e) => {
                                console.log('💲 输入销售成本:', {
                                  entryKey,
                                  value: e.target.value,
                                  parsedValue: parseFloat(e.target.value) || 0
                                });
                                onUpdate(entryKey, 'cost', parseFloat(e.target.value) || 0);
                              }}
                              className="w-full max-w-[160px] px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-black outline-none transition-all shadow-sm focus:ring-2 focus:ring-blue-200"
                              placeholder="0.00"
                            />
                          </td>
                          <td className="px-6 py-5">
                            <input 
                              type="number"
                              value={entry.systemProfit || ''}
                              onChange={(e) => onUpdate(entryKey, 'systemProfit', parseFloat(e.target.value) || 0)}
                              className="w-full max-w-[160px] px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-black text-emerald-600 outline-none transition-all shadow-sm focus:ring-2 focus:ring-emerald-200"
                              placeholder="0.00"
                            />
                          </td>
                          <td className="px-6 py-5">
                            <input 
                              type="number"
                              value={entry.rebateRate || ''}
                              onChange={(e) => onUpdate(entryKey, 'rebateRate', parseFloat(e.target.value) || 0)}
                              className="w-full max-w-[100px] px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-black text-indigo-600 outline-none transition-all shadow-sm focus:ring-2 focus:ring-indigo-200"
                              placeholder="0"
                            />
                          </td>
                          <td className="px-6 py-5">
                            <input 
                              type="number"
                              value={entry.commissionRate || ''}
                              onChange={(e) => onUpdate(entryKey, 'commissionRate', parseFloat(e.target.value) || 0)}
                              className="w-full max-w-[100px] px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-black text-rose-500 outline-none transition-all shadow-sm focus:ring-2 focus:ring-rose-200"
                              placeholder="0"
                            />
                          </td>
                        </tr>
                      );
                    })}
                    {/* 平台合计行 */}
                    <tr className="bg-gradient-to-r from-slate-50 to-slate-100">
                      <td className="px-8 py-5 sticky left-0 bg-slate-50 z-10 border-r border-slate-200 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">
                        <span className="text-sm font-black text-slate-700">{platform} 合计</span>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-sm font-bold text-slate-700">
                          ¥{platformShops.reduce((sum, shop) => {
                            const entryKey = `${shop}-${normalizePeriod(selectedPeriod)}-${platform}`;
                            const entry = entries[entryKey] || { cost: 0 };
                            return sum + entry.cost;
                          }, 0).toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-sm font-bold text-emerald-600">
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
              <tr className="bg-gradient-to-r from-indigo-50 to-purple-50">
                <td className="px-8 py-6 sticky left-0 bg-indigo-50 z-30 border-r border-slate-200 shadow-[2px_0_5px_rgba(0,0,0,0.05)]">
                  <span className="text-sm font-black text-indigo-600 uppercase">全部平台合计</span>
                </td>
                <td className="px-6 py-6">
                  <span className="text-sm font-bold text-slate-700">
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
                  <span className="text-sm font-bold text-emerald-600">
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
