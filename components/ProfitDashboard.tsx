
import React, { useMemo, useState } from 'react';
import { ProfitRecord } from '../types';

interface ProfitDashboardProps {
  data: ProfitRecord[];
  periods: string[];
  currentProjectId: string;
  onPeriodChange?: (period: string) => void;
}

const ProfitDashboard: React.FC<ProfitDashboardProps> = ({ data, periods, currentProjectId, onPeriodChange }) => {
  const [selectedPeriods, setSelectedPeriods] = useState<string[]>(periods.length > 0 ? [periods[0]] : []);
  const [showDropdown, setShowDropdown] = useState(false);
  
  const handlePeriodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const period = e.target.value;
    if (period) {
      setSelectedPeriods([period]);
      if (onPeriodChange) {
        onPeriodChange(period);
      }
    }
  };
  // 根据选择的周期过滤数据，并过滤掉空店铺和数据异常的记录
  const filteredData = useMemo(() => {
    let result = data;
    console.log('原始数据:', data.length);
    console.log('选择的周期:', selectedPeriods);
    // 如果没有选择周期，返回空数组
    if (selectedPeriods.length === 0) {
      return [];
    }
    // 按选择的周期过滤数据
    result = result.filter(record => {
      const match = selectedPeriods.includes(record.period);
      if (!match) {
        console.log('过滤掉的记录:', { shopName: record.shopName, period: record.period });
      }
      return match;
    });
    console.log('过滤后的数据:', result.length);
    // 过滤掉空店铺和数据异常的记录
    result = result.filter(record => {
      // 过滤掉没有店铺名称的记录
      if (!record.shopName || record.shopName.trim() === '') {
        return false;
      }
      // 过滤掉销售业绩为0的记录
      if (record.revenue === 0) {
        return false;
      }
      return true;
    });
    console.log('最终数据:', result.length);
    return result;
  }, [data, selectedPeriods]);
  
  // 按店铺汇总数据
  const aggregatedData = useMemo(() => {
    const shopMap = new Map<string, any>();
    
    filteredData.forEach(record => {
      const key = record.shopName;
      if (!shopMap.has(key)) {
        shopMap.set(key, {
          shopName: record.shopName,
          platform: record.platform,
          revenue: 0,
          adSpend: 0,
          netProfit: 0,
          expenseRatio: 0
        });
      }
      
      const shopData = shopMap.get(key);
      shopData.revenue += record.revenue;
      shopData.adSpend += record.adSpend;
      shopData.netProfit += record.netProfit;
    });
    
    // 计算每个店铺的费用占比
    return Array.from(shopMap.values()).map(shop => ({
      ...shop,
      expenseRatio: shop.revenue > 0 ? (shop.adSpend / shop.revenue) * 100 : 0,
      profitMargin: shop.revenue > 0 ? (shop.netProfit / shop.revenue) * 100 : 0
    })).sort((a, b) => b.revenue - a.revenue);
  }, [filteredData]);

  // 计算核心指标
  const metrics = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        totalRevenue: 0,
        totalAdSpend: 0,
        totalNetProfit: 0,
        adSpendRatio: 0,
        profitMargin: 0
      };
    }

    console.log('过滤后的数据明细:', filteredData.map(r => ({
      shopName: r.shopName,
      period: r.period,
      revenue: r.revenue,
      adSpend: r.adSpend,
      netProfit: r.netProfit
    })));

    const totalRevenue = filteredData.reduce((sum, r) => sum + r.revenue, 0);
    const totalAdSpend = filteredData.reduce((sum, r) => sum + r.adSpend, 0);
    const totalNetProfit = filteredData.reduce((sum, r) => sum + r.netProfit, 0);
    const adSpendRatio = totalRevenue > 0 ? (totalAdSpend / totalRevenue) * 100 : 0;
    const profitMargin = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;

    console.log('核心指标计算:', {
      totalRevenue,
      totalAdSpend,
      totalNetProfit,
      adSpendRatio,
      profitMargin
    });

    return {
      totalRevenue,
      totalAdSpend,
      totalNetProfit,
      adSpendRatio,
      profitMargin
    };
  }, [filteredData]);

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-700">
      {/* 顶部周期切换栏 */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-8 rounded-2xl shadow-xl py-12 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="flex items-center space-x-6">
           <div className="w-16 h-16 rounded-2xl flex items-center justify-center bg-white/20 backdrop-blur-sm text-white shadow-lg">
             <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
           </div>
           <div>
             <h3 className="text-2xl font-black tracking-tight text-white">
               数据仪表盘
             </h3>
             <p className="text-[11px] text-white/80 font-bold uppercase tracking-widest mt-1">
                经营数据已加载
             </p>
           </div>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white/20 text-white">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
            </div>
            <span className="text-sm font-bold text-white">经营数据已加载</span>
            <span className="text-xs text-white/80 font-bold">已选择 {selectedPeriods.length} 个周期</span>
          </div>
          <div className="relative inline-block">
            <button 
              onClick={() => setShowDropdown(!showDropdown)}
              className="px-6 py-3 bg-white border-2 border-white/30 rounded-2xl text-sm font-black outline-none focus:ring-4 focus:ring-white/20 focus:border-white/50 transition-all shadow-lg min-w-[200px] flex justify-between items-center"
            >
              {selectedPeriods.length > 0 ? `已选择 ${selectedPeriods.length} 个周期` : '全部日期'}
              <svg className="w-4 h-4 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            {showDropdown && (
              <div className="absolute top-full left-0 mt-2 bg-white border-2 border-indigo-500 rounded-2xl shadow-2xl z-10 max-h-60 overflow-y-auto min-w-[200px] w-max">
                <div className="p-4 border-b border-slate-100">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-slate-600">日期筛选</span>
                    <button 
                      onClick={() => setSelectedPeriods([])}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors"
                    >
                      取消全选
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center space-x-2 mb-3">
                    <input 
                      type="checkbox" 
                      checked={selectedPeriods.length === periods.length && periods.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedPeriods([...periods]);
                        } else {
                          setSelectedPeriods([]);
                        }
                      }}
                      className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                    />
                    <span className="text-sm font-bold text-slate-700">全选</span>
                  </div>
                  {periods.length === 0 ? (
                    <div className="text-sm font-bold text-slate-400 py-2">无可用周期</div>
                  ) : (
                    periods.map(p => (
                      <div key={p} className="flex items-center space-x-2 py-2">
                        <input 
                          type="checkbox" 
                          checked={selectedPeriods.includes(p)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedPeriods([...selectedPeriods, p]);
                            } else {
                              setSelectedPeriods(selectedPeriods.filter(period => period !== p));
                            }
                          }}
                          className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
                        />
                        <span className="text-sm font-bold text-slate-700">{p}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {filteredData.length > 0 && (
        <>
          {/* 核心指标卡片 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
            {/* 周期销售总额 */}
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-white/80 uppercase tracking-widest">周期销售总额</h4>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/20 backdrop-blur-sm text-white shadow-lg">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>
              <p className="text-2xl font-black text-white mb-2">¥{metrics.totalRevenue.toLocaleString()}</p>
              <p className="text-xs font-bold text-white/90 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                +0.0% 环比增长
              </p>
            </div>

            {/* 周期推广花费 */}
            <div className="bg-gradient-to-br from-red-500 to-rose-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-white/80 uppercase tracking-widest">周期推广花费</h4>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/20 backdrop-blur-sm text-white shadow-lg">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                </div>
              </div>
              <p className="text-2xl font-black text-white mb-2">¥{metrics.totalAdSpend.toLocaleString()}</p>
              <p className="text-xs font-bold text-white/90 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                +0.0% 环比增长
              </p>
            </div>

            {/* 推广费用占比 */}
            <div className="bg-gradient-to-br from-blue-500 to-cyan-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-white/80 uppercase tracking-widest">推广费用占比</h4>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/20 backdrop-blur-sm text-white shadow-lg">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                </div>
              </div>
              <p className="text-2xl font-black text-white mb-2">{metrics.adSpendRatio.toFixed(1)}%</p>
              <p className="text-xs font-bold text-white/90 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                +0.0% 环比增长
              </p>
            </div>

            {/* 周期核算净利 */}
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-white/80 uppercase tracking-widest">周期核算净利</h4>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/20 backdrop-blur-sm text-white shadow-lg">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>
              <p className="text-2xl font-black text-white mb-2">¥{metrics.totalNetProfit.toLocaleString()}</p>
              <p className="text-xs font-bold text-white/90 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={metrics.totalNetProfit >= 0 ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} /></svg>
                {metrics.totalNetProfit >= 0 ? '+0.0%' : '-0.0%'} 环比增长
              </p>
            </div>

            {/* 周期毛利率 */}
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-xs font-black text-white/80 uppercase tracking-widest">周期毛利率</h4>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/20 backdrop-blur-sm text-white shadow-lg">
                  <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                </div>
              </div>
              <p className="text-2xl font-black text-white mb-2">{metrics.profitMargin.toFixed(1)}%</p>
              <p className="text-xs font-bold text-white/90 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={metrics.profitMargin >= 0 ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} /></svg>
                {metrics.profitMargin >= 0 ? '+0.0%' : '-0.0%'} 环比增长
              </p>
            </div>
          </div>

          {/* 店铺经营排行明细 */}
          <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-black text-slate-800 flex items-center space-x-3">
                <span className="w-2 h-8 bg-indigo-600 rounded-full"></span>
                店铺经营排行明细
              </h3>
              <div className="flex items-center space-x-4">
                <div className="flex flex-col space-y-1.5">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">平台过滤</span>
                  <select className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all shadow-sm">
                    <option value="All">全部平台</option>
                  </select>
                </div>
                <div className="flex flex-col space-y-1.5">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">店铺过滤</span>
                  <select className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all shadow-sm">
                    <option value="All">全部店铺</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {aggregatedData.slice(0, 6).map((record, index) => (
                <div key={index} className="bg-gradient-to-br from-slate-50 to-slate-100 p-6 rounded-2xl border border-slate-200 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
                  <div className="flex items-center justify-between mb-4">
                    <span className="px-3 py-1 bg-indigo-50 text-indigo-600 rounded-full text-[10px] font-black uppercase tracking-wider">{record.platform}</span>
                    <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[10px] font-black">{record.profitMargin.toFixed(1)}%</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-800 mb-4">{record.shopName}</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-500 font-bold mb-1">销售业绩</p>
                      <p className="text-sm font-black text-slate-900">¥{record.revenue.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 font-bold mb-1">核算净利</p>
                      <p className={`text-sm font-black ${record.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>¥{record.netProfit.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 font-bold mb-1">推广花费</p>
                      <p className="text-sm font-black text-rose-500">¥{record.adSpend.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 font-bold mb-1">推广费用占比</p>
                      <p className="text-sm font-black text-slate-700">{record.expenseRatio.toFixed(1)}%</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-xs text-slate-500 font-bold mb-1">投产 ROI</p>
                      <p className="text-sm font-black text-indigo-600">{(record.revenue / record.adSpend).toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ProfitDashboard;
