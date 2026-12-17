-- ============================================================================
-- NASANI SMART AGRICULTURE ERP 2027
-- Migration 0001: Core Relational Schema, Foreign Keys, Constraints & Storage
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Helper trigger for updated_at columns
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Organizations & Branches
CREATE TABLE IF NOT EXISTS public.organizations (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  slogan TEXT NOT NULL DEFAULT '',
  tax_code TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  primary_color TEXT NOT NULL DEFAULT '#103D2C',
  gold_color TEXT NOT NULL DEFAULT '#D5A43C',
  logo_text TEXT NOT NULL DEFAULT 'NASANI',
  logo_url TEXT,
  currency TEXT NOT NULL DEFAULT 'VND',
  timezone TEXT NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.branches (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  province TEXT NOT NULL DEFAULT '',
  manager_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, code)
);

-- 2. Suppliers, Customers & User Profiles (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.suppliers (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES public.branches(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  supplier_group TEXT NOT NULL CHECK (supplier_group IN ('Nhà vườn', 'Hợp tác xã', 'Thương lái', 'Trang trại liên kết')),
  tax_code TEXT,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL DEFAULT '',
  product_categories TEXT[] NOT NULL DEFAULT '{}',
  monthly_capacity_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (monthly_capacity_kg >= 0),
  last_trade_price_vnd NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (last_trade_price_vnd >= 0),
  total_supplied_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_supplied_kg >= 0),
  current_payable_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  payment_terms TEXT NOT NULL DEFAULT '',
  contract_code TEXT,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Đang hợp tác' CHECK (status IN ('Đang hợp tác', 'Tạm ngưng')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS public.customers (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  company_name TEXT NOT NULL DEFAULT '',
  customer_group TEXT NOT NULL CHECK (customer_group IN (
    'Khách hàng lẻ', 'Khách hàng mua sỉ', 'Đại lý', 'Siêu thị',
    'Nhà hàng', 'Nhà máy', 'Nhà phân phối', 'Nhà nhập khẩu', 'Đối tác quốc tế'
  )),
  contact_person TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT 'Việt Nam',
  product_needs TEXT[] NOT NULL DEFAULT '{}',
  expected_volume_kg NUMERIC(14,2) NOT NULL DEFAULT 0,
  lead_source TEXT NOT NULL DEFAULT '',
  sales_pic TEXT NOT NULL DEFAULT '',
  current_receivable_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id TEXT PRIMARY KEY,
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id TEXT REFERENCES public.branches(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN (
    'super_admin', 'owner', 'director', 'farm_manager', 'procurement_staff',
    'warehouse_manager', 'warehouse_staff', 'qc_staff', 'production_staff',
    'sales_staff', 'accountant', 'export_staff', 'logistics_staff',
    'farmer', 'customer_dealer'
  )),
  role_label TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Hoạt động' CHECK (status IN ('Hoạt động', 'Tạm khóa')),
  linked_supplier_id TEXT REFERENCES public.suppliers(id) ON DELETE SET NULL,
  linked_customer_id TEXT REFERENCES public.customers(id) ON DELETE SET NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Agriculture: Growing Areas, Seasons, Cultivation Logs, Harvest Plans
CREATE TABLE IF NOT EXISTS public.growing_areas (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES public.branches(id),
  internal_code TEXT NOT NULL,
  official_puc_code TEXT,
  name TEXT NOT NULL,
  farmer_name TEXT NOT NULL,
  supplier_id TEXT NOT NULL REFERENCES public.suppliers(id),
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  gps_lat NUMERIC(10,6) NOT NULL DEFAULT 0,
  gps_lng NUMERIC(10,6) NOT NULL DEFAULT 0,
  area_ha NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (area_ha >= 0),
  crop_type TEXT NOT NULL DEFAULT '',
  variety TEXT NOT NULL DEFAULT '',
  season_id TEXT NOT NULL DEFAULT '',
  expected_yield_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (expected_yield_kg >= 0),
  harvested_yield_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (harvested_yield_kg >= 0),
  certification_info TEXT NOT NULL DEFAULT '',
  cert_valid_from DATE,
  cert_valid_to DATE,
  image_url TEXT,
  status TEXT NOT NULL DEFAULT 'Đang canh tác' CHECK (status IN ('Đang canh tác', 'Sắp thu hoạch', 'Đang thu hoạch', 'Tạm ngừng', 'Lưu trữ')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, internal_code)
);

CREATE TABLE IF NOT EXISTS public.seasons (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  growing_area_id TEXT NOT NULL REFERENCES public.growing_areas(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  crop_type TEXT NOT NULL DEFAULT '',
  start_date DATE NOT NULL,
  expected_harvest_date DATE NOT NULL,
  actual_harvest_date DATE,
  area_ha NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (area_ha >= 0),
  expected_yield_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (expected_yield_kg >= 0),
  actual_yield_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (actual_yield_kg >= 0),
  pic_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Đang thực hiện' CHECK (status IN ('Lập kế hoạch', 'Đang thực hiện', 'Đang thu hoạch', 'Hoàn thành')),
  notes TEXT NOT NULL DEFAULT '',
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS public.cultivation_logs (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  task_title TEXT NOT NULL,
  performer TEXT NOT NULL,
  growing_area_id TEXT NOT NULL REFERENCES public.growing_areas(id) ON DELETE CASCADE,
  season_id TEXT NOT NULL REFERENCES public.seasons(id) ON DELETE CASCADE,
  input_material TEXT NOT NULL DEFAULT '',
  quantity NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  unit TEXT NOT NULL DEFAULT 'kg',
  result TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  photo_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.harvest_plans (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  growing_area_id TEXT NOT NULL REFERENCES public.growing_areas(id) ON DELETE CASCADE,
  season_id TEXT NOT NULL REFERENCES public.seasons(id) ON DELETE CASCADE,
  planned_date DATE NOT NULL,
  estimated_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (estimated_kg >= 0),
  assigned_team TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Chờ thu hoạch' CHECK (status IN ('Chờ thu hoạch', 'Đã xác nhận', 'Đã thu hoạch')),
  notes TEXT NOT NULL DEFAULT ''
);

-- 4. Products, Price Lists & Warehouses
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  code TEXT NOT NULL,
  name_vi TEXT NOT NULL,
  name_en TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  variety TEXT NOT NULL DEFAULT '',
  origin TEXT NOT NULL DEFAULT '',
  grade TEXT NOT NULL CHECK (grade IN ('Loại A', 'Loại B', 'Loại C', 'Xuất khẩu', 'Sơ chế')),
  base_unit TEXT NOT NULL CHECK (base_unit IN ('kg', 'tấn', 'thùng', 'hộp', 'túi')),
  kg_per_box NUMERIC(10,2) NOT NULL DEFAULT 10 CHECK (kg_per_box > 0),
  packaging_spec TEXT NOT NULL DEFAULT '',
  short_desc TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  purchase_price_vnd NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (purchase_price_vnd >= 0),
  retail_price_vnd NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (retail_price_vnd >= 0),
  wholesale_price_vnd NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (wholesale_price_vnd >= 0),
  dealer_price_vnd NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (dealer_price_vnd >= 0),
  export_price_usd NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (export_price_usd >= 0),
  min_stock_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (min_stock_kg >= 0),
  fifo_mode TEXT NOT NULL DEFAULT 'FEFO' CHECK (fifo_mode IN ('FIFO', 'FEFO')),
  cold_storage_min_temp NUMERIC(5,2) NOT NULL DEFAULT 2,
  cold_storage_max_temp NUMERIC(5,2) NOT NULL DEFAULT 14,
  cold_storage_min_humidity NUMERIC(5,2) NOT NULL DEFAULT 80,
  cold_storage_max_humidity NUMERIC(5,2) NOT NULL DEFAULT 95,
  status TEXT NOT NULL DEFAULT 'Đang kinh doanh' CHECK (status IN ('Đang kinh doanh', 'Ngừng kinh doanh')),
  UNIQUE (organization_id, sku)
);

CREATE TABLE IF NOT EXISTS public.price_list_entries (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  grade TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  effective_date DATE NOT NULL,
  season_name TEXT NOT NULL DEFAULT '',
  min_qty_kg NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (min_qty_kg >= 0),
  unit TEXT NOT NULL DEFAULT 'kg',
  currency TEXT NOT NULL DEFAULT 'VND' CHECK (currency IN ('VND', 'USD')),
  purchase_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  wholesale_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  retail_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  dealer_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  export_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.warehouses (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES public.branches(id),
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  warehouse_type TEXT NOT NULL CHECK (warehouse_type IN (
    'Kho nguyên liệu', 'Kho sơ chế', 'Kho thành phẩm',
    'Kho lạnh', 'Kho cách ly', 'Kho hàng lỗi', 'Kho chờ xuất'
  )),
  address TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  capacity_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (capacity_kg >= 0),
  sensor_device TEXT,
  current_temp_c NUMERIC(5,2),
  current_humidity_pct NUMERIC(5,2),
  last_sensor_at TIMESTAMPTZ,
  UNIQUE (organization_id, code)
);

-- 5. Procurement Orders & Items
CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES public.branches(id),
  code TEXT NOT NULL,
  date_time TIMESTAMPTZ NOT NULL,
  supplier_id TEXT NOT NULL REFERENCES public.suppliers(id),
  growing_area_id TEXT NOT NULL REFERENCES public.growing_areas(id),
  warehouse_id TEXT NOT NULL REFERENCES public.warehouses(id),
  pic_name TEXT NOT NULL DEFAULT '',
  season_id TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('Tiền mặt', 'Chuyển khoản', 'Công nợ 15 ngày', 'Công nợ 30 ngày')),
  subtotal_vnd NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (subtotal_vnd >= 0),
  deduction_vnd NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (deduction_vnd >= 0),
  payable_total_vnd NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (payable_total_vnd >= 0),
  paid_amount_vnd NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (paid_amount_vnd >= 0),
  debt_amount_vnd NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (debt_amount_vnd >= 0),
  overpayment_vnd NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (overpayment_vnd >= 0),
  status TEXT NOT NULL CHECK (status IN (
    'Nháp', 'Chờ duyệt', 'Đã xác nhận', 'Chờ kiểm tra chất lượng',
    'Đã tiếp nhận hàng', 'Hoàn tất', 'Đã hủy'
  )),
  inventory_posted BOOLEAN NOT NULL DEFAULT FALSE,
  qc_inspection_id TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id TEXT PRIMARY KEY,
  purchase_order_id TEXT NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id),
  grade TEXT NOT NULL DEFAULT '',
  gross_kg NUMERIC(14,2) NOT NULL CHECK (gross_kg >= 0),
  tare_kg NUMERIC(14,2) NOT NULL CHECK (tare_kg >= 0 AND tare_kg <= gross_kg),
  net_kg NUMERIC(14,2) NOT NULL CHECK (net_kg >= 0),
  unit TEXT NOT NULL DEFAULT 'kg',
  unit_price_vnd NUMERIC(14,2) NOT NULL CHECK (unit_price_vnd >= 0),
  line_total_vnd NUMERIC(16,2) NOT NULL CHECK (line_total_vnd >= 0),
  notes TEXT NOT NULL DEFAULT ''
);

-- 6. Production, Inventory Lots, Movements & QC
CREATE TABLE IF NOT EXISTS public.production_orders (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES public.branches(id),
  code TEXT NOT NULL,
  prod_date DATE NOT NULL,
  facility TEXT NOT NULL DEFAULT '',
  line_name TEXT NOT NULL DEFAULT '',
  shift TEXT NOT NULL CHECK (shift IN ('Ca sáng', 'Ca chiều', 'Ca đêm')),
  pic_name TEXT NOT NULL DEFAULT '',
  additives_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (additives_kg >= 0),
  total_input_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_input_kg >= 0),
  output_product_id TEXT NOT NULL REFERENCES public.products(id),
  output_warehouse_id TEXT NOT NULL REFERENCES public.warehouses(id),
  output_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (output_kg >= 0),
  byproduct_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (byproduct_kg >= 0),
  loss_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (loss_kg >= 0),
  loss_rate_pct NUMERIC(6,2) NOT NULL DEFAULT 0,
  yield_pct NUMERIC(6,2) NOT NULL DEFAULT 0,
  processing_cost_vnd NUMERIC(16,2) NOT NULL DEFAULT 0 CHECK (processing_cost_vnd >= 0),
  created_lot_id TEXT,
  status TEXT NOT NULL DEFAULT 'Hoàn thành' CHECK (status IN ('Nháp', 'Đang sơ chế', 'Hoàn thành')),
  notes TEXT NOT NULL DEFAULT '',
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS public.inventory_lots (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  lot_code TEXT NOT NULL,
  trace_code TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES public.products(id),
  warehouse_id TEXT NOT NULL REFERENCES public.warehouses(id),
  rack_location TEXT NOT NULL DEFAULT '',
  pallet_code TEXT NOT NULL DEFAULT '',
  supplier_id TEXT NOT NULL REFERENCES public.suppliers(id),
  growing_area_id TEXT NOT NULL REFERENCES public.growing_areas(id),
  purchase_order_id TEXT REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  production_order_id TEXT REFERENCES public.production_orders(id) ON DELETE SET NULL,
  parent_lot_ids TEXT[] NOT NULL DEFAULT '{}',
  received_date DATE NOT NULL,
  production_date DATE,
  packaging_date DATE,
  expiry_date DATE,
  on_hand_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (on_hand_kg >= 0),
  reserved_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (reserved_kg >= 0),
  quarantined_kg NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (quarantined_kg >= 0),
  unit_cost_vnd NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (unit_cost_vnd >= 0),
  qc_status TEXT NOT NULL CHECK (qc_status IN (
    'Chờ kiểm tra', 'Đang kiểm tra', 'Chờ kết quả', 'Đạt',
    'Không đạt', 'Chờ phân loại lại', 'Cách ly', 'Đã xử lý', 'Đã hủy'
  )),
  recalled BOOLEAN NOT NULL DEFAULT FALSE,
  recall_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, lot_code),
  UNIQUE (trace_code)
);

CREATE TABLE IF NOT EXISTS public.production_input_lots (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  production_order_id TEXT NOT NULL REFERENCES public.production_orders(id) ON DELETE CASCADE,
  lot_id TEXT NOT NULL REFERENCES public.inventory_lots(id),
  used_kg NUMERIC(14,2) NOT NULL CHECK (used_kg > 0)
);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  doc_code TEXT NOT NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN (
    'Nhập kho thu mua', 'Nhập kho thành phẩm', 'Xuất kho bán hàng',
    'Xuất kho sản xuất', 'Chuyển kho xuất', 'Chuyển kho nhập',
    'Điều chỉnh kiểm kê', 'Hao hụt / Hủy hàng'
  )),
  lot_id TEXT NOT NULL REFERENCES public.inventory_lots(id),
  product_id TEXT NOT NULL REFERENCES public.products(id),
  warehouse_id TEXT NOT NULL REFERENCES public.warehouses(id),
  target_warehouse_id TEXT REFERENCES public.warehouses(id),
  quantity_delta_kg NUMERIC(14,2) NOT NULL,
  balance_after_kg NUMERIC(14,2) NOT NULL CHECK (balance_after_kg >= 0),
  reference_doc_id TEXT NOT NULL DEFAULT '',
  performed_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.stock_counts (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  warehouse_id TEXT NOT NULL REFERENCES public.warehouses(id),
  lot_id TEXT NOT NULL REFERENCES public.inventory_lots(id),
  system_kg NUMERIC(14,2) NOT NULL,
  actual_kg NUMERIC(14,2) NOT NULL CHECK (actual_kg >= 0),
  variance_kg NUMERIC(14,2) NOT NULL,
  counted_by TEXT NOT NULL,
  counted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.quality_inspections (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  lot_id TEXT NOT NULL REFERENCES public.inventory_lots(id),
  product_id TEXT NOT NULL REFERENCES public.products(id),
  purchase_order_id TEXT REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  inspector_name TEXT NOT NULL,
  inspected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  weight_sample_kg NUMERIC(10,2) NOT NULL DEFAULT 5 CHECK (weight_sample_kg > 0),
  size_grade TEXT NOT NULL DEFAULT '',
  color_score TEXT NOT NULL DEFAULT '',
  brix_or_ripeness TEXT NOT NULL DEFAULT '',
  moisture_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  defect_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  spoilage_rate_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  lab_note TEXT NOT NULL DEFAULT '',
  result TEXT NOT NULL CHECK (result IN (
    'Chờ kiểm tra', 'Đang kiểm tra', 'Chờ kết quả', 'Đạt',
    'Không đạt', 'Chờ phân loại lại', 'Cách ly', 'Đã xử lý', 'Đã hủy'
  )),
  target_warehouse_id TEXT NOT NULL REFERENCES public.warehouses(id),
  approved_by TEXT,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.packaging_orders (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  lot_id TEXT NOT NULL REFERENCES public.inventory_lots(id),
  product_id TEXT NOT NULL REFERENCES public.products(id),
  spec_name TEXT NOT NULL DEFAULT '',
  packaging_type TEXT NOT NULL DEFAULT '',
  net_weight_per_unit_kg NUMERIC(10,2) NOT NULL DEFAULT 10,
  tare_weight_per_unit_kg NUMERIC(10,2) NOT NULL DEFAULT 0.5,
  unit_count INTEGER NOT NULL DEFAULT 0,
  carton_count INTEGER NOT NULL DEFAULT 0,
  pallet_count INTEGER NOT NULL DEFAULT 0,
  total_net_kg NUMERIC(14,2) NOT NULL DEFAULT 0,
  packaging_date DATE NOT NULL,
  operator_name TEXT NOT NULL DEFAULT '',
  target_market TEXT NOT NULL DEFAULT '',
  packaging_cost_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('Chờ đóng gói', 'Đã đóng gói'))
);

-- 7. CRM, Quotations & Sales Orders
CREATE TABLE IF NOT EXISTS public.crm_leads (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  company_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  product_interest TEXT NOT NULL DEFAULT '',
  estimated_volume_kg NUMERIC(14,2) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'kg',
  target_market TEXT NOT NULL DEFAULT '',
  delivery_address TEXT NOT NULL DEFAULT '',
  quality_requirement TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL CHECK (source IN ('Website', 'Hội chợ', 'Giới thiệu', 'Direct B2B', 'Facebook/Zalo')),
  stage TEXT NOT NULL CHECK (stage IN (
    'Khách hàng mới', 'Đang liên hệ', 'Đã tư vấn', 'Đã gửi báo giá',
    'Đang đàm phán', 'Thành công', 'Không thành công'
  )),
  assigned_to TEXT NOT NULL DEFAULT '',
  next_follow_up_date DATE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.quotations (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  customer_id TEXT NOT NULL REFERENCES public.customers(id),
  channel TEXT NOT NULL CHECK (channel IN ('B2C', 'B2B', 'Đại lý', 'Nhà phân phối', 'Xuất khẩu')),
  created_date DATE NOT NULL,
  valid_until DATE NOT NULL,
  total_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  payment_terms TEXT NOT NULL DEFAULT '',
  delivery_terms TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Nháp', 'Đã gửi', 'Đang thương lượng', 'Khách chấp thuận', 'Chuyển thành đơn hàng', 'Hết hiệu lực')),
  converted_order_id TEXT UNIQUE,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.quotation_items (
  id TEXT PRIMARY KEY,
  quotation_id TEXT NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id),
  lot_id TEXT REFERENCES public.inventory_lots(id),
  quantity_kg NUMERIC(14,2) NOT NULL CHECK (quantity_kg > 0),
  unit TEXT NOT NULL DEFAULT 'kg',
  unit_price_vnd NUMERIC(14,2) NOT NULL CHECK (unit_price_vnd >= 0),
  discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  line_total_vnd NUMERIC(16,2) NOT NULL CHECK (line_total_vnd >= 0)
);

CREATE TABLE IF NOT EXISTS public.sales_orders (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id TEXT NOT NULL REFERENCES public.branches(id),
  code TEXT NOT NULL,
  customer_id TEXT NOT NULL REFERENCES public.customers(id),
  quotation_id TEXT UNIQUE REFERENCES public.quotations(id) ON DELETE SET NULL,
  warehouse_id TEXT NOT NULL REFERENCES public.warehouses(id),
  channel TEXT NOT NULL CHECK (channel IN ('B2C', 'B2B', 'Đại lý', 'Nhà phân phối', 'Xuất khẩu')),
  order_date DATE NOT NULL,
  subtotal_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  tax_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  shipping_fee_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  grand_total_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  paid_amount_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  debt_amount_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN (
    'Đơn mới', 'Đã xác nhận', 'Đang chuẩn bị', 'Đóng gói',
    'Chờ giao hàng', 'Đang vận chuyển', 'Đã giao', 'Hoàn tất', 'Đã hủy'
  )),
  stock_reserved BOOLEAN NOT NULL DEFAULT FALSE,
  goods_issued BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (organization_id, code)
);

CREATE TABLE IF NOT EXISTS public.sales_order_items (
  id TEXT PRIMARY KEY,
  sales_order_id TEXT NOT NULL REFERENCES public.sales_orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id),
  lot_id TEXT REFERENCES public.inventory_lots(id),
  quantity_kg NUMERIC(14,2) NOT NULL CHECK (quantity_kg > 0),
  unit TEXT NOT NULL DEFAULT 'kg',
  unit_price_vnd NUMERIC(14,2) NOT NULL CHECK (unit_price_vnd >= 0),
  discount_pct NUMERIC(5,2) NOT NULL DEFAULT 0,
  line_total_vnd NUMERIC(16,2) NOT NULL CHECK (line_total_vnd >= 0)
);

