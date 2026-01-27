
import { GoogleGenAI, Type } from "@google/genai";

const apiKey = import.meta.env.VITE_API_KEY || "";
const ai = new GoogleGenAI({ apiKey });

export const analyzeMapping = async (headers: string[]) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `你是一个电商数据专家。请从以下列名列表中识别对应的标准字段：[${headers.join(", ")}]。
      重点识别：
      - shopName: 店铺名称、店铺、Store Name
      - date: 日期、时间、Date
      - revenue: 销售数据、销售额、成交金额、营收
      - adSpend: 费用合计、推广费用、广告花费、总支出
      - orders: 订单数、成交笔数、Orders
      
      返回一个JSON对象，key是标准字段名(shopName, date, revenue, adSpend, orders)，value是原始列名。如果没有找到，返回null。`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            shopName: { type: Type.STRING, nullable: true },
            date: { type: Type.STRING, nullable: true },
            revenue: { type: Type.STRING, nullable: true },
            adSpend: { type: Type.STRING, nullable: true },
            orders: { type: Type.STRING, nullable: true }
          }
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Gemini mapping failed", error);
    return null;
  }
};

export const getSmartInsights = async (data: any[]) => {
  try {
    const summary = data.slice(0, 10).map(d => ({ 
      shop: d.shopName, 
      p: d.netProfit, 
      m: d.profitMargin,
      rev: d.revenue,
      expRatio: d.expenseRatio
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `分析以下店铺表现：${JSON.stringify(summary)}。
      特别关注销售数据、费用合计和费用占比。提供3条针对运营专员的中文建议。`,
      config: {
        systemInstruction: "你是一个资深电商运营总监。回复要简洁、专业、数据导向。"
      }
    });

    return response.text;
  } catch (error) {
    return "无法获取AI建议，请稍后再试。";
  }
};
