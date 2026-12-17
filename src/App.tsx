import React, { useEffect, useMemo, useState } from 'react';
import { Bot } from 'lucide-react';
import { ErpProvider, useErp } from './context/ErpContext';
import { ErpLayout, ErpRoute } from './layouts/ErpLayout';
import { ToastContainer } from './components/ui';
import { DashboardView } from './modules/dashboard/DashboardView';
import { FarmsModule } from './modules/farms/FarmsModule';
import { ProcurementModule } from './modules/procurement/ProcurementModule';
import { InventoryModule } from './modules/inventory/InventoryModule';
import { QualityModule } from './modules/quality/QualityModule';
import { ProductionModule } from './modules/production/ProductionModule';
import { TraceabilityModule } from './modules/traceability/TraceabilityModule';
import { SalesModule } from './modules/sales/SalesModule';
import { CrmModule } from './modules/crm/CrmModule';
import { LogisticsModule } from './modules/logistics/LogisticsModule';
import { ExportModule } from './modules/export/ExportModule';
import { FinanceModule } from './modules/finance/FinanceModule';
import { ReportsModule } from './modules/reports/ReportsModule';
import { FarmerPortal } from './modules/portals/FarmerPortal';
import { CustomerPortal } from './modules/portals/CustomerPortal';
import { PublicWebsite } from './modules/website/PublicWebsite';
import { AiAssistantView, AiFloatingDrawer, AutomationCenterView } from './modules/ai/AiModule';
import { DemoRoleLoginModal, SettingsModule } from './modules/settings/SettingsModule';
import { SolutionCenter } from './modules/settings/SolutionCenter';
import { AiSolutionConsultant } from './modules/settings/AiSolutionConsultant';

function parseTraceHash(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const h = window.location.hash;
  if (h.startsWith('#/trace/')) {
    return decodeURIComponent(h.replace('#/trace/', '').trim());
  }
  return undefined;
}

