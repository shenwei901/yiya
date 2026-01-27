// 调试版本 - 用于跟踪localStorage数据保存和加载情况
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
  // 添加调试标志
  const DEBUG_MODE = true;

  // 辅助函数：调试日志
  const debugLog = (...args: any[]) => {
    if (DEBUG_MODE) {
      console.log('[APP_DEBUG]', ...args);
    }
  };

  // 视图状态 - 从本地存储加载（初始时）
  const [activeView, setActiveView] = useState<ViewType>(() => {
    // 尝试从当前项目的视图状态加载
    const currentProjectId = localStorage.getItem('ecom_current_project_id') || PROJECTS[0].id;
    const savedViewState = localStorage.getItem(`ecom_view_state_${currentProjectId}`);
    debugLog('Initial activeView loading:', { currentProjectId, savedViewState });
    if (savedViewState) {
      try {
        const { activeView: savedActiveView } = JSON.parse(savedViewState);
        if (savedActiveView) return savedActiveView as ViewType;
      } catch (error) {
        debugLog('Error parsing saved view state:', error);
      }
    }
    // 默认使用dashboard
    return 'dashboard';
  });
  
  // 多项目切换状态
  const [currentProjectId, setCurrentProjectId] = useState<string>(() => {
    const saved = localStorage.getItem('ecom_current_project_id');
    const result = saved || PROJECTS[0].id;
    debugLog('Initial currentProjectId:', result);
    return result;
  });
  
  // 获取当前项目信息
  const currentProject = PROJECTS.find(p => p.id === currentProjectId) || PROJECTS[0];

  // 确保视图与当前项目匹配
  useEffect(() => {
    const futureQueenViews = ['shop-data', 'promotion-data', 'new-profit-data'];
    if (currentProjectId !== 'future_queen' && futureQueenViews.includes(activeView)) {
      debugLog('Switching to dashboard view because of project mismatch:', { currentProjectId, activeView });
      setActiveView('dashboard');
    }
  }, [currentProjectId, activeView, setActiveView]);

  // 动态存储键
  const STORAGE_KEY_RECORDS = `ecom_raw_records_${currentProjectId}`;
  const STORAGE_KEY_FINANCIAL = `ecom_financial_data_${currentProjectId}`;
  const STORAGE_KEY_VIEW_STATE = `ecom_view_state_${currentProjectId}`;

  debugLog('Storage keys:', {
    currentProjectId,
    STORAGE_KEY_RECORDS,
    STORAGE_KEY_FINANCIAL,
    STORAGE_KEY_VIEW_STATE
  });

  // 安全地从localStorage加载数据的辅助函数
  const safeLoadFromStorage = <T,>(key: string, defaultValue: T): T => {
    try {
      const savedData = localStorage.getItem(key);
      debugLog(`Loading from storage [${key}]:`, savedData ? 'FOUND' : 'NOT FOUND');
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        // 验证数据类型基本匹配
        if (typeof parsedData === typeof defaultValue || (Array.isArray(parsedData) && Array.isArray(defaultValue))) {
          debugLog(`Loaded and validated data from [${key}]:`, parsedData.length || Object.keys(parsedData).length);
          return parsedData;
        }
        debugLog(`Data type mismatch for [${key}]:`, typeof parsedData, typeof defaultValue);
      }
    } catch (error) {
      console.error(`从localStorage加载${key}时发生错误:`, error);
    }
    debugLog(`Returning default value for [${key}]:`, defaultValue.length || Object.keys(defaultValue).length);
    return defaultValue;
  };

  // 安全地保存数据到localStorage的辅助函数
  const safeSaveToStorage = (key: string, data: any): boolean => {
    try {
      const dataToSave = JSON.stringify(data);
      localStorage.setItem(key, dataToSave);
      debugLog(`Saved data to [${key}]:`, data.length || Object.keys(data).length, 'items');
      
      // 立即验证保存是否成功
      const savedData = localStorage.getItem(key);
      if (savedData === dataToSave) {
        debugLog(`✓ Verification passed for [${key}]`);
        return true;
      } else {
        debugLog(`✗ Verification failed for [${key}]`);
        return false;
      }
    } catch (error) {
      console.error(`保存数据到localStorage(${key})时发生错误:`, error);
      // 检查是否是存储空间不足的错误
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        console.error('localStorage存储空间不足，数据保存失败');
      }
      return false;
    }
  };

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

  // 当currentProjectId变化时，从对应的localStorage加载数据
  useEffect(() => {
    debugLog('currentProjectId changed, loading data:', currentProjectId);
    const savedRecords = safeLoadFromStorage<RawRecord[]>(STORAGE_KEY_RECORDS, []);
    const savedFinancial = safeLoadFromStorage<Record<string, FinancialEntry>>(STORAGE_KEY_FINANCIAL, {});
    const savedViewState = safeLoadFromStorage<any>(STORAGE_KEY_VIEW_STATE, null);
    
    debugLog('Loading from storage on project change:', {
      savedRecords: savedRecords.length,
      savedFinancial: Object.keys(savedFinancial).length,
      savedViewState: savedViewState ? 'FOUND' : 'NOT FOUND'
    });
    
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
    debugLog('rawRecords changed, saving:', rawRecords.length, 'records');
    safeSaveToStorage(STORAGE_KEY_RECORDS, rawRecords);
  }, [rawRecords, STORAGE_KEY_RECORDS]);

  useEffect(() => {
    debugLog('financialEntries changed, saving:', Object.keys(financialEntries).length, 'entries');
    safeSaveToStorage(STORAGE_KEY_FINANCIAL, financialEntries);
  }, [financialEntries, STORAGE_KEY_FINANCIAL]);

  // 保存筛选状态和活动视图到本地存储
  useEffect(() => {
    debugLog('View state changed, saving:', { filterPlatform, filterPeriod, costManagerPeriod, activeView });
    safeSaveToStorage(STORAGE_KEY_VIEW_STATE, {
      filterPlatform,
      filterPeriod,
      costManagerPeriod,
      activeView // 保存当前活动视图到项目特定的存储
    });
  }, [filterPlatform, filterPeriod, costManagerPeriod, activeView, STORAGE_KEY_VIEW_STATE]);

  // 添加全局错误处理
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      debugLog('Global error caught:', event.error);
    };
    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  // 定期检查localStorage数据（每5秒）
  useEffect(() => {
    const interval = setInterval(() => {
      if (DEBUG_MODE) {
        const records = localStorage.getItem(STORAGE_KEY_RECORDS);
        const financial = localStorage.getItem(STORAGE_KEY_FINANCIAL);
        const projectId = localStorage.getItem('ecom_current_project_id');
        
        debugLog('🔍 Periodic localStorage check:', {
          currentProjectId,
          storedProjectId: projectId,
          records: records ? JSON.parse(records).length : 0,
          financial: financial ? JSON.parse(financial).length : 0
        });
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [STORAGE_KEY_RECORDS, STORAGE_KEY_FINANCIAL, currentProjectId]);

  // 其他未修改的代码...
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

  // 渲染部分（未修改）
  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <ProfitDashboard rawRecords={rawRecords} filterPlatform={filterPlatform} filterPeriod={filterPeriod} />;
      case 'upload-data':
        return <DataUpload setRawRecords={setRawRecords} rawRecords={rawRecords} />;
      case 'cost-manager':
        return <CostManager entries={financialEntries} setEntries={setFinancialEntries} period={costManagerPeriod} rawRecords={rawRecords} />;
      case 'shop-data':
        return currentProjectId === 'future_queen' ? (
          <FutureQueenShopData rawRecords={rawRecords} filterPlatform={filterPlatform} filterPeriod={filterPeriod} />
        ) : (
          <ShopData rawRecords={rawRecords} filterPlatform={filterPlatform} filterPeriod={filterPeriod} />
        );
      case 'promotion-data':
        return currentProjectId === 'future_queen' ? (
          <FutureQueenPromotionData rawRecords={rawRecords} filterPlatform={filterPlatform} filterPeriod={filterPeriod} />
        ) : (
          <PromotionData rawRecords={rawRecords} filterPlatform={filterPlatform} filterPeriod={filterPeriod} />
        );
      case 'new-profit-data':
        return currentProjectId === 'future_queen' ? (
          <FutureQueenNewProfitData rawRecords={rawRecords} filterPlatform={filterPlatform} filterPeriod={filterPeriod} financialEntries={financialEntries} />
        ) : (
          <NewProfitData rawRecords={rawRecords} filterPlatform={filterPlatform} filterPeriod={filterPeriod} financialEntries={financialEntries} />
        );
      default:
        return <ProfitDashboard rawRecords={rawRecords} filterPlatform={filterPlatform} filterPeriod={filterPeriod} />;
    }
  };

  return (
    <Layout 
      activeView={activeView} 
      setActiveView={setActiveView}
      currentProjectId={currentProjectId}
      setCurrentProjectId={setCurrentProjectId}
      currentProject={currentProject}
    >
      {renderContent()}
    </Layout>
  );
};

export default App;
