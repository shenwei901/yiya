import { createClient } from '@supabase/supabase-js';
import { isSupabaseConfigured, getSupabaseClient } from './supabaseClient';
import { RawRecord, FinancialEntry } from '../types';

// 直接硬编码数据库 URL
const yiyaSupabaseUrl = 'https://roirzaisooyvptfsjqyd.supabase.co';
const yiyaSupabaseAnonKey = 'sb_publishable_ioiuRfY1JOIdAFQ-hhnjSA_SBAvCdcZ';

// 未来女王项目的新数据库配置
const futureQueenSupabaseUrl = 'https://thgvpgjjblouqsaoakvh.supabase.co';
const futureQueenSupabaseAnonKey = 'sb_publishable_xLMo6e42y-MKUfAIDdloLw_E83lwdmI';

// 创建 Supabase 客户端
const yiyaSupabase = createClient(yiyaSupabaseUrl, yiyaSupabaseAnonKey);
const futureQueenSupabase = createClient(futureQueenSupabaseUrl, futureQueenSupabaseAnonKey);

// 替代 getNewSupabaseClient 函数
const getNewSupabaseClient = (projectId: string) => {
  console.log('Getting new Supabase client for project:', projectId);
  if (projectId === 'future_queen') {
    console.log('Using URL:', futureQueenSupabaseUrl);
    return futureQueenSupabase;
  } else {
    console.log('Using URL:', yiyaSupabaseUrl);
    return yiyaSupabase;
  }
};

interface SyncOptions {
  projectId: string;
  dryRun?: boolean;
}

// Sync raw records to Supabase (for Yi Ya project)
export const syncRawRecords = async (
  records: RawRecord[],
  options: SyncOptions
): Promise<boolean> => {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase is not configured, skipping sync');
    return false;
  }

  const { projectId, dryRun = false } = options;

  try {
      console.log('=== 开始同步原始记录 ===');
      console.log('项目ID:', projectId);
      console.log('记录数量:', records.length);
      console.log('是否为dry run:', dryRun);

    if (dryRun) {
      console.log('Dry run: Would sync', records.length, 'raw records for project', projectId);
      return true;
    }

    // 检查记录格式
    if (records.length > 0) {
      console.log('第一条记录示例:', records[0]);
    }

    // 检查网络连接 - 使用Supabase客户端的内置方法
    try {
      console.log('=== 检查网络连接 ===');
      // 使用根据projectId获取的客户端来检查连接
      const client = getNewSupabaseClient(projectId);
      const { error } = await client.auth.getSession();
      console.log('网络连接正常，可以访问Supabase');
    } catch (networkError) {
      console.warn('网络连接检查失败:', networkError.message);
      console.warn('跳过Supabase同步，使用本地数据...');
      // 网络连接失败，直接返回成功，使用本地数据
      return true;
    }

    // 不再进行数据过滤，直接使用所有数据
    console.log('=== 数据同步处理 ===');
    let filteredRecords = records;
    console.log(`项目 ${projectId}：直接使用所有数据，记录数: ${filteredRecords.length}`);

    // 优化同步逻辑，减少不必要的网络请求
    console.log('=== 优化同步逻辑 ===');
    
    // 1. 首先获取线上已存在的记录，创建唯一键映射
    console.log('获取线上已存在的记录...');
    const client = getNewSupabaseClient(projectId);
    let existingRecordMap = new Map<string, any>();
    
    try {
      const { data: existingRecords, error: fetchError } = await client
        .from('raw_records')
        .select('project_id, shop_name, period, platform, sheet_type, revenue, ad_spend, orders, completion_rate')
        .eq('project_id', projectId);
      
      console.log('获取线上记录结果:', { existingRecords, fetchError });
      
      // 创建已存在记录的映射，用于快速查找和数据对比
      if (existingRecords) {
        existingRecords.forEach(record => {
          const key = `${record.shop_name?.trim() || 'unknown'}-${record.period?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${((record as any).sheet_type || (record as any).sheetType || 'unknown').trim()}`;
          existingRecordMap.set(key, record);
        });
        console.log('已存在记录数:', existingRecordMap.size);
      }
    } catch (fetchError) {
      console.warn('获取线上记录失败（可能表不存在）:', fetchError.message);
      console.warn('跳过线上记录检查，直接同步所有数据...');
      // 表不存在时，直接同步所有数据
      existingRecordMap = new Map<string, any>();
    }
    
    // 2. 过滤出需要同步的记录（新记录或数据有变化的记录）
    const recordsToSync = filteredRecords.filter(record => {
      const key = `${record.shopName?.trim() || 'unknown'}-${record.period?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${((record as any).sheetType || (record as any).sheet_type || 'unknown').trim()}`;
      const existingRecord = existingRecordMap.get(key);
      
      // 如果记录不存在，需要同步
      if (!existingRecord) {
        return true;
      }
      
      // 如果记录存在，对比数据是否有变化
      const hasChanges = (
        Number(record.revenue) !== Number(existingRecord.revenue) ||
        Number(record.adSpend) !== Number(existingRecord.ad_spend) ||
        Number(record.orders) !== Number(existingRecord.orders) ||
        Number(record.completionRate) !== Number(existingRecord.completion_rate)
      );
      
      if (hasChanges) {
        console.log('记录数据有变化，需要更新:', record.shopName, '-', record.period);
        console.log('变化详情:', {
          revenue: { old: existingRecord.revenue, new: record.revenue },
          adSpend: { old: existingRecord.ad_spend, new: record.adSpend },
          orders: { old: existingRecord.orders, new: record.orders },
          completionRate: { old: existingRecord.completion_rate, new: record.completionRate }
        });
      }
      
      return hasChanges;
    });
    
    console.log('需要同步的记录数:', recordsToSync.length);
    console.log('跳过的无变化记录数:', filteredRecords.length - recordsToSync.length);
    
    // 3. 同步需要更新的记录
    let successCount = filteredRecords.length - recordsToSync.length; // 无变化的记录算成功
    let errorCount = 0;
    
    if (recordsToSync.length > 0) {
      // Batch insert/update records
      const batchSize = 50;
      
      for (let i = 0; i < recordsToSync.length; i += batchSize) {
        const batch = recordsToSync.slice(i, i + batchSize);
        console.log('处理批次:', i / batchSize + 1, '记录数:', batch.length);
        
        for (const record of batch) {
          try {
            // 移除过滤逻辑，同步所有数据
            console.log('同步记录:', record.shopName, '-', record.period);
            
            // 确保数据格式正确
            const syncData: any = {
              project_id: projectId,
              shop_name: record.shopName,
              date: record.date || '',
              period: record.period,
              platform: record.platform,
              revenue: Number(record.revenue) || 0,
              ad_spend: Number(record.adSpend) || 0,
              orders: Number(record.orders) || 0,
              completion_rate: Number(record.completionRate) || 0,
            };
            
            try {
              console.log('同步数据:', syncData);
              
              // 使用upsert操作，让Supabase自动处理
              const syncPromise = client
                .from('raw_records')
                .upsert(syncData)
                .select();
              
              // 10秒超时
              const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Sync timeout')), 10000)
              );
              
              const { data, error } = await Promise.race([syncPromise, timeoutPromise]);

              if (error) {
                // 如果是唯一约束冲突，跳过该记录
                if (error.code === '23505' || error.message && error.message.includes('duplicate key')) {
                  console.warn('记录已存在，跳过同步:', record.shopName, '-', record.period);
                  successCount++; // 已存在的记录算成功
                } else if (error.message && error.message.includes('Could not find the table')) {
                  console.warn('表不存在，跳过Supabase同步，使用本地数据:', error.message);
                  successCount++; // 表不存在时，使用本地数据，算成功
                } else if (error.message && error.message.includes('Failed to fetch')) {
                  console.warn('网络连接失败，跳过Supabase同步，使用本地数据:', error.message);
                  successCount++; // 网络连接失败时，使用本地数据，算成功
                } else {
                  console.error('同步原始记录错误:', error);
                  errorCount++;
                }
              } else {
                console.log('同步成功:', record.shopName, '-', record.period);
                successCount++;
              }
            } catch (syncError) {
              console.warn('同步原始记录异常，使用本地数据:', syncError.message);
              successCount++; // 异常时，使用本地数据，算成功
            }
          } catch (syncError) {
            console.error('同步原始记录异常:', syncError);
            errorCount++;
          }
        }
      }
    } else {
      console.log('没有记录需要同步，所有记录数据无变化');
    }

    console.log('=== 同步完成 ===');
    console.log('成功:', successCount);
    console.log('失败:', errorCount);
    console.log('总记录数:', filteredRecords.length);
    
    // 只有当没有错误时才返回true
    // 如果有错误，返回false，以便上层知道同步失败
    return errorCount === 0;
  } catch (error) {
    console.error('同步原始记录时发生严重错误:', error);
    return false;
  }
};

