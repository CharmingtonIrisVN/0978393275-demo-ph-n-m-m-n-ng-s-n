# KẾ HOẠCH CHUYỂN ĐỔI (MIGRATION PLAN): LOCALSTORAGE → SUPABASE POSTGRESQL + AUTH + STORAGE

## 1. Kiểm tra Cấu trúc Dữ liệu & Quan hệ Hiện hành (`src/types/erp.ts` & `src/context/ErpContext.tsx`)

Hệ thống **NASANI SMART AGRICULTURE ERP 2027** hiện đang vận hành 33 thực thể liên kết chặt chẽ qua khóa ngoại logic trong `ErpState`:

1. **Tổ chức & Nhân sự (Auth & RBAC)**:
   - `organizations` (1) → `branches` (N)
   - `user_profiles` (liên kết `auth.users.id`) → `organizations`, `branches`, tùy chọn `linked_supplier_id` (vai trò `farmer`), `linked_customer_id` (vai trò `customer_dealer`).
2. **Nông nghiệp & Vùng trồng (NASANI FARM)**:
   - `suppliers` (1) → `growing_areas` (N)
   - `growing_areas` (1) → `seasons` (N), `cultivation_logs` (N), `harvest_plans` (N)
3. **Thu mua & Sản phẩm (NASANI PROCUREMENT)**:
   - `products` (1) ↔ `price_list_entries` (N)
   - `purchase_orders` → `suppliers`, `growing_areas`, `warehouses`, `seasons`
   - `purchase_order_items` (`ON DELETE CASCADE`) → `purchase_orders`, `products`; ràng buộc `gross_kg >= tare_kg >= 0`, `net_kg = gross_kg - tare_kg`.
4. **Kho vận & Chất lượng (NASANI WMS & QC)**:
   - `warehouses` → `branches`
   - `inventory_lots` → `products`, `warehouses`, `suppliers`, `growing_areas`, `purchase_orders`, `production_orders`, `parent_lot_ids TEXT[]`
   - `inventory_movements` (Sổ cái bất biến) → `inventory_lots`, `products`, `warehouses`, `target_warehouse_id`
   - `stock_counts` → `warehouses`, `inventory_lots`
   - `quality_inspections` → `inventory_lots`, `products`, `purchase_orders`, `target_warehouse_id`
5. **Sản xuất & Truy xuất (NASANI PRODUCTION & TRACE)**:
   - `production_orders` → `branches`, `products (output_product_id)`, `warehouses`, `created_lot_id`
   - `production_input_lots` → `production_orders`, `inventory_lots`
   - `packaging_orders` → `inventory_lots`, `products`
   - `public.public_trace_lot_view` (chỉ đọc công khai trường an toàn, ẩn `unit_cost_vnd` và công nợ).
6. **Kinh doanh, CRM, Vận chuyển & Xuất khẩu (SALES, CRM, LOGISTICS, EXPORT)**:
   - `customers`, `crm_leads`
   - `quotations` + `quotation_items` → `customers`, `converted_order_id` (khóa 1-1 chống chuyển đơn trùng)
   - `sales_orders` + `sales_order_items` → `customers`, `quotations`, `warehouses`, `branches`, `inventory_lots`
   - `vehicles`, `drivers`, `shipments` → `sales_orders`, `vehicles`, `drivers`
   - `export_contracts` + `export_contract_documents` → `customers`, `products`
7. **Tài chính, Tự động hóa, Tài liệu & Nhật ký (FINANCE, STORAGE, AUDIT)**:
   - `payment_transactions`, `lot_cost_records` → `inventory_lots`
   - `notifications`, `tasks`, `automation_rules`
   - `audit_logs` (chỉ cho phép `INSERT` + `SELECT` theo quyền, không sửa/xóa)
   - `storage_documents` → liên kết Supabase Storage buckets (`nasani-documents`, `nasani-media`).

---

## 2. Thứ tự Chạy Migration SQL trên Supabase

1. Chạy `supabase/migrations/202701010001_nasani_erp_schema.sql` trong **Supabase Dashboard → SQL Editor** (hoặc `supabase db push`).
2. Chạy `supabase/migrations/202701010002_rls_rbac_transactions.sql` để kích hoạt:
   - Row Level Security (RLS) trên toàn bộ bảng.
   - Hàm kiểm tra phân quyền (`current_erp_role()`, `has_erp_permission()`).
   - Chính sách bảo mật cho Storage buckets `nasani-documents` (private) và `nasani-media`.
   - 5 Stored Procedure giao dịch kho nguyên tử (`FOR UPDATE` row lock) chống race condition & xuất âm/xuất 2 lần.

---

## 3. Quy trình Chuyển dữ liệu An toàn (Zero Data Loss)

1. **Bước 1 — Sao lưu bắt buộc**: Người dùng tải bản sao lưu JSON hiện tại từ màn hình **Sao lưu & Kết nối Backend** trước khi đồng bộ. Dữ liệu Demo trên `localStorage` **không bao giờ bị xóa tự động**.
2. **Bước 2 — Cấu hình Secrets bảo mật**: Thiết lập `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` trong bảng Secrets của môi trường server (không hardcode vào mã nguồn).
3. **Bước 3 — Xác thực kết nối & Đăng nhập Supabase Auth**: Server thực hiện kiểm tra kết nối thực qua `/api/supabase/status`. Chỉ khi kiểm tra thành công mới cho phép chuyển sang chế độ Supabase.
4. **Bước 4 — Đồng bộ Idempotent**: Tài khoản `owner` / `super_admin` nhấn **Đồng bộ bản sao lưu Demo lên Supabase** (`/api/erp/migrate-demo`), server xác thực quyền và ghi tuần tự theo thứ tự khóa ngoại (Organizations → Branches → Suppliers/Products/Warehouses → Growing Areas/Seasons → Lots → PO/SO/QC/Production → Finance/Logs).
