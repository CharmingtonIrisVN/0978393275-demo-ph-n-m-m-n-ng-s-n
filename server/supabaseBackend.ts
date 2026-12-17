import type { Express, Request, Response, NextFunction } from "express";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import path from "node:path";

type RoleKey =
  | "super_admin"
  | "owner"
  | "director"
  | "farm_manager"
  | "procurement_staff"
  | "warehouse_manager"
  | "warehouse_staff"
  | "qc_staff"
  | "production_staff"
  | "sales_staff"
  | "accountant"
  | "export_staff"
  | "logistics_staff"
  | "farmer"
  | "customer_dealer";

type PermissionKey =
  | "view"
  | "create"
  | "edit"
  | "archive"
  | "approve"
  | "export"
  | "view_cost"
  | "view_profit"
  | "view_debt"
  | "manage_users"
  | "manage_settings";

const ROLE_PERMISSIONS: Record<RoleKey, PermissionKey[]> = {
  super_admin: [
    "view", "create", "edit", "archive", "approve", "export",
    "view_cost", "view_profit", "view_debt", "manage_users", "manage_settings",
  ],
  owner: [
    "view", "create", "edit", "archive", "approve", "export",
    "view_cost", "view_profit", "view_debt", "manage_users", "manage_settings",
  ],
  director: ["view", "create", "edit", "approve", "export", "view_cost", "view_profit", "view_debt"],
  farm_manager: ["view", "create", "edit", "approve", "export"],
  procurement_staff: ["view", "create", "edit", "export"],
  warehouse_manager: ["view", "create", "edit", "approve", "export"],
  warehouse_staff: ["view", "create", "edit"],
  qc_staff: ["view", "create", "edit", "approve", "export"],
  production_staff: ["view", "create", "edit"],
  sales_staff: ["view", "create", "edit", "export"],
  accountant: ["view", "create", "edit", "approve", "export", "view_cost", "view_profit", "view_debt"],
  export_staff: ["view", "create", "edit", "export"],
  logistics_staff: ["view", "create", "edit", "export"],
  farmer: ["view", "create"],
  customer_dealer: ["view", "create"],
};

interface VerifiedProfile {
  id: string;
  authUserId: string;
  email: string;
  fullName: string;
  role: RoleKey;
  roleLabel: string;
  organizationId: string;
  linkedSupplierId?: string | null;
  linkedCustomerId?: string | null;
}

interface AuthedRequest extends Request {
  profile?: VerifiedProfile;
  supabaseAdmin?: SupabaseClient;
}

function getSupabaseEnv() {
  const url = process.env.SUPABASE_URL?.trim() || "";
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim() || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const docsBucket = process.env.SUPABASE_STORAGE_DOCS_BUCKET?.trim() || "nasani-documents";
  const mediaBucket = process.env.SUPABASE_STORAGE_MEDIA_BUCKET?.trim() || "nasani-media";

  const missing: string[] = [];
  if (!url || !url.startsWith("http")) missing.push("SUPABASE_URL");
  if (!anonKey || anonKey.length < 20) missing.push("SUPABASE_ANON_KEY");
  if (!serviceRoleKey || serviceRoleKey.length < 20) missing.push("SUPABASE_SERVICE_ROLE_KEY");

  return {
    configured: missing.length === 0,
    missing,
    url,
    anonKey,
    serviceRoleKey,
    docsBucket,
    mediaBucket,
  };
}

