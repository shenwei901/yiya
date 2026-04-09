import { createClient } from '@supabase/supabase-js';

// 怡芽项目的Supabase配置
const yiyaSupabaseUrl = 'https://roirzaisooyvptfsjqyd.supabase.co';
const yiyaSupabaseAnonKey = 'sb_publishable_ioiuRfY1JOIdAFQ-hhnjSA_SBAvCdcZ';

// 创建Supabase客户端
const supabase = createClient(yiyaSupabaseUrl, yiyaSupabaseAnonKey);

async function checkYiyaRecords() {
  console.log('=== 检查怡芽项目的raw_records表 ===');
  console.log('Supabase URL:', yiyaSupabaseUrl);
  
  try {
    // 测试连接
    console.log('\n1. 测试连接...');
    const { data: session, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) {
      console.error('连接测试失败:', sessionError);
      return;
    }
    console.log('连接成功:', session);
    
    // 查询所有记录
    console.log('\n2. 查询raw_records表...');
    const { data: records, error: queryError } = await supabase
      .from('raw_records')
      .select('*')
      .eq('project_id', 'yiya_shop');
    
    if (queryError) {
      console.error('查询失败:', queryError);
      return;
    }
    
    console.log('查询成功，找到', records.length, '条记录');
    
    // 查找未来女王相关的店铺
    console.log('\n3. 查找未来女王相关的店铺...');
    const futureQueenShops = records.filter(record => {
      const shopName = record.shop_name || '';
      return shopName.includes('future') || shopName.includes('Future') || shopName.includes('FUTURE') || shopName.includes('SMILEERAS');
    });
    
    if (futureQueenShops.length > 0) {
      console.log('找到', futureQueenShops.length, '条未来女王相关的店铺记录:');
      futureQueenShops.forEach(shop => {
        console.log('- 店铺:', shop.shop_name, '- 项目ID:', shop.project_id, '- 周期:', shop.period);
      });
    } else {
      console.log('未找到未来女王相关的店铺记录');
    }
    
    // 显示所有店铺名称
    console.log('\n4. 所有店铺名称:');
    const shopNames = [...new Set(records.map(record => record.shop_name || '').trim())].filter(name => name);
    shopNames.forEach(name => {
      console.log('-', name);
    });
    
  } catch (error) {
    console.error('执行过程中出错:', error);
  }
}

// 执行检查
checkYiyaRecords();