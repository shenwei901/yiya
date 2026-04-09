import React, { useState } from 'react';
import Layout from '@components/Layout';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState('dashboard');
  const [currentProjectId, setCurrentProjectId] = useState('yiya_shop');

  return (
    <Layout 
      activeView={activeView} 
      setActiveView={setActiveView} 
      currentProjectId={currentProjectId} 
      onProjectChange={setCurrentProjectId} 
    >
      <div className="text-center py-20">
        <h1 className="text-3xl font-bold">测试页面</h1>
        <p className="mt-4">如果能看到此页面，说明组件导入成功</p>
      </div>
    </Layout>
  );
};

export default App;