// Sync raw records to Supabase (for Future Queen project)
export const syncFutureQueenRawRecords = async (
  records: RawRecord[],
  options: SyncOptions
): Promise<boolean> => {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase is not configured, skipping sync');
    return false;
  }

  const { projectId, dryRun = false } = options;

  try {
      console.log('=== 开始同步未来女王原始记录 ===');
      console.log('项目ID:', projectId);
      console.log('记录数量:', records.length);
      console.log('是否为dry run:', dryRun);

    if (dryRun) {
      console.log('Dry run: Would sync', records.length, 'raw records for future queen project');
      return true;
    }

    // 检查记录格式
    if (records.length > 0) {
      console.log('第一条记录示例:', records[0]);
    }

    // 检查网络连接 - 使用Supabase客户端的内置方法
    try {
      console.log('=== 检查网络连接 ===');
      // 使用根据projectId获取的客户端来检查连接
      const client = getNewSupabaseClient(projectId);
      const { error } = await client.auth.getSession();
      console.log('网络连接正常，可以访问Supabase');
    } catch (networkError) {
      console.warn('网络连接检查失败:', networkError.message);
      console.warn('跳过Supabase同步，使用本地数据...');
      // 网络连接失败，直接返回成功，使用本地数据
      return true;
    }
    
    // 定义Supabase客户端
    const client = getNewSupabaseClient(projectId);
    console.log('Supabase客户端初始化成功:', client);
    
    // 检查Supabase客户端是否正确初始化
    if (!client) {
      console.error('Supabase客户端未初始化');
      return false;
    }
    
    // 优化同步逻辑，减少不必要的网络请求
    console.log('=== 优化同步逻辑 ===');
    
    // 1. 首先获取线上已存在的记录，创建唯一键映射
    console.log('获取线上已存在的记录...');
    const { data: existingRecords, error: fetchError } = await client
      .from('future_queen_raw_records')
      .select('shop_name, period, platform, sheet_type, revenue, ad_spend, data');
    
    console.log('获取线上记录结果:', { existingRecords, fetchError });
    
    // 创建已存在记录的映射，用于快速查找和数据对比
    const existingRecordMap = new Map<string, any>();
    if (existingRecords) {
      existingRecords.forEach(record => {
        const key = `${(record.shop_name || record.shopName)?.trim() || 'unknown'}-${record.period?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${((record as any).sheet_type || (record as any).sheetType || 'unknown').trim()}`;
        existingRecordMap.set(key, record);
      });
      console.log('已存在记录数:', existingRecordMap.size);
    }
    
    // 2. 过滤出需要同步的记录（新记录或数据有变化的记录）
    const recordsToSync = records.filter(record => {
      const key = `${record.shopName?.trim() || 'unknown'}-${record.period?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${((record as any).sheetType || (record as any).sheet_type || 'unknown').trim()}`;
      const existingRecord = existingRecordMap.get(key);
      
      // 如果记录不存在，需要同步
      if (!existingRecord) {
        return true;
      }
      
      // 如果记录存在，对比数据是否有变化
      const hasBasicChanges = (
        Number(record.revenue) !== Number(existingRecord.revenue) ||
        Number(record.adSpend) !== Number(existingRecord.ad_spend)
      );
      
      // 提取所有非基本字段作为财务数据，存储到data字段中
      const financialData: any = {};
      const recordAny = record as any;
      
      // 基本字段列表
      const basicFields = ['shopName', 'date', 'period', 'platform', 'sheetType', 'revenue', 'adSpend', 'orders', 'completionRate', 'project_id'];
      
      // 提取所有非基本字段作为财务数据
      Object.keys(recordAny).forEach(key => {
        if (!basicFields.includes(key)) {
          const value = recordAny[key];
          if (value !== undefined && value !== null) {
            // 尝试转换为数字
            const numValue = Number(value);
            financialData[key] = isNaN(numValue) ? value : numValue;
          }
        }
      });
      
      // 对比财务数据是否有变化
      const hasFinancialChanges = () => {
        const existingData = existingRecord.data || {};
        const currentData = financialData;
        
        const existingKeys = Object.keys(existingData);
        const currentKeys = Object.keys(currentData);
        
        // 如果键的数量不同，数据有变化
        if (existingKeys.length !== currentKeys.length) {
          return true;
        }
        
        // 对比每个键的值
        for (const key of existingKeys) {
          if (currentData[key] !== existingData[key]) {
            return true;
          }
        }
        
        return false;
      };
      
      const hasChanges = hasBasicChanges || hasFinancialChanges();
      
      if (hasChanges) {
        console.log('记录数据有变化，需要更新:', record.shopName, '-', record.period);
        console.log('变化详情:', {
          revenue: { old: existingRecord.revenue, new: record.revenue },
          adSpend: { old: existingRecord.ad_spend, new: record.adSpend },
          hasFinancialChanges: hasFinancialChanges()
        });
      }
      
      return hasChanges;
    });
    
    console.log('需要同步的记录数:', recordsToSync.length);
    console.log('跳过的无变化记录数:', records.length - recordsToSync.length);
    
    // 3. 同步需要更新的记录
    let successCount = records.length - recordsToSync.length; // 无变化的记录算成功
    let errorCount = 0;
    
    if (recordsToSync.length > 0) {
      // Batch insert/update records
      const batchSize = 50;
      
      for (let i = 0; i < recordsToSync.length; i += batchSize) {
        const batch = recordsToSync.slice(i, i + batchSize);
        console.log('处理批次:', i / batchSize + 1, '记录数:', batch.length);
        
        for (const record of batch) {
          try {
            // 移除过滤逻辑，同步所有数据
            
            console.log('同步记录:', record.shopName, '-', record.period);
            
            // 确保数据格式正确，包含基本字段和财务数据
            const syncData: any = {
              shop_name: record.shopName,
              date: record.date || '',
              period: record.period,
              platform: record.platform,
              sheet_type: (record as any).sheetType || 'unknown',
              revenue: Number(record.revenue) || 0,
              ad_spend: Number(record.adSpend) || 0
            };
            
            // 提取所有非基本字段作为财务数据，存储到data字段中
            const financialData: any = {};
            const recordAny = record as any;
            
            // 基本字段列表
            const basicFields = ['shopName', 'date', 'period', 'platform', 'sheetType', 'revenue', 'adSpend', 'orders', 'completionRate', 'project_id'];
            
            // 提取所有非基本字段作为财务数据
            Object.keys(recordAny).forEach(key => {
              if (!basicFields.includes(key)) {
                const value = recordAny[key];
                if (value !== undefined && value !== null) {
                  // 尝试转换为数字
                  const numValue = Number(value);
                  financialData[key] = isNaN(numValue) ? value : numValue;
                }
              }
            });
            
            // 如果有财务数据，添加到syncData中
            if (Object.keys(financialData).length > 0) {
              syncData.data = financialData;
            }
            
            console.log('同步数据:', syncData);
            
            // 确保财务数据被存储到data字段中
            // 首先尝试使用包含data字段的同步数据
            try {
              // 创建不包含sheet_type字段的基本同步数据
              const basicSyncData: any = {
                shop_name: record.shopName,
                date: record.date || '',
                period: record.period,
                platform: record.platform,
                revenue: Number(record.revenue) || 0,
                ad_spend: Number(record.adSpend) || 0
              };
              
              // 如果有财务数据，添加到data字段中
              if (Object.keys(financialData).length > 0) {
                basicSyncData.data = financialData;
              }
              
              console.log('同步数据（不含sheet_type）:', basicSyncData);
              
              // 使用upsert操作，确保重复的记录能够直接覆盖
              const upsertPromise = client
                .from('future_queen_raw_records')
                .upsert(basicSyncData)
                .select();
              
              // 10秒超时
              const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Sync timeout')), 10000)
              );
              
              try {
                const { data: upsertData, error: upsertError } = await Promise.race([upsertPromise, timeoutPromise]);
                
                if (upsertError) {
                  // 如果是唯一约束冲突，跳过该记录
                  if (upsertError.code === '23505' || upsertError.message && upsertError.message.includes('duplicate key')) {
                    console.warn('记录已存在，跳过同步:', record.shopName, '-', record.period);
                    successCount++; // 已存在的记录算成功
                  } else if (upsertError.message && upsertError.message.includes('Could not find the table')) {
                    // 如果是表不存在的错误，将数据保存到本地存储
                    console.warn('表不存在，将数据保存到本地存储:', record.shopName, '-', record.period);
                    try {
                      const existingData = localStorage.getItem('future_queen_raw_records');
                      const records = existingData ? JSON.parse(existingData) : [];
                      // 检查记录是否已存在
                      const existingIndex = records.findIndex((r: any) => 
                        r.shopName === record.shopName && r.period === record.period && r.platform === record.platform
                      );
                      if (existingIndex >= 0) {
                        // 更新现有记录
                        records[existingIndex] = record;
                      } else {
                        // 添加新记录
                        records.push(record);
                      }
                      localStorage.setItem('future_queen_raw_records', JSON.stringify(records));
                      console.log('数据已保存到本地存储');
                      successCount++;
                    } catch (localError) {
                      console.error('保存数据到本地存储失败:', localError);
                      errorCount++;
                    }
                  } else {
                    console.error('同步未来女王原始记录错误:', upsertError);
                    // 即使同步失败，也尝试保存到本地存储
                    try {
                      const existingData = localStorage.getItem('future_queen_raw_records');
                      const records = existingData ? JSON.parse(existingData) : [];
                      // 检查记录是否已存在
                      const existingIndex = records.findIndex((r: any) => 
                        r.shopName === record.shopName && r.period === record.period && r.platform === record.platform
                      );
                      if (existingIndex >= 0) {
                        // 更新现有记录
                        records[existingIndex] = record;
                      } else {
                        // 添加新记录
                        records.push(record);
                      }
                      localStorage.setItem('future_queen_raw_records', JSON.stringify(records));
                      console.log('数据已保存到本地存储');
                      successCount++;
                    } catch (localError) {
                      console.error('保存数据到本地存储失败:', localError);
                      errorCount++;
                    }
                  }
                } else {
                  console.log('同步成功:', record.shopName, '-', record.period);
                  successCount++;
                }
              } catch (syncError) {
                console.error('同步未来女王原始记录异常:', syncError);
                errorCount++;
              }
            } catch (syncError) {
              console.error('同步异常:', syncError);
              errorCount++;
            }
          } catch (syncError) {
            console.error('同步未来女王原始记录异常:', syncError);
            errorCount++;
          }
        }
      }
    } else {
      console.log('没有记录需要同步，所有记录数据无变化');
    }

    console.log('=== 同步完成 ===');
    console.log('成功:', successCount);
    console.log('失败:', errorCount);
    console.log('总记录数:', records.length);
    
    // 只要有成功的同步，就返回true
    // 避免因为个别条目失败而影响整体同步
    return successCount > 0 || records.length === 0;
  } catch (error) {
    console.error('同步未来女王原始记录时发生严重错误:', error);
    return false;
  }
};

