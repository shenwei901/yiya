import React, { useState, useMemo, useRef, useEffect } from 'react';
import { RawRecord } from '../types';

interface FutureQueenShopDataProps {
  data: RawRecord[];
}

// 用户指定的固定表头 - 严格按照要求设置
const FIXED_HEADERS = [
  '统计日期',
  '访客数',
  '浏览量',
  '平均停留时长',
  '跳失率',
  '商品收藏买家数',
  '加购人数',
  '支付金额',
  '支付买家数',
  '下单转化率',
  '支付转化率',
  '客单价',
  'UV价值',
  '成功退款金额',
  '描述相符评分',
  '物流服务评分',
  '服务态度评分',
  '会员总数',
  '新增会员数',
  '活跃会员数',
  '会员成交金额',
  '会员成交人数',
  '退款率',
  '推广费',
  '推广成交',
  '推广占比',
  '投产比',
  '去退后推广占比'
];

// 格式化数字，添加千位分隔符
const formatNumber = (value: any): string => {
  if (value === undefined || value === null || value === '-') return '-';
  if (typeof value === 'number') {
    return value.toLocaleString('zh-CN');
  }
  if (typeof value === 'string') {
    // 如果是百分比字符串，保持不变
    if (value.includes('%')) return value;
    // 尝试将字符串转换为数字
    const numValue = parseFloat(value.replace(/,/g, ''));
    if (!isNaN(numValue)) {
      return numValue.toLocaleString('zh-CN');
    }
  }
  return String(value);
};