-- 8. Logistics & Export
CREATE TABLE IF NOT EXISTS public.vehicles (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  plate_number TEXT NOT NULL,
  vehicle_type TEXT NOT NULL,
  capacity_kg NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('Sẵn sàng', 'Đang chạy', 'Bảo trì'))
);

CREATE TABLE IF NOT EXISTS public.drivers (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  license_class TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('Sẵn sàng', 'Đang giao hàng'))
);

CREATE TABLE IF NOT EXISTS public.shipments (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  sales_order_id TEXT NOT NULL REFERENCES public.sales_orders(id),
  lot_codes TEXT[] NOT NULL DEFAULT '{}',
  vehicle_id TEXT NOT NULL REFERENCES public.vehicles(id),
  driver_id TEXT NOT NULL REFERENCES public.drivers(id),
  pickup_location TEXT NOT NULL DEFAULT '',
  delivery_location TEXT NOT NULL DEFAULT '',
  planned_at TIMESTAMPTZ NOT NULL,
  actual_delivered_at TIMESTAMPTZ,
  weight_kg NUMERIC(14,2) NOT NULL DEFAULT 0,
  carton_count INTEGER NOT NULL DEFAULT 0,
  shipping_cost_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  storage_condition TEXT NOT NULL DEFAULT '',
  simulated_gps_label TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN (
    'Chờ điều phối', 'Đã điều xe', 'Đã lấy hàng',
    'Đang vận chuyển', 'Đã giao', 'Phát sinh sự cố', 'Hoàn tất'
  )),
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.export_contracts (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  customer_id TEXT NOT NULL REFERENCES public.customers(id),
  destination_country TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES public.products(id),
  quantity_kg NUMERIC(14,2) NOT NULL DEFAULT 0,
  packaging_spec TEXT NOT NULL DEFAULT '',
  export_price_usd_per_kg NUMERIC(10,2) NOT NULL DEFAULT 0,
  exchange_rate_vnd NUMERIC(12,2) NOT NULL DEFAULT 25400,
  total_value_usd NUMERIC(16,2) NOT NULL DEFAULT 0,
  incoterms TEXT NOT NULL CHECK (incoterms IN ('FOB', 'CIF', 'CFR', 'EXW', 'DDP')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('L/C', 'T/T 30/70', 'D/P')),
  container_no TEXT NOT NULL DEFAULT '',
  carrier TEXT NOT NULL DEFAULT '',
  port_of_loading TEXT NOT NULL DEFAULT '',
  port_of_discharge TEXT NOT NULL DEFAULT '',
  etd DATE,
  eta DATE,
  status TEXT NOT NULL CHECK (status IN ('Đang chuẩn bị hồ sơ', 'Đã đóng container', 'Đang vận tải biển', 'Đã thông quan', 'Hoàn tất'))
);