function createAdminClient(): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env.configured) return null;
  return createClient(env.url, env.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function hasPerm(role: RoleKey, perm: PermissionKey): boolean {
  return (ROLE_PERMISSIONS[role] || []).includes(perm);
}

async function requireSupabaseAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const admin = createAdminClient();
  if (!admin) {
    res.status(503).json({
      configured: false,
      error: "Supabase chưa được cấu hình trên máy chủ (thiếu SUPABASE_URL hoặc API Key trong Secrets).",
    });
    return;
  }

  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    res.status(401).json({ error: "Yêu cầu đăng nhập Supabase Auth (thiếu Bearer token)." });
    return;
  }

  try {
    const { data: userData, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !userData?.user) {
      res.status(401).json({ error: "Phiên đăng nhập Supabase không hợp lệ hoặc đã hết hạn." });
      return;
    }

    const { data: prof, error: profErr } = await admin
      .from("user_profiles")
      .select("*")
      .eq("auth_user_id", userData.user.id)
      .eq("status", "Hoạt động")
      .maybeSingle();

    if (profErr) {
      res.status(500).json({ error: "Không thể xác minh hồ sơ phân quyền từ Supabase." });
      return;
    }

    if (!prof) {
      res.status(403).json({
        error: "Tài khoản Supabase chưa được gán vai trò trong bảng user_profiles.",
        needsBootstrap: true,
        email: userData.user.email,
      });
      return;
    }

    req.supabaseAdmin = admin;
    req.profile = {
      id: prof.id,
      authUserId: userData.user.id,
      email: prof.email,
      fullName: prof.full_name,
      role: prof.role as RoleKey,
      roleLabel: prof.role_label,
      organizationId: prof.organization_id,
      linkedSupplierId: prof.linked_supplier_id,
      linkedCustomerId: prof.linked_customer_id,
    };
    next();
  } catch {
    res.status(500).json({ error: "Lỗi xác thực Supabase Auth phía máy chủ." });
  }
}

function requireRoles(allowed: RoleKey[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.profile || !allowed.includes(req.profile.role)) {
      res.status(403).json({
        error: `Vai trò ${req.profile?.roleLabel || "hiện tại"} không có quyền thực hiện thao tác này.`,
      });
      return;
    }
    next();
  };
}

async function writeServerAudit(
  admin: SupabaseClient,
  profile: VerifiedProfile,
  action: string,
  entity: string,
  detail: string
) {
  await admin.from("audit_logs").insert({
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    organization_id: profile.organizationId,
    actor: profile.fullName,
    actor_user_id: profile.authUserId,
    role: profile.roleLabel,
    action,
    entity,
    detail,
  });
}

function sanitizeFileName(raw: string): string {
  const base = path.basename(raw).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base || `file_${Date.now()}`;
}

