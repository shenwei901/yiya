// 清除怡芽数据库中的未来女王记录
import { createClient } from '@supabase/supabase-js';

// 怡芽项目的Supabase配置
const supabaseUrl = 'https://roirzaisooyvptfsjqyd.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJvaXJ6YWlzb295dnB0ZnNqcXlkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM5NzI5OTMsImV4cCI6MjA4OTU0ODk5M30.n1_MYK-rYh8UWMxrklwbc-zLbMOElvRfi5GHlPx1rb8';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function clearFutureQueenRecords() {
  console.log('开始清除怡芽数据库中的未来女王记录...');
  
  try {
    // 首先查询怡芽数据库中的未来女王记录
    const { data: futureQueenRecords, error: queryError } = await supabase
      .from('raw_records')
      .select('*')
      .eq('project_id', 'yiya_shop')
      .or('shop_name.ilike.%SMILEERAS%,shop_name.ilike.%futurequeen%');
    
    console.log('查询条件: project_id=yiya_shop AND (shop_name LIKE %SMILEERAS% OR shop_name LIKE %futurequeen%)');
    console.log('查询结果数量:', futureQueenRecords?.length || 0);
    
    if (queryError) {
      console.error('查询未来女王记录时出错:', queryError);
      return;
    }
    
    console.log(`找到 ${futureQueenRecords.length} 条未来女王记录`);
    
    if (futureQueenRecords.length === 0) {
      console.log('没有找到需要清除的未来女王记录');
      return;
    }
    
    // 显示找到的记录
    console.log('找到的未来女王记录:');
    futureQueenRecords.forEach((record, index) => {
      console.log(`${index + 1}. 店铺: ${record.shop_name}, 周期: ${record.period}, 平台: ${record.platform}`);
    });
    
    // 批量删除这些记录
    const recordIds = futureQueenRecords.map(record => record.id);
    
    const { error: deleteError } = await supabase
      .from('raw_records')
      .delete()
      .in('id', recordIds);
    
    if (deleteError) {
      console.error('删除记录时出错:', deleteError);
      return;
    }
    
    console.log(`成功删除 ${futureQueenRecords.length} 条未来女王记录`);
    
    // 再次查询确认删除结果
    const { data: remainingRecords, error: checkError } = await supabase
      .from('raw_records')
      .select('*')
      .eq('project_id', 'yiya_shop')
      .ilike('shop_name', '%SMILEERAS%')
      .or('shop_name.ilike.%futurequeen%');
    
    if (checkError) {
      console.error('检查删除结果时出错:', checkError);
      return;
    }
    
    console.log(`删除后剩余 ${remainingRecords.length} 条未来女王记录`);
    
  } catch (error) {
    console.error('执行过程中出错:', error);
  }
}

// 执行清除操作
clearFutureQueenRecords();
