// 模拟数据上传和同步过程的脚本
console.log('=== 模拟数据上传和同步过程 ===');

// 模拟Excel文件中的数据
const excelData = [
  { shopName: '天猫怡芽kosmo', platform: 'Tmall', period: '截止至3月15日', revenue: 10000, adSpend: 2000 },
  { shopName: '邑芽TB', platform: 'Taobao', period: '截止至3月15日', revenue: 8000, adSpend: 1500 },
  { shopName: '怡芽c店', platform: 'Taobao', period: '截止至3月15日', revenue: 6000, adSpend: 1000 }
];

console.log('Excel文件中的数据:', excelData);

// 模拟当前系统中的数据（假设为空）
const currentData = [];
console.log('当前系统中的数据:', currentData);

// 模拟handleDataSync函数的逻辑
function simulateHandleDataSync(newRecords) {
  console.log('\n=== 模拟数据同步过程 ===');
  console.log('新导入记录数量:', newRecords.length);
  
  const currentProjectId = 'yiya_shop';
  
  // 处理现有记录，创建更精确的去重键
  const existingMap = new Map();
  currentData.forEach(r => {
    const record = r;
    // 为现有记录添加项目ID标记
    if (!record.project_id) {
      record.project_id = currentProjectId;
    }
    // 确保sheetType字段存在
    record.sheetType = record.sheetType || 'unknown';
    // 创建唯一键
    const key = `${record.shopName?.trim() || 'unknown'}-${record.period?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${record.sheetType?.trim() || 'unknown'}`;
    existingMap.set(key, record);
  });
  
  // 处理新记录，使用同样的键进行去重，并添加项目ID
  newRecords.forEach(r => {
    const record = r;
    // 添加项目ID标记
    record.project_id = currentProjectId;
    // 确保sheetType字段存在
    record.sheetType = record.sheetType || 'unknown';
    // 创建唯一键
    const key = `${record.shopName?.trim() || 'unknown'}-${record.period?.trim() || 'unknown'}-${record.platform?.trim() || 'unknown'}-${record.sheetType?.trim() || 'unknown'}`;
    
    // 检查是否已经存在相同的记录
    if (existingMap.has(key)) {
      console.log('⚠️ 发现重复记录，将被新记录覆盖:', key);
    }
    
    existingMap.set(key, record);
  });
  
  const mergedRecords = Array.from(existingMap.values());
  console.log('合并后记录数量:', mergedRecords.length);
  
  // 打印店铺数量和列表
  const shops = [...new Set(mergedRecords.map(r => r.shopName))];
  console.log('合并后店铺数量:', shops.length);
  console.log('合并后店铺列表:', shops);
  
  return mergedRecords;
}

// 模拟数据上传
const mergedData = simulateHandleDataSync(excelData);

// 模拟数据过滤和展示
function simulateDataFiltering(records) {
  console.log('\n=== 模拟数据过滤和展示 ===');
  
  // 模拟CostManager中的currentPeriodData计算
  const selectedPeriod = '截止至3月15日';
  const normalizePeriod = (p) => p ? p.replace(/\s+/g, '').trim() : '';
  
  const currentPeriodData = records.filter(r => normalizePeriod(r.period) === normalizePeriod(selectedPeriod));
  console.log('当前周期的记录数:', currentPeriodData.length);
  
  // 按平台分组店铺
  const shopsByPlatform = {};
  currentPeriodData.forEach(record => {
    const platform = record.platform;
    const shopName = record.shopName;
    
    if (!shopsByPlatform[platform]) {
      shopsByPlatform[platform] = [];
    }
    
    if (!shopsByPlatform[platform].includes(shopName)) {
      shopsByPlatform[platform].push(shopName);
    }
  });
  
  // 对每个平台的店铺进行排序
  Object.keys(shopsByPlatform).forEach(platform => {
    shopsByPlatform[platform].sort();
  });
  
  console.log('按平台分组的店铺:', shopsByPlatform);
  
  // 计算总店铺数
  const totalShops = Object.values(shopsByPlatform).flat().length;
  console.log('总店铺数:', totalShops);
  
  return shopsByPlatform;
}

// 模拟数据过滤和展示
simulateDataFiltering(mergedData);

// 分析可能的问题
console.log('\n=== 分析可能的问题 ===');
console.log('1. 数据上传逻辑：Excel文件中的3个店铺数据都被正确处理');
console.log('2. 数据同步逻辑：3个店铺数据都被正确合并到系统中');
console.log('3. 数据过滤逻辑：3个店铺数据都被正确过滤出来');
console.log('4. 数据展示逻辑：3个店铺数据都被正确按平台分组');

console.log('\n可能的问题原因:');
console.log('1. Excel文件格式问题：如果Excel文件的格式不是预期的格式，可能会导致只读取到一个店铺的数据');
console.log('2. 数据解析问题：如果DataUpload组件中的列映射设置不正确，可能会导致只解析到一个店铺的数据');
console.log('3. 数据过滤问题：如果在数据加载或同步过程中，某些店铺的数据被错误过滤掉，可能会导致只显示一个店铺');
console.log('4. 唯一键生成问题：如果唯一键生成逻辑有问题，可能会导致不同店铺的数据被错误覆盖');
