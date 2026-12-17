import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PageHeader } from '../../components/ui';
import { calcAvailableStock, calcLotCosting, formatDateVN, formatNumber, formatUSD, formatVND } from '../../utils/formulas';
import { exportToCSV, exportToXLSX } from '../../utils/exportUtils';
import { BarComparisonChart } from '../../components/Charts';

const REPORT_TYPES = [
  { id: 'rev', name: '1. Báo cáo doanh thu' },
  { id: 'proc', name: '2. Báo cáo thu mua' },
  { id: 'inv', name: '3. Báo cáo tồn kho' },
  { id: 'mov', name: '4. Báo cáo nhập xuất tồn' },
  { id: 'lot', name: '5. Báo cáo lô hàng' },
  { id: 'qc', name: '6. Báo cáo chất lượng QC' },
  { id: 'loss', name: '7. Báo cáo hao hụt sơ chế' },
  { id: 'season', name: '8. Báo cáo mùa vụ' },
  { id: 'sup', name: '9. Báo cáo nhà cung cấp' },
  { id: 'cus', name: '10. Báo cáo khách hàng' },
  { id: 'ord', name: '11. Báo cáo đơn hàng' },
  { id: 'shp', name: '12. Báo cáo vận chuyển' },
  { id: 'exp', name: '13. Báo cáo xuất khẩu' },
  { id: 'debt', name: '14. Báo cáo công nợ AR/AP' },
  { id: 'cost', name: '15. Báo cáo giá vốn' },
  { id: 'profit', name: '16. Báo cáo lợi nhuận' },
  { id: 'mkt', name: '17. Báo cáo Marketing & Lead' },
  { id: 'staff', name: '18. Báo cáo hiệu quả nhân viên' },
];

