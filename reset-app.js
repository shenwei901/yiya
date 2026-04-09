import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 获取当前目录
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 清除localStorage数据
console.log('=== 重置应用到初始状态 ===');

// 检查localStorage.json文件
const localStoragePath = path.join(__dirname, 'localStorage.json');

if (fs.existsSync(localStoragePath)) {
  try {
    fs.unlinkSync(localStoragePath);
    console.log('✅ 已删除localStorage.json文件');
  } catch (error) {
    console.error('❌ 删除localStorage.json文件失败:', error);
  }
} else {
  console.log('ℹ️ localStorage.json文件不存在');
}

// 检查其他可能的localStorage文件
const possibleFiles = [
  'localStorage模拟数据.json',
  'localStorage-backup.json'
];

possibleFiles.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
      console.log(`✅ 已删除${file}文件`);
    } catch (error) {
      console.error(`❌ 删除${file}文件失败:`, error);
    }
  }
});

// 清除浏览器localStorage的模拟数据
console.log('\n=== 清除浏览器localStorage数据 ===');
console.log('请在浏览器中打开应用后，打开开发者工具，在Console中执行以下命令:');
console.log('localStorage.clear();');
console.log('然后刷新页面，应用将回到初始状态');

console.log('\n=== 重置完成 ===');
console.log('应用已重置到初始状态，重新打开应用即可');
