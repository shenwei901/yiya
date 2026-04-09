// 调试数据加载和同步过程
console.log('=== 调试数据加载和同步过程 ===');

// 模拟原始数据（假设Excel文件中有3个店铺的数据）
const originalData = [
  { shopName: '天猫怡芽kosmo', platform: 'Tmall', period: '截止至3月15日', revenue: 10000, adSpend: 2000, project_id: 'yiya_shop' },
  { shopName: '邑芽TB', platform: 'Taobao', period: '截止至3月15日', revenue: 8000, adSpend: 1500, project_id: 'yiya_shop' },
  { shopName: '怡芽c店', platform: 'Taobao', period: '截止至3月15日', revenue: 6000, adSpend: 1000, project_id: 'yiya_shop' }
];

console.log('原始数据:', originalData);

// 模拟localStorage
const localStorage = {
  data: {},
  getItem(key) {
    return JSON.stringify(this.data[key] || []);
  },
  setItem(key, value) {
    this.data[key] = JSON.parse(value);
  }
};

// 模拟Supabase数据（假设只存储了一个店铺的数据）
const supabaseData = [
  { shopName: '天猫怡芽kosmo', platform: 'Tmall', period: '截止至3月15日', revenue: 10000, adSpend: 2000, project_id: 'yiya_shop' }
];

console.log('Supabase数据:', supabaseData);

// 模拟loadDataFromSupabase函数
function simulateLoadDataFromSupabase(projectId) {
  console.log('\n=== 模拟从Supabase加载数据 ===');
  console.log('项目ID:', projectId);
  
  // 模拟Supabase有数据的情况
  const supabaseRecords = supabaseData;
  console.log('从Supabase加载的记录数:', supabaseRecords.length);
  
  // 先从本地存储加载数据，作为基础
  const savedRecords = localStorage.getItem(`rawRecords_${projectId}`);
  console.log('从本地存储加载的记录数:', savedRecords ? JSON.parse(savedRecords).length : 0);
  
  // 如果Supabase有数据，更新本地状态
  if (supabaseRecords.length > 0) {
    console.log('Supabase有销售记录数据，更新本地状态...');
    
    // 严格的数据隔离：确保不同项目的数据完全分离
    let filteredRecords = supabaseRecords;
    const originalCount = filteredRecords.length;
    
    if (projectId === 'yiya_shop') {
      filteredRecords = filteredRecords.filter((r) => {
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
    const recordsWithProjectId = filteredRecords.map((r) => {
      if (!r.project_id) {
        r.project_id = projectId;
        console.log('🏷️ 为记录添加项目ID标记:', { project_id: projectId, shopName: r.shopName, period: r.period });
      }
      return r;
    });
    
    // 更新本地存储
    localStorage.setItem(`rawRecords_${projectId}`, JSON.stringify(recordsWithProjectId));
    console.log(`💾 保存处理后的数据到本地存储: rawRecords_${projectId}, 记录数: ${recordsWithProjectId.length}`);
    
    return recordsWithProjectId;
  } else if (savedRecords) {
    // 如果Supabase没有数据，但本地存储有，使用本地存储的数据
    console.log('Supabase没有销售记录数据，使用本地存储的记录...');
    try {
      let records = JSON.parse(savedRecords);
      console.log('从本地存储加载记录数:', records.length);
      
      // 严格的数据隔离：确保不同项目的数据完全分离
      if (projectId === 'yiya_shop') {
        const originalCount = records.length;
        records = records.filter((r) => {
          // 1. 优先使用项目ID匹配 - 必须严格匹配
          if (r.project_id) {
            const isMatch = r.project_id === 'yiya_shop';
            if (!isMatch) {
              console.log('🔍 从怡芽项目中过滤掉非对应项目ID的数据:', { project_id: r.project_id, shopName: r.shopName, period: r.period });
            }
            return isMatch;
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
        localStorage.setItem(`rawRecords_${projectId}`, JSON.stringify(records));
        console.log(`💾 保存处理后的数据到本地存储: rawRecords_${projectId}, 记录数: ${records.length}`);
      }
      
      return records;
    } catch (error) {
      console.log('销售记录数据损坏，重置为空数组');
      localStorage.setItem(`rawRecords_${projectId}`, JSON.stringify([]));
      return [];
    }
  } else {
    // 两者都没有数据，重置为空
    console.log('Supabase和本地存储都没有销售记录数据，重置为空数组...');
    localStorage.setItem(`rawRecords_${projectId}`, JSON.stringify([]));
    return [];
  }
}

// 模拟初始数据保存到本地存储
localStorage.setItem('rawRecords_yiya_shop', JSON.stringify(originalData));
console.log('初始数据已保存到本地存储');

// 模拟从Supabase加载数据
const loadedData = simulateLoadDataFromSupabase('yiya_shop');
console.log('\n加载后的数据:', loadedData);

// 分析可能的问题
console.log('\n=== 分析可能的问题 ===');
console.log('1. 原始数据包含3个店铺');
console.log('2. Supabase数据只包含1个店铺');
console.log('3. 加载后的数据只包含1个店铺，因为Supabase数据覆盖了本地存储的数据');

console.log('\n可能的问题原因:');
console.log('1. Supabase同步问题：当Supabase有数据时，它会直接覆盖本地存储的数据，而不是合并数据');
console.log('2. 数据同步不完整：可能只同步了一个店铺的数据到Supabase');
console.log('3. 数据加载逻辑问题：当Supabase有数据时，应该合并本地存储的数据和Supabase的数据，而不是直接覆盖');
