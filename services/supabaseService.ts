import { getSupabaseClient } from './supabaseClient';
import { RawRecord, FinancialEntry, ViewType } from '../types';

// 原始记录相关操作
export const supabaseRawRecords = {
  // 获取指定项目的所有原始记录
  async getByProject(projectId: string): Promise<RawRecord[]> {
    const client = getSupabaseClient(projectId);
    const { data, error } = await client
      .from('raw_records')
      .select('*')
      .eq('project_id', projectId);

    if (error) {
      console.error('Error fetching raw records:', error);
      return [];
    }

    return data.map(record => ({
      shopName: record.shop_name,
      period: record.period,
      platform: record.platform,
      revenue: Number(record.revenue),
      adSpend: Number(record.ad_spend),
      orders: record.orders || 0,
      completionRate: Number(record.completion_rate) || 0
    }));
  },

  // 批量 upsert 原始记录
  async upsertBatch(records: RawRecord[], projectId: string): Promise<boolean> {
    const client = getSupabaseClient(projectId);
    const formattedRecords = records.map(record => ({
      project_id: projectId,
      shop_name: record.shopName,
      period: record.period,
      platform: record.platform,
      revenue: record.revenue,
      ad_spend: record.adSpend,
      orders: record.orders || 0,
      completion_rate: record.completionRate || 0
    }));

    const { error } = await client
      .from('raw_records')
      .upsert(formattedRecords, {
        onConflict: 'project_id, shop_name, period, platform'
      });

    if (error) {
      console.error('Error upserting raw records:', error);
      return false;
    }

    return true;
  },

  // 删除指定项目的所有原始记录
  async deleteByProject(projectId: string): Promise<boolean> {
    const client = getSupabaseClient(projectId);
    const { error } = await client
      .from('raw_records')
      .delete()
      .eq('project_id', projectId);

    if (error) {
      console.error('Error deleting raw records:', error);
      return false;
    }

    return true;
  }
};

// 财务数据相关操作
export const supabaseFinancialEntries = {
  // 获取指定项目的所有财务记录
  async getByProject(projectId: string): Promise<Record<string, FinancialEntry>> {
    const client = getSupabaseClient(projectId);
    const { data, error } = await client
      .from('financial_entries')
      .select('*')
      .eq('project_id', projectId);

    if (error) {
      console.error('Error fetching financial entries:', error);
      return {};
    }

    const entries: Record<string, FinancialEntry> = {};
    data.forEach(entry => {
      entries[entry.entry_key] = {
        cost: Number(entry.cost),
        systemProfit: Number(entry.system_profit),
        rebateRate: Number(entry.rebate_rate),
        commissionRate: Number(entry.commission_rate)
      };
    });

    return entries;
  },

  // 批量 upsert 财务记录
  async upsertBatch(entries: Record<string, FinancialEntry>, projectId: string): Promise<boolean> {
    const client = getSupabaseClient(projectId);
    const formattedEntries = Object.entries(entries).map(([key, entry]) => ({
      project_id: projectId,
      entry_key: key,
      cost: entry.cost,
      system_profit: entry.systemProfit,
      rebate_rate: entry.rebateRate,
      commission_rate: entry.commissionRate
    }));

    const { error } = await client
      .from('financial_entries')
      .upsert(formattedEntries, {
        onConflict: 'project_id, entry_key'
      });

    if (error) {
      console.error('Error upserting financial entries:', error);
      return false;
    }

    return true;
  },

  // 删除指定项目的所有财务记录
  async deleteByProject(projectId: string): Promise<boolean> {
    const client = getSupabaseClient(projectId);
    const { error } = await client
      .from('financial_entries')
      .delete()
      .eq('project_id', projectId);

    if (error) {
      console.error('Error deleting financial entries:', error);
      return false;
    }

    return true;
  }
};

// 视图状态相关操作
export const supabaseViewStates = {
  // 获取指定项目的视图状态
  async getByProject(projectId: string): Promise<any> {
    const client = getSupabaseClient(projectId);
    const { data, error } = await client
      .from('view_states')
      .select('*')
      .eq('project_id', projectId)
      .single();

    if (error) {
      console.error('Error fetching view state:', error);
      return null;
    }

    return {
      activeView: data.active_view,
      filterPlatform: data.filter_platform,
      filterPeriod: data.filter_period,
      costManagerPeriod: data.cost_manager_period
    };
  },

  // 保存指定项目的视图状态
  async save(projectId: string, state: {
    activeView: ViewType;
    filterPlatform: string;
    filterPeriod: string;
    costManagerPeriod: string;
  }): Promise<boolean> {
    const client = getSupabaseClient(projectId);
    const { error } = await client
      .from('view_states')
      .upsert({
        project_id: projectId,
        active_view: state.activeView,
        filter_platform: state.filterPlatform,
        filter_period: state.filterPeriod,
        cost_manager_period: state.costManagerPeriod
      }, {
        onConflict: 'project_id'
      });

    if (error) {
      console.error('Error saving view state:', error);
      return false;
    }

    return true;
  }
};

// 项目状态相关操作
export const supabaseProjectStates = {
  // 获取当前项目ID
  async getCurrentProjectId(): Promise<string | null> {
    const client = getSupabaseClient('yiya_shop'); // 默认使用怡芽项目的客户端
    const { data, error } = await client
      .from('project_states')
      .select('current_project_id')
      .order('updated_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      console.error('Error fetching current project ID:', error);
      return null;
    }

    return data.current_project_id;
  },

  // 保存当前项目ID
  async saveCurrentProjectId(projectId: string): Promise<boolean> {
    const client = getSupabaseClient('yiya_shop'); // 默认使用怡芽项目的客户端
    const { error } = await client
      .from('project_states')
      .insert({
        current_project_id: projectId
      });

    if (error) {
      console.error('Error saving current project ID:', error);
      return false;
    }

    return true;
  }
};

// 初始化Supabase数据（如果需要）
export const initializeSupabaseData = async (): Promise<void> => {
  // 这里可以添加初始化逻辑，比如创建默认项目状态等
  console.log('Supabase data initialized');
};
