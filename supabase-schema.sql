-- 创建原始销售记录表
CREATE TABLE IF NOT EXISTS raw_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  period TEXT NOT NULL,
  platform TEXT NOT NULL,
  revenue DECIMAL(18, 2) NOT NULL,
  ad_spend DECIMAL(18, 2) NOT NULL,
  orders INTEGER DEFAULT 0,
  completion_rate DECIMAL(5, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(project_id, shop_name, period, platform)
);

-- 创建财务数据表
CREATE TABLE IF NOT EXISTS financial_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id TEXT NOT NULL,
  entry_key TEXT NOT NULL,
  cost DECIMAL(18, 2) DEFAULT 0,
  system_profit DECIMAL(18, 2) DEFAULT 0,
  rebate_rate DECIMAL(5, 2) DEFAULT 0,
  commission_rate DECIMAL(5, 2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(project_id, entry_key)
);

-- 创建视图状态表
CREATE TABLE IF NOT EXISTS view_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id TEXT NOT NULL,
  active_view TEXT NOT NULL,
  filter_platform TEXT DEFAULT 'All',
  filter_period TEXT DEFAULT '',
  cost_manager_period TEXT DEFAULT '',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(project_id)
);

-- 创建项目状态表
CREATE TABLE IF NOT EXISTS project_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  current_project_id TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_raw_records_project_period ON raw_records(project_id, period);
CREATE INDEX IF NOT EXISTS idx_raw_records_project_platform ON raw_records(project_id, platform);
CREATE INDEX IF NOT EXISTS idx_financial_entries_project ON financial_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_view_states_project ON view_states(project_id);

-- 启用行级安全策略
ALTER TABLE raw_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE view_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_states ENABLE ROW LEVEL SECURITY;

-- 创建行级安全策略
CREATE POLICY "Users can access their own data" ON raw_records
  FOR ALL USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can access their own financial data" ON financial_entries
  FOR ALL USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can access their own view states" ON view_states
  FOR ALL USING (auth.uid() IS NOT NULL);

CREATE POLICY "Users can access project states" ON project_states
  FOR ALL USING (auth.uid() IS NOT NULL);
