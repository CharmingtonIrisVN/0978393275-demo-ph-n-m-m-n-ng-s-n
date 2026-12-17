import React, { useMemo, useState } from 'react';
import { Factory, Plus, Printer } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PackagingOrder, ProductionOrder } from '../../types/erp';
import { DataTable, Modal, PageHeader, StatusLabel, TableColumn, inferStatusTone } from '../../components/ui';
import { calcAvailableStock, calcProductionYield, formatDateVN, formatNumber, formatVND } from '../../utils/formulas';
import { QrCodeWidget } from '../../components/QrCodeWidget';

export const ProductionModule: React.FC<{
  subView: 'processing-orders' | 'production-management' | 'grading' | 'packaging' | 'loss-management';
}> = ({ subView }) => {
  const { state, activeUser, createAndCompleteProductionOrder, createPackagingOrder } = useErp();

  const passedLots = useMemo(
    () =>
      state.inventoryLots.filter(
        (l) => calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled) > 0
      ),
    [state.inventoryLots]
  );

  const [openNewProd, setOpenNewProd] = useState(false);
  const [prodForm, setProdForm] = useState({
    facility: 'Nhà máy sơ chế Long An',
    lineName: 'Dây chuyền Phân loại & Sơ chế 01',
    shift: 'Ca sáng' as ProductionOrder['shift'],
    lotId: passedLots[0]?.id || '',
    usedKg: 500,
    additivesKg: 0,
    outputProductId: state.products[3]?.id || state.products[0].id,
    outputWarehouseId: state.warehouses[1]?.id || 'wh-proc',
    outputKg: 440,
    byproductKg: 35,
    processingCostVnd: 350000,
    notes: 'Sơ chế phân loại & đóng gói đạt chuẩn xuất khẩu.',
  });

  const yieldPreview = calcProductionYield(
    prodForm.usedKg + prodForm.additivesKg,
    prodForm.outputKg,
    prodForm.byproductKg
  );

  // Packaging state
  const [openNewPkg, setOpenNewPkg] = useState(false);
  const [labelPreviewPkg, setLabelPreviewPkg] = useState<PackagingOrder | null>(null);
  const [pkgForm, setPkgForm] = useState({
    lotId: passedLots[0]?.id || '',
    cartonCount: 40,
    tarePerBox: 0.5,
    targetMarket: 'Xuất khẩu & Siêu thị nội địa',
    packagingCostVnd: 480000,
  });

  if (subView === 'packaging') {
    const selectedLot = state.inventoryLots.find((l) => l.id === pkgForm.lotId);
    const selectedPrd = state.products.find((p) => p.id === selectedLot?.productId);
    const netPerBox = selectedPrd?.kgPerBox || 10;
    const totalNetKg = pkgForm.cartonCount * netPerBox;

    return (
      <div className="space-y-6">
        <PageHeader
          title="Quản lý Đóng gói & In Tem nhãn Sản phẩm"
          subtitle="Quy đổi đơn vị theo cấu hình từng sản phẩm và in tem nhãn gắn mã QR truy xuất nguồn gốc."
          actions={
            <button
              type="button"
              onClick={() => setOpenNewPkg(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo lệnh đóng gói</span>
            </button>
          }
        />

        <DataTable
          data={state.packagingOrders}
          searchFilter={(p, q) => p.code.toLowerCase().includes(q) || p.specName.toLowerCase().includes(q)}
          columns={[
            { key: 'code', label: 'Mã lệnh', render: (p) => <span className="font-mono font-bold text-xs">{p.code}</span> },
            {
              key: 'lot',
              label: 'Lô & Sản phẩm',
              render: (p) => {
                const lot = state.inventoryLots.find((l) => l.id === p.lotId);
                const prd = state.products.find((x) => x.id === p.productId);
                return (
                  <div>
                    <div className="font-semibold">{prd?.nameVi}</div>
                    <div className="text-xs font-mono text-[#64748B]">{lot?.lotCode}</div>
                  </div>
                );
              },
            },
            { key: 'spec', label: 'Quy cách', render: (p) => <span className="text-xs">{p.specName}</span> },
            {
              key: 'qty',
              label: 'Số thùng / Pallet / Tổng kg',
              align: 'right',
              render: (p) => (
                <span className="text-xs tabular-nums font-semibold">
                  {p.cartonCount} thùng · {p.palletCount} pallet · {formatNumber(p.totalNetKg)} kg
                </span>
              ),
            },
            { key: 'status', label: 'Trạng thái', render: (p) => <StatusLabel text={p.status} tone={inferStatusTone(p.status)} /> },
            {
              key: 'print',
              label: 'Tem nhãn QR',
              render: (p) => (
                <button
                  type="button"
                  onClick={() => setLabelPreviewPkg(p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Xem & In tem</span>
                </button>
              ),
            },
          ]}
        />

        <Modal
          open={openNewPkg}
          onClose={() => setOpenNewPkg(false)}
          title="Tạo Lệnh Đóng gói mới"
          footer={
            <>
              <button type="button" onClick={() => setOpenNewPkg(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedLot || !selectedPrd) return;
                  createPackagingOrder({
                    organizationId: state.organization.id,
                    lotId: selectedLot.id,
                    productId: selectedPrd.id,
                    specName: selectedPrd.packagingSpec,
                    packagingType: 'Thùng carton + Tem QR truy xuất',
                    netWeightPerUnitKg: netPerBox,
                    tareWeightPerUnitKg: pkgForm.tarePerBox,
                    unitCount: pkgForm.cartonCount,
                    cartonCount: pkgForm.cartonCount,
                    palletCount: Math.max(1, Math.ceil(pkgForm.cartonCount / 40)),
                    totalNetKg,
                    packagingDate: new Date().toISOString().slice(0, 10),
                    operatorName: activeUser.fullName,
                    targetMarket: pkgForm.targetMarket,
                    packagingCostVnd: pkgForm.packagingCostVnd,
                    status: 'Đã đóng gói',
                  });
                  setOpenNewPkg(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Hoàn tất đóng gói
              </button>
            </>
          }
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Chọn lô thành phẩm</label>
              <select value={pkgForm.lotId} onChange={(e) => setPkgForm({ ...pkgForm, lotId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {passedLots.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lotCode} · {state.products.find((p) => p.id === l.productId)?.nameVi} ({l.onHandKg} kg)
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1">Số thùng ({netPerBox} kg/thùng)</label>
                <input type="number" min={1} value={pkgForm.cartonCount} onChange={(e) => setPkgForm({ ...pkgForm, cartonCount: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Thị trường tiêu thụ</label>
                <input value={pkgForm.targetMarket} onChange={(e) => setPkgForm({ ...pkgForm, targetMarket: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] tabular-nums">
              Quy đổi: <strong>{pkgForm.cartonCount} thùng</strong> × {netPerBox} kg = <strong>{formatNumber(totalNetKg)} kg tịnh</strong> ({Math.max(1, Math.ceil(pkgForm.cartonCount / 40))} pallet)
            </div>
          </div>
        </Modal>

        <Modal
          open={Boolean(labelPreviewPkg)}
          onClose={() => setLabelPreviewPkg(null)}
          title="Mẫu Tem Nhãn Đóng gói & Truy xuất QR"
          size="md"
        >
          {labelPreviewPkg && (() => {
            const lot = state.inventoryLots.find((l) => l.id === labelPreviewPkg.lotId);
            const prd = state.products.find((p) => p.id === labelPreviewPkg.productId);
            const ga = state.growingAreas.find((g) => g.id === lot?.growingAreaId);
            return (
              <div className="p-5 rounded-xl border-2 border-[#103D2C] bg-white text-[#172B21] flex flex-col sm:flex-row items-center gap-5">
                <div className="flex-1 space-y-1.5 text-xs">
                  <div className="text-sm font-bold text-[#103D2C]">{state.organization.name}</div>
                  <div className="text-base font-bold">{prd?.nameVi}</div>
                  <div className="text-[#64748B]">{prd?.nameEn} · SKU: {prd?.sku}</div>
                  <div className="pt-2 space-y-1">
                    <div>Mã lô: <strong className="font-mono">{lot?.lotCode}</strong></div>
                    <div>Quy cách: <strong>{labelPreviewPkg.netWeightPerUnitKg} kg/thùng</strong> ({labelPreviewPkg.specName})</div>
                    <div>Ngày đóng gói: <strong>{formatDateVN(labelPreviewPkg.packagingDate)}</strong></div>
                    <div>Xuất xứ vùng trồng: <strong>{ga?.province}, Việt Nam</strong></div>
                  </div>
                </div>
                <QrCodeWidget value={lot?.traceCode || 'NASANI-TRACE-2027-000001'} size={130} />
              </div>
            );
          })()}
        </Modal>
      </div>
    );
  }

  const totalInput = state.productionOrders.reduce((s, p) => s + p.totalInputKg, 0);
  const totalOut = state.productionOrders.reduce((s, p) => s + p.outputKg, 0);
  const totalLoss = state.productionOrders.reduce((s, p) => s + p.lossKg, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          subView === 'loss-management'
            ? 'Kiểm soát Hao hụt & Hiệu suất Sơ chế'
            : subView === 'grading'
            ? 'Phân loại Nông sản & Tạo lô Thành phẩm'
            : 'Quản lý Sơ chế & Lệnh Sản xuất'
        }
        subtitle="Công thức: Hao hụt = Đầu vào - Thành phẩm - Phụ phẩm. Tự động liên kết truy xuất từ lô nguyên liệu sang lô thành phẩm mới."
        actions={
          <button
            type="button"
            onClick={() => setOpenNewProd(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
          >
            <Factory className="w-4 h-4" />
            <span>Tạo & Hoàn tất lệnh sơ chế</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-xs text-[#64748B]">Tổng nguyên liệu đầu vào</div>
          <div className="text-xl font-bold tabular-nums mt-1">{formatNumber(totalInput)} kg</div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-xs text-[#64748B]">Tổng thành phẩm thu hồi</div>
          <div className="text-xl font-bold tabular-nums mt-1 text-[#16A34A]">
            {formatNumber(totalOut)} kg ({totalInput > 0 ? ((totalOut / totalInput) * 100).toFixed(1) : 0}%)
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-xs text-[#64748B]">Tổng hao hụt sơ chế</div>
          <div className="text-xl font-bold tabular-nums mt-1 text-[#D97706]">
            {formatNumber(totalLoss)} kg ({totalInput > 0 ? ((totalLoss / totalInput) * 100).toFixed(1) : 0}%)
          </div>
        </div>
      </div>

      <DataTable
        data={state.productionOrders}
        searchFilter={(p, q) => p.code.toLowerCase().includes(q) || p.lineName.toLowerCase().includes(q)}
        columns={[
          {
            key: 'code',
            label: 'Mã lệnh & Ngày',
            sortValue: (p) => p.code,
            render: (p) => (
              <div>
                <div className="font-mono text-xs font-bold">{p.code}</div>
                <div className="text-[11px] text-[#64748B]">{formatDateVN(p.date)} · {p.shift}</div>
              </div>
            ),
          },
          {
            key: 'in',
            label: 'Lô nguyên liệu đầu vào',
            render: (p) => (
              <div className="text-xs">
                {p.inputLots.map((inp) => {
                  const lot = state.inventoryLots.find((l) => l.id === inp.lotId);
                  return <div key={inp.lotId} className="font-mono">{lot?.lotCode}: {formatNumber(inp.usedKg)} kg</div>;
                })}
              </div>
            ),
          },
          {
            key: 'out',
            label: 'Thành phẩm & Lô mới',
            render: (p) => {
              const outLot = state.inventoryLots.find((l) => l.id === p.createdLotId);
              const prd = state.products.find((x) => x.id === p.outputProductId);
              return (
                <div className="text-xs">
                  <div className="font-semibold">{prd?.nameVi}</div>
                  <div className="font-mono text-[#398D45]">{outLot?.lotCode} ({formatNumber(p.outputKg)} kg)</div>
                </div>
              );
            },
          },
          {
            key: 'yield',
            label: 'Hiệu suất / Hao hụt',
            align: 'right',
            render: (p) => (
              <div className="text-xs tabular-nums">
                <div className="font-bold text-[#16A34A]">{p.yieldPct}% TP</div>
                <div className="text-[#D97706]">{p.lossRatePct}% hao hụt ({formatNumber(p.lossKg)} kg)</div>
              </div>
            ),
          },
          { key: 'cost', label: 'Chi phí sơ chế', align: 'right', render: (p) => <span className="tabular-nums text-xs">{formatVND(p.processingCostVnd)}</span> },
          { key: 'status', label: 'Trạng thái', render: (p) => <StatusLabel text={p.status} tone={inferStatusTone(p.status)} /> },
        ]}
      />

      <Modal
        open={openNewProd}
        onClose={() => setOpenNewProd(false)}
        title="Tạo & Hoàn tất Lệnh Sơ chế"
        subtitle="Khi hoàn tất, hệ thống xuất lô nguyên liệu và tự động sinh mã lô thành phẩm mới giữ nguyên lịch sử truy xuất."
        footer={
          <>
            <button type="button" onClick={() => setOpenNewProd(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button
              type="button"
              onClick={() => {
                const res = createAndCompleteProductionOrder({
                  facility: prodForm.facility,
                  lineName: prodForm.lineName,
                  shift: prodForm.shift,
                  inputLots: [{ lotId: prodForm.lotId, usedKg: prodForm.usedKg }],
                  additivesKg: prodForm.additivesKg,
                  outputProductId: prodForm.outputProductId,
                  outputWarehouseId: prodForm.outputWarehouseId,
                  outputKg: prodForm.outputKg,
                  byproductKg: prodForm.byproductKg,
                  processingCostVnd: prodForm.processingCostVnd,
                  notes: prodForm.notes,
                });
                if (res.ok) setOpenNewProd(false);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              Xác nhận hoàn tất & Tạo lô mới
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="sm:col-span-2">
            <label className="font-semibold block mb-1">Lô nguyên liệu đầu vào (Đạt QC)</label>
            <select value={prodForm.lotId} onChange={(e) => setProdForm({ ...prodForm, lotId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {passedLots.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.lotCode} · {state.products.find((p) => p.id === l.productId)?.nameVi} · Khả dụng: {calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled)} kg
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Khối lượng nguyên liệu sử dụng (kg)</label>
            <input type="number" min={1} value={prodForm.usedKg} onChange={(e) => setProdForm({ ...prodForm, usedKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Sản phẩm đầu ra</label>
            <select value={prodForm.outputProductId} onChange={(e) => setProdForm({ ...prodForm, outputProductId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {state.products.map((p) => <option key={p.id} value={p.id}>{p.nameVi}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Thành phẩm thu được (kg)</label>
            <input type="number" min={1} value={prodForm.outputKg} onChange={(e) => setProdForm({ ...prodForm, outputKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Phụ phẩm thu hồi (kg)</label>
            <input type="number" min={0} value={prodForm.byproductKg} onChange={(e) => setProdForm({ ...prodForm, byproductKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Chi phí sơ chế phát sinh (VNĐ)</label>
            <input type="number" min={0} step={10000} value={prodForm.processingCostVnd} onChange={(e) => setProdForm({ ...prodForm, processingCostVnd: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Kho nhận thành phẩm</label>
            <select value={prodForm.outputWarehouseId} onChange={(e) => setProdForm({ ...prodForm, outputWarehouseId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {state.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2 p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] flex flex-wrap justify-between gap-2 tabular-nums">
            <span>Hao hụt tự động: <strong>{formatNumber(yieldPreview.lossKg)} kg ({yieldPreview.lossRatePct}%)</strong></span>
            <span>Hiệu suất thành phẩm: <strong className="text-[#16A34A]">{yieldPreview.yieldPct}%</strong></span>
          </div>
        </div>
      </Modal>
    </div>
  );
};