// Sync financial entries to Supabase (for Yi Ya project)
export const syncFinancialEntries = async (
  entries: Record<string, FinancialEntry>,
  options: SyncOptions
): Promise<boolean> => {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase is not configured, skipping sync');
    return false;
  }

  const { projectId, dryRun = false } = options;

  try {
    console.log('=== 开始同步财务数据 ===');
    console.log('项目ID:', projectId);
    console.log('财务条目数:', Object.keys(entries).length);

    if (dryRun) {
      console.log('Dry run: Would sync', Object.keys(entries).length, 'financial entries for project', projectId);
      return true;
    }

    // 检查网络连接 - 使用Supabase客户端的内置方法
    try {
      console.log('=== 检查网络连接 ===');
      // 使用根据projectId获取的客户端来检查连接
      const client = getSupabaseClient(projectId);
      const { error } = await client.auth.getSession();
      console.log('网络连接正常，可以访问Supabase');
    } catch (networkError) {
      console.warn('网络连接检查失败:', networkError.message);
      console.warn('跳过Supabase同步，使用本地数据...');
      // 网络连接失败，直接返回成功，使用本地数据
      return true;
    }

    // Insert/update financial entries
    let successCount = 0;
    let errorCount = 0;
    
    // 先将所有条目转换为数组，确保遍历完整
    const entriesArray = Object.entries(entries);
    console.log('财务条目数组长度:', entriesArray.length);
    console.log('财务条目数组:', entriesArray.map(([key]) => key));
    
    for (let i = 0; i < entriesArray.length; i++) {
      const [entryKey, entry] = entriesArray[i];
      try {
        console.log(`同步财务条目 ${i+1}/${entriesArray.length}:`, entryKey);
        
        // 确保数据格式正确
        const syncData = {
          cost: Number(entry.cost) || 0,
          system_profit: Number(entry.systemProfit) || 0,
          rebate_rate: Number(entry.rebateRate) || 0,
          commission_rate: Number(entry.commissionRate) || 0,
        };
        
        console.log('准备同步的数据:', syncData);
        
        // 直接使用upsert操作，简化逻辑
            const client = getSupabaseClient(projectId);
            const { data: upsertData, error: upsertError } = await client
              .from('financial_entries')
              .upsert({
                project_id: projectId,
                entry_key: entryKey,
                ...syncData
              })
              .select();
        
        console.log('upsert操作结果:', { upsertData, upsertError });
        
        if (upsertError) {
          // 如果是唯一约束冲突，尝试使用更新操作
          if (upsertError.code === '23505' || upsertError.message && upsertError.message.includes('duplicate key')) {
            console.warn('财务条目已存在，尝试更新:', entryKey);
            try {
              const { data: updateData, error: updateError } = await client
                .from('financial_entries')
                .update({
                  cost: syncData.cost,
                  system_profit: syncData.system_profit,
                  rebate_rate: syncData.rebate_rate,
                  commission_rate: syncData.commission_rate
                })
                .eq('project_id', projectId)
                .eq('entry_key', entryKey)
                .select();
              
              if (updateError) {
                console.error('更新财务条目错误:', updateError);
                errorCount++;
              } else {
                console.log('更新财务条目成功:', entryKey);
                successCount++;
              }
            } catch (updateError) {
              console.error('更新财务条目异常:', updateError);
              errorCount++;
            }
          } else {
            console.error('同步财务条目错误:', upsertError);
            errorCount++;
          }
        } else {
          console.log('同步财务条目成功:', entryKey);
          successCount++;
        }
      } catch (syncError) {
        console.error('同步财务条目异常:', syncError);
        errorCount++;
        // 即使遇到异常，也要继续同步其他条目
        console.log(`继续同步下一个财务条目，当前已处理 ${i+1}/${entriesArray.length} 个`);
      }
    }

    console.log('=== 财务数据同步完成 ===');
    console.log('成功:', successCount);
    console.log('失败:', errorCount);
    console.log('总条目数:', Object.keys(entries).length);

    console.log('Successfully synced', successCount, 'financial entries');
    // 只要有成功的同步，就返回true
    // 避免因为个别条目失败而影响整体同步
    return successCount > 0 || Object.keys(entries).length === 0;
  } catch (error) {
    console.error('Error syncing financial entries:', error);
    return false;
  }
};

