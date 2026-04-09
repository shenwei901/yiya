import fs from 'fs';
import path from 'path';

// 模拟localStorage
class LocalStorage {
  constructor() {
    this.store = {};
  }

  getItem(key) {
    return this.store[key] || null;
  }

  setItem(key, value) {
    this.store[key] = value.toString();
  }

  removeItem(key) {
    delete this.store[key];
  }

  clear() {
    this.store = {};
  }

  key(index) {
    return Object.keys(this.store)[index] || null;
  }

  get length() {
    return Object.keys(this.store).length;
  }
}

// 模拟window对象
const window = {
  localStorage: new LocalStorage()
};

// 加载localStorage数据
function loadLocalStorageData() {
  try {
    // 尝试从实际的localStorage文件加载数据
    // 注意：这只是模拟，实际环境中需要不同的方法
    console.log('=== 加载本地存储数据 ===');
    
    // 模拟数据
    // 假设我们有一些测试数据
    const testData = {
      'rawRecords_future_queen': JSON.stringify([
        {
          shopName: '天猫SMILEERAS旗舰店',
          date: '2026-03-19',
          period: '2026-03-19',
          platform: 'Tmall',
          project_id: 'future_queen',
          revenue: 10000,
          adSpend: 2000
        },
        {
          shopName: '天猫futurequeen旗舰店',
          date: '2026-03-19',
          period: '2026-03-19',
          platform: 'Tmall',
          project_id: 'future_queen',
          revenue: 15000,
          adSpend: 3000
        },
        {
          shopName: '天猫-yummykosmo',
          date: '2026-03-19',
          period: '2026-03-19',
          platform: 'Tmall',
          project_id: 'future_queen',
          revenue: 8000,
          adSpend: 1500
        }
      ]),
      'rawRecords_yiya_shop': JSON.stringify([
        {
          shopName: '天猫-yummykosmo',
          date: '2026-03-19',
          period: '2026-03-19',
          platform: 'Tmall',
          project_id: 'yiya_shop',
          revenue: 5000,
          adSpend: 1000
        }
      ])
    };
    
    // 加载测试数据
    Object.entries(testData).forEach(([key, value]) => {
      window.localStorage.setItem(key, value);
    });
    
    console.log('测试数据加载完成');
    console.log('LocalStorage键:', Object.keys(window.localStorage.store));
    
  } catch (error) {
    console.error('加载localStorage数据失败:', error);
  }
}

// 检查未来女王项目数据
function checkFutureQueenData() {
  console.log('\n=== 检查未来女王项目数据 ===');
  
  const futureQueenRawRecords = window.localStorage.getItem('rawRecords_future_queen');
  
  if (futureQueenRawRecords) {
    try {
      const data = JSON.parse(futureQueenRawRecords);
      console.log('未来女王原始记录数:', data.length);
      
      // 检查所有店铺
      console.log('\n所有店铺:');
      data.forEach((record, index) => {
        console.log(`${index + 1}. ${record.shopName} - ${record.platform} - ${record.project_id}`);
      });
      
      // 检查是否包含怡芽数据
      const yiYaKeywords = ['怡芽', 'yi ya', 'yiya', 'yummy', 'kosmo', 'yummykosmo'];
      const yiYaData = data.filter(record => {
        const shopName = (record.shopName || '').toLowerCase();
        return yiYaKeywords.some(keyword => shopName.includes(keyword));
      });
      
      console.log('\n怡芽相关数据:');
      if (yiYaData.length > 0) {
        console.log('❌ 发现怡芽数据:');
        yiYaData.forEach((record, index) => {
          console.log(`${index + 1}. ${record.shopName} - ${record.platform}`);
        });
      } else {
        console.log('✅ 未发现怡芽数据');
      }
      
      // 检查未来女王店铺
      const futureQueenShops = data.filter(record => {
        const shopName = (record.shopName || '').toLowerCase();
        return shopName.includes('smileeras') || shopName.includes('futurequeen');
      });
      
      console.log('\n未来女王店铺:');
      if (futureQueenShops.length > 0) {
        console.log('✅ 发现未来女王店铺:');
        futureQueenShops.forEach((record, index) => {
          console.log(`${index + 1}. ${record.shopName} - ${record.platform}`);
        });
      } else {
        console.log('❌ 未发现未来女王店铺');
      }
      
    } catch (error) {
      console.error('解析未来女王数据失败:', error);
    }
  } else {
    console.log('未来女王原始记录不存在');
  }
}

// 清理未来女王项目中的怡芽数据
function cleanFutureQueenData() {
  console.log('\n=== 清理未来女王项目数据 ===');
  
  const futureQueenRawRecords = window.localStorage.getItem('rawRecords_future_queen');
  
  if (futureQueenRawRecords) {
    try {
      let data = JSON.parse(futureQueenRawRecords);
      console.log('清理前记录数:', data.length);
      
      // 过滤怡芽数据
      const yiYaKeywords = ['怡芽', 'yi ya', 'yiya', 'yummy', 'kosmo', 'yummykosmo'];
      const cleanedData = data.filter(record => {
        const shopName = (record.shopName || '').toLowerCase();
        const isYiYaData = yiYaKeywords.some(keyword => shopName.includes(keyword));
        if (isYiYaData) {
          console.log('移除怡芽数据:', record.shopName);
        }
        return !isYiYaData;
      });
      
      console.log('清理后记录数:', cleanedData.length);
      
      // 保存清理后的数据
      window.localStorage.setItem('rawRecords_future_queen', JSON.stringify(cleanedData));
      console.log('✅ 数据清理完成');
      
    } catch (error) {
      console.error('清理数据失败:', error);
    }
  } else {
    console.log('未来女王原始记录不存在');
  }
}

// 主函数
function main() {
  console.log('开始详细数据检查...');
  loadLocalStorageData();
  checkFutureQueenData();
  cleanFutureQueenData();
  console.log('\n再次检查清理后的数据:');
  checkFutureQueenData();
  console.log('\n数据检查和清理完成!');
}

// 运行主函数
main();