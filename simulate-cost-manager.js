// 模拟CostManager组件的数据处理逻辑
console.log('=== 模拟CostManager组件的数据处理逻辑 ===');

// 模拟原始数据（假设Excel文件中有3个店铺的数据）
const rawRecords = [
  { shopName: '天猫怡芽kosmo', platform: 'Tmall', period: '截止至3月15日', revenue: 10000, adSpend: 2000 },
  { shopName: '邑芽TB', platform: 'Taobao', period: '截止至3月15日', revenue: 8000, adSpend: 1500 },
  { shopName: '怡芽c店', platform: 'Taobao', period: '截止至3月15日', revenue: 6000, adSpend: 1000 }
];

console.log('原始数据:', rawRecords);

// 模拟platformsWithData（从App.tsx传递过来的所有平台）
const platformsWithData = Array.from(new Set(rawRecords.map(r => r.platform))).sort();
console.log('平台列表:', platformsWithData);

// 模拟selectedPeriod
const selectedPeriod = '截止至3月15日';

// 模拟normalizePeriod函数
const normalizePeriod = (p) => {
  if (!p) return '';
  // 移除空白字符和括号内容
  let cleaned = p.replace(/\s+/g, '').replace(/\([^)]*\)/g, '').trim();
  // 保持年份，区分不同年份的数据
  return cleaned;
};

// 模拟currentPeriodData计算
const currentPeriodData = rawRecords.filter(r => normalizePeriod(r.period) === normalizePeriod(selectedPeriod));
console.log('当前周期的记录数:', currentPeriodData.length);
console.log('当前周期的记录:', currentPeriodData);

// 模拟shopsByPlatform计算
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

// 模拟getShopsForPlatform函数
const getShopsForPlatform = (platform) => {
  return shopsByPlatform[platform] || [];
};

// 模拟CostManager组件的渲染逻辑
console.log('\n=== 模拟CostManager组件的渲染逻辑 ===');
platformsWithData.forEach(platform => {
  const platformShops = getShopsForPlatform(platform);
  console.log(`${platform}平台的店铺数量:`, platformShops.length);
  console.log(`${platform}平台的店铺:`, platformShops);
  
  if (platformShops.length > 0) {
    console.log(`渲染${platform}平台的店铺...`);
    platformShops.forEach(shop => {
      console.log(`  - ${shop}`);
    });
  } else {
    console.log(`跳过${platform}平台，因为没有店铺数据`);
  }
});

// 分析可能的问题
console.log('\n=== 分析可能的问题 ===');
console.log('1. 原始数据中包含3个店铺，都属于同一个周期');
console.log('2. 平台列表包含2个平台：Tmall和Taobao');
console.log('3. 当前周期的记录数为3，包含所有3个店铺');
console.log('4. 按平台分组的店铺：Tmall平台有1个店铺，Taobao平台有2个店铺');

console.log('\n可能的问题原因:');
console.log('1. 数据过滤问题：如果currentPeriodData过滤逻辑有问题，可能会导致只包含一个店铺的数据');
console.log('2. 平台分组问题：如果shopsByPlatform计算逻辑有问题，可能会导致只包含一个平台的店铺');
console.log('3. 平台列表问题：如果platformsWithData只包含一个平台，可能会导致只显示一个平台的店铺');
console.log('4. 数据同步问题：如果数据在同步过程中丢失，可能会导致只显示一个店铺');