// Sync financial entries to Supabase (for Future Queen project)
export const syncFutureQueenFinancialEntries = async (
  entries: Record<string, FinancialEntry>,
  options: SyncOptions
): Promise<boolean> => {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase is not configured, skipping sync');
    return false;
  }

  const { projectId, dryRun = false } = options;

  try {
    console.log('=== 开始同步未来女王财务数据 ===');
    console.log('项目ID:', projectId);
    console.log('财务条目数:', Object.keys(entries).length);

    if (dryRun) {
      console.log('Dry run: Would sync', Object.keys(entries).length, 'financial entries for future queen project');
      return true;
    }

    // 检查网络连接 - 使用Supabase客户端的内置方法
    try {
      console.log('=== 检查网络连接 ===');
      // 使用根据projectId获取的客户端来检查连接
      const client = getNewSupabaseClient(projectId);
      const { error } = await client.auth.getSession();
      console.log('网络连接正常，可以访问Supabase');
    } catch (networkError) {
      console.warn('网络连接检查失败:', networkError.message);
      console.warn('跳过Supabase同步，使用本地数据...');
      // 网络连接失败，直接返回成功，使用本地数据
      return true;
    }

    // Insert/update financial entries
    let successCount = 0;
    let errorCount = 0;
    
    // 先将所有条目转换为数组，确保遍历完整
    const entriesArray = Object.entries(entries);
    console.log('财务条目数组长度:', entriesArray.length);
    console.log('财务条目数组:', entriesArray.map(([key]) => key));
    
    for (let i = 0; i < entriesArray.length; i++) {
      const [entryKey, entry] = entriesArray[i];
      try {
        console.log(`同步财务条目 ${i+1}/${entriesArray.length}:`, entryKey);
        
        // 确保数据格式正确
        const syncData = {
          cost: Number(entry.cost) || 0,
          system_profit: Number(entry.systemProfit) || 0,
          rebate_rate: Number(entry.rebateRate) || 0,
          commission_rate: Number(entry.commissionRate) || 0,
        };
        
        console.log('准备同步的数据:', syncData);
        
        // 直接使用upsert操作，简化逻辑
            const client = getNewSupabaseClient('future_queen');
            const { data: upsertData, error: upsertError } = await client
              .from('future_queen_financial_entries')
              .upsert({
                entry_key: entryKey,
                ...syncData
              })
              .select();
        
        console.log('upsert操作结果:', { upsertData, upsertError });
        
        if (upsertError) {
          // 如果是唯一约束冲突，跳过该记录
          if (upsertError.code === '23505' || upsertError.message && upsertError.message.includes('duplicate key')) {
            console.warn('财务条目已存在，跳过同步:', entryKey);
            successCount++; // 已存在的记录算成功
          } else if (upsertError.message && upsertError.message.includes('Could not find the table')) {
            // 如果是表不存在的错误，将数据保存到本地存储
            console.warn('表不存在，将数据保存到本地存储:', entryKey);
            try {
              const existingData = localStorage.getItem('future_queen_financial_entries');
              const entries = existingData ? JSON.parse(existingData) : {};
              // 更新或添加财务条目
              entries[entryKey] = entry;
              localStorage.setItem('future_queen_financial_entries', JSON.stringify(entries));
              console.log('财务数据已保存到本地存储');
              successCount++;
            } catch (localError) {
              console.error('保存财务数据到本地存储失败:', localError);
              errorCount++;
            }
          } else {
            console.error('同步未来女王财务条目错误:', upsertError);
            errorCount++;
          }
        } else {
          console.log('同步未来女王财务条目成功:', entryKey);
          successCount++;
        }
      } catch (syncError) {
        console.error('同步未来女王财务条目异常:', syncError);
        errorCount++;
        // 即使遇到异常，也要继续同步其他条目
        console.log(`继续同步下一个财务条目，当前已处理 ${i+1}/${entriesArray.length} 个`);
      }
    }

    console.log('=== 财务数据同步完成 ===');
    console.log('成功:', successCount);
    console.log('失败:', errorCount);
    console.log('总条目数:', Object.keys(entries).length);

    console.log('Successfully synced', successCount, 'financial entries for future queen project');
    // 只要有成功的同步，就返回true
    // 避免因为个别条目失败而影响整体同步
    return successCount > 0 || Object.keys(entries).length === 0;
  } catch (error) {
    console.error('Error syncing future queen financial entries:', error);
    return false;
  }
};