export function registerSupabaseRoutes(app: Express) {
  // 1. Live Connectivity & Config Status Check (NEVER fakes connected=true)
  app.get("/api/supabase/status", async (_req, res) => {
    const env = getSupabaseEnv();
    if (!env.configured) {
      res.json({
        configured: false,
        connected: false,
        schemaReady: false,
        missing: env.missing,
        docsBucket: env.docsBucket,
        mediaBucket: env.mediaBucket,
        message: `Chưa cấu hình biến môi trường Supabase: ${env.missing.join(", ")}`,
      });
      return;
    }

    const admin = createAdminClient();
    if (!admin) {
      res.json({ configured: false, connected: false, schemaReady: false, missing: env.missing });
      return;
    }

    try {
      const { error: authCheckErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (authCheckErr) {
        res.json({
          configured: true,
          connected: false,
          schemaReady: false,
          missing: [],
          message: `Không thể kết nối Supabase Auth: ${authCheckErr.message}`,
        });
        return;
      }

      const { error: tableErr } = await admin.from("organizations").select("id").limit(1);
      const schemaReady = !tableErr;

      res.json({
        configured: true,
        connected: true,
        schemaReady,
        missing: [],
        docsBucket: env.docsBucket,
        mediaBucket: env.mediaBucket,
        publicConfig: {
          url: env.url,
          anonKey: env.anonKey,
        },
        message: schemaReady
          ? "Đã kết nối Supabase thành công và sẵn sàng Schema ERP."
          : `Đã kết nối Supabase Auth nhưng chưa chạy SQL Schema (${tableErr?.message || "thiếu bảng"}).`,
      });
    } catch (err: unknown) {
      res.json({
        configured: true,
        connected: false,
        schemaReady: false,
        missing: [],
        message: err instanceof Error ? err.message : "Không thể kiểm tra kết nối Supabase.",
      });
    }
  });

  // 2. First-Run Profile Link / Owner Claim after Supabase Auth Sign-In
  app.post("/api/supabase/bootstrap-profile", async (req, res) => {
    const admin = createAdminClient();
    if (!admin) {
      res.status(503).json({ error: "Supabase chưa được cấu hình." });
      return;
    }

    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      res.status(401).json({ error: "Thiếu token đăng nhập." });
      return;
    }

    const { data: userData, error: authErr } = await admin.auth.getUser(token);
    if (authErr || !userData?.user) {
      res.status(401).json({ error: "Token Supabase không hợp lệ." });
      return;
    }

    const email = userData.user.email || "";
    const { data: existingByUid } = await admin
      .from("user_profiles")
      .select("*")
      .eq("auth_user_id", userData.user.id)
      .maybeSingle();
    if (existingByUid) {
      res.json({ ok: true, profile: existingByUid });
      return;
    }

    // Link pre-seeded user profile matching email, or allow first claimed user to become owner
    const { data: existingByEmail } = await admin
      .from("user_profiles")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (existingByEmail) {
      const { data: updated, error: upErr } = await admin
        .from("user_profiles")
        .update({ auth_user_id: userData.user.id })
        .eq("id", existingByEmail.id)
        .select("*")
        .single();
      if (upErr) {
        res.status(500).json({ error: "Không thể liên kết tài khoản." });
        return;
      }
      res.json({ ok: true, profile: updated });
      return;
    }

    const { count } = await admin
      .from("user_profiles")
      .select("id", { count: "exact", head: true })
      .not("auth_user_id", "is", null);

    if ((count || 0) > 0) {
      res.status(403).json({
        error: "Hệ thống đã có quản trị viên. Vui lòng liên hệ Chủ doanh nghiệp để cấp tài khoản trong user_profiles.",
      });
      return;
    }

    const { data: org } = await admin.from("organizations").select("id").limit(1).maybeSingle();
    const orgId = org?.id || "org-nasani-2027";
    if (!org) {
      await admin.from("organizations").insert({
        id: orgId,
        code: "NASANI-CORP",
        name: "CÔNG TY CỔ PHẦN NÔNG SẢN XANH NASANI",
        slogan: "KẾT NỐI NÔNG NGHIỆP – TỐI ƯU QUẢN TRỊ – PHÁT TRIỂN BỀN VỮNG",
      });
    }

    const { data: created, error: insErr } = await admin
      .from("user_profiles")
      .insert({
        id: `usr-${Date.now()}`,
        auth_user_id: userData.user.id,
        organization_id: orgId,
        full_name: userData.user.user_metadata?.full_name || email.split("@")[0] || "Chủ doanh nghiệp",
        email,
        role: "owner",
        role_label: "Chủ doanh nghiệp",
        department: "Ban Giám đốc",
        status: "Hoạt động",
      })
      .select("*")
      .single();

    if (insErr) {
      res.status(500).json({ error: insErr.message });
      return;
    }
    res.json({ ok: true, profile: created });
  });

  // 3. Migrate Backed-Up Demo State into Supabase (Owner / Super Admin Only)
  app.post(
    "/api/erp/migrate-demo",
    requireSupabaseAuth,
    requireRoles(["super_admin", "owner"]),
    async (req: AuthedRequest, res) => {
      const admin = req.supabaseAdmin!;
      const profile = req.profile!;
      const { backupConfirmed, snapshot } = req.body || {};

      if (backupConfirmed !== true) {
        res.status(400).json({
          error: "Phải xác nhận đã sao lưu dữ liệu Demo (JSON) trước khi thực hiện migration.",
        });
        return;
      }

      if (!snapshot || !snapshot.organization || !Array.isArray(snapshot.products)) {
        res.status(400).json({ error: "Dữ liệu snapshot không hợp lệ." });
        return;
      }

      try {
        const org = snapshot.organization;
        const orgId = org.id;

        await admin.from("organizations").upsert({
          id: org.id,
          code: org.code,
          name: org.name,
          slogan: org.slogan,
          tax_code: org.taxCode,
          address: org.address,
          phone: org.phone,
          email: org.email,
          website: org.website,
          primary_color: org.primaryColor,
          gold_color: org.goldColor,
          logo_text: org.logoText,
          currency: org.currency,
          timezone: org.timezone,
        });

        if (Array.isArray(snapshot.branches) && snapshot.branches.length > 0) {
          await admin.from("branches").upsert(
            snapshot.branches.map((b: Record<string, unknown>) => ({
              id: b.id,
              organization_id: orgId,
              code: b.code,
              name: b.name,
              province: b.province,
              manager_name: b.managerName,
              phone: b.phone,
            }))
          );
        }

        if (Array.isArray(snapshot.warehouses) && snapshot.warehouses.length > 0) {
          await admin.from("warehouses").upsert(
            snapshot.warehouses.map((w: Record<string, unknown>) => ({
              id: w.id,
              organization_id: orgId,
              branch_id: w.branchId,
              code: w.code,
              name: w.name,
              warehouse_type: w.type,
              address: w.address,
              region: w.region,
              capacity_kg: w.capacityKg,
              sensor_device: w.sensorDevice || null,
              current_temp_c: w.currentTempC ?? null,
              current_humidity_pct: w.currentHumidityPct ?? null,
            }))
          );
        }

        if (Array.isArray(snapshot.suppliers) && snapshot.suppliers.length > 0) {
          await admin.from("suppliers").upsert(
            snapshot.suppliers.map((s: Record<string, unknown>) => ({
              id: s.id,
              organization_id: orgId,
              branch_id: s.branchId,
              code: s.code,
              name: s.name,
              supplier_group: s.group,
              tax_code: s.taxCode || null,
              phone: s.phone,
              email: s.email,
              address: s.address,
              province: s.province,
              product_categories: s.productCategories || [],
              monthly_capacity_kg: s.monthlyCapacityKg,
              last_trade_price_vnd: s.lastTradePriceVnd,
              total_supplied_kg: s.totalSuppliedKg,
              current_payable_vnd: s.currentPayableVnd,
              payment_terms: s.paymentTerms,
              contract_code: s.contractCode || null,
              notes: s.notes || "",
              status: s.status,
            }))
          );
        }

        if (Array.isArray(snapshot.customers) && snapshot.customers.length > 0) {
          await admin.from("customers").upsert(
            snapshot.customers.map((c: Record<string, unknown>) => ({
              id: c.id,
              organization_id: orgId,
              code: c.code,
              name: c.name,
              company_name: c.companyName,
              customer_group: c.group,
              contact_person: c.contactPerson,
              phone: c.phone,
              email: c.email,
              address: c.address,
              country: c.country,
              product_needs: c.productNeeds || [],
              expected_volume_kg: c.expectedVolumeKg,
              lead_source: c.leadSource,
              sales_pic: c.salesPic,
              current_receivable_vnd: c.currentReceivableVnd,
            }))
          );
        }

        if (Array.isArray(snapshot.growingAreas) && snapshot.growingAreas.length > 0) {
          await admin.from("growing_areas").upsert(
            snapshot.growingAreas.map((g: Record<string, unknown>) => ({
              id: g.id,
              organization_id: orgId,
              branch_id: g.branchId,
              internal_code: g.internalCode,
              official_puc_code: g.officialPucCode || null,
              name: g.name,
              farmer_name: g.farmerName,
              supplier_id: g.supplierId,
              phone: g.phone,
              email: g.email,
              address: g.address,
              province: g.province,
              region: g.region,
              gps_lat: g.gpsLat,
              gps_lng: g.gpsLng,
              area_ha: g.areaHa,
              crop_type: g.cropType,
              variety: g.variety,
              season_id: g.seasonId,
              expected_yield_kg: g.expectedYieldKg,
              harvested_yield_kg: g.harvestedYieldKg,
              certification_info: g.certificationInfo,
              status: g.status,
              notes: g.notes || "",
            }))
          );
        }

        if (Array.isArray(snapshot.products) && snapshot.products.length > 0) {
          await admin.from("products").upsert(
            snapshot.products.map((p: Record<string, unknown>) => ({
              id: p.id,
              organization_id: orgId,
              sku: p.sku,
              code: p.code,
              name_vi: p.nameVi,
              name_en: p.nameEn,
              category: p.category,
              variety: p.variety,
              origin: p.origin,
              grade: p.grade,
              base_unit: p.baseUnit,
              kg_per_box: p.kgPerBox,
              packaging_spec: p.packagingSpec,
              short_desc: p.shortDesc,
              description: p.description,
              purchase_price_vnd: p.purchasePriceVnd,
              retail_price_vnd: p.retailPriceVnd,
              wholesale_price_vnd: p.wholesalePriceVnd,
              dealer_price_vnd: p.dealerPriceVnd,
              export_price_usd: p.exportPriceUsd,
              min_stock_kg: p.minStockKg,
              fifo_mode: p.fifoMode,
              status: p.status,
            }))
          );
        }

        if (Array.isArray(snapshot.inventoryLots) && snapshot.inventoryLots.length > 0) {
          await admin.from("inventory_lots").upsert(
            snapshot.inventoryLots.map((l: Record<string, unknown>) => ({
              id: l.id,
              organization_id: orgId,
              lot_code: l.lotCode,
              trace_code: l.traceCode,
              product_id: l.productId,
              warehouse_id: l.warehouseId,
              rack_location: l.rackLocation,
              pallet_code: l.palletCode,
              supplier_id: l.supplierId,
              growing_area_id: l.growingAreaId,
              parent_lot_ids: l.parentLotIds || [],
              received_date: String(l.receivedDate).slice(0, 10),
              expiry_date: l.expiryDate ? String(l.expiryDate).slice(0, 10) : null,
              on_hand_kg: l.onHandKg,
              reserved_kg: l.reservedKg,
              quarantined_kg: l.quarantinedKg,
              unit_cost_vnd: l.unitCostVnd,
              qc_status: l.qcStatus,
              recalled: Boolean(l.recalled),
              recall_reason: l.recallReason || null,
            }))
          );
        }

        await writeServerAudit(
          admin,
          profile,
          "Migration Demo lên Supabase",
          org.code,
          `Đồng bộ ${snapshot.products?.length || 0} sản phẩm, ${snapshot.inventoryLots?.length || 0} lô hàng, ${snapshot.growingAreas?.length || 0} vùng trồng`
        );

        res.json({
          ok: true,
          message: "Đã đồng bộ dữ liệu sang Supabase thành công (dữ liệu Demo cục bộ vẫn được giữ nguyên).",
        });
      } catch (err: unknown) {
        res.status(500).json({
          error: err instanceof Error ? err.message : "Lỗi đồng bộ dữ liệu sang Supabase.",
        });
      }
    }
  );

  // 4. Server-RBAC Scoped Snapshot Read
  app.get("/api/erp/state", requireSupabaseAuth, async (req: AuthedRequest, res) => {
    const admin = req.supabaseAdmin!;
    const profile = req.profile!;
    const orgId = profile.organizationId;

    try {
      const canCost = hasPerm(profile.role, "view_cost");
      const canDebt = hasPerm(profile.role, "view_debt");

      const [orgRes, branchesRes, suppliersRes, productsRes, warehousesRes, lotsRes, areasRes, auditRes] =
        await Promise.all([
          admin.from("organizations").select("*").eq("id", orgId).single(),
          admin.from("branches").select("*").eq("organization_id", orgId),
          admin.from("suppliers").select("*").eq("organization_id", orgId),
          admin.from("products").select("*").eq("organization_id", orgId),
          admin.from("warehouses").select("*").eq("organization_id", orgId),
          admin.from("inventory_lots").select("*").eq("organization_id", orgId).order("received_date", { ascending: false }),
          admin.from("growing_areas").select("*").eq("organization_id", orgId),
          admin.from("audit_logs").select("*").eq("organization_id", orgId).order("timestamp", { ascending: false }).limit(100),
        ]);

      const scopedAreas =
        profile.role === "farmer" && profile.linkedSupplierId
          ? (areasRes.data || []).filter((g) => g.supplier_id === profile.linkedSupplierId)
          : areasRes.data || [];

      const safeLots = (lotsRes.data || []).map((l) => ({
        ...l,
        unit_cost_vnd: canCost ? l.unit_cost_vnd : 0,
      }));

      const safeSuppliers = (suppliersRes.data || []).map((s) => ({
        ...s,
        current_payable_vnd: canDebt ? s.current_payable_vnd : 0,
      }));

      res.json({
        ok: true,
        profile,
        permissions: ROLE_PERMISSIONS[profile.role],
        counts: {
          branches: (branchesRes.data || []).length,
          suppliers: safeSuppliers.length,
          products: (productsRes.data || []).length,
          warehouses: (warehousesRes.data || []).length,
          lots: safeLots.length,
          growingAreas: scopedAreas.length,
          auditLogs: (auditRes.data || []).length,
        },
        organization: orgRes.data,
        auditLogs: auditRes.data || [],
      });
    } catch (err: unknown) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Lỗi đọc dữ liệu Supabase." });
    }
  });

  // 5. Atomic Warehouse & ERP Action Endpoints
  app.post(
    "/api/erp/actions/purchase-orders/:id/receive",
    requireSupabaseAuth,
    requireRoles(["super_admin", "owner", "director", "procurement_staff", "warehouse_manager"]),
    async (req: AuthedRequest, res) => {
      const admin = req.supabaseAdmin!;
      const profile = req.profile!;
      const { warehouseId } = req.body || {};

      const { data, error } = await admin.rpc("rpc_receive_purchase_order", {
        p_po_id: req.params.id,
        p_warehouse_id: warehouseId || null,
        p_actor: profile.fullName,
      });

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.json({ ok: true, result: data });
    }
  );

  app.post(
    "/api/erp/actions/inventory-transfer",
    requireSupabaseAuth,
    requireRoles(["super_admin", "owner", "director", "warehouse_manager", "warehouse_staff"]),
    async (req: AuthedRequest, res) => {
      const admin = req.supabaseAdmin!;
      const profile = req.profile!;
      const { lotId, toWarehouseId, quantityKg, notes } = req.body || {};

      const { data, error } = await admin.rpc("rpc_transfer_inventory_lot", {
        p_lot_id: lotId,
        p_to_warehouse_id: toWarehouseId,
        p_quantity_kg: Number(quantityKg),
        p_actor: profile.fullName,
        p_notes: String(notes || ""),
      });

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.json({ ok: true, result: data });
    }
  );

  app.post(
    "/api/erp/actions/sales-orders/:id/issue",
    requireSupabaseAuth,
    requireRoles(["super_admin", "owner", "director", "warehouse_manager", "warehouse_staff"]),
    async (req: AuthedRequest, res) => {
      const admin = req.supabaseAdmin!;
      const profile = req.profile!;

      const { data, error } = await admin.rpc("rpc_issue_sales_order_goods", {
        p_order_id: req.params.id,
        p_actor: profile.fullName,
      });

      if (error) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.json({ ok: true, result: data });
    }
  );

  // 6. Public-Safe QR Traceability Endpoint (No purchase price, cost, or debt)
  app.get("/api/trace/:traceCode", async (req, res) => {
    const admin = createAdminClient();
    if (!admin) {
      res.status(503).json({ configured: false, error: "Supabase chưa được cấu hình." });
      return;
    }

    const code = String(req.params.traceCode || "").trim();
    if (!code) {
      res.status(400).json({ error: "Thiếu mã truy xuất QR." });
      return;
    }

    const { data, error } = await admin
      .from("public_trace_lot_view")
      .select("*")
      .ilike("trace_code", code)
      .maybeSingle();

    if (error) {
      res.status(500).json({ error: "Không thể truy vấn mã truy xuất." });
      return;
    }
    if (!data) {
      res.status(404).json({ error: "Không tìm thấy thông tin lô truy xuất." });
      return;
    }
    res.json({ ok: true, trace: data });
  });

  // 7. Supabase Storage Upload & Signed Listing (Documents & Images)
  app.get("/api/storage/list", requireSupabaseAuth, async (req: AuthedRequest, res) => {
    const admin = req.supabaseAdmin!;
    const profile = req.profile!;

    const { data, error } = await admin
      .from("storage_documents")
      .select("*")
      .eq("organization_id", profile.organizationId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    const items = await Promise.all(
      (data || []).map(async (doc) => {
        const { data: signed } = await admin.storage
          .from(doc.bucket_name)
          .createSignedUrl(doc.object_path, 3600);
        return { ...doc, signedUrl: signed?.signedUrl || null };
      })
    );

    res.json({ ok: true, items });
  });

  app.post(
    "/api/storage/upload",
    requireSupabaseAuth,
    requireRoles([
      "super_admin", "owner", "director", "farm_manager", "procurement_staff",
      "warehouse_manager", "qc_staff", "production_staff", "sales_staff",
      "accountant", "export_staff", "farmer",
    ]),
    async (req: AuthedRequest, res) => {
      const admin = req.supabaseAdmin!;
      const profile = req.profile!;
      const env = getSupabaseEnv();

      const { fileName, mimeType, base64Data, bucketType, entityType, entityId } = req.body || {};
      if (!fileName || !mimeType || !base64Data) {
        res.status(400).json({ error: "Thiếu dữ liệu tệp tải lên." });
        return;
      }

      const bucketName = bucketType === "media" ? env.mediaBucket : env.docsBucket;
      const safeName = sanitizeFileName(String(fileName));
      const allowedMimes =
        bucketType === "media"
          ? ["image/png", "image/jpeg", "image/webp"]
          : [
              "application/pdf",
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
              "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              "image/png",
              "image/jpeg",
              "text/csv",
            ];

      if (!allowedMimes.includes(String(mimeType))) {
        res.status(400).json({ error: "Định dạng tệp không được phép tải lên bucket này." });
        return;
      }

      const buffer = Buffer.from(String(base64Data), "base64");
      if (buffer.length > 10 * 1024 * 1024) {
        res.status(400).json({ error: "Kích thước tệp vượt quá giới hạn 10MB." });
        return;
      }

      const objectPath = `${profile.organizationId}/${String(entityType || "general").replace(/[^a-zA-Z0-9_-]/g, "")}/${Date.now()}_${safeName}`;

      const { error: upErr } = await admin.storage.from(bucketName).upload(objectPath, buffer, {
        contentType: String(mimeType),
        upsert: false,
      });

      if (upErr) {
        res.status(500).json({ error: `Lỗi tải tệp lên Supabase Storage: ${upErr.message}` });
        return;
      }

      const { data: meta, error: metaErr } = await admin
        .from("storage_documents")
        .insert({
          organization_id: profile.organizationId,
          bucket_name: bucketName,
          object_path: objectPath,
          file_name: safeName,
          mime_type: String(mimeType),
          size_bytes: buffer.length,
          entity_type: String(entityType || "general"),
          entity_id: entityId ? String(entityId) : null,
          uploaded_by: profile.authUserId,
          uploaded_by_name: profile.fullName,
        })
        .select("*")
        .single();

      if (metaErr) {
        res.status(500).json({ error: metaErr.message });
        return;
      }

      await writeServerAudit(
        admin,
        profile,
        "Tải tệp lên Supabase Storage",
        safeName,
        `Bucket ${bucketName} · ${(buffer.length / 1024).toFixed(1)} KB`
      );

      const { data: signed } = await admin.storage.from(bucketName).createSignedUrl(objectPath, 3600);
      res.json({ ok: true, document: { ...meta, signedUrl: signed?.signedUrl || null } });
    }
  );
}
