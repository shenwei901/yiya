// 清除指定店铺的数据脚本
const shopNameToRemove = 'JD怡芽旗舰店';

console.log('=== 开始清除店铺数据 ===');
console.log('目标店铺:', shopNameToRemove);

// 1. 获取当前项目 ID
const currentProjectId = localStorage.getItem('currentProjectId');
console.log('当前项目 ID:', currentProjectId);

if (!currentProjectId) {
  console.error('未找到当前项目 ID');
  process.exit(1);
}

// 2. 读取并过滤销售记录
const rawRecordsKey = `rawRecords_${currentProjectId}`;
const savedRecords = localStorage.getItem(rawRecordsKey);
let rawRecords = [];

if (savedRecords) {
  try {
    rawRecords = JSON.parse(savedRecords);
    console.log('原始销售记录数量:', rawRecords.length);
    
    // 过滤掉目标店铺的记录
    const filteredRecords = rawRecords.filter(record => record.shopName !== shopNameToRemove);
    console.log('过滤后销售记录数量:', filteredRecords.length);
    console.log('移除的记录数量:', rawRecords.length - filteredRecords.length);
    
    // 写回过滤后的数据
    localStorage.setItem(rawRecordsKey, JSON.stringify(filteredRecords));
    console.log('销售记录已更新');
  } catch (error) {
    console.error('解析销售记录失败:', error);
  }
} else {
  console.log('未找到销售记录');
}

// 3. 读取并过滤财务数据
const financialEntriesKey = `financialEntries_${currentProjectId}`;
const savedFinancial = localStorage.getItem(financialEntriesKey);
let financialEntries = {};

if (savedFinancial) {
  try {
    financialEntries = JSON.parse(savedFinancial);
    console.log('原始财务条目数量:', Object.keys(financialEntries).length);
    
    // 过滤掉包含目标店铺的财务条目
    const filteredEntries = {};
    for (const [key, value] of Object.entries(financialEntries)) {
      if (!key.includes(shopNameToRemove)) {
        filteredEntries[key] = value;
      }
    }
    
    console.log('过滤后财务条目数量:', Object.keys(filteredEntries).length);
    console.log('移除的财务条目数量:', Object.keys(financialEntries).length - Object.keys(filteredEntries).length);
    
    // 写回过滤后的数据
    localStorage.setItem(financialEntriesKey, JSON.stringify(filteredEntries));
    console.log('财务数据已更新');
  } catch (error) {
    console.error('解析财务数据失败:', error);
  }
} else {
  console.log('未找到财务数据');
}

console.log('=== 数据清除完成 ===');
console.log('店铺 [', shopNameToRemove, '] 的数据已从项目 [', currentProjectId, '] 中清除');
