import React from 'react';

// 一个简单的测试组件
const TestApp: React.FC = () => {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>测试页面</h1>
      <p>这是一个简单的测试页面，用于验证React应用是否能够正常渲染。</p>
      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#f0f0f0' }}>
        <h2>测试信息</h2>
        <p>当前时间: {new Date().toLocaleString()}</p>
        <p>React版本: {React.version}</p>
        <p>测试状态: ✅ 页面渲染正常</p>
      </div>
    </div>
  );
};

export default TestApp;
