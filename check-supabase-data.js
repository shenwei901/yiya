import { createClient } from '@supabase/supabase-js';

// 未来女王项目的Supabase配置
const futureQueenSupabaseUrl = 'https://thgvpgjjblouqsaoakvh.supabase.co';
const futureQueenSupabaseAnonKey = 'sb_publishable_xLMo6e42y-MKUfAIDdloLw_E83lwdmI';

// 创建Supabase客户端
const supabase = createClient(futureQueenSupabaseUrl, futureQueenSupabaseAnonKey);

async function checkSmileShopData() {
  console.log('=== 检查SMILE ERAS旗舰店数据 ===');
  console.log('Supabase URL:', futureQueenSupabaseUrl);
  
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
    console.log('\n2. 查询future_queen_raw_records表...');
    const { data: records, error: queryError } = await supabase
      .from('future_queen_raw_records')
      .select('*');
    
    if (queryError) {
      console.error('查询失败:', queryError);
      return;
    }
    
    console.log('查询成功，找到', records.length, '条记录');
    
    // 查找SMILE ERAS旗舰店
    console.log('\n3. 查找SMILE ERAS旗舰店...');
    const smileShops = records.filter(record => {
      const shopName = record.shop_name || '';
      return shopName.includes('SMILE') || shopName.includes('smile') || shopName.includes('SMILE ERAS') || shopName.includes('SMILEERAS');
    });
    
    if (smileShops.length > 0) {
      console.log('找到', smileShops.length, '条SMILE ERAS旗舰店数据:');
      smileShops.forEach(shop => {
        console.log('- 店铺:', shop.shop_name, '- 周期:', shop.period);
      });
    } else {
      console.log('未找到SMILE ERAS旗舰店数据');
    }
    
    // 显示所有店铺名称
    console.log('\n4. 所有店铺名称:');
    const shopNames = [...new Set(records.map(record => (record.shop_name || '').trim()))].filter(name => name);
    shopNames.forEach(name => {
      console.log('-', name);
    });
    
  } catch (error) {
    console.error('执行过程中出错:', error);
  }
}

// 执行检查
checkSmileShopData();