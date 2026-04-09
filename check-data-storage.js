// 检查数据存储结构的脚本
console.log('=== 开始检查数据存储 ===');

// 1. 检查 localStorage
console.log('\n=== localStorage 内容 ===');
for (let i = 0; i < localStorage.length; i++) {
  const key = localStorage.key(i);
  console.log('Key:', key);
  
  try {
    const value = localStorage.getItem(key);
    if (value) {
      if (value.length > 1000) {
        console.log('Value: [长字符串，长度:', value.length, ']');
      } else {
        console.log('Value:', value);
      }
    }
  } catch (error) {
    console.log('读取失败:', error.message);
  }
}

// 2. 检查 sessionStorage
console.log('\n=== sessionStorage 内容 ===');
for (let i = 0; i < sessionStorage.length; i++) {
  const key = sessionStorage.key(i);
  console.log('Key:', key);
  
  try {
    const value = sessionStorage.getItem(key);
    if (value) {
      if (value.length > 1000) {
        console.log('Value: [长字符串，长度:', value.length, ']');
      } else {
        console.log('Value:', value);
      }
    }
  } catch (error) {
    console.log('读取失败:', error.message);
  }
}

// 3. 检查是否有其他存储方式
console.log('\n=== 其他存储检查 ===');
if (typeof indexedDB !== 'undefined') {
  console.log('IndexedDB 可用');
} else {
  console.log('IndexedDB 不可用');
}

if (typeof window.opener !== 'undefined') {
  console.log('窗口有 opener');
} else {
  console.log('窗口无 opener');
}

console.log('=== 检查完成 ===');
