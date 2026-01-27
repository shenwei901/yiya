// API Service for E-Commerce Data Hub
// Replaces localStorage with server-side persistence

import { RawRecord, FinancialEntry } from '../types';

// API Base URL
const API_BASE_URL = 'http://localhost:3002/api';

// Generic fetch function with error handling
async function fetchAPI<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
      },
      ...options,
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`Error accessing ${endpoint}:`, error);
    throw error;
  }
}

// Raw Records API
export const rawRecordsAPI = {
  // Get all raw records
  getAll: async (project: string = 'yiya'): Promise<RawRecord[]> => {
    return await fetchAPI<RawRecord[]>(`/raw-records?project=${project}`);
  },

  // Save all raw records
  saveAll: async (records: RawRecord[], project: string = 'yiya'): Promise<{ success: boolean }> => {
    return await fetchAPI<{ success: boolean }>('/raw-records', {
      method: 'POST',
      body: JSON.stringify({ records, project }),
    });
  },
};

// Financial Data API
export const financialDataAPI = {
  // Get all financial entries
  getAll: async (project: string = 'yiya'): Promise<Record<string, FinancialEntry>> => {
    return await fetchAPI<Record<string, FinancialEntry>>(`/financial-data?project=${project}`);
  },

  // Save all financial entries
  saveAll: async (data: Record<string, FinancialEntry>, project: string = 'yiya'): Promise<{ success: boolean }> => {
    return await fetchAPI<{ success: boolean }>('/financial-data', {
      method: 'POST',
      body: JSON.stringify({ data, project }),
    });
  },
};

// Combined API for easier imports
export const apiService = {
  rawRecords: rawRecordsAPI,
  financialData: financialDataAPI,
};
