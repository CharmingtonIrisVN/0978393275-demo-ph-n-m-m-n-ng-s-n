import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Box,
  CheckCircle2,
  Coins,
  DollarSign,
  Download,
  MapPin,
  PackageCheck,
  Play,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Users,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { ErpRoute } from '../../layouts/ErpLayout';
import {
  calcAvailableStock,
  calcLotCosting,
  formatDateVN,
  formatNumber,
  formatVND,
} from '../../utils/formulas';
import { PageHeader, StatusLabel, inferStatusTone } from '../../components/ui';
import { BarComparisonChart, DonutBreakdownChart, HorizontalMetricBars } from '../../components/Charts';
import { exportToXLSX } from '../../utils/exportUtils';

function isWithinTimeRange(dateIso: string, range: string): boolean {
  if (!dateIso || range === 'year' || range === 'all') return true;
  const now = new Date('2026-12-16T23:59:59Z');
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) return true;
  const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
  if (range === 'today') return diffDays <= 1;
  if (range === '7d') return diffDays <= 7;
  if (range === '30d' || range === 'month') return diffDays <= 30;
  if (range === 'quarter') return diffDays <= 90;
  return true;
}

export const DashboardView: React.FC<{
  mode: 'dashboard' | 'command' | 'tasks';
  timeRange: string;
  onTimeRangeChange: (v: string) => void;
  onNavigate: (route: ErpRoute) => void;
}> = ({ mode, timeRange, onTimeRangeChange, onNavigate }) => {
  const {
    state,
    hasPermission,
    toggleTaskStatus,
    markNotificationRead,
    markAllNotificationsRead,
    runAutomationCheck,
  } = useErp();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [customFrom, setCustomFrom] = useState<string>('');
  const [customTo, setCustomTo] = useState<string>('');

  const categories = useMemo(
    () => Array.from(new Set(state.products.map((p) => p.category))),
    [state.products]
  );

  const metrics = useMemo(() => {
    const matchDate = (iso: string) => {
      if (customFrom && customTo) {
        const d = iso.slice(0, 10);
        return d >= customFrom && d <= customTo;
      }
      return isWithinTimeRange(iso, timeRange);
    };

    const orders = state.salesOrders.filter((so) => {
      if (so.status === 'Đã hủy') return false;
      if (state.activeBranchId !== 'all' && so.branchId !== state.activeBranchId) return false;
      if (state.activeWarehouseId !== 'all' && so.warehouseId !== state.activeWarehouseId) return false;
      if (categoryFilter !== 'all') {
        const hasCat = so.items.some((it) => {
          const p = state.products.find((x) => x.id === it.productId);
          return p?.category === categoryFilter;
        });
        if (!hasCat) return false;
      }
      return matchDate(so.orderDate);
    });

    const pos = state.purchaseOrders.filter((po) => {
      if (po.status === 'Đã hủy') return false;
      if (state.activeBranchId !== 'all' && po.branchId !== state.activeBranchId) return false;
      if (state.activeWarehouseId !== 'all' && po.warehouseId !== state.activeWarehouseId) return false;
      if (categoryFilter !== 'all') {
        const hasCat = po.items.some((it) => {
          const p = state.products.find((x) => x.id === it.productId);
          return p?.category === categoryFilter;
        });
        if (!hasCat) return false;
      }
      return matchDate(po.dateTime);
    });

    const lots = state.inventoryLots.filter((l) => {
      if (state.activeWarehouseId !== 'all' && l.warehouseId !== state.activeWarehouseId) return false;
      if (categoryFilter !== 'all') {
        const p = state.products.find((x) => x.id === l.productId);
        if (p?.category !== categoryFilter) return false;
      }
      return true;
    });

    const totalRevenue = orders.reduce((s, o) => s + o.grandTotalVnd, 0);
    const todayRevenue = state.salesOrders
      .filter((o) => o.status !== 'Đã hủy' && isWithinTimeRange(o.orderDate, 'today'))
      .reduce((s, o) => s + o.grandTotalVnd, 0);

    const totalProcurementCost = pos.reduce((s, p) => s + p.payableTotalVnd, 0);
    const operatingPayments = state.payments
      .filter((p) => p.direction === 'Chi' && matchDate(p.date) && p.category !== 'Chi thu mua nông sản')
      .reduce((s, p) => s + p.amountVnd, 0);
    const totalExpenses = totalProcurementCost + operatingPayments;

    const cogsEstimate = orders.reduce((sum, o) => {
      const orderCogs = o.items.reduce((isum, it) => {
        const lot = state.inventoryLots.find((l) => l.id === it.lotId);
        const prd = state.products.find((p) => p.id === it.productId);
        const unitCost = lot?.unitCostVnd || prd?.purchasePriceVnd || 0;
        return isum + it.quantityKg * unitCost;
      }, 0);
      return sum + orderCogs;
    }, 0);

    const grossProfit = totalRevenue - cogsEstimate;
    const purchasedKg = pos.reduce((s, po) => s + po.items.reduce((is, it) => is + it.netKg, 0), 0);
    const issuedKg = state.inventoryMovements
      .filter((m) => m.quantityDeltaKg < 0 && m.type !== 'Chuyển kho xuất' && matchDate(m.createdAt))
      .reduce((s, m) => s + Math.abs(m.quantityDeltaKg), 0);

    const totalStockKg = lots.reduce((s, l) => s + l.onHandKg, 0);
    const availableStockKg = lots.reduce(
      (s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled),
      0
    );

    const processingOrdersCount = orders.filter((o) => o.status !== 'Hoàn tất' && o.status !== 'Đã giao').length;
    const completedOrdersCount = orders.filter((o) => o.status === 'Hoàn tất' || o.status === 'Đã giao').length;
    const totalReceivables = state.salesOrders
      .filter((o) => o.status !== 'Đã hủy')
      .reduce((s, o) => s + o.debtAmountVnd, 0);
    const totalPayables = state.purchaseOrders
      .filter((p) => p.status !== 'Đã hủy')
      .reduce((s, p) => s + p.debtAmountVnd, 0);

    const pendingQcLots = lots.filter(
      (l) => l.qcStatus === 'Chờ kiểm tra' || l.qcStatus === 'Đang kiểm tra' || l.qcStatus === 'Chờ kết quả'
    );

    const lowStockProducts = state.products.filter((p) => {
      const av = lots
        .filter((l) => l.productId === p.id)
        .reduce((s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled), 0);
      return av < p.minStockKg;
    });

    const quarantineAlerts = lots.filter((l) => l.qcStatus === 'Không đạt' || l.qcStatus === 'Cách ly' || l.recalled);
    const stockAlertCount = lowStockProducts.length + quarantineAlerts.length;

    // Revenue & Purchase monthly/weekly trend
    const buckets: Record<string, { rev: number; exp: number; inKg: number; outKg: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const label = `Tuần ${6 - i}`;
      buckets[label] = { rev: 0, exp: 0, inKg: 0, outKg: 0 };
    }
    orders.forEach((o, idx) => {
      const key = `Tuần ${(idx % 6) + 1}`;
      if (buckets[key]) buckets[key].rev += Math.round(o.grandTotalVnd / 1_000_000);
    });
    pos.forEach((p, idx) => {
      const key = `Tuần ${(idx % 6) + 1}`;
      if (buckets[key]) {
        buckets[key].exp += Math.round(p.payableTotalVnd / 1_000_000);
        buckets[key].inKg += Math.round(p.items.reduce((s, it) => s + it.netKg, 0));
      }
    });
    orders.forEach((o, idx) => {
      const key = `Tuần ${(idx % 6) + 1}`;
      if (buckets[key]) buckets[key].outKg += Math.round(o.items.reduce((s, it) => s + it.quantityKg, 0));
    });

    const profitByCat: Record<string, number> = {};
    orders.forEach((o) => {
      o.items.forEach((it) => {
        const prd = state.products.find((p) => p.id === it.productId);
        const cat = prd?.category || 'Khác';
        const cost = (prd?.purchasePriceVnd || 0) * it.quantityKg;
        profitByCat[cat] = (profitByCat[cat] || 0) + Math.max(0, it.lineTotalVnd - cost);
      });
    });

    const stockByWarehouse = state.warehouses.map((w, idx) => {
      const kg = lots.filter((l) => l.warehouseId === w.id).reduce((s, l) => s + l.onHandKg, 0);
      const colors = ['#103D2C', '#398D45', '#8BC34A', '#D5A43C', '#DC2626'];
      return { label: w.name.split('(')[0].trim(), value: Math.round(kg), color: colors[idx % colors.length] };
    });

    const qcStats = {
      passed: lots.filter((l) => l.qcStatus === 'Đạt').length,
      pending: pendingQcLots.length,
      failed: quarantineAlerts.length,
    };

    const avgLossRate =
      state.productionOrders.length > 0
        ? (
            state.productionOrders.reduce((s, p) => s + p.lossRatePct, 0) /
            state.productionOrders.length
          ).toFixed(1)
        : '0';

    const revByBranch = state.branches.map((b) => ({
      label: b.name,
      value: Math.round(
        orders.filter((o) => o.branchId === b.id).reduce((s, o) => s + o.grandTotalVnd, 0) / 1_000_000
      ),
      color: '#164B35',
    }));

    const leadSourceCounts: Record<string, number> = {};
    state.crmLeads.forEach((l) => {
      leadSourceCounts[l.source] = (leadSourceCounts[l.source] || 0) + 1;
    });

    const revByCustomer: Record<string, number> = {};
    orders.forEach((o) => {
      const cus = state.customers.find((c) => c.id === o.customerId)?.name || o.customerId;
      revByCustomer[cus] = (revByCustomer[cus] || 0) + o.grandTotalVnd;
    });
    const topCustomers = Object.entries(revByCustomer)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([label, value]) => ({ label, value: Math.round(value / 1_000_000), color: '#D5A43C' }));

    return {
      orders,
      pos,
      lots,
      totalRevenue,
      todayRevenue,
      totalExpenses,
      grossProfit,
      purchasedKg,
      issuedKg,
      totalStockKg,
      availableStockKg,
      totalOrdersCount: orders.length,
      processingOrdersCount,
      completedOrdersCount,
      totalReceivables,
      totalPayables,
      growingAreasCount: state.growingAreas.length,
      suppliersCount: state.suppliers.length,
      pendingQcLots,
      stockAlertCount,
      buckets,
      profitByCat,
      stockByWarehouse,
      qcStats,
      avgLossRate,
      revByBranch,
      leadSourceCounts,
      topCustomers,
    };
  }, [state, timeRange, categoryFilter, customFrom, customTo]);

  if (mode === 'tasks') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Công việc & Thông báo vận hành"
          subtitle="Danh sách công việc phát sinh từ nghiệp vụ và quy tắc Automation Demo."
          actions={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={runAutomationCheck}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Chạy kiểm tra quy tắc</span>
              </button>
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] hover:bg-white dark:hover:bg-[#12231B]"
              >
                Đánh dấu đã đọc hết
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
            <h3 className="text-sm font-bold mb-4">Công việc cần xử lý ({state.tasks.length})</h3>
            <div className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
              {state.tasks.map((t) => (
                <div key={t.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold">{t.title}</div>
                    <div className="text-xs text-[#64748B] dark:text-[#94A89C] mt-0.5">
                      Phụ trách: {t.assignedTo} · Hạn: {formatDateVN(t.dueDate)} · Ưu tiên: {t.priority}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleTaskStatus(t.id)}
                    className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127] shrink-0"
                  >
                    <StatusLabel text={t.status} tone={inferStatusTone(t.status)} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
            <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#D5A43C]" />
              <span>Thông báo & Cảnh báo ({state.notifications.length})</span>
            </h3>
            <div className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
              {state.notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => markNotificationRead(n.id)}
                  className={`py-3 cursor-pointer ${!n.read ? 'font-medium' : 'opacity-75'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{n.title}</span>
                    <StatusLabel text={n.read ? 'Đã đọc' : 'Mới'} tone={n.read ? 'slate' : 'amber'} />
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#94A89C] mt-1">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const canViewProfit = hasPermission('view_profit');
  const canViewDebt = hasPermission('view_debt');

  const kpiCards: {
    label: string;
    value: string;
    sub: string;
    route: ErpRoute;
    icon: React.ReactNode;
    tone?: 'default' | 'warn' | 'gold';
  }[] = [
    { label: 'Tổng doanh thu', value: formatVND(metrics.totalRevenue), sub: `${metrics.totalOrdersCount} đơn hàng`, route: 'finance-revenue', icon: <DollarSign className="w-4 h-4" />, tone: 'gold' },
    { label: 'Doanh thu hôm nay', value: formatVND(metrics.todayRevenue), sub: 'Đơn ghi nhận trong ngày', route: 'sales-orders', icon: <TrendingUp className="w-4 h-4" /> },
    { label: 'Tổng chi phí ghi nhận', value: formatVND(metrics.totalExpenses), sub: 'Thu mua & vận hành', route: 'finance-expenses', icon: <Receipt className="w-4 h-4" /> },
    {
      label: 'Lợi nhuận gộp ước tính',
      value: canViewProfit ? formatVND(metrics.grossProfit) : 'Ẩn theo phân quyền',
      sub: canViewProfit && metrics.totalRevenue > 0 ? `Biên gộp ~${((metrics.grossProfit / metrics.totalRevenue) * 100).toFixed(1)}%` : 'Quyền hạn chế',
      route: 'finance-profit',
      icon: <TrendingUp className="w-4 h-4" />,
      tone: 'gold',
    },
    { label: 'Sản lượng thu mua', value: `${formatNumber(metrics.purchasedKg)} kg`, sub: `${metrics.pos.length} phiếu thu mua`, route: 'purchase-orders', icon: <PackageCheck className="w-4 h-4" /> },
    { label: 'Sản lượng xuất kho', value: `${formatNumber(metrics.issuedKg)} kg`, sub: 'Theo sổ xuất kho thực tế', route: 'goods-issue', icon: <Box className="w-4 h-4" /> },
    { label: 'Tổng tồn kho thực tế', value: `${formatNumber(metrics.totalStockKg)} kg`, sub: `Khả dụng: ${formatNumber(metrics.availableStockKg)} kg`, route: 'inventory-overview', icon: <WarehouseIcon className="w-4 h-4" /> },
    { label: 'Tổng số đơn hàng', value: formatNumber(metrics.totalOrdersCount), sub: 'Theo bộ lọc hiện tại', route: 'sales-orders', icon: <ShoppingCart className="w-4 h-4" /> },
    { label: 'Đơn hàng đang xử lý', value: formatNumber(metrics.processingOrdersCount), sub: 'Chờ giao / đóng gói', route: 'delivery-dispatch', icon: <Box className="w-4 h-4" /> },
    { label: 'Đơn hàng hoàn thành', value: formatNumber(metrics.completedOrdersCount), sub: 'Đã giao / hoàn tất', route: 'sales-orders', icon: <CheckCircle2 className="w-4 h-4" /> },
    {
      label: 'Công nợ phải thu (AR)',
      value: canViewDebt ? formatVND(metrics.totalReceivables) : 'Ẩn theo phân quyền',
      sub: 'Khách hàng chưa thanh toán',
      route: 'finance-ar',
      icon: <Coins className="w-4 h-4" />,
    },
    {
      label: 'Công nợ phải trả (AP)',
      value: canViewDebt ? formatVND(metrics.totalPayables) : 'Ẩn theo phân quyền',
      sub: 'Nhà cung cấp & nhà vườn',
      route: 'finance-ap',
      icon: <Coins className="w-4 h-4" />,
    },
    { label: 'Số vùng trồng', value: formatNumber(metrics.growingAreasCount), sub: 'Vùng trồng đang quản lý', route: 'growing-areas', icon: <MapPin className="w-4 h-4" /> },
    { label: 'Số nhà cung cấp', value: formatNumber(metrics.suppliersCount), sub: 'HTX & nhà vườn liên kết', route: 'suppliers', icon: <Users className="w-4 h-4" /> },
    { label: 'Số lô đang kiểm định', value: formatNumber(metrics.pendingQcLots.length), sub: 'Chờ / đang QC đầu vào', route: 'qc-inspections', icon: <ShieldCheck className="w-4 h-4" />, tone: metrics.pendingQcLots.length > 0 ? 'warn' : 'default' },
    { label: 'Số cảnh báo kho', value: formatNumber(metrics.stockAlertCount), sub: 'Dưới ngưỡng hoặc cách ly', route: 'inventory-alerts', icon: <AlertTriangle className="w-4 h-4" />, tone: metrics.stockAlertCount > 0 ? 'warn' : 'default' },
  ];

  const slowMovingLots = state.inventoryLots
    .filter((l) => {
      const days = (new Date('2026-12-16').getTime() - new Date(l.receivedDate).getTime()) / 86400000;
      return days >= 25 && l.onHandKg > 0;
    })
    .slice(0, 6);

  const exportDashboardExcel = () => {
    exportToXLSX(
      'nasani-dashboard-kpi-2027',
      'KPI_Tong_Quan',
      kpiCards.map((k) => ({ Chỉ_Tiêu: k.label, Giá_Trị: k.value, Ghi_Chú: k.sub }))
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          mode === 'command'
            ? 'Trung tâm Điều hành Vận hành (Operations Center)'
            : 'Dashboard Điều hành Doanh nghiệp Nông sản'
        }
        subtitle={`Số liệu tính trực tiếp từ giao dịch thực trong hệ thống · Doanh nghiệp: ${state.organization.name}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="text-xs px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            >
              <option value="all">Tất cả nhóm nông sản</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={timeRange}
              onChange={(e) => onTimeRangeChange(e.target.value)}
              className="text-xs px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            >
              <option value="today">Hôm nay</option>
              <option value="7d">7 ngày</option>
              <option value="30d">30 ngày</option>
              <option value="month">Tháng này</option>
              <option value="quarter">Quý này</option>
              <option value="year">Năm nay</option>
            </select>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              title="Từ ngày"
              className="text-xs px-2 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            />
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              title="Đến ngày"
              className="text-xs px-2 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            />
            <button
              type="button"
              onClick={exportDashboardExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất Excel</span>
            </button>
          </div>
        }
      />

      {/* 16 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const iconTone =
            card.tone === 'warn'
              ? 'bg-[#F59E0B]/12 text-[#B45309] dark:text-[#FBBF24]'
              : card.tone === 'gold'
              ? 'bg-[#D5A43C]/15 text-[#9A6B13] dark:text-[#F5D78E]'
              : 'bg-[#398D45]/10 text-[#164B35] dark:text-[#8BC34A]';

          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.route)}
              className="text-left p-4 rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] hover:border-[#398D45] dark:hover:border-[#D5A43C] hover:-translate-y-0.5 hover:shadow-md transition-all duration-150 group"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconTone}`}>
                    {card.icon}
                  </span>
                  <span className="text-xs font-semibold text-[#5A6B62] dark:text-[#96AA9E] truncate">
                    {card.label}
                  </span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#5A6B62] dark:text-[#96AA9E] opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1" />
              </div>
              <div
                className={`mt-3 text-lg sm:text-xl font-bold tabular-nums tracking-tight truncate ${
                  card.tone === 'warn'
                    ? 'text-[#B45309] dark:text-[#FBBF24]'
                    : card.tone === 'gold'
                    ? 'text-[#103D2C] dark:text-[#F5D78E]'
                    : 'text-[#172B21] dark:text-[#EDF4EF]'
                }`}
              >
                {card.value}
              </div>
              <div className="mt-1 text-[11px] text-[#5A6B62] dark:text-[#96AA9E] truncate">{card.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <BarComparisonChart
          title="Doanh thu & Chi phí thu mua theo kỳ (Triệu VNĐ)"
          subtitle="Tổng hợp trực tiếp từ đơn hàng và phiếu thu mua"
          primaryLabel="Doanh thu"
          secondaryLabel="Chi thu mua"
          valueFormatter={(v) => `${formatNumber(v)} tr`}
          data={Object.entries(metrics.buckets).map(([label, b]) => ({
            label,
            value: b.rev,
            secondaryValue: b.exp,
          }))}
        />

        <BarComparisonChart
          title="Sản lượng Thu mua vs Xuất kho (kg)"
          subtitle="Đối chiếu lưu lượng hàng hóa đầu vào và đầu ra"
          primaryLabel="Thu mua (kg)"
          secondaryLabel="Xuất bán (kg)"
          valueFormatter={(v) => `${formatNumber(v)} kg`}
          data={Object.entries(metrics.buckets).map(([label, b]) => ({
            label,
            value: b.inKg,
            secondaryValue: b.outKg,
          }))}
        />

        <DonutBreakdownChart
          title="Cơ cấu tồn kho theo kho (kg)"
          subtitle="Bao gồm kho nguyên liệu, sơ chế, kho lạnh, thành phẩm & cách ly"
          segments={metrics.stockByWarehouse}
          valueFormatter={(v) => `${formatNumber(v)} kg`}
        />

        <DonutBreakdownChart
          title={`Chất lượng lô hàng QC & Hao hụt TB (${metrics.avgLossRate}%)`}
          subtitle="Phân loại trạng thái kiểm định 100 lô hàng hiện hành"
          segments={[
            { label: 'Đạt chuẩn xuất kho', value: metrics.qcStats.passed, color: '#16A34A' },
            { label: 'Chờ / Đang kiểm tra', value: metrics.qcStats.pending, color: '#F59E0B' },
            { label: 'Không đạt / Cách ly', value: metrics.qcStats.failed, color: '#DC2626' },
          ]}
          valueFormatter={(v) => `${v} lô`}
        />

        <HorizontalMetricBars
          title="Lợi nhuận gộp ước tính theo nhóm nông sản (VNĐ)"
          subtitle="Tính trên đơn hàng hợp lệ trong kỳ lọc"
          items={Object.entries(metrics.profitByCat)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6)
            .map(([label, value]) => ({ label, value, color: '#398D45' }))}
          valueFormatter={(v) => formatVND(v)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <HorizontalMetricBars
            title="Top Khách hàng (Triệu VNĐ)"
            items={metrics.topCustomers}
            valueFormatter={(v) => `${formatNumber(v)} tr`}
          />
          <HorizontalMetricBars
            title="Nguồn Lead Marketing & Chi nhánh"
            items={[
              ...Object.entries(metrics.leadSourceCounts).map(([label, value]) => ({
                label: `Lead: ${label}`,
                value,
                color: '#2563EB',
              })),
              ...metrics.revByBranch.map((b) => ({
                label: b.label,
                value: b.value,
                color: '#103D2C',
              })),
            ]}
          />
        </div>
      </div>

      {/* Live Operational Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Recent Sales Orders */}
        <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] overflow-hidden shadow-[0_1px_2px_rgba(16,61,44,0.03)]">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14]">
            <h3 className="text-sm font-bold text-[#172B21] dark:text-[#EDF4EF]">Đơn hàng gần nhất</h3>
            <button
              type="button"
              onClick={() => onNavigate('sales-orders')}
              className="text-xs font-semibold text-[#398D45] dark:text-[#8BC34A] hover:underline"
            >
              Xem tất cả
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F4F8F0] dark:bg-[#0D1A14] text-[#5A6B62] dark:text-[#96AA9E] border-b border-[#E2E8E0] dark:border-[#1F392D]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Mã đơn</th>
                  <th className="px-4 py-2.5 font-semibold">Khách hàng</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Tổng tiền</th>
                  <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E0]/80 dark:divide-[#1F392D]">
                {metrics.orders.slice(0, 6).map((o) => {
                  const cus = state.customers.find((c) => c.id === o.customerId);
                  return (
                    <tr
                      key={o.id}
                      onClick={() => onNavigate('sales-orders')}
                      className="cursor-pointer hover:bg-[#F4F8F0] dark:hover:bg-[#172D22] transition-colors"
                    >
                      <td className="px-4 py-3 font-mono-num font-semibold whitespace-nowrap">{o.code}</td>
                      <td className="px-4 py-3 truncate max-w-[180px] font-medium">{cus?.name}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatVND(o.grandTotalVnd)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel text={o.status} tone={inferStatusTone(o.status)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Purchase Orders */}
        <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] overflow-hidden shadow-[0_1px_2px_rgba(16,61,44,0.03)]">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14]">
            <h3 className="text-sm font-bold text-[#172B21] dark:text-[#EDF4EF]">Phiếu thu mua mới nhất</h3>
            <button
              type="button"
              onClick={() => onNavigate('purchase-orders')}
              className="text-xs font-semibold text-[#398D45] dark:text-[#8BC34A] hover:underline"
            >
              Xem tất cả
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F4F8F0] dark:bg-[#0D1A14] text-[#5A6B62] dark:text-[#96AA9E] border-b border-[#E2E8E0] dark:border-[#1F392D]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Mã phiếu</th>
                  <th className="px-4 py-2.5 font-semibold">Nhà cung cấp</th>
                  <th className="px-4 py-2.5 font-semibold text-right">Thanh toán</th>
                  <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8E0]/80 dark:divide-[#1F392D]">
                {metrics.pos.slice(0, 6).map((po) => {
                  const sup = state.suppliers.find((s) => s.id === po.supplierId);
                  return (
                    <tr
                      key={po.id}
                      onClick={() => onNavigate('purchase-orders')}
                      className="cursor-pointer hover:bg-[#F4F8F0] dark:hover:bg-[#172D22] transition-colors"
                    >
                      <td className="px-4 py-3 font-mono-num font-semibold whitespace-nowrap">{po.code}</td>
                      <td className="px-4 py-3 truncate max-w-[180px] font-medium">{sup?.name}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatVND(po.payableTotalVnd)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel text={po.status} tone={inferStatusTone(po.status)} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* QC Pending & Slow Moving Lots */}
        <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] overflow-hidden shadow-[0_1px_2px_rgba(16,61,44,0.03)]">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14]">
            <h3 className="text-sm font-bold text-[#172B21] dark:text-[#EDF4EF]">Lô chờ kiểm tra QC & Tồn kho lâu</h3>
            <button
              type="button"
              onClick={() => onNavigate('qc-inspections')}
              className="text-xs font-semibold text-[#398D45] dark:text-[#8BC34A] hover:underline"
            >
              Xử lý QC
            </button>
          </div>
          <div className="divide-y divide-[#E2E8E0]/80 dark:divide-[#1F392D] px-5 py-1.5">
            {metrics.pendingQcLots.slice(0, 4).map((l) => {
              const p = state.products.find((x) => x.id === l.productId);
              return (
                <div key={l.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono-num font-semibold">{l.lotCode}</span>
                    <span className="text-[#5A6B62] dark:text-[#96AA9E] ml-2">{p?.nameVi}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="tabular-nums font-semibold">{formatNumber(l.onHandKg)} kg</span>
                    <StatusLabel text={l.qcStatus} tone="amber" />
                  </div>
                </div>
              );
            })}
            {slowMovingLots.slice(0, 3).map((l) => {
              const p = state.products.find((x) => x.id === l.productId);
              return (
                <div key={`slow-${l.id}`} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono-num font-semibold">{l.lotCode}</span>
                    <span className="text-[#5A6B62] dark:text-[#96AA9E] ml-2">{p?.nameVi} · Nhập {formatDateVN(l.receivedDate)}</span>
                  </div>
                  <StatusLabel text="Tồn lâu >25 ngày" tone="red" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Harvest Plans & Pending Tasks */}
        <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] overflow-hidden shadow-[0_1px_2px_rgba(16,61,44,0.03)]">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2E8E0] dark:border-[#1F392D] bg-[#F8FBF5] dark:bg-[#0D1A14]">
            <h3 className="text-sm font-bold text-[#172B21] dark:text-[#EDF4EF]">Kế hoạch thu hoạch & Công việc cần xử lý</h3>
            <button
              type="button"
              onClick={() => onNavigate('harvest-plans')}
              className="text-xs font-semibold text-[#398D45] dark:text-[#8BC34A] hover:underline"
            >
              Mùa vụ
            </button>
          </div>
          <div className="divide-y divide-[#E2E8E0]/80 dark:divide-[#1F392D] px-5 py-1.5">
            {state.harvestPlans.slice(0, 3).map((hp) => {
              const ga = state.growingAreas.find((g) => g.id === hp.growingAreaId);
              return (
                <div key={hp.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{ga?.name}</div>
                    <div className="text-[#5A6B62] dark:text-[#96AA9E] mt-0.5">
                      Dự kiến {formatDateVN(hp.plannedDate)} · {formatNumber(hp.estimatedKg)} kg
                    </div>
                  </div>
                  <StatusLabel text={hp.status} tone={inferStatusTone(hp.status)} />
                </div>
              );
            })}
            {state.tasks.slice(0, 3).map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold truncate">{t.title}</div>
                  <div className="text-[#5A6B62] dark:text-[#96AA9E] mt-0.5">
                    {t.assignedTo} · Hạn {formatDateVN(t.dueDate)}
                  </div>
                </div>
                <button type="button" onClick={() => toggleTaskStatus(t.id)} className="shrink-0">
                  <StatusLabel text={t.status} tone={inferStatusTone(t.status)} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reference Demo Lot Costing Summary */}
      {canViewProfit && state.lotCosts[0] && (
        <div className="rounded-xl bg-white dark:bg-[#11221A] border border-[#E2E8E0] dark:border-[#1F392D] p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-[0_1px_2px_rgba(16,61,44,0.03)]">
          <div>
            <div className="text-xs font-semibold text-[#398D45] dark:text-[#8BC34A]">
              Kiểm soát Giá vốn & Biên lợi nhuận gộp mẫu
            </div>
            <div className="text-sm font-bold mt-1 text-[#172B21] dark:text-[#EDF4EF] tabular-nums">
              Lô đối chiếu tiêu chuẩn:{' '}
              {(() => {
                const c = calcLotCosting(state.lotCosts[0]);
                return `Giá vốn ${formatVND(c.unitCostPerKg)}/kg · Lợi nhuận gộp ${formatVND(c.grossProfitVnd)} (${c.grossMarginPct}%) · Tồn kho còn ${formatNumber(c.remainingKg)} kg`;
              })()}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('finance-costing')}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#103D2C] dark:border-[#D5A43C] text-[#103D2C] dark:text-[#F5D78E] hover:bg-[#103D2C] hover:text-white dark:hover:bg-[#D5A43C] dark:hover:text-[#103D2C] transition-colors shrink-0"
          >
            Mở bảng tính giá vốn
          </button>
        </div>
      )}
    </div>
  );
};