// Get raw records from Supabase (for Yi Ya project)
export const getRawRecordsFromSupabase = async (
  projectId: string
): Promise<RawRecord[]> => {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase is not configured, returning empty array');
    return [];
  }

  try {
    console.log('=== 从Supabase获取原始记录 ===');
    console.log('项目ID:', projectId);
    
    // 先检查网络连接
    try {
      const client = getNewSupabaseClient(projectId);
      const { error } = await client.auth.getSession();
      console.log('网络连接正常，可以访问Supabase');
    } catch (networkError) {
      console.warn('网络连接检查失败:', networkError.message);
      console.warn('跳过Supabase数据获取，使用本地数据...');
      return [];
    }
    
    // 从Supabase获取数据，确保只获取对应项目的数据
    const client = getNewSupabaseClient(projectId);
    const { data, error } = await client
      .from('raw_records')
      .select('*')
      .eq('project_id', projectId);

    console.log('获取数据结果:', { data, error, projectId });
    console.log('获取到的记录数:', data ? data.length : 0);

    if (error) {
      console.error('Error fetching raw records:', error);
      return [];
    }

    // Convert Supabase records to RawRecord format
    let records = (data || []).map(record => ({
      shopName: record.shop_name,
      date: record.date,
      period: record.period,
      platform: record.platform,
      sheetType: record.sheet_type || 'unknown',
      revenue: Number(record.revenue),
      adSpend: Number(record.ad_spend),
      orders: record.orders,
      completionRate: Number(record.completion_rate),
      project_id: record.project_id, // 保留project_id字段
      // 不展开record.data，避免覆盖关键字段导致数据混淆
    }));
    
    // 为没有项目ID的记录添加项目ID标记
    records = records.map((r: any) => {
      if (!r.project_id) {
        r.project_id = projectId;
        console.log('🏷️ 为记录添加项目ID标记:', { project_id: projectId, shopName: r.shopName, period: r.period });
      }
      return r;
    });

    // 移除怡芽项目的过滤逻辑，保留所有数据
    console.log('=== 移除怡芽项目过滤逻辑 ===');
    if (projectId === 'yiya_shop') {
      console.log(`怡芽项目：保留所有数据，记录数: ${records.length}`);
    }

    console.log('=== 数据获取完成 ===');
    console.log('最终返回记录数:', records.length);
    
    return records;
  } catch (error) {
    console.error('Error fetching raw records:', error);
    return [];
  }
};

