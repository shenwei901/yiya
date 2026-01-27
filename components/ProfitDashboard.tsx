
import React, { useMemo, useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ProfitRecord } from '../types';
import { getSmartInsights } from '../services/geminiService';

interface ProfitDashboardProps {
  data: ProfitRecord[];
  periods: string[];
  currentProjectId: string;
}

const normalizePeriod = (p: string) => p ? p.replace(/\s+/g, '').trim() : '';

const ProfitDashboard: React.FC<ProfitDashboardProps> = ({ data, periods: rawPeriods, currentProjectId }) => {
  // 过滤当前项目的数据
  const currentProjectData = useMemo(() => {
    if (currentProjectId === 'future_queen') {
      // 未来女王项目：只显示带有sheetType标记的数据
      return data.filter(record => (record as any).sheetType !== undefined);
    } else {
      // 怡芽项目：显示所有数据，包括带有sheetType标记的数据
      // 因为怡芽项目的最新数据也会被标记sheetType
      return data;
    }
  }, [data, currentProjectId]);

  const validPeriods = useMemo(() => {
    const periods = currentProjectData.map(r => r.period).filter(Boolean);
    return Array.from(new Set(periods)).sort((a, b) => {
      const getVal = (s: string) => {
        const match = s.match(/(\d+)月(\d+)日/);
        return match ? parseInt(match[1]) * 100 + parseInt(match[2]) : 0;
      };
      return getVal(a) - getVal(b);
    });
  }, [currentProjectData]);
  
  // 修改：支持多选日期 - 从本地存储加载
  const [selectedDashboardPeriods, setSelectedDashboardPeriods] = useState<string[]>(() => {
    const saved = localStorage.getItem('ecom_dashboard_periods');
    return saved ? JSON.parse(saved) : [];
  });
  const [platformFilter, setPlatformFilter] = useState<string>(() => {
    return localStorage.getItem('ecom_dashboard_platform_filter') || 'All';
  });
  const [insights, setInsights] = useState<string>("");

  // 当状态变化时保存到本地存储
  useEffect(() => {
    localStorage.setItem('ecom_dashboard_periods', JSON.stringify(selectedDashboardPeriods));
  }, [selectedDashboardPeriods]);
  
  // 获取当前选中的日期，如果没有选中则使用最新的日期
  const currentSelectedPeriod = selectedDashboardPeriods.length > 0 ? selectedDashboardPeriods[0] : '';
  
  // 多选日期选择器的下拉状态
  const [isDateDropdownOpen, setIsDateDropdownOpen] = React.useState(false);

  useEffect(() => {
    localStorage.setItem('ecom_dashboard_platform_filter', platformFilter);
  }, [platformFilter]);
  
  // 处理日期选择
  const handleDateToggle = (period: string) => {
    setSelectedDashboardPeriods(prev => {
      // 使用normalizePeriod函数来匹配日期，确保日期格式统一
      const normalizedPeriod = normalizePeriod(period);
      
      // 检查是否已经包含该日期（使用normalizePeriod匹配）
      const isSelected = prev.some(p => normalizePeriod(p) === normalizedPeriod);
      
      if (isSelected) {
        // 如果已经包含，则移除该日期
        return prev.filter(p => normalizePeriod(p) !== normalizedPeriod);
      } else {
        // 如果不包含，则添加该日期
        return [...prev, period];
      }
    });
  };
  
  // 处理全选/取消全选
  const handleSelectAll = () => {
    setSelectedDashboardPeriods(selectedDashboardPeriods.length === validPeriods.length ? [] : [...validPeriods]);
  };

  // 当选定周期改变时，触发 AI 洞察
  useEffect(() => {
    if (selectedDashboardPeriods.length === 0) return;

    // 使用所有选中的日期来生成AI洞察
    const currentData = currentProjectData.filter(r => {
      const normalizedPeriod = normalizePeriod(r.period);
      return selectedDashboardPeriods.some(p => normalizePeriod(p) === normalizedPeriod);
    });
    if (currentData.length > 0) {
      setInsights("正在针对当前周期生成智能建议...");
      getSmartInsights(currentData).then(setInsights);
    }
  }, [selectedDashboardPeriods, currentProjectData]);

  // 计算 KPI 及环比趋势
  const stats = useMemo(() => {
    if (selectedDashboardPeriods.length === 0) return null;

    // 判断是否为未来女王项目
    const isFutureQueen = currentProjectId === 'future_queen';

    // 计算单个周期的数据
    const calcSinglePeriod = (p: string) => {
      const records = currentProjectData.filter(r => normalizePeriod(r.period) === normalizePeriod(p));
      const rev = records.reduce((s, r) => s + r.revenue, 0);
      
      // 未来女王项目：使用每日系统毛利中的"扣除推广费后利润"
      let prof;
      if (isFutureQueen) {
        prof = records.reduce((s, r) => {
          // 优先使用原始数据中的"扣除推广费后利润"
          if (r['扣除推广费后利润'] !== undefined && r['扣除推广费后利润'] !== null) {
            return s + (Number(r['扣除推广费后利润']) || 0);
          }
          // 如果原始数据没有，则计算：总利润 - 每日推广费用
          const totalProfit = Number(r['总利润']) || 0;
          const dailyPromotionCost = Number(r['每日推广费用']) || 0;
          return s + (totalProfit - dailyPromotionCost);
        }, 0);
      } else {
        prof = records.reduce((s, r) => s + r.netProfit, 0);
      }
      
      // 未来女王项目：使用每日推广费用
      let exp;
      if (isFutureQueen) {
        exp = records.reduce((s, r) => s + (Number(r['每日推广费用']) || 0), 0);
      } else {
        exp = records.reduce((s, r) => s + r.adSpend, 0);
      }
      
      // 毛利率 = 利润 / 销售数据
      const marg = rev > 0 ? (prof / rev) * 100 : 0;
      
      return { rev, prof, exp, marg };
    };
    
    // 计算多个周期的汇总数据
    const calcMultiplePeriods = (periods: string[]) => {
      // 获取所有选中日期的记录
      const allRecords = currentProjectData.filter(r => {
        const normalizedPeriod = normalizePeriod(r.period);
        return periods.some(p => normalizePeriod(p) === normalizedPeriod);
      });
      
      // 汇总数据
      const rev = allRecords.reduce((s, r) => s + r.revenue, 0);
      
      // 未来女王项目：使用每日系统毛利中的"扣除推广费后利润"
      let prof;
      if (isFutureQueen) {
        prof = allRecords.reduce((s, r) => {
          // 优先使用原始数据中的"扣除推广费后利润"
          if (r['扣除推广费后利润'] !== undefined && r['扣除推广费后利润'] !== null) {
            return s + (Number(r['扣除推广费后利润']) || 0);
          }
          // 如果原始数据没有，则计算：总利润 - 每日推广费用
          const totalProfit = Number(r['总利润']) || 0;
          const dailyPromotionCost = Number(r['每日推广费用']) || 0;
          return s + (totalProfit - dailyPromotionCost);
        }, 0);
      } else {
        prof = allRecords.reduce((s, r) => s + r.netProfit, 0);
      }
      
      // 未来女王项目：使用每日推广费用
      let exp;
      if (isFutureQueen) {
        exp = allRecords.reduce((s, r) => s + (Number(r['每日推广费用']) || 0), 0);
      } else {
        exp = allRecords.reduce((s, r) => s + r.adSpend, 0);
      }
      
      // 毛利率 = 利润 / 销售数据
      const marg = rev > 0 ? (prof / rev) * 100 : 0;
      
      return { rev, prof, exp, marg };
    };

    // 使用所有选中日期的汇总数据作为当前数据
    const current = calcMultiplePeriods(selectedDashboardPeriods);
    
    // 环比趋势：使用第一个选中日期的前一个周期作为比较对象
    const firstSelectedPeriod = selectedDashboardPeriods[0];
    const currentIndex = validPeriods.indexOf(firstSelectedPeriod);
    const prevPeriod = currentIndex > 0 ? validPeriods[currentIndex - 1] : null;
    const previous = prevPeriod ? calcSinglePeriod(prevPeriod) : { rev: 0, prof: 0, exp: 0, marg: 0 };

    return {
      current,
      diff: {
        revPer: previous.rev > 0 ? ((current.rev - previous.rev) / previous.rev) * 100 : 0,
        profPer: Math.abs(previous.prof) > 0 ? ((current.prof - previous.prof) / Math.abs(previous.prof)) * 100 : 0,
        marg: current.marg - previous.marg,
      }
    };
  }, [currentProjectData, selectedDashboardPeriods, validPeriods, currentProjectId]);

  const chartData = useMemo(() => {
    const groups: any = {};
    
    // 判断是否为未来女王项目
    const isFutureQueen = currentProjectId === 'future_queen';
    
    // 如果没有选中日期，显示所有数据；否则只显示选中日期的数据
    const filteredData = selectedDashboardPeriods.length > 0 
      ? currentProjectData.filter(d => {
          const normalizedPeriod = normalizePeriod(d.period);
          return selectedDashboardPeriods.some(p => normalizePeriod(p) === normalizedPeriod);
        })
      : currentProjectData;
    
    filteredData.forEach(d => {
      const p = normalizePeriod(d.period);
      if (!groups[p]) groups[p] = { period: p, profit: 0, revenue: 0 };
      
      // 未来女王项目：使用每日系统毛利中的"扣除推广费后利润"
      let profit;
      if (isFutureQueen) {
        // 优先使用原始数据中的"扣除推广费后利润"
        if (d['扣除推广费后利润'] !== undefined && d['扣除推广费后利润'] !== null) {
          profit = Number(d['扣除推广费后利润']) || 0;
        } else {
          // 如果原始数据没有，则计算：总利润 - 每日推广费用
          const totalProfit = Number(d['总利润']) || 0;
          const dailyPromotionCost = Number(d['每日推广费用']) || 0;
          profit = totalProfit - dailyPromotionCost;
        }
      } else {
        profit = d.netProfit;
      }
      
      groups[p].profit += profit;
      groups[p].revenue += d.revenue;
    });
    return Object.values(groups).sort((a: any, b: any) => {
        const getDate = (s: string) => {
            const match = s.match(/(\d+)月(\d+)日/);
            return match ? parseInt(match[1]) * 100 + parseInt(match[2]) : 0;
        };
        return getDate(a.period) - getDate(b.period);
    });
  }, [currentProjectData, selectedDashboardPeriods, currentProjectId]);

  const filteredShopData = useMemo(() => {
    // 如果没有选中日期，返回空数组；否则只显示选中日期的数据
    if (selectedDashboardPeriods.length === 0) return [];
    
    // 判断是否为未来女王项目
    const isFutureQueen = currentProjectId === 'future_queen';
    
    let currentRecords = currentProjectData.filter(r => {
      const normalizedPeriod = normalizePeriod(r.period);
      return selectedDashboardPeriods.some(p => normalizePeriod(p) === normalizedPeriod);
    });
    if (platformFilter !== 'All') {
      currentRecords = currentRecords.filter(r => r.platform === platformFilter);
    }
    
    const shopMap = new Map();
    currentRecords.forEach(r => {
      const key = `${r.platform}-${r.shopName}`;
      if (!shopMap.has(key)) {
        shopMap.set(key, { 
          platform: r.platform, 
          shopName: r.shopName, 
          revenue: 0, 
          profit: 0, 
          margin: 0,
          adSpend: 0
        });
      }
      const entry = shopMap.get(key);
      entry.revenue += r.revenue;
      
      // 未来女王项目：使用每日推广费用
      if (isFutureQueen) {
        entry.adSpend += Number(r['每日推广费用']) || 0;
      } else {
        entry.adSpend += r.adSpend;
      }
      
      // 未来女王项目：使用每日系统毛利中的"扣除推广费后利润"
      let profit;
      if (isFutureQueen) {
        // 优先使用原始数据中的"扣除推广费后利润"
        if (r['扣除推广费后利润'] !== undefined && r['扣除推广费后利润'] !== null) {
          profit = Number(r['扣除推广费后利润']) || 0;
        } else {
          // 如果原始数据没有，则计算：总利润 - 每日推广费用
          const totalProfit = Number(r['总利润']) || 0;
          const dailyPromotionCost = Number(r['每日推广费用']) || 0;
          profit = totalProfit - dailyPromotionCost;
        }
      } else {
        profit = r.netProfit;
      }
      
      entry.profit += profit;
      entry.margin = entry.revenue > 0 ? (profit / entry.revenue) * 100 : 0;
    });
    
    return Array.from(shopMap.values()).sort((a, b) => b.revenue - a.revenue);
  }, [currentProjectData, selectedDashboardPeriods, platformFilter, currentProjectId]);

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-700">
      {/* 顶部周期切换栏 */}
      {/* 渲染多选日期选择器 */}
      <div className={`bg-white p-8 rounded-[2.5rem] border-2 transition-all duration-500 ${selectedDashboardPeriods.length === 0 ? 'border-indigo-500 shadow-indigo-100 shadow-2xl py-12' : 'border-slate-200 shadow-sm'} flex flex-col md:flex-row items-center justify-between gap-8`}>
        <div className="flex items-center space-x-6">
           <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${selectedDashboardPeriods.length === 0 ? 'bg-indigo-600 text-white animate-bounce' : 'bg-indigo-50 text-indigo-600 shadow-inner'}`}>
             <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
           </div>
           <div>
             <h3 className={`text-xl font-black tracking-tight ${selectedDashboardPeriods.length === 0 ? 'text-indigo-600' : 'text-slate-800'}`}>
               {selectedDashboardPeriods.length > 0 ? '经营数据已加载' : '请先选择经营周期'}
             </h3>
             <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                {selectedDashboardPeriods.length > 0 ? `已选择 ${selectedDashboardPeriods.length} 个周期` : '系统已就绪，请从右侧下拉菜单选择需要分析的时间段'}
             </p>
           </div>
        </div>
        
        <div className="flex items-center space-x-3 w-full md:w-auto relative">
          {/* 多选日期选择器触发按钮 */}
          <button 
            onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
            className={`w-full md:w-80 px-8 py-5 rounded-2xl text-md font-black outline-none transition-all shadow-xl flex justify-between items-center ${selectedDashboardPeriods.length === 0 ? 'bg-indigo-600 text-white border-none' : 'bg-slate-50 border-2 border-indigo-100 text-slate-700 focus:border-indigo-500'}`}
          >
            <span>
              {selectedDashboardPeriods.length > 0 
                ? `已选择 ${selectedDashboardPeriods.length} 个日期` 
                : '--- 点击选择经营周期 ---'}
            </span>
            <svg className={`w-5 h-5 transition-transform ${isDateDropdownOpen ? 'transform rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          {/* 多选日期选择器下拉面板 */}
          {isDateDropdownOpen && (
            <div className="absolute top-full left-0 w-full md:w-80 mt-2 bg-white rounded-2xl border-2 border-indigo-100 shadow-xl z-50 max-h-80 overflow-y-auto">
              {/* 全选按钮 */}
              <div className="p-4 border-b border-indigo-100">
                <button 
                  onClick={handleSelectAll}
                  className="w-full px-4 py-2 text-left text-sm font-bold text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors"
                >
                  {selectedDashboardPeriods.length === validPeriods.length ? '取消全选' : '全选'}
                </button>
              </div>
              
              {/* 日期列表 */}
              <div className="p-2">
                {validPeriods.map(p => (
                  <div 
                    key={p} 
                    className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-indigo-50 rounded-xl transition-colors"
                    onClick={() => handleDateToggle(p)}
                  >
                    <span className="text-sm font-medium text-slate-800">{p}</span>
                    <input 
                      type="checkbox" 
                      checked={selectedDashboardPeriods.some(selectedPeriod => normalizePeriod(selectedPeriod) === normalizePeriod(p))} 
                      onChange={() => handleDateToggle(p)}
                      className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedDashboardPeriods.length === 0 ? (
        <div className="py-32 flex flex-col items-center justify-center bg-white rounded-[3rem] border-4 border-dashed border-slate-100 animate-pulse">
           <div className="w-24 h-24 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mb-6">
             <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
           </div>
           <p className="text-slate-400 font-black text-lg uppercase tracking-tight">等待选择周期以激活仪表盘</p>
           <p className="text-slate-300 text-xs font-bold mt-2 italic">选择后将自动计算 KPI、生成趋势图及 AI 经营建议</p>
        </div>
      ) : stats && (
        <>
          {/* KPI 卡片 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-in slide-in-from-bottom-4 duration-500">
            {[
              { label: '周期销售总额', value: `¥${stats.current.rev.toLocaleString()}`, trend: stats.diff.revPer, icon: '💰', isProfit: false, valueNum: stats.current.rev },
              { label: '周期推广花费', value: `¥${stats.current.exp.toLocaleString()}`, trend: null, icon: '📉', isProfit: false, valueNum: stats.current.exp },
              { label: '周期核算净利', value: `¥${stats.current.prof.toLocaleString()}`, trend: stats.diff.profPer, icon: '📈', isProfit: true, valueNum: stats.current.prof },
              { label: '周期毛利率', value: `${stats.current.marg.toFixed(1)}%`, trend: stats.diff.marg, icon: '🎯', isProfit: true, valueNum: stats.current.marg },
            ].map((kpi, i) => (
              <div key={i} className="bg-white p-7 rounded-[2.5rem] border border-slate-200 shadow-sm hover:shadow-indigo-100/50 transition-all border-b-4 border-b-indigo-500 group">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-indigo-500 transition-colors">{kpi.label}</p>
                    <h4 className={`text-2xl font-black ${kpi.isProfit && kpi.valueNum < 0 ? 'text-rose-600' : 'text-slate-900'}`}>{kpi.value}</h4>
                  </div>
                  <span className="text-2xl bg-slate-50 w-12 h-12 rounded-2xl flex items-center justify-center border border-slate-100 group-hover:rotate-12 transition-transform">{kpi.icon}</span>
                </div>
                {kpi.trend !== null && (
                  <div className="mt-5 flex items-center space-x-2">
                    <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-lg ${kpi.trend >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {kpi.trend >= 0 ? '↑' : '↓'} {Math.abs(kpi.trend).toFixed(1)}{kpi.label.includes('率') ? '' : '%'}
                    </span>
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">环比增长</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in slide-in-from-bottom-8 duration-700">
            {/* 历史趋势图 */}
            <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-soft-xl flex flex-col">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-lg font-black text-slate-800 flex items-center">
                   <span className="w-2.5 h-6 bg-indigo-600 rounded-full mr-3"></span>
                   全周期经营趋势
                </h3>
                <div className="flex space-x-6">
                   <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">销售业绩</span>
                   </div>
                   <div className="flex items-center space-x-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">核算利润</span>
                   </div>
                </div>
              </div>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="period" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => v.replace('截止','').replace('完成','')} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `¥${(val/1000).toFixed(0)}k`} />
                    <Tooltip 
                      contentStyle={{ border: 'none', borderRadius: '24px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', padding: '15px' }}
                      formatter={(value: any) => [`¥${value.toLocaleString()}`, '']}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={5} fillOpacity={1} fill="url(#colorRevenue)" />
                    <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={5} fillOpacity={1} fill="url(#colorProfit)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* AI 智能建议 */}
            <div className="bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl text-white border border-slate-800 flex flex-col relative overflow-hidden">
              <div className="absolute -top-10 -right-10 p-20 opacity-5">
                 <svg className="w-56 h-56" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
              </div>
              <div className="relative z-10 flex flex-col h-full">
                <div className="flex items-center space-x-4 mb-10">
                  <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20 animate-pulse">
                     <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                  </div>
                  <div>
                    <h3 className="font-black text-xl uppercase tracking-tight leading-none">AI 诊断建议</h3>
                    <p className="text-[10px] text-slate-500 font-black uppercase mt-1.5 tracking-widest">基于 {currentSelectedPeriod} 数据</p>
                  </div>
                </div>
                <div className="flex-1 space-y-7 overflow-y-auto max-h-[350px] pr-2 custom-scrollbar">
                  {insights ? insights.split('\n').filter(Boolean).map((line, i) => (
                    <div key={i} className="flex items-start space-x-5 group">
                      <span className="mt-1.5 text-indigo-500 font-black text-[11px] px-2.5 py-1 bg-white/5 rounded-xl border border-white/10">#{i+1}</span>
                      <p className="text-[13px] text-slate-300 leading-relaxed font-bold group-hover:text-white transition-colors">
                        {line.replace(/^[*-]\s*/, '')}
                      </p>
                    </div>
                  )) : (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-600">
                       <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mb-4"></div>
                       <p className="text-xs font-black uppercase tracking-widest">正在深度学习数据特征...</p>
                    </div>
                  )}
                </div>
                <div className="mt-10 pt-6 border-t border-white/5 flex items-center justify-between">
                   <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Gemini 3 Flash LLM</span>
                   <div className="flex items-center text-[10px] text-emerald-500 font-black uppercase tracking-widest">
                      <span className="w-2 h-2 bg-emerald-500 rounded-full mr-2 shadow-[0_0_12px_#10b981]"></span>分析就绪
                   </div>
                </div>
              </div>
            </div>
          </div>

          {/* 店铺细分展示 */}
          <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-soft-xl animate-in slide-in-from-bottom-12 duration-1000">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-12 gap-6">
              <div className="flex items-center space-x-4">
                 <div className="w-2 h-8 bg-emerald-500 rounded-full"></div>
                 <h3 className="text-xl font-black text-slate-800 tracking-tight">店铺经营排行明细</h3>
              </div>
              <div className="flex items-center space-x-4 bg-slate-50 p-2 rounded-2xl border border-slate-100 shadow-inner">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-3">平台过滤</span>
                <select 
                  value={platformFilter} 
                  onChange={(e) => setPlatformFilter(e.target.value)}
                  className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-black uppercase outline-none focus:ring-2 focus:ring-indigo-100 transition-all shadow-sm"
                >
                  <option value="All">全部平台</option>
                  {Array.from(new Set(currentProjectData.map(r => r.platform))).map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredShopData.map((shop, idx) => (
                <div key={idx} className="p-8 bg-white border border-slate-100 rounded-[2.5rem] shadow-sm hover:shadow-2xl hover:shadow-indigo-100 transition-all hover:-translate-y-2 group border-b-[12px] border-b-slate-50 hover:border-b-indigo-500">
                  <div className="flex justify-between items-start mb-8">
                    <div>
                      <span className={`text-[10px] font-black px-3 py-1 rounded-lg uppercase tracking-widest ${shop.platform === 'Pinduoduo' ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-rose-600'}`}>
                        {shop.platform}
                      </span>
                      <h4 className="text-lg font-black text-slate-800 mt-2 truncate max-w-[180px] group-hover:text-indigo-600 transition-colors">
                        {shop.shopName}
                      </h4>
                    </div>
                    <div className={`px-4 py-2 rounded-2xl text-xs font-black shadow-inner ${shop.margin > 15 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {shop.margin.toFixed(1)}%
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-y-7 gap-x-8 border-t border-slate-50 pt-8">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">销售业绩</p>
                      <p className="text-md font-black text-slate-800">¥{shop.revenue.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">核算净利</p>
                      <p className={`text-md font-black ${shop.profit < 0 ? 'text-rose-600' : 'text-slate-800'}`}>¥{shop.profit.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">推广花费</p>
                      <p className="text-sm font-bold text-slate-500">¥{shop.adSpend.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5">投产 ROI</p>
                      <p className="text-sm font-black text-slate-800">{(shop.revenue / (shop.adSpend || 1)).toFixed(2)}</p>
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
