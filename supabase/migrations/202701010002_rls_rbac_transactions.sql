-- ============================================================================
-- NASANI SMART AGRICULTURE ERP 2027
-- Migration 0002: RBAC Functions, Row Level Security (RLS), Public Trace View,
-- Storage Policies & Atomic Warehouse Transaction RPCs
-- ============================================================================

-- 1. Auth & Role Context Helpers (SECURITY DEFINER to safely resolve auth.uid())
CREATE OR REPLACE FUNCTION public.current_user_profile()
RETURNS public.user_profiles
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT *
  FROM public.user_profiles
  WHERE auth_user_id = auth.uid()
    AND status = 'Hoạt động'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_org_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.current_user_profile();
$$;

CREATE OR REPLACE FUNCTION public.current_erp_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.current_user_profile();
$$;

CREATE OR REPLACE FUNCTION public.has_erp_permission(perm TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r TEXT := public.current_erp_role();
BEGIN
  IF r IS NULL THEN RETURN FALSE; END IF;
  IF r IN ('super_admin', 'owner') THEN RETURN TRUE; END IF;

  IF perm = 'view' THEN RETURN TRUE; END IF;
  IF perm = 'create' THEN RETURN TRUE; END IF;
  IF perm = 'edit' THEN RETURN r NOT IN ('farmer', 'customer_dealer'); END IF;
  IF perm = 'approve' THEN RETURN r IN ('director', 'farm_manager', 'warehouse_manager', 'qc_staff', 'accountant'); END IF;
  IF perm = 'export' THEN RETURN r NOT IN ('warehouse_staff', 'production_staff', 'farmer', 'customer_dealer'); END IF;
  IF perm IN ('view_cost', 'view_profit', 'view_debt') THEN RETURN r IN ('director', 'accountant'); END IF;
  IF perm IN ('manage_users', 'manage_settings') THEN RETURN FALSE; END IF;

  RETURN FALSE;
END;
$$;

-- 2. Public-Safe QR Traceability View (Strips costs, prices & supplier debts)
CREATE OR REPLACE VIEW public.public_trace_lot_view AS
SELECT
  l.id,
  l.lot_code,
  l.trace_code,
  p.name_vi AS product_name_vi,
  p.name_en AS product_name_en,
  p.category,
  p.grade,
  ga.name AS growing_area_name,
  ga.internal_code AS growing_area_code,
  ga.province,
  ga.region,
  ga.certification_info,
  s.name AS supplier_name,
  w.name AS warehouse_name,
  l.received_date,
  l.production_date,
  l.packaging_date,
  l.expiry_date,
  l.qc_status,
  l.recalled,
  l.recall_reason,
  l.parent_lot_ids
FROM public.inventory_lots l
JOIN public.products p ON p.id = l.product_id
JOIN public.growing_areas ga ON ga.id = l.growing_area_id
JOIN public.suppliers s ON s.id = l.supplier_id
JOIN public.warehouses w ON w.id = l.warehouse_id;

GRANT SELECT ON public.public_trace_lot_view TO anon, authenticated;

-- 3. Enable RLS Across All Business Tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growing_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cultivation_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.harvest_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_list_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production_input_lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_lots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_counts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quality_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packaging_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.export_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.export_contract_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lot_cost_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storage_documents ENABLE ROW LEVEL SECURITY;

-- 4. Core RLS Policies
-- Organizations & Branches
CREATE POLICY org_select ON public.organizations FOR SELECT TO authenticated
  USING (id = public.current_org_id());
CREATE POLICY org_update ON public.organizations FOR UPDATE TO authenticated
  USING (id = public.current_org_id() AND public.has_erp_permission('manage_settings'));

CREATE POLICY branch_select ON public.branches FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id());

-- User Profiles
CREATE POLICY profile_select ON public.user_profiles FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id() AND (auth_user_id = auth.uid() OR public.has_erp_permission('manage_users') OR public.current_erp_role() = 'director'));
CREATE POLICY profile_manage ON public.user_profiles FOR ALL TO authenticated
  USING (organization_id = public.current_org_id() AND public.has_erp_permission('manage_users'))
  WITH CHECK (organization_id = public.current_org_id() AND public.has_erp_permission('manage_users'));

-- Farmer-scoped & Org-scoped Agriculture Tables
CREATE POLICY ga_select ON public.growing_areas FOR SELECT TO authenticated
  USING (
    organization_id = public.current_org_id()
    AND (
      public.current_erp_role() <> 'farmer'
      OR supplier_id = (SELECT linked_supplier_id FROM public.current_user_profile())
    )
  );
