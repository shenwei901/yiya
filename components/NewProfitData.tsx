import React from 'react';
import { ProfitRecord } from '../types';

interface NewProfitDataProps {
  data: ProfitRecord[];
}

const NewProfitData: React.FC<NewProfitDataProps> = ({ data }) => {
  // 计算新毛利数据
  const profitData = React.useMemo(() => {
    // 按周期分组，计算每个周期的新毛利
    const periodMap: Record<string, ProfitRecord[]> = {};
    
    data.forEach(record => {
      if (!periodMap[record.period]) {
        periodMap[record.period] = [];
      }
      periodMap[record.period].push(record);
    });
    
    // 计算每个周期的汇总数据
    const result = Object.entries(periodMap).map(([period, records]) => {
      const totalRevenue = records.reduce((sum, r) => sum + r.revenue, 0);
      const totalAdSpend = records.reduce((sum, r) => sum + r.adSpend, 0);
      const totalManualCost = records.reduce((sum, r) => sum + r.manualCost, 0);
      const totalSystemProfit = records.reduce((sum, r) => sum + r.systemProfitInput, 0);
      const totalCommission = records.reduce((sum, r) => sum + r.commissionAmount, 0);
      const totalRebate = records.reduce((sum, r) => sum + r.rebateAmount, 0);
      const totalNetProfit = records.reduce((sum, r) => sum + r.netProfit, 0);
      
      // 计算新毛利相关指标
      const grossMargin = totalRevenue > 0 ? ((totalSystemProfit + totalRebate) / totalRevenue) * 100 : 0;
      const expenseRatio = totalRevenue > 0 ? (totalAdSpend / totalRevenue) * 100 : 0;
      const netMargin = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;
      
      return {
        period,
        totalRevenue,
        totalAdSpend,
        totalManualCost,
        totalSystemProfit,
        totalCommission,
        totalRebate,
        totalNetProfit,
        grossMargin,
        expenseRatio,
        netMargin,
        recordCount: records.length
      };
    });
    
    // 按周期排序
    return result.sort((a, b) => a.period.localeCompare(b.period));
  }, [data]);

  return (
    <div className="space-y-6 lg:space-y-8 pb-10">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 rounded-[2.5rem] border border-white/30 shadow-xl">
        <div className="flex flex-col space-y-2">
          <h2 className="text-xl font-black text-white">新毛利数据</h2>
          <p className="text-white/80 text-sm">查看各周期的毛利分析数据</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1200px]">
            <thead className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-widest">
              <tr>
                <th className="px-6 py-5 sticky left-0 bg-indigo-600 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)]">周期</th>
                <th className="px-6 py-5 text-right">销售数据</th>
                <th className="px-6 py-5 text-right">推广费用</th>
                <th className="px-6 py-5 text-right">成本</th>
                <th className="px-6 py-5 text-right">系统利润</th>
                <th className="px-6 py-5 text-right">平台扣点</th>
                <th className="px-6 py-5 text-right">平台返点</th>
                <th className="px-6 py-5 text-right">核算净利</th>
                <th className="px-6 py-5 text-right">毛利率</th>
                <th className="px-6 py-5 text-right">费用率</th>
                <th className="px-6 py-5 text-right">净利率</th>
                <th className="px-6 py-5 text-center">记录数</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {profitData.map((item, index) => (
                <tr key={item.period} className="hover:bg-indigo-50/30 transition-all duration-300 transform hover:scale-[1.002] group">
                  <td className="px-6 py-5 sticky left-0 bg-white group-hover:bg-[#f8f9ff] z-10 border-r border-slate-200 shadow-[2px_0_5px_rgba(0,0,0,0.05)] font-bold text-slate-700">{item.period}</td>
                  <td className="px-6 py-5 text-right font-bold text-slate-600">¥{item.totalRevenue.toLocaleString()}</td>
                  <td className="px-6 py-5 text-right font-semibold text-rose-500">¥{item.totalAdSpend.toLocaleString()}</td>
                  <td className="px-6 py-5 text-right font-semibold text-slate-600">¥{item.totalManualCost.toLocaleString()}</td>
                  <td className="px-6 py-5 text-right font-black text-indigo-600">¥{item.totalSystemProfit.toLocaleString()}</td>
                  <td className="px-6 py-5 text-right font-bold text-rose-500">¥{item.totalCommission.toLocaleString()}</td>
                  <td className="px-6 py-5 text-right font-bold text-indigo-500">¥{item.totalRebate.toLocaleString()}</td>
                  <td className={`px-6 py-5 text-right font-black ${item.totalNetProfit < 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                    ¥{item.totalNetProfit.toLocaleString()}
                  </td>
                  <td className="px-6 py-5 text-right">
                    <span className={`px-3 py-1 rounded-full text-xs font-black ${item.grossMargin < 0 ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'}`}>
                      {item.grossMargin.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-indigo-50 text-indigo-700">
                      {item.expenseRatio.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <span className={`px-3 py-1 rounded-full text-xs font-black ${item.netMargin < 0 ? 'bg-rose-50 text-rose-700' : 'bg-indigo-50 text-indigo-700'}`}>
                      {item.netMargin.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-6 py-5 text-center text-sm font-bold text-slate-600">{item.recordCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {profitData.length === 0 && (
          <div className="py-12 flex flex-col items-center justify-center bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl mx-4 my-4">
            <div className="w-20 h-20 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-white mb-4 shadow-xl">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            </div>
            <p className="text-indigo-600 font-bold text-lg">暂无毛利数据</p>
            <p className="text-indigo-500 text-sm mt-2">请先导入数据以查看毛利分析</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewProfitData;