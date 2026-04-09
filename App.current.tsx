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
import { syncAllData, getRawRecordsFromSupabase, getFinancialEntriesFromSupabase, syncFutureQueenAllData, getFutureQueenRawRecordsFromSupabase, getFutureQueenFinancialEntriesFromSupabase } from './services/dataSyncService';
import { supabase, isSupabaseConfigured, getSupabaseClient } from './services/supabaseClient';

const normalizePeriod = (p: string) => {
  if (!p) return '';
  // 移除空白字符和括号内容
  let cleaned = p.replace(/\s+/g, '').replace(/\([^)]*\)/g, '').trim();
  // 保持年份，区分不同年份的数据
  return cleaned;
};

const App: React.FC = () => {
  // 获取当前项目ID
  const getProjectId = () => {
    let projectId = localStorage.getItem('currentProjectId');
    if (!projectId) {
      projectId = 'yiya_shop';
      localStorage.setItem('currentProjectId', projectId);
      console.log('设置默认项目ID:', projectId);
    } else {
      console.log('从localStorage读取项目ID:', projectId);
    }
    return projectId;
  };
  
  // 多项目切换状态
  const [currentProjectId, setCurrentProjectId] = useState<string>(getProjectId());
  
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
  // 数据同步状态
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>('');
  const [syncStatus, setSyncStatus] = useState<string>('未同步');
  
  // 视图筛选状态
  const [filterPlatform, setFilterPlatform] = useState<string>('All');
  const [filterPeriod, setFilterPeriod] = useState<string>('');
  const [costManagerPeriod, setCostManagerPeriod] = useState<string>('');

  // 初始化数据 - 优先从线上Supabase加载
  useEffect(() => {
    
    // 检查是否禁用了Supabase同步
    const supabaseSyncDisabled = localStorage.getItem('supabaseSyncDisabled') === 'true';
    
    // 如果Supabase已配置且未禁用同步，优先从Supabase加载数据
    if (isSupabaseConfigured() && !supabaseSyncDisabled) {
      console.log('=== 优先从线上Supabase加载数据 ===');
      loadDataFromSupabase(currentProjectId);
    } else if (supabaseSyncDisabled) {
      console.log('Supabase sync is disabled, loading from localStorage...');
      // 从本地存储加载数据
      loadDataFromLocalStorage(currentProjectId);
    } else {
      console.log('Supabase not configured, loading from localStorage...');
      // 从本地存储加载数据
      loadDataFromLocalStorage(currentProjectId);
    }
  }, [currentProjectId]);
  
  // 从本地存储加载数据
  const loadDataFromLocalStorage = (projectId: string) => {
    console.log('=== 从本地存储加载数据 ===');
    console.log('项目ID:', projectId);
    
    // 检查销售记录 - 使用项目ID作为唯一标识
    const rawRecordsKey = `rawRecords_${projectId}`;
    let rawRecords = [];
    try {
      const storedData = localStorage.getItem(rawRecordsKey);
      if (storedData) {
        rawRecords = JSON.parse(storedData);
        console.log('从本地存储读取原始记录数:', rawRecords.length);
      } else {
        console.log('本地存储中无对应项目的记录');
      }
    } catch (error) {
      console.log('销售记录数据损坏，重置为空数组');
      rawRecords = [];
    }
    
    // 严格的数据隔离：确保不同项目的数据完全分离
    console.log('=== 严格数据隔离处理 ===');
    if (projectId === 'future_queen') {
      const originalCount = rawRecords.length;
      rawRecords = rawRecords.filter((r: any) => {
        // 1. 优先使用项目ID匹配 - 必须严格匹配
        if (r.project_id) {
          const isMatch = r.project_id === 'future_queen';
          if (!isMatch) {
            console.log('🔍 从未来女王项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
          }
          return isMatch;
        }
        
        // 2. 对于没有项目ID的记录，进行多重过滤
        const shopName = r.shopName || '';
        const shopNameLower = shopName.toLowerCase();
        const hasYiYaData = shopNameLower.includes('怡芽') || shopNameLower.includes('yi ya') || shopNameLower.includes('yiya');
        
        const period = r.period || '';
        const periodLower = period.toLowerCase();
        const hasYiYaPattern = periodLower.includes('去退款') || periodLower.includes('怡芽');
        
        // 3. 检查周期格式：怡芽的周期格式通常是"X月X号完成"或类似格式
        const isYiYaPeriodFormat = /\d+月\d+号完成/.test(period);
        const isYiYaPeriodFormatVariant = /\d+月\d+号/.test(period);
        
        // 4. 检查未来女王格式的周期数据：通常是"YYYY-MM-DD"
        const isFutureQueenPeriodFormat = /\d{4}-\d{2}-\d{2}/.test(period);
        
        // 对于明确是怡芽格式的记录，直接过滤掉
        if (isYiYaPeriodFormat || isYiYaPeriodFormatVariant) {
          console.log('🔍 从未来女王项目中过滤掉怡芽格式的周期数据:', { period });
          return false;
        }
        
        // 对于明确是怡芽格式的记录，直接过滤掉
        if (hasYiYaData || hasYiYaPattern) {
          console.log('🔍 从未来女王项目中过滤掉怡芽数据:', { shopName, period });
          return false;
        }
        
        // 对于所有其他记录，默认保留
        return true;
      });
      console.log(`未来女王项目：过滤后记录数: ${rawRecords.length} (移除了 ${originalCount - rawRecords.length} 条非对应项目数据)`);
    } else if (projectId === 'yiya_shop') {
      const originalCount = rawRecords.length;
      // 移除怡芽项目的过滤逻辑，保留所有数据
      console.log(`怡芽项目：保留所有数据，记录数: ${rawRecords.length}`);
    }
    
    // 为所有记录添加项目ID标记，确保数据归属明确
    rawRecords = rawRecords.map((r: any) => {
      if (!r.project_id) {
        r.project_id = projectId;
        console.log('🏷️ 为记录添加项目ID标记:', { project_id: projectId, shopName: r.shopName, period: r.period });
      }
      return r;
    });
    
    // 保存处理后的数据回localStorage
    localStorage.setItem(rawRecordsKey, JSON.stringify(rawRecords));
    console.log(`💾 保存处理后的数据到本地存储: ${rawRecordsKey}, 记录数: ${rawRecords.length}`);
    
    // 检查财务数据 - 使用项目ID作为唯一标识
    const financialEntriesKey = `financialEntries_${projectId}`;
    let financialEntries = {};
    try {
      const storedData = localStorage.getItem(financialEntriesKey);
      if (storedData) {
        financialEntries = JSON.parse(storedData);
        console.log('从本地存储读取财务条目数:', Object.keys(financialEntries).length);
        
        // 严格的数据隔离：确保财务数据也进行项目隔离
        if (projectId === 'future_queen') {
          // 未来女王项目：过滤掉怡芽格式的财务数据
          const originalCount = Object.keys(financialEntries).length;
          const filteredEntries: Record<string, any> = {};
          
          Object.entries(financialEntries).forEach(([key, entry]) => {
            // 检查财务条目键是否包含怡芽相关的模式
            const keyLower = key.toLowerCase();
            const hasYiYaPattern = keyLower.includes('去退款') || keyLower.includes('怡芽') || keyLower.includes('yiya');
            
            // 检查财务条目键是否包含怡芽特有的周期格式
            const hasYiYaPeriodFormat = /\d+月\d+号完成/.test(key) || /\d+月\d+号/.test(key);
            
            if (!hasYiYaPattern && !hasYiYaPeriodFormat) {
              filteredEntries[key] = entry;
            } else {
              console.log('🔍 从未来女王项目中过滤掉怡芽格式的财务数据:', { key });
            }
          });
          
          financialEntries = filteredEntries;
          console.log(`未来女王项目：财务数据过滤后条目数: ${Object.keys(financialEntries).length} (移除了 ${originalCount - Object.keys(financialEntries).length} 条非对应项目数据)`);
          
          // 保存过滤后的数据回localStorage
          localStorage.setItem(financialEntriesKey, JSON.stringify(financialEntries));
          console.log(`💾 保存处理后的财务数据到本地存储: ${financialEntriesKey}, 条目数: ${Object.keys(financialEntries).length}`);
        }
      } else {
        console.log('本地存储中无对应项目的财务数据');
      }
    } catch (error) {
      console.log('财务数据损坏，重置为空对象');
      financialEntries = {};
    }
    
    console.log('本地存储数据加载完成:', {
      projectId,
      rawRecordsCount: rawRecords.length,
      financialEntriesCount: Object.keys(financialEntries).length
    });
    
    // 设置数据
    setRawRecords(rawRecords);
    setFinancialEntries(financialEntries);
    
    // 加载视图状态
    loadViewState(projectId);
  };
  
  // 监听rawRecords变化并保存到本地存储
  useEffect(() => {
    if (currentProjectId) {
      const rawRecordsKey = `rawRecords_${currentProjectId}`;
      localStorage.setItem(rawRecordsKey, JSON.stringify(rawRecords));
      console.log(`💾 自动保存数据到本地存储: ${rawRecordsKey}, 记录数: ${rawRecords.length}`);
      
      // 检查店铺数量
      const shops = [...new Set(rawRecords.map(r => r.shopName))];
      console.log('当前项目店铺数量:', shops.length);
      console.log('当前项目店铺列表:', shops);
      
      // 检查平台数量
      const platforms = [...new Set(rawRecords.map(r => r.platform))];
      console.log('当前项目平台数量:', platforms.length);
      console.log('当前项目平台列表:', platforms);
    }
  }, [rawRecords, currentProjectId]);

  // 从Supabase加载数据
  const loadDataFromSupabase = async (projectId: string) => {
    try {
      console.log('=== 开始从线上加载数据 ===');
      console.log('项目ID:', projectId);
      console.log('当前时间:', new Date().toLocaleString());
      
      // 检查Supabase配置
      const configured = isSupabaseConfigured();
      console.log('Supabase配置状态:', configured);
      
      if (!configured) {
        console.error('Supabase未配置，无法从线上加载数据');
        setSyncStatus('同步失败');
        return;
      }
      
      // 检查网络连接 - 使用Supabase客户端的内置方法
      console.log('开始检查网络连接...');
      try {
        // 使用Supabase的auth或其他端点来检查连接
        const { error } = await supabase.auth.getSession();
        console.log('网络连接检查结果:', error ? '失败' : '正常');
      } catch (networkError) {
        console.log('网络连接检查失败:', networkError.message);
      }
      
      // 分别获取数据，以便更好地处理错误
      let supabaseRecords: RawRecord[] = [];
      let supabaseEntries: Record<string, FinancialEntry> = {};
      
      try {
        if (projectId === 'future_queen') {
          supabaseRecords = await getFutureQueenRawRecordsFromSupabase();
          console.log('成功获取未来女王销售记录数据');
        } else {
          supabaseRecords = await getRawRecordsFromSupabase(projectId);
          console.log('成功获取怡芽销售记录数据');
        }
      } catch (error) {
        console.error('获取销售记录数据失败:', error);
        // 继续执行，使用空数组
      }
      
      try {
        if (projectId === 'future_queen') {
          supabaseEntries = await getFutureQueenFinancialEntriesFromSupabase();
          console.log('成功获取未来女王财务数据');
        } else {
          supabaseEntries = await getFinancialEntriesFromSupabase(projectId);
          console.log('成功获取怡芽财务数据');
        }
      } catch (error) {
        console.error('获取财务数据失败:', error);
        // 继续执行，使用空对象
      }
      
      console.log('从Supabase加载的数据:', {
        records: supabaseRecords.length,
        entries: Object.keys(supabaseEntries).length
      });
      
      // 先从本地存储加载数据，作为基础
      const savedRecords = localStorage.getItem(`rawRecords_${projectId}`);
      const savedFinancial = localStorage.getItem(`financialEntries_${projectId}`);
      
      // 如果Supabase有数据，更新本地状态
      if (supabaseRecords.length > 0) {
        console.log('Supabase有销售记录数据，更新本地状态...');
        
        // 严格的数据隔离：确保不同项目的数据完全分离
        let filteredRecords = supabaseRecords;
        const originalCount = filteredRecords.length;
        
        if (projectId === 'future_queen') {
          filteredRecords = filteredRecords.filter((r: any) => {
            // 1. 优先使用项目ID匹配 - 必须严格匹配
            if (r.project_id) {
              const isMatch = r.project_id === 'future_queen';
              if (!isMatch) {
                console.log('🔍 从未来女王项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
              }
              return isMatch;
            }
            
            // 2. 对于没有项目ID的记录，进行多重过滤
            const shopName = r.shopName || '';
            const shopNameLower = shopName.toLowerCase();
            // 怡芽相关的关键词列表
            const yiYaKeywords = ['怡芽', 'yi ya', 'yiya', 'yummy', 'kosmo', 'yummykosmo'];
            const hasYiYaData = yiYaKeywords.some(keyword => shopNameLower.includes(keyword));
            
            // 3. 检查周期名称
            const period = r.period || '';
            const periodLower = period.toLowerCase();
            const hasYiYaPattern = periodLower.includes('去退款') || periodLower.includes('怡芽');
            
            // 4. 检查周期格式：怡芽的周期格式通常是"X月X号完成"或类似格式
            const isYiYaPeriodFormat = /\d+月\d+号完成/.test(period);
            const isYiYaPeriodFormatVariant = /\d+月\d+号/.test(period);
            
            // 5. 检查未来女王格式的周期数据：通常是"YYYY-MM-DD"
            const isFutureQueenPeriodFormat = /\d{4}-\d{2}-\d{2}/.test(period);
            
            // 对于明确是怡芽格式的记录，直接过滤掉
            if (isYiYaPeriodFormat || isYiYaPeriodFormatVariant) {
              console.log('🔍 从未来女王项目中过滤掉怡芽格式的周期数据:', { period });
              return false;
            }
            
            // 对于明确是怡芽格式的记录，直接过滤掉
            if (hasYiYaData || hasYiYaPattern) {
              console.log('🔍 从未来女王项目中过滤掉怡芽数据:', { shopName, period });
              return false;
            }
            
            // 对于所有其他记录，默认保留
            return true;
          });
          console.log(`未来女王项目：过滤后记录数: ${filteredRecords.length} (移除了 ${originalCount - filteredRecords.length} 条非对应项目数据)`);
        } else if (projectId === 'yiya_shop') {
          filteredRecords = filteredRecords.filter((r: any) => {
            // 1. 优先使用项目ID匹配 - 必须严格匹配
            if (r.project_id) {
              const isMatch = r.project_id === 'yiya_shop';
              if (!isMatch) {
                console.log('🔍 从怡芽项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
              }
              return isMatch;
            }
            
            // 2. 对于没有项目ID的记录，过滤明显的未来女王数据
            const shopName = r.shopName || '';
            const shopNameLower = shopName.toLowerCase();
            const hasFutureQueenData = shopNameLower.includes('未来女王') || shopNameLower.includes('future queen') || shopNameLower.includes('futurequeen');
            
            // 3. 检查周期名称
            const period = r.period || '';
            const periodLower = period.toLowerCase();
            const hasFutureQueenPattern = periodLower.includes('未来女王');
            
            // 4. 检查周期格式：未来女王的周期格式通常是"YYYY-MM-DD"
            const isFutureQueenPeriodFormat = /\d{4}-\d{2}-\d{2}/.test(period);
            
            // 过滤掉未来女王格式的周期数据
            if (isFutureQueenPeriodFormat) {
              console.log('🔍 从怡芽项目中过滤掉未来女王格式的周期数据:', { period });
              return false;
            }
            
            if (hasFutureQueenData || hasFutureQueenPattern) {
              console.log('🔍 从怡芽项目中过滤掉未来女王数据:', { shopName, period });
              return false;
            }
            
            return true;
          });
          console.log(`怡芽项目：过滤后记录数: ${filteredRecords.length} (移除了 ${originalCount - filteredRecords.length} 条非对应项目数据)`);
        }
        
        // 为没有项目ID的记录添加项目ID标记
        const recordsWithProjectId = filteredRecords.map((r: any) => {
          if (!r.project_id) {
            r.project_id = projectId;
            console.log('🏷️ 为记录添加项目ID标记:', { project_id: projectId, shopName: r.shopName, period: r.period });
          }
          return r;
        });
        
        setRawRecords(recordsWithProjectId);
        const rawRecordsKey = `rawRecords_${projectId}`;
        localStorage.setItem(rawRecordsKey, JSON.stringify(recordsWithProjectId));
        console.log(`💾 保存处理后的数据到本地存储: ${rawRecordsKey}, 记录数: ${recordsWithProjectId.length}`);
      } else if (savedRecords) {
        // 如果Supabase没有数据，但本地存储有，使用本地存储的数据
        console.log('Supabase没有销售记录数据，使用本地存储的记录...');
        try {
          let records = JSON.parse(savedRecords);
          console.log('从本地存储加载记录数:', records.length);
          
          // 严格的数据隔离：确保不同项目的数据完全分离
          if (projectId === 'future_queen') {
            const originalCount = records.length;
            records = records.filter((r: any) => {
              // 1. 优先使用项目ID匹配 - 必须严格匹配
              if (r.project_id) {
                const isMatch = r.project_id === 'future_queen';
                if (!isMatch) {
                  console.log('🔍 从未来女王项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
                }
                return isMatch;
              }
              
              // 2. 对于没有项目ID的记录，进行多重过滤
              const shopName = r.shopName || '';
              const shopNameLower = shopName.toLowerCase();
              const hasYiYaData = shopNameLower.includes('怡芽') || shopNameLower.includes('yi ya') || shopNameLower.includes('yiya');
              
              // 3. 检查周期名称
              const period = r.period || '';
              const periodLower = period.toLowerCase();
              const hasYiYaPattern = periodLower.includes('去退款') || periodLower.includes('怡芽');
              
              // 4. 检查周期格式：怡芽的周期格式通常是"X月X号完成"或类似格式
              const isYiYaPeriodFormat = /\d+月\d+号完成/.test(period);
              const isYiYaPeriodFormatVariant = /\d+月\d+号/.test(period);
              
              // 5. 检查其他怡芽格式的周期数据，如"X月X号完成"、"X月X号"等
              const isAnotherYiYaFormat = /\d+月\d+号/.test(period);
              
              // 对于明确是怡芽格式的记录，直接过滤掉
              if (isYiYaPeriodFormat || isYiYaPeriodFormatVariant || isAnotherYiYaFormat) {
                console.log('🔍 从未来女王项目中过滤掉怡芽格式的周期数据:', { period });
                return false;
              }
              
              if (hasYiYaData || hasYiYaPattern) {
                console.log('🔍 从未来女王项目中过滤掉怡芽数据:', { shopName, period });
                return false;
              }
              
              return true;
            });
            console.log(`未来女王项目：过滤后记录数: ${records.length} (移除了 ${originalCount - records.length} 条非对应项目数据)`);
            // 保存过滤后的数据回localStorage
            const rawRecordsKey = `rawRecords_${projectId}`;
            localStorage.setItem(rawRecordsKey, JSON.stringify(records));
            console.log(`💾 保存处理后的数据到本地存储: ${rawRecordsKey}, 记录数: ${records.length}`);
          } else if (projectId === 'yiya_shop') {
            const originalCount = records.length;
            records = records.filter((r: any) => {
              // 1. 优先使用项目ID匹配 - 必须严格匹配
              if (r.project_id) {
                const isMatch = r.project_id === 'yiya_shop';
                if (!isMatch) {
                  console.log('🔍 从怡芽项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
                  return false;
                }
              }
              
              // 2. 无论是否有项目ID，都要过滤未来女王格式的数据
              const period = r.period || '';
              
              // 3. 检查周期格式：未来女王的周期格式通常是"YYYY-MM-DD"
              const isFutureQueenPeriodFormat = /\d{4}-\d{2}-\d{2}/.test(period);
              
              // 过滤掉未来女王格式的周期数据
              if (isFutureQueenPeriodFormat) {
                console.log('🔍 从怡芽项目中过滤掉未来女王格式的周期数据:', { period, project_id: r.project_id });
                return false;
              }
              
              // 4. 检查其他未来女王格式的周期数据（只过滤ISO格式的日期）
              const isFutureQueenPattern = /\d{4}-\d{2}-\d{2}/.test(period);
              if (isFutureQueenPattern) {
                console.log('🔍 从怡芽项目中过滤掉未来女王模式的周期数据:', { period, project_id: r.project_id });
                return false;
              }
              
              // 5. 对于没有项目ID的记录，过滤明显的未来女王数据
              const shopName = r.shopName || '';
              const shopNameLower = shopName.toLowerCase();
              const hasFutureQueenData = shopNameLower.includes('未来女王') || shopNameLower.includes('future queen') || shopNameLower.includes('futurequeen');
              
              // 6. 检查周期名称
              const periodLower = period.toLowerCase();
              const hasFutureQueenPattern = periodLower.includes('未来女王');
              
              if (hasFutureQueenData || hasFutureQueenPattern) {
                console.log('🔍 从怡芽项目中过滤掉未来女王数据:', { shopName, period, project_id: r.project_id });
                return false;
              }
              
              return true;
            });
            console.log(`怡芽项目：过滤后记录数: ${records.length} (移除了 ${originalCount - records.length} 条非对应项目数据)`);
            // 保存过滤后的数据回localStorage
            const rawRecordsKey = `rawRecords_${projectId}`;
            localStorage.setItem(rawRecordsKey, JSON.stringify(records));
            console.log(`💾 保存处理后的数据到本地存储: ${rawRecordsKey}, 记录数: ${records.length}`);
          }
          
          setRawRecords(records);
        } catch (error) {
          console.log('销售记录数据损坏，重置为空数组');
          setRawRecords([]);
          const rawRecordsKey = `rawRecords_${projectId}`;
          localStorage.setItem(rawRecordsKey, JSON.stringify([]));
          console.log(`💾 重置数据到本地存储: ${rawRecordsKey}, 记录数: 0`);
        }
      } else {
        // 两者都没有数据，重置为空
        console.log('Supabase和本地存储都没有销售记录数据，重置为空数组...');
        setRawRecords([]);
        const rawRecordsKey = `rawRecords_${projectId}`;
        localStorage.setItem(rawRecordsKey, JSON.stringify([]));
        console.log(`💾 重置数据到本地存储: ${rawRecordsKey}, 记录数: 0`);
      }
      
      // 优先使用Supabase的财务数据，确保跨浏览器数据同步
      // 这样换浏览器后也能看到之前输入的数据
      if (Object.keys(supabaseEntries).length > 0) {
        console.log('Supabase有财务数据，使用Supabase的数据...');
        console.log('Supabase财务条目数:', Object.keys(supabaseEntries).length);
        
        // 严格的数据隔离：确保财务数据也进行项目隔离
        let processedEntries = { ...supabaseEntries };
        
        if (projectId === 'future_queen') {
          // 未来女王项目：过滤掉怡芽格式的财务数据
          const originalCount = Object.keys(processedEntries).length;
          const filteredEntries: Record<string, any> = {};
          
          Object.entries(processedEntries).forEach(([key, entry]) => {
            // 检查财务条目键是否包含怡芽相关的模式
            const keyLower = key.toLowerCase();
            const hasYiYaPattern = keyLower.includes('去退款') || keyLower.includes('怡芽') || keyLower.includes('yiya');
            
            // 检查财务条目键是否包含怡芽特有的周期格式
            const hasYiYaPeriodFormat = /\d+月\d+号完成/.test(key) || /\d+月\d+号/.test(key);
            
            if (!hasYiYaPattern && !hasYiYaPeriodFormat) {
              filteredEntries[key] = entry;
            } else {
              console.log('🔍 从未来女王项目中过滤掉怡芽格式的财务数据:', { key });
            }
          });
          
          processedEntries = filteredEntries;
          console.log(`未来女王项目：财务数据过滤后条目数: ${Object.keys(processedEntries).length} (移除了 ${originalCount - Object.keys(processedEntries).length} 条非对应项目数据)`);
        }
        
        setFinancialEntries(processedEntries);
        const financialEntriesKey = `financialEntries_${projectId}`;
        localStorage.setItem(financialEntriesKey, JSON.stringify(processedEntries));
        console.log(`💾 保存财务数据到本地存储: ${financialEntriesKey}, 条目数: ${Object.keys(processedEntries).length}`);
      } else if (savedFinancial) {
        // 如果Supabase没有数据，但本地存储有，使用本地存储的数据
        console.log('Supabase没有财务数据，使用本地存储的财务数据...');
        try {
          let localFinancial = JSON.parse(savedFinancial);
          const localCount = Object.keys(localFinancial).length;
          console.log('本地存储财务条目数:', localCount);
          
          // 严格的数据隔离：确保财务数据也进行项目隔离
          if (projectId === 'future_queen') {
            // 未来女王项目：过滤掉怡芽格式的财务数据
            const originalCount = Object.keys(localFinancial).length;
            const filteredEntries: Record<string, any> = {};
            
            Object.entries(localFinancial).forEach(([key, entry]) => {
              // 检查财务条目键是否包含怡芽相关的模式
              const keyLower = key.toLowerCase();
              const hasYiYaPattern = keyLower.includes('去退款') || keyLower.includes('怡芽') || keyLower.includes('yiya');
              
              // 检查财务条目键是否包含怡芽特有的周期格式
              const hasYiYaPeriodFormat = /\d+月\d+号完成/.test(key) || /\d+月\d+号/.test(key);
              
              if (!hasYiYaPattern && !hasYiYaPeriodFormat) {
                filteredEntries[key] = entry;
              } else {
                console.log('🔍 从未来女王项目中过滤掉怡芽格式的财务数据:', { key });
              }
            });
            
            localFinancial = filteredEntries;
            console.log(`未来女王项目：财务数据过滤后条目数: ${Object.keys(localFinancial).length} (移除了 ${originalCount - Object.keys(localFinancial).length} 条非对应项目数据)`);
            
            // 保存过滤后的数据回localStorage
            const financialEntriesKey = `financialEntries_${projectId}`;
            localStorage.setItem(financialEntriesKey, JSON.stringify(localFinancial));
            console.log(`💾 保存处理后的财务数据到本地存储: ${financialEntriesKey}, 条目数: ${Object.keys(localFinancial).length}`);
          }
          
          setFinancialEntries(localFinancial);
        } catch (error) {
          console.log('财务数据损坏，重置为空对象');
          setFinancialEntries({});
          const financialEntriesKey = `financialEntries_${projectId}`;
          localStorage.setItem(financialEntriesKey, JSON.stringify({}));
          console.log(`💾 重置财务数据到本地存储: ${financialEntriesKey}, 条目数: 0`);
        }
      } else {
        // 两者都没有财务数据，重置为空
        console.log('Supabase和本地存储都没有财务数据，重置为空对象...');
        setFinancialEntries({});
        const financialEntriesKey = `financialEntries_${projectId}`;
        localStorage.setItem(financialEntriesKey, JSON.stringify({}));
        console.log(`💾 重置财务数据到本地存储: ${financialEntriesKey}, 条目数: 0`);
      }
      
      console.log('数据加载完成，更新同步状态...');
      setSyncStatus('已同步');
      setLastSyncTime(new Date().toLocaleString());
      
      // 加载视图状态
      loadViewState(projectId);
      
      console.log('=== 从线上加载数据完成 ===');
      
    } catch (error) {
      console.error('从线上加载数据时出错:', error);
      console.error('错误详情:', error.message);
      setSyncStatus('同步失败');
      // 出错时从本地存储加载
      console.log('出错时从本地存储加载数据...');
      loadDataFromLocalStorage(projectId);
    }
  };
  
  // 加载视图状态
  const loadViewState = (projectId: string) => {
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
  };

  // 数据同步函数
  const syncData = async () => {
    if (!isSupabaseConfigured()) {
      console.warn('Supabase is not configured, skipping sync');
      setSyncStatus('未配置');
      return;
    }
    
    setIsSyncing(true);
    setSyncStatus('同步中...');
    
    try {
      console.log('=== 开始数据同步 ===');
      console.log('项目ID:', currentProjectId);
      console.log('原始记录数量:', rawRecords.length);
      console.log('财务条目数量:', Object.keys(financialEntries).length);
      
      // 测试Supabase连接
      console.log('=== 测试Supabase连接 ===');
      try {
        const { data: session, error: sessionError } = await supabase.auth.getSession();
        console.log('Supabase session:', session);
        console.log('Session error:', sessionError);
        
        // 测试数据库连接
        const { data: testData, error: testError } = await supabase
          .from('financial_entries')
          .select('*')
          .limit(5);
        
        console.log('数据库连接测试结果:', testData);
        console.log('数据库连接错误:', testError);
      } catch (connectionError) {
        console.error('连接测试失败:', connectionError);
      }
      
      // 验证数据格式
      console.log('数据格式验证:');
      console.log('rawRecords是数组:', Array.isArray(rawRecords));
      console.log('financialEntries是对象:', typeof financialEntries === 'object' && financialEntries !== null);
      
      if (rawRecords.length > 0) {
        console.log('第一条记录示例:', rawRecords[0]);
      }
      
      if (Object.keys(financialEntries).length > 0) {
        const firstKey = Object.keys(financialEntries)[0];
        console.log('第一条财务条目示例:', { key: firstKey, data: financialEntries[firstKey] });
      }
      
      // 数据过滤：确保只同步与当前项目相关的数据
      let filteredRecords = rawRecords;
      if (currentProjectId === 'future_queen') {
        const originalCount = filteredRecords.length;
        filteredRecords = filteredRecords.filter((r: any) => {
          // 过滤掉项目ID不是future_queen的记录
          if (r.project_id && r.project_id !== 'future_queen') {
            console.log('🔍 从未来女王项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
            return false;
          }
          
          // 过滤掉怡芽相关的店铺数据
          const shopName = r.shopName || '';
          const shopNameLower = shopName.toLowerCase();
          const yiYaKeywords = ['怡芽', 'yi ya', 'yiya', 'yummy', 'kosmo', 'yummykosmo'];
          const hasYiYaData = yiYaKeywords.some(keyword => shopNameLower.includes(keyword));
          
          // 对于没有shopName的记录，检查其他可能的标识
          const period = r.period || '';
          const periodLower = period.toLowerCase();
          const hasYiYaPeriod = periodLower.includes('怡芽') || periodLower.includes('yi ya') || periodLower.includes('yiya');
          
          // 检查怡芽特定的周期格式，如"X月X号完成（去退款）"
          const hasYiYaPattern = periodLower.includes('去退款');
          
          if (hasYiYaData || hasYiYaPeriod || hasYiYaPattern) {
            console.log('🔍 从未来女王项目中过滤掉怡芽数据:', { shopName, period });
          }
          return !hasYiYaData && !hasYiYaPeriod && !hasYiYaPattern;
        });
        console.log(`从未来女王项目中过滤掉怡芽数据: ${originalCount} -> ${filteredRecords.length}`);
      } else if (currentProjectId === 'yiya_shop') {
        // 移除怡芽项目的过滤逻辑，保留所有数据
        console.log(`怡芽项目：保留所有数据，记录数: ${filteredRecords.length}`);
      }
      
      // 严格的数据隔离：确保财务数据也进行项目隔离
      let processedFinancialEntries = { ...financialEntries };
      
      if (currentProjectId === 'future_queen') {
        // 未来女王项目：过滤掉怡芽格式的财务数据
        const originalCount = Object.keys(processedFinancialEntries).length;
        const filteredEntries: Record<string, any> = {};
        
        Object.entries(processedFinancialEntries).forEach(([key, entry]) => {
          // 检查财务条目键是否包含怡芽相关的模式
          const keyLower = key.toLowerCase();
          const yiYaKeywords = ['怡芽', 'yi ya', 'yiya', 'yummy', 'kosmo', 'yummykosmo'];
          const hasYiYaPattern = keyLower.includes('去退款') || yiYaKeywords.some(keyword => keyLower.includes(keyword));
          
          // 检查财务条目键是否包含怡芽特有的周期格式
          const hasYiYaPeriodFormat = /\d+月\d+号完成/.test(key) || /\d+月\d+号/.test(key);
          
          if (!hasYiYaPattern && !hasYiYaPeriodFormat) {
            filteredEntries[key] = entry;
          } else {
            console.log('🔍 从未来女王项目中过滤掉怡芽格式的财务数据:', { key });
          }
        });
        
        processedFinancialEntries = filteredEntries;
        console.log(`未来女王项目：财务数据过滤后条目数: ${Object.keys(processedFinancialEntries).length} (移除了 ${originalCount - Object.keys(processedFinancialEntries).length} 条非对应项目数据)`);
      }
      
      // 根据项目ID选择不同的同步函数
      let success = false;
      if (currentProjectId === 'future_queen') {
        console.log('使用未来女王专用同步函数');
        success = await syncFutureQueenAllData(filteredRecords, processedFinancialEntries);
      } else {
        console.log('使用怡芽专用同步函数');
        success = await syncAllData(filteredRecords, processedFinancialEntries, currentProjectId);
      }
      
      if (success) {
        console.log('=== 同步成功 ===');
        setSyncStatus('同步成功');
        setLastSyncTime(new Date().toLocaleString());
      } else {
        console.log('=== 同步失败 ===');
        setSyncStatus('同步失败');
      }
    } catch (error) {
      console.error('Error syncing data:', error);
      setSyncStatus('同步失败');
    } finally {
      setIsSyncing(false);
    }
  };
  
  // 跟踪是否是初始加载
  const isInitialLoad = React.useRef(true);
  // 跟踪财务数据是否有实际变化
  const previousFinancialEntries = React.useRef<Record<string, FinancialEntry>>({});

  // 当财务数据变化时自动同步（仅手动输入的数据）
  useEffect(() => {
    // 忽略初始加载时的同步
    if (isInitialLoad.current) {
      console.log('=== 初始加载，跳过自动同步 ===');
      previousFinancialEntries.current = { ...financialEntries };
      isInitialLoad.current = false;
      return;
    }
    
    // 检查财务数据是否有实际变化
    const hasChanges = Object.keys(financialEntries).some(key => {
      const current = financialEntries[key];
      const previous = previousFinancialEntries.current[key];
      
      // 如果条目不存在，或者值发生了变化，则认为有变化
      if (!previous) return true;
      
      return current.cost !== previous.cost ||
             current.systemProfit !== previous.systemProfit ||
             current.rebateRate !== previous.rebateRate ||
             current.commissionRate !== previous.commissionRate;
    });
    
    // 只有当财务数据有实际变化时才同步
    if (hasChanges) {
      console.log('=== 财务数据有实际变化，触发自动同步 ===');
      console.log('变化的财务条目数:', Object.keys(financialEntries).length);
      // 立即同步，不延迟
      syncData();
      // 更新之前的财务数据
      previousFinancialEntries.current = { ...financialEntries };
    } else {
      console.log('=== 财务数据无变化，跳过自动同步 ===');
    }
  }, [financialEntries, currentProjectId, syncData]);


  // 当切换项目 ID 时，优化数据加载逻辑，减少等待时间
  useEffect(() => {
    const loadDataForProject = async () => {
      console.log('=== 切换项目 ===');
      console.log('新项目ID:', currentProjectId);
      
      localStorage.setItem('currentProjectId', currentProjectId);
      
      // 先清空当前状态，确保数据完全隔离
      console.log('清空当前数据状态...');
      setRawRecords([]);
      setFinancialEntries({});
      setFilterPlatform('All');
      setFilterPeriod('');
      setCostManagerPeriod('');
      setActiveView('dashboard');
      
      // 快速加载本地存储数据，确保只加载对应项目的数据
      console.log('快速加载本地存储数据...');
      const savedRecords = localStorage.getItem(`rawRecords_${currentProjectId}`);
      const savedFinancial = localStorage.getItem(`financialEntries_${currentProjectId}`);
      const savedViewState = localStorage.getItem(`viewState_${currentProjectId}`);
      
      // 加载本地记录数据
      if (savedRecords) {
        try {
          let records = JSON.parse(savedRecords);
          console.log('从localStorage加载记录数:', records.length);
          
          const originalCount = records.length;
          
          // 严格的数据隔离：确保不同项目的数据完全分离
          if (currentProjectId === 'future_queen') {
            records = records.filter((r: any) => {
              // 1. 优先使用项目ID匹配 - 必须严格匹配
              if (r.project_id) {
                const isMatch = r.project_id === 'future_queen';
                if (!isMatch) {
                  console.log('🔍 从未来女王项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
                }
                return isMatch;
              }
              
              // 2. 对于没有项目ID的记录，进行多重过滤
              const shopName = r.shopName || '';
              const shopNameLower = shopName.toLowerCase();
              const hasYiYaData = shopNameLower.includes('怡芽') || shopNameLower.includes('yi ya') || shopNameLower.includes('yiya');
              
              // 3. 检查周期名称
              const period = r.period || '';
              const periodLower = period.toLowerCase();
              const hasYiYaPattern = periodLower.includes('去退款') || periodLower.includes('怡芽');
              
              // 4. 检查周期格式：怡芽的周期格式通常是"X月X号完成"或类似格式
              const isYiYaPeriodFormat = /\d+月\d+号完成/.test(period);
              const isYiYaPeriodFormatVariant = /\d+月\d+号/.test(period);
              
              // 5. 检查未来女王格式的周期数据：通常是"YYYY-MM-DD"
              const isFutureQueenPeriodFormat = /\d{4}-\d{2}-\d{2}/.test(period);
              
              // 对于明确是怡芽格式的记录，直接过滤掉
              if (isYiYaPeriodFormat || isYiYaPeriodFormatVariant) {
                console.log('🔍 从未来女王项目中过滤掉怡芽格式的周期数据:', { period });
                return false;
              }
              
              // 对于明确是未来女王格式的记录，优先保留
              if (isFutureQueenPeriodFormat) {
                return true;
              }
              
              // 对于其他格式的记录，检查是否包含怡芽相关的关键词
              if (hasYiYaData || hasYiYaPattern) {
                console.log('🔍 从未来女王项目中过滤掉怡芽数据:', { shopName, period });
                return false;
              }
              
              // 对于没有明确标识的记录，默认保留
              return true;
            });
            console.log(`未来女王项目：过滤后记录数: ${records.length} (移除了 ${originalCount - records.length} 条非对应项目数据)`);
          } else if (currentProjectId === 'yiya_shop') {
            // 移除怡芽项目的过滤逻辑，保留所有数据
            console.log(`怡芽项目：保留所有数据，记录数: ${records.length}`);
          }
          
          // 为没有项目ID的记录添加项目ID标记
          records = records.map((r: any) => {
            if (!r.project_id) {
              r.project_id = currentProjectId;
              console.log('🏷️ 为记录添加项目ID标记:', { project_id: currentProjectId, shopName: r.shopName, period: r.period });
            }
            return r;
          });
          
          // 保存处理后的数据回localStorage
          const rawRecordsKey = `rawRecords_${currentProjectId}`;
          localStorage.setItem(rawRecordsKey, JSON.stringify(records));
          console.log(`💾 保存处理后的数据到本地存储: ${rawRecordsKey}, 记录数: ${records.length}`);
          
          setRawRecords(records);
        } catch (error) {
          console.log('销售记录数据损坏，重置为空数组');
          setRawRecords([]);
          const rawRecordsKey = `rawRecords_${currentProjectId}`;
          localStorage.setItem(rawRecordsKey, JSON.stringify([]));
          console.log(`💾 重置数据到本地存储: ${rawRecordsKey}, 记录数: 0`);
        }
      } else {
        console.log('localStorage中无记录，重置为空数组');
        setRawRecords([]);
        const rawRecordsKey = `rawRecords_${currentProjectId}`;
        localStorage.setItem(rawRecordsKey, JSON.stringify([]));
        console.log(`💾 重置数据到本地存储: ${rawRecordsKey}, 记录数: 0`);
      }
      
      // 加载本地财务数据
      if (savedFinancial) {
        try {
          const financial = JSON.parse(savedFinancial);
          console.log('从localStorage加载财务条目数:', Object.keys(financial).length);
          setFinancialEntries(financial);
        } catch (error) {
          console.log('财务数据损坏，重置为空对象');
          setFinancialEntries({});
          const financialEntriesKey = `financialEntries_${currentProjectId}`;
          localStorage.setItem(financialEntriesKey, JSON.stringify({}));
          console.log(`💾 重置财务数据到本地存储: ${financialEntriesKey}, 条目数: 0`);
        }
      } else {
        console.log('localStorage中无财务数据，重置为空对象');
        setFinancialEntries({});
        const financialEntriesKey = `financialEntries_${currentProjectId}`;
        localStorage.setItem(financialEntriesKey, JSON.stringify({}));
        console.log(`💾 重置财务数据到本地存储: ${financialEntriesKey}, 条目数: 0`);
      }
      
      // 加载视图状态
      if (savedViewState) {
        try {
          const viewState = JSON.parse(savedViewState);
          console.log('从localStorage加载视图状态:', viewState);
          setFilterPlatform(viewState.filterPlatform || 'All');
          setFilterPeriod(viewState.filterPeriod || '');
          setCostManagerPeriod(viewState.costManagerPeriod || '');
          
          // 确保视图与项目匹配
          const futureQueenViews = ['shop-data', 'promotion-data', 'new-profit-data', 'daily-profit', 'future-queen-import'];
          if (currentProjectId !== 'future_queen' && futureQueenViews.includes(viewState.activeView)) {
            console.log('视图与项目不匹配，重置为dashboard');
            setActiveView('dashboard');
          } else {
            console.log('设置活动视图:', viewState.activeView);
            setActiveView(viewState.activeView as ViewType);
          }
        } catch (error) {
          console.log('视图状态损坏，重置为默认值');
          setActiveView('dashboard');
        }
      } else {
        console.log('localStorage中无视图状态，重置为dashboard');
        setActiveView('dashboard');
      }
      
      // 然后在后台从Supabase加载最新数据
      console.log('后台从Supabase加载最新数据...');
      const supabaseSyncDisabled = localStorage.getItem('supabaseSyncDisabled') === 'true';
      
      if (isSupabaseConfigured() && !supabaseSyncDisabled) {
        console.log('从Supabase加载最新数据...');
        try {
          await loadDataFromSupabase(currentProjectId);
          console.log('从Supabase加载数据完成');
        } catch (error) {
          console.error('从Supabase加载数据时出错:', error);
          // 出错时不影响用户体验，继续使用本地数据
        }
      } else if (supabaseSyncDisabled) {
        console.log('Supabase sync is disabled, skipping data load...');
      }
      
      console.log('=== 项目切换完成 ===');
    };
    
    loadDataForProject();
  }, [currentProjectId]);

  // 当数据变化时，保存到localStorage
  useEffect(() => {
    // 无论rawRecords是否为空，都保存到localStorage中，确保数据被正确清除
    localStorage.setItem(`rawRecords_${currentProjectId}`, JSON.stringify(rawRecords));
    console.log(`💾 保存数据到localStorage: rawRecords_${currentProjectId}, 记录数量: ${rawRecords.length}`);
  }, [rawRecords, currentProjectId]);

  useEffect(() => {
    // 无论financialEntries是否为空，都保存到localStorage中，确保数据被正确清除
    localStorage.setItem(`financialEntries_${currentProjectId}`, JSON.stringify(financialEntries));
    console.log(`💾 保存数据到localStorage: financialEntries_${currentProjectId}, 条目数量: ${Object.keys(financialEntries).length}`);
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
    // 首先过滤数据，确保不同项目的数据完全分离
    let filteredRecords = rawRecords;
    
    // 严格的数据过滤逻辑，确保只包含当前项目的数据
    if (currentProjectId === 'future_queen') {
      filteredRecords = filteredRecords.filter((r: any) => {
        // 1. 优先使用项目ID匹配 - 必须严格匹配
        if (r.project_id) {
          const isMatch = r.project_id === 'future_queen';
          if (!isMatch) {
            console.log('🔍 从未来女王项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
          }
          return isMatch;
        }
        
        // 2. 对于没有项目ID的记录，进行多重过滤
        const shopName = r.shopName || '';
        const shopNameLower = shopName.toLowerCase();
        const hasYiYaData = shopNameLower.includes('怡芽') || shopNameLower.includes('yi ya') || shopNameLower.includes('yiya');
        
        // 3. 检查周期名称
        const period = r.period || '';
        const periodLower = period.toLowerCase();
        const hasYiYaPattern = periodLower.includes('去退款') || periodLower.includes('怡芽');
        
        // 4. 检查周期格式：怡芽的周期格式通常是"X月X号完成"或类似格式
        const isYiYaPeriodFormat = /\d+月\d+号完成/.test(period);
        const isYiYaPeriodFormatVariant = /\d+月\d+号/.test(period);
        
        // 5. 检查其他怡芽格式的周期数据，如"X月X号完成"、"X月X号"等
        const isAnotherYiYaFormat = /\d+月\d+号/.test(period);
        
        // 6. 检查未来女王格式的周期数据：通常是"YYYY-MM-DD"
        const isFutureQueenPeriodFormat = /\d{4}-\d{2}-\d{2}/.test(period);
        
        // 对于明确是怡芽格式的记录，直接过滤掉
        if (isYiYaPeriodFormat || isYiYaPeriodFormatVariant || isAnotherYiYaFormat) {
          console.log('🔍 从未来女王项目中过滤掉怡芽格式的周期数据:', { period });
          return false;
        }
        
        // 对于明确是未来女王格式的记录，优先保留
        if (isFutureQueenPeriodFormat) {
          return true;
        }
        
        // 对于其他格式的记录，检查是否包含怡芽相关的关键词
        if (hasYiYaData || hasYiYaPattern) {
          console.log('🔍 从未来女王项目中过滤掉怡芽数据:', { shopName, period });
          return false;
        }
        
        // 对于没有明确标识的记录，默认保留
        return true;
      });
      console.log(`未来女王项目：periods计算 - 过滤后记录数: ${filteredRecords.length}`);
    } else if (currentProjectId === 'yiya_shop') {
      // 移除怡芽项目的过滤逻辑，保留所有数据
      console.log(`怡芽项目：periods计算 - 保留所有数据，记录数: ${filteredRecords.length}`);
    }
    
    // 提取并清洗周期数据
    const cleanedPeriods = Array.from(new Set(filteredRecords.map(r => normalizePeriod(r.period))))
      .filter(Boolean) as string[];
    
    // 从大到小排序，让最新的周期显示在最上面
    return cleanedPeriods.sort((a, b) => {
      const getDateValue = (period: string) => {
        // 提取日期部分
        const dateMatch = period.match(/(\d+)年(\d+)月(\d+)日/);
        if (dateMatch) {
          const year = parseInt(dateMatch[1]);
          const month = parseInt(dateMatch[2]);
          const day = parseInt(dateMatch[3]);
          return year * 10000 + month * 100 + day;
        }
        
        // 尝试匹配其他日期格式，如"X月X号"
        const monthDayMatch = period.match(/(\d+)月(\d+)号/);
        if (monthDayMatch) {
          const month = parseInt(monthDayMatch[1]);
          const day = parseInt(monthDayMatch[2]);
          const currentYear = new Date().getFullYear();
          return currentYear * 10000 + month * 100 + day;
        }
        
        // 尝试匹配月日格式，如"X月X日"
        const monthDayMatch2 = period.match(/(\d+)月(\d+)日/);
        if (monthDayMatch2) {
          const month = parseInt(monthDayMatch2[1]);
          const day = parseInt(monthDayMatch2[2]);
          const currentYear = new Date().getFullYear();
          return currentYear * 10000 + month * 100 + day;
        }
        
        // 尝试匹配简单的日期格式，如"2026-01-28"
        const isoDateMatch = period.match(/(\d{4})-(\d{2})-(\d{2})/);
        if (isoDateMatch) {
          const year = parseInt(isoDateMatch[1]);
          const month = parseInt(isoDateMatch[2]);
          const day = parseInt(isoDateMatch[3]);
          return year * 10000 + month * 100 + day;
        }
        
        return 0;
      };
      
      const valA = getDateValue(a);
      const valB = getDateValue(b);
      return valB - valA;
    });
  }, [rawRecords, currentProjectId]);

  useEffect(() => {
    if (periods.length > 0) {
      // 现在periods是从大到小排序的，所以periods[0]是最新的周期
      if (!filterPeriod || !periods.includes(normalizePeriod(filterPeriod))) {
        setFilterPeriod(periods[0]);
      }
      if (!costManagerPeriod || !periods.includes(normalizePeriod(costManagerPeriod))) {
        setCostManagerPeriod(periods[0]);
      }
    }
  }, [periods]);

  const platformsWithData = useMemo(() => {
    // 直接使用所有原始记录，不进行项目过滤
    const pSet = new Set(rawRecords.map(r => r.platform));
    const platforms = Array.from(pSet).sort();
    console.log('所有平台:', platforms);
    return platforms;
  }, [rawRecords]);

  const profitRecords = useMemo(() => {
    // 首先过滤数据，确保不同项目的数据完全分离
    let filteredRecords = rawRecords;
    
    // 严格的数据过滤逻辑，确保只包含当前项目的数据
    if (currentProjectId === 'future_queen') {
      filteredRecords = filteredRecords.filter((r: any) => {
        // 1. 优先使用项目ID匹配 - 必须严格匹配
        if (r.project_id) {
          const isMatch = r.project_id === 'future_queen';
          if (!isMatch) {
            console.log('🔍 从未来女王项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
          }
          return isMatch;
        }
        
        // 2. 对于没有项目ID的记录，进行多重过滤
        const shopName = r.shopName || '';
        const shopNameLower = shopName.toLowerCase();
        const hasYiYaData = shopNameLower.includes('怡芽') || shopNameLower.includes('yi ya') || shopNameLower.includes('yiya');
        
        // 3. 检查周期名称
        const period = r.period || '';
        const periodLower = period.toLowerCase();
        const hasYiYaPattern = periodLower.includes('去退款') || periodLower.includes('怡芽');
        
        // 4. 检查周期格式：怡芽的周期格式通常是"X月X号完成"或类似格式
        const isYiYaPeriodFormat = /\d+月\d+号完成/.test(period);
        const isYiYaPeriodFormatVariant = /\d+月\d+号/.test(period);
        
        // 5. 检查其他怡芽格式的周期数据，如"X月X号完成"、"X月X号"等
        const isAnotherYiYaFormat = /\d+月\d+号/.test(period);
        
        // 6. 检查未来女王格式的周期数据：通常是"YYYY-MM-DD"
        const isFutureQueenPeriodFormat = /\d{4}-\d{2}-\d{2}/.test(period);
        
        // 对于明确是怡芽格式的记录，直接过滤掉
        if (isYiYaPeriodFormat || isYiYaPeriodFormatVariant || isAnotherYiYaFormat) {
          console.log('🔍 从未来女王项目中过滤掉怡芽格式的周期数据:', { period });
          return false;
        }
        
        // 对于明确是未来女王格式的记录，优先保留
        if (isFutureQueenPeriodFormat) {
          return true;
        }
        
        // 对于其他格式的记录，检查是否包含怡芽相关的关键词
        if (hasYiYaData || hasYiYaPattern) {
          console.log('🔍 从未来女王项目中过滤掉怡芽数据:', { shopName, period });
          return false;
        }
        
        // 对于没有明确标识的记录，默认保留
        return true;
      });
      console.log(`未来女王项目：profitRecords计算 - 过滤后记录数: ${filteredRecords.length}`);
    } else if (currentProjectId === 'yiya_shop') {
      // 移除怡芽项目的过滤逻辑，保留所有数据
      console.log(`怡芽项目：profitRecords计算 - 保留所有数据，记录数: ${filteredRecords.length}`);
    }
    
    return filteredRecords.map(record => {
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
        systemProfitInput: entry.systemPro