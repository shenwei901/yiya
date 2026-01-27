import React from 'react';
import { ProfitRecord } from '../types';

interface FutureQueenNewProfitDataProps {
  data: ProfitRecord[];
}

const FutureQueenNewProfitData: React.FC<FutureQueenNewProfitDataProps> = ({ data }) => {
  // 计算新毛利数据
  const profitData = React.useMemo(() => {
    // 按周期分组，计算每个周期的新毛利
    const periodMap: Record<string, any[]> = {};
    
    // 筛选出毛利数据表格中的记录
    const profitRecords = data.filter(record => (record as any).sheetType === 'new-profit-data');
    
    console.log('📊 筛选出的毛利数据记录数:', profitRecords.length);
    console.log('📊 毛利数据记录详情:', profitRecords);
    
    // 如果有毛利数据表格记录，直接使用表格中的字段
    if (profitRecords.length > 0) {
      // 按周期分组
      profitRecords.forEach(record => {
        const period = record.period;
        if (!periodMap[period]) {
          periodMap[period] = [];
        }
        periodMap[period].push(record);
      });
      
      // 计算每个周期的汇总数据
      return Object.entries(periodMap).map(([period, records]) => {
        // 直接从表格中获取字段值
        const firstRecord = records[0];
        
        // 尝试不同的字段名格式
        const getFieldValue = (fieldNames: string[]) => {
          for (const fieldName of fieldNames) {
            if ((firstRecord as any).hasOwnProperty(fieldName)) {
              return (firstRecord as any)[fieldName];
            }
          }
          return 0;
        };
        
        // 实际销售额
        const actualSalesRevenue = getFieldValue(['实际销售额', '实际销售', '销售额', '销售']);
        
        // 实际毛利额
        const actualGrossProfitAmount = getFieldValue(['实际毛利额', '实际毛利', '毛利额', '毛利']);
        
        // 系统实际毛利率
        const systemActualGrossProfitMargin = getFieldValue(['系统实际毛利率', '系统毛利率', '实际毛利率', '毛利率']);
        
        // 推广费用
        const promotionFee = getFieldValue(['推广费用', '推广费', '广告费', '广告费用']);
        
        // 推广费用占比
        const promotionFeeProportion = getFieldValue(['推广费用占比', '推广费占比', '广告费用占比', '广告费占比']);
        
        // 其它费用占比
        const otherExpensesProportion = getFieldValue(['其它费用占比', '其他费用占比', '费用占比']);
        
        // 实际新毛利额
        const actualNewGrossProfitAmount = getFieldValue(['实际新毛利额', '实际新毛利', '新毛利额', '新毛利']);
        
        // 实际新毛利率
        const actualNewGrossProfitMargin = getFieldValue(['实际新毛利率', '实际新毛利', '新毛利率', '新毛利']);
        
        return {
          period,
          actualSalesRevenue,
          actualGrossProfitAmount,
          systemActualGrossProfitMargin,
          promotionFee,
          promotionFeeProportion,
          otherExpensesProportion,
          actualNewGrossProfitMargin,
          actualNewGrossProfitAmount,
          recordCount: records.length
        };
      }).sort((a, b) => a.period.localeCompare(b.period));
    } 
    // 如果没有毛利数据表格记录，使用原有计算逻辑
    else {
      // 按周期分组，计算每个周期的新毛利
      const periodMap: Record<string, ProfitRecord[]> = {};
      
      // 只使用未来女王项目的数据，即带有sheetType标记的数据
      const futureQueenRecords = data.filter(record => (record as any).sheetType !== undefined && (record as any).sheetType === 'new-profit-data');
      
      futureQueenRecords.forEach(record => {
        if (!periodMap[record.period]) {
          periodMap[record.period] = [];
        }
        periodMap[record.period].push(record);
      });
      
      // 计算每个周期的汇总数据
      return Object.entries(periodMap).map(([period, records]) => {
        const totalRevenue = records.reduce((sum, r) => sum + r.revenue, 0);
        const totalAdSpend = records.reduce((sum, r) => sum + r.adSpend, 0);
        const totalManualCost = records.reduce((sum, r) => sum + r.manualCost, 0);
        const totalSystemProfit = records.reduce((sum, r) => sum + r.systemProfitInput, 0);
        
        // 计算用户要求的新毛利指标
        const actualSalesRevenue = totalRevenue;
        const actualGrossProfitAmount = totalSystemProfit;
        const systemActualGrossProfitMargin = totalRevenue > 0 ? (totalSystemProfit / totalRevenue) * 100 : 0;
        const promotionFee = totalAdSpend;
        const promotionFeeProportion = totalRevenue > 0 ? (totalAdSpend / totalRevenue) * 100 : 0;
        const otherExpensesProportion = totalRevenue > 0 ? (totalManualCost / totalRevenue) * 100 : 0;
        const actualNewGrossProfitAmount = totalSystemProfit - totalAdSpend;
        const actualNewGrossProfitMargin = totalRevenue > 0 ? (actualNewGrossProfitAmount / totalRevenue) * 100 : 0;
        
        return {
          period,
          actualSalesRevenue,
          actualGrossProfitAmount,
          systemActualGrossProfitMargin,
          promotionFee,
          promotionFeeProportion,
          otherExpensesProportion,
          actualNewGrossProfitMargin,
          actualNewGrossProfitAmount,
          recordCount: records.length
        };
      }).sort((a, b) => a.period.localeCompare(b.period));
    }
  }, [data]);

  return (
    <div className="space-y-6 lg:space-y-8 pb-10">
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm">
        <div className="flex flex-col space-y-2">
          <h2 className="text-xl font-black text-slate-900">未来女王 - 新毛利数据</h2>
          <p className="text-slate-500 text-sm">查看各周期的毛利分析数据</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[1200px]">
            <thead className="bg-slate-50 text-slate-400 text-xs font-black uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4">周期</th>
                <th className="px-6 py-4 text-right">实际销售额</th>
                <th className="px-6 py-4 text-right">实际毛利额</th>
                <th className="px-6 py-4 text-right">系统实际毛利率</th>
                <th className="px-6 py-4 text-right">推广费用</th>
                <th className="px-6 py-4 text-right">推广费用占比</th>
                <th className="px-6 py-4 text-right">其它费用占比</th>
                <th className="px-6 py-4 text-right">实际新毛利率</th>
                <th className="px-6 py-4 text-right">实际新毛利额</th>
                <th className="px-6 py-4 text-center">记录数</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profitData.map((item, index) => (
                <tr key={item.period} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-5 font-bold text-slate-700">{item.period}</td>
                  <td className="px-6 py-5 text-right font-bold text-slate-600">¥{item.actualSalesRevenue.toLocaleString()}</td>
                  <td className="px-6 py-5 text-right font-black text-indigo-600">¥{item.actualGrossProfitAmount.toLocaleString()}</td>
                  <td className="px-6 py-5 text-right">
                    <span className={`px-3 py-1 rounded-full text-xs font-black ${item.systemActualGrossProfitMargin < 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-700'}`}>
                      {item.systemActualGrossProfitMargin.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right font-semibold text-slate-600">¥{item.promotionFee.toLocaleString()}</td>
                  <td className="px-6 py-5 text-right">
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-slate-50 text-slate-700">
                      {item.promotionFeeProportion.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-slate-50 text-slate-700">
                      {item.otherExpensesProportion.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <span className={`px-3 py-1 rounded-full text-xs font-black ${item.actualNewGrossProfitMargin < 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-700'}`}>
                      {item.actualNewGrossProfitMargin.toFixed(1)}%
                    </span>
                  </td>
                  <td className={`px-6 py-5 text-right font-black ${item.actualNewGrossProfitAmount < 0 ? 'text-rose-600' : 'text-slate-800'}`}>
                    ¥{item.actualNewGrossProfitAmount.toLocaleString()}
                  </td>
                  <td className="px-6 py-5 text-center text-sm font-bold text-slate-600">{item.recordCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {profitData.length === 0 && (
          <div className="py-12 flex flex-col items-center justify-center">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 mb-4">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
            </div>
            <p className="text-slate-400 font-bold text-lg">暂无毛利数据</p>
            <p className="text-slate-400 text-sm mt-2">请先导入数据以查看毛利分析</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FutureQueenNewProfitData;