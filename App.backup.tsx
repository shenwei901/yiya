import React, { useState, useMemo, useEffect } from 'react';
import Layout from './components/Layout';
import DataUpload from './components/DataUpload';
import ProfitDashboard from './components/ProfitDashboard';
import CostManager from './components/CostManager';
import ShopData from './components/ShopData';
import FutureQueenShopData from './components/FutureQueenShopData';
import PromotionData from './components/PromotionData';
import FutureQueenPromotionData from './components/FutureQueenPromotionData';
import NewProfitData from './components/NewProfitData';
import FutureQueenNewProfitData from './components/FutureQueenNewProfitData';
import { RawRecord, ProfitRecord, ViewType, FinancialEntry } from './types';
import { PLATFORMS, PROJECTS } from './constants';

const normalizePeriod = (p: string) => p ? p.replace(/\s+/g, '').trim() : '';

const App: React.FC = () => {
  // 视图状态 - 从本地存储加载（初始时）
  const [activeView, setActiveView] = useState<ViewType>(() => {
    // 尝试从当前项目的视图状态加载
    const currentProjectId = localStorage.getItem('ecom_current_project_id') || PROJECTS[0].id;
    const savedViewState = localStorage.getItem(`ecom_view_state_${currentProjectId}`);
    if (savedViewState) {
      const { activeView: savedActiveView } = JSON.parse(savedViewState);
      if (savedActiveView) return savedActiveView as ViewType;
    }
    // 默认使用dashboard
    return 'dashboard';
  });
  
  // 多项目切换状态
  const [currentProjectId, setCurrentProjectId] = useState<string>(() => {
    return localStorage.getItem('ecom_current_project_id') || PROJECTS[0].id;
  });
  
  // 获取当前项目信息
  const currentProject = PROJECTS.find(p => p.id === currentProjectId) || PROJECTS[0];

  // 确保视图与当前项目匹配
  useEffect(() => {
    const futureQueenViews = ['shop-data', 'promotion-data', 'new-profit-data'];
    if (currentProjectId !== 'future_queen' && futureQueenViews.includes(activeView)) {
      setActiveView('dashboard');
    }
  }, [currentProjectId, activeView, setActiveView]);

  // 动态存储键
  const STORAGE_KEY_RECORDS = `ecom_raw_records_${currentProjectId}`;
  const STORAGE_KEY_FINANCIAL = `ecom_financial_data_${currentProjectId}`;
  const STORAGE_KEY_VIEW_STATE = `ecom_view_state_${currentProjectId}`;

  // 安全地从localStorage加载数据的辅助函数
  const safeLoadFromStorage = <T,>(key: string, defaultValue: T): T => {
    try {
      const savedData = localStorage.getItem(key);
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        // 验证数据类型基本匹配
        if (typeof parsedData === typeof defaultValue || (Array.isArray(parsedData) && Array.isArray(defaultValue))) {
          return parsedData;
        }
      }
    } catch (error) {
      console.error(`从localStorage加载${key}时发生错误:`, error);
    }
    return defaultValue;
  };

  // 安全地保存数据到localStorage的辅助函数

  // 初始状态直接从localStorage加载，确保数据在组件首次渲染时就可用
  const [rawRecords, setRawRecords] = useState<RawRecord[]>(() => {
    return safeLoadFromStorage<RawRecord[]>(STORAGE_KEY_RECORDS, []);
  });
  const [financialEntries, setFinancialEntries] = useState<Record<string, FinancialEntry>>(() => {
    return safeLoadFromStorage<Record<string, FinancialEntry>>(STORAGE_KEY_FINANCIAL, {});
  });
  
  // 视图筛选状态 - 从本地存储加载
  const [filterPlatform, setFilterPlatform] = useState<string>(() => {
    const savedState = safeLoadFromStorage(STORAGE_KEY_VIEW_STATE, null);
    return savedState?.filterPlatform || 'All';
  });
  const [filterPeriod, setFilterPeriod] = useState<string>(() => {
    const savedState = safeLoadFromStorage(STORAGE_KEY_VIEW_STATE, null);
    return savedState?.filterPeriod || '';
  });
  const [costManagerPeriod, setCostManagerPeriod] = useState<string>(() => {
    const savedState = safeLoadFromStorage(STORAGE_KEY_VIEW_STATE, null);
    return savedState?.costManagerPeriod || '';
  });

  
  const safeSaveToStorage = (key: string, data: any): boolean => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error(`保存数据到localStorage(${key})时发生错误:`, error);
      // 检查是否是存储空间不足的错误
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        console.error('localStorage存储空间不足，数据保存失败');
      }
      return false;
    }
  };

  // 当切换项目 ID 时，重新从对应的 LocalStorage 加载数据
  useEffect(() => {
    const savedRecords = safeLoadFromStorage<RawRecord[]>(STORAGE_KEY_RECORDS, []);
    const savedFinancial = safeLoadFromStorage<Record<string, FinancialEntry>>(STORAGE_KEY_FINANCIAL, {});
    const savedViewState = safeLoadFromStorage<any>(STORAGE_KEY_VIEW_STATE, null);
    
    setRawRecords(savedRecords);
    setFinancialEntries(savedFinancial);
    
    if (savedViewState) {
      setFilterPlatform(savedViewState.filterPlatform || 'All');
      setFilterPeriod(savedViewState.filterPeriod || '');
      setCostManagerPeriod(savedViewState.costManagerPeriod || '');
      // 加载当前项目的活动视图
      if (savedViewState.activeView) {
        // 确保视图与项目匹配
        const futureQueenViews = ['shop-data', 'promotion-data', 'new-profit-data'];
        if (currentProjectId !== 'future_queen' && futureQueenViews.includes(savedViewState.activeView)) {
          setActiveView('dashboard');
        } else {
          setActiveView(savedViewState.activeView as ViewType);
        }
      } else {
        setActiveView('dashboard');
      }
    } else {
      setActiveView('dashboard');
    }
    
    safeSaveToStorage('ecom_current_project_id', currentProjectId);
  }, [currentProjectId]);

  // 当数据变化时，保存到当前项目的存储空间
  useEffect(() => {
    safeSaveToStorage(STORAGE_KEY_RECORDS, rawRecords);
  }, [rawRecords, STORAGE_KEY_RECORDS]);

  useEffect(() => {
    safeSaveToStorage(STORAGE_KEY_FINANCIAL, financialEntries);
  }, [financialEntries, STORAGE_KEY_FINANCIAL]);

  // 保存视图状态到本地存储 - 现在包含在视图状态的统一存储中
  useEffect(() => {
    // activeView现在会和其他视图状态一起保存，这里不再单独保存
  }, [activeView]);

  // 保存筛选状态和活动视图到本地存储
  useEffect(() => {
    safeSaveToStorage(STORAGE_KEY_VIEW_STATE, {
      filterPlatform,
      filterPeriod,
      costManagerPeriod,
      activeView // 保存当前活动视图到项目特定的存储
    });
  }, [filterPlatform, filterPeriod, costManagerPeriod, activeView, STORAGE_KEY_VIEW_STATE]);

  const periods = useMemo(() => {
    const cleanedPeriods = Array.from(new Set(rawRecords.map(r => normalizePeriod(r.period))))
      .filter(Boolean) as string[];

    return cleanedPeriods.sort((a, b) => {
      const getVal = (s: string) => {
        const match = s.match(/(\d+)月(\d+)日/);
        return match ? parseInt(match[1]) * 100 + parseInt(match[2]) : 0;
      };
      return getVal(a) - getVal(b);
    });
  }, [rawRecords]);

  useEffect(() => {
    if (periods.length > 0) {
      if (!filterPeriod || !periods.includes(normalizePeriod(filterPeriod))) {
        setFilterPeriod(periods[periods.length - 1]);
      }
      if (!costManagerPeriod || !periods.includes(normalizePeriod(costManagerPeriod))) {
        setCostManagerPeriod(periods[periods.length - 1]);
      }
    }
  }, [periods]);

  const platformsWithData = useMemo(() => {
    const pSet = new Set(rawRecords.map(r => r.platform));
    return PLATFORMS.filter(p => pSet.has(p));
  }, [rawRecords]);

  const profitRecords = useMemo(() => {
    return rawRecords.map(record => {
      const pClean = normalizePeriod(record.period);
      const entryKey = `${record.shopName}-${pClean}-${record.platform}`;
      const entry = financialEntries[entryKey] || { cost: 0, systemProfit: 0, rebateRate: 0, commissionRate: 0 };
      const rebateAmount = (entry.cost || 0) * ((entry.rebateRate || 0) / 100);
      const commissionAmount = record.revenue * ((entry.commissionRate || 0) / 100);
      const netProfit = (entry.systemProfit || 0) - record.adSpend - commissionAmount + rebateAmount;
      const profitMargin = record.revenue > 0 ? (netProfit / record.revenue) * 100 : 0;

      return {
        ...record,
        period: pClean,
        expenseRatio: record.revenue > 0 ? (record.adSpend / record.revenue) * 100 : 0,
        manualCost: entry.cost || 0,
        systemProfitInput: entry.systemProfit || 0,
        rebateRate: entry.rebateRate || 0,
        commissionRate: entry.commissionRate || 0,
        rebateAmount,
        commissionAmount,
        netProfit,
        profitMargin
      } as ProfitRecord;
    });
  }, [rawRecords, financialEntries]);

  const filteredProfitRecords = useMemo(() => {
    return profitRecords.filter(r => {
      const matchPlatform = filterPlatform === 'All' || r.platform === filterPlatform;
      const matchPeriod = normalizePeriod(r.period) === normalizePeriod(filterPeriod);
      return matchPlatform && matchPeriod;
    });
  }, [profitRecords, filterPlatform, filterPeriod]);

  const groupedData = useMemo(() => {
    const activePlatforms = Array.from(new Set(filteredProfitRecords.map(r => r.platform)));
    return activePlatforms.map(p => {
      const pRecords = filteredProfitRecords.filter(r => r.platform === p);
      const shops = Array.from(new Set(pRecords.map(r => r.shopName)));
      
      const shopAggregates = shops.map(s => {
        const sRecords = pRecords.filter(r => r.shopName === s);
        const r = sRecords[0]; 
        const currentPeriodIdx = periods.indexOf(normalizePeriod(r.period));
        let marginTrend = 0;
        if (currentPeriodIdx > 0) {
          const prevPeriod = periods[currentPeriodIdx - 1];
          const prevRecords = profitRecords.filter(pr => pr.shopName === s && pr.platform === p && normalizePeriod(pr.period) === prevPeriod);
          if (prevRecords.length > 0) {
            marginTrend = r.profitMargin - prevRecords[0].profitMargin;
          }
        }
        return { ...r, marginTrend };
      });

      return {
        platform: p,
        revenue: shopAggregates.reduce((sum, s) => sum + s.revenue, 0),
        adSpend: shopAggregates.reduce((sum, s) => sum + s.adSpend, 0),
        netProfit: shopAggregates.reduce((sum, s) => sum + s.netProfit, 0),
        systemProfitTotal: shopAggregates.reduce((sum, s) => sum + s.systemProfitInput, 0),
        commissionTotal: shopAggregates.reduce((sum, s) => sum + s.commissionAmount, 0),
        rebateTotal: shopAggregates.reduce((sum, s) => sum + s.rebateAmount, 0),
        shops: shopAggregates
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [filteredProfitRecords, periods, profitRecords]);

  const handleFinancialUpdate = (key: string, field: keyof FinancialEntry, val: number) => {
    setFinancialEntries(prev => ({
      ...prev,
      [key]: {
        ...(prev[key] || { cost: 0, systemProfit: 0, rebateRate: 0, commissionRate: 0 }),
        [field]: val
      }
    }));
  };

  const handleDataSync = (newRecords: RawRecord[]) => {
    console.log('🔄 开始数据同步...');
    console.log('📊 新导入记录数量:', newRecords.length);
    if (newRecords.length > 0) {
      console.log('🔍 新记录示例:', newRecords[0]);
    }
    
    setRawRecords(prev => {
      console.log('📝 当前记录数量:', prev.length);
      const existingMap = new Map<string, RawRecord>();
      prev.forEach(r => {
        const key = `${r.shopName.trim()}-${normalizePeriod(r.period)}-${r.platform.trim()}`;
        existingMap.set(key, { ...r, period: normalizePeriod(r.period) });
      });
      newRecords.forEach(r => {
        const cleanPeriod = normalizePeriod(r.period);
        const key = `${r.shopName.trim()}-${cleanPeriod}-${r.platform.trim()}`;
        existingMap.set(key, { 
          ...r, 
          shopName: r.shopName.trim(), 
          period: cleanPeriod, 
          platform: r.platform.trim() 
        });
      });
      const mergedRecords = Array.from(existingMap.values());
      console.log('🔄 合并后记录数量:', mergedRecords.length);
      return mergedRecords;
    });

    if (newRecords.length > 0) {
      const latestPeriod = normalizePeriod(newRecords[newRecords.length - 1].period);
      console.log('📅 设置筛选周期为:', latestPeriod);
      setFilterPeriod(latestPeriod);
    }
    
    // 切换到利润表格视图
    setActiveView('profit-table');
  };

  return (
    <Layout 
      activeView={activeView} 
      setActiveView={setActiveView}
      currentProjectId={currentProjectId}
      onProjectChange={setCurrentProjectId}
    >
      {activeView === 'dashboard' && <ProfitDashboard data={profitRecords} periods={periods} />}
      {activeView === 'shop-data' && (
        currentProjectId === 'future_queen' 
          ? <FutureQueenShopData data={rawRecords} /> 
          : <ShopData data={profitRecords} /> 
      )}
      {activeView === 'promotion-data' && (
        currentProjectId === 'future_queen' 
          ? <FutureQueenPromotionData data={rawRecords} /> 
          : <PromotionData data={profitRecords} /> 
      )}
      {activeView === 'new-profit-data' && (
        currentProjectId === 'future_queen' 
          ? <FutureQueenNewProfitData data={profitRecords} /> 
          : <NewProfitData data={profitRecords} /> 
      )}
      {activeView === 'import' && <DataUpload onDataSync={handleDataSync} existingPeriods={periods} currentProjectId={currentProjectId} />}
      {activeView === 'costs' && (
        <CostManager 
          rawRecords={rawRecords}
          periods={periods}
          platforms={platformsWithData}
          entries={financialEntries}
          selectedPeriod={costManagerPeriod}
          onPeriodChange={setCostManagerPeriod}
          onUpdate={handleFinancialUpdate}
        />
      )}
      {activeView === 'profit-table' && (
        <div className="space-y-6 lg:space-y-8 pb-10">
          <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col lg:flex-row lg:items-center gap-6">
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex flex-col space-y-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">筛选平台</span>
                <select value={filterPlatform} onChange={(e) => setFilterPlatform(e.target.value)}
                  className="px-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all">
                  <option value="All">全部平台</option>
                  {platformsWithData.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="flex flex-col space-y-2">
                <span className={`text-[10px] font-black uppercase tracking-widest text-${currentProject.color}-600`}>单周期报表筛选 (唯一性清洗)</span>
                <select value={filterPeriod} onChange={(e) => setFilterPeriod(e.target.value)}
                  className={`px-5 py-3 bg-white border-2 rounded-2xl text-sm font-black outline-none focus:ring-4 transition-all shadow-sm border-${currentProject.color}-100 focus:ring-${currentProject.color}-50 focus:border-${currentProject.color}-500`}>
                  {periods.length === 0 && <option value="">无可用周期</option>}
                  {periods.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-soft-xl">
            <div className="p-6 lg:p-8 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-50/30">
              <div className="flex items-center space-x-3">
                <div className={`w-1.5 h-6 rounded-full bg-${currentProject.color}-600`}></div>
                <h3 className="font-black text-slate-800 text-lg uppercase tracking-tight">
                    {filterPeriod || '未选定周期'} 经营明细
                </h3>
              </div>
            </div>
            
            <div className="overflow-x-auto overflow-y-hidden">
              <table className="w-full text-left min-w-[1600px] border-collapse">
                <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <tr>
                    <th className="px-8 py-5 sticky left-0 bg-slate-50 z-20 border-r border-slate-100">平台 / 店铺</th>
                    <th className="px-6 py-5 text-right">销售数据</th>
                    <th className="px-6 py-5 text-right">推广费用</th>
                    <th className={`px-6 py-5 text-right bg-slate-100/40 text-${currentProject.color}-600`}>系统利润 (原)</th>
                    <th className="px-6 py-5 text-right text-rose-500">平台扣点</th>
                    <th className={`px-6 py-5 text-right text-${currentProject.color}-500`}>平台返点</th>
                    <th className="px-6 py-5 text-right font-black text-slate-900 bg-slate-100/20">核算净利</th>
                    <th className="px-6 py-5 text-center">毛利率</th>
                    <th className="px-6 py-5 text-center">趋势对比</th>
                    <th className="px-6 py-5 text-center">状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {groupedData.length === 0 ? (
                    <tr><td colSpan={10} className="px-8 py-32 text-center text-slate-400 font-bold italic text-sm">暂无该周期的数据记录</td></tr>
                  ) : groupedData.map((group) => (
                    <React.Fragment key={group.platform}>
                      <tr className="bg-slate-900 text-white">
                        <td className="px-8 py-3.5 text-[11px] font-black uppercase tracking-widest sticky left-0 bg-slate-900 z-10 border-r border-slate-800">
                          {group.platform}
                        </td>
                        <td className="px-6 py-3.5 text-right text-xs font-black">¥{group.revenue.toLocaleString()}</td>
                        <td className="px-6 py-3.5 text-right text-xs font-bold text-rose-400">¥{group.adSpend.toLocaleString()}</td>
                        <td className={`px-6 py-3.5 text-right text-xs font-black text-${currentProject.color}-300`}>¥{group.systemProfitTotal.toLocaleString()}</td>
                        <td className="px-6 py-3.5 text-right text-xs font-bold text-rose-300">¥{group.commissionTotal.toLocaleString()}</td>
                        <td className={`px-6 py-3.5 text-right text-xs font-bold text-${currentProject.color}-400`}>¥{group.rebateTotal.toLocaleString()}</td>
                        <td className={`px-6 py-3.5 text-right text-xs font-black ${group.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>¥{group.netProfit.toLocaleString()}</td>
                        <td className="px-6 py-3.5 text-center"><span className="text-[10px] font-black">{(group.netProfit/group.revenue*100 || 0).toFixed(1)}%</span></td>
                        <td className="px-6 py-3.5 text-center">—</td>
                        <td className="px-6 py-3.5 text-center text-[9px] font-black text-slate-500 uppercase tracking-widest">SUMMARY</td>
                      </tr>
                      {group.shops.map((shop) => (
                        <tr key={`${shop.shopName}-${shop.period}`} className={`hover:bg-slate-50 transition-colors group`}>
                          <td className="px-8 py-5 pl-14 text-xs font-bold text-slate-700 sticky left-0 bg-white group-hover:bg-[#f8f9ff] z-10 border-r border-slate-100">
                            {shop.shopName}
                          </td>
                          <td className="px-6 py-5 text-right text-xs font-bold text-slate-600">¥{shop.revenue.toLocaleString()}</td>
                          <td className="px-6 py-5 text-right text-xs font-semibold text-rose-500/80">¥{shop.adSpend.toLocaleString()}</td>
                          <td className={`px-6 py-5 text-right text-xs font-black bg-slate-50/5 text-${currentProject.color}-600`}>¥{shop.systemProfitInput.toLocaleString()}</td>
                          <td className="px-6 py-5 text-right text-xs font-bold text-rose-500/80">¥{shop.commissionAmount.toLocaleString()}</td>
                          <td className={`px-6 py-5 text-right text-xs font-bold text-${currentProject.color}-500/80`}>¥{shop.rebateAmount.toLocaleString()}</td>
                          <td className={`px-6 py-5 text-right text-xs font-black bg-slate-50/5 ${shop.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>¥{shop.netProfit.toLocaleString()}</td>
                          <td className="px-6 py-5 text-center">
                             <span className={`px-3 py-1 rounded-lg text-[10px] font-black ${shop.profitMargin > 15 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                               {shop.profitMargin.toFixed(1)}%
                             </span>
                          </td>
                          <td className="px-6 py-5 text-center">
                             {shop.marginTrend !== 0 ? (
                               <div className={`text-[10px] font-black ${shop.marginTrend > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                 {shop.marginTrend > 0 ? '↑' : '↓'} {Math.abs(shop.marginTrend).toFixed(1)}%
                               </div>
                             ) : <span className="text-slate-300">—</span>}
                          </td>
                          <td className="px-6 py-5 text-center">
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded text-[9px] font-black uppercase tracking-tighter border border-emerald-100">UNIQUE</span>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {activeView === 'settings' && (
        <div className="max-w-2xl bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-soft-xl space-y-8 animate-in slide-in-from-bottom-4 duration-500">
           <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100">
             <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest mb-2">项目数据隔离状态</h4>
             <p className="text-xs text-slate-400 mb-6">当前正在操作：<strong className="text-${currentProject.color}-600">{currentProject.name}</strong></p>
             <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest mb-4">危险区域</h4>
             <button 
              onClick={() => { if(confirm(`确定要清除 [${PROJECTS.find(p => p.id === currentProjectId)?.name}] 的所有本地数据吗？其他项目不会受到影响。`)) { 
                localStorage.removeItem(STORAGE_KEY_RECORDS);
                localStorage.removeItem(STORAGE_KEY_FINANCIAL);
                window.location.reload(); 
              } }}
              className="px-8 py-4 bg-rose-50 text-rose-600 text-[11px] font-black rounded-2xl border border-rose-100 hover:bg-rose-100 transition-all flex items-center shadow-sm"
            >
              仅清除当前项目缓存并重置
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default App;
