import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  LayoutGrid,
  List,
  PackageCheck,
  Plus,
  Printer,
  XCircle,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { Customer, Product, Quotation, SalesOrder } from '../../types/erp';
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
  calcAvailableStock,
  formatDateVN,
  formatNumber,
  formatUSD,
  formatVND,
} from '../../utils/formulas';

export const SalesModule: React.FC<{
  subView: 'products' | 'quotations' | 'sales-orders' | 'customers';
}> = ({ subView }) => {
  const {
    state,
    addProduct,
    addCustomer,
    createQuotation,
    convertQuotationToOrder,
    createSalesOrder,
    confirmAndReserveSalesOrder,
    cancelSalesOrder,
    issueGoodsForSalesOrder,
  } = useErp();

  const [prdView, setPrdView] = useState<'grid' | 'table'>('grid');
  const [selectedPrd, setSelectedPrd] = useState<Product | null>(null);
  const [openAddPrd, setOpenAddPrd] = useState(false);
  const [prdForm, setPrdForm] = useState({
    sku: `SP-${state.products.length + 1}`,
    nameVi: '',
    nameEn: '',
    category: 'Trái cây tươi',
    variety: '',
    origin: 'Tiền Giang',
    purchasePriceVnd: 50000,
    wholesalePriceVnd: 72000,
    dealerPriceVnd: 68000,
    retailPriceVnd: 88000,
    exportPriceUsd: 3.2,
  });

  // Quotation Modal
  const [openQuoteModal, setOpenQuoteModal] = useState(false);
  const [quoteForm, setQuoteForm] = useState({
    customerId: state.customers[0]?.id || '',
    channel: 'B2B' as Quotation['channel'],
    productId: state.products[0]?.id || '',
    quantityKg: 500,
    unitPriceVnd: state.products[0]?.wholesalePriceVnd || 108000,
    discountPct: 0,
    paymentTerms: 'Thanh toán 50% cọc, 50% khi nhận hàng',
    deliveryTerms: 'Giao tại kho bên mua',
    notes: '',
  });

  // Sales Order Modal & Drawer
  const [openOrderModal, setOpenOrderModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);
  const [orderForm, setOrderForm] = useState({
    customerId: state.customers[0]?.id || '',
    warehouseId: state.warehouses[2]?.id || 'wh-cold',
    channel: 'B2B' as SalesOrder['channel'],
    productId: state.products[0]?.id || '',
    quantityKg: 300,
    unitPriceVnd: state.products[0]?.wholesalePriceVnd || 108000,
    shippingFeeVnd: 450000,
    paidAmountVnd: 0,
    notes: '',
  });

  // Customer Modal
  const [openCusModal, setOpenCusModal] = useState(false);
  const [cusForm, setCusForm] = useState({
    name: '',
    companyName: '',
    group: 'Đại lý' as Customer['group'],
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    country: 'Việt Nam',
  });

  const productStockMap = useMemo(() => {
    const map: Record<string, number> = {};
    state.products.forEach((p) => {
      map[p.id] = state.inventoryLots
        .filter((l) => l.productId === p.id)
        .reduce((s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled), 0);
    });
    return map;
  }, [state.products, state.inventoryLots]);

  if (subView === 'products') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Danh mục Sản phẩm Nông sản (30+ SKU)"
          subtitle="Quản lý quy cách, giá bán lẻ, bán sỉ, đại lý, xuất khẩu và tồn kho khả dụng theo từng sản phẩm."
          actions={
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B] p-0.5">
                <button type="button" onClick={() => setPrdView('grid')} className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1 ${prdView === 'grid' ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'}`}>
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Thẻ</span>
                </button>
                <button type="button" onClick={() => setPrdView('table')} className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1 ${prdView === 'table' ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'}`}>
                  <List className="w-3.5 h-3.5" />
                  <span>Bảng</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setOpenAddPrd(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm sản phẩm</span>
              </button>
            </div>
          }
        />

        {prdView === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {state.products.map((p) => {
              const avail = productStockMap[p.id] || 0;
              return (
                <div key={p.id} className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] overflow-hidden flex flex-col">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.nameVi} className="w-full h-36 object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-36 bg-gradient-to-br from-[#103D2C] to-[#398D45] flex flex-col justify-end p-4 text-white">
                      <span className="font-mono text-[11px] text-[#F5D78E]">{p.sku}</span>
                      <span className="text-sm font-bold">{p.nameVi}</span>
                    </div>
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                        <span className="font-mono font-semibold">{p.sku}</span>
                        <span>{p.origin}</span>
                      </div>
                      <h3 className="text-sm font-bold mt-1">{p.nameVi}</h3>
                      <p className="text-xs text-[#64748B] mt-0.5 line-clamp-2">{p.shortDesc}</p>
                    </div>
                    <div className="pt-3 border-t border-[#E2E8E0] dark:border-[#1F382C] space-y-1 text-xs tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Giá sỉ / XK:</span>
                        <span className="font-bold text-[#103D2C] dark:text-[#F5D78E]">
                          {formatVND(p.wholesalePriceVnd)} · {formatUSD(p.exportPriceUsd)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Khả dụng:</span>
                        <span className={`font-semibold ${avail > 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                          {formatNumber(avail)} kg
                        </span>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setSelectedPrd(p)}
                          className="flex-1 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] font-semibold hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127]"
                        >
                          Chi tiết
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setQuoteForm((prev) => ({ ...prev, productId: p.id, unitPriceVnd: p.wholesalePriceVnd }));
                            setOpenQuoteModal(true);
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-[#103D2C] text-white font-semibold"
                        >
                          Báo giá
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <DataTable
            data={state.products}
            searchFilter={(p, q) => p.sku.toLowerCase().includes(q) || p.nameVi.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)}
            columns={[
              { key: 'sku', label: 'SKU', sortValue: (p) => p.sku, render: (p) => <span className="font-mono text-xs font-bold">{p.sku}</span> },
              {
                key: 'name',
                label: 'Tên sản phẩm',
                sortValue: (p) => p.nameVi,
                render: (p) => (
                  <div>
                    <div className="font-semibold">{p.nameVi}</div>
                    <div className="text-xs text-[#64748B]">{p.category} · {p.origin}</div>
                  </div>
                ),
              },
              { key: 'ws', label: 'Giá bán sỉ', align: 'right', render: (p) => <span className="tabular-nums text-xs">{formatVND(p.wholesalePriceVnd)}</span> },
              { key: 'dl', label: 'Giá đại lý', align: 'right', render: (p) => <span className="tabular-nums text-xs">{formatVND(p.dealerPriceVnd)}</span> },
              { key: 'ex', label: 'Giá XK', align: 'right', render: (p) => <span className="tabular-nums text-xs font-semibold">{formatUSD(p.exportPriceUsd)}</span> },
              { key: 'avail', label: 'Khả dụng', align: 'right', render: (p) => <span className="tabular-nums font-bold text-xs">{formatNumber(productStockMap[p.id] || 0)} kg</span> },
              { key: 'st', label: 'Trạng thái', render: (p) => <StatusLabel text={p.status} tone="green" /> },
            ]}
            onRowClick={(p) => setSelectedPrd(p)}
          />
        )}

        <Drawer open={Boolean(selectedPrd)} onClose={() => setSelectedPrd(null)} title={selectedPrd?.nameVi || ''} subtitle={selectedPrd ? `${selectedPrd.sku} · ${selectedPrd.nameEn}` : ''}>
          {selectedPrd && (
            <div className="space-y-4 text-xs">
              <p className="text-sm">{selectedPrd.description}</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                  <div className="text-[#64748B]">Quy cách đóng gói</div>
                  <div className="font-semibold mt-0.5">{selectedPrd.packagingSpec} ({selectedPrd.kgPerBox} kg/đơn vị)</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                  <div className="text-[#64748B]">Ngưỡng bảo quản</div>
                  <div className="font-semibold mt-0.5 tabular-nums">
                    {selectedPrd.coldStorageMinTemp}°C đến {selectedPrd.coldStorageMaxTemp}°C · {selectedPrd.fifoMode}
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] space-y-1.5 tabular-nums">
                <div className="flex justify-between"><span>Giá bán lẻ:</span><strong>{formatVND(selectedPrd.retailPriceVnd)}</strong></div>
                <div className="flex justify-between"><span>Giá bán sỉ:</span><strong>{formatVND(selectedPrd.wholesalePriceVnd)}</strong></div>
                <div className="flex justify-between"><span>Giá đại lý:</span><strong>{formatVND(selectedPrd.dealerPriceVnd)}</strong></div>
                <div className="flex justify-between"><span>Giá xuất khẩu:</span><strong>{formatUSD(selectedPrd.exportPriceUsd)}/kg</strong></div>
              </div>
            </div>
          )}
        </Drawer>

        <Modal
          open={openAddPrd}
          onClose={() => setOpenAddPrd(false)}
          title="Thêm Sản phẩm mới"
          footer={
            <>
              <button type="button" onClick={() => setOpenAddPrd(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  if (!prdForm.nameVi.trim()) return;
                  addProduct({
                    organizationId: state.organization.id,
                    sku: prdForm.sku,
                    code: prdForm.sku,
                    nameVi: prdForm.nameVi,
                    nameEn: prdForm.nameEn || prdForm.nameVi,
                    category: prdForm.category,
                    variety: prdForm.variety || 'Tiêu chuẩn',
                    origin: prdForm.origin,
                    grade: 'Loại A',
                    baseUnit: 'kg',
                    kgPerBox: 10,
                    packagingSpec: 'Thùng carton 10kg',
                    shortDesc: `${prdForm.nameVi} từ ${prdForm.origin}`,
                    description: `${prdForm.nameVi} đạt chuẩn thu mua NASANI.`,
                    purchasePriceVnd: prdForm.purchasePriceVnd,
                    retailPriceVnd: prdForm.retailPriceVnd,
                    wholesalePriceVnd: prdForm.wholesalePriceVnd,
                    dealerPriceVnd: prdForm.dealerPriceVnd,
                    exportPriceUsd: prdForm.exportPriceUsd,
                    minStockKg: 1000,
                    fifoMode: 'FEFO',
                    coldStorageMinTemp: 8,
                    coldStorageMaxTemp: 14,
                    coldStorageMinHumidity: 80,
                    coldStorageMaxHumidity: 90,
                    status: 'Đang kinh doanh',
                  });
                  setOpenAddPrd(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Lưu sản phẩm
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold block mb-1">SKU</label>
              <input value={prdForm.sku} onChange={(e) => setPrdForm({ ...prdForm, sku: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Danh mục</label>
              <input value={prdForm.category} onChange={(e) => setPrdForm({ ...prdForm, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Tên sản phẩm tiếng Việt *</label>
              <input value={prdForm.nameVi} onChange={(e) => setPrdForm({ ...prdForm, nameVi: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Giá bán sỉ (VNĐ)</label>
              <input type="number" min={0} value={prdForm.wholesalePriceVnd} onChange={(e) => setPrdForm({ ...prdForm, wholesalePriceVnd: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Giá xuất khẩu (USD)</label>
              <input type="number" step="0.1" min={0} value={prdForm.exportPriceUsd} onChange={(e) => setPrdForm({ ...prdForm, exportPriceUsd: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  if (subView === 'quotations') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Quản lý Báo giá B2B / Đại lý / Xuất khẩu"
          subtitle="Mỗi báo giá chỉ chuyển đổi thành tối đa một đơn hàng bán."
          actions={
            <button
              type="button"
              onClick={() => setOpenQuoteModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo báo giá mới</span>
            </button>
          }
        />

        <DataTable
          data={state.quotations}
          searchFilter={(q, query) => {
            const cus = state.customers.find((c) => c.id === q.customerId);
            return q.code.toLowerCase().includes(query) || Boolean(cus?.name.toLowerCase().includes(query));
          }}
          columns={[
            {
              key: 'code',
              label: 'Mã báo giá',
              sortValue: (q) => q.code,
              render: (q) => (
                <div>
                  <div className="font-mono font-bold text-xs">{q.code}</div>
                  <div className="text-[11px] text-[#64748B]">{formatDateVN(q.createdDate)} · HSD: {formatDateVN(q.validUntil)}</div>
                </div>
              ),
            },
            {
              key: 'cus',
              label: 'Khách hàng & Kênh',
              render: (q) => (
                <div>
                  <div className="font-semibold">{state.customers.find((c) => c.id === q.customerId)?.name}</div>
                  <div className="text-xs text-[#64748B]">Kênh: {q.channel}</div>
                </div>
              ),
            },
            { key: 'total', label: 'Tổng giá trị', align: 'right', sortValue: (q) => q.totalVnd, render: (q) => <span className="font-bold tabular-nums">{formatVND(q.totalVnd)}</span> },
            { key: 'status', label: 'Trạng thái', render: (q) => <StatusLabel text={q.status} tone={inferStatusTone(q.status)} /> },
            {
              key: 'act',
              label: 'Chuyển đơn hàng',
              render: (q) =>
                q.convertedOrderId ? (
                  <span className="text-xs font-mono text-[#64748B]">Đã chuyển đơn</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => convertQuotationToOrder(q.id, state.warehouses[2]?.id || 'wh-cold')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
                  >
                    <span>Tạo đơn hàng</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ),
            },
          ]}
        />

        <Modal
          open={openQuoteModal}
          onClose={() => setOpenQuoteModal(false)}
          title="Tạo Báo giá mới"
          footer={
            <>
              <button type="button" onClick={() => setOpenQuoteModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  const lineTotal = Math.round(quoteForm.quantityKg * quoteForm.unitPriceVnd * (1 - quoteForm.discountPct / 100));
                  createQuotation({
                    organizationId: state.organization.id,
                    customerId: quoteForm.customerId,
                    channel: quoteForm.channel,
                    createdDate: new Date().toISOString().slice(0, 10),
                    validUntil: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
                    items: [
                      {
                        id: `qi-${Date.now()}`,
                        productId: quoteForm.productId,
                        quantityKg: quoteForm.quantityKg,
                        unit: 'kg',
                        unitPriceVnd: quoteForm.unitPriceVnd,
                        discountPct: quoteForm.discountPct,
                        lineTotalVnd: lineTotal,
                      },
                    ],
                    totalVnd: lineTotal,
                    paymentTerms: quoteForm.paymentTerms,
                    deliveryTerms: quoteForm.deliveryTerms,
                    status: 'Đã gửi',
                    notes: quoteForm.notes,
                  });
                  setOpenQuoteModal(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Lưu & Gửi báo giá
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Khách hàng</label>
              <select value={quoteForm.customerId} onChange={(e) => setQuoteForm({ ...quoteForm, customerId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Sản phẩm</label>
              <select
                value={quoteForm.productId}
                onChange={(e) => {
                  const p = state.products.find((x) => x.id === e.target.value);
                  setQuoteForm({ ...quoteForm, productId: e.target.value, unitPriceVnd: p?.wholesalePriceVnd || 0 });
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
              >
                {state.products.map((p) => <option key={p.id} value={p.id}>{p.nameVi}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Số lượng (kg)</label>
              <input type="number" min={1} value={quoteForm.quantityKg} onChange={(e) => setQuoteForm({ ...quoteForm, quantityKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Đơn giá (VNĐ/kg)</label>
              <input type="number" min={0} step={1000} value={quoteForm.unitPriceVnd} onChange={(e) => setQuoteForm({ ...quoteForm, unitPriceVnd: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  if (subView === 'customers') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Quản lý Khách hàng, Đại lý & Nhà phân phối"
          subtitle="Danh sách 80+ khách hàng B2B, đại lý, siêu thị, nhà hàng và đối tác xuất khẩu."
          actions={
            <button
              type="button"
              onClick={() => setOpenCusModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm khách hàng</span>
            </button>
          }
        />

        <DataTable
          data={state.customers}
          searchFilter={(c, q) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)}
          columns={[
            { key: 'code', label: 'Mã KH', sortValue: (c) => c.code, render: (c) => <span className="font-mono font-semibold text-xs">{c.code}</span> },
            {
              key: 'name',
              label: 'Khách hàng / Doanh nghiệp',
              sortValue: (c) => c.name,
              render: (c) => (
                <div>
                  <div className="font-semibold">{c.name}</div>
                  <div className="text-xs text-[#64748B]">{c.group} · {c.country} · {c.phone}</div>
                </div>
              ),
            },
            { key: 'vol', label: 'Sản lượng DK', align: 'right', render: (c) => <span className="tabular-nums text-xs">{formatNumber(c.expectedVolumeKg)} kg</span> },
            { key: 'debt', label: 'Công nợ phải thu', align: 'right', sortValue: (c) => c.currentReceivableVnd, render: (c) => <span className="font-bold tabular-nums text-xs">{formatVND(c.currentReceivableVnd)}</span> },
            { key: 'pic', label: 'Phụ trách', render: (c) => <span className="text-xs">{c.salesPic}</span> },
          ]}
        />

        <Modal
          open={openCusModal}
          onClose={() => setOpenCusModal(false)}
          title="Thêm Khách hàng / Đại lý mới"
          footer={
            <>
              <button type="button" onClick={() => setOpenCusModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  if (!cusForm.name.trim()) return;
                  addCustomer({
                    organizationId: state.organization.id,
                    code: `KH-${String(state.customers.length + 1).padStart(3, '0')}`,
                    name: cusForm.name,
                    companyName: cusForm.companyName || cusForm.name,
                    group: cusForm.group,
                    contactPerson: cusForm.contactPerson || cusForm.name,
                    phone: cusForm.phone || '0909123456',
                    email: cusForm.email || 'khach@partner.demo',
                    address: cusForm.address || 'TP. Hồ Chí Minh',
                    country: cusForm.country,
                    productNeeds: ['Sầu riêng Ri6'],
                    expectedVolumeKg: 5000,
                    leadSource: 'Direct B2B',
                    salesPic: 'Phan Thanh Trúc',
                    currentReceivableVnd: 0,
                  });
                  setOpenCusModal(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Lưu khách hàng
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Tên khách hàng / Doanh nghiệp *</label>
              <input value={cusForm.name} onChange={(e) => setCusForm({ ...cusForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Nhóm khách hàng</label>
              <select value={cusForm.group} onChange={(e) => setCusForm({ ...cusForm, group: e.target.value as Customer['group'] })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                <option value="Đại lý">Đại lý</option>
                <option value="Nhà phân phối">Nhà phân phối</option>
                <option value="Siêu thị">Siêu thị</option>
                <option value="Khách hàng mua sỉ">Khách hàng mua sỉ</option>
                <option value="Nhà nhập khẩu">Nhà nhập khẩu</option>
                <option value="Khách hàng lẻ">Khách hàng lẻ</option>
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Số điện thoại</label>
              <input value={cusForm.phone} onChange={(e) => setCusForm({ ...cusForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  // Sales Orders
  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý Đơn hàng Bán (Sales Orders)"
        subtitle="Quy trình chặt chẽ: Đơn mới -> Xác nhận & Giữ tồn -> Xuất kho trừ tồn thực (chỉ khi lô đạt QC)."
        actions={
          <button
            type="button"
            onClick={() => setOpenOrderModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo đơn hàng mới</span>
          </button>
        }
      />

      <DataTable
        data={state.salesOrders}
        searchFilter={(o, q) => {
          const cus = state.customers.find((c) => c.id === o.customerId);
          return o.code.toLowerCase().includes(q) || Boolean(cus?.name.toLowerCase().includes(q));
        }}
        searchPlaceholder="Tìm mã đơn DH-..., tên khách hàng..."
        onRowClick={(o) => setSelectedOrder(o)}
        columns={[
          {
            key: 'code',
            label: 'Mã đơn & Ngày',
            sortValue: (o) => o.code,
            render: (o) => (
              <div>
                <div className="font-mono font-bold text-xs">{o.code}</div>
                <div className="text-[11px] text-[#64748B]">{formatDateVN(o.orderDate)} · {o.channel}</div>
              </div>
            ),
          },
          {
            key: 'cus',
            label: 'Khách hàng',
            render: (o) => <span className="font-semibold">{state.customers.find((c) => c.id === o.customerId)?.name}</span>,
          },
          {
            key: 'qty',
            label: 'Sản lượng',
            align: 'right',
            render: (o) => <span className="tabular-nums text-xs">{formatNumber(o.items.reduce((s, it) => s + it.quantityKg, 0))} kg</span>,
          },
          {
            key: 'total',
            label: 'Tổng thanh toán',
            align: 'right',
            sortValue: (o) => o.grandTotalVnd,
            render: (o) => (
              <div>
                <div className="font-bold tabular-nums">{formatVND(o.grandTotalVnd)}</div>
                <div className="text-[11px] text-[#64748B] tabular-nums">Nợ: {formatVND(o.debtAmountVnd)}</div>
              </div>
            ),
          },
          { key: 'res', label: 'Giữ / Xuất kho', render: (o) => <StatusLabel text={o.goodsIssued ? 'Đã xuất kho' : o.stockReserved ? 'Đã giữ tồn' : 'Chưa giữ kho'} tone={o.goodsIssued ? 'green' : o.stockReserved ? 'blue' : 'slate'} /> },
          { key: 'status', label: 'Trạng thái', sortValue: (o) => o.status, render: (o) => <StatusLabel text={o.status} tone={inferStatusTone(o.status)} /> },
        ]}
      />

      {/* Order Detail Drawer */}
      <Drawer
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Đơn hàng ${selectedOrder?.code || ''}`}
        subtitle={selectedOrder ? `Ngày đặt: ${formatDateVN(selectedOrder.orderDate)} · Kênh ${selectedOrder.channel}` : ''}
      >
        {selectedOrder && (() => {
          const live = state.salesOrders.find((x) => x.id === selectedOrder.id) || selectedOrder;
          const cus = state.customers.find((c) => c.id === live.customerId);
          return (
            <div className="space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] flex justify-between items-center">
                <div>
                  <div className="font-bold text-sm">{cus?.name}</div>
                  <div className="text-[#64748B]">{cus?.address} · {cus?.phone}</div>
                </div>
                <StatusLabel text={live.status} tone={inferStatusTone(live.status)} />
              </div>

              <div className="border border-[#E2E8E0] dark:border-[#1F382C] rounded-lg overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-[#F4F8F0] dark:bg-[#0E1C15]">
                    <tr>
                      <th className="px-3 py-2">Sản phẩm</th>
                      <th className="px-3 py-2">Lô phân bổ</th>
                      <th className="px-3 py-2 text-right">SL (kg)</th>
                      <th className="px-3 py-2 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
                    {live.items.map((it) => {
                      const prd = state.products.find((p) => p.id === it.productId);
                      const lot = state.inventoryLots.find((l) => l.id === it.lotId);
                      return (
                        <tr key={it.id}>
                          <td className="px-3 py-2 font-semibold">{prd?.nameVi}</td>
                          <td className="px-3 py-2 font-mono">{lot?.lotCode || 'Chờ phân bổ FIFO'}</td>
                          <td className="px-3 py-2 text-right tabular-nums">{formatNumber(it.quantityKg)}</td>
                          <td className="px-3 py-2 text-right tabular-nums font-bold">{formatVND(it.lineTotalVnd)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="p-4 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] space-y-1.5 tabular-nums">
                <div className="flex justify-between"><span>Tiền hàng:</span><span>{formatVND(live.subtotalVnd)}</span></div>
                <div className="flex justify-between"><span>Phí giao hàng:</span><span>{formatVND(live.shippingFeeVnd)}</span></div>
                <div className="flex justify-between text-sm font-bold pt-1 border-t border-[#E2E8E0] dark:border-[#1F382C]">
                  <span>Tổng thanh toán:</span><span>{formatVND(live.grandTotalVnd)}</span>
                </div>
                <div className="flex justify-between"><span>Đã thanh toán:</span><span>{formatVND(live.paidAmountVnd)}</span></div>
                <div className="flex justify-between"><span>Công nợ còn lại:</span><strong className="text-[#DC2626]">{formatVND(live.debtAmountVnd)}</strong></div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8E0] dark:border-[#1F382C] no-print">
                {!live.stockReserved && !live.goodsIssued && live.status !== 'Đã hủy' && (
                  <button
                    type="button"
                    onClick={() => confirmAndReserveSalesOrder(live.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white font-semibold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Xác nhận & Giữ tồn kho</span>
                  </button>
                )}
                {live.stockReserved && !live.goodsIssued && (
                  <button
                    type="button"
                    onClick={() => issueGoodsForSalesOrder(live.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#103D2C] text-white font-semibold"
                  >
                    <PackageCheck className="w-3.5 h-3.5" />
                    <span>Xuất kho giao đơn</span>
                  </button>
                )}
                {!live.goodsIssued && live.status !== 'Đã hủy' && (
                  <button
                    type="button"
                    onClick={() => cancelSalesOrder(live.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DC2626] text-[#DC2626] font-semibold"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Hủy đơn & Trả tồn giữ</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] font-semibold"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In phiếu giao hàng</span>
                </button>
              </div>
            </div>
          );
        })()}
      </Drawer>

      {/* Create Sales Order Modal */}
      <Modal
        open={openOrderModal}
        onClose={() => setOpenOrderModal(false)}
        title="Tạo Đơn hàng Bán mới"
        footer={
          <>
            <button type="button" onClick={() => setOpenOrderModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button
              type="button"
              onClick={() => {
                const sub = orderForm.quantityKg * orderForm.unitPriceVnd;
                const grand = sub + orderForm.shippingFeeVnd;
                const res = createSalesOrder({
                  organizationId: state.organization.id,
                  branchId: state.activeBranchId === 'all' ? 'br-hcm' : state.activeBranchId,
                  customerId: orderForm.customerId,
                  warehouseId: orderForm.warehouseId,
                  channel: orderForm.channel,
                  orderDate: new Date().toISOString().slice(0, 10),
                  items: [
                    {
                      id: `soi-${Date.now()}`,
                      productId: orderForm.productId,
                      quantityKg: orderForm.quantityKg,
                      unit: 'kg',
                      unitPriceVnd: orderForm.unitPriceVnd,
                      discountPct: 0,
                      lineTotalVnd: sub,
                    },
                  ],
                  subtotalVnd: sub,
                  taxVnd: 0,
                  shippingFeeVnd: orderForm.shippingFeeVnd,
                  grandTotalVnd: grand,
                  paidAmountVnd: orderForm.paidAmountVnd,
                  debtAmountVnd: Math.max(0, grand - orderForm.paidAmountVnd),
                  status: 'Đơn mới',
                  notes: orderForm.notes,
                });
                if (res.ok) setOpenOrderModal(false);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              Tạo đơn hàng
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="font-semibold block mb-1">Khách hàng</label>
            <select value={orderForm.customerId} onChange={(e) => setOrderForm({ ...orderForm, customerId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {state.customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Sản phẩm</label>
            <select
              value={orderForm.productId}
              onChange={(e) => {
                const p = state.products.find((x) => x.id === e.target.value);
                setOrderForm({ ...orderForm, productId: e.target.value, unitPriceVnd: p?.wholesalePriceVnd || 0 });
              }}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
            >
              {state.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nameVi} (Khả dụng: {formatNumber(productStockMap[p.id] || 0)} kg)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Số lượng đặt (kg)</label>
            <input type="number" min={1} value={orderForm.quantityKg} onChange={(e) => setOrderForm({ ...orderForm, quantityKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Đơn giá (VNĐ/kg)</label>
            <input type="number" min={0} step={1000} value={orderForm.unitPriceVnd} onChange={(e) => setOrderForm({ ...orderForm, unitPriceVnd: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
