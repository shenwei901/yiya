import React, { useState, useMemo } from 'react';
import { RawRecord } from '../types';

interface FutureQueenPromotionDataProps {
  data: RawRecord[];
}

// 推广数据分组标签
const PROMOTION_GROUP_LABELS = [
  '关键词推广',
  '人群推广',
  '全站推广',
  '超级短视频'
];

// 各推广类型的指标映射
const PROMOTION_METRICS = {
  '关键词推广': ['花费', '点击率', '平均点击花费', '总成交金额', '投入产出比'],
  '人群推广': ['花费', '点击率', '平均点击花费', '总成交金额', '投入产出比'],
  '全站推广': ['花费', '总成交笔数', '总购物车数', '总成交金额', '投入产出比'],
  '超级短视频': ['花费', '点击率', '平均点击花费', '总成交金额', '投入产出比']
};

const FutureQueenPromotionData: React.FC<FutureQueenPromotionDataProps> = ({ data }) => {
  // 日期选择状态
  const [selectedDate, setSelectedDate] = useState<string>('all');
  
  // 格式化数值
  const formatValue = (value: any): string => {
    if (value === null || value === undefined || value === '') {
      return '-';
    }
    
    if (typeof value === 'number') {
      if (value < 1 && value > 0) {
        // 点击率（百分比）
        return `${(value * 100).toFixed(2)}%`;
      } else if (value === 0) {
        return '0';
      } else {
        // 其他数值
        return value.toLocaleString();
      }
    }
    
    return value.toString();
  };

  // 获取指定推广类型和指标的字段值
  const getPromotionMetricValue = (record: any, promotionType: string, metric: string) => {
    if (!record) return '';
    
    // 尝试不同的字段名格式
    const possibleFieldNames = [
      // 完整格式
      `${promotionType}_${metric}`,
      `${promotionType}${metric}`,
      
      // 简化格式
      `${promotionType.replace('推广', '')}_${metric}`,
      `${promotionType.replace('推广', '')}${metric}`,
      
      // 超级短视频特殊处理
      promotionType === '超级短视频' ? `短视频_${metric}` : undefined,
      promotionType === '超级短视频' ? `短视频${metric}` : undefined,
      
      // 无推广类型前缀
      metric
    ].filter(Boolean) as string[];
    
    // 遍历所有可能的字段名
    for (const fieldName of possibleFieldNames) {
      if (record.hasOwnProperty(fieldName)) {
        return record[fieldName];
      }
    }
    
    // 尝试模糊匹配
    for (const field in record) {
      if (record.hasOwnProperty(field)) {
        const fieldLower = field.toLowerCase();
        const promotionTypeLower = promotionType.toLowerCase();
        const metricLower = metric.toLowerCase();
        
        if (fieldLower.includes(promotionTypeLower) && fieldLower.includes(metricLower)) {
          return record[field];
        }
      }
    }
    
    return '';
  };

  // 获取所有唯一日期
  const allDates = useMemo(() => {
    const dates = new Set<string>();
    
    data.forEach(record => {
      if ((record as any).sheetType === 'promotion-data') {
        const date = (record as any).date || record.period;
        if (date) {
          dates.add(date.toString().trim());
        }
      }
    });
    
    return Array.from(dates).filter(Boolean).sort();
  }, [data]);

  // 按平台和店铺分组数据
  const groupedData = useMemo(() => {
    const result: Record<string, Record<string, RawRecord[]>> = {};
    
    const promotionRecords = data.filter(record => (record as any).sheetType === 'promotion-data');
    
    promotionRecords.forEach(record => {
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
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-4 lg:space-y-0">
          <div className="flex flex-col space-y-2">
            <h2 className="text-xl font-black text-slate-900">未来女王 - 推广数据</h2>
            <p className="text-slate-500 text-sm">查看各推广类型的详细数据</p>
          </div>
          <div className="flex items-center space-x-3">
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest">选择日期</span>
            <select 
              value={selectedDate} 
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:border-indigo-500 outline-none transition-all shadow-sm"
            >
              <option value="all">全部日期</option>
              {allDates.map(date => (
                <option key={date} value={date}>{date}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {Object.entries(groupedData).map(([platform, shops]) => (
        <div key={platform} className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <h3 className="text-lg font-bold text-slate-700 mb-4">{platform}</h3>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[2000px]">
              <thead>
                {/* 第一行：推广类型分组 */}
                <tr>
                  <th rowSpan={2} className="px-4 py-3 bg-slate-100 font-bold text-slate-800 text-center">
                    统计日期
                  </th>
                  
                  {/* 关键词推广 */}
                  <th colSpan={5} className="px-4 py-3 bg-gray-800 text-white font-bold text-center">
                    关键词推广
                  </th>
                  
                  {/* 人群推广 */}
                  <th colSpan={5} className="px-4 py-3 bg-red-700 text-white font-bold text-center">
                    人群推广
                  </th>
                  
                  {/* 全站推广 */}
                  <th colSpan={5} className="px-4 py-3 bg-pink-600 text-white font-bold text-center">
                    全站推广
                  </th>
                  
                  {/* 超级短视频 */}
                  <th colSpan={5} className="px-4 py-3 bg-blue-800 text-white font-bold text-center">
                    超级短视频
                  </th>
                </tr>
                
                {/* 第二行：具体指标 */}
                <tr className="bg-slate-50 text-slate-400 text-xs font-black uppercase tracking-widest">
                  {/* 关键词推广指标 */}
                  <th className="px-4 py-3 text-right">花费</th>
                  <th className="px-4 py-3 text-right">点击率</th>
                  <th className="px-4 py-3 text-right">平均点击花费</th>
                  <th className="px-4 py-3 text-right">总成交金额</th>
                  <th className="px-4 py-3 text-right">投入产出比</th>
                  
                  {/* 人群推广指标 */}
                  <th className="px-4 py-3 text-right">花费</th>
                  <th className="px-4 py-3 text-right">点击率</th>
                  <th className="px-4 py-3 text-right">平均点击花费</th>
                  <th className="px-4 py-3 text-right">总成交金额</th>
                  <th className="px-4 py-3 text-right">投入产出比</th>
                  
                  {/* 全站推广指标 */}
                  <th className="px-4 py-3 text-right">花费</th>
                  <th className="px-4 py-3 text-right">总成交笔数</th>
                  <th className="px-4 py-3 text-right">总购物车数</th>
                  <th className="px-4 py-3 text-right">总成交金额</th>
                  <th className="px-4 py-3 text-right">投入产出比</th>
                  
                  {/* 超级短视频指标 */}
                  <th className="px-4 py-3 text-right">花费</th>
                  <th className="px-4 py-3 text-right">点击率</th>
                  <th className="px-4 py-3 text-right">平均点击花费</th>
                  <th className="px-4 py-3 text-right">总成交金额</th>
                  <th className="px-4 py-3 text-right">投入产出比</th>
                </tr>
              </thead>
              
              <tbody className="divide-y divide-slate-100">
                {Object.entries(shops).map(([shopName, shopData]) => (
                  <React.Fragment key={shopName}>
                    {/* 店铺名称行 */}
                    <tr className="bg-slate-900 text-white">
                      <td className="px-4 py-3 font-bold text-sm uppercase tracking-wider" colSpan={21}>
                        {shopName}
                      </td>
                    </tr>
                    
                    {/* 店铺数据行 */}
                    {shopData.map((record, index) => {
                      const date = (record as any).date || record.period;
                      
                      return (
                        <tr key={index} className="hover:bg-slate-50 transition-colors">
                          {/* 统计日期 */}
                          <td className="px-4 py-3 font-semibold text-slate-700">
                            {date}
                          </td>
                          
                          {/* 关键词推广数据 */}
                          <td className="px-4 py-3 text-right font-semibold text-rose-600">
                            {formatValue(getPromotionMetricValue(record, '关键词推广', '花费'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '关键词推广', '点击率'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '关键词推广', '平均点击花费'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '关键词推广', '总成交金额'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '关键词推广', '投入产出比'))}
                          </td>
                          
                          {/* 人群推广数据 */}
                          <td className="px-4 py-3 text-right font-semibold text-rose-600">
                            {formatValue(getPromotionMetricValue(record, '人群推广', '花费'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '人群推广', '点击率'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '人群推广', '平均点击花费'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '人群推广', '总成交金额'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '人群推广', '投入产出比'))}
                          </td>
                          
                          {/* 全站推广数据 */}
                          <td className="px-4 py-3 text-right font-semibold text-rose-600">
                            {formatValue(getPromotionMetricValue(record, '全站推广', '花费'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '全站推广', '总成交笔数'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '全站推广', '总购物车数'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '全站推广', '总成交金额'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '全站推广', '投入产出比'))}
                          </td>
                          
                          {/* 超级短视频数据 */}
                          <td className="px-4 py-3 text-right font-semibold text-rose-600">
                            {formatValue(getPromotionMetricValue(record, '超级短视频', '花费'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '超级短视频', '点击率'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '超级短视频', '平均点击花费'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '超级短视频', '总成交金额'))}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {formatValue(getPromotionMetricValue(record, '超级短视频', '投入产出比'))}
                          </td>
                        </tr>
                      );
                    })}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      
      {Object.keys(groupedData).length === 0 && (
        <div className="bg-white p-12 rounded-[2.5rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 mb-4">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
          </div>
          <p className="text-slate-400 font-bold text-lg">暂无推广数据</p>
          <p className="text-slate-400 text-sm mt-2">请先导入包含推广数据工作表的Excel文件</p>
        </div>
      )}
      
      {/* 原始数据预览表格 */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm">
        <h3 className="text-lg font-bold text-slate-700 mb-4">原始数据预览</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-100">
                <th className="px-4 py-3 font-bold text-slate-800">记录索引</th>
                <th className="px-4 py-3 font-bold text-slate-800">店铺名称</th>
                <th className="px-4 py-3 font-bold text-slate-800">日期</th>
                <th className="px-4 py-3 font-bold text-slate-800">平台</th>
                <th className="px-4 py-3 font-bold text-slate-800">工作表类型</th>
                <th className="px-4 py-3 font-bold text-slate-800">数据</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.filter(record => (record as any).sheetType === 'promotion-data').map((record, index) => (
                <tr key={index} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-700">{index}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{record.shopName}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{(record as any).date || record.period}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{record.platform}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">{(record as any).sheetType}</td>
                  <td className="px-4 py-3 font-semibold text-slate-700">
                    <pre className="text-xs text-slate-600 whitespace-pre-wrap">{JSON.stringify(record, null, 2)}</pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FutureQueenPromotionData;