// 格式化金额，添加货币符号
const formatCurrency = (value: any): string => {
  if (value === undefined || value === null || value === '-') return '-';
  if (typeof value === 'number') {
    return `¥${value.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return formatNumber(value);
};

const FutureQueenShopData: React.FC<FutureQueenShopDataProps> = ({ data }) => {
  // 只过滤出店铺数据工作表的数据
  const shopData = React.useMemo(() => {
    return data.filter(record => (record as any).sheetType === 'shop-data');
  }, [data]);

  // 提取所有可用的日期
  const availableDates = useMemo(() => {
    const dates = [...new Set(shopData.map(record => (record as any).date).filter(Boolean))];
    return dates.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  }, [shopData]);

  // 日期筛选状态
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [selectAllDates, setSelectAllDates] = useState(true);
  // 日期选择器弹框状态
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const dateDropdownRef = useRef<HTMLDivElement>(null);

  // 按日期筛选数据
  const filteredData = useMemo(() => {
    if (selectAllDates || selectedDates.length === 0) {
      return shopData;
    }
    return shopData.filter(record => selectedDates.includes((record as any).date));
  }, [shopData, selectedDates, selectAllDates]);

  // 按日期排序数据
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const dateA = new Date((a as any).date || '');
      const dateB = new Date((b as any).date || '');
      return dateA.getTime() - dateB.getTime();
    });
  }, [filteredData]);

  // 获取表头（除了统计日期，单独显示）
  const headers = FIXED_HEADERS.slice(1);

  // 处理日期选择
  const handleDateToggle = (date: string) => {
    setSelectedDates(prev => {
      if (prev.includes(date)) {
        return prev.filter(d => d !== date);
      } else {
        return [...prev, date];
      }
    });
    if (selectAllDates) {
      setSelectAllDates(false);
    }
  };

  // 处理全选/取消全选
  const handleSelectAllToggle = () => {
    setSelectAllDates(!selectAllDates);
    // 如果全选，选择所有可用日期；否则清空选择
    if (!selectAllDates) {
      setSelectedDates(availableDates);
    } else {
      setSelectedDates([]);
    }
  };

  // 点击外部关闭下拉框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(event.target as Node)) {
        setDateDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // 处理单个日期选择
  const handleSingleDateToggle = (date: string) => {
    setSelectedDates(prev => {
      if (prev.includes(date)) {
        return prev.filter(d => d !== date);
      } else {
        return [...prev, date];
      }
    });
    if (selectAllDates) {
      setSelectAllDates(false);
    }
  };

  // 计算关键指标的平均值和总和
  const keyMetrics = useMemo(() => {
    if (sortedData.length === 0) return null;

    let totalVisitors = 0;
    let totalPageViews = 0;
    let totalRevenue = 0;
    let totalAdSpend = 0;
    let totalPayments = 0;

    sortedData.forEach(record => {
      const data = record as any;
      totalVisitors += Number(data['访客数']) || 0;
      totalPageViews += Number(data['浏览量']) || 0;
      totalRevenue += Number(data['支付金额']) || 0;
      totalAdSpend += Number(data['推广费']) || 0;
      totalPayments += Number(data['支付买家数']) || 0;
    });

    return {
      avgVisitors: totalVisitors / sortedData.length,
      avgPageViews: totalPageViews / sortedData.length,
      totalRevenue,
      totalAdSpend,
      avgConversionRate: (totalPayments / totalVisitors) * 100,
      roi: totalAdSpend > 0 ? totalRevenue / totalAdSpend : 0
    };
  }, [sortedData]);

  return (
    <div className="space-y-6 pb-10">
      {/* 页面标题和统计信息 */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-soft-xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-1">未来女王 - 店铺数据</h2>
            <p className="text-slate-500 text-sm">查看店铺数据工作表中的所有详细运营数据</p>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center space-x-3">
            <span className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-full text-xs font-bold flex items-center">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              共 {sortedData.length} 条记录
            </span>
          </div>
        </div>

        {/* 关键指标卡片 */}
        {keyMetrics && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-5 rounded-2xl border border-blue-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">平均访客数</p>
                  <h3 className="text-2xl font-bold text-slate-900">{Math.round(keyMetrics.avgVisitors).toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-5 rounded-2xl border border-green-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">平均浏览量</p>
                  <h3 className="text-2xl font-bold text-slate-900">{Math.round(keyMetrics.avgPageViews).toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-violet-50 p-5 rounded-2xl border border-purple-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">总支付金额</p>
                  <h3 className="text-2xl font-bold text-slate-900">¥{keyMetrics.totalRevenue.toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-amber-50 to-yellow-50 p-5 rounded-2xl border border-amber-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">投产比 (ROI)</p>
                  <h3 className="text-2xl font-bold text-slate-900">{keyMetrics.roi.toFixed(2)}:1</h3>
                </div>
                <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 日期筛选器 */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">日期筛选</h3>
          <div className="flex flex-col sm:flex-row gap-4">
            {/* 全选按钮 */}
            <button
              onClick={handleSelectAllToggle}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                selectAllDates
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {selectAllDates ? '取消全选' : '全选'}
            </button>
            
            {/* 日期下拉弹框选择 */}
            <div className="flex-1 relative" ref={dateDropdownRef}>
              {/* 下拉按钮 */}
              <button
                onClick={() => setDateDropdownOpen(!dateDropdownOpen)}
                className="w-full px-4 py-3 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white flex justify-between items-center"
              >
                <span>
                  {selectAllDates 
                    ? '全部日期' 
                    : selectedDates.length > 0 
                      ? `已选择 ${selectedDates.length} 个日期` 
                      : '请选择日期'}
                </span>
                <svg 
                  className={`w-4 h-4 text-slate-500 transition-transform ${dateDropdownOpen ? 'transform rotate-180' : ''}`} 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              
              {/* 下拉菜单 */}
              {dateDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg border border-slate-200 shadow-lg max-h-60 overflow-y-auto z-20">
                  <div className="p-3 border-b border-slate-100">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={selectAllDates}
                        onChange={(e) => {
                          e.stopPropagation();
                          handleSelectAllToggle();
                        }}
                        className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
                      />
                      <label 
                        className="text-sm font-medium text-slate-700 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectAllToggle();
                        }}
                      >全选</label>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {availableDates.map(date => (
                      <div 
                        key={date} 
                        className="p-3 hover:bg-slate-50 cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSingleDateToggle(date);
                        }}
                      >
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={selectAllDates || selectedDates.includes(date)}
                            readOnly
                            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer pointer-events-none"
                          />
                          <label 
                            className="text-sm font-medium text-slate-700 cursor-pointer"
                            onClick={(e) => e.stopPropagation()}
                          >{date}</label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 数据表格 */}
        <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white">
          <table className="w-full min-w-[2000px] border-collapse">
            <thead className="bg-gradient-to-r from-slate-50 to-slate-100">
              <tr className="border-b-2 border-slate-200">
                {/* 统计日期作为第一列 */}
                <th className="px-6 py-4 text-left font-semibold text-sm text-slate-700 bg-white sticky left-0 z-10 border-r border-slate-200 shadow-sm whitespace-nowrap">
                  统计日期
                </th>
                {/* 其他表头 */}
                {headers.map((header, index) => (
                  <th 
                    key={index} 
                    className="px-6 py-4 text-right font-semibold text-sm text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap"
                    style={{ minWidth: '100px' }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedData.length > 0 ? (
                sortedData.map((record, rowIndex) => {
                  const recordData = record as any;
                  return (
                    <tr 
                      key={`${recordData.shopName}-${recordData.date}`} 
                      className={`hover:bg-slate-50 transition-colors group`}
                    >
                      {/* 统计日期 */}
                      <td className="px-6 py-4 text-left bg-white sticky left-0 z-10 border-r border-slate-200 group-hover:bg-slate-50 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 rounded-full bg-indigo-600"></div>
                          <span className="font-semibold text-sm text-slate-800">{recordData.date || '-'}</span>
                        </div>
                      </td>
                      {/* 其他数据列 */}
                      {headers.map((header, colIndex) => {
                        let value = recordData[header];
                        
                        // 计算特殊字段
                        if (header === '推广占比') {
                          // 推广费用/支付金额
                          const adSpend = Number(recordData['推广费']) || 0;
                          const revenue = Number(recordData['支付金额']) || 0;
                          if (revenue > 0) {
                            value = `${((adSpend / revenue) * 100).toFixed(2)}%`;
                          } else {
                            value = '-';
                          }
                        } else if (header === '投产比') {
                          // 推广成交/推广费
                          const promotionSales = Number(recordData['推广成交']) || 0;
                          const adSpend = Number(recordData['推广费']) || 0;
                          if (adSpend > 0) {
                            value = `${(promotionSales / adSpend).toFixed(2)}`;
                          } else {
                            value = '-';
                          }
                        } else if (header === '去退后推广占比') {
                          // 推广费/(支付金额-成功退款金额)
                          const adSpend = Number(recordData['推广费']) || 0;
                          const revenue = Number(recordData['支付金额']) || 0;
                          const refund = Number(recordData['成功退款金额']) || 0;
                          const netRevenue = revenue - refund;
                          if (netRevenue > 0) {
                            value = `${((adSpend / netRevenue) * 100).toFixed(2)}%`;
                          } else {
                            value = '-';
                          }
                        }
                        
                        // 为关键指标添加特殊样式
                        const isKeyMetric = ['支付金额', '推广费', '访客数', '浏览量'].includes(header);
                        return (
                          <td 
                            key={colIndex} 
                            className={`px-6 py-4 text-right text-sm transition-colors whitespace-nowrap ${
                              isKeyMetric 
                                ? 'font-semibold text-slate-800 group-hover:bg-slate-50/50'
                                : 'text-slate-700 group-hover:bg-slate-50/50'
                            }`}
                          >
                            {formatNumber(value)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td 
                    colSpan={FIXED_HEADERS.length} 
                    className="px-6 py-16 text-center text-slate-500"
                  >
                    <div className="flex flex-col items-center justify-center">
                      <svg className="w-16 h-16 text-slate-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-sm font-medium">暂无店铺数据工作表的数据</p>
                      <p className="text-xs text-slate-400 mt-2">请上传包含"店铺数据"工作表的Excel文件</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default FutureQueenShopData;