const ErpShell: React.FC = () => {
  const { state, activeUser } = useErp();
  const initialHashTrace = parseTraceHash();

  const [route, setRoute] = useState<ErpRoute>(initialHashTrace ? 'traceability' : 'dashboard');
  const [traceCode, setTraceCode] = useState<string | undefined>(initialHashTrace);
  const [globalSearch, setGlobalSearch] = useState('');
  const [timeRange, setTimeRange] = useState('month');
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [roleModalOpen, setRoleModalOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      const code = parseTraceHash();
      if (code) {
        setTraceCode(code);
        setRoute('traceability');
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: { label: string; sub: string; target: ErpRoute; trace?: string }[] = [];

    state.inventoryLots.forEach((l) => {
      if (l.lotCode.toLowerCase().includes(q) || l.traceCode.toLowerCase().includes(q)) {
        results.push({
          label: `Lô ${l.lotCode} · ${l.traceCode}`,
          sub: `Truy xuất QR / Tồn ${l.onHandKg} kg`,
          target: 'traceability',
          trace: l.traceCode,
        });
      }
    });

    state.purchaseOrders.forEach((p) => {
      if (p.code.toLowerCase().includes(q)) {
        results.push({
          label: `Phiếu thu mua ${p.code}`,
          sub: `${p.status} · ${p.picName}`,
          target: 'purchase-orders',
        });
      }
    });

    state.salesOrders.forEach((o) => {
      if (o.code.toLowerCase().includes(q)) {
        results.push({
          label: `Đơn hàng ${o.code}`,
          sub: `${o.status} · Kênh ${o.channel}`,
          target: 'sales-orders',
        });
      }
    });

    state.products.forEach((pr) => {
      if (pr.nameVi.toLowerCase().includes(q) || pr.sku.toLowerCase().includes(q)) {
        results.push({
          label: `${pr.nameVi} (${pr.sku})`,
          sub: `${pr.category} · ${pr.grade}`,
          target: 'products',
        });
      }
    });

    state.customers.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.companyName.toLowerCase().includes(q)) {
        results.push({
          label: c.name,
          sub: `${c.group} · ${c.country}`,
          target: 'customers',
        });
      }
    });

    state.growingAreas.forEach((g) => {
      if (g.name.toLowerCase().includes(q) || g.internalCode.toLowerCase().includes(q)) {
        results.push({
          label: `${g.name} (${g.internalCode})`,
          sub: `${g.cropType} · ${g.province}`,
          target: 'growing-areas',
        });
      }
    });

    return results.slice(0, 8);
  }, [globalSearch, state]);

  const handleOpenTrace = (code: string) => {
    setTraceCode(code);
    setRoute('traceability');
  };

  if (route === 'public-website') {
    return (
      <>
        <PublicWebsite
          onReturnToErp={() => setRoute('dashboard')}
          onTraceCode={(code) => handleOpenTrace(code)}
        />
        <ToastContainer />
      </>
    );
  }

  const renderRoute = () => {
    switch (route) {
      case 'dashboard':
        return (
          <DashboardView
            mode="dashboard"
            timeRange={timeRange}
            onTimeRangeChange={setTimeRange}
            onNavigate={setRoute}
          />
        );
      case 'command-center':
        return (
          <DashboardView
            mode="command"
            timeRange={timeRange}
            onTimeRangeChange={setTimeRange}
            onNavigate={setRoute}
          />
        );
      case 'tasks-notifications':
        return (
          <DashboardView
            mode="tasks"
            timeRange={timeRange}
            onTimeRangeChange={setTimeRange}
            onNavigate={setRoute}
          />
        );
      case 'solution-center':
        return <SolutionCenter onNavigate={setRoute} />;
      case 'ai-solution-consultant':
        return <AiSolutionConsultant />;

      // Group 2: Agriculture
      case 'growing-areas':
      case 'seasons':
      case 'cultivation-logs':
      case 'harvest-plans':
        return <FarmsModule subView={route} />;
      case 'farmers-portal':
        return <FarmerPortal />;

      // Group 3: Procurement
      case 'suppliers':
      case 'purchase-orders':
      case 'weighing-station':
      case 'price-lists':
      case 'purchase-contracts':
        return <ProcurementModule subView={route} />;

      // Group 4: WMS & QC
      case 'inventory-overview':
      case 'goods-receipt':
      case 'goods-issue':
      case 'warehouse-transfer':
      case 'stock-count':
      case 'cold-storage':
      case 'lot-management':
      case 'inventory-alerts':
        return <InventoryModule subView={route} />;
      case 'qc-inspections':
        return <QualityModule />;

      // Group 5: Production & QR
      case 'processing-orders':
      case 'production-management':
      case 'grading':
      case 'packaging':
      case 'loss-management':
        return <ProductionModule subView={route} />;
      case 'traceability':
        return <TraceabilityModule key={traceCode || 'default'} initialCode={traceCode} />;

      // Group 6: Sales & CRM
      case 'products':
      case 'quotations':
      case 'sales-orders':
      case 'customers':
        return <SalesModule subView={route} />;
      case 'customer-portal':
        return <CustomerPortal onOpenTrace={handleOpenTrace} />;
      case 'crm-pipeline':
      case 'marketing':
        return <CrmModule subView={route} />;

      // Group 7: Logistics & Export
      case 'delivery-dispatch':
      case 'vehicles':
      case 'drivers':
        return <LogisticsModule subView={route} />;
      case 'export-contracts':
      case 'export-docs':
      case 'containers':
        return <ExportModule subView={route} />;

      // Group 8: Finance & Reports
      case 'finance-revenue':
      case 'finance-expenses':
      case 'finance-costing':
      case 'finance-ar':
      case 'finance-ap':
      case 'finance-profit':
        return <FinanceModule subView={route} />;
      case 'reports-center':
        return <ReportsModule />;

      // Group 9: AI & System
      case 'ai-assistant':
      case 'ai-analytics':
        return <AiAssistantView subView={route} />;
      case 'automation-center':
        return <AutomationCenterView />;
      case 'hr-users':
      case 'rbac-permissions':
      case 'system-settings':
      case 'audit-logs':
      case 'backup-restore':
        return (
          <SettingsModule
            subView={route}
            onOpenRoleModal={() => setRoleModalOpen(true)}
          />
        );
      default:
        return (
          <DashboardView
            mode="dashboard"
            timeRange={timeRange}
            onTimeRangeChange={setTimeRange}
            onNavigate={setRoute}
          />
        );
    }
  };

  return (
    <>
      <ErpLayout
        activeRoute={route}
        onNavigate={setRoute}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
        timeRange={timeRange}
        onTimeRangeChange={setTimeRange}
        onOpenAiDrawer={() => setAiDrawerOpen(true)}
        onOpenRoleModal={() => setRoleModalOpen(true)}
      >
        {/* Global Search Quick Jump Bar */}
        {searchResults.length > 0 && (
          <div className="mb-5 p-4 rounded-xl bg-white dark:bg-[#11221A] border border-[#398D45] dark:border-[#D5A43C] shadow-lg animate-ui-in no-print">
            <div className="flex items-center justify-between mb-2.5 text-xs font-bold text-[#103D2C] dark:text-[#F5D78E]">
              <span>Kết quả tìm kiếm nhanh cho &quot;{globalSearch}&quot; ({searchResults.length})</span>
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                className="text-[#5A6B62] dark:text-[#96AA9E] hover:text-[#172B21] dark:hover:text-white hover:underline"
              >
                Đóng tìm kiếm
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.label}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (res.trace) setTraceCode(res.trace);
                    setRoute(res.target);
                    setGlobalSearch('');
                  }}
                  className="text-left p-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F392D] hover:border-[#398D45] hover:bg-[#F4F8F0] dark:hover:bg-[#172E23] transition-colors"
                >
                  <div className="text-xs font-semibold truncate">{res.label}</div>
                  <div className="text-[11px] text-[#5A6B62] dark:text-[#96AA9E] truncate mt-0.5">{res.sub}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Portal Hint Banner when logged in as Farmer or Customer Demo */}
        {(activeUser.role === 'farmer' || activeUser.role === 'customer_dealer') &&
          route !== 'farmers-portal' &&
          route !== 'customer-portal' && (
            <div className="mb-5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
              <span>
                Bạn đang đăng nhập Demo với vai trò <strong>{activeUser.roleLabel}</strong>. Có thể chuyển nhanh về cổng chuyên biệt hoặc đổi lại vai trò quản trị.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setRoute(activeUser.role === 'farmer' ? 'farmers-portal' : 'customer-portal')
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#103D2C] text-white font-semibold"
                >
                  Mở Cổng của tôi
                </button>
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg border border-amber-400 font-semibold"
                >
                  Đổi vai trò
                </button>
              </div>
            </div>
          )}

        {renderRoute()}
      </ErpLayout>

      {/* Floating Bottom-Right Agri AI Quick Launch */}
      <button
        type="button"
        onClick={() => setAiDrawerOpen(true)}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#103D2C] text-white border border-[#D5A43C]/80 shadow-lg hover:bg-[#164B35] hover:-translate-y-0.5 transition-all duration-150 no-print"
        aria-label="Mở trợ lý NASANI Agri AI"
      >
        <Bot className="w-4 h-4 text-[#F5D78E]" />
        <span className="text-xs font-bold whitespace-nowrap">Agri AI</span>
      </button>

      <AiFloatingDrawer open={aiDrawerOpen} onClose={() => setAiDrawerOpen(false)} />

      <DemoRoleLoginModal
        open={roleModalOpen}
        onClose={() => setRoleModalOpen(false)}
        onRoleSelected={(role) => {
          if (role === 'farmer') setRoute('farmers-portal');
          else if (role === 'customer_dealer') setRoute('customer-portal');
        }}
      />

      <ToastContainer />
    </>
  );
};

export default function App() {
  return (
    <ErpProvider>
      <ErpShell />
    </ErpProvider>
  );
}
