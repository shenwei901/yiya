import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 获取当前目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 读取 localStorage 数据
const localStoragePath = path.join(__dirname, 'localStorage模拟数据.json');

try {
  const data = fs.readFileSync(localStoragePath, 'utf8');
  const records = JSON.parse(data);
  
  console.log('=== 数据检查 ===');
  console.log('总记录数:', records.length);
  
  // 检查店铺列表
  const shops = [...new Set(records.map(r => r.shopName))];
  console.log('店铺数量:', shops.length);
  console.log('店铺列表:', shops);
  
  // 检查平台列表
  const platforms = [...new Set(records.map(r => r.platform))];
  console.log('平台数量:', platforms.length);
  console.log('平台列表:', platforms);
  
  // 检查周期列表
  const periods = [...new Set(records.map(r => r.period))];
  console.log('周期数量:', periods.length);
  console.log('周期列表:', periods);
  
  // 检查 sheetType
  const sheetTypes = [...new Set(records.map(r => r.sheetType))];
  console.log('sheetType列表:', sheetTypes);
  
  // 检查每个平台的店铺数量
  platforms.forEach(platform => {
    const platformShops = [...new Set(records.filter(r => r.platform === platform).map(r => r.shopName))];
    console.log(`${platform} 平台店铺数量:`, platformShops.length);
    console.log(`${platform} 平台店铺:`, platformShops);
  });
  
  // 检查每个周期的店铺数量
  periods.forEach(period => {
    const periodShops = [...new Set(records.filter(r => r.period === period).map(r => r.shopName))];
    console.log(`周期 "${period}" 店铺数量:`, periodShops.length);
  });
  
} catch (error) {
  console.error('读取数据失败:', error);
}