export const ReportsModule: React.FC = () => {
  const { state } = useErp();
  const [reportId, setReportId] = useState('rev');
  const [branchFilter, setBranchFilter] = useState('all');

  const reportData = useMemo(() => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let chartPoints: { label: string; value: number }[] = [];

    switch (reportId) {
      case 'rev':
      case 'ord': {
        headers = ['Mã đơn', 'Ngày', 'Khách hàng', 'Chi nhánh', 'Tổng tiền (VNĐ)', 'Đã thu', 'Còn nợ', 'Trạng thái'];
        const list = state.salesOrders.filter((o) => branchFilter === 'all' || o.branchId === branchFilter);
        rows = list.map((o) => [
          o.code,
          formatDateVN(o.orderDate),
          state.customers.find((c) => c.id === o.customerId)?.name || '',
          state.branches.find((b) => b.id === o.branchId)?.name || '',
          o.grandTotalVnd,
          o.paidAmountVnd,
          o.debtAmountVnd,
          o.status,
        ]);
        chartPoints = list.slice(0, 8).map((o) => ({ label: o.code.slice(-4), value: Math.round(o.grandTotalVnd / 1_000_000) }));
        break;
      }
      case 'proc': {
        headers = ['Mã phiếu', 'Ngày', 'Nhà cung cấp', 'KL Tịnh (kg)', 'Phải trả (VNĐ)', 'Đã trả', 'Trạng thái'];
        rows = state.purchaseOrders.map((p) => [
          p.code,
          formatDateVN(p.dateTime),
          state.suppliers.find((s) => s.id === p.supplierId)?.name || '',
          p.items.reduce((s, i) => s + i.netKg, 0),
          p.payableTotalVnd,
          p.paidAmountVnd,
          p.status,
        ]);
        chartPoints = state.purchaseOrders.slice(0, 8).map((p) => ({ label: p.code.slice(-4), value: Math.round(p.payableTotalVnd / 1_000_000) }));
        break;
      }
      case 'inv':
      case 'lot': {
        headers = ['Mã lô', 'Mã QR', 'Sản phẩm', 'Kho', 'Tồn thực (kg)', 'Khả dụng (kg)', 'QC'];
        rows = state.inventoryLots.map((l) => [
          l.lotCode,
          l.traceCode,
          state.products.find((p) => p.id === l.productId)?.nameVi || '',
          state.warehouses.find((w) => w.id === l.warehouseId)?.name || '',
          l.onHandKg,
          calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled),
          l.qcStatus,
        ]);
        chartPoints = state.warehouses.map((w) => ({
          label: w.code,
          value: Math.round(state.inventoryLots.filter((l) => l.warehouseId === w.id).reduce((s, l) => s + l.onHandKg, 0)),
        }));
        break;
      }
      case 'mov': {
        headers = ['Chứng từ', 'Loại biến động', 'Sản phẩm', 'Biến động (kg)', 'Tồn sau (kg)', 'Người thực hiện'];
        rows = state.inventoryMovements.map((m) => [
          m.docCode,
          m.type,
          state.products.find((p) => p.id === m.productId)?.nameVi || '',
          m.quantityDeltaKg,
          m.balanceAfterKg,
          m.performedBy,
        ]);
        chartPoints = state.inventoryMovements.slice(0, 8).map((m) => ({ label: m.docCode.slice(-4), value: Math.abs(m.quantityDeltaKg) }));
        break;
      }
      case 'qc': {
        headers = ['Mã QC', 'Lô', 'Sản phẩm', 'Tỷ lệ lỗi (%)', 'Tỷ lệ hỏng (%)', 'Kết quả', 'Người duyệt'];
        rows = state.qualityInspections.map((q) => [
          q.code,
          state.inventoryLots.find((l) => l.id === q.lotId)?.lotCode || '',
          state.products.find((p) => p.id === q.productId)?.nameVi || '',
          q.defectRatePct,
          q.spoilageRatePct,
          q.result,
          q.approvedBy || 'Chờ duyệt',
        ]);
        chartPoints = [
          { label: 'Đạt', value: state.qualityInspections.filter((q) => q.result === 'Đạt').length },
          { label: 'Chờ', value: state.qualityInspections.filter((q) => q.result === 'Chờ kiểm tra').length },
          { label: 'Không đạt', value: state.qualityInspections.filter((q) => q.result === 'Không đạt').length },
        ];
        break;
      }
      case 'loss': {
        headers = ['Mã lệnh', 'Ngày', 'Đầu vào (kg)', 'Thành phẩm (kg)', 'Hao hụt (kg)', 'Tỷ lệ hao hụt (%)', 'Hiệu suất (%)'];
        rows = state.productionOrders.map((p) => [p.code, formatDateVN(p.date), p.totalInputKg, p.outputKg, p.lossKg, p.lossRatePct, p.yieldPct]);
        chartPoints = state.productionOrders.slice(0, 8).map((p) => ({ label: p.code.slice(-4), value: p.lossRatePct }));
        break;
      }
      case 'season': {
        headers = ['Mã mùa vụ', 'Tên mùa vụ', 'Cây trồng', 'Diện tích (ha)', 'Dự kiến (kg)', 'Thực tế (kg)', 'Trạng thái'];
        rows = state.seasons.map((s) => [s.code, s.name, s.cropType, s.areaHa, s.expectedYieldKg, s.actualYieldKg, s.status]);
        chartPoints = state.seasons.slice(0, 8).map((s) => ({ label: s.code.slice(-2), value: s.expectedYieldKg }));
        break;
      }
      case 'sup': {
        headers = ['Mã NCC', 'Nhà cung cấp', 'Nhóm', 'Tỉnh', 'Đã cung ứng (kg)', 'Công nợ phải trả (VNĐ)'];
        rows = state.suppliers.map((s) => [s.code, s.name, s.group, s.province, s.totalSuppliedKg, s.currentPayableVnd]);
        chartPoints = state.suppliers.slice(0, 8).map((s) => ({ label: s.code, value: s.totalSuppliedKg }));
        break;
      }
      case 'cus': {
        headers = ['Mã KH', 'Khách hàng', 'Nhóm', 'Quốc gia', 'Sản lượng DK (kg)', 'Công nợ phải thu (VNĐ)'];
        rows = state.customers.map((c) => [c.code, c.name, c.group, c.country, c.expectedVolumeKg, c.currentReceivableVnd]);
        chartPoints = state.customers.slice(0, 8).map((c) => ({ label: c.code, value: c.expectedVolumeKg }));
        break;
      }
      case 'shp': {
        headers = ['Mã chuyến', 'Đơn hàng', 'Điểm giao', 'Khối lượng (kg)', 'Cước (VNĐ)', 'Trạng thái'];
        rows = state.shipments.map((s) => [s.code, s.salesOrderId, s.deliveryLocation, s.weightKg, s.shippingCostVnd, s.status]);
        chartPoints = state.shipments.slice(0, 8).map((s) => ({ label: s.code.slice(-4), value: s.weightKg }));
        break;
      }
      case 'exp': {
        headers = ['Mã XK', 'Thị trường', 'Sản phẩm', 'Sản lượng (kg)', 'Giá trị (USD)', 'Incoterms', 'Trạng thái'];
        rows = state.exportContracts.map((e) => [
          e.code,
          e.destinationCountry,
          state.products.find((p) => p.id === e.productId)?.nameVi || '',
          e.quantityKg,
          e.totalValueUsd,
          e.incoterms,
          e.status,
        ]);
        chartPoints = state.exportContracts.map((e) => ({ label: e.code.slice(-4), value: Math.round(e.totalValueUsd) }));
        break;
      }
      case 'debt': {
        headers = ['Loại', 'Đối tượng', 'Số tiền còn nợ (VNĐ)'];
        rows = [
          ...state.customers.filter((c) => c.currentReceivableVnd > 0).map((c) => ['Phải thu (AR)', c.name, c.currentReceivableVnd]),
          ...state.suppliers.filter((s) => s.currentPayableVnd > 0).map((s) => ['Phải trả (AP)', s.name, s.currentPayableVnd]),
        ];
        chartPoints = [
          { label: 'Phải thu AR', value: Math.round(state.customers.reduce((s, c) => s + c.currentReceivableVnd, 0) / 1_000_000) },
          { label: 'Phải trả AP', value: Math.round(state.suppliers.reduce((s, x) => s + x.currentPayableVnd, 0) / 1_000_000) },
        ];
        break;
      }
      case 'cost':
      case 'profit': {
        headers = ['Lô hàng', 'Tổng chi phí lô', 'Giá vốn/kg', 'Đã bán (kg)', 'Doanh thu thuần', 'Lợi nhuận gộp', 'Biên (%)'];
        rows = state.lotCosts.map((lc) => {
          const r = calcLotCosting(lc);
          const lot = state.inventoryLots.find((l) => l.id === lc.lotId);
          return [lot?.lotCode || lc.lotId, r.totalBatchCostVnd, r.unitCostPerKg, lc.soldKg, r.netRevenueVnd, r.grossProfitVnd, r.grossMarginPct];
        });
        chartPoints = state.lotCosts.slice(0, 8).map((lc, i) => ({
          label: `Lô ${i + 1}`,
          value: Math.round(calcLotCosting(lc).grossProfitVnd / 1_000_000),
        }));
        break;
      }
      case 'mkt': {
        headers = ['Mã Lead', 'Khách hàng', 'Nguồn', 'Nhu cầu', 'Sản lượng DK', 'Giai đoạn'];
        rows = state.crmLeads.map((l) => [l.code, l.name, l.source, l.productInterest, l.estimatedVolumeKg, l.stage]);
        chartPoints = state.crmLeads.slice(0, 6).map((l) => ({ label: l.source, value: l.estimatedVolumeKg }));
        break;
      }
      default: {
        headers = ['Nhân sự', 'Vai trò', 'Phòng ban', 'Trạng thái'];
        rows = state.users.map((u) => [u.fullName, u.roleLabel, u.department, u.status]);
        chartPoints = [{ label: 'Nhân sự Demo', value: state.users.length }];
      }
    }

    return { headers, rows, chartPoints };
  }, [reportId, branchFilter, state]);

  const activeTitle = REPORT_TYPES.find((r) => r.id === reportId)?.name || 'Báo cáo';

  const handleExportCsv = () => {
    exportToCSV(`nasani-bao-cao-${reportId}`, reportData.headers, reportData.rows);
  };

  const handleExportXlsx = () => {
    const records = reportData.rows.map((row) => {
      const obj: Record<string, string | number> = {};
      reportData.headers.forEach((h, i) => {
        obj[h] = row[i] ?? '';
      });
      return obj;
    });
    exportToXLSX(`nasani-bao-cao-${reportId}`, activeTitle, records);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Trung tâm Báo cáo Quản trị (18 Báo cáo Chuyên sâu)"
        subtitle="Số liệu xuất CSV / Excel (.xlsx) phản ánh chính xác dữ liệu và bộ lọc hiện tại."
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="text-xs px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            >
              <option value="all">Tất cả chi nhánh</option>
              {state.branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]">
              <Download className="w-3.5 h-3.5" />
              <span>Xuất CSV</span>
            </button>
            <button type="button" onClick={handleExportXlsx} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Xuất Excel (.xlsx)</span>
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]">
              <Printer className="w-3.5 h-3.5" />
              <span>In / PDF</span>
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Report Selector Sidebar */}
        <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-2.5 space-y-1 no-print">
          {REPORT_TYPES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setReportId(r.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                reportId === r.id ? 'bg-[#103D2C] text-white font-semibold' : 'hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127]'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        {/* Report Viewer */}
        <div className="lg:col-span-3 space-y-5">
          <BarComparisonChart
            title={`Biểu đồ: ${activeTitle}`}
            data={reportData.chartPoints}
            primaryLabel="Giá trị"
            height={190}
          />

          <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8E0] dark:border-[#1F382C] flex justify-between items-center">
              <h3 className="text-sm font-bold">{activeTitle}</h3>
              <span className="text-xs text-[#64748B] tabular-nums">{reportData.rows.length} dòng dữ liệu</span>
            </div>
            <div className="overflow-x-auto max-h-[460px]">
              <table className="w-full text-xs text-left">
                <thead className="sticky top-0 bg-[#F4F8F0] dark:bg-[#0E1C15] text-[#64748B]">
                  <tr>
                    {reportData.headers.map((h) => (
                      <th key={h} className="px-4 py-2.5 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
                  {reportData.rows.slice(0, 40).map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F4F8F0]/50 dark:hover:bg-[#172E23]">
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-4 py-2 tabular-nums whitespace-nowrap">
                          {typeof cell === 'number' && cell > 50000 && reportId !== 'inv' && reportId !== 'lot'
                            ? formatVND(cell)
                            : typeof cell === 'number'
                            ? formatNumber(cell, 2)
                            : cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
