import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppNotification,
  AppTask,
  CrmLead,
  CrmStage,
  CultivationLog,
  Customer,
  DemoBusinessModel,
  ErpState,
  ExportContract,
  GrowingArea,
  HarvestPlan,
  InventoryLot,
  InventoryMovement,
  Language,
  LotCostRecord,
  Organization,
  PackagingOrder,
  PaymentTransaction,
  PermissionKey,
  PriceListEntry,
  Product,
  ProductionOrder,
  PurchaseOrder,
  QcLotStatus,
  QualityInspection,
  Quotation,
  RoleKey,
  SalesOrder,
  Season,
  Shipment,
  StockCountRecord,
  Supplier,
  ThemeMode,
  UserAccount,
} from '../types/erp';
import { createDemoSeed } from '../data/demoSeed';
import {
  calcAvailableStock,
  calcProductionYield,
  calcPurchaseTotals,
  generateDocCode,
} from '../utils/formulas';
import { downloadJsonBackup } from '../utils/exportUtils';
import { getActiveAccessToken, getBrowserSupabaseClient } from '../lib/supabaseClient';
import {
  bootstrapSupabaseProfile,
  callSupabaseAction,
  fetchSupabaseStatus,
  listStorageDocuments,
  migrateDemoSnapshotToSupabase,
  StorageDocItem,
  SupabaseBackendStatus,
  uploadStorageDocument,
} from '../services/erpRepository';

const STORAGE_KEY = 'nasani_erp_2027_v1';
const THEME_KEY = 'nasani_erp_theme_v1';
const LANG_KEY = 'nasani_erp_lang_v1';
const DEMO_BACKUP_FLAG_KEY = 'nasani_demo_backup_done_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  description?: string;
}

const ROLE_PERMISSIONS: Record<RoleKey, PermissionKey[]> = {
  super_admin: [
    'view',
    'create',
    'edit',
    'archive',
    'approve',
    'export',
    'view_cost',
    'view_profit',
    'view_debt',
    'manage_users',
    'manage_settings',
  ],
  owner: [
    'view',
    'create',
    'edit',
    'archive',
    'approve',
    'export',
    'view_cost',
    'view_profit',
    'view_debt',
    'manage_users',
    'manage_settings',
  ],
  director: ['view', 'create', 'edit', 'approve', 'export', 'view_cost', 'view_profit', 'view_debt'],
  farm_manager: ['view', 'create', 'edit', 'approve', 'export'],
  procurement_staff: ['view', 'create', 'edit', 'export'],
  warehouse_manager: ['view', 'create', 'edit', 'approve', 'export'],
  warehouse_staff: ['view', 'create', 'edit'],
  qc_staff: ['view', 'create', 'edit', 'approve', 'export'],
  production_staff: ['view', 'create', 'edit'],
  sales_staff: ['view', 'create', 'edit', 'export'],
  accountant: ['view', 'create', 'edit', 'approve', 'export', 'view_cost', 'view_profit', 'view_debt'],
  export_staff: ['view', 'create', 'edit', 'export'],
  logistics_staff: ['view', 'create', 'edit', 'export'],
  farmer: ['view', 'create'],
  customer_dealer: ['view', 'create'],
};

export interface SupabaseProfileInfo {
  id: string;
  role: RoleKey;
  roleLabel: string;
  fullName: string;
  email: string;
}

interface ActionResult {
  ok: boolean;
  message: string;
  id?: string;
}

interface ErpContextValue {
  state: ErpState;
  activeUser: UserAccount;
  theme: ThemeMode;
  lang: Language;
  toasts: ToastMessage[];
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  setLang: (l: Language) => void;
  showToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;
  hasPermission: (perm: PermissionKey) => boolean;
  switchUser: (userId: string) => void;
  setActiveBranch: (branchId: string) => void;
  setActiveWarehouse: (warehouseId: string) => void;
  setDemoModel: (model: DemoBusinessModel) => void;
  updateOrganization: (patch: Partial<Organization>) => void;

  // Farm & Agriculture
  addGrowingArea: (area: Omit<GrowingArea, 'id' | 'createdAt' | 'updatedAt'>) => ActionResult;
  updateGrowingArea: (id: string, patch: Partial<GrowingArea>) => ActionResult;
  addSeason: (season: Omit<Season, 'id'>) => ActionResult;
  addCultivationLog: (log: Omit<CultivationLog, 'id'>) => ActionResult;
  addHarvestPlan: (plan: Omit<HarvestPlan, 'id'>) => ActionResult;

  // Suppliers & Products & Pricing
  addSupplier: (sup: Omit<Supplier, 'id' | 'createdAt'>) => ActionResult;
  updateSupplier: (id: string, patch: Partial<Supplier>) => ActionResult;
  addProduct: (prd: Omit<Product, 'id'>) => ActionResult;
  updateProduct: (id: string, patch: Partial<Product>) => ActionResult;
  updatePriceListEntry: (id: string, patch: Partial<PriceListEntry>) => ActionResult;

  // Procurement
  createPurchaseOrder: (
    po: Omit<PurchaseOrder, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'inventoryPosted'>
  ) => ActionResult;
  advancePurchaseOrderStatus: (poId: string, nextStatus: PurchaseOrder['status']) => ActionResult;
  receivePurchaseOrderToWarehouse: (poId: string, warehouseId?: string) => ActionResult;

  // Inventory & QC
  submitQcInspection: (params: {
    lotId: string;
    result: QcLotStatus;
    defectRatePct: number;
    spoilageRatePct: number;
    moisturePct: number;
    brixOrRipeness: string;
    colorScore: string;
    targetWarehouseId: string;
    notes: string;
  }) => ActionResult;
  transferInventoryLot: (params: {
    lotId: string;
    toWarehouseId: string;
    quantityKg: number;
    notes: string;
  }) => ActionResult;
  recordManualGoodsIssue: (params: {
    lotId: string;
    quantityKg: number;
    reason: string;
  }) => ActionResult;
  recordStockCount: (params: {
    lotId: string;
    actualKg: number;
    notes: string;
  }) => ActionResult;
  toggleLotRecall: (lotId: string, recall: boolean, reason?: string) => ActionResult;

  // Production & Packaging
  createAndCompleteProductionOrder: (params: {
    facility: string;
    lineName: string;
    shift: ProductionOrder['shift'];
    inputLots: { lotId: string; usedKg: number }[];
    additivesKg: number;
    outputProductId: string;
    outputWarehouseId: string;
    outputKg: number;
    byproductKg: number;
    processingCostVnd: number;
    notes: string;
  }) => ActionResult;
  createPackagingOrder: (params: Omit<PackagingOrder, 'id' | 'code'>) => ActionResult;

  // Sales, CRM & Website Leads
  addCustomer: (cus: Omit<Customer, 'id' | 'createdAt'>) => ActionResult;
  createCrmLead: (lead: Omit<CrmLead, 'id' | 'code' | 'createdAt'>) => ActionResult;
  updateCrmLeadStage: (leadId: string, stage: CrmStage) => ActionResult;
  createQuotation: (q: Omit<Quotation, 'id' | 'code'>) => ActionResult;
  convertQuotationToOrder: (quotationId: string, warehouseId: string) => ActionResult;
  createSalesOrder: (so: Omit<SalesOrder, 'id' | 'code' | 'stockReserved' | 'goodsIssued'>) => ActionResult;
  confirmAndReserveSalesOrder: (orderId: string) => ActionResult;
  cancelSalesOrder: (orderId: string) => ActionResult;
  issueGoodsForSalesOrder: (orderId: string) => ActionResult;

  // Logistics & Export
  createShipment: (shp: Omit<Shipment, 'id' | 'code'>) => ActionResult;
  updateShipmentStatus: (shipmentId: string, status: Shipment['status']) => ActionResult;
  createExportContract: (exp: Omit<ExportContract, 'id' | 'code'>) => ActionResult;
  updateExportDocStatus: (
    contractId: string,
    docName: string,
    status: ExportContract['documents'][number]['status']
  ) => ActionResult;

  // Finance & Costing
  recordPayment: (pay: Omit<PaymentTransaction, 'id' | 'code'>) => ActionResult;
  upsertLotCost: (record: LotCostRecord) => ActionResult;

  // Tasks, Notifications, Automation & Data Management
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  toggleTaskStatus: (id: string) => void;
  toggleAutomationRule: (id: string) => void;
  runAutomationCheck: () => number;
  backupDemoData: () => void;
  restoreDemoData: () => void;
  importDemoDataJson: (jsonStr: string) => ActionResult;

  // Supabase Backend, Auth, Migration & Storage
  backendStatus: SupabaseBackendStatus;
  supabaseUser: { id: string; email: string } | null;
  supabaseProfile: SupabaseProfileInfo | null;
  demoBackupDone: boolean;
  storageDocuments: StorageDocItem[];
  refreshBackendStatus: () => Promise<void>;
  signInSupabase: (email: string, password: string) => Promise<ActionResult>;
  signUpSupabase: (email: string, password: string, fullName: string) => Promise<ActionResult>;
  signOutSupabase: () => Promise<void>;
  migrateDemoToSupabase: () => Promise<ActionResult>;
  refreshStorageDocuments: () => Promise<void>;
  uploadDocumentToStorage: (
    file: File,
    bucketType: 'docs' | 'media',
    entityType: string,
    entityId?: string
  ) => Promise<ActionResult>;
}

const ErpContext = createContext<ErpContextValue | null>(null);

