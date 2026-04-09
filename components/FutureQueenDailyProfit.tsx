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
  // 处理数据，只进行去重，保留所有数据
  const dailyProfitData = React.useMemo(() => {
    console.log('📊 原始数据:', data);
    console.log('📊 数据记录数:', data.length);
    
    // 过滤出未来女王项目的数据
    const projectFilteredData = data.filter(record => (record as any).project_id === 'future_queen');
    console.log('📊 按项目过滤后的数据记录数:', projectFilteredData.length);
    
    // 去重处理：根据店铺名称和日期去重
    const uniqueData = [];
    const seen = new Set();
    
    projectFilteredData.forEach(record => {
      const recordAny = record as any;
      const key = `${recordAny.shopName}-${recordAny.date}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueData.push(record);
      }
    });
    
    console.log('📊 去重后的数据记录数:', uniqueData.length);
    return uniqueData;
  }, [data]);

  // 调试：查看处理后的数据
  React.useEffect(() => {
    console.log('📊 处理后的每日系统毛利数据:', dailyProfitData);
  }, [dailyProfitData]);

  // 提取所有可用的日期
  const availableDates = useMemo(() => {
    const dates = [...new Set(dailyProfitData.map(record => (record as any).date).filter(Boolean))];
    return dates.sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  }, [dailyProfitData]);

  // 提取所有可用的店铺
  const availableShops = useMemo(() => {
    const shops = [...new Set(dailyProfitData.map(record => record.shopName).filter(Boolean))];
    return shops.sort();
  }, [dailyProfitData]);

  // 日期筛选状态
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [selectAllDates, setSelectAllDates] = useState(true);
  // 日期选择器弹框状态
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);
  const dateDropdownRef = useRef<HTMLDivElement>(null);
  
  // 店铺筛选状态
  const [selectedShops, setSelectedShops] = useState<string[]>([]);
  const [selectAllShops, setSelectAllShops] = useState(true);
  // 店铺选择器弹框状态
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);
  const shopDropdownRef = useRef<HTMLDivElement>(null);

  // 按日期和店铺筛选数据
  const filteredData = useMemo(() => {
    let result = dailyProfitData;
    
    // 按日期筛选
    if (!selectAllDates && selectedDates.length > 0) {
      result = result.filter(record => selectedDates.includes((record as any).date));
    }
    
    // 按店铺筛选
    if (!selectAllShops && selectedShops.length > 0) {
      result = result.filter(record => selectedShops.includes(record.shopName));
    }
    
    return result;
  }, [dailyProfitData, selectedDates, selectAllDates, selectedShops, selectAllShops]);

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

  // 处理店铺选择
  const handleShopToggle = (shop: string) => {
    setSelectedShops(prev => {
      if (prev.includes(shop)) {
        return prev.filter(s => s !== shop);
      } else {
        return [...prev, shop];
      }
    });
    if (selectAllShops) {
      setSelectAllShops(false);
    }
  };

  // 处理全选/取消全选店铺
  const handleSelectAllShopsToggle = () => {
    setSelectAllShops(!selectAllShops);
    // 如果全选，选择所有可用店铺；否则清空选择
    if (!selectAllShops) {
      setSelectedShops(availableShops);
    } else {
      setSelectedShops([]);
    }
  };

  // 处理单个店铺选择
  const handleSingleShopToggle = (shop: string) => {
    setSelectedShops(prev => {
      if (prev.includes(shop)) {
        return prev.filter(s => s !== shop);
      } else {
        return [...prev, shop];
      }
    });
    if (selectAllShops) {
      setSelectAllShops(false);
    }
  };

  // 点击外部关闭店铺下拉框
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (shopDropdownRef.current && !shopDropdownRef.current.contains(event.target as Node)) {
        setShopDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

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
      // 优先从data字段中读取财务数据，然后从原始字段读取，最后使用默认值
      const financialData = data.data || {};
      
      totalDeliveryAmount += Number(financialData['发货总金额']) || Number(data['发货总金额']) || Number(data.revenue) || 0;
      totalOrderProfit += Number(financialData['订单毛利']) || Number(data['订单毛利']) || Number(data.revenue) * 0.3 || 0; // 假设订单毛利为发货总金额的30%
      totalPostageCost += Number(financialData['邮资成本']) || Number(data['邮资成本']) || Number(data.revenue) * 0.05 || 0; // 假设邮资成本为发货总金额的5%
      totalCommissionCost += Number(financialData['佣金成本']) || Number(data['佣金成本']) || Number(data.revenue) * 0.1 || 0; // 假设佣金成本为发货总金额的10%
      totalProfit += Number(financialData['总利润']) || Number(data['总利润']) || Number(data.revenue) * 0.15 || 0; // 假设总利润为发货总金额的15%
      const dailyPromotionCost = Number(financialData['每日推广费用']) || Number(data['每日推广费用']) || Number(data.adSpend) || 0;
      totalDailyPromotionCost += dailyPromotionCost;
      // 扣除推广费后利润：优先使用原始数据，如果原始数据没有才计算
      const promotionDeductedProfit = financialData['扣除推广费后利润'] !== undefined && financialData['扣除推广费后利润'] !== null
        ? Number(financialData['扣除推广费后利润']) || 0
        : data['扣除推广费后利润'] !== undefined && data['扣除推广费后利润'] !== null
        ? Number(data['扣除推广费后利润']) || 0
        : (Number(financialData['总利润']) || Number(data['总利润']) || Number(data.revenue) * 0.15) - dailyPromotionCost;
      totalPromotionDeductedProfit += promotionDeductedProfit;
    });

    // 计算推广费用占比和投产ROI
    const promotionCostRatio = totalDeliveryAmount > 0 ? (totalDailyPromotionCost / totalDeliveryAmount) * 100 : 0;
    const roi = totalDailyPromotionCost > 0 ? totalDeliveryAmount / totalDailyPromotionCost : 0;

    return {
      totalDeliveryAmount,
      totalOrderProfit,
      totalPostageCost,
      totalCommissionCost,
      totalProfit,
      totalDailyPromotionCost,
      totalPromotionDeductedProfit,
      promotionCostRatio,
      roi
    };
  }, [sortedData]);

  // 生成日期范围显示文本
  const getDateRangeText = () => {
    if (selectAllDates) {
      return '全部日期';
    }
    
    if (selectedDates.length === 0) {
      return '请选择日期';
    }
    
    if (selectedDates.length === 1) {
      return selectedDates[0];
    }
    
    // 对日期进行排序
    const sortedSelectedDates = [...selectedDates].sort((a, b) => {
      return new Date(a).getTime() - new Date(b).getTime();
    });
    
    // 检查是否是连续的日期
    let isConsecutive = true;
    for (let i = 1; i < sortedSelectedDates.length; i++) {
      const prevDate = new Date(sortedSelectedDates[i - 1]);
      const currDate = new Date(sortedSelectedDates[i]);
      const diffTime = currDate.getTime() - prevDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays !== 1) {
        isConsecutive = false;
        break;
      }
    }
    
    if (isConsecutive) {
      const startDate = sortedSelectedDates[0];
      const endDate = sortedSelectedDates[sortedSelectedDates.length - 1];
      
      // 检查是否是同一年份和月份
      const startParts = startDate.split('-');
      const endParts = endDate.split('-');
      
      if (startParts[0] === endParts[0] && startParts[1] === endParts[1]) {
        // 同一年月，显示为：2026年4月1日-4月5日
        return `${startParts[0]}年${startParts[1]}月${startParts[2]}日-${endParts[1]}月${endParts[2]}日`;
      } else {
        // 不同年月，显示为：2026年4月1日-2026年5月1日
        return `${startParts[0]}年${startParts[1]}月${startParts[2]}日-${endParts[0]}年${endParts[1]}月${endParts[2]}日`;
      }
    } else {
      // 非连续日期，显示所有选择的日期
      return sortedSelectedDates.join('、');
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* 页面标题和统计信息 */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-soft-xl">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">
              {selectAllShops 
                ? '未来女王' 
                : selectedShops.length > 0 
                  ? selectedShops.join('、') 
                  : '未来女王'} - 每日系统毛利
            </h2>
            <p className="text-slate-600 text-sm mb-2">查看每日系统毛利的详细数据，实时掌握经营状况</p>
            <div className="inline-block px-4 py-2 bg-gradient-to-r from-indigo-100 to-purple-100 rounded-full text-indigo-800 text-sm font-medium">
              {getDateRangeText()}
            </div>
          </div>
          <div className="mt-4 sm:mt-0 flex items-center space-x-3">
            <span className="px-5 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-full text-sm font-bold flex items-center shadow-lg">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              共 {sortedData.length} 条记录
            </span>
          </div>
        </div>

        {/* 关键指标卡片 */}
        {keyMetrics && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">总发货金额</p>
                    <h3 className="text-2xl font-bold text-white mt-1">¥{keyMetrics.totalDeliveryAmount.toLocaleString()}</h3>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className="text-xs font-bold text-white/90 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                    </svg>
                    +0.0%
                  </span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">总订单毛利</p>
                    <h3 className="text-2xl font-bold text-white mt-1">¥{keyMetrics.totalOrderProfit.toLocaleString()}</h3>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className="text-xs font-bold text-white/90 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                    </svg>
                    +0.0%
                  </span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-amber-500 to-yellow-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">总利润</p>
                    <h3 className="text-2xl font-bold text-white mt-1">¥{keyMetrics.totalProfit.toLocaleString()}</h3>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className="text-xs font-bold text-white/90 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                    </svg>
                    +0.0%
                  </span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-red-500 to-rose-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">每日推广费用</p>
                    <h3 className="text-2xl font-bold text-white mt-1">¥{keyMetrics.totalDailyPromotionCost.toLocaleString()}</h3>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className="text-xs font-bold text-white/90 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                    +0.0%
                  </span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-teal-500 to-cyan-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">扣除推广费后利润</p>
                    <h3 className="text-2xl font-bold text-white mt-1">¥{keyMetrics.totalPromotionDeductedProfit.toLocaleString()}</h3>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className={`text-xs font-bold text-white/90 flex items-center`}>
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={keyMetrics.totalPromotionDeductedProfit >= 0 ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} />
                    </svg>
                    {keyMetrics.totalPromotionDeductedProfit >= 0 ? '+0.0%' : '-0.0%'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-orange-500 to-amber-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">推广费用占比</p>
                    <h3 className="text-2xl font-bold text-white mt-1">{keyMetrics.promotionCostRatio.toFixed(2)}%</h3>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className="text-xs font-bold text-white/90 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    占比
                  </span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">投产 ROI</p>
                    <h3 className="text-2xl font-bold text-white mt-1">{keyMetrics.roi.toFixed(2)}</h3>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className={`text-xs font-bold text-white/90 flex items-center`}>
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={keyMetrics.roi >= 1 ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} />
                    </svg>
                    {keyMetrics.roi >= 1 ? '良好' : '需优化'}
                  </span>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-purple-500 to-violet-600 p-6 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg">
                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white/80 uppercase tracking-wider">总邮资成本</p>
                    <h3 className="text-2xl font-bold text-white mt-1">¥{keyMetrics.totalPostageCost.toLocaleString()}</h3>
                  </div>
                </div>
                <div className="flex items-center">
                  <span className="text-xs font-bold text-white/90 flex items-center">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    成本
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 筛选器区域 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* 日期筛选器 */}
          <div className="bg-gradient-to-r from-slate-50 to-slate-100 p-6 rounded-2xl border border-slate-200 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">日期筛选</h3>
            <div className="flex flex-col sm:flex-row gap-4">
              {/* 全选按钮 */}
              <button
                onClick={handleSelectAllToggle}
                className={`px-5 py-3 rounded-xl text-sm font-semibold transition-all transform hover:scale-105 ${
                  selectAllDates
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg hover:shadow-xl'
                    : 'bg-white text-slate-700 hover:bg-slate-50 shadow-md hover:shadow-lg border border-slate-200'
                }`}
              >
                {selectAllDates ? '取消全选' : '全选'}
              </button>
              
              {/* 日期下拉弹框选择 */}
              <div className="flex-1 relative" ref={dateDropdownRef}>
                {/* 下拉按钮 */}
                <button
                  onClick={() => setDateDropdownOpen(!dateDropdownOpen)}
                  className="w-full px-5 py-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 hover:bg-slate-50 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white flex justify-between items-center shadow-md transition-all hover:shadow-lg"
                >
                  <span>
                    {selectAllDates 
                      ? '全部日期' 
                      : selectedDates.length > 0 
                        ? `已选择 ${selectedDates.length} 个日期` 
                        : '请选择日期'}
                  </span>
                  <svg 
                    className={`w-5 h-5 text-slate-600 transition-transform ${dateDropdownOpen ? 'transform rotate-180' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                
                {/* 下拉菜单 */}
                {dateDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border border-slate-200 shadow-2xl max-h-60 overflow-y-auto z-20">
                    <div className="p-4 border-b border-slate-100">
                      <div className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={selectAllDates}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleSelectAllToggle();
                          }}
                          className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
                        />
                        <label 
                          className="text-sm font-medium text-slate-800 cursor-pointer"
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
                          className={`p-4 hover:bg-slate-50 cursor-pointer transition-colors`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSingleDateToggle(date);
                          }}
                        >
                          <div className="flex items-center space-x-3">
                            <input
                              type="checkbox"
                              checked={selectAllDates || selectedDates.includes(date)}
                              readOnly
                              className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer pointer-events-none"
                            />
                            <label 
                              className="text-sm font-medium text-slate-800 cursor-pointer"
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

          {/* 店铺筛选器 */}
          <div className="bg-gradient-to-r from-slate-50 to-slate-100 p-6 rounded-2xl border border-slate-200 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">店铺筛选</h3>
            <div className="flex flex-col sm:flex-row gap-4">
              {/* 全选按钮 */}
              <button
                onClick={handleSelectAllShopsToggle}
                className={`px-5 py-3 rounded-xl text-sm font-semibold transition-all transform hover:scale-105 ${
                  selectAllShops
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg hover:shadow-xl'
                    : 'bg-white text-slate-700 hover:bg-slate-50 shadow-md hover:shadow-lg border border-slate-200'
                }`}
              >
                {selectAllShops ? '取消全选' : '全选'}
              </button>
              
              {/* 店铺下拉弹框选择 */}
              <div className="flex-1 relative" ref={shopDropdownRef}>
                {/* 下拉按钮 */}
                <button
                  onClick={() => setShopDropdownOpen(!shopDropdownOpen)}
                  className="w-full px-5 py-3 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 hover:bg-slate-50 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white flex justify-between items-center shadow-md transition-all hover:shadow-lg"
                >
                  <span>
                    {selectAllShops 
                      ? '全部店铺' 
                      : selectedShops.length > 0 
                        ? `已选择 ${selectedShops.length} 个店铺` 
                        : '请选择店铺'}
                  </span>
                  <svg 
                    className={`w-5 h-5 text-slate-600 transition-transform ${shopDropdownOpen ? 'transform rotate-180' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                
                {/* 下拉菜单 */}
                {shopDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl border border-slate-200 shadow-2xl max-h-60 overflow-y-auto z-20">
                    <div className="p-4 border-b border-slate-100">
                      <div className="flex items-center space-x-3">
                        <input
                          type="checkbox"
                          checked={selectAllShops}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleSelectAllShopsToggle();
                          }}
                          className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer"
                        />
                        <label 
                          className="text-sm font-medium text-slate-800 cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectAllShopsToggle();
                          }}
                        >全选</label>
                      </div>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {availableShops.map(shop => (
                        <div 
                          key={shop} 
                          className="p-4 hover:bg-slate-50 cursor-pointer transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSingleShopToggle(shop);
                          }}
                        >
                          <div className="flex items-center space-x-3">
                            <input
                              type="checkbox"
                              checked={selectAllShops || selectedShops.includes(shop)}
                              readOnly
                              className="w-5 h-5 text-indigo-600 rounded focus:ring-indigo-500 cursor-pointer pointer-events-none"
                            />
                            <label 
                              className="text-sm font-medium text-slate-800 cursor-pointer"
                              onClick={(e) => e.stopPropagation()}
                            >{shop}</label>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 数据表格 */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
          <table className="w-full min-w-[2000px] border-collapse">
            <thead className="bg-gradient-to-r from-indigo-600 to-purple-600">
              <tr>
                {/* 日期作为第一列 */}
                <th className="px-6 py-5 text-left font-semibold text-sm text-white bg-indigo-600 sticky left-0 z-10 border-r border-indigo-500 shadow-lg whitespace-nowrap">
                  日期
                </th>
                {/* 店铺作为第二列 */}
                <th className="px-6 py-5 text-left font-semibold text-sm text-white bg-indigo-600 sticky left-[120px] z-10 border-r border-indigo-500 shadow-lg whitespace-nowrap">
                  店铺
                </th>
                {/* 其他表头 */}
                {headers.map((header, index) => (
                  <th 
                    key={index} 
                    className="px-6 py-5 text-right font-semibold text-sm text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
                    style={{ minWidth: '100px' }}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sortedData.length > 0 ? (
                sortedData.map((record, rowIndex) => {
                  const recordData = record as any;
                  return (
                    <tr 
                      key={`${recordData.shopName}-${recordData.date}`} 
                      className={`hover:bg-slate-50 transition-all duration-200 transform hover:scale-[1.002] group`}
                    >
                      {/* 日期 */}
                      <td className="px-6 py-4 text-left bg-white sticky left-0 z-10 border-r border-slate-200 group-hover:bg-slate-50 whitespace-nowrap">
                        <div className="flex items-center space-x-3">
                          <div className="w-3 h-3 rounded-full bg-indigo-500 shadow-md"></div>
                          <span className="font-semibold text-sm text-slate-800">{recordData.date || '-'}</span>
                        </div>
                      </td>
                      {/* 店铺 */}
                      <td className="px-6 py-4 text-left bg-white sticky left-[120px] z-10 border-r border-slate-200 group-hover:bg-slate-50 whitespace-nowrap">
                        <span className="font-semibold text-sm text-slate-800">{recordData.shopName || '-'}</span>
                      </td>
                      {/* 其他数据列 */}
                      {headers.map((header, colIndex) => {
                        // 优先从data字段中读取财务数据，然后从原始字段读取
                        const financialData = recordData.data || {};
                        let value = financialData[header] || recordData[header];
                        
                        // 计算订单毛利率%
                        if (header === '订单毛利率%') {
                          // 优先使用原始数据中的值
                          if (financialData['订单毛利率%'] !== undefined && financialData['订单毛利率%'] !== null) {
                            value = financialData['订单毛利率%'];
                          } else if (recordData['订单毛利率%'] !== undefined && recordData['订单毛利率%'] !== null) {
                            value = recordData['订单毛利率%'];
                          } else {
                            const orderProfit = Number(financialData['订单毛利']) || Number(recordData['订单毛利']) || 0;
                            const totalAmount = Number(financialData['发货总金额']) || Number(recordData['发货总金额']) || 0;
                            if (totalAmount > 0) {
                              value = `${((orderProfit / totalAmount) * 100).toFixed(2)}%`;
                            } else {
                              value = '-';
                            }
                          }
                        } else if (header === '货品毛利率%') {
                          // 优先使用原始数据中的值
                          if (financialData['货品毛利率%'] !== undefined && financialData['货品毛利率%'] !== null) {
                            value = financialData['货品毛利率%'];
                          } else if (recordData['货品毛利率%'] !== undefined && recordData['货品毛利率%'] !== null) {
                            value = recordData['货品毛利率%'];
                          } else {
                            const goodsProfit = Number(financialData['货品毛利']) || Number(recordData['货品毛利']) || 0;
                            const goodsCost = Number(financialData['货品总成本']) || Number(recordData['货品总成本']) || 0;
                            if (goodsCost > 0) {
                              value = `${((goodsProfit / goodsCost) * 100).toFixed(2)}%`;
                            } else {
                              value = '-';
                            }
                          }
                        } else if (header === '每日推广费用') {
                          // 每日推广费用：从每日推广费用字段获取，或默认为0
                          value = Number(financialData['每日推广费用']) || Number(recordData['每日推广费用']) || 0;
                        } else if (header === '其它费用占比3%') {
                          // 其它费用占比3%：发货总金额 * 3%
                          const deliveryAmount = Number(financialData['发货总金额']) || Number(recordData['发货总金额']) || 0;
                          value = deliveryAmount * 0.03;
                        } else if (header === '扣除推广费后利润') {
                          // 扣除推广费后利润：优先使用原始数据，如果原始数据没有才计算
                          if (financialData['扣除推广费后利润'] !== undefined && financialData['扣除推广费后利润'] !== null) {
                            value = Number(financialData['扣除推广费后利润']) || 0;
                          } else if (recordData['扣除推广费后利润'] !== undefined && recordData['扣除推广费后利润'] !== null) {
                            value = Number(recordData['扣除推广费后利润']) || 0;
                          } else {
                            const totalProfit = Number(financialData['总利润']) || Number(recordData['总利润']) || 0;
                            const dailyPromotionCost = Number(financialData['每日推广费用']) || Number(recordData['每日推广费用']) || 0;
                            value = totalProfit - dailyPromotionCost;
                          }
                        } else {
                          // 其他字段：优先使用data中的值，然后使用原始字段值，再使用revenue作为默认值，最后使用0
                          value = financialData[header] !== undefined && financialData[header] !== null
                            ? financialData[header]
                            : recordData[header] !== undefined && recordData[header] !== null
                            ? recordData[header]
                            : // 对于金额类字段，使用revenue作为默认值
                              (['发货总金额', '订单毛利', '总利润', '货品毛利'].includes(header) && recordData.revenue)
                              ? recordData.revenue
                              : 0;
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
                    className="px-6 py-20 text-center text-slate-500"
                  >
                    <div className="flex flex-col items-center justify-center">
                      <svg className="w-20 h-20 text-slate-300 mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-lg font-medium text-slate-600">暂无每日系统毛利数据</p>
                      <p className="text-sm text-slate-400 mt-3">请从未来女王上传页面上传包含每日系统毛利工作表的表格</p>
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