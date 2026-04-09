import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 获取当前目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 检查localStorage数据
console.log('=== 检查localStorage数据 ===');

// 检查怡芽项目数据
const yiyaRecordsKey = 'rawRecords_yiya_shop';
const yiyaFinancialKey = 'financialEntries_yiya_shop';

// 检查未来女王项目数据
const futureQueenRecordsKey = 'rawRecords_future_queen';
const futureQueenFinancialKey = 'financialEntries_future_queen';

// 模拟localStorage读取
function getLocalStorageData() {
  try {
    const localStoragePath = path.join(__dirname, 'localStorage.json');
    if (fs.existsSync(localStoragePath)) {
      const data = fs.readFileSync(localStoragePath, 'utf8');
      return JSON.parse(data);
    } else {
      console.log('localStorage.json文件不存在');
      return {};
    }
  } catch (error) {
    console.error('读取localStorage数据失败:', error);
    return {};
  }
}

const localStorageData = getLocalStorageData();

// 检查怡芽项目数据
console.log('\n=== 怡芽项目数据 ===');
const yiyaRecords = localStorageData[yiyaRecordsKey] || [];
console.log('怡芽原始记录数:', yiyaRecords.length);

if (yiyaRecords.length > 0) {
  // 检查店铺列表
  const shops = [...new Set(yiyaRecords.map(r => r.shopName))];
  console.log('怡芽店铺数量:', shops.length);
  console.log('怡芽店铺列表:', shops);
  
  // 检查平台列表
  const platforms = [...new Set(yiyaRecords.map(r => r.platform))];
  console.log('怡芽平台数量:', platforms.length);
  console.log('怡芽平台列表:', platforms);
  
  // 检查周期列表
  const periods = [...new Set(yiyaRecords.map(r => r.period))];
  console.log('怡芽周期数量:', periods.length);
  console.log('怡芽周期列表:', periods);
}

// 检查未来女王项目数据
console.log('\n=== 未来女王项目数据 ===');
const futureQueenRecords = localStorageData[futureQueenRecordsKey] || [];
console.log('未来女王原始记录数:', futureQueenRecords.length);

if (futureQueenRecords.length > 0) {
  // 检查店铺列表
  const shops = [...new Set(futureQueenRecords.map(r => r.shopName))];
  console.log('未来女王店铺数量:', shops.length);
  console.log('未来女王店铺列表:', shops);
  
  // 检查平台列表
  const platforms = [...new Set(futureQueenRecords.map(r => r.platform))];
  console.log('未来女王平台数量:', platforms.length);
  console.log('未来女王平台列表:', platforms);
  
  // 检查周期列表
  const periods = [...new Set(futureQueenRecords.map(r => r.period))];
  console.log('未来女王周期数量:', periods.length);
  console.log('未来女王周期列表:', periods);
}

console.log('\n=== 数据检查完成 ===');
