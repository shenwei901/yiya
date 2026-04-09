import React, { useState, useRef, useEffect } from 'react';
import { RawRecord } from '../types';
import { PLATFORMS } from '../constants';

interface FileConfig {
  file: File;
  workbook: any;
  sheets: string[];
  selectedSheet: string;
  headers: string[];
  platform: string;
  availablePeriods: string[];
  selectedPeriods: string[];
  mapping: {
    shopName: string;
    revenue: string;
    adSpend: string;
  };
  step: 'sheet' | 'mapping' | 'period';
  status: 'pending' | 'configured' | 'error';
  previewRows: any[];
  sheetType?: string; // 用于标记数据类型（店铺数据、推广数据、毛利数据等）
}

interface DataUploadProps {
  onDataSync: (data: RawRecord[]) => void;
  existingPeriods: string[];
  currentProjectId: string;
}

const normalizePeriod = (p: string) => p ? p.replace(/\s+/g, '').trim() : '';

const DataUpload: React.FC<DataUploadProps> = ({ onDataSync, existingPeriods, currentProjectId }) => {
  const [fileConfigs, setFileConfigs] = useState<FileConfig[]>([]);
  const [activeConfigIndex, setActiveConfigIndex] = useState<number | null>(null);
  const [processing, setProcessing] = useState(false);
  const [logs, setLogs] = useState<{msg: string, type: 'info' | 'error' | 'success'}[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addLog = (msg: string, type: 'info' | 'error' | 'success' = 'info') => {
    setLogs(prev => [{ msg, type }, ...prev].slice(0, 50));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files) as File[];
      const newConfigs: FileConfig[] = [];
      for (const file of newFiles) {
        try {
          const reader = new FileReader();
          const workbook = await new Promise<any>((resolve) => {
            reader.onload = (ev) => resolve((window as any).XLSX.read(ev.target?.result, { type: 'binary' }));
            reader.readAsBinaryString(file);
          });

          newConfigs.push({
            file,
            workbook,
            sheets: workbook.SheetNames,
            selectedSheet: '',
            headers: [],
            platform: 'Pinduoduo', 
            availablePeriods: [],
            selectedPeriods: [],
            mapping: { shopName: '', revenue: '', adSpend: '' },
            step: 'sheet',
            status: 'pending',
            previewRows: [],
            sheetType: 'shop-data' // 默认店铺数据类型
          });
        } catch (err) {
          addLog(`❌ 读取 ${file.name} 失败`, 'error');
        }
      }
      
      if (activeConfigIndex === null && newConfigs.length > 0) {
        setFileConfigs(prev => {
          const newIndex = prev.length;
          setActiveConfigIndex(newIndex);
          return [...prev, ...newConfigs];
        });
      } else {
        setFileConfigs(prev => [...prev, ...newConfigs]);
      }
      
      e.target.value = '';
    }
  };

  const updateActiveConfig = (updates: Partial<FileConfig>) => {
    if (activeConfigIndex === null) return;
    setFileConfigs(prev => {
      const next = [...prev];
      next[activeConfigIndex] = { ...next[activeConfigIndex], ...updates };
      return next;
    });
  };

  const processSheetData = (sheetName: string) => {
    const config = fileConfigs[activeConfigIndex!];
    const sheet = config.workbook.Sheets[sheetName];
    if (!sheet) return;

    const rows: any[][] = (window as any).XLSX.utils.sheet_to_json(sheet, { header: 1 });
    const headerList: string[] = [];
    const range = (window as any).XLSX.utils.decode_range(sheet['!ref']);
    for (let C = range.s.c; C <= range.e.c; ++C) {
      headerList.push(`${(window as any).XLSX.utils.encode_col(C)}列`);
    }

    // 检查是否为未来女王项目
    if (currentProjectId === 'future_queen') {
      // 未来女王项目：自动导入数据，跳过映射配置步骤
      const sheetNameLower = sheetName.toLowerCase();
      
      // 自动设置默认平台
      let autoPlatform = 'Pinduoduo';
      
      // 自动映射：根据工作表名称自动匹配数据类型
      let sheetType = 'shop-data'; // 默认店铺数据
      if (sheetNameLower.includes('推广')) {
        sheetType = 'promotion-data';
      } else if (sheetNameLower.includes('毛利')) {
        sheetType = 'daily-profit';
      } else if (sheetNameLower.includes('新毛利')) {
        sheetType = 'new-profit-data';
      }
      
      // 设置初始映射
      let initialMapping = { shopName: 'A列', revenue: 'C列', adSpend: 'K列' };
      
      // 设置配置并自动进入配置完成状态
      updateActiveConfig({ 
        selectedSheet: sheetName, 
        headers: headerList,
        platform: autoPlatform,
        mapping: initialMapping,
        previewRows: rows.slice(0, 5),
        step: 'period', // 跳过映射配置步骤，直接进入周期选择
        status: 'configured', // 标记为已配置完成
        sheetType: sheetType // 添加工作表类型标记
      });
      
      addLog(`📄 未来女王项目：已自动解析 [${sheetName}]，类型: ${sheetType}`, 'success');
      
      // 不自动关闭配置面板，让用户可以查看配置信息
      // setActiveConfigIndex(null);
    } else {
      // 非未来女王项目，使用原有逻辑
      // 智能识别平台逻辑：扫描前 100 行店铺列内容
      let pddCount = 0;
      let tmCount = 0;
      const peekData = rows.slice(0, 100);
      peekData.forEach(row => {
        if (!row || !row[0]) return;
        const shopText = String(row[0]).toLowerCase();
        if (shopText.includes('pdd') || shopText.includes('拼多多')) pddCount++;
        if (shopText.includes('tm') || shopText.includes('天猫') || shopText.includes('淘宝')) tmCount++;
      });

      let autoPlatform = 'Pinduoduo';
      if (tmCount > pddCount) {
        autoPlatform = 'Tmall';
      }

      // 根据平台自动匹配映射规则
      let initialMapping = { shopName: '', revenue: '', adSpend: '' };
      if (autoPlatform === 'Pinduoduo') {
        // 拼多多：店铺名称A列，销售数据C列，费用合计K列
        initialMapping = { shopName: 'A列', revenue: 'C列', adSpend: 'K列' };
      } else if (autoPlatform === 'Tmall') {
        // 天猫：店铺名称A列，销售数据C列，费用合计O列
        initialMapping = { shopName: 'A列', revenue: 'C列', adSpend: 'O列' };
      }
      
      // 设置初始映射并进入映射配置步骤
      updateActiveConfig({ 
        selectedSheet: sheetName, 
        headers: headerList,
        platform: autoPlatform,
        mapping: initialMapping,
        previewRows: rows.slice(0, 5),
        step: 'mapping' // 进入映射配置步骤
      });
      
      addLog(`📄 已解析 [${sheetName}]。自动识别为主平台: ${autoPlatform}`, 'success');
    }
  };

  useEffect(() => {
    if (activeConfigIndex !== null) {
      const config = fileConfigs[activeConfigIndex];
      if (config.step === 'mapping' && config.mapping.revenue) {
        const sheet = config.workbook.Sheets[config.selectedSheet];
        const revColStr = config.mapping.revenue.replace('列','');
        const revCol = (window as any).XLSX.utils.decode_col(revColStr);
        const json: any[] = (window as any).XLSX.utils.sheet_to_json(sheet, { header: 1 });
        const foundPeriods: string[] = [];
        json.forEach(row => {
          const val = normalizePeriod(String(row[revCol] || ""));
          // 改进的周期识别逻辑：支持多种周期标记格式
          if (val.includes("截止") || val.includes("完成") || 
              val.includes("周日") || val.includes("周") ||
              val.match(/\d+月\d+日/) || val.match(/\d{4}-\d{2}-\d{2}/)) {
            if (!foundPeriods.includes(val)) foundPeriods.push(val);
          }
        });
        if (foundPeriods.length > 0) {
          updateActiveConfig({ 
            availablePeriods: foundPeriods,
            selectedPeriods: [foundPeriods[foundPeriods.length-1]] 
          });
        }
      }
    }
  }, [activeConfigIndex, fileConfigs[activeConfigIndex]?.mapping.revenue]);

  const confirmFile = () => {
    const config = fileConfigs[activeConfigIndex!];
    // 验证所有映射关系是否已选择
    if (!config.mapping.shopName || !config.mapping.revenue || !config.mapping.adSpend) {
      addLog('❌ 请先完成所有映射列的选择', 'error');
      return;
    }
    updateActiveConfig({ status: 'configured' });
    setActiveConfigIndex(null);
  };

  const processAll = () => {
    try {
      const readyConfigs = fileConfigs.filter(c => c.status === 'configured');
      setProcessing(true);
      const allData: RawRecord[] = [];
      
      addLog(`🚀 开始处理 ${readyConfigs.length} 个配置文件`, 'info');
      
      if (readyConfigs.length === 0) {
        addLog(`⚠️ 没有已配置的文件需要处理`, 'warning');
        setProcessing(false);
        return;
      }
      
      for (const config of readyConfigs) {
        try {
          addLog(`📄 处理文件: ${config.file.name}`, 'info');
          const sheet = config.workbook.Sheets[config.selectedSheet];
          if (!sheet) {
            addLog(`❌ 工作表 ${config.selectedSheet} 不存在`, 'error');
            continue;
          }

          const json: any[] = (window as any).XLSX.utils.sheet_to_json(sheet, { header: 1 });
          addLog(`📋 工作表包含 ${json.length} 行数据`, 'info');

          // 解析列索引
          let shopCol = -1;
          let revCol = -1;
          let expCol = -1;

          try {
            shopCol = (window as any).XLSX.utils.decode_col(config.mapping.shopName.replace('列',''));
            revCol = (window as any).XLSX.utils.decode_col(config.mapping.revenue.replace('列',''));
            expCol = (window as any).XLSX.utils.decode_col(config.mapping.adSpend.replace('列',''));
            addLog(`📍 店铺名称列: ${config.mapping.shopName} (索引: ${shopCol})`, 'info');
            addLog(`📍 销售成交列: ${config.mapping.revenue} (索引: ${revCol})`, 'info');
            addLog(`📍 费用推广列: ${config.mapping.adSpend} (索引: ${expCol})`, 'info');
          } catch (err) {
            addLog(`❌ 解析列索引失败: ${(err as Error).message}`, 'error');
            continue;
          }

          // 设置默认周期为当前月份
          const now = new Date();
          let currentPeriod = `${now.getFullYear()}年${(now.getMonth() + 1).toString().padStart(2, '0')}月`;
          let isCollecting = false;
          let processedRows = 0;
          let validRows = 0;
          
          addLog(`🔍 开始处理行数据`, 'info');
          json.forEach((row, index) => {
            if (!row) return;

            processedRows++;
            
            const shopVal = String(row[shopCol] || "").trim();
            const revHeaderVal = normalizePeriod(String(row[revCol] || ""));
            
            // 检查是否为未来女王项目
            const isFutureQueenProject = currentProjectId === 'future_queen';
            
            // 对于未来女王项目，直接开始收集数据，不需要等待找到周期行
            if (isFutureQueenProject) {
              isCollecting = true;
            } else {
              // 改进的周期识别逻辑：支持多种周期标记格式
              const isPeriodRow = revHeaderVal.includes("截止") || revHeaderVal.includes("完成") || 
                                 revHeaderVal.includes("周日") || revHeaderVal.includes("周") ||
                                 revHeaderVal.match(/\d+月\d+日/) || revHeaderVal.match(/\d{4}-\d{2}-\d{2}/);
              
              if (isPeriodRow) {
                currentPeriod = revHeaderVal;
                isCollecting = true;
                addLog(`📅 发现周期: ${currentPeriod}`, 'info');
                return;
              }
            }

            if (!isCollecting) return;

            const revVal = parseFloat(String(row[revCol] || "").replace(/,/g, '')) || 0;
            const expVal = parseFloat(String(row[expCol] || "").replace(/,/g, '')) || 0;

            // 对于未来女王项目，直接处理所有行数据
            if (isFutureQueenProject) {
              // 使用固定索引获取数据（未来女王项目的Excel格式固定）
              const dateVal = String(row[0] || "").trim(); // 第一列是日期
              const futureQueenShopVal = String(row[1] || "").trim(); // 第二列是店铺名称
              
              // 检查是否为表头行
              if (dateVal === "日期" || futureQueenShopVal === "店铺" || dateVal === "统计日期") {
                addLog(`🔍 跳过表头行: ${row.join(', ')}`, 'info');
                return; // 跳过表头行，不处理
              }
              
              // 检查是否为数据行：如果日期字段不是有效日期，也跳过
              const isDate = !isNaN(new Date(dateVal).getTime());
              if (!isDate && dateVal !== "日期") {
                addLog(`🔍 跳过无效数据行: ${row.join(', ')}`, 'info');
                return; // 跳过无效数据行
              }
              
              // 移除过滤逻辑，处理所有数据
              
              
              // 处理有效数据行
              // 未来女王项目：直接处理每一行，忽略revVal和expVal的过滤
              // 第一列（索引0）是日期，第二列（索引1）是店铺名称，从第三列（索引2）开始是数据字段
              
              // 移除过滤逻辑，处理所有数据
              addLog(`✅ 处理数据行: ${futureQueenShopVal} - ${dateVal}`, 'info');
              
              const futureQueenData: any = {
                shopName: futureQueenShopVal, // 第二列是店铺名称
                date: dateVal, // 第一列是日期
                period: dateVal, // 第一列是日期
                platform: config.platform,
                sheetType: config.sheetType || 'shop-data',
                // 基本字段
                revenue: 0,
                adSpend: 0,
                orders: 0,
                completionRate: 0
              };
              
              // 根据sheetType设置正确的revenue和adSpend
              if (config.sheetType === 'daily-profit') {
                // 每日系统毛利数据
                futureQueenData.revenue = parseFloat(String(row[2] || "").replace(/,/g, '')) || 0; // 发货总金额
                futureQueenData.adSpend = parseFloat(String(row[7] || "").replace(/,/g, '')) || 0; // 每日推广费用
                futureQueenData.systemProfit = parseFloat(String(row[9] || "").replace(/,/g, '')) || 0; // 扣除推广费后利润
              } else if (config.sheetType === 'shop-data') {
                // 店铺数据
                futureQueenData.revenue = parseFloat(String(row[8] || "").replace(/,/g, '')) || 0; // 支付金额
                futureQueenData.adSpend = parseFloat(String(row[24] || "").replace(/,/g, '')) || 0; // 推广费
              } else if (config.sheetType === 'promotion-data') {
                // 推广数据
                futureQueenData.revenue = 0;
                futureQueenData.adSpend = parseFloat(String(row[2] || "").replace(/,/g, '')) || 0; // 推广费
              } else if (config.sheetType === 'new-profit-data') {
                // 新毛利数据
                futureQueenData.revenue = parseFloat(String(row[2] || "").replace(/,/g, '')) || 0; // 发货总金额
                futureQueenData.adSpend = 0;
              }
              
              // 根据sheetType添加不同类型数据所需的字段
              if (config.sheetType === 'shop-data') {
                // 店铺数据字段映射（直接按顺序映射）
                futureQueenData['访客数'] = parseFloat(String(row[2] || "").replace(/,/g, '')) || 0;
                futureQueenData['浏览量'] = parseFloat(String(row[3] || "").replace(/,/g, '')) || 0;
                futureQueenData['平均停留时长'] = String(row[4] || "");
                futureQueenData['跳失率'] = String(row[5] || "");
                futureQueenData['商品收藏买家数'] = parseFloat(String(row[6] || "").replace(/,/g, '')) || 0;
                futureQueenData['加购人数'] = parseFloat(String(row[7] || "").replace(/,/g, '')) || 0;
                futureQueenData['支付金额'] = parseFloat(String(row[8] || "").replace(/,/g, '')) || 0;
                futureQueenData['支付买家数'] = parseFloat(String(row[9] || "").replace(/,/g, '')) || 0;
                futureQueenData['下单转化率'] = String(row[10] || "");
                futureQueenData['支付转化率'] = String(row[11] || "");
                futureQueenData['客单价'] = parseFloat(String(row[12] || "").replace(/,/g, '')) || 0;
                futureQueenData['UV价值'] = parseFloat(String(row[13] || "").replace(/,/g, '')) || 0;
                futureQueenData['成功退款金额'] = parseFloat(String(row[14] || "").replace(/,/g, '')) || 0;
                futureQueenData['描述相符评分'] = parseFloat(String(row[15] || "").replace(/,/g, '')) || 0;
                futureQueenData['物流服务评分'] = parseFloat(String(row[16] || "").replace(/,/g, '')) || 0;
                futureQueenData['服务态度评分'] = parseFloat(String(row[17] || "").replace(/,/g, '')) || 0;
                futureQueenData['会员总数'] = parseFloat(String(row[18] || "").replace(/,/g, '')) || 0;
                futureQueenData['新增会员数'] = parseFloat(String(row[19] || "").replace(/,/g, '')) || 0;
                futureQueenData['活跃会员数'] = parseFloat(String(row[20] || "").replace(/,/g, '')) || 0;
                futureQueenData['会员成交金额'] = parseFloat(String(row[21] || "").replace(/,/g, '')) || 0;
                futureQueenData['会员成交人数'] = parseFloat(String(row[22] || "").replace(/,/g, '')) || 0;
                futureQueenData['退款率'] = String(row[23] || "");
                futureQueenData['推广费'] = parseFloat(String(row[24] || "").replace(/,/g, '')) || 0;
                futureQueenData['推广成交'] = parseFloat(String(row[25] || "").replace(/,/g, '')) || 0;
                futureQueenData['推广占比'] = String(row[26] || "");
                futureQueenData['投产比'] = parseFloat(String(row[27] || "").replace(/,/g, '')) || 0;
                futureQueenData['去退后推广占比'] = String(row[28] || "");
              } else if (config.sheetType === 'daily-profit') {
                // 每日系统毛利所需的所有字段（从第C列开始按顺序映射）
                futureQueenData['发货总金额'] = parseFloat(String(row[2] || "").replace(/,/g, '')) || 0;
                futureQueenData['订单毛利'] = parseFloat(String(row[3] || "").replace(/,/g, '')) || 0;
                futureQueenData['邮资成本'] = parseFloat(String(row[4] || "").replace(/,/g, '')) || 0;
                futureQueenData['佣金成本'] = parseFloat(String(row[5] || "").replace(/,/g, '')) || 0;
                futureQueenData['总利润'] = parseFloat(String(row[6] || "").replace(/,/g, '')) || 0;
                futureQueenData['每日推广费用'] = parseFloat(String(row[7] || "").replace(/,/g, '')) || 0;
                futureQueenData['其它费用占比3%'] = parseFloat(String(row[8] || "").replace(/,/g, '')) || 0;
                futureQueenData['扣除推广费后利润'] = parseFloat(String(row[9] || "").replace(/,/g, '')) || 0;
                futureQueenData['货品总成本'] = parseFloat(String(row[10] || "").replace(/,/g, '')) || 0;
                futureQueenData['退货总金额'] = parseFloat(String(row[11] || "").replace(/,/g, '')) || 0;
                futureQueenData['退货总成本'] = parseFloat(String(row[12] || "").replace(/,/g, '')) || 0;
                futureQueenData['邮资收入'] = parseFloat(String(row[13] || "").replace(/,/g, '')) || 0;
                futureQueenData['系统发货但平台退款金额'] = parseFloat(String(row[14] || "").replace(/,/g, '')) || 0;
                futureQueenData['订单毛利率%'] = parseFloat(String(row[15] || "").replace(/,/g, '')) || 0;
                futureQueenData['货品毛利'] = parseFloat(String(row[16] || "").replace(/,/g, '')) || 0;
                futureQueenData['货品毛利率%'] = parseFloat(String(row[17] || "").replace(/,/g, '')) || 0;
              } else if (config.sheetType === 'promotion-data') {
                // 推广数据字段映射
                futureQueenData['推广费'] = parseFloat(String(row[2] || "").replace(/,/g, '')) || 0;
                futureQueenData['推广成交'] = parseFloat(String(row[3] || "").replace(/,/g, '')) || 0;
                futureQueenData['推广占比'] = String(row[4] || "");
                futureQueenData['投产比'] = parseFloat(String(row[5] || "").replace(/,/g, '')) || 0;
              } else if (config.sheetType === 'new-profit-data') {
                // 新毛利数据字段映射
                futureQueenData['发货总金额'] = parseFloat(String(row[2] || "").replace(/,/g, '')) || 0;
                futureQueenData['订单毛利'] = parseFloat(String(row[3] || "").replace(/,/g, '')) || 0;
                futureQueenData['总利润'] = parseFloat(String(row[4] || "").replace(/,/g, '')) || 0;
              }
              
              // 确保数据有效性
              if (futureQueenData.shopName && futureQueenData.date) {
                allData.push(futureQueenData);
                validRows++;
                addLog(`✅ 处理未来女王数据行: ${futureQueenShopVal} - ${dateVal}`, 'info');
              } else {
                addLog(`🔍 跳过无效数据行（缺少店铺名称或日期）: ${row.join(', ')}`, 'info');
              }
            } else {
              // 非未来女王项目，处理所有店铺数据，无论销售数据是否为0
              const shopLower = shopVal.toLowerCase();
              
              // 核心功能：按店铺名称关键字动态判定平台
              let rowPlatform = config.platform; // 默认使用配置中的平台
              if (shopLower.includes('pdd') || shopLower.includes('拼多多')) {
                rowPlatform = 'Pinduoduo';
              } else if (shopLower.includes('tm') || shopLower.includes('天猫') || shopLower.includes('淘宝')) {
                rowPlatform = 'Tmall';
              }

              // 过滤掉合计行和总计行
              if (!shopLower.includes('合计') && !shopLower.includes('总计') && !shopLower.includes('total')) {
                // 为怡芽项目的周报数据添加正确的sheetType标记
                let sheetType = config.sheetType || 'shop-data';
                // 如果是周报数据，标记为weekly-report
                const periodLower = currentPeriod.toLowerCase();
                if (periodLower.includes('周') || periodLower.includes('周报')) {
                  sheetType = 'weekly-report';
                }
                
                allData.push({
                  shopName: shopVal,
                  date: currentPeriod,
                  period: currentPeriod,
                  platform: rowPlatform,
                  revenue: revVal,
                  adSpend: expVal,
                  orders: 0,
                  completionRate: 0,
                  sheetType: sheetType // 添加工作表类型标记
                });
                validRows++;
              }
            }
          });
          
          addLog(`✅ 完成处理工作表: ${config.selectedSheet} (处理了 ${processedRows} 行，有效数据 ${validRows} 行)`, 'success');
        } catch (err) {
          addLog(`❌ 处理文件 ${config.file.name} 时发生错误: ${(err as Error).message}`, 'error');
          console.error('处理文件时发生错误:', err);
        }
      }
      
      addLog(`📊 总计收集到 ${allData.length} 条数据记录`, 'info');
      if (allData.length > 0) {
        addLog(`💾 开始同步数据...`, 'info');
        try {
          onDataSync(allData);
          addLog(`✅ 数据同步完成`, 'success');
          setFileConfigs([]);
        } catch (err) {
          addLog(`❌ 数据同步失败: ${(err as Error).message}`, 'error');
          console.error('数据同步失败:', err);
        }
      } else {
        addLog(`⚠️ 未收集到任何有效数据`, 'warning');
      }
    } catch (err) {
      addLog(`❌ 处理数据时发生错误: ${(err as Error).message}`, 'error');
      console.error('处理数据时发生错误:', err);
    } finally {
      setProcessing(false);
    }
  };

  const togglePeriod = (period: string) => {
    const pClean = normalizePeriod(period);
    const current = fileConfigs[activeConfigIndex!].selectedPeriods.map(normalizePeriod);
    const next = current.includes(pClean) ? current.filter(p => p !== pClean) : [...current, pClean];
    updateActiveConfig({ selectedPeriods: next });
  };

  const hasDuplicateSelection = activeConfigIndex !== null && 
    fileConfigs[activeConfigIndex].selectedPeriods.some(p => 
      existingPeriods.map(normalizePeriod).includes(normalizePeriod(p))
    );

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-10">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-10 rounded-[2.5rem] border-2 border-dashed border-white/30 flex flex-col items-center justify-center space-y-4 hover:border-white hover:bg-gradient-to-r hover:from-indigo-700 hover:to-purple-700 transition-all cursor-pointer group shadow-xl"
        onClick={() => !processing && fileInputRef.current?.click()}>
        <div className="w-16 h-16 bg-white text-indigo-600 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
        </div>
        <div className="text-center">
          <h3 className="text-lg font-black text-white uppercase tracking-tight">批量上传运营明细</h3>
          <p className="text-white/80 text-sm font-medium">按店铺关键字 (PDD/TM/淘宝/天猫) 自动归类平台</p>
        </div>
        <input type="file" multiple ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".xlsx,.xls" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="p-4 bg-gradient-to-r from-indigo-600 to-purple-600 border-b border-indigo-200 flex justify-between items-center">
              <span className="font-black text-white text-[10px] uppercase tracking-widest">待处理队列</span>
              <span className="text-[10px] bg-white text-indigo-600 px-2 py-0.5 rounded-full font-bold">{fileConfigs.length}</span>
            </div>
            <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-100">
              {fileConfigs.length === 0 && <div className="p-10 text-center text-slate-400 text-xs italic font-bold">无待处理报表</div>}
              {fileConfigs.map((cfg, i) => (
                <div key={i} className={`p-4 flex flex-col cursor-pointer transition-all ${activeConfigIndex === i ? 'bg-indigo-50 border-l-4 border-indigo-600' : 'hover:bg-slate-50'}`}
                  onClick={() => setActiveConfigIndex(i)}>
                  <p className="text-xs font-black text-slate-800 truncate">{cfg.file.name}</p>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter mt-0.5">主平台: {cfg.platform}</p>
                </div>
              ))}
            </div>
            {fileConfigs.length > 0 && (
              <div className="p-4 bg-slate-50 border-t border-slate-200">
                <div className="mb-2 text-xs text-slate-500">
                  配置状态: {fileConfigs.map(c => c.status).join(', ')}
                </div>
                <button onClick={processAll} disabled={processing || fileConfigs.some(c => c.status !== 'configured')} 
                  className={`w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${fileConfigs.some(c => c.status !== 'configured') ? 'bg-slate-200 text-slate-400' : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:from-indigo-700 hover:to-purple-700 shadow-xl transform hover:scale-105 duration-300'}`}>
                  同步并智能归类平台
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-3">
          {activeConfigIndex !== null ? (
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden animate-in slide-in-from-right-4 duration-300">
              <div className="p-6 lg:p-8 bg-gradient-to-r from-indigo-600 to-purple-600 border-b border-indigo-200 flex justify-between items-center">
                <div className="flex flex-col">
                  <h3 className="text-md font-black text-white uppercase tracking-tight">智能配置</h3>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className="text-[10px] text-white/80 font-bold uppercase truncate max-w-[200px]">{fileConfigs[activeConfigIndex].file.name}</span>
                    <span className="px-2 py-0.5 bg-white/20 text-white rounded text-[9px] font-black">自动识别开启</span>
                  </div>
                </div>
                <div className="flex flex-col items-end space-y-1">
                  <span className="text-[9px] font-black text-white/80 uppercase">未匹配时默认归属</span>
                  <select value={fileConfigs[activeConfigIndex].platform} onChange={(e) => updateActiveConfig({ platform: e.target.value })}
                    className="px-4 py-2 bg-white border border-white/30 rounded-xl text-xs font-black uppercase outline-none shadow-lg">
                    {PLATFORMS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <div className="p-8 lg:p-12">
                {fileConfigs[activeConfigIndex].step === 'sheet' && (
                    <div className="space-y-8">
                      <h4 className="font-black text-slate-800 text-lg tracking-tight">
                        选择工作表 (Sheet)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {fileConfigs[activeConfigIndex].sheets.map(sheet => (
                          <button key={sheet} onClick={() => processSheetData(sheet)}
                            className={`p-6 rounded-3xl border-2 transition-all text-left group ${fileConfigs[activeConfigIndex].selectedSheet === sheet ? 'border-indigo-600 bg-gradient-to-r from-indigo-50 to-purple-50 font-bold shadow-lg' : 'border-slate-100 hover:border-indigo-500 hover:bg-indigo-50/30'}`}>
                            <p className="text-sm font-black text-slate-800 truncate group-hover:text-indigo-600">{sheet}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {fileConfigs[activeConfigIndex].step === 'mapping' && (
                  <div className="space-y-10">
                    <h4 className="font-black text-slate-800 text-lg tracking-tight">
                      核对映射列 (支持按店铺名自动归类)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      {Object.keys(fileConfigs[activeConfigIndex].mapping).map(key => {
                        return (
                          <div key={key} className="space-y-3">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">{key === 'shopName' ? '店铺名称列' : key === 'revenue' ? '销售成交列' : '费用推广列'}</label>
                            <select value={(fileConfigs[activeConfigIndex].mapping as any)[key]} onChange={(e) => updateActiveConfig({ mapping: { ...fileConfigs[activeConfigIndex].mapping, [key]: e.target.value } })}
                              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:border-indigo-500 outline-none transition-all">
                              {fileConfigs[activeConfigIndex].headers.map(h => <option key={h} value={h}>{h}</option>)}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="p-6 bg-amber-50 rounded-3xl border border-amber-100 flex items-start space-x-4">
                       <div className="text-amber-500">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                       </div>
                       <p className="text-[11px] text-amber-700 font-bold leading-relaxed">
                         系统将自动检查每一行的店铺名称：<br/>
                         - 若包含 "PDD/拼多多"，将归为 Pinduoduo 平台。<br/>
                         - 若包含 "TM/天猫/淘宝"，将归为 Tmall 平台。
                       </p>
                    </div>
                    
                    <button 
                      onClick={() => updateActiveConfig({ step: 'period' })} 
                      className="px-10 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:from-indigo-700 hover:to-purple-700 transition-all transform hover:scale-105 duration-300"
                    >
                      下一步: 选择导入周期
                    </button>
                  </div>
                )}
                
                {fileConfigs[activeConfigIndex].step === 'period' && (
                  <div className="space-y-10">
                    <div className="flex justify-between items-center">
                       <h4 className="font-black text-slate-800 text-lg tracking-tight">选定经营周期</h4>
                       {hasDuplicateSelection && (
                         <div className="px-4 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl flex items-center space-x-2 animate-pulse">
                            <span className="text-[11px] font-black uppercase">检测到已存档周期，将覆盖更新并自动重新分类</span>
                         </div>
                       )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {fileConfigs[activeConfigIndex].availablePeriods.map(pRaw => {
                        const pClean = normalizePeriod(pRaw);
                        const isExisting = existingPeriods.map(normalizePeriod).includes(pClean);
                        const isSelected = fileConfigs[activeConfigIndex].selectedPeriods.map(normalizePeriod).includes(pClean);
                        return (
                          <div key={pRaw} onClick={() => togglePeriod(pRaw)}
                            className={`flex flex-col p-6 rounded-[2rem] border-2 cursor-pointer transition-all transform hover:scale-105 duration-300 ${isSelected ? (isExisting ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-400 shadow-lg' : 'bg-gradient-to-r from-indigo-50 to-purple-50 border-indigo-500 shadow-lg') : 'bg-white border-slate-100 hover:border-indigo-300'}`}>
                            <div className="flex items-center justify-between">
                               <div className="flex items-center">
                                  <div className={`w-5 h-5 rounded-md border-2 mr-3 flex items-center justify-center ${isSelected ? (isExisting ? 'bg-amber-500 border-amber-500' : 'bg-indigo-600 border-indigo-600') : 'border-slate-200'}`}>
                                    {isSelected && <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg>}
                                  </div>
                                  <span className="text-sm font-black text-slate-700">{pClean}</span>
                               </div>
                               {isExisting && (
                                 <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-[9px] font-black uppercase tracking-tighter">覆盖同步</span>
                               )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex justify-between items-center pt-6 border-t border-slate-100">
                      <button onClick={() => updateActiveConfig({ step: 'sheet' })} className="text-slate-400 font-black text-xs uppercase tracking-widest">← 返回选择工作表</button>
                      <button onClick={confirmFile} className={`px-12 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl transition-all transform hover:scale-105 duration-300 ${hasDuplicateSelection ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600' : 'bg-gradient-to-r from-slate-900 to-slate-800 text-white hover:from-slate-800 hover:to-slate-700'}`}>
                        {hasDuplicateSelection ? '确认覆盖并启用智能分类' : '锁定配置'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[500px] bg-gradient-to-r from-indigo-50 to-purple-50 border-4 border-dashed border-indigo-200 rounded-[3rem] flex flex-col items-center justify-center p-12 text-center shadow-lg">
               <div className="w-20 h-20 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-[2rem] flex items-center justify-center mb-6 shadow-xl">
                  <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
               </div>
               <p className="font-black text-indigo-600 text-lg uppercase">智能识别模式已激活</p>
               <p className="text-xs font-medium text-indigo-500 mt-2 max-w-sm">系统现在能自动识别店铺名称中的平台标识，支持在同一份报表中导入不同平台的店铺数据。</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DataUpload;
