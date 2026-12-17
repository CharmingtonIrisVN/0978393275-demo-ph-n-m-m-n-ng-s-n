import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  Bot,
  Box,
  Briefcase,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Coins,
  Container,
  Cpu,
  DollarSign,
  Factory,
  FileSpreadsheet,
  FileText,
  Globe,
  HardDriveDownload,
  History,
  Kanban,
  Layers,
  LayoutDashboard,
  MapPin,
  Menu,
  Moon,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  QrCode,
  Receipt,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  Ship,
  ShoppingBag,
  ShoppingCart,
  Sprout,
  Sun,
  ThermometerSnowflake,
  TrendingUp,
  Truck,
  UserCheck,
  Users,
  Warehouse as WarehouseIcon,
  Wrench,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { GENERATED_IMAGES } from '../data/demoSeed';
import { Tooltip } from '../components/ui';

export type ErpRoute =
  | 'dashboard'
  | 'command-center'
  | 'tasks-notifications'
  | 'growing-areas'
  | 'farmers-portal'
  | 'seasons'
  | 'cultivation-logs'
  | 'harvest-plans'
  | 'suppliers'
  | 'purchase-orders'
  | 'weighing-station'
  | 'price-lists'
  | 'purchase-contracts'
  | 'inventory-overview'
  | 'goods-receipt'
  | 'goods-issue'
  | 'warehouse-transfer'
  | 'stock-count'
  | 'cold-storage'
  | 'lot-management'
  | 'qc-inspections'
  | 'inventory-alerts'
  | 'processing-orders'
  | 'production-management'
  | 'grading'
  | 'packaging'
  | 'loss-management'
  | 'traceability'
  | 'products'
  | 'quotations'
  | 'sales-orders'
  | 'customers'
  | 'customer-portal'
  | 'crm-pipeline'
  | 'marketing'
  | 'delivery-dispatch'
  | 'vehicles'
  | 'drivers'
  | 'export-contracts'
  | 'export-docs'
  | 'containers'
  | 'finance-revenue'
  | 'finance-expenses'
  | 'finance-costing'
  | 'finance-ar'
  | 'finance-ap'
  | 'finance-profit'
  | 'reports-center'
  | 'ai-assistant'
  | 'ai-analytics'
  | 'automation-center'
  | 'hr-users'
  | 'rbac-permissions'
  | 'public-website'
  | 'system-settings'
  | 'audit-logs'
  | 'backup-restore'
  | 'solution-center'
  | 'ai-solution-consultant';

interface MenuItem {
  id: ErpRoute;
  labelVi: string;
  labelEn: string;
  icon: React.ReactNode;
}

interface MenuGroup {
  id: string;
  titleVi: string;
  titleEn: string;
  items: MenuItem[];
}