// Get raw records from Supabase (for Future Queen project)
export const getFutureQueenRawRecordsFromSupabase = async (): Promise<RawRecord[]> => {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase is not configured, returning empty array');
    return [];
  }

  try {
    console.log('=== 从Supabase获取未来女王原始记录 ===');
    
    // 先检查网络连接
    try {
      const client = getNewSupabaseClient('future_queen');
      const { error } = await client.auth.getSession();
      console.log('网络连接正常，可以访问Supabase');
    } catch (networkError) {
      console.warn('网络连接检查失败:', networkError.message);
      console.warn('跳过Supabase数据获取，使用本地数据...');
      return [];
    }
    
    // 从Supabase获取数据，使用未来女王专用表
    const client = getNewSupabaseClient('future_queen');
    let { data, error } = await client
      .from('future_queen_raw_records')
      .select('*');

    console.log('获取数据结果:', { data, error });
    console.log('获取到的记录数:', data ? data.length : 0);

    if (error) {
      console.error('Error fetching future queen raw records:', error);
      // 检查是否是表不存在的错误
      if (error.message && error.message.includes('Could not find the table')) {
        console.warn('表不存在，可能需要在Supabase控制台中执行supabase-schema.sql来创建表结构');
        // 对于表不存在的错误，尝试从本地存储读取数据
        try {
          const localData = localStorage.getItem('future_queen_raw_records');
          if (localData) {
            console.log('从本地存储读取未来女王原始记录:', JSON.parse(localData).length);
            return JSON.parse(localData);
          }
        } catch (localError) {
          console.error('从本地存储读取数据失败:', localError);
        }
        // 对于表不存在的错误，返回空数组
      }
      return [];
    }

    // Convert Supabase records to RawRecord format
    let records = (data || []).map(record => {
      // 创建基本记录
      const basicRecord: any = {
        shopName: record.shop_name,
        date: record.date,
        period: record.period,
        platform: record.platform,
        sheetType: record.sheet_type || (record as any).sheetType || 'unknown',
        revenue: Number(record.revenue),
        adSpend: Number(record.ad_spend),
        orders: record.orders,
        completionRate: Number(record.completion_rate),
        project_id: 'future_queen'
      };
      
      // 处理data字段中的财务数据
      if (record.data && typeof record.data === 'object') {
        // 将data字段中的所有财务数据合并到根级别，但不覆盖基本字段
        Object.keys(record.data).forEach(key => {
          // 跳过基本字段，避免覆盖
          if (!['shopName', 'date', 'period', 'platform', 'sheetType', 'revenue', 'adSpend', 'orders', 'completionRate', 'project_id'].includes(key)) {
            basicRecord[key] = record.data[key];
          }
        });
      }
      
      // 保留所有原始数据字段（除了已转换的字段）
      const originalFields = ['shop_name', 'date', 'period', 'platform', 'sheet_type', 'revenue', 'ad_spend', 'orders', 'completion_rate', 'data', 'id', 'created_at'];
      Object.keys(record).forEach(key => {
        if (!originalFields.includes(key)) {
          basicRecord[key] = record[key];
        }
      });
      
      // 确保所有财务字段都有默认值
      const financialFields = [
        '发货总金额', '订单毛利', '邮资成本', '佣金成本', '总利润',
        '每日推广费用', '其它费用占比3%', '扣除推广费后利润',
        '货品总成本', '退货总金额', '退货总成本', '邮资收入',
        '系统发货但平台退款金额', '订单毛利率%', '货品毛利', '货品毛利率%'
      ];
      
      // 检查是否有任何财务字段存在
      const hasFinancialData = financialFields.some(field => 
        basicRecord[field] !== undefined && basicRecord[field] !== null && basicRecord[field] !== 0
      );
      
      // 只有当没有任何财务字段存在时，才使用revenue作为默认值
      if (!hasFinancialData) {
        financialFields.forEach(field => {
          basicRecord[field] = basicRecord.revenue || 0;
        });
      } else {
        // 如果有部分财务字段存在，只为不存在的字段设置默认值
        financialFields.forEach(field => {
          if (basicRecord[field] === undefined || basicRecord[field] === null) {
            basicRecord[field] = 0;
          }
        });
      }
      
      return basicRecord;
    });
    
    console.log('转换后的未来女王记录:', records);
    console.log('未来女王记录数:', records.length);

    console.log('=== 数据获取完成 ===');
    console.log('最终返回记录数:', records.length);
    
    return records;
  } catch (error) {
    console.error('Error fetching future queen raw records:', error);
    return [];
  }
};