CREATE POLICY ga_write ON public.growing_areas FOR ALL TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'farm_manager'))
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'farm_manager'));

CREATE POLICY cult_log_select ON public.cultivation_logs FOR SELECT TO authenticated
  USING (
    organization_id = public.current_org_id()
    AND (
      public.current_erp_role() <> 'farmer'
      OR growing_area_id IN (SELECT id FROM public.growing_areas WHERE supplier_id = (SELECT linked_supplier_id FROM public.current_user_profile()))
    )
  );
CREATE POLICY cult_log_insert ON public.cultivation_logs FOR INSERT TO authenticated
  WITH CHECK (
    organization_id = public.current_org_id()
    AND (
      public.current_erp_role() IN ('super_admin', 'owner', 'director', 'farm_manager')
      OR (
        public.current_erp_role() = 'farmer'
        AND growing_area_id IN (SELECT id FROM public.growing_areas WHERE supplier_id = (SELECT linked_supplier_id FROM public.current_user_profile()))
      )
    )
  );

-- Products & Catalog (Readable by org + public website)
CREATE POLICY products_select ON public.products FOR SELECT TO anon, authenticated
  USING (status = 'Đang kinh doanh' OR organization_id = public.current_org_id());
CREATE POLICY products_write ON public.products FOR ALL TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'sales_staff', 'procurement_staff'))
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'sales_staff', 'procurement_staff'));

-- Purchase Orders (Farmer sees only own supplier POs)
CREATE POLICY po_select ON public.purchase_orders FOR SELECT TO authenticated
  USING (
    organization_id = public.current_org_id()
    AND public.current_erp_role() <> 'customer_dealer'
    AND (
      public.current_erp_role() <> 'farmer'
      OR supplier_id = (SELECT linked_supplier_id FROM public.current_user_profile())
    )
  );
CREATE POLICY po_write ON public.purchase_orders FOR ALL TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'procurement_staff', 'warehouse_manager'))
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'procurement_staff', 'warehouse_manager'));

-- Sales Orders (Customer/Dealer sees only own orders)
CREATE POLICY so_select ON public.sales_orders FOR SELECT TO authenticated
  USING (
    organization_id = public.current_org_id()
    AND public.current_erp_role() <> 'farmer'
    AND (
      public.current_erp_role() <> 'customer_dealer'
      OR customer_id = (SELECT linked_customer_id FROM public.current_user_profile())
    )
  );
CREATE POLICY so_write ON public.sales_orders FOR ALL TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'sales_staff', 'warehouse_manager'))
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'sales_staff', 'warehouse_manager'));

-- Inventory, QC & Production (Internal Staff Only)
CREATE POLICY inv_lots_select ON public.inventory_lots FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() NOT IN ('farmer', 'customer_dealer'));
CREATE POLICY inv_lots_write ON public.inventory_lots FOR ALL TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'warehouse_manager', 'warehouse_staff', 'qc_staff', 'production_staff'))
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'warehouse_manager', 'warehouse_staff', 'qc_staff', 'production_staff'));

CREATE POLICY inv_mov_select ON public.inventory_movements FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() NOT IN ('farmer', 'customer_dealer'));
CREATE POLICY inv_mov_insert ON public.inventory_movements FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'warehouse_manager', 'warehouse_staff', 'qc_staff', 'production_staff'));

CREATE POLICY qc_select ON public.quality_inspections FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() NOT IN ('farmer', 'customer_dealer'));
CREATE POLICY qc_write ON public.quality_inspections FOR ALL TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'qc_staff', 'warehouse_manager'))
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'qc_staff', 'warehouse_manager'));

-- Finance & Lot Costing (Restricted to Accountant / Director / Owner / Super Admin)
CREATE POLICY payments_select ON public.payment_transactions FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id() AND public.has_erp_permission('view_debt'));
CREATE POLICY payments_write ON public.payment_transactions FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'accountant'));

CREATE POLICY lot_cost_select ON public.lot_cost_records FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id() AND public.has_erp_permission('view_cost'));
CREATE POLICY lot_cost_write ON public.lot_cost_records FOR ALL TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'accountant'))
  WITH CHECK (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'accountant'));

-- CRM Leads (Public Website Quote Form allowed for anon INSERT)
CREATE POLICY crm_leads_insert_public ON public.crm_leads FOR INSERT TO anon, authenticated
  WITH CHECK (source = 'Website' OR organization_id = public.current_org_id());
