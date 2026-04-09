-- 创建财务数据表
CREATE TABLE IF NOT EXISTS financial_entries (
  id SERIAL PRIMARY KEY,
  project_id VARCHAR(50) NOT NULL,
  entry_key VARCHAR(255) NOT NULL,
  cost DECIMAL(10, 2) DEFAULT 0,
  system_profit DECIMAL(10, 2) DEFAULT 0,
  rebate_rate DECIMAL(5, 2) DEFAULT 0,
  commission_rate DECIMAL(5, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- 添加唯一约束，确保每个项目的条目键唯一
  UNIQUE(project_id, entry_key)
);

-- 创建索引，提高查询性能
CREATE INDEX IF NOT EXISTS idx_financial_entries_project_id ON financial_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_financial_entries_entry_key ON financial_entries(entry_key);

-- 创建未来女王项目的财务数据表
CREATE TABLE IF NOT EXISTS future_queen_financial_entries (
  id SERIAL PRIMARY KEY,
  entry_key VARCHAR(255) NOT NULL,
  cost DECIMAL(10, 2) DEFAULT 0,
  system_profit DECIMAL(10, 2) DEFAULT 0,
  rebate_rate DECIMAL(5, 2) DEFAULT 0,
  commission_rate DECIMAL(5, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- 添加唯一约束，确保条目键唯一
  UNIQUE(entry_key)
);

-- 创建索引，提高查询性能
CREATE INDEX IF NOT EXISTS idx_future_queen_financial_entries_entry_key ON future_queen_financial_entries(entry_key);

-- 创建未来女王项目的原始记录表
CREATE TABLE IF NOT EXISTS future_queen_raw_records (
  id SERIAL PRIMARY KEY,
  shop_name VARCHAR(255) NOT NULL,
  date VARCHAR(50) NOT NULL,
  period VARCHAR(50) NOT NULL,
  platform VARCHAR(50) NOT NULL,
  sheet_type VARCHAR(50) DEFAULT 'shop-data',
  revenue DECIMAL(10, 2) DEFAULT 0,
  ad_spend DECIMAL(10, 2) DEFAULT 0,
  orders INTEGER DEFAULT 0,
  completion_rate DECIMAL(5, 2) DEFAULT 0,
  data JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引，提高查询性能
CREATE INDEX IF NOT EXISTS idx_future_queen_raw_records_period ON future_queen_raw_records(period);
CREATE INDEX IF NOT EXISTS idx_future_queen_raw_records_shop_name ON future_queen_raw_records(shop_name);
CREATE INDEX IF NOT EXISTS idx_future_queen_raw_records_platform ON future_queen_raw_records(platform);
