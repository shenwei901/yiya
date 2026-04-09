import { createClient } from '@supabase/supabase-js';

// 未来女王项目的Supabase配置
const futureQueenSupabaseUrl = import.meta.env.VITE_FUTURE_QUEEN_SUPABASE_URL || 'https://thgvpgjjblouqsaoakvh.supabase.co';
const futureQueenSupabaseAnonKey = import.meta.env.VITE_FUTURE_QUEEN_SUPABASE_ANON_KEY || 'sb_publishable_xLMo6e42y-MKUfAIDdloLw_E83lwdmI';

// 怡芽项目的Supabase配置
const yiyaSupabaseUrl = 'https://roirzaisooyvptfsjqyd.supabase.co';
const yiyaSupabaseAnonKey = 'sb_publishable_ioiuRfY1JOIdAFQ-hhnjSA_SBAvCdcZ';

// Log configuration for debugging
console.log('=== Supabase Configuration ===');
console.log('Future Queen URL:', futureQueenSupabaseUrl);
console.log('Future Queen Key:', futureQueenSupabaseAnonKey ? '***SET***' : '***NOT SET***');
console.log('Yi Ya URL:', yiyaSupabaseUrl);
console.log('Yi Ya Key:', yiyaSupabaseAnonKey ? '***SET***' : '***NOT SET***');
// Log environment variables for debugging
console.log('=== Environment Variables ===');
console.log('VITE_YIYA_SUPABASE_URL:', import.meta.env.VITE_YIYA_SUPABASE_URL);
console.log('VITE_YIYA_SUPABASE_ANON_KEY:', import.meta.env.VITE_YIYA_SUPABASE_ANON_KEY);

// Create Supabase clients for each project
export const supabase = createClient(yiyaSupabaseUrl, yiyaSupabaseAnonKey); // Default for Yi Ya
export const futureQueenSupabase = createClient(futureQueenSupabaseUrl, futureQueenSupabaseAnonKey); // For Future Queen

// Get Supabase client based on project ID
export const getSupabaseClient = (projectId: string) => {
  console.log('Getting Supabase client for project:', projectId);
  if (projectId === 'future_queen') {
    console.log('Returning futureQueenSupabase client with URL:', futureQueenSupabaseUrl);
    return futureQueenSupabase;
  }
  console.log('Returning supabase client with URL:', yiyaSupabaseUrl);
  return supabase; // Default to Yi Ya client
};

// Check if Supabase is configured for a specific project
export const isSupabaseConfigured = (projectId?: string) => {
  if (projectId === 'future_queen') {
    const configured = !!futureQueenSupabaseUrl && !!futureQueenSupabaseAnonKey;
    console.log('isSupabaseConfigured called for future_queen:', configured);
    return configured;
  }
  const configured = !!yiyaSupabaseUrl && !!yiyaSupabaseAnonKey;
  console.log('isSupabaseConfigured called for default:', configured);
  return configured;
};

// Data synchronization utilities
export const syncDataToSupabase = async (projectId: string, data: any) => {
  if (!isSupabaseConfigured(projectId)) {
    console.warn('Supabase is not configured for project:', projectId);
    return false;
  }

  try {
    const client = getSupabaseClient(projectId);
    console.log('Syncing data to Supabase:', { projectId, dataLength: data.length, clientUrl: projectId === 'future_queen' ? futureQueenSupabaseUrl : yiyaSupabaseUrl });
    // Implementation will be added later
    return true;
  } catch (error) {
    console.error('Error syncing data to Supabase:', error);
    return false;
  }
};

// Test Supabase connection for a specific project
export const testSupabaseConnection = async (projectId?: string) => {
  const client = getSupabaseClient(projectId || 'yiya_shop');
  const url = projectId === 'future_queen' ? futureQueenSupabaseUrl : yiyaSupabaseUrl;
  
  console.log('=== 测试Supabase连接 ===');
  console.log('Project:', projectId || 'default (yiya_shop)');
  console.log('URL:', url);
  
  try {
    // 测试基本连接
    const { data: session, error: sessionError } = await client.auth.getSession();
    console.log('Supabase session:', session);
    console.log('Session error:', sessionError);
    
    // 测试数据库连接
    const { data: testData, error: testError } = await client
      .from('financial_entries')
      .select('*')
      .limit(1);
    
    console.log('数据库连接测试结果:', testData);
    console.log('数据库连接错误:', testError);
    
    return { connected: !sessionError && !testError, session, testData, testError };
  } catch (error) {
    console.error('连接测试失败:', error);
    return { connected: false, error };
  }
};

export default supabase;