CREATE POLICY crm_leads_select ON public.crm_leads FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() NOT IN ('farmer', 'customer_dealer'));

-- Audit Logs (Append-only)
CREATE POLICY audit_select ON public.audit_logs FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id() AND public.current_erp_role() IN ('super_admin', 'owner', 'director', 'accountant'));
CREATE POLICY audit_insert ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.current_org_id());

-- Storage Documents Table & Supabase Storage Bucket Policies
CREATE POLICY storage_docs_select ON public.storage_documents FOR SELECT TO authenticated
  USING (organization_id = public.current_org_id());
CREATE POLICY storage_docs_insert ON public.storage_documents FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.current_org_id());

CREATE POLICY storage_objects_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id IN ('nasani-documents', 'nasani-media'));
CREATE POLICY storage_objects_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id IN ('nasani-documents', 'nasani-media'));

-- ============================================================================
-- 5. ATOMIC DATABASE TRANSACTIONS (Consistent Warehouse, QC & Production RPCs)
-- ============================================================================

-- A. Receive Purchase Order to Warehouse (Prevents double receipt + writes ledger & audit)
CREATE OR REPLACE FUNCTION public.rpc_receive_purchase_order(
  p_po_id TEXT,
  p_warehouse_id TEXT,
  p_actor TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_po public.purchase_orders;
  v_item RECORD;
  v_lot_id TEXT;
  v_lot_code TEXT;
  v_trace_code TEXT;
  v_created_count INTEGER := 0;
BEGIN
  SELECT * INTO v_po FROM public.purchase_orders WHERE id = p_po_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy phiếu thu mua %', p_po_id;
  END IF;
  IF v_po.inventory_posted THEN
    RAISE EXCEPTION 'Phiếu thu mua % đã được nhập kho trước đó (chống nhập 2 lần)', v_po.code;
  END IF;
  IF v_po.status = 'Đã hủy' THEN
    RAISE EXCEPTION 'Không thể nhập kho phiếu đã hủy';
  END IF;

  FOR v_item IN SELECT * FROM public.purchase_order_items WHERE purchase_order_id = p_po_id LOOP
    v_created_count := v_created_count + 1;
    v_lot_id := 'lot-' || extract(epoch from clock_timestamp())::bigint || '-' || v_created_count;
    v_lot_code := 'LOT-' || to_char(CURRENT_DATE, 'YYYYMMDD') || '-' || substring(md5(v_lot_id) from 1 for 4);
    v_trace_code := 'NASANI-TRACE-2027-' || substring(md5(v_lot_id || v_po.code) from 1 for 6);

    INSERT INTO public.inventory_lots (
      id, organization_id, lot_code, trace_code, product_id, warehouse_id,
      rack_location, pallet_code, supplier_id, growing_area_id, purchase_order_id,
      received_date, expiry_date, on_hand_kg, reserved_kg, quarantined_kg,
      unit_cost_vnd, qc_status
    ) VALUES (
      v_lot_id, v_po.organization_id, v_lot_code, upper(v_trace_code), v_item.product_id,
      COALESCE(p_warehouse_id, v_po.warehouse_id),
      'Kệ tiếp nhận QC', 'PAL-IN', v_po.supplier_id, v_po.growing_area_id, v_po.id,
      CURRENT_DATE, CURRENT_DATE + 18, v_item.net_kg, 0, 0,
      v_item.unit_price_vnd, 'Chờ kiểm tra'
    );

    INSERT INTO public.inventory_movements (
      id, organization_id, doc_code, movement_type, lot_id, product_id,
      warehouse_id, quantity_delta_kg, balance_after_kg, reference_doc_id, performed_by, notes
    ) VALUES (
      'mov-' || extract(epoch from clock_timestamp())::bigint || '-' || v_created_count,
      v_po.organization_id, 'NK-' || v_po.code, 'Nhập kho thu mua', v_lot_id, v_item.product_id,
      COALESCE(p_warehouse_id, v_po.warehouse_id), v_item.net_kg, v_item.net_kg, v_po.id,
      p_actor, 'Nhập kho nguyên tử từ phiếu ' || v_po.code
    );
  END LOOP;

  UPDATE public.purchase_orders
  SET inventory_posted = TRUE,
      status = 'Chờ kiểm tra chất lượng',
      warehouse_id = COALESCE(p_warehouse_id, warehouse_id),
      updated_at = NOW()
  WHERE id = p_po_id;

  INSERT INTO public.audit_logs (id, organization_id, actor, role, action, entity, detail)
  VALUES ('aud-' || extract(epoch from clock_timestamp())::bigint, v_po.organization_id, p_actor, 'Hệ thống Backend', 'Nhập kho thu mua', v_po.code, 'Tạo ' || v_created_count || ' lô chờ kiểm định QC');

  RETURN jsonb_build_object('ok', TRUE, 'lotsCreated', v_created_count, 'poCode', v_po.code);
END;
$$;

-- B. Atomic Internal Warehouse Transfer (Source Out + Dest In in 1 DB Transaction)
CREATE OR REPLACE FUNCTION public.rpc_transfer_inventory_lot(
  p_lot_id TEXT,
  p_to_warehouse_id TEXT,
  p_quantity_kg NUMERIC,
  p_actor TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_src public.inventory_lots;
  v_available NUMERIC;
  v_dest_lot_id TEXT;
  v_doc TEXT;
BEGIN
  IF p_quantity_kg <= 0 THEN
    RAISE EXCEPTION 'Số lượng chuyển kho phải lớn hơn 0';
  END IF;

  SELECT * INTO v_src FROM public.inventory_lots WHERE id = p_lot_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy lô hàng %', p_lot_id;
  END IF;
  IF v_src.warehouse_id = p_to_warehouse_id THEN
    RAISE EXCEPTION 'Kho đích phải khác kho nguồn';
  END IF;
  IF v_src.recalled THEN
    RAISE EXCEPTION 'Lô % đang bị thu hồi, không thể chuyển kho', v_src.lot_code;
  END IF;

  v_available := v_src.on_hand_kg - v_src.reserved_kg - v_src.quarantined_kg;
  IF p_quantity_kg > v_available THEN
    RAISE EXCEPTION 'Số lượng chuyển (% kg) vượt tồn khả dụng (% kg)', p_quantity_kg, v_available;
  END IF;

  UPDATE public.inventory_lots
  SET on_hand_kg = on_hand_kg - p_quantity_kg,
      updated_at = NOW()
  WHERE id = p_lot_id;

  v_dest_lot_id := 'lot-trf-' || extract(epoch from clock_timestamp())::bigint;
  v_doc := 'CK-' || to_char(CURRENT_DATE, 'YYYYMMDD') || '-' || substring(md5(v_dest_lot_id) from 1 for 4);

  INSERT INTO public.inventory_lots (
    id, organization_id, lot_code, trace_code, product_id, warehouse_id,
    rack_location, pallet_code, supplier_id, growing_area_id, purchase_order_id,
    production_order_id, parent_lot_ids, received_date, production_date,
    packaging_date, expiry_date, on_hand_kg, reserved_kg, quarantined_kg,
    unit_cost_vnd, qc_status
  ) VALUES (
    v_dest_lot_id, v_src.organization_id, v_src.lot_code || '-T', v_src.trace_code || '-T',
    v_src.product_id, p_to_warehouse_id, 'Khu tiếp nhận chuyển kho', v_src.pallet_code,
    v_src.supplier_id, v_src.growing_area_id, v_src.purchase_order_id,
    v_src.production_order_id, array_append(v_src.parent_lot_ids, v_src.id),
    v_src.received_date, v_src.production_date, v_src.packaging_date, v_src.expiry_date,
    p_quantity_kg, 0, 0, v_src.unit_cost_vnd, v_src.qc_status
  );

  INSERT INTO public.inventory_movements (
    id, organization_id, doc_code, movement_type, lot_id, product_id,
    warehouse_id, target_warehouse_id, quantity_delta_kg, balance_after_kg,
    reference_doc_id, performed_by, notes
  ) VALUES
  (
    'mov-out-' || extract(epoch from clock_timestamp())::bigint,
    v_src.organization_id, v_doc, 'Chuyển kho xuất', v_src.id, v_src.product_id,
    v_src.warehouse_id, p_to_warehouse_id, -p_quantity_kg, v_src.on_hand_kg - p_quantity_kg,
    v_doc, p_actor, p_notes
  ),
  (
    'mov-in-' || extract(epoch from clock_timestamp())::bigint,
    v_src.organization_id, v_doc, 'Chuyển kho nhập', v_dest_lot_id, v_src.product_id,
    p_to_warehouse_id, v_src.warehouse_id, p_quantity_kg, p_quantity_kg,
    v_doc, p_actor, p_notes
  );

  INSERT INTO public.audit_logs (id, organization_id, actor, role, action, entity, detail)
  VALUES ('aud-' || extract(epoch from clock_timestamp())::bigint, v_src.organization_id, p_actor, 'Kho vận', 'Chuyển kho nội bộ', v_doc, 'Chuyển ' || p_quantity_kg || ' kg từ lô ' || v_src.lot_code);

  RETURN jsonb_build_object('ok', TRUE, 'docCode', v_doc, 'destLotId', v_dest_lot_id);
END;
$$;

-- C. Atomic Sales Order Goods Issue (Enforces QC = 'Đạt', Available Stock & No Double Issue)
CREATE OR REPLACE FUNCTION public.rpc_issue_sales_order_goods(
  p_order_id TEXT,
  p_actor TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_so public.sales_orders;
  v_item RECORD;
  v_lot public.inventory_lots;
  v_available NUMERIC;
BEGIN
  SELECT * INTO v_so FROM public.sales_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy đơn hàng %', p_order_id;
  END IF;
  IF v_so.goods_issued THEN
    RAISE EXCEPTION 'Đơn hàng % đã xuất kho trước đó', v_so.code;
  END IF;
  IF v_so.status = 'Đã hủy' THEN
    RAISE EXCEPTION 'Không thể xuất kho đơn hàng đã hủy';
  END IF;

  FOR v_item IN SELECT * FROM public.sales_order_items WHERE sales_order_id = p_order_id LOOP
    IF v_item.lot_id IS NOT NULL THEN
      SELECT * INTO v_lot FROM public.inventory_lots WHERE id = v_item.lot_id FOR UPDATE;
    ELSE
      SELECT * INTO v_lot FROM public.inventory_lots
      WHERE organization_id = v_so.organization_id
        AND product_id = v_item.product_id
        AND warehouse_id = v_so.warehouse_id
        AND qc_status = 'Đạt'
        AND recalled = FALSE
        AND (on_hand_kg - quarantined_kg) >= v_item.quantity_kg
      ORDER BY expiry_date ASC NULLS LAST
      LIMIT 1 FOR UPDATE;
    END IF;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Không tìm thấy lô đạt chuẩn QC có đủ tồn kho cho sản phẩm %', v_item.product_id;
    END IF;
    IF v_lot.qc_status <> 'Đạt' OR v_lot.recalled THEN
      RAISE EXCEPTION 'Chặn xuất kho: Lô % chưa đạt QC hoặc đang bị thu hồi', v_lot.lot_code;
    END IF;

    IF v_so.stock_reserved THEN
      v_available := v_lot.on_hand_kg - v_lot.quarantined_kg;
    ELSE
      v_available := v_lot.on_hand_kg - v_lot.reserved_kg - v_lot.quarantined_kg;
    END IF;

    IF v_item.quantity_kg > v_available THEN
      RAISE EXCEPTION 'Lô % không đủ tồn khả dụng (% kg)', v_lot.lot_code, v_available;
    END IF;

    UPDATE public.inventory_lots
    SET on_hand_kg = on_hand_kg - v_item.quantity_kg,
        reserved_kg = CASE WHEN v_so.stock_reserved THEN GREATEST(0, reserved_kg - v_item.quantity_kg) ELSE reserved_kg END,
        updated_at = NOW()
    WHERE id = v_lot.id;

    INSERT INTO public.inventory_movements (
      id, organization_id, doc_code, movement_type, lot_id, product_id,
      warehouse_id, quantity_delta_kg, balance_after_kg, reference_doc_id, performed_by, notes
    ) VALUES (
      'mov-so-' || extract(epoch from clock_timestamp())::bigint || '-' || substring(md5(v_item.id) from 1 for 4),
      v_so.organization_id, 'XK-' || v_so.code, 'Xuất kho bán hàng', v_lot.id, v_item.product_id,
      v_lot.warehouse_id, -v_item.quantity_kg, v_lot.on_hand_kg - v_item.quantity_kg, v_so.id,
      p_actor, 'Xuất kho bán đơn ' || v_so.code
    );
  END LOOP;

  UPDATE public.sales_orders
  SET goods_issued = TRUE,
      stock_reserved = FALSE,
      status = 'Đang vận chuyển'
  WHERE id = p_order_id;

  INSERT INTO public.audit_logs (id, organization_id, actor, role, action, entity, detail)
  VALUES ('aud-' || extract(epoch from clock_timestamp())::bigint, v_so.organization_id, p_actor, 'Kho vận', 'Xuất kho bán hàng', v_so.code, 'Đã xuất kho theo chuẩn QC Đạt');

  RETURN jsonb_build_object('ok', TRUE, 'orderCode', v_so.code);
END;
$$;