function loadInitialState(): ErpState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ErpState;
      if (parsed && parsed.organization && Array.isArray(parsed.products)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean demo seed if localStorage is corrupted
  }
  return createDemoSeed();
}

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ErpState>(loadInitialState);
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'vi';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [backendStatus, setBackendStatus] = useState<SupabaseBackendStatus>({
    checking: true,
    configured: false,
    connected: false,
    schemaReady: false,
    missing: [],
    message: 'Đang kiểm tra kết nối Supabase...',
  });
  const [supabaseUser, setSupabaseUser] = useState<{ id: string; email: string } | null>(null);
  const [supabaseProfile, setSupabaseProfile] = useState<SupabaseProfileInfo | null>(null);
  const [demoBackupDone, setDemoBackupDone] = useState<boolean>(
    () => localStorage.getItem(DEMO_BACKUP_FLAG_KEY) === '1'
  );
  const [storageDocuments, setStorageDocuments] = useState<StorageDocItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  const demoUser = useMemo(
    () => state.users.find((u) => u.id === state.activeUserId) || state.users[0],
    [state.users, state.activeUserId]
  );

  const activeUser = useMemo<UserAccount>(() => {
    if (backendStatus.connected && supabaseUser && supabaseProfile) {
      const matched = state.users.find((u) => u.email === supabaseProfile.email || u.role === supabaseProfile.role);
      return {
        ...(matched || demoUser),
        id: supabaseProfile.id,
        fullName: supabaseProfile.fullName,
        email: supabaseProfile.email,
        role: supabaseProfile.role,
        roleLabel: supabaseProfile.roleLabel,
      };
    }
    return demoUser;
  }, [backendStatus.connected, supabaseUser, supabaseProfile, state.users, demoUser]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-4), { id, type, title, description }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const setTheme = useCallback((t: ThemeMode) => setThemeState(t), []);
  const toggleTheme = useCallback(() => setThemeState((p) => (p === 'light' ? 'dark' : 'light')), []);
  const setLang = useCallback((l: Language) => setLangState(l), []);

  const hasPermission = useCallback(
    (perm: PermissionKey) => {
      const perms = ROLE_PERMISSIONS[activeUser.role] || [];
      return perms.includes(perm);
    },
    [activeUser.role]
  );

  const syncSupabaseSession = useCallback(async (status: SupabaseBackendStatus) => {
    if (!status.connected || !status.publicConfig) {
      setSupabaseUser(null);
      setSupabaseProfile(null);
      setStorageDocuments([]);
      return;
    }

    const client = getBrowserSupabaseClient(status.publicConfig.url, status.publicConfig.anonKey);
    if (!client) return;

    const { data } = await client.auth.getSession();
    const session = data.session;
    if (!session?.user) {
      setSupabaseUser(null);
      setSupabaseProfile(null);
      setStorageDocuments([]);
      return;
    }

    setSupabaseUser({ id: session.user.id, email: session.user.email || '' });
    if (status.schemaReady) {
      const boot = await bootstrapSupabaseProfile(session.access_token);
      if (boot?.ok && boot.profile) {
        setSupabaseProfile({
          id: boot.profile.id,
          role: boot.profile.role as RoleKey,
          roleLabel: boot.profile.role_label,
          fullName: boot.profile.full_name,
          email: boot.profile.email,
        });
      }
      const docs = await listStorageDocuments(session.access_token);
      if (docs?.ok && Array.isArray(docs.items)) {
        setStorageDocuments(docs.items);
      }
    }
  }, []);

  const refreshBackendStatus = useCallback(async () => {
    setBackendStatus((prev) => ({ ...prev, checking: true }));
    const status = await fetchSupabaseStatus();
    setBackendStatus(status);
    await syncSupabaseSession(status);
  }, [syncSupabaseSession]);

  useEffect(() => {
    void refreshBackendStatus();
  }, [refreshBackendStatus]);

  useEffect(() => {
    if (!backendStatus.connected || !backendStatus.publicConfig) return;
    const client = getBrowserSupabaseClient(
      backendStatus.publicConfig.url,
      backendStatus.publicConfig.anonKey
    );
    if (!client) return;

    const { data: sub } = client.auth.onAuthStateChange(() => {
      void syncSupabaseSession(backendStatus);
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, [backendStatus, syncSupabaseSession]);

  const appendAudit = (
    prev: ErpState,
    action: string,
    entity: string,
    detail: string
  ): ErpState['auditLogs'] => {
    const user = prev.users.find((u) => u.id === prev.activeUserId) || prev.users[0];
    return [
      {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
        actor: user.fullName,
        role: user.roleLabel,
        action,
        entity,
        detail,
      },
      ...prev.auditLogs.slice(0, 149),
    ];
  };

  const switchUser = useCallback(
    (userId: string) => {
      setState((prev) => {
        const target = prev.users.find((u) => u.id === userId);
        if (!target) return prev;
        return {
          ...prev,
          activeUserId: userId,
          auditLogs: appendAudit(prev, 'Chuyển tài khoản Demo', 'Phân quyền', `Đăng nhập mô phỏng: ${target.fullName} (${target.roleLabel})`),
        };
      });
      showToast('info', 'Đã chuyển vai trò Demo', 'Giao diện và quyền hạn đã cập nhật theo tài khoản mới.');
    },
    [showToast]
  );

  const setActiveBranch = useCallback((branchId: string) => {
    setState((prev) => ({ ...prev, activeBranchId: branchId }));
  }, []);

  const setActiveWarehouse = useCallback((warehouseId: string) => {
    setState((prev) => ({ ...prev, activeWarehouseId: warehouseId }));
  }, []);

  const setDemoModel = useCallback(
    (model: DemoBusinessModel) => {
      setState((prev) => ({ ...prev, activeDemoModel: model }));
      showToast('success', 'Đã chuyển mô hình trình diễn', 'Menu và Dashboard ưu tiên theo mô hình đã chọn (dữ liệu được giữ nguyên).');
    },
    [showToast]
  );

  const updateOrganization = useCallback(
    (patch: Partial<Organization>) => {
      setState((prev) => ({
        ...prev,
        organization: { ...prev.organization, ...patch },
        auditLogs: appendAudit(prev, 'Cập nhật cấu hình thương hiệu', 'Hệ thống', `Cập nhật ${Object.keys(patch).join(', ')}`),
      }));
      showToast('success', 'Đã lưu cấu hình doanh nghiệp', 'Thương hiệu đã cập nhật đồng bộ trên ERP và Website.');
    },
    [showToast]
  );

  const addGrowingArea = useCallback(
    (area: Omit<GrowingArea, 'id' | 'createdAt' | 'updatedAt'>): ActionResult => {
      const id = `ga-${Date.now()}`;
      const now = new Date().toISOString();
      const newArea: GrowingArea = { ...area, id, createdAt: now, updatedAt: now };
      setState((prev) => ({
        ...prev,
        growingAreas: [newArea, ...prev.growingAreas],
        auditLogs: appendAudit(prev, 'Thêm vùng trồng', newArea.internalCode, newArea.name),
      }));
      showToast('success', 'Đã thêm vùng trồng mới', `${newArea.internalCode} · ${newArea.name}`);
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const updateGrowingArea = useCallback(
    (id: string, patch: Partial<GrowingArea>): ActionResult => {
      setState((prev) => ({
        ...prev,
        growingAreas: prev.growingAreas.map((g) =>
          g.id === id ? { ...g, ...patch, updatedAt: new Date().toISOString() } : g
        ),
        auditLogs: appendAudit(prev, 'Cập nhật vùng trồng', id, 'Chỉnh sửa thông tin vùng trồng'),
      }));
      showToast('success', 'Đã cập nhật vùng trồng');
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const addSeason = useCallback(
    (season: Omit<Season, 'id'>): ActionResult => {
      const id = `sea-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        seasons: [{ ...season, id }, ...prev.seasons],
        auditLogs: appendAudit(prev, 'Tạo mùa vụ', season.code, season.name),
      }));
      showToast('success', 'Đã tạo mùa vụ mới', season.name);
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const addCultivationLog = useCallback(
    (log: Omit<CultivationLog, 'id'>): ActionResult => {
      const id = `clog-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        cultivationLogs: [{ ...log, id }, ...prev.cultivationLogs],
        auditLogs: appendAudit(prev, 'Ghi nhật ký canh tác', log.growingAreaId, log.taskTitle),
      }));
      showToast('success', 'Đã lưu nhật ký canh tác', log.taskTitle);
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const addHarvestPlan = useCallback(
    (plan: Omit<HarvestPlan, 'id'>): ActionResult => {
      const id = `hp-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        harvestPlans: [{ ...plan, id }, ...prev.harvestPlans],
      }));
      showToast('success', 'Đã lập kế hoạch thu hoạch');
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const addSupplier = useCallback(
    (sup: Omit<Supplier, 'id' | 'createdAt'>): ActionResult => {
      const id = `sup-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        suppliers: [{ ...sup, id, createdAt: new Date().toISOString() }, ...prev.suppliers],
        auditLogs: appendAudit(prev, 'Thêm nhà cung cấp', sup.code, sup.name),
      }));
      showToast('success', 'Đã thêm nhà cung cấp', sup.name);
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const updateSupplier = useCallback(
    (id: string, patch: Partial<Supplier>): ActionResult => {
      setState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
      showToast('success', 'Đã cập nhật nhà cung cấp');
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const addProduct = useCallback(
    (prd: Omit<Product, 'id'>): ActionResult => {
      const id = `prd-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        products: [{ ...prd, id }, ...prev.products],
        auditLogs: appendAudit(prev, 'Thêm sản phẩm', prd.sku, prd.nameVi),
      }));
      showToast('success', 'Đã thêm sản phẩm mới', prd.nameVi);
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>): ActionResult => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      showToast('success', 'Đã cập nhật sản phẩm');
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const updatePriceListEntry = useCallback(
    (id: string, patch: Partial<PriceListEntry>): ActionResult => {
      setState((prev) => ({
        ...prev,
        priceList: prev.priceList.map((pl) =>
          pl.id === id
            ? {
                ...pl,
                ...patch,
                updatedBy: activeUser.fullName,
                updatedAt: new Date().toISOString(),
              }
            : pl
        ),
        auditLogs: appendAudit(prev, 'Cập nhật bảng giá', id, 'Điều chỉnh đơn giá hiệu lực mới (không ảnh hưởng chứng từ cũ đã xác nhận).'),
      }));
      showToast('success', 'Đã cập nhật bảng giá', 'Đơn giá mới chỉ áp dụng cho chứng từ tạo sau thời điểm này.');
      return { ok: true, message: 'Thành công', id };
    },
    [activeUser.fullName, showToast]
  );

  const createPurchaseOrder = useCallback(
    (po: Omit<PurchaseOrder, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'inventoryPosted'>): ActionResult => {
      if (!po.items.length) {
        showToast('error', 'Phiếu thu mua chưa có dòng hàng hóa');
        return { ok: false, message: 'Thiếu sản phẩm' };
      }
      for (const item of po.items) {
        if (item.tareKg > item.grossKg || item.unitPriceVnd < 0 || item.grossKg <= 0) {
          showToast('error', 'Dữ liệu cân hoặc đơn giá không hợp lệ', 'Khối lượng bì không được lớn hơn khối lượng tổng và không nhập số âm.');
          return { ok: false, message: 'Dữ liệu không hợp lệ' };
        }
      }
      const id = `po-${Date.now()}`;
      const code = generateDocCode('PM', state.purchaseOrders.length + 1);
      const totals = calcPurchaseTotals(po.items, po.deductionVnd, po.paidAmountVnd);
      const now = new Date().toISOString();
      const newPo: PurchaseOrder = {
        ...po,
        ...totals,
        id,
        code,
        inventoryPosted: false,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({
        ...prev,
        purchaseOrders: [newPo, ...prev.purchaseOrders],
        suppliers: prev.suppliers.map((s) =>
          s.id === newPo.supplierId
            ? { ...s, currentPayableVnd: s.currentPayableVnd + newPo.debtAmountVnd }
            : s
        ),
        auditLogs: appendAudit(prev, 'Tạo phiếu thu mua', code, `Giá trị: ${newPo.payableTotalVnd}`),
      }));
      showToast('success', 'Đã tạo phiếu thu mua', code);
      return { ok: true, message: 'Đã tạo phiếu thu mua', id };
    },
    [state.purchaseOrders.length, showToast]
  );

  const advancePurchaseOrderStatus = useCallback(
    (poId: string, nextStatus: PurchaseOrder['status']): ActionResult => {
      let result: ActionResult = { ok: true, message: 'Đã cập nhật trạng thái' };
      setState((prev) => {
        const target = prev.purchaseOrders.find((p) => p.id === poId);
        if (!target) {
          result = { ok: false, message: 'Không tìm thấy phiếu thu mua' };
          return prev;
        }
        if (target.status === nextStatus) {
          result = { ok: false, message: `Phiếu ${target.code} đang ở trạng thái ${nextStatus}, bỏ qua thao tác lặp.` };
          return prev;
        }
        return {
          ...prev,
          purchaseOrders: prev.purchaseOrders.map((p) =>
            p.id === poId ? { ...p, status: nextStatus, updatedAt: new Date().toISOString() } : p
          ),
          auditLogs: appendAudit(prev, 'Cập nhật quy trình thu mua', target.code, `${target.status} -> ${nextStatus}`),
        };
      });
      if (result.ok) {
        showToast('success', 'Đã chuyển trạng thái phiếu thu mua', nextStatus);
      } else {
        showToast('warning', result.message);
      }
      return result;
    },
    [showToast]
  );

  const receivePurchaseOrderToWarehouse = useCallback(
    (poId: string, warehouseId?: string): ActionResult => {
      const targetPo = state.purchaseOrders.find((p) => p.id === poId);
      if (!targetPo) {
        showToast('error', 'Không tìm thấy phiếu thu mua');
        return { ok: false, message: 'Không tìm thấy phiếu' };
      }
      if (targetPo.inventoryPosted) {
        showToast('warning', 'Chứng từ đã nhập kho trước đó', `Phiếu ${targetPo.code} đã ghi nhận tồn kho. Hệ thống chặn nhập kho hai lần.`);
        return { ok: false, message: 'Đã nhập kho trước đó' };
      }

      const targetWhId = warehouseId || targetPo.warehouseId;
      const now = new Date().toISOString();
      const newLots: InventoryLot[] = [];
      const newMovements: InventoryMovement[] = [];
      const newQcQueue: QualityInspection[] = [];

      targetPo.items.forEach((item, idx) => {
        const lotIndex = state.inventoryLots.length + idx + 1;
        const lotId = `lot-${Date.now()}-${idx}`;
        const lotCode = `LOT-2027-${String(lotIndex).padStart(4, '0')}`;
        const traceCode = `NASANI-TRACE-2027-${String(lotIndex).padStart(6, '0')}`;
        const prd = state.products.find((p) => p.id === item.productId);
        const lot: InventoryLot = {
          id: lotId,
          organizationId: state.organization.id,
          lotCode,
          traceCode,
          productId: item.productId,
          warehouseId: targetWhId,
          rackLocation: 'Khu tiếp nhận mới',
          palletCode: `PLT-${String(lotIndex).padStart(4, '0')}`,
          supplierId: targetPo.supplierId,
          growingAreaId: targetPo.growingAreaId,
          purchaseOrderId: targetPo.id,
          parentLotIds: [],
          receivedDate: now.slice(0, 10),
          expiryDate: prd?.fifoMode === 'FEFO' ? new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10) : undefined,
          onHandKg: item.netKg,
          reservedKg: 0,
          quarantinedKg: 0,
          unitCostVnd: item.unitPriceVnd,
          qcStatus: 'Chờ kiểm tra',
          createdAt: now,
          updatedAt: now,
        };
        newLots.push(lot);
        newMovements.push({
          id: `mov-${Date.now()}-${idx}`,
          organizationId: state.organization.id,
          docCode: generateDocCode('PNK', state.inventoryMovements.length + idx + 1),
          type: 'Nhập kho thu mua',
          lotId,
          productId: item.productId,
          warehouseId: targetWhId,
          quantityDeltaKg: item.netKg,
          balanceAfterKg: item.netKg,
          referenceDocId: targetPo.id,
          performedBy: activeUser.fullName,
          createdAt: now,
          notes: `Nhập kho từ phiếu thu mua ${targetPo.code}`,
        });
        newQcQueue.push({
          id: `qc-${Date.now()}-${idx}`,
          organizationId: state.organization.id,
          code: `QC-2027-${String(state.qualityInspections.length + idx + 1).padStart(4, '0')}`,
          lotId,
          productId: item.productId,
          purchaseOrderId: targetPo.id,
          inspectorName: activeUser.fullName,
          inspectedAt: now,
          weightSampleKg: 20,
          sizeGrade: item.grade,
          colorScore: 'Chờ đánh giá',
          brixOrRipeness: 'Chờ đo',
          moisturePct: 0,
          defectRatePct: 0,
          spoilageRatePct: 0,
          labNote: 'Tạo tự động khi tiếp nhận nhập kho',
          result: 'Chờ kiểm tra',
          targetWarehouseId: targetWhId,
          notes: 'Chờ nhân viên QC xác nhận trước khi cho phép phân bổ bán hàng.',
        });
      });

      setState((prev) => ({
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id === poId
            ? {
                ...p,
                warehouseId: targetWhId,
                status: 'Đã tiếp nhận hàng',
                inventoryPosted: true,
                updatedAt: now,
              }
            : p
        ),
        inventoryLots: [...newLots, ...prev.inventoryLots],
        inventoryMovements: [...newMovements, ...prev.inventoryMovements],
        qualityInspections: [...newQcQueue, ...prev.qualityInspections],
        auditLogs: appendAudit(
          prev,
          'Nhập kho từ thu mua',
          targetPo.code,
          `Tạo ${newLots.length} lô hàng mới ở trạng thái Chờ kiểm tra QC`
        ),
      }));

      if (backendStatus.connected && backendStatus.schemaReady && supabaseUser && backendStatus.publicConfig) {
        void getActiveAccessToken(backendStatus.publicConfig.url, backendStatus.publicConfig.anonKey).then(
          async (token) => {
            if (!token) return;
            const res = await callSupabaseAction(token, `/api/erp/actions/purchase-orders/${poId}/receive`, {
              warehouseId: targetWhId,
            });
            if (res?.error) {
              showToast('warning', 'Đồng bộ nhập kho Supabase chưa hoàn tất', res.error);
            }
          }
        );
      }

      showToast(
        'success',
        'Đã nhập kho thành công',
        `Đã tạo ${newLots.length} lô hàng mới (${newLots.map((l) => l.lotCode).join(', ')}).`
      );
      return { ok: true, message: 'Nhập kho thành công' };
    },
    [
      state.purchaseOrders,
      state.inventoryLots.length,
      state.products,
      state.organization.id,
      state.inventoryMovements.length,
      state.qualityInspections.length,
      activeUser.fullName,
      backendStatus,
      supabaseUser,
      showToast,
    ]
  );

  const submitQcInspection = useCallback(
    (params: {
      lotId: string;
      result: QcLotStatus;
      defectRatePct: number;
      spoilageRatePct: number;
      moisturePct: number;
      brixOrRipeness: string;
      colorScore: string;
      targetWarehouseId: string;
      notes: string;
    }): ActionResult => {
      if (!hasPermission('approve') && activeUser.role !== 'qc_staff') {
        showToast('error', 'Không có quyền xác nhận QC', 'Chỉ nhân viên QC hoặc cấp quản lý có quyền phê duyệt kết quả.');
        return { ok: false, message: 'Không có quyền QC' };
      }

      const lot = state.inventoryLots.find((l) => l.id === params.lotId);
      if (!lot) {
        showToast('error', 'Không tìm thấy lô hàng');
        return { ok: false, message: 'Không tìm thấy lô' };
      }

      const isBlocked = params.result === 'Không đạt' || params.result === 'Cách ly' || params.result === 'Đã hủy';
      const finalWarehouseId = isBlocked ? 'wh-qc' : params.targetWarehouseId;
      const now = new Date().toISOString();

      setState((prev) => {
        const existingQc = prev.qualityInspections.find((q) => q.lotId === lot.id);
        const updatedQcs = existingQc
          ? prev.qualityInspections.map((q) =>
              q.id === existingQc.id
                ? {
                    ...q,
                    result: params.result,
                    defectRatePct: params.defectRatePct,
                    spoilageRatePct: params.spoilageRatePct,
                    moisturePct: params.moisturePct,
                    brixOrRipeness: params.brixOrRipeness,
                    colorScore: params.colorScore,
                    targetWarehouseId: finalWarehouseId,
                    approvedBy: activeUser.fullName,
                    inspectedAt: now,
                    notes: params.notes,
                  }
                : q
            )
          : [
              {
                id: `qc-${Date.now()}`,
                organizationId: prev.organization.id,
                code: `QC-2027-${String(prev.qualityInspections.length + 1).padStart(4, '0')}`,
                lotId: lot.id,
                productId: lot.productId,
                purchaseOrderId: lot.purchaseOrderId,
                inspectorName: activeUser.fullName,
                inspectedAt: now,
                weightSampleKg: 25,
                sizeGrade: 'Theo mẫu thực tế',
                colorScore: params.colorScore,
                brixOrRipeness: params.brixOrRipeness,
                moisturePct: params.moisturePct,
                defectRatePct: params.defectRatePct,
                spoilageRatePct: params.spoilageRatePct,
                labNote: 'Kiểm định trực tiếp trên phần mềm',
                result: params.result,
                targetWarehouseId: finalWarehouseId,
                approvedBy: activeUser.fullName,
                notes: params.notes,
              },
              ...prev.qualityInspections,
            ];

        return {
          ...prev,
          qualityInspections: updatedQcs,
          inventoryLots: prev.inventoryLots.map((l) =>
            l.id === lot.id
              ? {
                  ...l,
                  qcStatus: params.result,
                  warehouseId: finalWarehouseId,
                  quarantinedKg: isBlocked ? l.onHandKg : 0,
                  updatedAt: now,
                }
              : l
          ),
          auditLogs: appendAudit(
            prev,
            'Cập nhật kiểm định QC',
            lot.lotCode,
            `Kết quả: ${params.result} (Hỏng: ${params.spoilageRatePct}%, Lỗi: ${params.defectRatePct}%)`
          ),
        };
      });

      showToast(
        isBlocked ? 'warning' : 'success',
        `Đã lưu kết quả QC: ${params.result}`,
        isBlocked ? `Lô ${lot.lotCode} đã bị khóa xuất kho thường và chuyển vào kho cách ly.` : `Lô ${lot.lotCode} đủ điều kiện xuất kho.`
      );
      return { ok: true, message: 'Đã cập nhật QC' };
    },
    [hasPermission, activeUser.role, activeUser.fullName, state.inventoryLots, showToast]
  );

  const transferInventoryLot = useCallback(
    (params: { lotId: string; toWarehouseId: string; quantityKg: number; notes: string }): ActionResult => {
      const lot = state.inventoryLots.find((l) => l.id === params.lotId);
      if (!lot) return { ok: false, message: 'Không tìm thấy lô' };
      if (lot.warehouseId === params.toWarehouseId) {
        showToast('warning', 'Kho đích trùng với kho hiện tại');
        return { ok: false, message: 'Trùng kho' };
      }
      if (params.quantityKg <= 0 || params.quantityKg > lot.onHandKg - lot.reservedKg) {
        showToast('error', 'Số lượng chuyển vượt quá tồn kho khả dụng tại kho nguồn');
        return { ok: false, message: 'Vượt tồn kho' };
      }

      const now = new Date().toISOString();
      const docCode = generateDocCode('CK', state.inventoryMovements.length + 1);
      const isFullMove = Math.abs(params.quantityKg - lot.onHandKg) < 0.01;

      setState((prev) => {
        if (isFullMove) {
          const outMov: InventoryMovement = {
            id: `mov-co-${Date.now()}`,
            organizationId: prev.organization.id,
            docCode,
            type: 'Chuyển kho xuất',
            lotId: lot.id,
            productId: lot.productId,
            warehouseId: lot.warehouseId,
            targetWarehouseId: params.toWarehouseId,
            quantityDeltaKg: -params.quantityKg,
            balanceAfterKg: 0,
            referenceDocId: docCode,
            performedBy: activeUser.fullName,
            createdAt: now,
            notes: params.notes || 'Chuyển kho toàn bộ lô',
          };
          const inMov: InventoryMovement = {
            id: `mov-ci-${Date.now() + 1}`,
            organizationId: prev.organization.id,
            docCode,
            type: 'Chuyển kho nhập',
            lotId: lot.id,
            productId: lot.productId,
            warehouseId: params.toWarehouseId,
            targetWarehouseId: lot.warehouseId,
            quantityDeltaKg: params.quantityKg,
            balanceAfterKg: params.quantityKg,
            referenceDocId: docCode,
            performedBy: activeUser.fullName,
            createdAt: now,
            notes: params.notes || 'Nhận chuyển kho toàn bộ lô',
          };
          return {
            ...prev,
            inventoryLots: prev.inventoryLots.map((l) =>
              l.id === lot.id ? { ...l, warehouseId: params.toWarehouseId, updatedAt: now } : l
            ),
            inventoryMovements: [inMov, outMov, ...prev.inventoryMovements],
            auditLogs: appendAudit(prev, 'Chuyển kho nội bộ', lot.lotCode, `Chuyển ${params.quantityKg} kg sang kho mới`),
          };
        }

        // Split into new lot at destination while keeping lineage
        const newLotId = `lot-${Date.now()}`;
        const newLotIdx = prev.inventoryLots.length + 1;
        const newLot: InventoryLot = {
          ...lot,
          id: newLotId,
          lotCode: `${lot.lotCode}-T${String(newLotIdx).slice(-2)}`,
          traceCode: `NASANI-TRACE-2027-${String(newLotIdx).padStart(6, '0')}`,
          warehouseId: params.toWarehouseId,
          parentLotIds: [lot.id],
          onHandKg: params.quantityKg,
          reservedKg: 0,
          quarantinedKg: lot.qcStatus === 'Đạt' ? 0 : params.quantityKg,
          createdAt: now,
          updatedAt: now,
        };
        const outMov: InventoryMovement = {
          id: `mov-co-${Date.now()}`,
          organizationId: prev.organization.id,
          docCode,
          type: 'Chuyển kho xuất',
          lotId: lot.id,
          productId: lot.productId,
          warehouseId: lot.warehouseId,
          targetWarehouseId: params.toWarehouseId,
          quantityDeltaKg: -params.quantityKg,
          balanceAfterKg: lot.onHandKg - params.quantityKg,
          referenceDocId: docCode,
          performedBy: activeUser.fullName,
          createdAt: now,
          notes: params.notes || 'Chuyển một phần sang kho đích',
        };
        const inMov: InventoryMovement = {
          id: `mov-ci-${Date.now() + 1}`,
          organizationId: prev.organization.id,
          docCode,
          type: 'Chuyển kho nhập',
          lotId: newLotId,
          productId: lot.productId,
          warehouseId: params.toWarehouseId,
          quantityDeltaKg: params.quantityKg,
          balanceAfterKg: params.quantityKg,
          referenceDocId: docCode,
          performedBy: activeUser.fullName,
          createdAt: now,
          notes: params.notes || `Nhận tách từ lô ${lot.lotCode}`,
        };

        return {
          ...prev,
          inventoryLots: [
            newLot,
            ...prev.inventoryLots.map((l) =>
              l.id === lot.id ? { ...l, onHandKg: l.onHandKg - params.quantityKg, updatedAt: now } : l
            ),
          ],
          inventoryMovements: [inMov, outMov, ...prev.inventoryMovements],
          auditLogs: appendAudit(prev, 'Chuyển kho tách lô', lot.lotCode, `Chuyển ${params.quantityKg} kg -> ${newLot.lotCode}`),
        };
      });

      if (backendStatus.connected && backendStatus.schemaReady && supabaseUser && backendStatus.publicConfig) {
        void getActiveAccessToken(backendStatus.publicConfig.url, backendStatus.publicConfig.anonKey).then(
          async (token) => {
            if (!token) return;
            const res = await callSupabaseAction(token, '/api/erp/actions/inventory-transfer', {
              lotId: params.lotId,
              toWarehouseId: params.toWarehouseId,
              quantityKg: params.quantityKg,
              notes: params.notes,
            });
            if (res?.error) {
              showToast('warning', 'Đồng bộ chuyển kho Supabase chưa hoàn tất', res.error);
            }
          }
        );
      }

      showToast('success', 'Đã chuyển kho thành công', 'Tổng tồn doanh nghiệp không thay đổi; đã ghi nhận đủ phiếu xuất & nhập nội bộ.');
      return { ok: true, message: 'Chuyển kho thành công' };
    },
    [state.inventoryLots, state.inventoryMovements.length, activeUser.fullName, backendStatus, supabaseUser, showToast]
  );

  const recordManualGoodsIssue = useCallback(
    (params: { lotId: string; quantityKg: number; reason: string }): ActionResult => {
      const lot = state.inventoryLots.find((l) => l.id === params.lotId);
      if (!lot) {
        showToast('error', 'Không tìm thấy lô hàng');
        return { ok: false, message: 'Không tìm thấy lô' };
      }
      if (lot.recalled) {
        showToast('error', 'Từ chối xuất kho', `Lô ${lot.lotCode} đang bị đánh dấu thu hồi / kiểm tra.`);
        return { ok: false, message: 'Lô đang thu hồi' };
      }
      if (lot.qcStatus !== 'Đạt') {
        showToast('error', 'Từ chối xuất kho thường', `Lô ${lot.lotCode} có trạng thái QC là "${lot.qcStatus}". Chỉ lô "Đạt" mới được xuất kho thường.`);
        return { ok: false, message: 'Lô chưa đạt QC' };
      }
      const avail = calcAvailableStock(lot.onHandKg, lot.reservedKg, lot.quarantinedKg, lot.qcStatus, lot.recalled);
      if (params.quantityKg <= 0 || params.quantityKg > avail) {
        showToast('error', 'Số lượng xuất vượt tồn khả dụng', `Tồn khả dụng hiện tại của ${lot.lotCode} là ${avail} kg.`);
        return { ok: false, message: 'Xuất vượt tồn kho' };
      }

      const now = new Date().toISOString();
      const docCode = generateDocCode('PXK', state.inventoryMovements.length + 1);
      setState((prev) => ({
        ...prev,
        inventoryLots: prev.inventoryLots.map((l) =>
          l.id === lot.id ? { ...l, onHandKg: Number((l.onHandKg - params.quantityKg).toFixed(2)), updatedAt: now } : l
        ),
        inventoryMovements: [
          {
            id: `mov-out-${Date.now()}`,
            organizationId: prev.organization.id,
            docCode,
            type: 'Xuất kho bán hàng',
            lotId: lot.id,
            productId: lot.productId,
            warehouseId: lot.warehouseId,
            quantityDeltaKg: -params.quantityKg,
            balanceAfterKg: Number((lot.onHandKg - params.quantityKg).toFixed(2)),
            referenceDocId: docCode,
            performedBy: activeUser.fullName,
            createdAt: now,
            notes: params.reason || 'Xuất kho trực tiếp',
          },
          ...prev.inventoryMovements,
        ],
        auditLogs: appendAudit(prev, 'Xuất kho', lot.lotCode, `Xuất ${params.quantityKg} kg (${params.reason})`),
      }));
      showToast('success', 'Đã xuất kho thành công', `${docCode} · -${params.quantityKg} kg`);
      return { ok: true, message: 'Đã xuất kho' };
    },
    [state.inventoryLots, state.inventoryMovements.length, activeUser.fullName, showToast]
  );

  const recordStockCount = useCallback(
    (params: { lotId: string; actualKg: number; notes: string }): ActionResult => {
      const lot = state.inventoryLots.find((l) => l.id === params.lotId);
      if (!lot) return { ok: false, message: 'Không tìm thấy lô' };
      if (params.actualKg < 0 || params.actualKg < lot.reservedKg) {
        showToast('error', 'Số lượng thực tế không hợp lệ', 'Không thể nhỏ hơn 0 hoặc nhỏ hơn số lượng đang giữ cho đơn hàng.');
        return { ok: false, message: 'Dữ liệu kiểm kê không hợp lệ' };
      }

      const variance = Number((params.actualKg - lot.onHandKg).toFixed(2));
      const now = new Date().toISOString();
      const code = generateDocCode('KK', state.stockCounts.length + 1);
      setState((prev) => ({
        ...prev,
        stockCounts: [
          {
            id: `sc-${Date.now()}`,
            code,
            warehouseId: lot.warehouseId,
            lotId: lot.id,
            systemKg: lot.onHandKg,
            actualKg: params.actualKg,
            varianceKg: variance,
            countedBy: activeUser.fullName,
            countedAt: now,
            notes: params.notes,
          },
          ...prev.stockCounts,
        ],
        inventoryLots: prev.inventoryLots.map((l) =>
          l.id === lot.id ? { ...l, onHandKg: params.actualKg, updatedAt: now } : l
        ),
        inventoryMovements:
          variance !== 0
            ? [
                {
                  id: `mov-adj-${Date.now()}`,
                  organizationId: prev.organization.id,
                  docCode: code,
                  type: 'Điều chỉnh kiểm kê',
                  lotId: lot.id,
                  productId: lot.productId,
                  warehouseId: lot.warehouseId,
                  quantityDeltaKg: variance,
                  balanceAfterKg: params.actualKg,
                  referenceDocId: code,
                  performedBy: activeUser.fullName,
                  createdAt: now,
                  notes: params.notes || 'Điều chỉnh theo biên bản kiểm kê',
                },
                ...prev.inventoryMovements,
              ]
            : prev.inventoryMovements,
        auditLogs: appendAudit(prev, 'Kiểm kê kho', lot.lotCode, `Hệ thống: ${lot.onHandKg} kg -> Thực tế: ${params.actualKg} kg`),
      }));
      showToast('success', 'Đã ghi nhận phiếu kiểm kê', `${code} (Chênh lệch: ${variance > 0 ? '+' : ''}${variance} kg)`);
      return { ok: true, message: 'Thành công' };
    },
    [state.inventoryLots, state.stockCounts.length, activeUser.fullName, showToast]
  );

  const toggleLotRecall = useCallback(
    (lotId: string, recall: boolean, reason?: string): ActionResult => {
      setState((prev) => ({
        ...prev,
        inventoryLots: prev.inventoryLots.map((l) =>
          l.id === lotId
            ? {
                ...l,
                recalled: recall,
                recallReason: recall ? reason || 'Đánh dấu kiểm tra truy xuất' : undefined,
                updatedAt: new Date().toISOString(),
              }
            : l
        ),
        auditLogs: appendAudit(prev, recall ? 'Đánh dấu thu hồi/kiểm tra lô' : 'Gỡ đánh dấu thu hồi', lotId, reason || ''),
      }));
      showToast(recall ? 'warning' : 'success', recall ? 'Đã khóa lô cần kiểm tra/thu hồi' : 'Đã mở lại lô hàng');
      return { ok: true, message: 'Đã cập nhật' };
    },
    [showToast]
  );

  const createAndCompleteProductionOrder = useCallback(
    (params: {
      facility: string;
      lineName: string;
      shift: ProductionOrder['shift'];
      inputLots: { lotId: string; usedKg: number }[];
      additivesKg: number;
      outputProductId: string;
      outputWarehouseId: string;
      outputKg: number;
      byproductKg: number;
      processingCostVnd: number;
      notes: string;
    }): ActionResult => {
      if (!params.inputLots.length) {
        showToast('error', 'Vui lòng chọn ít nhất một lô nguyên liệu đầu vào');
        return { ok: false, message: 'Thiếu đầu vào' };
      }

      for (const inp of params.inputLots) {
        const lot = state.inventoryLots.find((l) => l.id === inp.lotId);
        if (!lot) return { ok: false, message: 'Lô đầu vào không tồn tại' };
        const avail = calcAvailableStock(lot.onHandKg, lot.reservedKg, lot.quarantinedKg, lot.qcStatus, lot.recalled);
        if (inp.usedKg <= 0 || inp.usedKg > avail) {
          showToast('error', `Lô ${lot.lotCode} không đủ tồn khả dụng (${avail} kg) hoặc chưa đạt QC`);
          return { ok: false, message: 'Không đủ nguyên liệu đạt chuẩn' };
        }
      }

      const rawInputKg = params.inputLots.reduce((s, x) => s + x.usedKg, 0);
      const totalInputKg = rawInputKg + Math.max(0, params.additivesKg);
      if (params.outputKg + params.byproductKg > totalInputKg) {
        showToast('error', 'Khối lượng thành phẩm + phụ phẩm vượt tổng đầu vào');
        return { ok: false, message: 'Cân bằng khối lượng không hợp lệ' };
      }

      const yieldCalc = calcProductionYield(totalInputKg, params.outputKg, params.byproductKg);
      const now = new Date().toISOString();
      const prodId = `prod-${Date.now()}`;
      const prodCode = generateDocCode('LSX', state.productionOrders.length + 1);
      const newLotId = `lot-${Date.now()}`;
      const lotIdx = state.inventoryLots.length + 1;
      const newLotCode = `LOT-2027-${String(lotIdx).padStart(4, '0')}`;
      const newTraceCode = `NASANI-TRACE-2027-${String(lotIdx).padStart(6, '0')}`;

      const firstInputLot = state.inventoryLots.find((l) => l.id === params.inputLots[0].lotId)!;
      const totalRawCost = params.inputLots.reduce((s, inp) => {
        const l = state.inventoryLots.find((x) => x.id === inp.lotId)!;
        return s + inp.usedKg * l.unitCostVnd;
      }, 0);
      const outUnitCost = params.outputKg > 0 ? Math.round((totalRawCost + params.processingCostVnd) / params.outputKg) : 0;

      const newLot: InventoryLot = {
        id: newLotId,
        organizationId: state.organization.id,
        lotCode: newLotCode,
        traceCode: newTraceCode,
        productId: params.outputProductId,
        warehouseId: params.outputWarehouseId,
        rackLocation: 'Khu thành phẩm sơ chế',
        palletCode: `PLT-${String(lotIdx).padStart(4, '0')}`,
        supplierId: firstInputLot.supplierId,
        growingAreaId: firstInputLot.growingAreaId,
        purchaseOrderId: firstInputLot.purchaseOrderId,
        productionOrderId: prodId,
        parentLotIds: params.inputLots.map((x) => x.lotId),
        receivedDate: now.slice(0, 10),
        productionDate: now.slice(0, 10),
        onHandKg: params.outputKg,
        reservedKg: 0,
        quarantinedKg: 0,
        unitCostVnd: outUnitCost,
        qcStatus: 'Đạt',
        createdAt: now,
        updatedAt: now,
      };

      const newOrder: ProductionOrder = {
        id: prodId,
        organizationId: state.organization.id,
        branchId: state.activeBranchId === 'all' ? 'br-mekong' : state.activeBranchId,
        code: prodCode,
        date: now.slice(0, 10),
        facility: params.facility,
        lineName: params.lineName,
        shift: params.shift,
        picName: activeUser.fullName,
        inputLots: params.inputLots,
        additivesKg: params.additivesKg,
        totalInputKg,
        outputProductId: params.outputProductId,
        outputWarehouseId: params.outputWarehouseId,
        outputKg: params.outputKg,
        byproductKg: params.byproductKg,
        ...yieldCalc,
        processingCostVnd: params.processingCostVnd,
        createdLotId: newLotId,
        status: 'Hoàn thành',
        notes: params.notes,
      };

      const outMovements: InventoryMovement[] = params.inputLots.map((inp, idx) => {
        const src = state.inventoryLots.find((l) => l.id === inp.lotId)!;
        return {
          id: `mov-pin-${Date.now()}-${idx}`,
          organizationId: state.organization.id,
          docCode: prodCode,
          type: 'Xuất kho sản xuất',
          lotId: src.id,
          productId: src.productId,
          warehouseId: src.warehouseId,
          quantityDeltaKg: -inp.usedKg,
          balanceAfterKg: Number((src.onHandKg - inp.usedKg).toFixed(2)),
          referenceDocId: prodId,
          performedBy: activeUser.fullName,
          createdAt: now,
          notes: `Xuất nguyên liệu cho lệnh sơ chế ${prodCode}`,
        };
      });

      const inMovement: InventoryMovement = {
        id: `mov-pout-${Date.now()}`,
        organizationId: state.organization.id,
        docCode: prodCode,
        type: 'Nhập kho thành phẩm',
        lotId: newLotId,
        productId: params.outputProductId,
        warehouseId: params.outputWarehouseId,
        quantityDeltaKg: params.outputKg,
        balanceAfterKg: params.outputKg,
        referenceDocId: prodId,
        performedBy: activeUser.fullName,
        createdAt: now,
        notes: `Nhập thành phẩm từ lệnh sơ chế ${prodCode} (Hao hụt: ${yieldCalc.lossRatePct}%)`,
      };

      const newCostRecord: LotCostRecord = {
        id: `lc-${Date.now()}`,
        lotId: newLotId,
        purchaseCostVnd: totalRawCost,
        inboundFreightVnd: 0,
        processingCostVnd: params.processingCostVnd,
        packagingCostVnd: 0,
        directLaborVnd: 0,
        otherAllocatedVnd: 0,
        finishedKg: params.outputKg,
        soldKg: 0,
        avgSalePriceVnd: state.products.find((p) => p.id === params.outputProductId)?.wholesalePriceVnd || 0,
      };

      setState((prev) => ({
        ...prev,
        productionOrders: [newOrder, ...prev.productionOrders],
        inventoryLots: [
          newLot,
          ...prev.inventoryLots.map((l) => {
            const consumed = params.inputLots.find((x) => x.lotId === l.id);
            return consumed
              ? { ...l, onHandKg: Number((l.onHandKg - consumed.usedKg).toFixed(2)), updatedAt: now }
              : l;
          }),
        ],
        inventoryMovements: [inMovement, ...outMovements, ...prev.inventoryMovements],
        lotCosts: [newCostRecord, ...prev.lotCosts],
        auditLogs: appendAudit(
          prev,
          'Hoàn thành lệnh sơ chế',
          prodCode,
          `Tạo lô thành phẩm ${newLotCode} (${newTraceCode}), hiệu suất ${yieldCalc.yieldPct}%`
        ),
      }));

      showToast('success', 'Đã hoàn thành sơ chế & tạo lô thành phẩm', `Lô mới: ${newLotCode} · Mã QR: ${newTraceCode}`);
      return { ok: true, message: 'Thành công', id: newLotId };
    },
    [state.inventoryLots, state.productionOrders.length, state.organization.id, state.activeBranchId, state.products, activeUser.fullName, showToast]
  );

  const createPackagingOrder = useCallback(
    (params: Omit<PackagingOrder, 'id' | 'code'>): ActionResult => {
      const id = `pkg-${Date.now()}`;
      const code = generateDocCode('DG', state.packagingOrders.length + 1);
      setState((prev) => ({
        ...prev,
        packagingOrders: [{ ...params, id, code }, ...prev.packagingOrders],
        inventoryLots: prev.inventoryLots.map((l) =>
          l.id === params.lotId ? { ...l, packagingDate: params.packagingDate } : l
        ),
        auditLogs: appendAudit(prev, 'Tạo lệnh đóng gói', code, `${params.cartonCount} thùng`),
      }));
      showToast('success', 'Đã tạo lệnh đóng gói', code);
      return { ok: true, message: 'Thành công', id };
    },
    [state.packagingOrders.length, showToast]
  );

  const addCustomer = useCallback(
    (cus: Omit<Customer, 'id' | 'createdAt'>): ActionResult => {
      const id = `cus-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        customers: [{ ...cus, id, createdAt: new Date().toISOString() }, ...prev.customers],
        auditLogs: appendAudit(prev, 'Thêm khách hàng', cus.code, cus.name),
      }));
      showToast('success', 'Đã thêm khách hàng', cus.name);
      return { ok: true, message: 'Thành công', id };
    },
    [showToast]
  );

  const createCrmLead = useCallback(
    (lead: Omit<CrmLead, 'id' | 'code' | 'createdAt'>): ActionResult => {
      const id = `lead-${Date.now()}`;
      const code = generateDocCode('LEAD', state.crmLeads.length + 1);
      const now = new Date().toISOString();
      const newLead: CrmLead = { ...lead, id, code, createdAt: now };
      const newNoti: AppNotification = {
        id: `noti-${Date.now()}`,
        title: `Lead mới từ ${lead.source}: ${lead.name}`,
        message: `Sản phẩm: ${lead.productInterest} · Sản lượng: ${lead.estimatedVolumeKg} ${lead.unit}`,
        severity: 'info',
        module: 'crm',
        createdAt: now,
        read: false,
      };
      setState((prev) => ({
        ...prev,
        crmLeads: [newLead, ...prev.crmLeads],
        notifications: [newNoti, ...prev.notifications],
        auditLogs: appendAudit(prev, 'Tiếp nhận Lead CRM', code, `${lead.name} (${lead.source})`),
      }));
      showToast('success', 'Đã tiếp nhận yêu cầu báo giá / Lead', code);
      return { ok: true, message: 'Thành công', id };
    },
    [state.crmLeads.length, showToast]
  );

  const updateCrmLeadStage = useCallback(
    (leadId: string, stage: CrmStage): ActionResult => {
      setState((prev) => ({
        ...prev,
        crmLeads: prev.crmLeads.map((l) => (l.id === leadId ? { ...l, stage } : l)),
      }));
      showToast('success', 'Đã cập nhật giai đoạn CRM', stage);
      return { ok: true, message: 'Thành công' };
    },
    [showToast]
  );

  const createQuotation = useCallback(
    (q: Omit<Quotation, 'id' | 'code'>): ActionResult => {
      const id = `qt-${Date.now()}`;
      const code = generateDocCode('BG', state.quotations.length + 1);
      setState((prev) => ({
        ...prev,
        quotations: [{ ...q, id, code }, ...prev.quotations],
        auditLogs: appendAudit(prev, 'Tạo báo giá', code, `Tổng: ${q.totalVnd}`),
      }));
      showToast('success', 'Đã tạo báo giá', code);
      return { ok: true, message: 'Thành công', id };
    },
    [state.quotations.length, showToast]
  );

  const convertQuotationToOrder = useCallback(
    (quotationId: string, warehouseId: string): ActionResult => {
      const q = state.quotations.find((x) => x.id === quotationId);
      if (!q) return { ok: false, message: 'Không tìm thấy báo giá' };
      if (q.convertedOrderId || q.status === 'Chuyển thành đơn hàng') {
        showToast('warning', 'Báo giá đã được chuyển thành đơn hàng trước đó', 'Mỗi báo giá chỉ chuyển thành một đơn hàng duy nhất.');
        return { ok: false, message: 'Đã chuyển đổi trước đó' };
      }

      const soId = `so-${Date.now()}`;
      const soCode = generateDocCode('DH', state.salesOrders.length + 1);
      const shippingFeeVnd = 450000;
      const grandTotalVnd = q.totalVnd + shippingFeeVnd;
      const newOrder: SalesOrder = {
        id: soId,
        organizationId: state.organization.id,
        branchId: state.activeBranchId === 'all' ? 'br-hcm' : state.activeBranchId,
        code: soCode,
        customerId: q.customerId,
        quotationId: q.id,
        warehouseId,
        channel: q.channel,
        orderDate: new Date().toISOString().slice(0, 10),
        items: q.items.map((it) => ({ ...it })),
        subtotalVnd: q.totalVnd,
        taxVnd: 0,
        shippingFeeVnd,
        grandTotalVnd,
        paidAmountVnd: 0,
        debtAmountVnd: grandTotalVnd,
        status: 'Đơn mới',
        stockReserved: false,
        goodsIssued: false,
        notes: `Chuyển từ báo giá ${q.code}`,
      };

      setState((prev) => ({
        ...prev,
        quotations: prev.quotations.map((x) =>
          x.id === quotationId ? { ...x, status: 'Chuyển thành đơn hàng', convertedOrderId: soId } : x
        ),
        salesOrders: [newOrder, ...prev.salesOrders],
        customers: prev.customers.map((c) =>
          c.id === q.customerId ? { ...c, currentReceivableVnd: c.currentReceivableVnd + grandTotalVnd } : c
        ),
        auditLogs: appendAudit(prev, 'Chuyển báo giá thành đơn hàng', soCode, `Từ báo giá ${q.code}`),
      }));

      showToast('success', 'Đã chuyển báo giá thành đơn hàng', soCode);
      return { ok: true, message: 'Thành công', id: soId };
    },
    [state.quotations, state.salesOrders.length, state.organization.id, state.activeBranchId, showToast]
  );

  const createSalesOrder = useCallback(
    (so: Omit<SalesOrder, 'id' | 'code' | 'stockReserved' | 'goodsIssued'>): ActionResult => {
      if (!so.items.length) {
        showToast('error', 'Đơn hàng phải có ít nhất một sản phẩm');
        return { ok: false, message: 'Thiếu sản phẩm' };
      }
      const id = `so-${Date.now()}`;
      const code = generateDocCode('DH', state.salesOrders.length + 1);
      const newOrder: SalesOrder = {
        ...so,
        id,
        code,
        stockReserved: false,
        goodsIssued: false,
      };
      setState((prev) => ({
        ...prev,
        salesOrders: [newOrder, ...prev.salesOrders],
        customers: prev.customers.map((c) =>
          c.id === newOrder.customerId
            ? { ...c, currentReceivableVnd: c.currentReceivableVnd + newOrder.debtAmountVnd }
            : c
        ),
        auditLogs: appendAudit(prev, 'Tạo đơn hàng', code, `Tổng thanh toán: ${newOrder.grandTotalVnd}`),
      }));
      showToast('success', 'Đã tạo đơn hàng mới', code);
      return { ok: true, message: 'Thành công', id };
    },
    [state.salesOrders.length, showToast]
  );

  const confirmAndReserveSalesOrder = useCallback(
    (orderId: string): ActionResult => {
      const order = state.salesOrders.find((o) => o.id === orderId);
      if (!order) return { ok: false, message: 'Không tìm thấy đơn' };
      if (order.stockReserved) {
        showToast('warning', 'Đơn hàng đã được giữ hàng trước đó');
        return { ok: false, message: 'Đã giữ hàng' };
      }
      if (order.status === 'Đã hủy') {
        showToast('error', 'Đơn hàng đã hủy không thể xác nhận');
        return { ok: false, message: 'Đơn đã hủy' };
      }

      // Check and allocate passed QC lots using FIFO
      const allocations: { itemId: string; lotId: string; qty: number }[] = [];
      for (const item of order.items) {
        let candidateLot = item.lotId
          ? state.inventoryLots.find((l) => l.id === item.lotId)
          : state.inventoryLots.find(
              (l) =>
                l.productId === item.productId &&
                l.qcStatus === 'Đạt' &&
                !l.recalled &&
                calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled) >= item.quantityKg
            );

        if (!candidateLot) {
          showToast('error', 'Không đủ tồn kho khả dụng đạt QC để giữ hàng', `Vui lòng kiểm tra lô đạt QC cho sản phẩm ${item.productId}.`);
          return { ok: false, message: 'Không đủ tồn khả dụng' };
        }
        if (candidateLot.qcStatus !== 'Đạt' || candidateLot.recalled) {
          showToast('error', 'Lô hàng được chọn chưa đạt QC hoặc đang thu hồi');
          return { ok: false, message: 'Lô chưa đạt QC' };
        }
        const avail = calcAvailableStock(
          candidateLot.onHandKg,
          candidateLot.reservedKg,
          candidateLot.quarantinedKg,
          candidateLot.qcStatus,
          candidateLot.recalled
        );
        if (avail < item.quantityKg) {
          showToast('error', 'Số lượng đặt vượt tồn khả dụng của lô', `Tồn khả dụng: ${avail} kg, Cần: ${item.quantityKg} kg`);
          return { ok: false, message: 'Vượt tồn khả dụng' };
        }
        allocations.push({ itemId: item.id, lotId: candidateLot.id, qty: item.quantityKg });
      }

      setState((prev) => ({
        ...prev,
        salesOrders: prev.salesOrders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'Đã xác nhận',
                stockReserved: true,
                items: o.items.map((it) => {
                  const alloc = allocations.find((a) => a.itemId === it.id);
                  return alloc ? { ...it, lotId: alloc.lotId } : it;
                }),
              }
            : o
        ),
        inventoryLots: prev.inventoryLots.map((l) => {
          const allocs = allocations.filter((a) => a.lotId === l.id);
          if (!allocs.length) return l;
          const addReserve = allocs.reduce((s, a) => s + a.qty, 0);
          return { ...l, reservedKg: l.reservedKg + addReserve };
        }),
        auditLogs: appendAudit(prev, 'Xác nhận đơn & giữ tồn kho', order.code, 'Đã giữ hàng theo đơn (tồn thực chưa trừ đến khi xuất kho)'),
      }));

      showToast('success', 'Đã xác nhận đơn hàng & giữ tồn kho', order.code);
      return { ok: true, message: 'Đã giữ hàng' };
    },
    [state.salesOrders, state.inventoryLots, showToast]
  );

  const cancelSalesOrder = useCallback(
    (orderId: string): ActionResult => {
      const order = state.salesOrders.find((o) => o.id === orderId);
      if (!order) return { ok: false, message: 'Không tìm thấy đơn' };
      if (order.goodsIssued) {
        showToast('error', 'Đơn đã xuất kho không thể hủy trực tiếp', 'Vui lòng thực hiện quy trình trả hàng.');
        return { ok: false, message: 'Đã xuất kho' };
      }
      setState((prev) => ({
        ...prev,
        salesOrders: prev.salesOrders.map((o) =>
          o.id === orderId ? { ...o, status: 'Đã hủy', stockReserved: false } : o
        ),
        inventoryLots: prev.inventoryLots.map((l) => {
          if (!order.stockReserved) return l;
          const rel = order.items.filter((i) => i.lotId === l.id).reduce((s, i) => s + i.quantityKg, 0);
          return rel > 0 ? { ...l, reservedKg: Math.max(0, l.reservedKg - rel) } : l;
        }),
        customers: prev.customers.map((c) =>
          c.id === order.customerId
            ? { ...c, currentReceivableVnd: Math.max(0, c.currentReceivableVnd - order.debtAmountVnd) }
            : c
        ),
        auditLogs: appendAudit(prev, 'Hủy đơn hàng & giải phóng giữ kho', order.code, 'Đã trả lại tồn khả dụng'),
      }));
      showToast('info', 'Đã hủy đơn hàng & giải phóng tồn giữ', order.code);
      return { ok: true, message: 'Đã hủy' };
    },
    [state.salesOrders, showToast]
  );

  const issueGoodsForSalesOrder = useCallback(
    (orderId: string): ActionResult => {
      const order = state.salesOrders.find((o) => o.id === orderId);
      if (!order) return { ok: false, message: 'Không tìm thấy đơn' };
      if (order.goodsIssued) {
        showToast('warning', 'Đơn hàng đã xuất kho trước đó', 'Hệ thống chặn xuất kho hai lần.');
        return { ok: false, message: 'Đã xuất kho' };
      }
      if (!order.stockReserved) {
        showToast('warning', 'Cần xác nhận & giữ hàng đơn hàng trước khi xuất kho');
        return { ok: false, message: 'Chưa giữ hàng' };
      }

      for (const item of order.items) {
        const lot = state.inventoryLots.find((l) => l.id === item.lotId);
        if (!lot || lot.qcStatus !== 'Đạt' || lot.recalled) {
          showToast('error', 'Từ chối xuất kho', 'Lô hàng phân bổ không đạt QC hoặc đang thu hồi.');
          return { ok: false, message: 'Lô không đạt QC' };
        }
        if (lot.onHandKg < item.quantityKg) {
          showToast('error', 'Từ chối xuất kho', `Tồn kho lô ${lot.lotCode} không đủ.`);
          return { ok: false, message: 'Không đủ tồn' };
        }
      }

      const now = new Date().toISOString();
      const docCode = generateDocCode('PXK', state.inventoryMovements.length + 1);
      const newMovs: InventoryMovement[] = order.items.map((item, idx) => {
        const lot = state.inventoryLots.find((l) => l.id === item.lotId)!;
        return {
          id: `mov-so-${Date.now()}-${idx}`,
          organizationId: state.organization.id,
          docCode,
          type: 'Xuất kho bán hàng',
          lotId: lot.id,
          productId: item.productId,
          warehouseId: lot.warehouseId,
          quantityDeltaKg: -item.quantityKg,
          balanceAfterKg: Number((lot.onHandKg - item.quantityKg).toFixed(2)),
          referenceDocId: order.id,
          performedBy: activeUser.fullName,
          createdAt: now,
          notes: `Xuất kho giao đơn hàng ${order.code}`,
        };
      });

      setState((prev) => ({
        ...prev,
        salesOrders: prev.salesOrders.map((o) =>
          o.id === orderId ? { ...o, goodsIssued: true, stockReserved: false, status: 'Chờ giao hàng' } : o
        ),
        inventoryLots: prev.inventoryLots.map((l) => {
          const itemSum = order.items.filter((i) => i.lotId === l.id).reduce((s, i) => s + i.quantityKg, 0);
          if (!itemSum) return l;
          return {
            ...l,
            onHandKg: Math.max(0, Number((l.onHandKg - itemSum).toFixed(2))),
            reservedKg: Math.max(0, Number((l.reservedKg - itemSum).toFixed(2))),
            updatedAt: now,
          };
        }),
        inventoryMovements: [...newMovs, ...prev.inventoryMovements],
        auditLogs: appendAudit(prev, 'Xuất kho theo đơn hàng', order.code, `Chứng từ xuất ${docCode}`),
      }));

      if (backendStatus.connected && backendStatus.schemaReady && supabaseUser && backendStatus.publicConfig) {
        void getActiveAccessToken(backendStatus.publicConfig.url, backendStatus.publicConfig.anonKey).then(
          async (token) => {
            if (!token) return;
            const res = await callSupabaseAction(token, `/api/erp/actions/sales-orders/${orderId}/issue`, {});
            if (res?.error) {
              showToast('warning', 'Đồng bộ xuất kho Supabase chưa hoàn tất', res.error);
            }
          }
        );
      }

      showToast('success', 'Đã xuất kho giao đơn hàng', `${docCode} · ${order.code}`);
      return { ok: true, message: 'Xuất kho thành công' };
    },
    [state.salesOrders, state.inventoryLots, state.inventoryMovements.length, state.organization.id, activeUser.fullName, backendStatus, supabaseUser, showToast]
  );

  const createShipment = useCallback(
    (shp: Omit<Shipment, 'id' | 'code'>): ActionResult => {
      const id = `shp-${Date.now()}`;
      const code = generateDocCode('VC', state.shipments.length + 1);
      setState((prev) => ({
        ...prev,
        shipments: [{ ...shp, id, code }, ...prev.shipments],
        salesOrders: prev.salesOrders.map((o) =>
          o.id === shp.salesOrderId ? { ...o, status: 'Đang vận chuyển' } : o
        ),
        auditLogs: appendAudit(prev, 'Điều phối giao hàng', code, `Đơn hàng ${shp.salesOrderId}`),
      }));
      showToast('success', 'Đã tạo chuyến giao hàng', code);
      return { ok: true, message: 'Thành công', id };
    },
    [state.shipments.length, showToast]
  );

  const updateShipmentStatus = useCallback(
    (shipmentId: string, status: Shipment['status']): ActionResult => {
      setState((prev) => {
        const shp = prev.shipments.find((s) => s.id === shipmentId);
        return {
          ...prev,
          shipments: prev.shipments.map((s) =>
            s.id === shipmentId
              ? {
                  ...s,
                  status,
                  actualDeliveredAt:
                    status === 'Đã giao' || status === 'Hoàn tất' ? new Date().toISOString() : s.actualDeliveredAt,
                }
              : s
          ),
          salesOrders:
            shp && (status === 'Đã giao' || status === 'Hoàn tất')
              ? prev.salesOrders.map((o) =>
                  o.id === shp.salesOrderId ? { ...o, status: status === 'Hoàn tất' ? 'Hoàn tất' : 'Đã giao' } : o
                )
              : prev.salesOrders,
        };
      });
      showToast('success', 'Đã cập nhật trạng thái vận chuyển', status);
      return { ok: true, message: 'Thành công' };
    },
    [showToast]
  );

  const createExportContract = useCallback(
    (exp: Omit<ExportContract, 'id' | 'code'>): ActionResult => {
      const id = `exp-${Date.now()}`;
      const code = generateDocCode('XK', state.exportContracts.length + 1);
      setState((prev) => ({
        ...prev,
        exportContracts: [{ ...exp, id, code }, ...prev.exportContracts],
        auditLogs: appendAudit(prev, 'Tạo hợp đồng xuất khẩu', code, exp.destinationCountry),
      }));
      showToast('success', 'Đã tạo hồ sơ xuất khẩu', code);
      return { ok: true, message: 'Thành công', id };
    },
    [state.exportContracts.length, showToast]
  );

  const updateExportDocStatus = useCallback(
    (
      contractId: string,
      docName: string,
      status: ExportContract['documents'][number]['status']
    ): ActionResult => {
      setState((prev) => ({
        ...prev,
        exportContracts: prev.exportContracts.map((c) =>
          c.id === contractId
            ? {
                ...c,
                documents: c.documents.map((d) => (d.name === docName ? { ...d, status } : d)),
              }
            : c
        ),
      }));
      showToast('success', 'Đã cập nhật chứng từ xuất khẩu', `${docName}: ${status}`);
      return { ok: true, message: 'Thành công' };
    },
    [showToast]
  );

  const recordPayment = useCallback(
    (pay: Omit<PaymentTransaction, 'id' | 'code'>): ActionResult => {
      if (pay.amountVnd <= 0) {
        showToast('error', 'Số tiền giao dịch phải lớn hơn 0');
        return { ok: false, message: 'Số tiền không hợp lệ' };
      }
      const id = `pay-${Date.now()}`;
      const prefix = pay.direction === 'Thu' ? 'PT' : 'PC';
      const code = generateDocCode(prefix, state.payments.length + 1);
      const newPay: PaymentTransaction = { ...pay, id, code };

      setState((prev) => {
        let salesOrders = prev.salesOrders;
        let purchaseOrders = prev.purchaseOrders;
        let customers = prev.customers;
        let suppliers = prev.suppliers;

        if (pay.direction === 'Thu' && pay.referenceDocId) {
          salesOrders = prev.salesOrders.map((so) => {
            if (so.id !== pay.referenceDocId) return so;
            const newPaid = so.paidAmountVnd + pay.amountVnd;
            return {
              ...so,
              paidAmountVnd: newPaid,
              debtAmountVnd: Math.max(0, so.grandTotalVnd - newPaid),
            };
          });
        }
        if (pay.direction === 'Chi' && pay.referenceDocId) {
          purchaseOrders = prev.purchaseOrders.map((po) => {
            if (po.id !== pay.referenceDocId) return po;
            const newPaid = po.paidAmountVnd + pay.amountVnd;
            return {
              ...po,
              paidAmountVnd: newPaid,
              debtAmountVnd: Math.max(0, po.payableTotalVnd - newPaid),
              overpaymentVnd: Math.max(0, newPaid - po.payableTotalVnd),
            };
          });
        }

        customers = customers.map((c) => ({
          ...c,
          currentReceivableVnd: salesOrders
            .filter((so) => so.customerId === c.id && so.status !== 'Đã hủy')
            .reduce((s, so) => s + so.debtAmountVnd, 0),
        }));

        suppliers = suppliers.map((s) => ({
          ...s,
          currentPayableVnd: purchaseOrders
            .filter((po) => po.supplierId === s.id && po.status !== 'Đã hủy')
            .reduce((sum, po) => sum + po.debtAmountVnd, 0),
        }));

        return {
          ...prev,
          payments: [newPay, ...prev.payments],
          salesOrders,
          purchaseOrders,
          customers,
          suppliers,
          auditLogs: appendAudit(prev, `Ghi nhận ${pay.direction}`, code, `${pay.partyName}: ${pay.amountVnd}`),
        };
      });

      showToast('success', `Đã ghi nhận phiếu ${pay.direction.toLowerCase()}`, code);
      return { ok: true, message: 'Thành công', id };
    },
    [state.payments.length, showToast]
  );

  const upsertLotCost = useCallback(
    (record: LotCostRecord): ActionResult => {
      setState((prev) => {
        const exists = prev.lotCosts.some((x) => x.id === record.id || x.lotId === record.lotId);
        return {
          ...prev,
          lotCosts: exists
            ? prev.lotCosts.map((x) => (x.id === record.id || x.lotId === record.lotId ? record : x))
            : [record, ...prev.lotCosts],
          auditLogs: appendAudit(prev, 'Cập nhật tính giá vốn lô', record.lotId, `Bán ${record.soldKg}/${record.finishedKg} kg`),
        };
      });
      showToast('success', 'Đã lưu bảng tính giá vốn lô hàng');
      return { ok: true, message: 'Thành công' };
    },
    [showToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const toggleTaskStatus = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              status:
                t.status === 'Chờ xử lý'
                  ? 'Đang làm'
                  : t.status === 'Đang làm'
                  ? 'Hoàn thành'
                  : 'Chờ xử lý',
            }
          : t
      ),
    }));
  }, []);

  const toggleAutomationRule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      automationRules: prev.automationRules.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  }, []);

  const runAutomationCheck = useCallback(() => {
    let triggeredCount = 0;
    const now = new Date().toISOString();
    const newNotis: AppNotification[] = [];
    const newTasks: AppTask[] = [];

    const lowStockRule = state.automationRules.find((r) => r.id === 'rule-low-stock');
    if (lowStockRule?.enabled) {
      const lowProducts = state.products.filter((p) => {
        const avail = state.inventoryLots
          .filter((l) => l.productId === p.id)
          .reduce((s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled), 0);
        return avail < p.minStockKg;
      });
      if (lowProducts.length > 0) {
        triggeredCount++;
        newNotis.push({
          id: `noti-auto-ls-${Date.now()}`,
          title: `Automation: ${lowProducts.length} sản phẩm dưới tồn tối thiểu`,
          message: `Đề xuất thu mua bổ sung: ${lowProducts.slice(0, 3).map((x) => x.nameVi).join(', ')}.`,
          severity: 'warning',
          module: 'procurement',
          createdAt: now,
          read: false,
        });
      }
    }

    const debtRule = state.automationRules.find((r) => r.id === 'rule-debt-due');
    if (debtRule?.enabled) {
      const pendingDebtOrders = state.salesOrders.filter((o) => o.debtAmountVnd > 0 && o.status !== 'Đã hủy');
      if (pendingDebtOrders.length > 0) {
        triggeredCount++;
        newTasks.push({
          id: `tsk-auto-debt-${Date.now()}`,
          title: `Nhắc thanh toán ${pendingDebtOrders.length} đơn hàng còn công nợ`,
          module: 'finance',
          assignedTo: 'Đoàn Thị Mai Anh',
          dueDate: now.slice(0, 10),
          priority: 'Trung bình',
          status: 'Chờ xử lý',
          sourceRule: debtRule.name,
        });
      }
    }

    setState((prev) => ({
      ...prev,
      notifications: [...newNotis, ...prev.notifications].slice(0, 50),
      tasks: [...newTasks, ...prev.tasks].slice(0, 50),
      automationRules: prev.automationRules.map((r) =>
        r.enabled ? { ...r, lastTriggeredAt: now, triggerCount: r.triggerCount + 1 } : r
      ),
    }));

    showToast('info', 'Đã chạy kiểm tra quy tắc Automation (Demo)', `Phát sinh ${newNotis.length} cảnh báo và ${newTasks.length} công việc mới.`);
    return triggeredCount;
  }, [state.automationRules, state.products, state.inventoryLots, state.salesOrders, showToast]);

  const backupDemoData = useCallback(() => {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadJsonBackup(`nasani-erp-backup-${stamp}.json`, state);
    setDemoBackupDone(true);
    try {
      localStorage.setItem(DEMO_BACKUP_FLAG_KEY, '1');
    } catch {
      // ignore storage errors
    }
    showToast('success', 'Đã sao lưu dữ liệu Demo', `Tệp nasani-erp-backup-${stamp}.json đã tải xuống.`);
  }, [state, showToast]);

  const signInSupabase = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      if (!backendStatus.connected || !backendStatus.publicConfig) {
        const msg = 'Chưa kết nối được Supabase. Hãy kiểm tra biến môi trường Secrets trước.';
        showToast('error', msg);
        return { ok: false, message: msg };
      }
      const client = getBrowserSupabaseClient(
        backendStatus.publicConfig.url,
        backendStatus.publicConfig.anonKey
      );
      if (!client) return { ok: false, message: 'Không thể khởi tạo Supabase client.' };
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.session) {
        const msg = error?.message || 'Đăng nhập Supabase thất bại.';
        showToast('error', 'Đăng nhập thất bại', msg);
        return { ok: false, message: msg };
      }
      await syncSupabaseSession(backendStatus);
      showToast('success', 'Đã đăng nhập Supabase Auth', email.trim());
      return { ok: true, message: 'Đăng nhập thành công' };
    },
    [backendStatus, showToast, syncSupabaseSession]
  );

  const signUpSupabase = useCallback(
    async (email: string, password: string, fullName: string): Promise<ActionResult> => {
      if (!backendStatus.connected || !backendStatus.publicConfig) {
        const msg = 'Chưa kết nối được Supabase. Hãy kiểm tra biến môi trường Secrets trước.';
        showToast('error', msg);
        return { ok: false, message: msg };
      }
      const client = getBrowserSupabaseClient(
        backendStatus.publicConfig.url,
        backendStatus.publicConfig.anonKey
      );
      if (!client) return { ok: false, message: 'Không thể khởi tạo Supabase client.' };
      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: fullName.trim() } },
      });
      if (error) {
        showToast('error', 'Đăng ký Supabase thất bại', error.message);
        return { ok: false, message: error.message };
      }
      if (data.session) {
        await syncSupabaseSession(backendStatus);
        showToast('success', 'Đã tạo tài khoản và đăng nhập Supabase', email.trim());
        return { ok: true, message: 'Đăng ký & đăng nhập thành công' };
      }
      showToast('info', 'Đã gửi email xác nhận tài khoản Supabase', 'Vui lòng xác nhận email rồi đăng nhập.');
      return { ok: true, message: 'Vui lòng xác nhận email trước khi đăng nhập.' };
    },
    [backendStatus, showToast, syncSupabaseSession]
  );

  const signOutSupabase = useCallback(async () => {
    if (backendStatus.publicConfig) {
      const client = getBrowserSupabaseClient(
        backendStatus.publicConfig.url,
        backendStatus.publicConfig.anonKey
      );
      await client?.auth.signOut();
    }
    setSupabaseUser(null);
    setSupabaseProfile(null);
    setStorageDocuments([]);
    showToast('info', 'Đã đăng xuất khỏi Supabase Auth', 'Hệ thống quay về chế độ Demo cục bộ an toàn.');
  }, [backendStatus.publicConfig, showToast]);

  const migrateDemoToSupabase = useCallback(async (): Promise<ActionResult> => {
    if (!demoBackupDone) {
      const msg = 'Bắt buộc phải tải bản sao lưu JSON dữ liệu Demo trước khi đồng bộ lên Supabase.';
      showToast('warning', 'Chưa sao lưu dữ liệu Demo', msg);
      return { ok: false, message: msg };
    }
    if (!backendStatus.connected || !backendStatus.schemaReady || !backendStatus.publicConfig) {
      const msg = 'Supabase chưa kết nối hoặc chưa chạy SQL Migration.';
      showToast('error', msg);
      return { ok: false, message: msg };
    }
    const token = await getActiveAccessToken(
      backendStatus.publicConfig.url,
      backendStatus.publicConfig.anonKey
    );
    if (!token) {
      const msg = 'Vui lòng đăng nhập Supabase Auth với quyền Chủ doanh nghiệp / Quản trị viên.';
      showToast('error', msg);
      return { ok: false, message: msg };
    }
    const res = await migrateDemoSnapshotToSupabase(token, state, true);
    if (!res?.ok) {
      const msg = res?.error || 'Lỗi đồng bộ dữ liệu sang Supabase.';
      showToast('error', 'Migration thất bại', msg);
      return { ok: false, message: msg };
    }
    showToast('success', 'Đồng bộ lên Supabase thành công', 'Dữ liệu Demo cục bộ vẫn được giữ nguyên.');
    return { ok: true, message: res.message || 'Thành công' };
  }, [demoBackupDone, backendStatus, state, showToast]);

  const refreshStorageDocuments = useCallback(async () => {
    if (!backendStatus.connected || !backendStatus.schemaReady || !backendStatus.publicConfig) return;
    const token = await getActiveAccessToken(
      backendStatus.publicConfig.url,
      backendStatus.publicConfig.anonKey
    );
    if (!token) return;
    const res = await listStorageDocuments(token);
    if (res?.ok && Array.isArray(res.items)) {
      setStorageDocuments(res.items);
    }
  }, [backendStatus]);

  const uploadDocumentToStorage = useCallback(
    async (
      file: File,
      bucketType: 'docs' | 'media',
      entityType: string,
      entityId?: string
    ): Promise<ActionResult> => {
      if (!backendStatus.connected || !backendStatus.schemaReady || !backendStatus.publicConfig) {
        const msg = 'Cần kết nối Supabase và hoàn tất SQL Schema trước khi tải tệp.';
        showToast('error', msg);
        return { ok: false, message: msg };
      }
      if (file.size > 10 * 1024 * 1024) {
        const msg = 'Tệp vượt quá giới hạn 10MB.';
        showToast('error', msg);
        return { ok: false, message: msg };
      }
      const token = await getActiveAccessToken(
        backendStatus.publicConfig.url,
        backendStatus.publicConfig.anonKey
      );
      if (!token) {
        const msg = 'Vui lòng đăng nhập Supabase Auth để tải tệp lên Storage.';
        showToast('error', msg);
        return { ok: false, message: msg };
      }

      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Không thể đọc tệp từ máy.'));
        reader.readAsDataURL(file);
      });

      const res = await uploadStorageDocument(token, {
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64Data,
        bucketType,
        entityType,
        entityId,
      });

      if (!res?.ok) {
        const msg = res?.error || 'Lỗi tải tệp lên Supabase Storage.';
        showToast('error', 'Tải tệp thất bại', msg);
        return { ok: false, message: msg };
      }
      if (res.document) {
        setStorageDocuments((prev) => [res.document, ...prev]);
      }
      showToast('success', 'Đã tải tệp lên Supabase Storage', file.name);
      return { ok: true, message: 'Đã tải tệp thành công' };
    },
    [backendStatus, showToast]
  );

  const restoreDemoData = useCallback(() => {
    const fresh = createDemoSeed();
    setState(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    showToast('success', 'Đã khôi phục dữ liệu mẫu mặc định', 'Toàn bộ dữ liệu Demo đã trở về trạng thái khởi tạo.');
  }, [showToast]);

  const importDemoDataJson = useCallback(
    (jsonStr: string): ActionResult => {
      try {
        const parsed = JSON.parse(jsonStr) as ErpState;
        if (!parsed.organization || !Array.isArray(parsed.products) || !Array.isArray(parsed.inventoryLots)) {
          showToast('error', 'Tệp sao lưu không đúng định dạng NASANI ERP');
          return { ok: false, message: 'Định dạng không hợp lệ' };
        }
        setState(parsed);
        showToast('success', 'Đã khôi phục dữ liệu từ bản sao lưu');
        return { ok: true, message: 'Thành công' };
      } catch {
        showToast('error', 'Không thể đọc tệp JSON sao lưu');
        return { ok: false, message: 'Lỗi đọc JSON' };
      }
    },
    [showToast]
  );

  const value: ErpContextValue = {
    state,
    activeUser,
    theme,
    lang,
    toasts,
    setTheme,
    toggleTheme,
    setLang,
    showToast,
    dismissToast,
    hasPermission,
    switchUser,
    setActiveBranch,
    setActiveWarehouse,
    setDemoModel,
    updateOrganization,
    addGrowingArea,
    updateGrowingArea,
    addSeason,
    addCultivationLog,
    addHarvestPlan,
    addSupplier,
    updateSupplier,
    addProduct,
    updateProduct,
    updatePriceListEntry,
    createPurchaseOrder,
    advancePurchaseOrderStatus,
    receivePurchaseOrderToWarehouse,
    submitQcInspection,
    transferInventoryLot,
    recordManualGoodsIssue,
    recordStockCount,
    toggleLotRecall,
    createAndCompleteProductionOrder,
    createPackagingOrder,
    addCustomer,
    createCrmLead,
    updateCrmLeadStage,
    createQuotation,
    convertQuotationToOrder,
    createSalesOrder,
    confirmAndReserveSalesOrder,
    cancelSalesOrder,
    issueGoodsForSalesOrder,
    createShipment,
    updateShipmentStatus,
    createExportContract,
    updateExportDocStatus,
    recordPayment,
    upsertLotCost,
    markNotificationRead,
    markAllNotificationsRead,
    toggleTaskStatus,
    toggleAutomationRule,
    runAutomationCheck,
    backupDemoData,
    restoreDemoData,
    importDemoDataJson,
    backendStatus,
    supabaseUser,
    supabaseProfile,
    demoBackupDone,
    storageDocuments,
    refreshBackendStatus,
    signInSupabase,
    signUpSupabase,
    signOutSupabase,
    migrateDemoToSupabase,
    refreshStorageDocuments,
    uploadDocumentToStorage,
  };

  return <ErpContext.Provider value={value}>{children}</ErpContext.Provider>;
};

export function useErp() {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