export const MENU_GROUPS: MenuGroup[] = [
  {
    id: 'g1',
    titleVi: 'Tổng quan điều hành',
    titleEn: 'Executive Overview',
    items: [
      { id: 'dashboard', labelVi: 'Dashboard Tổng quan', labelEn: 'Executive Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'command-center', labelVi: 'Trung tâm điều hành', labelEn: 'Operations Center', icon: <Activity className="w-4 h-4" /> },
      { id: 'tasks-notifications', labelVi: 'Công việc & Thông báo', labelEn: 'Tasks & Alerts', icon: <Bell className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g_solution',
    titleVi: 'NASANI SOLUTION CENTER',
    titleEn: 'NASANI Solution Center',
    items: [
      { id: 'solution-center', labelVi: 'Trung tâm Demo Giải pháp', labelEn: 'Solution Center', icon: <Award className="w-4 h-4" /> },
      { id: 'ai-solution-consultant', labelVi: 'AI Business Solution Consultant', labelEn: 'AI Solution Consultant', icon: <Briefcase className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g2',
    titleVi: 'Nông nghiệp & Vùng trồng',
    titleEn: 'Agriculture & Farms',
    items: [
      { id: 'growing-areas', labelVi: 'Quản lý vùng trồng', labelEn: 'Growing Areas', icon: <MapPin className="w-4 h-4" /> },
      { id: 'farmers-portal', labelVi: 'Cổng Nhà vườn (Mobile)', labelEn: 'Farmer Portal', icon: <Sprout className="w-4 h-4" /> },
      { id: 'seasons', labelVi: 'Quản lý mùa vụ', labelEn: 'Seasons', icon: <Calendar className="w-4 h-4" /> },
      { id: 'cultivation-logs', labelVi: 'Nhật ký canh tác', labelEn: 'Cultivation Logs', icon: <FileText className="w-4 h-4" /> },
      { id: 'harvest-plans', labelVi: 'Kế hoạch thu hoạch', labelEn: 'Harvest Plans', icon: <Layers className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g3',
    titleVi: 'Thu mua & Trạm cân',
    titleEn: 'Procurement',
    items: [
      { id: 'suppliers', labelVi: 'Quản lý nhà cung cấp', labelEn: 'Suppliers', icon: <Users className="w-4 h-4" /> },
      { id: 'purchase-orders', labelVi: 'Phiếu thu mua', labelEn: 'Purchase Orders', icon: <Receipt className="w-4 h-4" /> },
      { id: 'weighing-station', labelVi: 'Quản lý cân hàng', labelEn: 'Weighing Scale', icon: <Scale className="w-4 h-4" /> },
      { id: 'price-lists', labelVi: 'Bảng giá nông sản', labelEn: 'Price Lists', icon: <Coins className="w-4 h-4" /> },
      { id: 'purchase-contracts', labelVi: 'Hợp đồng thu mua', labelEn: 'Purchase Contracts', icon: <Briefcase className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g4',
    titleVi: 'Kho vận & Chất lượng QC',
    titleEn: 'WMS & Quality',
    items: [
      { id: 'inventory-overview', labelVi: 'Tổng quan tồn kho', labelEn: 'Inventory Overview', icon: <WarehouseIcon className="w-4 h-4" /> },
      { id: 'goods-receipt', labelVi: 'Nhập kho', labelEn: 'Goods Receipt', icon: <PackageCheck className="w-4 h-4" /> },
      { id: 'goods-issue', labelVi: 'Xuất kho', labelEn: 'Goods Issue', icon: <Box className="w-4 h-4" /> },
      { id: 'warehouse-transfer', labelVi: 'Chuyển kho', labelEn: 'Transfers', icon: <Truck className="w-4 h-4" /> },
      { id: 'stock-count', labelVi: 'Kiểm kê', labelEn: 'Stock Count', icon: <ClipboardCheck className="w-4 h-4" /> },
      { id: 'cold-storage', labelVi: 'Kho lạnh IoT Demo', labelEn: 'Cold Storage', icon: <ThermometerSnowflake className="w-4 h-4" /> },
      { id: 'lot-management', labelVi: 'Quản lý lô hàng', labelEn: 'Lot Management', icon: <Layers className="w-4 h-4" /> },
      { id: 'qc-inspections', labelVi: 'Kiểm tra chất lượng QC', labelEn: 'QC Inspections', icon: <ShieldCheck className="w-4 h-4" /> },
      { id: 'inventory-alerts', labelVi: 'Cảnh báo hàng hóa', labelEn: 'Stock Alerts', icon: <Activity className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g5',
    titleVi: 'Sản xuất & Truy xuất QR',
    titleEn: 'Production & QR Trace',
    items: [
      { id: 'processing-orders', labelVi: 'Lệnh sơ chế', labelEn: 'Processing Orders', icon: <Factory className="w-4 h-4" /> },
      { id: 'production-management', labelVi: 'Quản lý sản xuất', labelEn: 'Production', icon: <Wrench className="w-4 h-4" /> },
      { id: 'grading', labelVi: 'Phân loại nông sản', labelEn: 'Grading', icon: <Layers className="w-4 h-4" /> },
      { id: 'packaging', labelVi: 'Đóng gói & Tem nhãn', labelEn: 'Packaging', icon: <Box className="w-4 h-4" /> },
      { id: 'loss-management', labelVi: 'Quản lý hao hụt', labelEn: 'Loss Control', icon: <TrendingUp className="w-4 h-4" /> },
      { id: 'traceability', labelVi: 'Truy xuất nguồn gốc QR', labelEn: 'QR Traceability', icon: <QrCode className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g6',
    titleVi: 'Kinh doanh & CRM',
    titleEn: 'Sales & CRM',
    items: [
      { id: 'products', labelVi: 'Sản phẩm nông sản', labelEn: 'Products', icon: <ShoppingBag className="w-4 h-4" /> },
      { id: 'quotations', labelVi: 'Báo giá', labelEn: 'Quotations', icon: <FileText className="w-4 h-4" /> },
      { id: 'sales-orders', labelVi: 'Đơn hàng', labelEn: 'Sales Orders', icon: <ShoppingCart className="w-4 h-4" /> },
      { id: 'customers', labelVi: 'Khách hàng & Đại lý', labelEn: 'Customers & Dealers', icon: <Users className="w-4 h-4" /> },
      { id: 'customer-portal', labelVi: 'Cổng Khách hàng', labelEn: 'Customer Portal', icon: <UserCheck className="w-4 h-4" /> },
      { id: 'crm-pipeline', labelVi: 'CRM Pipeline', labelEn: 'CRM Pipeline', icon: <Kanban className="w-4 h-4" /> },
      { id: 'marketing', labelVi: 'Marketing & Nguồn Lead', labelEn: 'Marketing', icon: <TrendingUp className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g7',
    titleVi: 'Logistics & Xuất khẩu',
    titleEn: 'Logistics & Export',
    items: [
      { id: 'delivery-dispatch', labelVi: 'Điều phối giao hàng', labelEn: 'Delivery Dispatch', icon: <Truck className="w-4 h-4" /> },
      { id: 'vehicles', labelVi: 'Quản lý phương tiện', labelEn: 'Vehicles', icon: <Container className="w-4 h-4" /> },
      { id: 'drivers', labelVi: 'Quản lý tài xế', labelEn: 'Drivers', icon: <UserCheck className="w-4 h-4" /> },
      { id: 'export-contracts', labelVi: 'Hợp đồng xuất khẩu', labelEn: 'Export Contracts', icon: <Ship className="w-4 h-4" /> },
      { id: 'export-docs', labelVi: 'Hồ sơ xuất khẩu', labelEn: 'Export Docs', icon: <FileSpreadsheet className="w-4 h-4" /> },
      { id: 'containers', labelVi: 'Container & Vận chuyển', labelEn: 'Containers', icon: <Container className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g8',
    titleVi: 'Tài chính & Báo cáo',
    titleEn: 'Finance & Reports',
    items: [
      { id: 'finance-revenue', labelVi: 'Doanh thu & Thu tiền', labelEn: 'Revenue', icon: <DollarSign className="w-4 h-4" /> },
      { id: 'finance-expenses', labelVi: 'Chi phí vận hành', labelEn: 'Expenses', icon: <Receipt className="w-4 h-4" /> },
      { id: 'finance-costing', labelVi: 'Giá vốn theo lô', labelEn: 'Lot Costing', icon: <Scale className="w-4 h-4" /> },
      { id: 'finance-ar', labelVi: 'Công nợ phải thu', labelEn: 'Receivables', icon: <Coins className="w-4 h-4" /> },
      { id: 'finance-ap', labelVi: 'Công nợ phải trả', labelEn: 'Payables', icon: <Coins className="w-4 h-4" /> },
      { id: 'finance-profit', labelVi: 'Lợi nhuận gộp', labelEn: 'Gross Profit', icon: <TrendingUp className="w-4 h-4" /> },
      { id: 'reports-center', labelVi: 'Trung tâm báo cáo (18)', labelEn: 'Reports Center', icon: <BarChart3 className="w-4 h-4" /> },
    ],
  },
  {
    id: 'g9',
    titleVi: 'AI & Quản trị hệ thống',
    titleEn: 'AI & System',
    items: [
      { id: 'ai-assistant', labelVi: 'NASANI Agri AI', labelEn: 'AI Assistant', icon: <Bot className="w-4 h-4" /> },
      { id: 'ai-analytics', labelVi: 'AI Analytics', labelEn: 'AI Analytics', icon: <Cpu className="w-4 h-4" /> },
      { id: 'automation-center', labelVi: 'Automation Center', labelEn: 'Automation', icon: <Activity className="w-4 h-4" /> },
      { id: 'hr-users', labelVi: 'Quản lý nhân sự', labelEn: 'HR & Staff', icon: <Users className="w-4 h-4" /> },
      { id: 'rbac-permissions', labelVi: 'Phân quyền người dùng', labelEn: 'Permissions', icon: <ShieldCheck className="w-4 h-4" /> },
      { id: 'public-website', labelVi: 'Website Công khai', labelEn: 'Public Website', icon: <Globe className="w-4 h-4" /> },
      { id: 'system-settings', labelVi: 'Cấu hình hệ thống', labelEn: 'System Settings', icon: <Settings className="w-4 h-4" /> },
      { id: 'audit-logs', labelVi: 'Nhật ký hoạt động', labelEn: 'Audit Logs', icon: <History className="w-4 h-4" /> },
      { id: 'backup-restore', labelVi: 'Sao lưu & Khôi phục', labelEn: 'Backup & Restore', icon: <HardDriveDownload className="w-4 h-4" /> },
    ],
  },
];

export const ErpLayout: React.FC<{
  activeRoute: ErpRoute;
  onNavigate: (route: ErpRoute) => void;
  globalSearch: string;
  onGlobalSearchChange: (v: string) => void;
  timeRange: string;
  onTimeRangeChange: (v: string) => void;
  onOpenAiDrawer: () => void;
  onOpenRoleModal: () => void;
  children: React.ReactNode;
}> = ({
  activeRoute,
  onNavigate,
  globalSearch,
  onGlobalSearchChange,
  timeRange,
  onTimeRangeChange,
  onOpenAiDrawer,
  onOpenRoleModal,
  children,
}) => {
  const {
    state,
    activeUser,
    backendStatus,
    supabaseUser,
    supabaseProfile,
    theme,
    toggleTheme,
    lang,
    setLang,
    setActiveBranch,
    setActiveWarehouse,
    markNotificationRead,
    markAllNotificationsRead,
  } = useErp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    g1: true,
    g_solution: true,
    g2: true,
    g3: true,
    g4: true,
    g5: true,
    g6: true,
    g7: true,
    g8: true,
    g9: true,
  });
  const [showNoti, setShowNoti] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  const quickAddRef = useRef<HTMLDivElement | null>(null);
  const notiRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (quickAddRef.current && !quickAddRef.current.contains(e.target as Node)) {
        setShowQuickAdd(false);
      }
      if (notiRef.current && !notiRef.current.contains(e.target as Node)) {
        setShowNoti(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const activeRouteMeta = useMemo(() => {
    for (const grp of MENU_GROUPS) {
      const found = grp.items.find((it) => it.id === activeRoute);
      if (found) return { group: grp, item: found };
    }
    return { group: MENU_GROUPS[0], item: MENU_GROUPS[0].items[0] };
  }, [activeRoute]);

  const toggleGroup = (gid: string) => {
    setOpenGroups((prev) => ({ ...prev, [gid]: !prev[gid] }));
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#103D2C] text-white select-none border-r border-white/10">
      {/* Brand Block */}
      <div className={`flex items-center justify-between gap-2 px-4 py-3.5 border-b border-white/10 ${collapsed ? 'justify-center px-2' : ''}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center font-display font-bold text-sm shrink-0 shadow-sm ring-1 ring-white/20"
            style={{ backgroundColor: state.organization.goldColor, color: '#103D2C' }}
          >
            {state.organization.logoText.slice(0, 2)}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-[13px] font-bold tracking-tight truncate text-white leading-tight">
                {state.organization.logoText} AGRI ERP
              </div>
              <div className="text-[11px] text-white/65 truncate mt-0.5">
                {state.organization.name}
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-white/80"
          aria-label="Đóng menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Banner */}
      {!collapsed && (
        <div className="px-4 py-2 bg-[#0D3224] border-b border-white/10 flex items-center justify-between text-[11px]">
          <span
            className={`font-medium truncate ${
              backendStatus.connected && supabaseUser ? 'text-[#86EFAC]' : 'text-[#F5D78E]'
            }`}
          >
            {backendStatus.connected && supabaseUser
              ? `Supabase · ${supabaseProfile?.roleLabel || 'Đã xác thực'}`
              : 'Demo Mode · Lưu cục bộ'}
          </span>
          <button
            type="button"
            onClick={() => {
              onNavigate('public-website');
              setMobileMenuOpen(false);
            }}
            className="inline-flex items-center gap-1 text-white/80 hover:text-[#F5D78E] transition-colors shrink-0 font-medium"
          >
            <Globe className="w-3 h-3" />
            <span>Website</span>
          </button>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto sidebar-scroll px-2.5 py-3 space-y-3.5" aria-label="Menu điều hướng ERP">
        {MENU_GROUPS.map((grp) => {
          const isOpen = openGroups[grp.id] ?? true;
          return (
            <div key={grp.id}>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => toggleGroup(grp.id)}
                  className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold text-white/55 hover:text-white/90 transition-colors"
                >
                  <span className="truncate">{lang === 'vi' ? grp.titleVi : grp.titleEn}</span>
                  {isOpen ? <ChevronDown className="w-3 h-3 shrink-0" /> : <ChevronRight className="w-3 h-3 shrink-0" />}
                </button>
              )}
              {(isOpen || collapsed) && (
                <div className="mt-1 space-y-0.5">
                  {grp.items.map((item) => {
                    const isActive = activeRoute === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onNavigate(item.id);
                          setMobileMenuOpen(false);
                        }}
                        title={collapsed ? (lang === 'vi' ? item.labelVi : item.labelEn) : undefined}
                        className={`relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-colors duration-150 ${
                          collapsed ? 'justify-center px-2' : ''
                        } ${
                          isActive
                            ? 'bg-[#1D6044] text-white font-semibold shadow-sm ring-1 ring-white/15'
                            : 'text-white/78 font-medium hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        {isActive && !collapsed && (
                          <span
                            className="w-1 h-4 rounded-full bg-[#D5A43C] shrink-0 -ml-1"
                            aria-hidden="true"
                          />
                        )}
                        <span className={`shrink-0 ${isActive ? 'text-[#F5D78E]' : 'text-white/75'}`}>
                          {item.icon}
                        </span>
                        {!collapsed && (
                          <span className="truncate">{lang === 'vi' ? item.labelVi : item.labelEn}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Active Demo Role Footer */}
      {!collapsed && (
        <div className="p-2.5 border-t border-white/10 bg-[#0B2B1F]">
          <button
            type="button"
            onClick={onOpenRoleModal}
            className="w-full flex items-center gap-2.5 text-left p-2 rounded-xl hover:bg-white/10 transition-colors"
          >
            <img
              src={activeUser.avatarUrl || GENERATED_IMAGES.directorAvatar}
              alt={activeUser.fullName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#D5A43C]/60 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold truncate text-white">{activeUser.fullName}</div>
              <div className="text-[11px] text-[#F5D78E] truncate">{activeUser.roleLabel}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-white/60 shrink-0" />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F8F0] dark:bg-[#0A1510] text-[#172B21] dark:text-[#EDF4EF]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 no-print ${
          collapsed ? 'w-[72px]' : 'w-[264px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-black/55 backdrop-blur-[1px] no-print">
          <div className="w-[276px] h-full shadow-2xl">{sidebarContent}</div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Streamlined Single-Row Enterprise Header */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#11221A]/95 backdrop-blur-md border-b border-[#E2E8E0] dark:border-[#1F392D] px-4 sm:px-6 py-2.5 no-print">
          <div className="flex items-center justify-between gap-3">
            {/* Left: Sidebar toggle + Clean Breadcrumb */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
                aria-label="Mở menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <Tooltip content={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'} position="bottom">
                <button
                  type="button"
                  onClick={() => setCollapsed((c) => !c)}
                  className="hidden lg:inline-flex p-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] text-[#5A6B62] dark:text-[#96AA9E] hover:text-[#172B21] dark:hover:text-white hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
                  aria-label={collapsed ? 'Mở rộng Sidebar' : 'Thu gọn Sidebar'}
                >
                  {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
                </button>
              </Tooltip>

              <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs text-[#5A6B62] dark:text-[#96AA9E] min-w-0">
                <span className="truncate max-w-[160px]">
                  {lang === 'vi' ? activeRouteMeta.group.titleVi : activeRouteMeta.group.titleEn}
                </span>
                <span aria-hidden="true" className="opacity-50">/</span>
                <span className="font-semibold text-[#172B21] dark:text-[#EDF4EF] truncate">
                  {lang === 'vi' ? activeRouteMeta.item.labelVi : activeRouteMeta.item.labelEn}
                </span>
              </nav>
            </div>

            {/* Right: Search, Compact Scope Filters, Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Global Search */}
              <div className="relative hidden md:block w-48 xl:w-60">
                <Search className="w-3.5 h-3.5 text-[#5A6B62] dark:text-[#96AA9E] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => onGlobalSearchChange(e.target.value)}
                  placeholder="Tìm mã lô, phiếu, KH..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14] focus:outline-none focus:border-[#398D45]"
                />
                {globalSearch && (
                  <button
                    type="button"
                    onClick={() => onGlobalSearchChange('')}
                    aria-label="Xóa tìm kiếm nhanh"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#172B21] dark:hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Branch Selector */}
              <select
                value={state.activeBranchId}
                onChange={(e) => setActiveBranch(e.target.value)}
                aria-label="Lọc theo chi nhánh"
                className="hidden xl:block text-xs px-2.5 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] bg-white dark:bg-[#0D1A14] max-w-[140px] truncate"
              >
                <option value="all">Tất cả chi nhánh</option>
                {state.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              {/* Warehouse Selector */}
              <select
                value={state.activeWarehouseId}
                onChange={(e) => setActiveWarehouse(e.target.value)}
                aria-label="Lọc theo kho"
                className="hidden 2xl:block text-xs px-2.5 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] bg-white dark:bg-[#0D1A14] max-w-[145px] truncate"
              >
                <option value="all">Tất cả kho</option>
                {state.warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              {/* Time Range Selector */}
              <select
                value={timeRange}
                onChange={(e) => onTimeRangeChange(e.target.value)}
                aria-label="Khoảng thời gian"
                className="hidden sm:block text-xs px-2.5 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] bg-white dark:bg-[#0D1A14]"
              >
                <option value="today">Hôm nay</option>
                <option value="7d">7 ngày</option>
                <option value="30d">30 ngày</option>
                <option value="month">Tháng này</option>
                <option value="quarter">Quý này</option>
                <option value="year">Năm nay</option>
              </select>

              {/* Quick Add */}
              <div className="relative" ref={quickAddRef}>
                <button
                  type="button"
                  onClick={() => setShowQuickAdd((s) => !s)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35] transition-colors whitespace-nowrap shrink-0 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5 text-[#F5D78E]" />
                  <span className="hidden sm:inline">Tạo mới</span>
                </button>
                {showQuickAdd && (
                  <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] shadow-xl py-1.5 z-40 animate-ui-in">
                    <div className="px-3.5 py-1.5 text-[11px] font-semibold text-[#5A6B62] dark:text-[#96AA9E] border-b border-[#E2E8E0] dark:border-[#1F392D]">
                      Lối tắt tạo nghiệp vụ
                    </div>
                    {[
                      { label: 'Phiếu thu mua mới', route: 'purchase-orders' as ErpRoute },
                      { label: 'Đơn hàng bán mới', route: 'sales-orders' as ErpRoute },
                      { label: 'Báo giá khách hàng', route: 'quotations' as ErpRoute },
                      { label: 'Lệnh sơ chế mới', route: 'processing-orders' as ErpRoute },
                      { label: 'Kiểm định QC lô hàng', route: 'qc-inspections' as ErpRoute },
                      { label: 'Tra cứu / Tạo QR Code', route: 'traceability' as ErpRoute },
                    ].map((qa) => (
                      <button
                        key={qa.route}
                        type="button"
                        onClick={() => {
                          onNavigate(qa.route);
                          setShowQuickAdd(false);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
                      >
                        {qa.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Notifications */}
              <div className="relative" ref={notiRef}>
                <Tooltip content="Thông báo & cảnh báo vận hành" position="bottom">
                  <button
                    type="button"
                    onClick={() => setShowNoti((s) => !s)}
                    className="relative p-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
                    aria-label="Thông báo"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 px-1 min-w-[17px] h-[17px] flex items-center justify-center rounded-full bg-[#DC2626] text-white text-[10px] font-bold tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                </Tooltip>
                {showNoti && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] shadow-2xl z-40 overflow-hidden animate-ui-in">
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14]">
                      <span className="text-xs font-bold">Thông báo hệ thống ({unreadCount} chưa đọc)</span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-semibold text-[#398D45] hover:underline"
                      >
                        Đánh dấu đã đọc
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#E2E8E0] dark:divide-[#1F392D]">
                      {state.notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            setShowNoti(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors ${
                            !n.read ? 'bg-[#F4F8F0]/60 dark:bg-[#172E23]' : ''
                          }`}
                        >
                          <div className="text-xs font-semibold flex items-center justify-between gap-2">
                            <span className="truncate">{n.title}</span>
                            {!n.read && <span className="text-[10px] font-bold text-[#D97706] shrink-0">Mới</span>}
                          </div>
                          <div className="text-[11px] text-[#5A6B62] dark:text-[#96AA9E] mt-0.5 line-clamp-2">
                            {n.message}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* AI Assistant */}
              <Tooltip content="Mở trợ lý phân tích NASANI Agri AI" position="bottom">
                <button
                  type="button"
                  onClick={onOpenAiDrawer}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#D5A43C] text-[#9A6B13] dark:text-[#F5D78E] hover:bg-[#D5A43C]/12 transition-colors whitespace-nowrap shrink-0"
                  aria-label="Mở trợ lý NASANI Agri AI"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Agri AI</span>
                </button>
              </Tooltip>

              {/* Language */}
              <Tooltip content="Chuyển ngôn ngữ Tiếng Việt / English" position="bottom">
                <button
                  type="button"
                  onClick={() => setLang(lang === 'vi' ? 'en' : 'vi')}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
                >
                  {lang.toUpperCase()}
                </button>
              </Tooltip>

              {/* Theme */}
              <Tooltip content={theme === 'light' ? 'Chuyển sang Chế độ Tối (Dark Mode)' : 'Chuyển sang Chế độ Sáng (Light Mode)'} position="bottom">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="p-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
                  aria-label="Đổi giao diện Sáng / Tối"
                >
                  {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-[#F5D78E]" />}
                </button>
              </Tooltip>

              {/* User Role Switcher */}
              <Tooltip content="Đổi vai trò tài khoản Demo (15 quyền)" position="bottom">
                <button
                  type="button"
                  onClick={onOpenRoleModal}
                  className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] transition-colors"
                >
                  <img
                    src={activeUser.avatarUrl || GENERATED_IMAGES.directorAvatar}
                    alt={activeUser.fullName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-[#D5A43C]/50"
                  />
                  <span className="text-xs font-medium max-w-[115px] truncate">{activeUser.roleLabel}</span>
                </button>
              </Tooltip>
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1680px] w-full mx-auto">{children}</main>

        {/* Footer */}
        <footer className="px-6 py-4 border-t border-[#E2E8E0] dark:border-[#1F392D] text-xs text-[#5A6B62] dark:text-[#96AA9E] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 no-print bg-white/50 dark:bg-[#11221A]/50">
          <span>NASANI SMART AGRICULTURE ERP 2027 · Developed by NASANI.</span>
          <span className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => onNavigate('public-website')} className="hover:text-[#103D2C] dark:hover:text-[#F5D78E] hover:underline">
              Website Công khai
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => onNavigate('solution-center')} className="hover:text-[#103D2C] dark:hover:text-[#F5D78E] hover:underline">
              Solution Center
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => onNavigate('backup-restore')} className="hover:text-[#103D2C] dark:hover:text-[#F5D78E] hover:underline">
              Sao lưu dữ liệu Demo
            </button>
          </span>
        </footer>
      </div>
    </div>
  );
};
