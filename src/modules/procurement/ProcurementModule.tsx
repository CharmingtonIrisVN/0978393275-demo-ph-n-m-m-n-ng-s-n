import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  PackageCheck,
  Plus,
  Printer,
  Scale,
  Trash2,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PurchaseItem, PurchaseOrder, Supplier } from '../../types/erp';
import {
  DataTable,
  Drawer,
  Modal,
  PageHeader,
  StatusLabel,
  TableColumn,
  inferStatusTone,
} from '../../components/ui';
import {
  calcPurchaseItem,
  calcPurchaseTotals,
  formatDateTimeVN,
  formatDateVN,
  formatNumber,
  formatUSD,
  formatVND,
} from '../../utils/formulas';
import { exportToXLSX } from '../../utils/exportUtils';

export const ProcurementModule: React.FC<{
  subView: 'suppliers' | 'purchase-orders' | 'weighing-station' | 'price-lists' | 'purchase-contracts';
}> = ({ subView }) => {
  const {
    state,
    activeUser,
    addSupplier,
    createPurchaseOrder,
    advancePurchaseOrderStatus,
    receivePurchaseOrderToWarehouse,
    updatePriceListEntry,
  } = useErp();

  // Supplier State
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [supTab, setSupTab] = useState<'overview' | 'areas' | 'history' | 'contracts' | 'debt' | 'qc' | 'docs'>('overview');
  const [openAddSupplier, setOpenAddSupplier] = useState(false);
  const [supForm, setSupForm] = useState({
    code: `NCC-${String(state.suppliers.length + 1).padStart(3, '0')}`,
    name: '',
    group: 'Nhà vườn' as Supplier['group'],
    phone: '',
    email: '',
    province: 'Tiền Giang',
    address: '',
    monthlyCapacityKg: 15000,
    paymentTerms: 'Thanh toán chuyển khoản sau QC',
  });

  // PO State
  const [selectedPo, setSelectedPo] = useState<PurchaseOrder | null>(null);
  const [openCreatePo, setOpenCreatePo] = useState(false);
  const [poForm, setPoForm] = useState({
    supplierId: state.suppliers[0]?.id || '',
    growingAreaId: state.growingAreas[0]?.id || '',
    warehouseId: state.warehouses[0]?.id || '',
    paymentMethod: 'Chuyển khoản' as PurchaseOrder['paymentMethod'],
    deductionVnd: 0,
    paidAmountVnd: 0,
    notes: '',
  });
  const [poDraftItems, setPoDraftItems] = useState<
    { productId: string; grossKg: number; tareKg: number; unitPriceVnd: number; notes: string }[]
  >([
    {
      productId: state.products[0]?.id || '',
      grossKg: 1050,
      tareKg: 50,
      unitPriceVnd: state.products[0]?.purchasePriceVnd || 85000,
      notes: 'Hàng loại A',
    },
  ]);

  const computedItems: PurchaseItem[] = useMemo(
    () =>
      poDraftItems.map((row, idx) => {
        const prd = state.products.find((p) => p.id === row.productId);
        const calc = calcPurchaseItem(row.grossKg, row.tareKg, row.unitPriceVnd);
        return {
          id: `draft-${idx}`,
          productId: row.productId,
          grade: prd?.grade || 'Loại A',
          grossKg: calc.grossKg,
          tareKg: calc.tareKg,
          netKg: calc.netKg,
          unit: 'kg',
          unitPriceVnd: calc.unitPriceVnd,
          lineTotalVnd: calc.lineTotalVnd,
          notes: row.notes,
        };
      }),
    [poDraftItems, state.products]
  );

  const poSummary = useMemo(
    () => calcPurchaseTotals(computedItems, poForm.deductionVnd, poForm.paidAmountVnd),
    [computedItems, poForm.deductionVnd, poForm.paidAmountVnd]
  );

  const handleSavePo = (asDraft: boolean) => {
    const hasInvalidTare = poDraftItems.some((r) => r.tareKg > r.grossKg || r.grossKg <= 0 || r.unitPriceVnd < 0);
    if (hasInvalidTare) return;
    const res = createPurchaseOrder({
      organizationId: state.organization.id,
      branchId: state.activeBranchId === 'all' ? 'br-mekong' : state.activeBranchId,
      dateTime: new Date().toISOString(),
      supplierId: poForm.supplierId,
      growingAreaId: poForm.growingAreaId,
      warehouseId: poForm.warehouseId,
      picName: activeUser.fullName,
      seasonId: state.seasons[0]?.id || '',
      paymentMethod: poForm.paymentMethod,
      items: computedItems,
      ...poSummary,
      status: asDraft ? 'Nháp' : 'Chờ duyệt',
      notes: poForm.notes,
    });
    if (res.ok) setOpenCreatePo(false);
  };

  if (subView === 'suppliers') {
    const supCols: TableColumn<Supplier>[] = [
      { key: 'code', label: 'Mã NCC', sortValue: (s) => s.code, render: (s) => <span className="font-mono text-xs font-semibold">{s.code}</span> },
      {
        key: 'name',
        label: 'Nhà cung cấp / Nhà vườn',
        sortValue: (s) => s.name,
        render: (s) => (
          <div>
            <div className="font-semibold">{s.name}</div>
            <div className="text-xs text-[#64748B]">{s.group} · {s.province} · {s.phone}</div>
          </div>
        ),
      },
      { key: 'cap', label: 'Năng lực/tháng', align: 'right', sortValue: (s) => s.monthlyCapacityKg, render: (s) => <span className="tabular-nums text-xs">{formatNumber(s.monthlyCapacityKg)} kg</span> },
      { key: 'sup', label: 'Tổng đã cung ứng', align: 'right', sortValue: (s) => s.totalSuppliedKg, render: (s) => <span className="tabular-nums text-xs">{formatNumber(s.totalSuppliedKg)} kg</span> },
      { key: 'debt', label: 'Công nợ hiện tại', align: 'right', sortValue: (s) => s.currentPayableVnd, render: (s) => <span className="tabular-nums font-semibold text-xs">{formatVND(s.currentPayableVnd)}</span> },
      { key: 'status', label: 'Trạng thái', render: (s) => <StatusLabel text={s.status} tone={inferStatusTone(s.status)} /> },
    ];

    return (
      <div className="space-y-6">
        <PageHeader
          title="Quản lý Nhà vườn & Nhà cung cấp"
          subtitle="Hồ sơ nhà cung cấp, vùng trồng liên kết, công nợ phải trả và chất lượng lô hàng."
          actions={
            <button
              type="button"
              onClick={() => setOpenAddSupplier(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm nhà cung cấp</span>
            </button>
          }
        />

        <DataTable
          data={state.suppliers}
          columns={supCols}
          searchFilter={(s, q) => s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.province.toLowerCase().includes(q)}
          searchPlaceholder="Tìm mã NCC, tên nhà vườn, tỉnh..."
          onRowClick={(s) => {
            setSelectedSupplier(s);
            setSupTab('overview');
          }}
        />

        <Drawer
          open={Boolean(selectedSupplier)}
          onClose={() => setSelectedSupplier(null)}
          title={selectedSupplier?.name || ''}
          subtitle={selectedSupplier ? `${selectedSupplier.code} · ${selectedSupplier.group} · ${selectedSupplier.province}` : ''}
        >
          {selectedSupplier && (
            <div className="space-y-4">
              {/* 7 Tabs */}
              <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                {(
                  [
                    ['overview', '1. Tổng quan'],
                    ['areas', '2. Vùng trồng'],
                    ['history', '3. Lịch sử thu mua'],
                    ['contracts', '4. Hợp đồng'],
                    ['debt', '5. Công nợ'],
                    ['qc', '6. Chất lượng lô'],
                    ['docs', '7. Tài liệu'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSupTab(k)}
                    className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      supTab === k ? 'bg-white dark:bg-[#12231B] text-[#103D2C] dark:text-[#8BC34A] shadow-sm' : 'text-[#64748B]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              {supTab === 'overview' && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C]">
                    <div className="text-[#64748B]">Liên hệ</div>
                    <div className="font-semibold mt-1">{selectedSupplier.phone}</div>
                    <div>{selectedSupplier.email}</div>
                    <div className="text-[#64748B] mt-1">{selectedSupplier.address}</div>
                  </div>
                  <div className="p-3 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C]">
                    <div className="text-[#64748B]">Điều khoản & Năng lực</div>
                    <div className="font-semibold mt-1">{formatNumber(selectedSupplier.monthlyCapacityKg)} kg/tháng</div>
                    <div className="mt-1">{selectedSupplier.paymentTerms}</div>
                  </div>
                </div>
              )}

              {supTab === 'areas' && (
                <div className="space-y-2 text-xs">
                  {state.growingAreas
                    .filter((g) => g.supplierId === selectedSupplier.id)
                    .map((g) => (
                      <div key={g.id} className="p-3 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] flex justify-between">
                        <div>
                          <div className="font-semibold">{g.name}</div>
                          <div className="text-[#64748B]">{g.internalCode} · {g.areaHa} ha · {g.cropType}</div>
                        </div>
                        <StatusLabel text={g.status} tone={inferStatusTone(g.status)} />
                      </div>
                    ))}
                </div>
              )}

              {supTab === 'history' && (
                <div className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C] border border-[#E2E8E0] dark:border-[#1F382C] rounded-lg text-xs">
                  {state.purchaseOrders
                    .filter((po) => po.supplierId === selectedSupplier.id)
                    .map((po) => (
                      <div key={po.id} className="p-3 flex items-center justify-between">
                        <div>
                          <span className="font-mono font-semibold">{po.code}</span>
                          <div className="text-[#64748B]">{formatDateVN(po.dateTime)}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold tabular-nums">{formatVND(po.payableTotalVnd)}</div>
                          <StatusLabel text={po.status} tone={inferStatusTone(po.status)} />
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {supTab === 'contracts' && (
                <div className="p-4 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] text-xs space-y-1">
                  <div className="font-semibold">Hợp đồng nguyên tắc: {selectedSupplier.contractCode || 'Đang cập nhật'}</div>
                  <div className="text-[#64748B]">Điều khoản thanh toán: {selectedSupplier.paymentTerms}</div>
                </div>
              )}

              {supTab === 'debt' && (
                <div className="p-4 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] text-xs">
                  <div className="text-[#64748B]">Công nợ phải trả hiện tại</div>
                  <div className="text-lg font-bold text-[#103D2C] dark:text-[#F5D78E] mt-1 tabular-nums">
                    {formatVND(selectedSupplier.currentPayableVnd)}
                  </div>
                </div>
              )}

              {supTab === 'qc' && (
                <div className="space-y-2 text-xs">
                  {state.inventoryLots
                    .filter((l) => l.supplierId === selectedSupplier.id)
                    .slice(0, 8)
                    .map((l) => (
                      <div key={l.id} className="p-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] flex justify-between">
                        <span className="font-mono font-semibold">{l.lotCode}</span>
                        <span>{formatNumber(l.onHandKg)} kg</span>
                        <StatusLabel text={l.qcStatus} tone={inferStatusTone(l.qcStatus)} />
                      </div>
                    ))}
                </div>
              )}

              {supTab === 'docs' && (
                <div className="p-4 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] text-xs text-[#64748B]">
                  Hồ sơ đính kèm mẫu Demo: Hợp đồng liên kết thu mua, giấy xác nhận tài khoản ngân hàng.
                </div>
              )}
            </div>
          )}
        </Drawer>

        <Modal
          open={openAddSupplier}
          onClose={() => setOpenAddSupplier(false)}
          title="Thêm Nhà cung cấp / Nhà vườn"
          footer={
            <>
              <button type="button" onClick={() => setOpenAddSupplier(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  if (!supForm.name.trim()) return;
                  addSupplier({
                    organizationId: state.organization.id,
                    branchId: state.activeBranchId === 'all' ? 'br-mekong' : state.activeBranchId,
                    ...supForm,
                    productCategories: ['Trái cây tươi'],
                    lastTradePriceVnd: 0,
                    totalSuppliedKg: 0,
                    currentPayableVnd: 0,
                    notes: 'Thêm mới từ phần mềm',
                    status: 'Đang hợp tác',
                  });
                  setOpenAddSupplier(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Lưu nhà cung cấp
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Mã nhà cung cấp</label>
              <input value={supForm.code} onChange={(e) => setSupForm({ ...supForm, code: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Nhóm</label>
              <select value={supForm.group} onChange={(e) => setSupForm({ ...supForm, group: e.target.value as Supplier['group'] })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                <option value="Nhà vườn">Nhà vườn</option>
                <option value="Hợp tác xã">Hợp tác xã</option>
                <option value="Trang trại liên kết">Trang trại liên kết</option>
                <option value="Thương lái">Thương lái</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Họ tên / Tên doanh nghiệp *</label>
              <input value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} placeholder="VD: HTX Sầu riêng Tân Phong" className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Số điện thoại</label>
              <input value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Tỉnh / Thành phố</label>
              <input value={supForm.province} onChange={(e) => setSupForm({ ...supForm, province: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  if (subView === 'price-lists') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Bảng giá Nông sản theo Thời điểm & Thị trường"
          subtitle="Đơn giá mới chỉ áp dụng cho chứng từ tạo sau thời điểm cập nhật; chứng từ cũ đã xác nhận giữ nguyên đơn giá lịch sử."
        />
        <DataTable
          data={state.priceList}
          searchFilter={(pl, q) => {
            const prd = state.products.find((p) => p.id === pl.productId);
            return Boolean(prd?.nameVi.toLowerCase().includes(q) || pl.region.toLowerCase().includes(q));
          }}
          columns={[
            {
              key: 'product',
              label: 'Sản phẩm',
              render: (pl) => {
                const prd = state.products.find((p) => p.id === pl.productId);
                return (
                  <div>
                    <div className="font-semibold">{prd?.nameVi}</div>
                    <div className="text-xs text-[#64748B]">{prd?.sku} · {pl.region}</div>
                  </div>
                );
              },
            },
            {
              key: 'buy',
              label: 'Giá thu mua (VNĐ)',
              align: 'right',
              render: (pl) => (
                <input
                  type="number"
                  min={0}
                  step={1000}
                  defaultValue={pl.purchasePrice}
                  onBlur={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    if (val !== pl.purchasePrice) updatePriceListEntry(pl.id, { purchasePrice: val });
                  }}
                  className="w-28 text-right px-2 py-1 text-xs font-mono rounded border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent"
                />
              ),
            },
            { key: 'ws', label: 'Giá bán sỉ', align: 'right', render: (pl) => <span className="tabular-nums text-xs">{formatVND(pl.wholesalePrice)}</span> },
            { key: 'dl', label: 'Giá đại lý', align: 'right', render: (pl) => <span className="tabular-nums text-xs">{formatVND(pl.dealerPrice)}</span> },
            { key: 'rt', label: 'Giá bán lẻ', align: 'right', render: (pl) => <span className="tabular-nums text-xs">{formatVND(pl.retailPrice)}</span> },
            { key: 'ex', label: 'Giá XK (USD)', align: 'right', render: (pl) => <span className="tabular-nums text-xs font-semibold">{formatUSD(pl.exportPrice)}</span> },
            { key: 'upd', label: 'Cập nhật bởi', render: (pl) => <span className="text-xs text-[#64748B]">{pl.updatedBy}</span> },
          ]}
        />
      </div>
    );
  }

  if (subView === 'purchase-contracts') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Hợp đồng Thu mua Vùng nguyên liệu"
          subtitle="Tổng hợp hợp đồng bao tiêu với hợp tác xã và nhà vườn liên kết."
        />
        <DataTable
          data={state.suppliers}
          columns={[
            { key: 'contract', label: 'Số hợp đồng', render: (s) => <span className="font-mono font-semibold text-xs">{s.contractCode}</span> },
            { key: 'name', label: 'Đối tác cung ứng', render: (s) => <span className="font-semibold">{s.name}</span> },
            { key: 'cap', label: 'Cam kết sản lượng/tháng', align: 'right', render: (s) => <span className="tabular-nums text-xs">{formatNumber(s.monthlyCapacityKg)} kg</span> },
            { key: 'terms', label: 'Điều khoản thanh toán', render: (s) => <span className="text-xs">{s.paymentTerms}</span> },
            { key: 'status', label: 'Hiệu lực', render: (s) => <StatusLabel text={s.status} tone="green" /> },
          ]}
        />
      </div>
    );
  }

  const poCols: TableColumn<PurchaseOrder>[] = [
    {
      key: 'code',
      label: 'Mã phiếu thu mua',
      sortValue: (p) => p.code,
      render: (p) => (
        <div>
          <div className="font-mono text-xs font-bold">{p.code}</div>
          <div className="text-[11px] text-[#64748B] tabular-nums">{formatDateTimeVN(p.dateTime)}</div>
        </div>
      ),
    },
    {
      key: 'supplier',
      label: 'Nhà cung cấp & Vùng trồng',
      render: (p) => {
        const sup = state.suppliers.find((s) => s.id === p.supplierId);
        const ga = state.growingAreas.find((g) => g.id === p.growingAreaId);
        return (
          <div>
            <div className="font-semibold text-sm">{sup?.name}</div>
            <div className="text-xs text-[#64748B]">{ga?.internalCode} · {ga?.province}</div>
          </div>
        );
      },
    },
    {
      key: 'netKg',
      label: 'Khối lượng tịnh',
      align: 'right',
      sortValue: (p) => p.items.reduce((s, it) => s + it.netKg, 0),
      render: (p) => (
        <span className="font-semibold tabular-nums">
          {formatNumber(p.items.reduce((s, it) => s + it.netKg, 0))} kg
        </span>
      ),
    },
    {
      key: 'total',
      label: 'Phải thanh toán',
      align: 'right',
      sortValue: (p) => p.payableTotalVnd,
      render: (p) => (
        <div>
          <div className="font-bold tabular-nums">{formatVND(p.payableTotalVnd)}</div>
          <div className="text-[11px] text-[#64748B] tabular-nums">Còn nợ: {formatVND(p.debtAmountVnd)}</div>
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái quy trình',
      sortValue: (p) => p.status,
      render: (p) => <StatusLabel text={p.status} tone={inferStatusTone(p.status)} />,
    },
    {
      key: 'inv',
      label: 'Nhập kho',
      render: (p) =>
        p.inventoryPosted ? (
          <StatusLabel text="Đã nhập kho" tone="green" />
        ) : (
          <StatusLabel text="Chưa nhập" tone="amber" />
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={subView === 'weighing-station' ? 'Trạm Cân Hàng & Tạo Phiếu Thu Mua' : 'Quản lý Phiếu Thu Mua Nông Sản'}
        subtitle="Tính tự động khối lượng tịnh = Tổng - Bì, thành tiền, khấu trừ, công nợ và chặn nhập kho trùng."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportToXLSX(
                  'nasani-phieu-thu-mua',
                  'Phieu_Thu_Mua',
                  state.purchaseOrders.map((po) => ({
                    Mã_Phiếu: po.code,
                    Ngày: formatDateTimeVN(po.dateTime),
                    Nhà_Cung_Cấp: state.suppliers.find((s) => s.id === po.supplierId)?.name || '',
                    Khối_Lượng_Tịnh_Kg: po.items.reduce((s, it) => s + it.netKg, 0),
                    Phải_Thanh_Toán: po.payableTotalVnd,
                    Đã_Trả: po.paidAmountVnd,
                    Còn_Nợ: po.debtAmountVnd,
                    Trạng_Thái: po.status,
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Xuất Excel</span>
            </button>
            <button
              type="button"
              onClick={() => setOpenCreatePo(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
            >
              <Scale className="w-4 h-4" />
              <span>Lập phiếu cân & thu mua</span>
            </button>
          </div>
        }
      />

      <DataTable
        data={state.purchaseOrders}
        columns={poCols}
        searchFilter={(p, q) => {
          const sup = state.suppliers.find((s) => s.id === p.supplierId);
          return p.code.toLowerCase().includes(q) || Boolean(sup?.name.toLowerCase().includes(q));
        }}
        searchPlaceholder="Tìm mã phiếu PM-..., tên nhà cung cấp..."
        onRowClick={(p) => setSelectedPo(p)}
      />

      {/* PO Detail & Workflow Drawer */}
      <Drawer
        open={Boolean(selectedPo)}
        onClose={() => setSelectedPo(null)}
        title={`Phiếu thu mua ${selectedPo?.code || ''}`}
        subtitle={selectedPo ? `${formatDateTimeVN(selectedPo.dateTime)} · ${selectedPo.paymentMethod}` : ''}
      >
        {selectedPo && (() => {
          const livePo = state.purchaseOrders.find((x) => x.id === selectedPo.id) || selectedPo;
          const sup = state.suppliers.find((s) => s.id === livePo.supplierId);
          const ga = state.growingAreas.find((g) => g.id === livePo.growingAreaId);
          const wh = state.warehouses.find((w) => w.id === livePo.warehouseId);

          return (
            <div className="space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                  <div className="text-[#64748B]">Nhà cung cấp</div>
                  <div className="font-bold mt-0.5">{sup?.name}</div>
                  <div>Vùng: {ga?.name}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                  <div className="text-[#64748B]">Kho tiếp nhận & Trạng thái</div>
                  <div className="font-bold mt-0.5">{wh?.name}</div>
                  <div className="mt-1">
                    <StatusLabel text={livePo.status} tone={inferStatusTone(livePo.status)} />
                  </div>
                </div>
              </div>

              <div className="border border-[#E2E8E0] dark:border-[#1F382C] rounded-lg overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-[#F4F8F0] dark:bg-[#0E1C15]">
                    <tr>
                      <th className="px-3 py-2">Sản phẩm</th>
                      <th className="px-3 py-2 text-right">Tổng</th>
                      <th className="px-3 py-2 text-right">Bì</th>
                      <th className="px-3 py-2 text-right">Tịnh (kg)</th>
                      <th className="px-3 py-2 text-right">Đơn giá</th>
                      <th className="px-3 py-2 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
                    {livePo.items.map((it) => {
                      const prd = state.products.find((p) => p.id === it.productId);
                      return (
                        <tr key={it.id}>
                          <td className="px-3 py-2 font-semibold">{prd?.nameVi}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{formatNumber(it.grossKg)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{formatNumber(it.tareKg)}</td>
                          <td className="px-3 py-2 text-right tabular-nums font-bold">{formatNumber(it.netKg)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{formatVND(it.unitPriceVnd)}</td>
                          <td className="px-3 py-2 text-right tabular-nums font-bold">{formatVND(it.lineTotalVnd)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-4 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] space-y-1.5 tabular-nums">
                <div className="flex justify-between"><span>Tổng tiền hàng:</span><span className="font-semibold">{formatVND(livePo.subtotalVnd)}</span></div>
                <div className="flex justify-between"><span>Khấu trừ hợp lệ:</span><span>-{formatVND(livePo.deductionVnd)}</span></div>
                <div className="flex justify-between text-sm font-bold pt-1 border-t border-[#E2E8E0] dark:border-[#1F382C]">
                  <span>Tiền phải thanh toán:</span>
                  <span className="text-[#103D2C] dark:text-[#F5D78E]">{formatVND(livePo.payableTotalVnd)}</span>
                </div>
                <div className="flex justify-between"><span>Đã thanh toán:</span><span>{formatVND(livePo.paidAmountVnd)}</span></div>
                <div className="flex justify-between"><span>Công nợ còn lại:</span><span className="font-semibold text-[#DC2626]">{formatVND(livePo.debtAmountVnd)}</span></div>
                {livePo.overpaymentVnd > 0 && (
                  <div className="flex justify-between text-[#2563EB]"><span>Thanh toán thừa:</span><span>{formatVND(livePo.overpaymentVnd)}</span></div>
                )}
              </div>

              {/* Workflow Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8E0] dark:border-[#1F382C] no-print">
                {livePo.status === 'Nháp' && (
                  <button
                    type="button"
                    onClick={() => advancePurchaseOrderStatus(livePo.id, 'Chờ duyệt')}
                    className="px-3 py-2 rounded-lg bg-[#2563EB] text-white font-semibold"
                  >
                    Gửi duyệt
                  </button>
                )}
                {livePo.status === 'Chờ duyệt' && (
                  <button
                    type="button"
                    onClick={() => advancePurchaseOrderStatus(livePo.id, 'Đã xác nhận')}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#16A34A] text-white font-semibold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Xác nhận thu mua</span>
                  </button>
                )}
                {!livePo.inventoryPosted && (livePo.status === 'Đã xác nhận' || livePo.status === 'Chờ kiểm tra chất lượng') && (
                  <button
                    type="button"
                    onClick={() => receivePurchaseOrderToWarehouse(livePo.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#103D2C] text-white font-semibold"
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>Xác nhận Nhập kho & Tạo lô QC</span>
                  </button>
                )}
                {livePo.inventoryPosted && livePo.status !== 'Hoàn tất' && (
                  <button
                    type="button"
                    onClick={() => advancePurchaseOrderStatus(livePo.id, 'Hoàn tất')}
                    className="px-3 py-2 rounded-lg bg-[#398D45] text-white font-semibold"
                  >
                    Đánh dấu Hoàn tất
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In phiếu</span>
                </button>
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Create PO Modal */}
      <Modal
        open={openCreatePo}
        onClose={() => setOpenCreatePo(false)}
        title="Lập Phiếu Thu Mua & Cân Hàng"
        subtitle="Công thức tự động: Tịnh = Tổng - Bì · Thành tiền = Tịnh x Đơn giá."
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setOpenCreatePo(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button type="button" onClick={() => handleSavePo(true)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#103D2C] text-[#103D2C] dark:text-[#8BC34A]">Lưu nháp</button>
            <button type="button" onClick={() => handleSavePo(false)} className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white">Gửi duyệt phiếu</button>
          </>
        }
      >
        <div className="space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="font-semibold block mb-1">Nhà cung cấp</label>
              <select value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Vùng trồng</label>
              <select value={poForm.growingAreaId} onChange={(e) => setPoForm({ ...poForm, growingAreaId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.growingAreas.map((g) => <option key={g.id} value={g.id}>{g.internalCode} - {g.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Kho tiếp nhận</label>
              <select value={poForm.warehouseId} onChange={(e) => setPoForm({ ...poForm, warehouseId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Thanh toán</label>
              <select value={poForm.paymentMethod} onChange={(e) => setPoForm({ ...poForm, paymentMethod: e.target.value as PurchaseOrder['paymentMethod'] })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                <option value="Chuyển khoản">Chuyển khoản</option>
                <option value="Tiền mặt">Tiền mặt</option>
                <option value="Công nợ 15 ngày">Công nợ 15 ngày</option>
                <option value="Công nợ 30 ngày">Công nợ 30 ngày</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold">Chi tiết hàng hóa cân thu mua</span>
              <button
                type="button"
                onClick={() =>
                  setPoDraftItems((prev) => [
                    ...prev,
                    {
                      productId: state.products[1]?.id || state.products[0].id,
                      grossKg: 320,
                      tareKg: 20,
                      unitPriceVnd: state.products[1]?.purchasePriceVnd || 65000,
                      notes: '',
                    },
                  ])
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F4F8F0] dark:bg-[#1A3127] text-[#103D2C] dark:text-[#8BC34A] font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm dòng sản phẩm</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-[#E2E8E0] dark:border-[#1F382C] rounded-lg">
              <table className="w-full text-left">
                <thead className="bg-[#F4F8F0] dark:bg-[#0E1C15]">
                  <tr>
                    <th className="px-3 py-2">Sản phẩm</th>
                    <th className="px-3 py-2">KL Tổng (kg)</th>
                    <th className="px-3 py-2">KL Bì (kg)</th>
                    <th className="px-3 py-2 text-right">KL Tịnh (kg)</th>
                    <th className="px-3 py-2">Đơn giá (VNĐ)</th>
                    <th className="px-3 py-2 text-right">Thành tiền</th>
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
                  {poDraftItems.map((row, idx) => {
                    const calc = calcPurchaseItem(row.grossKg, row.tareKg, row.unitPriceVnd);
                    return (
                      <tr key={idx}>
                        <td className="px-2 py-2">
                          <select
                            value={row.productId}
                            onChange={(e) => {
                              const prd = state.products.find((p) => p.id === e.target.value);
                              setPoDraftItems((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? { ...r, productId: e.target.value, unitPriceVnd: prd?.purchasePriceVnd || r.unitPriceVnd }
                                    : r
                                )
                              );
                            }}
                            className="w-48 px-2 py-1.5 rounded border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
                          >
                            {state.products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.nameVi}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            value={row.grossKg}
                            onChange={(e) =>
                              setPoDraftItems((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, grossKg: Math.max(0, Number(e.target.value)) } : r))
                              )
                            }
                            className="w-24 px-2 py-1.5 rounded border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            value={row.tareKg}
                            onChange={(e) =>
                              setPoDraftItems((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, tareKg: Math.max(0, Number(e.target.value)) } : r))
                              )
                            }
                            className={`w-20 px-2 py-1.5 rounded border bg-transparent tabular-nums ${
                              calc.isInvalidTare ? 'border-[#DC2626] text-[#DC2626]' : 'border-[#E2E8E0] dark:border-[#1F382C]'
                            }`}
                          />
                          {calc.isInvalidTare && <div className="text-[10px] text-[#DC2626]">Bì &gt; Tổng!</div>}
                        </td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums">{formatNumber(calc.netKg)}</td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            value={row.unitPriceVnd}
                            onChange={(e) =>
                              setPoDraftItems((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, unitPriceVnd: Math.max(0, Number(e.target.value)) } : r))
                              )
                            }
                            className="w-28 px-2 py-1.5 rounded border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums">{formatVND(calc.lineTotalVnd)}</td>
                        <td className="px-2 py-2">
                          {poDraftItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setPoDraftItems((prev) => prev.filter((_, i) => i !== idx))}
                              className="p-1 text-[#DC2626] hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15]">
            <div>
              <label className="font-semibold block mb-1">Khoản khấu trừ hợp lệ (VNĐ)</label>
              <input
                type="number"
                min={0}
                value={poForm.deductionVnd}
                onChange={(e) => setPoForm({ ...poForm, deductionVnd: Math.max(0, Number(e.target.value)) })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B] tabular-nums"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">Số tiền đã thanh toán (VNĐ)</label>
              <input
                type="number"
                min={0}
                value={poForm.paidAmountVnd}
                onChange={(e) => setPoForm({ ...poForm, paidAmountVnd: Math.max(0, Number(e.target.value)) })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B] tabular-nums"
              />
            </div>
            <div className="space-y-1 tabular-nums flex flex-col justify-center">
              <div className="flex justify-between"><span>Phải thanh toán:</span><strong>{formatVND(poSummary.payableTotalVnd)}</strong></div>
              <div className="flex justify-between"><span>Công nợ còn lại:</span><strong className="text-[#DC2626]">{formatVND(poSummary.debtAmountVnd)}</strong></div>
              {poSummary.overpaymentVnd > 0 && (
                <div className="flex justify-between text-[#2563EB]"><span>Thanh toán thừa:</span><strong>{formatVND(poSummary.overpaymentVnd)}</strong></div>
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
