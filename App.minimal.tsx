import React, { useState } from 'react';
import Layout from './components/Layout';
import { PROJECTS } from './constants';

const App: React.FC = () => {
  // 最小化的状态管理
  const [activeView, setActiveView] = useState('dashboard');
  const [currentProjectId, setCurrentProjectId] = useState<string>(PROJECTS[0].id);
  const currentProject = PROJECTS.find(p => p.id === currentProjectId) || PROJECTS[0];

  // 最小化的渲染内容
  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return (
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h1 className="text-2xl font-bold text-slate-800">仪表盘</h1>
            <p className="mt-4 text-slate-600">这是一个最小化的仪表盘视图</p>
            <div className="mt-6 p-4 bg-slate-50 rounded-lg">
              <h2 className="text-lg font-semibold text-slate-700">项目信息</h2>
              <p className="mt-2">当前项目：<strong>{currentProject.name}</strong></p>
              <p className="mt-1">项目ID：<code>{currentProject.id}</code></p>
            </div>
          </div>
        );
      case 'import':
        return (
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h1 className="text-2xl font-bold text-slate-800">数据导入</h1>
            <p className="mt-4 text-slate-600">这是数据导入视图</p>
          </div>
        );
      default:
        return (
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <h1 className="text-2xl font-bold text-slate-800">欢迎使用</h1>
            <p className="mt-4 text-slate-600">这是一个最小化的React应用</p>
          </div>
        );
    }
  };

  return (
    <Layout 
      activeView={activeView} 
      setActiveView={setActiveView}
      currentProjectId={currentProjectId}
      onProjectChange={setCurrentProjectId}
      currentProject={currentProject}
    >
      {renderContent()}
    </Layout>
  );
};

export default App;
