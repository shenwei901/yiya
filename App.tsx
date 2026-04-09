import React, { useState, useMemo, useEffect } from 'react';
import Layout from '@components/Layout';
import DataUpload from '@components/DataUpload';
import ProfitDashboard from '@components/ProfitDashboard';
import CostManager from '@components/CostManager';
import ShopData from '@components/ShopData';
import FutureQueenShopData from '@components/FutureQueenShopData';
import PromotionData from '@components/PromotionData';
import FutureQueenPromotionData from '@components/FutureQueenPromotionData';
import NewProfitData from '@components/NewProfitData';
import FutureQueenNewProfitData from '@components/FutureQueenNewProfitData';
import FutureQueenDailyProfit from '@components/FutureQueenDailyProfit';
import { RawRecord, ProfitRecord, ViewType, FinancialEntry } from './types';
import { PLATFORMS, PROJECTS } from './constants';
import { syncAllData, getRawRecordsFromSupabase, getFinancialEntriesFromSupabase, syncFutureQueenAllData, getFutureQueenRawRecordsFromSupabase, getFutureQueenFinancialEntriesFromSupabase } from '@services/dataSyncService';
import { supabase, isSupabaseConfigured, getSupabaseClient } from '@services/supabaseClient';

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
        // 使用根据projectId获取的客户端来检查连接
        const client = getSupabaseClient(projectId);
        const { error } = await client.auth.getSession();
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
      
      // 直接使用Supabase的数据，不合并本地存储的数据
      if (supabaseRecords.length > 0) {
        console.log('使用Supabase的销售记录数据...');
        let filteredRecords = supabaseRecords;
        const originalCount = filteredRecords.length;
        
        // 严格的数据隔离：确保不同项目的数据完全分离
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
            // 注意：不要过滤"X月X号"格式，因为未来女王项目也可能使用这种格式
            
            // 5. 检查未来女王格式的周期数据：通常是"YYYY-MM-DD"
            const isFutureQueenPeriodFormat = /\d{4}-\d{2}-\d{2}/.test(period);
            
            // 对于明确是怡芽格式的记录，直接过滤掉
            if (isYiYaPeriodFormat) {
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
      } else {
        // Supabase没有数据，直接使用空数组
        console.log('Supabase没有销售记录数据，使用空数组...');
        setRawRecords([]);
        const rawRecordsKey = `rawRecords_${projectId}`;
        localStorage.setItem(rawRecordsKey, JSON.stringify([]));
        console.log(`💾 重置数据到本地存储: ${rawRecordsKey}, 记录数: 0`);
      }
      
      // 只使用Supabase的财务数据，确保数据一致性
      console.log('使用Supabase的财务数据...');
      console.log('Supabase财务条目数:', Object.keys(supabaseEntries).length);
      
      if (Object.keys(supabaseEntries).length === 0) {
        console.warn('Supabase没有财务数据，检查原因...');
        console.warn('可能的原因：1. 表不存在 2. 网络连接问题 3. 权限问题');
      }
      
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
        const client = getSupabaseClient(currentProjectId);
        const { data: session, error: sessionError } = await client.auth.getSession();
        console.log('Supabase session:', session);
        console.log('Session error:', sessionError);
        
        // 测试数据库连接
        const { data: testData, error: testError } = await client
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
    
    // 去重处理，避免数据重复计算
    const uniqueRecords = new Map<string, any>();
    filteredRecords.forEach(record => {
      // 使用店铺名+日期+平台作为唯一键
      const key = `${record.shopName}-${record.date || record.period}-${record.platform}`;
      uniqueRecords.set(key, record);
    });
    
    console.log(`去重后记录数: ${uniqueRecords.size}`);
    
    return Array.from(uniqueRecords.values()).map(record => {
      const pClean = normalizePeriod(record.period);
      const entryKey = `${record.shopName}-${pClean}-${record.platform}`;
      const entry = financialEntries[entryKey] || { cost: 0, systemProfit: 0, rebateRate: 0, commissionRate: 0 };
      
      // 未来女王项目不需要计算返点
      let rebateAmount = 0;
      if (currentProjectId !== 'future_queen') {
        console.log('💰 计算返点金额:', {
          entryKey,
          cost: entry.cost || 0,
          rebateRate: entry.rebateRate || 0,
          shopName: record.shopName,
          period: record.period,
          platform: record.platform
        });
        rebateAmount = (entry.cost || 0) * ((entry.rebateRate || 0) / 100);
        console.log('💰 计算结果:', { rebateAmount });
      }
      
      // 对于未来女王项目，使用正确的字段对应关系
      let revenue = record.revenue || 0;
      let adSpend = record.adSpend || 0;
      let systemProfitToUse = entry.systemProfit || 0;
      
      if (currentProjectId === 'future_queen') {
        // 周期销售总额对应发货总金额
        revenue = record['发货总金额'] || record.revenue || 0;
        // 周期推广花费对应每日推广费用
        adSpend = record['每日推广费用'] || record.adSpend || 0;
        // 周期核算净利对应扣除推广费后利润
        systemProfitToUse = record['扣除推广费后利润'] || record.systemProfit || entry.systemProfit || 0;
        
        // 确保使用正确的数值类型
        revenue = Number(revenue) || 0;
        adSpend = Number(adSpend) || 0;
        systemProfitToUse = Number(systemProfitToUse) || 0;
      } else {
        // 确定使用哪个systemProfit值
        // 对于其他项目，如果record中已经有systemProfit，则使用它
        // 否则使用financialEntries中的值
        systemProfitToUse = record.systemProfit !== undefined ? record.systemProfit : entry.systemProfit || 0;
      }
      
      const commissionAmount = revenue * ((entry.commissionRate || 0) / 100);
      
      // 检查数据是否正确
      console.log('📊 数据检查:', {
        shopName: record.shopName,
        period: record.period,
        revenue: revenue,
        adSpend: adSpend,
        systemProfit: systemProfitToUse,
        commissionAmount,
        rebateAmount,
        发货总金额: record['发货总金额'],
        每日推广费用: record['每日推广费用'],
        扣除推广费后利润: record['扣除推广费后利润']
      });
      
      // 计算净利润
      let netProfit = 0;
      if (currentProjectId === 'future_queen') {
        // 对于未来女王项目，netProfit直接使用扣除推广费后利润
        netProfit = systemProfitToUse;
      } else {
        netProfit = systemProfitToUse - adSpend - commissionAmount + rebateAmount;
      }
      console.log('📊 计算结果:', { netProfit });
      const profitMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

      return {
        ...record,
        period: pClean,
        revenue: revenue,
        adSpend: adSpend,
        expenseRatio: revenue > 0 ? (adSpend / revenue) * 100 : 0,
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
  }, [rawRecords, financialEntries, currentProjectId]);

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
      // 过滤掉空的店铺名称
      const shops = Array.from(new Set(pRecords.map(r => r.shopName))).filter(Boolean);
      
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
    }).filter(group => group.shops.length > 0).sort((a, b) => b.revenue - a.revenue);
  }, [filteredProfitRecords, periods, profitRecords]);

  const handleFinancialUpdate = (key: string, field: keyof FinancialEntry, val: number) => {
    console.log('🔄 更新财务数据:', { key, field, val });
    setFinancialEntries(prev => {
      const updated = {
        ...prev,
        [key]: {
          ...(prev[key] || { cost: 0, systemProfit: 0, rebateRate: 0, commissionRate: 0 }),
          [field]: val
        }
      };
      console.log('📊 更新后的财务数据:', updated[key]);
      return updated;
    });
  };

  const handleDataSync = (newRecords: RawRecord[]) => {
    console.log('🔄 开始数据同步...');
    console.log('📊 新导入记录数量:', newRecords.length);
    if (newRecords.length > 0) {
      console.log('🔍 新记录示例:', newRecords[0]);
    }
    
    // 不再进行数据过滤，因为每个上传入口都有自己独立的数据库
    let filteredNewRecords = newRecords;
    console.log(`项目 ${currentProjectId}：直接使用所有数据，记录数: ${filteredNewRecords.length}`);
    
    // 先计算合并后的数据
    const mergedRecords = (() => {
      console.log('📝 当前记录数量:', rawRecords.length);
      const existingMap = new Map<string, RawRecord>();
      
      // 处理现有记录，创建更精确的去重键
      rawRecords.forEach(r => {
        const record = r as any;
        // 为现有记录添加项目ID标记，确保数据归属明确
        if (!record.project_id) {
          record.project_id = currentProjectId;
          console.log('🏷️ 为现有记录添加项目ID标记:', { project_id: currentProjectId, shopName: record.shopName, period: record.period });
        }
        // 确保sheetType字段存在
        record.sheetType = record.sheetType || 'unknown';
        // 创建唯一键，确保不同店铺的数据不会被错误覆盖
        // 使用 shopName-period-platform-sheetType 作为唯一键
        // 这样可以确保不同店铺的数据不会因为相同的周期而被覆盖
        const key = `${record.shopName?.trim() || 'unknown'}-${record.period?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${record.sheetType?.trim() || 'unknown'}`;
        existingMap.set(key, record);
      });
      
      // 处理新记录，使用同样的键进行去重，并添加项目ID
      filteredNewRecords.forEach(r => {
        const record = r as any;
        // 添加项目ID标记，确保数据来源可追溯
        record.project_id = currentProjectId;
        // 确保sheetType字段存在
        record.sheetType = record.sheetType || 'unknown';
        // 创建唯一键，确保不同店铺的数据不会被错误覆盖
        const key = `${record.shopName?.trim() || 'unknown'}-${record.period?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${record.sheetType?.trim() || 'unknown'}`;
        
        // 检查是否已经存在相同的记录
        if (existingMap.has(key)) {
          console.log('⚠️ 发现重复记录，将被新记录覆盖:', key);
        }
        
        existingMap.set(key, record);
      });
      
      const result = Array.from(existingMap.values());
      console.log('🔄 合并后记录数量:', result.length);
      // 打印店铺数量和列表
      const shops = [...new Set(result.map(r => (r as any).shopName))];
      console.log('🏪 合并后店铺数量:', shops.length);
      console.log('🏪 合并后店铺列表:', shops);
      return result;
    })();
    
    // 更新状态
    setRawRecords(mergedRecords);

    if (filteredNewRecords.length > 0) {
      const latestRecord = filteredNewRecords[filteredNewRecords.length - 1];
      const latestPeriod = normalizePeriod(latestRecord.period || latestRecord.date || '');
      console.log('📅 设置筛选周期为:', latestPeriod);
      setFilterPeriod(latestPeriod);
      // 同时设置成本与返利页面的周期，确保数据一致
      setCostManagerPeriod(latestPeriod);
    }
    
    // 切换到利润表格视图
    setActiveView('profit-table');
    
    // 立即保存到LocalStorage，确保数据不丢失
    const rawRecordsKey = `rawRecords_${currentProjectId}`;
    localStorage.setItem(rawRecordsKey, JSON.stringify(mergedRecords));
    console.log(`💾 立即保存数据到LocalStorage: ${rawRecordsKey}, 记录数量: ${mergedRecords.length}`);
    
    // 立即同步数据到Supabase，不使用setTimeout
    console.log('📤 立即同步数据到Supabase...');
    syncData();
  };

  return (
    <Layout 
      activeView={activeView} 
      setActiveView={setActiveView}
      currentProjectId={currentProjectId}
      onProjectChange={setCurrentProjectId}
    >
      <>
        {activeView === 'dashboard' && <ProfitDashboard data={profitRecords} periods={periods} currentProjectId={currentProjectId} onPeriodChange={setFilterPeriod} />}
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
    {activeView === 'import' && <DataUpload onDataSync={handleDataSync} existingPeriods={periods} currentProjectId="yiya_shop" />}
    {activeView === 'future-queen-import' && (
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-soft-xl">
        <h2 className="text-2xl font-bold text-slate-900 mb-4">未来女王项目数据上传</h2>
        <p className="text-slate-500 mb-8">专为未来女王项目设计的数据上传入口，支持上传店铺数据、推广数据和每日系统毛利数据</p>
        <DataUpload onDataSync={handleDataSync} existingPeriods={periods} currentProjectId="future_queen" />
      </div>
    )}
    {activeView === 'costs' && (
      <CostManager 
        rawRecords={rawRecords}
        periods={periods}
        platforms={platformsWithData}
        entries={financialEntries}
        selectedPeriod={costManagerPeriod}
        currentProjectId={currentProjectId}
        onPeriodChange={(period) => {
          setCostManagerPeriod(period);
          setFilterPeriod(period);
        }}
        onUpdate={handleFinancialUpdate}
        onSave={syncData}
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
                  <th className="px-6 py-5 text-center">推广费用占比</th>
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
                  <tr><td colSpan={11} className="px-8 py-32 text-center text-slate-400 font-bold italic text-sm">暂无该周期的数据记录</td></tr>
                ) : groupedData.map((group) => (
                  <React.Fragment key={group.platform}>
                    <tr className="bg-slate-900 text-white">
                      <td className="px-8 py-3.5 text-[11px] font-black uppercase tracking-widest sticky left-0 bg-slate-900 z-10 border-r border-slate-800">
                        {group.platform}
                      </td>
                      <td className="px-6 py-3.5 text-right text-xs font-black">¥{group.revenue.toLocaleString()}</td>
                      <td className="px-6 py-3.5 text-right text-xs font-bold text-rose-400">¥{group.adSpend.toLocaleString()}</td>
                      <td className="px-6 py-3.5 text-center text-xs font-bold text-rose-300">{(group.adSpend/group.revenue*100 || 0).toFixed(1)}%</td>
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
                      <td className="px-6 py-5 text-center">
                         <span className={`px-3 py-1 rounded-lg text-[10px] font-black bg-rose-50 text-rose-700`}>
                           {shop.expenseRatio.toFixed(1)}%
                         </span>
                      </td>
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
           
           <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest mb-4">数据同步</h4>
           <div className="space-y-4 mb-6">
             <div className="flex items-center justify-between">
               <span className="text-xs text-slate-400">同步状态</span>
               <span className={`text-xs font-bold ${syncStatus === '同步成功' ? 'text-emerald-600' : syncStatus === '同步中...' ? 'text-amber-600' : 'text-slate-600'}`}>
                 {syncStatus}
               </span>
             </div>
             <div className="flex items-center justify-between">
               <span className="text-xs text-slate-400">最后同步时间</span>
               <span className="text-xs text-slate-600">{lastSyncTime || '未同步'}</span>
             </div>
             <div className="flex items-center justify-between">
               <span className="text-xs text-slate-400">本地数据</span>
               <span className="text-xs text-slate-600">{rawRecords.length} 条记录</span>
             </div>
             <button 
              onClick={syncData}
              disabled={isSyncing}
              className={`w-full px-8 py-4 text-[11px] font-black rounded-2xl transition-all flex items-center justify-center shadow-sm ${isSyncing ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
            >
              {isSyncing ? '同步中...' : '手动同步数据到线上'}
            </button>
            <button 
              onClick={() => loadDataFromSupabase(currentProjectId)}
              className="w-full px-8 py-4 bg-blue-50 text-blue-600 text-[11px] font-black rounded-2xl border border-blue-100 hover:bg-blue-100 transition-all flex items-center justify-center shadow-sm"
            >
              从线上加载数据
            </button>
            <div className="flex items-center justify-between mt-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
              <span className="text-xs text-amber-700 font-black">禁用Supabase同步</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={localStorage.getItem('supabaseSyncDisabled') === 'true'}
                  onChange={(e) => {
                    localStorage.setItem('supabaseSyncDisabled', e.target.checked.toString());
                    window.location.reload();
                  }}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
              </label>
            </div>
           </div>
           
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