CREATE TABLE IF NOT EXISTS public.export_contract_documents (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  export_contract_id TEXT NOT NULL REFERENCES public.export_contracts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  required_for_market BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL CHECK (status IN ('Chưa có', 'Đang chuẩn bị', 'Đã kiểm tra'))
);

-- 9. Finance, Lot Costing, Notifications, Tasks, Automation, Audit & Storage Documents
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  pay_date DATE NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('Thu', 'Chi')),
  party_type TEXT NOT NULL CHECK (party_type IN ('Khách hàng', 'Nhà cung cấp', 'Chi phí vận hành')),
  party_id TEXT,
  party_name TEXT NOT NULL,
  reference_doc_id TEXT,
  reference_doc_code TEXT,
  amount_vnd NUMERIC(16,2) NOT NULL CHECK (amount_vnd > 0),
  method TEXT NOT NULL CHECK (method IN ('Chuyển khoản', 'Tiền mặt', 'L/C - Ngân hàng')),
  category TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.lot_cost_records (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  lot_id TEXT NOT NULL UNIQUE REFERENCES public.inventory_lots(id) ON DELETE CASCADE,
  purchase_cost_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  inbound_freight_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  processing_cost_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  packaging_cost_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  direct_labor_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  other_allocated_vnd NUMERIC(16,2) NOT NULL DEFAULT 0,
  finished_kg NUMERIC(14,2) NOT NULL DEFAULT 0,
  sold_kg NUMERIC(14,2) NOT NULL DEFAULT 0,
  avg_sale_price_vnd NUMERIC(14,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'error', 'success')),
  module TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS public.tasks (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  module TEXT NOT NULL,
  assigned_to TEXT NOT NULL,
  due_date DATE NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('Cao', 'Trung bình', 'Thấp')),
  status TEXT NOT NULL CHECK (status IN ('Chờ xử lý', 'Đang làm', 'Hoàn thành')),
  source_rule TEXT
);

