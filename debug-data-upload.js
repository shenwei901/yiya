// 调试DataUpload组件的数据处理逻辑
console.log('=== 调试DataUpload组件的数据处理逻辑 ===');

// 模拟Excel文件中的数据（假设格式与实际Excel文件相同）
const mockExcelData = [
  // 表头行
  ['店铺名称', '销售数据', '推广费用'],
  // 周期行
  ['', '截止至3月15日', ''],
  // 数据行
  ['天猫怡芽kosmo', '10000', '2000'],
  ['邑芽TB', '8000', '1500'],
  ['怡芽c店', '6000', '1000']
];

console.log('模拟Excel数据:', mockExcelData);

// 模拟DataUpload组件的数据处理逻辑
function simulateDataProcessing() {
  console.log('\n=== 模拟数据处理过程 ===');
  
  const shopCol = 0; // 店铺名称列
  const revCol = 1; // 销售数据列
  const expCol = 2; // 推广费用列
  
  const allData = [];
  let currentPeriod = '';
  let isCollecting = false;
  let processedRows = 0;
  let validRows = 0;
  
  // 模拟normalizePeriod函数
  const normalizePeriod = (p) => p ? p.replace(/\s+/g, '').trim() : '';
  
  mockExcelData.forEach((row, index) => {
    if (!row) return;
    
    processedRows++;
    
    const shopVal = String(row[shopCol] || "").trim();
    const revHeaderVal = normalizePeriod(String(row[revCol] || ""));
    
    // 模拟非未来女王项目的处理逻辑
    const isFutureQueenProject = false;
    
    if (isFutureQueenProject) {
      isCollecting = true;
    } else {
      // 改进的周期识别逻辑：支持多种周期标记格式
      const isPeriodRow = revHeaderVal.includes("截止") || revHeaderVal.includes("完成") || 
                         revHeaderVal.includes("周日") || revHeaderVal.includes("周") ||
                         revHeaderVal.match(/\d+月\d+日/) || revHeaderVal.match(/\d{4}-\d{2}-\d{2}/);
      
      if (isPeriodRow) {
        currentPeriod = revHeaderVal;
        isCollecting = true;
        console.log(`📅 发现周期: ${currentPeriod}，行索引: ${index}`);
        return; // 跳过当前行的处理
      }
    }
    
    if (!isCollecting) return;
    
    const revVal = parseFloat(String(row[revCol] || "").replace(/,/g, '')) || 0;
    const expVal = parseFloat(String(row[expCol] || "").replace(/,/g, '')) || 0;
    
    if (!isFutureQueenProject) {
      // 非未来女王项目，处理所有店铺数据，无论销售数据是否为0
      const shopLower = shopVal.toLowerCase();
      
      // 核心功能：按店铺名称关键字动态判定平台
      let rowPlatform = 'Tmall'; // 默认使用配置中的平台
      if (shopLower.includes('pdd') || shopLower.includes('拼多多')) {
        rowPlatform = 'Pinduoduo';
      } else if (shopLower.includes('tm') || shopLower.includes('天猫') || shopLower.includes('淘宝')) {
        rowPlatform = 'Tmall';
      }
      
      // 过滤掉合计行和总计行
      if (!shopLower.includes('合计') && !shopLower.includes('总计') && !shopLower.includes('total')) {
        // 为怡芽项目的周报数据添加正确的sheetType标记
        let sheetType = 'shop-data';
        // 如果是周报数据，标记为weekly-report
        const periodLower = currentPeriod.toLowerCase();
        if (periodLower.includes('周') || periodLower.includes('周报')) {
          sheetType = 'weekly-report';
        }
        
        allData.push({
          shopName: shopVal,
          date: currentPeriod,
          period: currentPeriod,
          platform: rowPlatform,
          revenue: revVal,
          adSpend: expVal,
          orders: 0,
          completionRate: 0,
          sheetType: sheetType // 添加工作表类型标记
        });
        validRows++;
        console.log(`✅ 处理数据行: ${shopVal}，行索引: ${index}`);
      }
    }
  });
  
  console.log(`\n✅ 完成处理工作表 (处理了 ${processedRows} 行，有效数据 ${validRows} 行)`);
  console.log('收集到的数据记录:', allData);
  
  return allData;
}

// 运行模拟
simulateDataProcessing();

// 分析可能的问题
console.log('\n=== 分析可能的问题 ===');
console.log('1. 数据处理逻辑：当找到周期行后，会立即return，跳过当前行的处理');
console.log('2. 数据收集：只处理周期行之后的数据行');
console.log('3. 可能的问题：如果Excel文件的格式不是预期的格式，可能会导致只读取到一个店铺的数据');
