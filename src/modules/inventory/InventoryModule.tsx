import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ClipboardCheck,
  Download,
  PackageCheck,
  PackageMinus,
  ThermometerSnowflake,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { InventoryLot } from '../../types/erp';
import {
  DataTable,
  Modal,
  PageHeader,
  StatusLabel,
  TableColumn,
  inferStatusTone,
} from '../../components/ui';
import { calcAvailableStock, formatDateTimeVN, formatDateVN, formatNumber } from '../../utils/formulas';
import { exportToXLSX } from '../../utils/exportUtils';
import { GENERATED_IMAGES } from '../../data/demoSeed';

export const InventoryModule: React.FC<{
  subView:
    | 'inventory-overview'
    | 'goods-receipt'
    | 'goods-issue'
    | 'warehouse-transfer'
    | 'stock-count'
    | 'cold-storage'
    | 'lot-management'
    | 'inventory-alerts';
}> = ({ subView }) => {
  const {
    state,
    receivePurchaseOrderToWarehouse,
    transferInventoryLot,
    recordManualGoodsIssue,
    recordStockCount,
  } = useErp();

  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [issueForm, setIssueForm] = useState({
    lotId: state.inventoryLots.find((l) => l.qcStatus === 'Đạt')?.id || state.inventoryLots[0]?.id || '',
    quantityKg: 100,
    reason: 'Xuất bán lẻ / Xuất mẫu kiểm tra',
  });

  const [transferForm, setTransferForm] = useState({
    lotId: state.inventoryLots[0]?.id || '',
    toWarehouseId: state.warehouses[2]?.id || '',
    quantityKg: 200,
    notes: 'Chuyển sang kho lạnh bảo quản',
  });

  const [countForm, setCountForm] = useState({
    lotId: state.inventoryLots[0]?.id || '',
    actualKg: state.inventoryLots[0]?.onHandKg || 0,
    notes: 'Kiểm kê định kỳ cuối ngày',
  });

  const [openTransferModal, setOpenTransferModal] = useState(false);

  const filteredLots = useMemo(
    () =>
      state.inventoryLots.filter((l) => {
        if (state.activeWarehouseId !== 'all' && l.warehouseId !== state.activeWarehouseId) return false;
        if (warehouseFilter !== 'all' && l.warehouseId !== warehouseFilter) return false;
        return true;
      }),
    [state.inventoryLots, state.activeWarehouseId, warehouseFilter]
  );

  const lotCols: TableColumn<InventoryLot>[] = [
    {
      key: 'lotCode',
      label: 'Mã lô & Truy xuất',
      sortValue: (l) => l.lotCode,
      render: (l) => (
        <div>
          <div className="font-mono text-xs font-bold">{l.lotCode}</div>
          <div className="text-[11px] font-mono text-[#64748B]">{l.traceCode}</div>
        </div>
      ),
    },
    {
      key: 'product',
      label: 'Sản phẩm & Kho',
      render: (l) => {
        const prd = state.products.find((p) => p.id === l.productId);
        const wh = state.warehouses.find((w) => w.id === l.warehouseId);
        return (
          <div>
            <div className="font-semibold text-sm">{prd?.nameVi}</div>
            <div className="text-xs text-[#64748B]">{wh?.name} · {l.rackLocation}</div>
          </div>
        );
      },
    },
    {
      key: 'dates',
      label: 'Ngày nhập / HSD',
      render: (l) => (
        <div className="text-xs tabular-nums">
          <div>Nhập: {formatDateVN(l.receivedDate)}</div>
          {l.expiryDate && <div className="text-[#64748B]">HSD: {formatDateVN(l.expiryDate)}</div>}
        </div>
      ),
    },
    {
      key: 'onHand',
      label: 'Tồn thực tế',
      align: 'right',
      sortValue: (l) => l.onHandKg,
      render: (l) => <span className="font-semibold tabular-nums">{formatNumber(l.onHandKg)} kg</span>,
    },
    {
      key: 'reserved',
      label: 'Đã giữ đơn',
      align: 'right',
      render: (l) => <span className="tabular-nums text-xs text-[#64748B]">{formatNumber(l.reservedKg)} kg</span>,
    },
    {
      key: 'avail',
      label: 'Khả dụng xuất',
      align: 'right',
      sortValue: (l) => calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled),
      render: (l) => {
        const av = calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled);
        return (
          <span className={`font-bold tabular-nums ${av > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
            {formatNumber(av)} kg
          </span>
        );
      },
    },
    {
      key: 'qc',
      label: 'Trạng thái QC',
      sortValue: (l) => l.qcStatus,
      render: (l) => (
        <StatusLabel
          text={l.recalled ? 'Thu hồi / Khóa' : l.qcStatus}
          tone={l.recalled ? 'red' : inferStatusTone(l.qcStatus)}
        />
      ),
    },
  ];

  if (subView === 'goods-receipt') {
    const readyPos = state.purchaseOrders.filter((p) => !p.inventoryPosted && p.status !== 'Đã hủy');
    const receiptMovements = state.inventoryMovements.filter(
      (m) => m.type === 'Nhập kho thu mua' || m.type === 'Nhập kho thành phẩm'
    );
    return (
      <div className="space-y-6">
        <PageHeader
          title="Nhập kho Nông sản (Goods Receipt)"
          subtitle="Phiếu thu mua đã xác nhận chỉ ghi nhận tồn kho một lần thông qua chứng từ nhập kho."
        />

        <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
          <h3 className="text-sm font-bold mb-3">Phiếu thu mua chờ nhập kho ({readyPos.length})</h3>
          {readyPos.length === 0 ? (
            <p className="text-xs text-[#64748B]">Tất cả phiếu thu mua đã xác nhận đều đã nhập kho.</p>
          ) : (
            <div className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
              {readyPos.map((po) => {
                const sup = state.suppliers.find((s) => s.id === po.supplierId);
                const netKg = po.items.reduce((s, it) => s + it.netKg, 0);
                return (
                  <div key={po.id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="text-xs">
                      <div className="font-mono font-bold text-sm">{po.code}</div>
                      <div className="text-[#64748B]">{sup?.name} · {formatNumber(netKg)} kg · {po.status}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => receivePurchaseOrderToWarehouse(po.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
                    >
                      <PackageCheck className="w-4 h-4" />
                      <span>Xác nhận Nhập kho</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DataTable
          data={receiptMovements}
          searchFilter={(m, q) => m.docCode.toLowerCase().includes(q) || m.notes.toLowerCase().includes(q)}
          columns={[
            { key: 'doc', label: 'Mã chứng từ', render: (m) => <span className="font-mono font-semibold text-xs">{m.docCode}</span> },
            { key: 'type', label: 'Loại nhập', render: (m) => <span className="text-xs">{m.type}</span> },
            { key: 'prd', label: 'Sản phẩm', render: (m) => <span>{state.products.find((p) => p.id === m.productId)?.nameVi}</span> },
            { key: 'wh', label: 'Kho nhập', render: (m) => <span className="text-xs">{state.warehouses.find((w) => w.id === m.warehouseId)?.name}</span> },
            { key: 'qty', label: 'Số lượng nhập', align: 'right', render: (m) => <span className="font-bold text-[#16A34A] tabular-nums">+{formatNumber(m.quantityDeltaKg)} kg</span> },
            { key: 'time', label: 'Thời điểm', render: (m) => <span className="text-xs tabular-nums">{formatDateTimeVN(m.createdAt)}</span> },
          ]}
        />
      </div>
    );
  }

  if (subView === 'goods-issue') {
    const selectedLot = state.inventoryLots.find((l) => l.id === issueForm.lotId);
    const avail = selectedLot
      ? calcAvailableStock(selectedLot.onHandKg, selectedLot.reservedKg, selectedLot.quarantinedKg, selectedLot.qcStatus, selectedLot.recalled)
      : 0;
    const issueMovs = state.inventoryMovements.filter((m) => m.quantityDeltaKg < 0);

    return (
      <div className="space-y-6">
        <PageHeader
          title="Xuất kho Nông sản (Goods Issue)"
          subtitle="Hệ thống kiểm soát chặt chẽ: Từ chối xuất kho thường nếu lô chưa đạt QC, bị cách ly hoặc xuất vượt tồn khả dụng."
        />

        <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
          <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
            <PackageMinus className="w-4 h-4 text-[#103D2C] dark:text-[#8BC34A]" />
            <span>Tạo phiếu xuất kho trực tiếp</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="font-semibold block mb-1">Chọn lô hàng (bao gồm cả lô chưa đạt QC để kiểm thử)</label>
              <select
                value={issueForm.lotId}
                onChange={(e) => setIssueForm({ ...issueForm, lotId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
              >
                {state.inventoryLots.map((l) => {
                  const p = state.products.find((x) => x.id === l.productId);
                  return (
                    <option key={l.id} value={l.id}>
                      {l.lotCode} · {p?.nameVi} · Thực: {l.onHandKg}kg · QC: {l.qcStatus}
                    </option>
                  );
                })}
              </select>
              {selectedLot && (
                <div className="mt-1 text-[11px] text-[#64748B]">
                  Trạng thái QC: <strong>{selectedLot.qcStatus}</strong> · Tồn khả dụng: <strong className="tabular-nums">{formatNumber(avail)} kg</strong>
                </div>
              )}
            </div>
            <div>
              <label className="font-semibold block mb-1">Số lượng xuất (kg)</label>
              <input
                type="number"
                min={1}
                value={issueForm.quantityKg}
                onChange={(e) => setIssueForm({ ...issueForm, quantityKg: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => recordManualGoodsIssue(issueForm)}
                className="w-full px-4 py-2 rounded-lg bg-[#103D2C] text-white font-semibold hover:bg-[#164B35]"
              >
                Xác nhận Xuất kho
              </button>
            </div>
          </div>
        </div>

        <DataTable
          data={issueMovs}
          searchFilter={(m, q) => m.docCode.toLowerCase().includes(q) || m.notes.toLowerCase().includes(q)}
          columns={[
            { key: 'doc', label: 'Mã phiếu xuất', render: (m) => <span className="font-mono font-semibold text-xs">{m.docCode}</span> },
            { key: 'type', label: 'Nghiệp vụ', render: (m) => <span className="text-xs">{m.type}</span> },
            { key: 'prd', label: 'Sản phẩm', render: (m) => <span>{state.products.find((p) => p.id === m.productId)?.nameVi}</span> },
            { key: 'qty', label: 'Số lượng xuất', align: 'right', render: (m) => <span className="font-bold text-[#DC2626] tabular-nums">{formatNumber(m.quantityDeltaKg)} kg</span> },
            { key: 'bal', label: 'Tồn sau xuất', align: 'right', render: (m) => <span className="tabular-nums text-xs">{formatNumber(m.balanceAfterKg)} kg</span> },
            { key: 'note', label: 'Ghi chú', render: (m) => <span className="text-xs text-[#64748B]">{m.notes}</span> },
          ]}
        />
      </div>
    );
  }

  if (subView === 'warehouse-transfer') {
    const transferMovs = state.inventoryMovements.filter(
      (m) => m.type === 'Chuyển kho xuất' || m.type === 'Chuyển kho nhập'
    );
    return (
      <div className="space-y-6">
        <PageHeader
          title="Chuyển kho Nội bộ (Warehouse Transfer)"
          subtitle="Ghi nhận đồng thời xuất kho nguồn và nhập kho đích, giữ nguyên tổng tồn toàn doanh nghiệp."
          actions={
            <button
              type="button"
              onClick={() => setOpenTransferModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Tạo phiếu chuyển kho</span>
            </button>
          }
        />

        <DataTable
          data={transferMovs}
          columns={[
            { key: 'doc', label: 'Mã phiếu', render: (m) => <span className="font-mono font-semibold text-xs">{m.docCode}</span> },
            { key: 'type', label: 'Bút toán kho', render: (m) => <StatusLabel text={m.type} tone={m.type === 'Chuyển kho nhập' ? 'green' : 'amber'} /> },
            { key: 'wh', label: 'Kho phát sinh', render: (m) => <span className="text-xs">{state.warehouses.find((w) => w.id === m.warehouseId)?.name}</span> },
            { key: 'qty', label: 'Biến động', align: 'right', render: (m) => <span className="font-bold tabular-nums">{m.quantityDeltaKg > 0 ? `+${formatNumber(m.quantityDeltaKg)}` : formatNumber(m.quantityDeltaKg)} kg</span> },
            { key: 'time', label: 'Thời gian', render: (m) => <span className="text-xs tabular-nums">{formatDateTimeVN(m.createdAt)}</span> },
          ]}
        />

        <Modal
          open={openTransferModal}
          onClose={() => setOpenTransferModal(false)}
          title="Phiếu Chuyển kho Nội bộ"
          footer={
            <>
              <button type="button" onClick={() => setOpenTransferModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  const res = transferInventoryLot(transferForm);
                  if (res.ok) setOpenTransferModal(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Xác nhận chuyển kho
              </button>
            </>
          }
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Chọn lô cần chuyển</label>
              <select value={transferForm.lotId} onChange={(e) => setTransferForm({ ...transferForm, lotId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.inventoryLots.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lotCode} · {state.warehouses.find((w) => w.id === l.warehouseId)?.name} · Tồn: {l.onHandKg} kg
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Kho đích</label>
                <select value={transferForm.toWarehouseId} onChange={(e) => setTransferForm({ ...transferForm, toWarehouseId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                  {state.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Khối lượng chuyển (kg)</label>
                <input type="number" min={1} value={transferForm.quantityKg} onChange={(e) => setTransferForm({ ...transferForm, quantityKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
              </div>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  if (subView === 'stock-count') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Kiểm kê & Điều chỉnh Tồn kho"
          subtitle="Đối chiếu tồn sổ sách với thực tế và ghi nhận bút toán điều chỉnh vào sổ kho."
        />
        <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-[#398D45]" />
            <span>Ghi nhận kiểm kê lô hàng</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <div className="md:col-span-2">
              <label className="font-semibold block mb-1">Lô hàng kiểm kê</label>
              <select
                value={countForm.lotId}
                onChange={(e) => {
                  const lot = state.inventoryLots.find((l) => l.id === e.target.value);
                  setCountForm({ ...countForm, lotId: e.target.value, actualKg: lot?.onHandKg || 0 });
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
              >
                {state.inventoryLots.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lotCode} · Hệ thống: {l.onHandKg} kg
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Tồn thực tế đếm được (kg)</label>
              <input
                type="number"
                min={0}
                value={countForm.actualKg}
                onChange={(e) => setCountForm({ ...countForm, actualKg: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => recordStockCount(countForm)}
                className="w-full px-4 py-2 rounded-lg bg-[#103D2C] text-white font-semibold"
              >
                Lưu biên bản kiểm kê
              </button>
            </div>
          </div>
        </div>

        <DataTable
          data={state.stockCounts}
          columns={[
            { key: 'code', label: 'Mã phiếu', render: (c) => <span className="font-mono font-semibold text-xs">{c.code}</span> },
            { key: 'lot', label: 'Lô hàng', render: (c) => <span className="font-mono text-xs">{state.inventoryLots.find((l) => l.id === c.lotId)?.lotCode}</span> },
            { key: 'sys', label: 'Tồn hệ thống', align: 'right', render: (c) => <span className="tabular-nums">{formatNumber(c.systemKg)} kg</span> },
            { key: 'act', label: 'Tồn thực tế', align: 'right', render: (c) => <span className="tabular-nums font-bold">{formatNumber(c.actualKg)} kg</span> },
            { key: 'var', label: 'Chênh lệch', align: 'right', render: (c) => <span className={`tabular-nums font-bold ${c.varianceKg < 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>{c.varianceKg > 0 ? '+' : ''}{formatNumber(c.varianceKg)} kg</span> },
            { key: 'by', label: 'Người kiểm', render: (c) => <span className="text-xs">{c.countedBy}</span> },
          ]}
        />
      </div>
    );
  }

  if (subView === 'cold-storage') {
    const coldWarehouses = state.warehouses.filter((w) => w.sensorDevice);
    return (
      <div className="space-y-6">
        <PageHeader
          title="Giám sát Kho Lạnh & Ngưỡng Bảo Quản"
          subtitle="Theo dõi nhiệt độ, độ ẩm theo ngưỡng cấu hình riêng từng loại nông sản."
        />

        <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/25 border border-[#F59E0B]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#92400E] dark:text-[#FCD34D]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Chế độ Demo: Chưa kết nối phần cứng IoT thực tế. Các thông số nhiệt độ và độ ẩm dưới đây là dữ liệu cảm biến mô phỏng Demo để trình diễn ngưỡng cảnh báo.
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {coldWarehouses.map((w) => (
              <div key={w.id} className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[#398D45]">{w.code}</span>
                  <StatusLabel text="Cảm biến mô phỏng Demo" tone="blue" />
                </div>
                <h3 className="text-sm font-bold">{w.name}</h3>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                    <div className="text-[11px] text-[#64748B]">Nhiệt độ hiện tại</div>
                    <div className="text-2xl font-bold font-mono-num text-[#103D2C] dark:text-[#8BC34A]">
                      {w.currentTempC}°C
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                    <div className="text-[11px] text-[#64748B]">Độ ẩm hiện tại</div>
                    <div className="text-2xl font-bold font-mono-num text-[#2563EB] dark:text-[#60A5FA]">
                      {w.currentHumidityPct}%
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-[#64748B]">Thiết bị: {w.sensorDevice}</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl overflow-hidden border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]">
            <img src={GENERATED_IMAGES.coldStorage} alt="Kho lạnh sơ chế nông sản NASANI" className="w-full h-44 object-cover" referrerPolicy="no-referrer" />
            <div className="p-4 text-xs">
              <div className="font-bold">Ngưỡng bảo quản theo sản phẩm</div>
              <p className="text-[#64748B] mt-1">
                Mỗi nông sản có dải nhiệt độ & độ ẩm riêng (VD: Sầu riêng cấp đông -20°C đến -16°C; Xoài/Thanh long tươi 8°C–14°C).
              </p>
            </div>
          </div>
        </div>

        <DataTable
          data={state.products.slice(0, 15)}
          columns={[
            { key: 'prd', label: 'Sản phẩm', render: (p) => <span className="font-semibold">{p.nameVi}</span> },
            { key: 'temp', label: 'Ngưỡng nhiệt độ', align: 'right', render: (p) => <span className="font-mono-num text-xs">{p.coldStorageMinTemp}°C → {p.coldStorageMaxTemp}°C</span> },
            { key: 'hum', label: 'Ngưỡng độ ẩm', align: 'right', render: (p) => <span className="font-mono-num text-xs">{p.coldStorageMinHumidity}% → {p.coldStorageMaxHumidity}%</span> },
            { key: 'fifo', label: 'Quy tắc xuất', render: (p) => <span className="text-xs font-semibold">{p.fifoMode}</span> },
          ]}
        />
      </div>
    );
  }

  if (subView === 'inventory-alerts') {
    const lowProducts = state.products.filter((p) => {
      const av = state.inventoryLots
        .filter((l) => l.productId === p.id)
        .reduce((s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled), 0);
      return av < p.minStockKg;
    });
    const blockedLots = state.inventoryLots.filter((l) => l.qcStatus === 'Không đạt' || l.qcStatus === 'Cách ly' || l.recalled);

    return (
      <div className="space-y-6">
        <PageHeader
          title="Cảnh báo Hàng hóa & Ngưỡng Tồn kho"
          subtitle="Theo dõi sản phẩm dưới mức tồn tối thiểu, lô sắp hết hạn FEFO và lô đang bị cách ly."
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
            <h3 className="text-sm font-bold mb-3">Sản phẩm dưới tồn tối thiểu ({lowProducts.length})</h3>
            {lowProducts.length === 0 ? (
              <p className="text-xs text-[#64748B]">Tất cả sản phẩm đều đạt ngưỡng tồn an toàn.</p>
            ) : (
              <div className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C] text-xs">
                {lowProducts.map((p) => {
                  const av = state.inventoryLots
                    .filter((l) => l.productId === p.id)
                    .reduce((s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled), 0);
                  return (
                    <div key={p.id} className="py-2.5 flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{p.nameVi}</div>
                        <div className="text-[#64748B]">Ngưỡng tối thiểu: {formatNumber(p.minStockKg)} kg</div>
                      </div>
                      <StatusLabel text={`Còn ${formatNumber(av)} kg`} tone="amber" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
            <h3 className="text-sm font-bold mb-3">Lô hàng cách ly / không đạt QC ({blockedLots.length})</h3>
            <div className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C] text-xs">
              {blockedLots.map((l) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-mono font-semibold">{l.lotCode}</div>
                    <div className="text-[#64748B]">{state.products.find((p) => p.id === l.productId)?.nameVi} · {formatNumber(l.onHandKg)} kg</div>
                  </div>
                  <StatusLabel text={l.recalled ? 'Thu hồi' : l.qcStatus} tone="red" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Default: inventory-overview & lot-management
  const totalOnHand = filteredLots.reduce((s, l) => s + l.onHandKg, 0);
  const totalAvail = filteredLots.reduce(
    (s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled),
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={subView === 'lot-management' ? 'Quản lý Lô hàng & Vị trí Lưu trữ' : 'Tổng quan Tồn kho Đa kho'}
        subtitle="Tồn khả dụng tự động loại trừ hàng đã giữ cho đơn, hàng cách ly và hàng chưa đạt QC."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="text-xs px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            >
              <option value="all">Tất cả 5 kho</option>
              {state.warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                exportToXLSX(
                  'nasani-ton-kho-lo-hang',
                  'Ton_Kho_Lo_Hang',
                  filteredLots.map((l) => ({
                    Mã_Lô: l.lotCode,
                    Mã_Truy_Xuất: l.traceCode,
                    Sản_Phẩm: state.products.find((p) => p.id === l.productId)?.nameVi || '',
                    Kho: state.warehouses.find((w) => w.id === l.warehouseId)?.name || '',
                    Tồn_Thực_Kg: l.onHandKg,
                    Đã_Giữ_Kg: l.reservedKg,
                    Khả_Dụng_Kg: calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled),
                    Trạng_Thái_QC: l.qcStatus,
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất Excel</span>
            </button>
          </div>
        }
      />

      {/* Warehouse Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {state.warehouses.map((w) => {
          const whLots = state.inventoryLots.filter((l) => l.warehouseId === w.id);
          const sumKg = whLots.reduce((s, l) => s + l.onHandKg, 0);
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => setWarehouseFilter(w.id)}
              className={`text-left p-4 rounded-xl border transition-colors ${
                warehouseFilter === w.id
                  ? 'border-[#103D2C] bg-[#F4F8F0] dark:bg-[#1A3127]'
                  : 'border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]'
              }`}
            >
              <div className="text-[11px] font-semibold text-[#398D45]">{w.type}</div>
              <div className="text-xs font-bold mt-0.5 truncate">{w.name}</div>
              <div className="mt-2 text-base font-bold tabular-nums">{formatNumber(sumKg)} kg</div>
              <div className="text-[11px] text-[#64748B] tabular-nums">{whLots.length} lô hàng</div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs">
        <span>Tổng tồn thực tế: <strong className="tabular-nums">{formatNumber(totalOnHand)} kg</strong></span>
        <span>·</span>
        <span>Tổng khả dụng xuất bán: <strong className="text-[#16A34A] tabular-nums">{formatNumber(totalAvail)} kg</strong></span>
      </div>

      <DataTable
        data={filteredLots}
        columns={lotCols}
        searchFilter={(l, q) => {
          const p = state.products.find((x) => x.id === l.productId);
          return (
            l.lotCode.toLowerCase().includes(q) ||
            l.traceCode.toLowerCase().includes(q) ||
            Boolean(p?.nameVi.toLowerCase().includes(q))
          );
        }}
        searchPlaceholder="Tìm mã lô, mã QR truy xuất, tên nông sản..."
      />
    </div>
  );
};
