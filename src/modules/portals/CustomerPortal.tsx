import React, { useMemo, useState } from 'react';
import { Lock, QrCode, ShoppingCart, Truck } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PageHeader, StatusLabel, inferStatusTone } from '../../components/ui';
import { calcAvailableStock, formatDateVN, formatNumber, formatVND } from '../../utils/formulas';

export const CustomerPortal: React.FC<{ onOpenTrace: (code: string) => void }> = ({ onOpenTrace }) => {
  const { state, activeUser, createSalesOrder, createCrmLead } = useErp();
  const [tab, setTab] = useState<'catalog' | 'orders' | 'quote' | 'qr'>('catalog');
  const [traceCode, setTraceCode] = useState(state.inventoryLots[0]?.traceCode || 'NASANI-TRACE-2027-000001');
  const [feedbackText, setFeedbackText] = useState('');

  const myCustomerId = activeUser.linkedCustomerId || state.customers[0]?.id;
  const myCustomer = state.customers.find((c) => c.id === myCustomerId);
  const myOrders = useMemo(
    () => state.salesOrders.filter((o) => o.customerId === myCustomerId),
    [state.salesOrders, myCustomerId]
  );
  const myDebt = myOrders.filter((o) => o.status !== 'Đã hủy').reduce((s, o) => s + o.debtAmountVnd, 0);

  const isDealer = myCustomer?.group === 'Đại lý' || myCustomer?.group === 'Nhà phân phối';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cổng Khách hàng & Đại lý (Customer Portal)"
        subtitle={`Tài khoản: ${myCustomer?.name || activeUser.fullName} · Áp dụng bảng giá ${isDealer ? 'Đại lý / Nhà phân phối' : 'Bán sỉ B2B'}.`}
      />

      <div className="p-3 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-[#64748B]">
          <Lock className="w-4 h-4 text-[#398D45] shrink-0" />
          <span>Phân quyền bảo mật: Chỉ xem đơn hàng, công nợ và tài liệu được cấp quyền của chính tài khoản này.</span>
        </div>
        <div className="font-bold tabular-nums text-[#103D2C] dark:text-[#F5D78E]">
          Công nợ của bạn: {formatVND(myDebt)}
        </div>
      </div>

      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] text-xs w-fit">
        {(
          [
            ['catalog', 'Danh mục & Đặt hàng'],
            ['orders', 'Đơn hàng & Giao nhận'],
            ['qr', 'Tra cứu QR Code'],
            ['quote', 'Yêu cầu báo giá / Hỗ trợ'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-3.5 py-2 rounded-lg font-semibold ${tab === k ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'}`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'catalog' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.products.slice(0, 12).map((p) => {
            const tierPrice = isDealer ? p.dealerPriceVnd : p.wholesalePriceVnd;
            const avail = state.inventoryLots
              .filter((l) => l.productId === p.id)
              .reduce((s, l) => s + calcAvailableStock(l.onHandKg, l.reservedKg, l.quarantinedKg, l.qcStatus, l.recalled), 0);
            return (
              <div key={p.id} className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[11px] font-mono text-[#398D45]">{p.sku} · {p.origin}</div>
                  <div className="text-sm font-bold mt-0.5">{p.nameVi}</div>
                  <div className="text-xs text-[#64748B] mt-1">{p.packagingSpec}</div>
                </div>
                <div className="pt-3 border-t border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold text-[#103D2C] dark:text-[#F5D78E] tabular-nums">{formatVND(tierPrice)}/kg</div>
                    <div className="text-[11px] text-[#64748B] tabular-nums">Sẵn sàng: {formatNumber(avail)} kg</div>
                  </div>
                  <button
                    type="button"
                    disabled={avail < 100}
                    onClick={() => {
                      if (!myCustomer) return;
                      const sub = 100 * tierPrice;
                      createSalesOrder({
                        organizationId: state.organization.id,
                        branchId: 'br-hcm',
                        customerId: myCustomer.id,
                        warehouseId: 'wh-cold',
                        channel: isDealer ? 'Đại lý' : 'B2B',
                        orderDate: new Date().toISOString().slice(0, 10),
                        items: [
                          {
                            id: `soi-cp-${Date.now()}`,
                            productId: p.id,
                            quantityKg: 100,
                            unit: 'kg',
                            unitPriceVnd: tierPrice,
                            discountPct: 0,
                            lineTotalVnd: sub,
                          },
                        ],
                        subtotalVnd: sub,
                        taxVnd: 0,
                        shippingFeeVnd: 350000,
                        grandTotalVnd: sub + 350000,
                        paidAmountVnd: 0,
                        debtAmountVnd: sub + 350000,
                        status: 'Đơn mới',
                        notes: 'Đặt trực tiếp từ Cổng Khách hàng',
                      });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#103D2C] text-white text-xs font-semibold disabled:opacity-40"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Đặt 100 kg</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'orders' && (
        <div className="space-y-3">
          {myOrders.map((o) => {
            const shp = state.shipments.find((s) => s.salesOrderId === o.id);
            return (
              <div key={o.id} className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
                <div>
                  <div className="font-mono font-bold text-sm">{o.code}</div>
                  <div className="text-[#64748B]">Ngày đặt: {formatDateVN(o.orderDate)} · Tổng: <strong className="tabular-nums">{formatVND(o.grandTotalVnd)}</strong> · Còn nợ: <strong className="tabular-nums">{formatVND(o.debtAmountVnd)}</strong></div>
                  {shp && (
                    <div className="mt-1 inline-flex items-center gap-1.5 text-[#398D45]">
                      <Truck className="w-3.5 h-3.5" />
                      <span>Vận chuyển {shp.code}: {shp.status}</span>
                    </div>
                  )}
                </div>
                <StatusLabel text={o.status} tone={inferStatusTone(o.status)} />
              </div>
            );
          })}
        </div>
      )}

      {tab === 'qr' && (
        <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] max-w-xl space-y-3 text-xs">
          <div className="font-bold text-sm flex items-center gap-2">
            <QrCode className="w-4 h-4 text-[#398D45]" />
            <span>Tra cứu nguồn gốc lô hàng bạn đã nhận</span>
          </div>
          <div className="flex gap-2">
            <input value={traceCode} onChange={(e) => setTraceCode(e.target.value)} className="flex-1 px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] font-mono bg-transparent" />
            <button type="button" onClick={() => onOpenTrace(traceCode)} className="px-4 py-2 rounded-lg bg-[#103D2C] text-white font-semibold">
              Xem truy xuất
            </button>
          </div>
        </div>
      )}

      {tab === 'quote' && (
        <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] max-w-xl space-y-3 text-xs">
          <div className="font-bold text-sm">Gửi phản hồi chất lượng hoặc yêu cầu báo giá số lượng lớn</div>
          <textarea
            rows={3}
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Nhập yêu cầu báo giá sản phẩm mới hoặc phản hồi chất lượng lô hàng..."
            className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent"
          />
          <button
            type="button"
            onClick={() => {
              if (!feedbackText.trim() || !myCustomer) return;
              createCrmLead({
                organizationId: state.organization.id,
                name: myCustomer.name,
                companyName: myCustomer.companyName,
                phone: myCustomer.phone,
                email: myCustomer.email,
                productInterest: feedbackText.slice(0, 60),
                estimatedVolumeKg: 1000,
                unit: 'kg',
                targetMarket: myCustomer.country,
                deliveryAddress: myCustomer.address,
                qualityRequirement: 'Yêu cầu từ Customer Portal',
                source: 'Direct B2B',
                stage: 'Khách hàng mới',
                assignedTo: 'Phan Thanh Trúc',
                nextFollowUpDate: new Date().toISOString().slice(0, 10),
                notes: feedbackText,
              });
              setFeedbackText('');
            }}
            className="px-4 py-2 rounded-lg bg-[#103D2C] text-white font-semibold"
          >
            Gửi yêu cầu cho bộ phận Kinh doanh
          </button>
        </div>
      )}
    </div>
  );
};
