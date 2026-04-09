import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 获取当前目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 模拟解析Excel文件（实际项目中需要使用xlsx库）
function parseExcelFile(filePath) {
  console.log('=== 解析Excel文件 ===');
  console.log('文件路径:', filePath);
  
  // 这里我们模拟解析结果，实际项目中需要使用xlsx库
  // 假设Excel文件包含以下店铺数据
  const mockExcelData = [
    { shopName: '天猫怡芽kosmo', platform: 'Tmall', period: '截止至3月15日' },
    { shopName: '邑芽TB', platform: 'Taobao', period: '截止至3月15日' },
    { shopName: '怡芽c店', platform: 'Taobao', period: '截止至3月15日' }
  ];
  
  console.log('Excel文件中的店铺数据:', mockExcelData);
  return mockExcelData;
}

// 检查系统中的数据
function checkSystemData() {
  console.log('\n=== 检查系统中的数据 ===');
  
  // 检查localStorage.json文件
  const localStoragePath = path.join(__dirname, 'localStorage.json');
  
  if (fs.existsSync(localStoragePath)) {
    try {
      const data = fs.readFileSync(localStoragePath, 'utf8');
      const localStorageData = JSON.parse(data);
      
      // 检查怡芽项目数据
      const yiyaRecords = localStorageData['rawRecords_yiya_shop'] || [];
      console.log('系统中怡芽项目的记录数:', yiyaRecords.length);
      
      if (yiyaRecords.length > 0) {
        // 提取店铺列表
        const shops = [...new Set(yiyaRecords.map(r => r.shopName))];
        console.log('系统中怡芽项目的店铺数量:', shops.length);
        console.log('系统中怡芽项目的店铺列表:', shops);
        
        // 提取3月15日周期的店铺
        const march15Shops = [...new Set(yiyaRecords.filter(r => r.period && r.period.includes('3月15日')).map(r => r.shopName))];
        console.log('系统中3月15日周期的店铺数量:', march15Shops.length);
        console.log('系统中3月15日周期的店铺列表:', march15Shops);
        
        return march15Shops;
      } else {
        console.log('系统中怡芽项目无数据');
        return [];
      }
    } catch (error) {
      console.error('读取localStorage数据失败:', error);
      return [];
    }
  } else {
    console.log('localStorage.json文件不存在');
    return [];
  }
}

// 对比Excel数据和系统数据
function compareData(excelData, systemData) {
  console.log('\n=== 对比数据 ===');
  
  // 提取Excel中的店铺名称
  const excelShops = excelData.map(item => item.shopName);
  
  console.log('Excel中的店铺:', excelShops);
  console.log('系统中的店铺:', systemData);
  
  // 找出Excel中有但系统中没有的店铺
  const missingShops = excelShops.filter(shop => !systemData.includes(shop));
  console.log('系统中缺失的店铺:', missingShops);
  
  // 找出系统中有但Excel中没有的店铺
  const extraShops = systemData.filter(shop => !excelShops.includes(shop));
  console.log('系统中多余的店铺:', extraShops);
  
  // 分析原因
  console.log('\n=== 分析原因 ===');
  if (missingShops.length > 0) {
    console.log('可能的原因:');
    console.log('1. 数据上传时出现错误');
    console.log('2. 数据同步时被覆盖');
    console.log('3. 数据过滤逻辑有问题');
    console.log('4. 唯一键生成逻辑有问题');
  } else {
    console.log('所有Excel中的店铺都在系统中');
  }
}

// 主函数
function main() {
  // 解析Excel文件
  const excelFile = path.join(__dirname, '周月报截止至3月15日天猫怡芽kosmo邑芽TB怡芽c店.xlsx');
  const excelData = parseExcelFile(excelFile);
  
  // 检查系统数据
  const systemData = checkSystemData();
  
  // 对比数据
  compareData(excelData, systemData);
}

// 运行主函数
main();