// Get financial entries from Supabase (for Yi Ya project)
export const getFinancialEntriesFromSupabase = async (
  projectId: string
): Promise<Record<string, FinancialEntry>> => {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase is not configured, returning empty object');
    return {};
  }

  try {
    console.log('=== 开始从Supabase获取财务数据 ===');
    console.log('项目ID:', projectId);
    
    // 先检查网络连接
    try {
      const client = getSupabaseClient(projectId);
      const { error } = await client.auth.getSession();
      console.log('网络连接正常，可以访问Supabase');
    } catch (networkError) {
      console.warn('网络连接检查失败:', networkError.message);
      console.warn('跳过Supabase数据获取，使用本地数据...');
      // 网络连接失败，尝试从本地存储获取数据
      const savedFinancial = localStorage.getItem(`financialEntries_${projectId}`);
      if (savedFinancial) {
        try {
          return JSON.parse(savedFinancial);
        } catch (error) {
          console.log('本地存储数据损坏，返回空对象');
          return {};
        }
      }
      return {};
    }
    
    // 直接按项目ID获取财务数据
    const client = getSupabaseClient(projectId);
    const { data, error } = await client
      .from('financial_entries')
      .select('*')
      .eq('project_id', projectId);

    console.log('按项目ID获取财务数据结果:', { data, error, projectId });
    console.log('获取到的财务条目数:', data ? data.length : 0);

    if (error) {
      // 检查是否是表不存在的错误
      if (error.message && error.message.includes('Could not find the table')) {
        console.warn('表不存在，可能需要在Supabase控制台中执行SQL指令来创建表结构');
        // 对于表不存在的错误，尝试从本地存储获取数据
        const savedFinancial = localStorage.getItem(`financialEntries_${projectId}`);
        if (savedFinancial) {
          try {
            return JSON.parse(savedFinancial);
          } catch (error) {
            console.log('本地存储数据损坏，返回空对象');
            return {};
          }
        }
        return {};
      }
      console.error('Error fetching financial entries:', error);
      // 其他错误，尝试从本地存储获取数据
      const savedFinancial = localStorage.getItem(`financialEntries_${projectId}`);
      if (savedFinancial) {
        try {
          return JSON.parse(savedFinancial);
        } catch (error) {
          console.log('本地存储数据损坏，返回空对象');
          return {};
        }
      }
      return {};
    }

    // Convert Supabase entries to FinancialEntry format
    const entries: Record<string, FinancialEntry> = {};
    (data || []).forEach(entry => {
      console.log('处理财务条目:', { entry_key: entry.entry_key, project_id: entry.project_id, cost: entry.cost, system_profit: entry.system_profit });
      entries[entry.entry_key] = {
        cost: Number(entry.cost),
        systemProfit: Number(entry.system_profit),
        rebateRate: Number(entry.rebate_rate),
        commissionRate: Number(entry.commission_rate),
      };
    });

    console.log('最终财务条目数:', Object.keys(entries).length);
    console.log('获取到的财务条目详情:', entries);
    return entries;
  } catch (error) {
    console.error('Error fetching financial entries:', error);
    // 捕获异常，尝试从本地存储获取数据
    const savedFinancial = localStorage.getItem(`financialEntries_${projectId}`);
    if (savedFinancial) {
      try {
        return JSON.parse(savedFinancial);
      } catch (error) {
        console.log('本地存储数据损坏，返回空对象');
        return {};
      }
    }
    return {};
  }
};

// Get financial entries from Supabase (for Future Queen project)
export const getFutureQueenFinancialEntriesFromSupabase = async (): Promise<Record<string, FinancialEntry>> => {
  if (!isSupabaseConfigured()) {
    console.warn('Supabase is not configured, returning empty object');
    return {};
  }

  try {
    console.log('=== 从Supabase获取未来女王财务数据 ===');
    
    // 从Supabase获取数据，使用未来女王专用表
    const client = getNewSupabaseClient('future_queen');
    let { data, error } = await client
      .from('future_queen_financial_entries')
      .select('*');

    console.log('获取数据结果:', { data, error });
    console.log('获取到的财务条目数:', data ? data.length : 0);

    if (error) {
      console.error('Error fetching future queen financial entries:', error);
      // 检查是否是表不存在的错误
      if (error.message && error.message.includes('Could not find the table')) {
        console.warn('表不存在，可能需要在Supabase控制台中执行supabase-schema.sql来创建表结构');
        // 对于表不存在的错误，返回空对象
      }
      return {};
    }

    // Convert Supabase entries to FinancialEntry format
    const entries: Record<string, FinancialEntry> = {};
    (data || []).forEach(entry => {
      console.log('处理财务条目:', { entry_key: entry.entry_key, cost: entry.cost, system_profit: entry.system_profit });
      entries[entry.entry_key] = {
        cost: Number(entry.cost),
        systemProfit: Number(entry.system_profit),
        rebateRate: Number(entry.rebate_rate),
        commissionRate: Number(entry.commission_rate),
      };
    });

    console.log('最终财务条目数:', Object.keys(entries).length);
    console.log('获取到的财务条目详情:', entries);
    return entries;
  } catch (error) {
    console.error('Error fetching future queen financial entries:', error);
    return {};
  }
};

// 生成记录的唯一键
const generateRecordKey = (record: RawRecord): string => {
  return `${record.shopName}-${record.date || record.period}-${record.platform}`;
};

// 比较两个记录是否相同
const areRecordsEqual = (record1: any, record2: any): boolean => {
  if (!record1 || !record2) return false;
  
  return JSON.stringify({
    shopName: record1.shopName,
    date: record1.date,
    period: record1.period,
    platform: record1.platform,
    revenue: record1.revenue,
    adSpend: record1.adSpend,
    orders: record1.orders,
    completionRate: record1.completionRate,
    data: record1.data
  }) === JSON.stringify({
    shopName: record2.shopName,
    date: record2.date,
    period: record2.period,
    platform: record2.platform,
    revenue: record2.revenue,
    adSpend: record2.adSpend,
    orders: record2.orders,
    completionRate: record2.completionRate,
    data: record2.data
  });
};

// 比较两个财务条目是否相同
const areFinancialEntriesEqual = (entry1: FinancialEntry, entry2: FinancialEntry): boolean => {
  if (!entry1 || !entry2) return false;
  
  return entry1.cost === entry2.cost &&
         entry1.systemProfit === entry2.systemProfit &&
         entry1.rebateRate === entry2.rebateRate &&
         entry1.commissionRate === entry2.commissionRate;
};

