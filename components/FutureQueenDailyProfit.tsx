import React, { useState, useMemo, useRef, useEffect } from 'react';
import { RawRecord } from '../types';

interface FutureQueenDailyProfitProps {
  data: RawRecord[];
}

// 用户指定的固定表头 - 严格按照要求设置
const FIXED_HEADERS = [
  '日期',
  '店铺',
  '发货总金额',
  '订单毛利',
  '邮资成本',
  '佣金成本',
  '总利润',
  '每日推广费用',
  '其它费用占比3%',
  '扣除推广费后利润',
  '货品总成本',
  '退货总金额',
  '退货总成本',
  '邮资收入',
  '系统发货但平台退款金额',
  '订单毛利率%',
  '货品毛利',
  '货品毛利率%'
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

const FutureQueenDailyProfit: React.FC<FutureQueenDailyProfitProps> = ({ data }) => {
  // 只过滤出每日系统毛利数据
  const dailyProfitData = React.useMemo(() => {
    return data.filter(record => (record as any).sheetType === 'daily-profit');
  }, [data]);

  // 调试：查看过滤后的数据
  React.useEffect(() => {
    console.log('📊 过滤后的每日系统毛利数据:', dailyProfitData);
  }, [dailyProfitData]);

  // 提取所有可用的日期
  const availableDates = useMemo(() => {
    const dates = [...new Set(dailyProfitData.map(record => (record as any).date).filter(Boolean))];
    return dates.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  }, [dailyProfitData]);

  // 日期筛选状态
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [selectAllDates, setSelectAllDates] = useState(true);
  // 日期选择器弹框状态
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const dateDropdownRef = useRef<HTMLDivElement>(null);

  // 按日期筛选数据
  const filteredData = useMemo(() => {
    if (selectAllDates || selectedDates.length === 0) {
      return dailyProfitData;
    }
    return dailyProfitData.filter(record => selectedDates.includes((record as any).date));
  }, [dailyProfitData, selectedDates, selectAllDates]);

  // 确保全选状态与已选择日期数量同步
  useEffect(() => {
    if (selectedDates.length === availableDates.length && availableDates.length > 0) {
      setSelectAllDates(true);
    } else if (selectedDates.length > 0 && selectedDates.length < availableDates.length) {
      setSelectAllDates(false);
    }
  }, [selectedDates, availableDates]);

  // 按日期排序数据
  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
      const dateA = new Date((a as any).date || '');
      const dateB = new Date((b as any).date || '');
      return dateA.getTime() - dateB.getTime();
    });
  }, [filteredData]);

  // 获取表头（除了日期和店铺，单独显示）
  const headers = FIXED_HEADERS.slice(2);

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

    let totalDeliveryAmount = 0;
    let totalOrderProfit = 0;
    let totalPostageCost = 0;
    let totalCommissionCost = 0;
    let totalProfit = 0;
    let totalDailyPromotionCost = 0;
    let totalPromotionDeductedProfit = 0;

    sortedData.forEach(record => {
      const data = record as any;
      totalDeliveryAmount += Number(data['发货总金额']) || 0;
      totalOrderProfit += Number(data['订单毛利']) || 0;
      totalPostageCost += Number(data['邮资成本']) || 0;
      totalCommissionCost += Number(data['佣金成本']) || 0;
      totalProfit += Number(data['总利润']) || 0;
      const dailyPromotionCost = Number(data['每日推广费用']) || 0;
      totalDailyPromotionCost += dailyPromotionCost;
      // 扣除推广费后利润：优先使用原始数据，如果原始数据没有才计算
      const promotionDeductedProfit = data['扣除推广费后利润'] !== undefined && data['扣除推广费后利润'] !== null
        ? Number(data['扣除推广费后利润']) || 0
        : (Number(data['总利润']) || 0) - dailyPromotionCost;
      totalPromotionDeductedProfit += promotionDeductedProfit;
    });

    return {
      totalDeliveryAmount,
      totalOrderProfit,
      totalPostageCost,
      totalCommissionCost,
      totalProfit,
      totalDailyPromotionCost,
      totalPromotionDeductedProfit
    };
  }, [sortedData]);

  return (
    <div className="space-y-6 pb-10">
      {/* 页面标题和统计信息 */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-soft-xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 mb-1">未来女王 - 每日系统毛利</h2>
            <p className="text-slate-500 text-sm">查看每日系统毛利的详细数据</p>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 mb-8">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-5 rounded-2xl border border-blue-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">总发货金额</p>
                  <h3 className="text-2xl font-bold text-slate-900">¥{keyMetrics.totalDeliveryAmount.toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-5 rounded-2xl border border-green-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">总订单毛利</p>
                  <h3 className="text-2xl font-bold text-slate-900">¥{keyMetrics.totalOrderProfit.toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-violet-50 p-5 rounded-2xl border border-purple-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">总邮资成本</p>
                  <h3 className="text-2xl font-bold text-slate-900">¥{keyMetrics.totalPostageCost.toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-amber-50 to-yellow-50 p-5 rounded-2xl border border-amber-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">总利润</p>
                  <h3 className="text-2xl font-bold text-slate-900">¥{keyMetrics.totalProfit.toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-red-50 to-rose-50 p-5 rounded-2xl border border-red-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">每日推广费用</p>
                  <h3 className="text-2xl font-bold text-slate-900">¥{keyMetrics.totalDailyPromotionCost.toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-teal-50 to-cyan-50 p-5 rounded-2xl border border-teal-100 shadow-sm">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">扣除推广费后利润</p>
                  <h3 className="text-2xl font-bold text-slate-900">¥{keyMetrics.totalPromotionDeductedProfit.toLocaleString()}</h3>
                </div>
                <div className="w-10 h-10 bg-teal-100 rounded-full flex items-center justify-center">
                  <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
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
                {/* 日期作为第一列 */}
                <th className="px-6 py-4 text-left font-semibold text-sm text-slate-700 bg-white sticky left-0 z-10 border-r border-slate-200 shadow-sm whitespace-nowrap">
                  日期
                </th>
                {/* 店铺作为第二列 */}
                <th className="px-6 py-4 text-left font-semibold text-sm text-slate-700 bg-white sticky left-[120px] z-10 border-r border-slate-200 shadow-sm whitespace-nowrap">
                  店铺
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
                      {/* 日期 */}
                      <td className="px-6 py-4 text-left bg-white sticky left-0 z-10 border-r border-slate-200 group-hover:bg-slate-50 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 rounded-full bg-indigo-600"></div>
                          <span className="font-semibold text-sm text-slate-800">{recordData.date || '-'}</span>
                        </div>
                      </td>
                      {/* 店铺 */}
                      <td className="px-6 py-4 text-left bg-white sticky left-[120px] z-10 border-r border-slate-200 group-hover:bg-slate-50 whitespace-nowrap">
                        <span className="font-semibold text-sm text-slate-800">{recordData.shopName || '-'}</span>
                      </td>
                      {/* 其他数据列 */}
                      {headers.map((header, colIndex) => {
                        let value = recordData[header];
                        
                        // 计算订单毛利率%
                        if (header === '订单毛利率%') {
                          // 优先使用原始数据中的值
                          if (recordData['订单毛利率%'] !== undefined && recordData['订单毛利率%'] !== null) {
                            value = recordData['订单毛利率%'];
                          } else {
                            const orderProfit = Number(recordData['订单毛利']) || 0;
                            const totalAmount = Number(recordData['发货总金额']) || 0;
                            if (totalAmount > 0) {
                              value = `${((orderProfit / totalAmount) * 100).toFixed(2)}%`;
                            } else {
                              value = '-';
                            }
                          }
                        } else if (header === '货品毛利率%') {
                          // 优先使用原始数据中的值
                          if (recordData['货品毛利率%'] !== undefined && recordData['货品毛利率%'] !== null) {
                            value = recordData['货品毛利率%'];
                          } else {
                            const goodsProfit = Number(recordData['货品毛利']) || 0;
                            const goodsCost = Number(recordData['货品总成本']) || 0;
                            if (goodsCost > 0) {
                              value = `${((goodsProfit / goodsCost) * 100).toFixed(2)}%`;
                            } else {
                              value = '-';
                            }
                          }
                        } else if (header === '每日推广费用') {
                          // 每日推广费用：从每日推广费用字段获取，或默认为0
                          value = Number(recordData['每日推广费用']) || 0;
                        } else if (header === '其它费用占比3%') {
                          // 其它费用占比3%：发货总金额 * 3%
                          const deliveryAmount = Number(recordData['发货总金额']) || 0;
                          value = deliveryAmount * 0.03;
                        } else if (header === '扣除推广费后利润') {
                          // 扣除推广费后利润：优先使用原始数据，如果原始数据没有才计算
                          if (recordData['扣除推广费后利润'] !== undefined && recordData['扣除推广费后利润'] !== null) {
                            value = Number(recordData['扣除推广费后利润']) || 0;
                          } else {
                            const totalProfit = Number(recordData['总利润']) || 0;
                            const dailyPromotionCost = Number(recordData['每日推广费用']) || 0;
                            value = totalProfit - dailyPromotionCost;
                          }
                        }
                        
                        // 为关键指标添加特殊样式
                        const isKeyMetric = ['发货总金额', '订单毛利', '总利润', '每日推广费用', '扣除推广费后利润', '货品毛利'].includes(header);
                        return (
                          <td 
                            key={colIndex} 
                            className={`px-6 py-4 text-right text-sm transition-colors whitespace-nowrap ${isKeyMetric ? 'font-semibold text-slate-800 group-hover:bg-slate-50/50' : 'text-slate-700 group-hover:bg-slate-50/50'}`}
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
                      <p className="text-sm font-medium">暂无每日系统毛利数据</p>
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

export default FutureQueenDailyProfit;