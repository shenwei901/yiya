import React from 'react';
import { ProfitRecord } from '../types';

interface ShopDataProps {
  data: ProfitRecord[];
}

const ShopData: React.FC<ShopDataProps> = ({ data }) => {
  // 按店铺和平台分组数据
  const groupedData = React.useMemo(() => {
    const result: Record<string, Record<string, ProfitRecord[]>> = {};
    
    data.forEach(record => {
      if (!result[record.platform]) {
        result[record.platform] = {};
      }
      if (!result[record.platform][record.shopName]) {
        result[record.platform][record.shopName] = [];
      }
      result[record.platform][record.shopName].push(record);
    });
    
    return result;
  }, [data]);

  return (
    <div className="space-y-6 lg:space-y-8 pb-10">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-6 rounded-[2.5rem] border border-white/30 shadow-xl">
        <div className="flex flex-col space-y-2">
          <h2 className="text-xl font-black text-white">店铺数据</h2>
          <p className="text-white/80 text-sm">查看各店铺的详细销售和利润数据</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {Object.entries(groupedData).map(([platform, shops]) => (
          <div key={platform} className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden">
            <h3 className="text-lg font-bold text-slate-700 mb-4">{platform}</h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[1000px]">
                <thead className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-widest">
                  <tr>
                    <th className="px-6 py-5 sticky left-0 bg-indigo-600 z-20 shadow-[2px_0_5px_rgba(0,0,0,0.1)]">店铺名称</th>
                    <th className="px-6 py-5 text-right">销售数据</th>
                    <th className="px-6 py-5 text-right">推广费用</th>
                    <th className="px-6 py-5 text-right">系统利润</th>
                    <th className="px-6 py-5 text-right">平台扣点</th>
                    <th className="px-6 py-5 text-right">平台返点</th>
                    <th className="px-6 py-5 text-right">核算净利</th>
                    <th className="px-6 py-5 text-center">毛利率</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {Object.entries(shops).map(([shopName, records]) => {
                    // 计算店铺汇总数据
                    const totalRevenue = records.reduce((sum, r) => sum + r.revenue, 0);
                    const totalAdSpend = records.reduce((sum, r) => sum + r.adSpend, 0);
                    const totalSystemProfit = records.reduce((sum, r) => sum + r.systemProfitInput, 0);
                    const totalCommission = records.reduce((sum, r) => sum + r.commissionAmount, 0);
                    const totalRebate = records.reduce((sum, r) => sum + r.rebateAmount, 0);
                    const totalNetProfit = records.reduce((sum, r) => sum + r.netProfit, 0);
                    const profitMargin = totalRevenue > 0 ? (totalNetProfit / totalRevenue) * 100 : 0;

                    return (
                      <tr key={shopName} className="hover:bg-indigo-50/30 transition-all duration-300 transform hover:scale-[1.002] group">
                        <td className="px-6 py-5 sticky left-0 bg-white group-hover:bg-[#f8f9ff] z-10 border-r border-slate-200 shadow-[2px_0_5px_rgba(0,0,0,0.05)] font-bold text-slate-700">{shopName}</td>
                        <td className="px-6 py-5 text-right font-bold text-slate-600">¥{totalRevenue.toLocaleString()}</td>
                        <td className="px-6 py-5 text-right font-semibold text-rose-500">¥{totalAdSpend.toLocaleString()}</td>
                        <td className="px-6 py-5 text-right font-black text-indigo-600">¥{totalSystemProfit.toLocaleString()}</td>
                        <td className="px-6 py-5 text-right font-bold text-rose-500">¥{totalCommission.toLocaleString()}</td>
                        <td className="px-6 py-5 text-right font-bold text-indigo-500">¥{totalRebate.toLocaleString()}</td>
                        <td className={`px-6 py-5 text-right font-black ${totalNetProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          ¥{totalNetProfit.toLocaleString()}
                        </td>
                        <td className="px-6 py-5 text-center">
                          <span className={`px-3 py-1 rounded-full text-xs font-black ${profitMargin > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                            {profitMargin.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {Object.keys(groupedData).length === 0 && (
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 p-12 rounded-[2.5rem] border-2 border-dashed border-indigo-200 flex flex-col items-center justify-center shadow-lg">
          <div className="w-20 h-20 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-white mb-4 shadow-xl">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
          </div>
          <p className="text-indigo-600 font-bold text-lg">暂无店铺数据</p>
          <p className="text-indigo-500 text-sm mt-2">请先导入数据以查看店铺详情</p>
        </div>
      )}
    </div>
  );
};

export default ShopData;