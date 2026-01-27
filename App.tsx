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
import FutureQueenDailyProfit from './components/FutureQueenDailyProfit';
import { RawRecord, ProfitRecord, ViewType, FinancialEntry } from './types';
import { PLATFORMS, PROJECTS } from './constants';

const normalizePeriod = (p: string) => p ? p.replace(/\s+/g, '').trim() : '';

const App: React.FC = () => {
  // 多项目切换状态
  const [currentProjectId, setCurrentProjectId] = useState<string>(PROJECTS[0].id);
  
  // 视图状态
  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  
  // 获取当前项目信息
  const currentProject = PROJECTS.find(p => p.id === currentProjectId) || PROJECTS[0];

  // 确保视图与当前项目匹配
  useEffect(() => {
    const futureQueenViews = ['shop-data', 'promotion-data', 'new-profit-data', 'daily-profit', 'future-queen-import'];
    if (currentProjectId !== 'future_queen' && futureQueenViews.includes(activeView)) {
      setActiveView('dashboard');
    }
  }, [currentProjectId, activeView, setActiveView]);

  // 数据状态
  const [rawRecords, setRawRecords] = useState<RawRecord[]>([]);
  const [financialEntries, setFinancialEntries] = useState<Record<string, FinancialEntry>>({});
  
  // 视图筛选状态
  const [filterPlatform, setFilterPlatform] = useState<string>('All');
  const [filterPeriod, setFilterPeriod] = useState<string>('');
  const [costManagerPeriod, setCostManagerPeriod] = useState<string>('');

  // 初始化数据 - 从localStorage加载并自动修复
  useEffect(() => {
    // 自动检测和修复本地存储中的数据
    const autoFixData = () => {
      console.log('=== 自动数据检查和修复 ===');
      
      // 1. 检查并设置当前项目ID
      let projectId = localStorage.getItem('currentProjectId');
      if (!projectId) {
        projectId = 'yiya_shop';
        localStorage.setItem('currentProjectId', projectId);
        console.log('设置默认项目ID:', projectId);
      }
      
      // 2. 检查销售记录
      const rawRecordsKey = `rawRecords_${projectId}`;
      let rawRecords = [];
      try {
        rawRecords = JSON.parse(localStorage.getItem(rawRecordsKey) || '[]');
      } catch (error) {
        console.log('销售记录数据损坏，重置为空数组');
        rawRecords = [];
      }
      
      // 3. 检查财务数据
      const financialEntriesKey = `financialEntries_${projectId}`;
      let financialEntries = {};
      try {
        financialEntries = JSON.parse(localStorage.getItem(financialEntriesKey) || '{}');
      } catch (error) {
        console.log('财务数据损坏，重置为空对象');
        financialEntries = {};
      }
      
      // 4. 如果没有数据，添加示例数据
      if (rawRecords.length === 0) {
        console.log('没有找到销售数据，添加示例数据');
        
        const sampleRawRecords = [
          {
            shopName: "测试店铺",
            period: "2024年12月1日",
            platform: "Pinduoduo",
            revenue: 10000,
            adSpend: 2000,
            orders: 100,
            completionRate: 95
          }
        ];
        
        const sampleFinancialEntries = {
          "测试店铺-2024年12月1日-Pinduoduo": {
            cost: 3000,
            systemProfit: 5000,
            rebateRate: 5,
            commissionRate: 3
          }
        };
        
        localStorage.setItem(rawRecordsKey, JSON.stringify(sampleRawRecords));
        localStorage.setItem(financialEntriesKey, JSON.stringify(sampleFinancialEntries));
        
        rawRecords = sampleRawRecords;
        financialEntries = sampleFinancialEntries;
      }
      
      console.log('数据检查完成:', {
        projectId,
        rawRecordsCount: rawRecords.length,
        financialEntriesCount: Object.keys(financialEntries).length
      });
      
      return { projectId, rawRecords, financialEntries };
    };
    
    // 执行自动修复
    const { projectId, rawRecords, financialEntries } = autoFixData();
    
    // 设置项目ID和数据
    setCurrentProjectId(projectId);
    setRawRecords(rawRecords);
    setFinancialEntries(financialEntries);
    
    // 加载视图状态
    const savedViewState = localStorage.getItem(`viewState_${projectId}`);
    if (savedViewState) {
      try {
        const viewState = JSON.parse(savedViewState);
        setFilterPlatform(viewState.filterPlatform || 'All');
        setFilterPeriod(viewState.filterPeriod || '');
        setCostManagerPeriod(viewState.costManagerPeriod || '');
        
        // 确保视图与项目匹配
        const futureQueenViews = ['shop-data', 'promotion-data', 'new-profit-data', 'daily-profit', 'future-queen-import'];
        if (projectId !== 'future_queen' && futureQueenViews.includes(viewState.activeView)) {
          setActiveView('dashboard');
        } else {
          setActiveView(viewState.activeView as ViewType);
        }
      } catch (error) {
        console.log('视图状态损坏，重置为默认值');
        setActiveView('dashboard');
      }
    } else {
      setActiveView('dashboard');
    }
  }, []);

  // 当切换项目 ID 时，从localStorage加载对应项目的数据
  useEffect(() => {
    localStorage.setItem('currentProjectId', currentProjectId);
    
    const savedRecords = localStorage.getItem(`rawRecords_${currentProjectId}`);
    const savedFinancial = localStorage.getItem(`financialEntries_${currentProjectId}`);
    const savedViewState = localStorage.getItem(`viewState_${currentProjectId}`);
    
    if (savedRecords) {
      try {
        setRawRecords(JSON.parse(savedRecords));
      } catch (error) {
        console.log('销售记录数据损坏，重置为空数组');
        setRawRecords([]);
      }
    } else {
      setRawRecords([]);
    }
    
    if (savedFinancial) {
      try {
        setFinancialEntries(JSON.parse(savedFinancial));
      } catch (error) {
        console.log('财务数据损坏，重置为空对象');
        setFinancialEntries({});
      }
    } else {
      setFinancialEntries({});
    }
    
    if (savedViewState) {
      try {
        const viewState = JSON.parse(savedViewState);
        setFilterPlatform(viewState.filterPlatform || 'All');
        setFilterPeriod(viewState.filterPeriod || '');
        setCostManagerPeriod(viewState.costManagerPeriod || '');
        
        // 确保视图与项目匹配
        const futureQueenViews = ['shop-data', 'promotion-data', 'new-profit-data', 'daily-profit', 'future-queen-import'];
        if (currentProjectId !== 'future_queen' && futureQueenViews.includes(viewState.activeView)) {
          setActiveView('dashboard');
        } else {
          setActiveView(viewState.activeView as ViewType);
        }
      } catch (error) {
        console.log('视图状态损坏，重置为默认值');
        setActiveView('dashboard');
      }
    } else {
      setActiveView('dashboard');
    }
  }, [currentProjectId]);

  // 当数据变化时，保存到localStorage
  useEffect(() => {
    if (rawRecords.length > 0) {
      localStorage.setItem(`rawRecords_${currentProjectId}`, JSON.stringify(rawRecords));
    }
  }, [rawRecords, currentProjectId]);

  useEffect(() => {
    if (Object.keys(financialEntries).length > 0) {
      localStorage.setItem(`financialEntries_${currentProjectId}`, JSON.stringify(financialEntries));
    }
  }, [financialEntries, currentProjectId]);

  // 保存视图状态到localStorage
  useEffect(() => {
    localStorage.setItem(`viewState_${currentProjectId}`, JSON.stringify({
      activeView,
      filterPlatform,
      filterPeriod,
      costManagerPeriod
    }));
  }, [filterPlatform, filterPeriod, costManagerPeriod, activeView, currentProjectId]);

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
      
      // 处理现有记录，创建更精确的去重键
      prev.forEach(r => {
        const record = r as any;
        // 创建唯一键，考虑 sheetType 和完整日期
        const key = `${record.shopName?.trim() || 'unknown'}-${record.date?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${record.sheetType?.trim() || 'unknown'}`;
        existingMap.set(key, record);
      });
      
      // 处理新记录，使用同样的键进行去重
      newRecords.forEach(r => {
        const record = r as any;
        // 创建唯一键，考虑 sheetType 和完整日期
        const key = `${record.shopName?.trim() || 'unknown'}-${record.date?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${record.sheetType?.trim() || 'unknown'}`;
        existingMap.set(key, record);
      });
      
      const mergedRecords = Array.from(existingMap.values());
      console.log('🔄 合并后记录数量:', mergedRecords.length);
      return mergedRecords;
    });

    if (newRecords.length > 0) {
      const latestRecord = newRecords[newRecords.length - 1];
      const latestPeriod = normalizePeriod(latestRecord.period || latestRecord.date || '');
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
      <>
        {activeView === 'dashboard' && <ProfitDashboard data={profitRecords} periods={periods} currentProjectId={currentProjectId} />}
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
    {activeView === 'daily-profit' && (
      currentProjectId === 'future_queen' 
        ? <FutureQueenDailyProfit data={rawRecords} /> 
        : <div className="p-10 text-center text-slate-500">该功能仅适用于未来女王项目</div> 
    )}
    {activeView === 'import' && <DataUpload onDataSync={handleDataSync} existingPeriods={periods} currentProjectId={currentProjectId} />}
    {activeView === 'future-queen-import' && (
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-soft-xl">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">未来女王项目数据上传</h2>
        <p className="text-slate-500 mb-8">专为未来女王项目设计的数据上传入口，支持上传店铺数据、推广数据和每日系统毛利数据</p>
        <DataUpload onDataSync={handleDataSync} existingPeriods={periods} currentProjectId={currentProjectId} />
      </div>
    )}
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
           <p className="text-xs text-slate-400 mb-6">当前正在操作：<strong className={`text-${currentProject.color}-600`}>{currentProject.name}</strong></p>
           <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest mb-4">危险区域</h4>
           <button 
            onClick={() => { 
              if(confirm(`确定要清除 [${PROJECTS.find(p => p.id === currentProjectId)?.name}] 的所有数据吗？其他项目不会受到影响。`)) { 
                // 清除localStorage中的数据
                localStorage.removeItem(`rawRecords_${currentProjectId}`);
                localStorage.removeItem(`financialEntries_${currentProjectId}`);
                localStorage.removeItem(`viewState_${currentProjectId}`);
                window.location.reload(); 
              } 
            }}
            className="px-8 py-4 bg-rose-50 text-rose-600 text-[11px] font-black rounded-2xl border border-rose-100 hover:bg-rose-100 transition-all flex items-center shadow-sm mb-4"
          >
            仅清除当前项目数据并重置
          </button>
          
          {/* 添加删除特定类型数据的功能 */}
          {currentProjectId === 'future_queen' && (
            <div className="space-y-4">
              <h5 className="text-xs font-black text-slate-600 uppercase tracking-widest">未来女王项目专用</h5>
              <button 
                onClick={() => { 
                  if(confirm(`确定要删除未来女王项目的每日系统毛利数据吗？`)) { 
                    setRawRecords(prev => {
                      const filtered = prev.filter(r => (r as any).sheetType !== 'daily-profit');
                      localStorage.setItem(`rawRecords_${currentProjectId}`, JSON.stringify(filtered));
                      return filtered;
                    });
                  } 
                }}
                className="px-6 py-3 bg-blue-50 text-blue-600 text-[11px] font-black rounded-2xl border border-blue-100 hover:bg-blue-100 transition-all flex items-center shadow-sm w-full justify-center"
              >
                删除每日系统毛利数据
              </button>
              <button 
                onClick={() => { 
                  if(confirm(`确定要删除未来女王项目的店铺数据吗？`)) { 
                    setRawRecords(prev => {
                      const filtered = prev.filter(r => (r as any).sheetType !== 'shop-data');
                      localStorage.setItem(`rawRecords_${currentProjectId}`, JSON.stringify(filtered));
                      return filtered;
                    });
                  } 
                }}
                className="px-6 py-3 bg-green-50 text-green-600 text-[11px] font-black rounded-2xl border border-green-100 hover:bg-green-100 transition-all flex items-center shadow-sm w-full justify-center"
              >
                删除店铺数据
              </button>
              <button 
                onClick={() => { 
                  if(confirm(`确定要删除未来女王项目的推广数据吗？`)) { 
                    setRawRecords(prev => {
                      const filtered = prev.filter(r => (r as any).sheetType !== 'promotion-data');
                      localStorage.setItem(`rawRecords_${currentProjectId}`, JSON.stringify(filtered));
                      return filtered;
                    });
                  } 
                }}
                className="px-6 py-3 bg-purple-50 text-purple-600 text-[11px] font-black rounded-2xl border border-purple-100 hover:bg-purple-100 transition-all flex items-center shadow-sm w-full justify-center"
              >
                删除推广数据
              </button>
              <button 
                onClick={() => { 
                  if(confirm(`确定要删除未来女王项目的新毛利数据吗？`)) { 
                    setRawRecords(prev => {
                      const filtered = prev.filter(r => (r as any).sheetType !== 'new-profit-data');
                      localStorage.setItem(`rawRecords_${currentProjectId}`, JSON.stringify(filtered));
                      return filtered;
                    });
                  } 
                }}
                className="px-6 py-3 bg-amber-50 text-amber-600 text-[11px] font-black rounded-2xl border border-amber-100 hover:bg-amber-100 transition-all flex items-center shadow-sm w-full justify-center"
              >
                删除新毛利数据
              </button>
            </div>
          )}
        </div>
      </div>
    )}
      </>
    </Layout>
  );
};

export default App;