CREATE TABLE IF NOT EXISTS public.automation_rules (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  condition_text TEXT NOT NULL,
  action_text TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  last_triggered_at TIMESTAMPTZ,
  trigger_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor TEXT NOT NULL,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS public.storage_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id TEXT NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  bucket_name TEXT NOT NULL CHECK (bucket_name IN ('nasani-documents', 'nasani-media')),
  object_path TEXT NOT NULL UNIQUE,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes >= 0),
  entity_type TEXT NOT NULL DEFAULT 'general',
  entity_id TEXT,
  uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  uploaded_by_name TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for high-density ERP filters & joins
CREATE INDEX IF NOT EXISTS idx_growing_areas_org_sup ON public.growing_areas(organization_id, supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_org_date ON public.purchase_orders(organization_id, date_time DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_lots_org_wh_qc ON public.inventory_lots(organization_id, warehouse_id, qc_status);
CREATE INDEX IF NOT EXISTS idx_inventory_lots_trace ON public.inventory_lots(trace_code);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_lot_ts ON public.inventory_movements(lot_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sales_orders_org_date ON public.sales_orders(organization_id, order_date DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_org_ts ON public.audit_logs(organization_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_storage_docs_org ON public.storage_documents(organization_id, created_at DESC);

-- Updated_at triggers
DROP TRIGGER IF EXISTS trg_org_updated_at ON public.organizations;
CREATE TRIGGER trg_org_updated_at BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.user_profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_ga_updated_at ON public.growing_areas;
CREATE TRIGGER trg_ga_updated_at BEFORE UPDATE ON public.growing_areas FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_po_updated_at ON public.purchase_orders;
CREATE TRIGGER trg_po_updated_at BEFORE UPDATE ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_lots_updated_at ON public.inventory_lots;
CREATE TRIGGER trg_lots_updated_at BEFORE UPDATE ON public.inventory_lots FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Supabase Storage Buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('nasani-documents', 'nasani-documents', FALSE, 20971520, ARRAY['application/pdf', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/png', 'image/jpeg', 'text/csv']),
  ('nasani-media', 'nasani-media', FALSE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;