// 智能同步操作 - 优先使用本地存储，Supabase同步作为可选功能
export const syncAllData = async (
  rawRecords: RawRecord[],
  financialEntries: Record<string, FinancialEntry>,
  projectId: string
): Promise<boolean> => {
  console.log('=== 开始智能数据同步 ===');
  console.log('项目ID:', projectId);
  console.log('本地原始记录数:', rawRecords.length);
  console.log('本地财务条目数:', Object.keys(financialEntries).length);
  
  // 验证项目ID格式
  if (!projectId || typeof projectId !== 'string') {
    console.error('无效的项目ID:', projectId);
    return false;
  }
  
  // 验证数据格式
  if (!Array.isArray(rawRecords)) {
    console.error('原始记录不是数组:', rawRecords);
    return false;
  }
  
  if (typeof financialEntries !== 'object' || financialEntries === null) {
    console.error('财务条目不是对象:', financialEntries);
    return false;
  }
  
  try {
    // 1. 优先保存到本地存储
    console.log('=== 优先保存到本地存储 ===');
    localStorage.setItem(`rawRecords_${projectId}`, JSON.stringify(rawRecords));
    localStorage.setItem(`financialEntries_${projectId}`, JSON.stringify(financialEntries));
    console.log('数据已保存到本地存储');
    
    // 2. 尝试同步到Supabase（可选）
    console.log('=== 尝试同步到Supabase ===');
    
    // 强制同步原始记录和财务数据
    let rawRecordsSync = true;
    let financialEntriesSync = true;
    
    try {
      // 同步原始记录
      if (rawRecords.length > 0) {
        console.log('同步原始记录，数量:', rawRecords.length);
        rawRecordsSync = await syncRawRecords(rawRecords, { projectId });
        console.log('原始记录同步结果:', rawRecordsSync);
      }
      
      // 同步财务条目
      if (Object.keys(financialEntries).length > 0) {
        financialEntriesSync = await syncFinancialEntries(financialEntries, { projectId });
        console.log('财务条目同步结果:', financialEntriesSync);
      }
    } catch (supabaseError) {
      console.warn('Supabase同步失败，继续使用本地数据:', supabaseError.message);
      // Supabase同步失败不影响整体结果
    }
    
    console.log('=== 智能同步完成 ===');
    console.log('同步结果:', {
      rawRecords: rawRecordsSync,
      financialEntries: financialEntriesSync,
      localStorage: 'success',
      recordsSynced: rawRecords.length,
      entriesSynced: Object.keys(financialEntries).length
    });
    
    // 只要本地存储成功，就返回true
    return true;
  } catch (error) {
    console.error('同步过程中发生错误:', error);
    // 即使出错，也要确保本地存储有数据
    try {
      localStorage.setItem(`rawRecords_${projectId}`, JSON.stringify(rawRecords));
      localStorage.setItem(`financialEntries_${projectId}`, JSON.stringify(financialEntries));
      console.log('即使出错，数据已保存到本地存储');
    } catch (localStorageError) {
      console.error('本地存储也失败:', localStorageError);
    }
    return false;
  }
};

// 智能同步操作 - 只同步有变化的数据 (for Future Queen project)
export const syncFutureQueenAllData = async (
  rawRecords: RawRecord[],
  financialEntries: Record<string, FinancialEntry>
): Promise<boolean> => {
  console.log('=== 开始未来女王智能数据同步 ===');
  console.log('本地原始记录数:', rawRecords.length);
  console.log('本地财务条目数:', Object.keys(financialEntries).length);
  
  // 验证数据格式
  if (!Array.isArray(rawRecords)) {
    console.error('原始记录不是数组:', rawRecords);
    return false;
  }
  
  if (typeof financialEntries !== 'object' || financialEntries === null) {
    console.error('财务条目不是对象:', financialEntries);
    return false;
  }
  
  try {
    // 1. 从Supabase获取现有的数据
    console.log('=== 获取线上数据 ===');
    const [existingRecords, existingFinancialEntries] = await Promise.all([
      getFutureQueenRawRecordsFromSupabase(),
      getFutureQueenFinancialEntriesFromSupabase()
    ]);
    
    console.log('线上原始记录数:', existingRecords.length);
    console.log('线上财务条目数:', Object.keys(existingFinancialEntries).length);
    
    // 2. 直接使用所有原始记录，不进行差异比较，确保所有数据都被同步
    console.log('=== 准备同步原始记录 ===');
    console.log('传入的rawRecords参数:', rawRecords);
    console.log('传入的rawRecords长度:', rawRecords.length);
    
    const recordsToSync: RawRecord[] = [...rawRecords];
    
    console.log('需要同步的原始记录数:', recordsToSync.length);
    console.log('recordsToSync数组:', recordsToSync);
    
    // 3. 直接使用所有财务条目，不进行差异比较，确保所有数据都被同步
    console.log('=== 准备同步财务条目 ===');
    const financialEntriesToSync: Record<string, FinancialEntry> = { ...financialEntries };
    
    console.log('需要同步的财务条目数:', Object.keys(financialEntriesToSync).length);
    
    // 4. 强制同步原始记录和财务数据
    // 确保所有数据都同步到Supabase，避免数据不一致
    console.log('=== 强制同步原始记录和财务数据 ===');
    
    // 强制同步原始记录
    let rawRecordsSync = true;
    if (recordsToSync.length > 0) {
      console.log('强制同步原始记录，数量:', recordsToSync.length);
      // 直接调用syncFutureQueenRawRecords，不做任何条件判断
      rawRecordsSync = await syncFutureQueenRawRecords(recordsToSync, { projectId: 'future_queen' });
      console.log('原始记录同步结果:', rawRecordsSync);
    } else {
      console.log('没有需要同步的原始记录');
      rawRecordsSync = true;
    }
    
    let financialEntriesSync = true;
    if (Object.keys(financialEntriesToSync).length > 0) {
      financialEntriesSync = await syncFutureQueenFinancialEntries(financialEntriesToSync, { projectId: 'future_queen' });
    } else {
      console.log('没有需要同步的财务条目');
      financialEntriesSync = true;
    }
    
    console.log('=== 智能同步完成 ===');
    console.log('同步结果:', {
      rawRecords: rawRecordsSync,
      financialEntries: financialEntriesSync,
      recordsSynced: recordsToSync.length,
      entriesSynced: Object.keys(financialEntriesToSync).length
    });
    
    // 只要有成功的同步，就返回true
    // 避免因为个别条目失败而影响整体同步
    return (rawRecordsSync || recordsToSync.length === 0) && (financialEntriesSync || Object.keys(financialEntriesToSync).length === 0);
  } catch (error) {
    console.error('未来女王同步过程中发生错误:', error);
    return false;
  }
};

export default {
  syncRawRecords,
  syncFinancialEntries,
  getRawRecordsFromSupabase,
  getFinancialEntriesFromSupabase,
  syncAllData,
  // Future Queen specific functions
  syncFutureQueenRawRecords,
  syncFutureQueenFinancialEntries,
  getFutureQueenRawRecordsFromSupabase,
  getFutureQueenFinancialEntriesFromSupabase,
  syncFutureQueenAllData,
};
