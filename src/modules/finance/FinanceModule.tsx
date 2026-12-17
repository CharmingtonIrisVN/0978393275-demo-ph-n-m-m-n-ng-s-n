import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calculator, Plus } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { LotCostRecord, PaymentTransaction } from '../../types/erp';
import { DataTable, Modal, PageHeader, StatusLabel, inferStatusTone } from '../../components/ui';
import {
  calcLotCosting,
  classifyDebtStatus,
  formatDateVN,
  formatNumber,
  formatVND,
} from '../../utils/formulas';

export const FinanceModule: React.FC<{
  subView:
    | 'finance-revenue'
    | 'finance-expenses'
    | 'finance-costing'
    | 'finance-ar'
    | 'finance-ap'
    | 'finance-profit';
}> = ({ subView }) => {
  const { state, hasPermission, recordPayment, upsertLotCost } = useErp();

  const [openPayModal, setOpenPayModal] = useState(false);
  const [payForm, setPayForm] = useState({
    direction: (subView === 'finance-ap' || subView === 'finance-expenses' ? 'Chi' : 'Thu') as 'Thu' | 'Chi',
    referenceDocId: '',
    partyName: '',
    amountVnd: 5000000,
    method: 'Chuyển khoản' as PaymentTransaction['method'],
    category: 'Thu tiền bán hàng' as PaymentTransaction['category'],
    notes: '',
  });

  // Interactive Lot Costing state
  const [selectedCostId, setSelectedCostId] = useState(state.lotCosts[0]?.id || 'lc-demo-ref');
  const activeCostRecord: LotCostRecord = useMemo(
    () =>
      state.lotCosts.find((l) => l.id === selectedCostId) ||
      state.lotCosts[0] || {
        id: 'lc-demo-ref',
        lotId: state.inventoryLots[0]?.id || 'lot-1',
        purchaseCostVnd: 15000000,
        inboundFreightVnd: 500000,
        processingCostVnd: 350000,
        packagingCostVnd: 300000,
        directLaborVnd: 0,
        otherAllocatedVnd: 0,
        finishedKg: 950,
        soldKg: 600,
        avgSalePriceVnd: 22000,
      },
    [state.lotCosts, selectedCostId, state.inventoryLots]
  );

  const [costDraft, setCostDraft] = useState<LotCostRecord>(activeCostRecord);
  const costResult = calcLotCosting(costDraft);

  if (!hasPermission('view_debt') && (subView === 'finance-ar' || subView === 'finance-ap')) {
    return (
      <div className="p-8 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] text-center text-sm">
        Tài khoản hiện tại không có quyền xem dữ liệu công nợ tổng hợp.
      </div>
    );
  }

  if (subView === 'finance-costing' || subView === 'finance-profit') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Tính Giá vốn & Lợi nhuận Gộp theo Lô hàng"
          subtitle="Giá vốn hàng bán chỉ tính trên sản lượng thực tế đã xuất bán; tồn kho chưa bán được giữ nguyên ở giá trị hàng tồn."
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-[#E2E8E0] dark:border-[#1F382C]">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#398D45]" />
                <span>Bảng tính Giá vốn tương tác theo lô</span>
              </h3>
              <select
                value={selectedCostId}
                onChange={(e) => {
                  setSelectedCostId(e.target.value);
                  const found = state.lotCosts.find((x) => x.id === e.target.value);
                  if (found) setCostDraft(found);
                }}
                className="text-xs px-3 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
              >
                {state.lotCosts.map((lc, i) => {
                  const lot = state.inventoryLots.find((l) => l.id === lc.lotId);
                  return (
                    <option key={lc.id} value={lc.id}>
                      {i === 0 ? 'Lô chuẩn đối chiếu (950kg)' : lot?.lotCode || lc.lotId}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              {(
                [
                  ['purchaseCostVnd', 'Chi phí thu mua (VNĐ)'],
                  ['inboundFreightVnd', 'Vận chuyển đầu vào'],
                  ['processingCostVnd', 'Chi phí sơ chế'],
                  ['packagingCostVnd', 'Chi phí đóng gói'],
                  ['directLaborVnd', 'Nhân công trực tiếp'],
                  ['otherAllocatedVnd', 'Chi phí phân bổ khác'],
                  ['finishedKg', 'Thành phẩm thu được (kg)'],
                  ['soldKg', 'Sản lượng đã bán (kg)'],
                  ['avgSalePriceVnd', 'Giá bán bình quân (VNĐ/kg)'],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="font-semibold block mb-1">{label}</label>
                  <input
                    type="number"
                    min={0}
                    value={costDraft[field]}
                    onChange={(e) => setCostDraft({ ...costDraft, [field]: Math.max(0, Number(e.target.value)) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => upsertLotCost(costDraft)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
              >
                Lưu bảng tính giá vốn lô
              </button>
            </div>
          </div>

          {/* Live Calculation Output */}
          <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5 space-y-3 text-xs tabular-nums">
            <h3 className="text-sm font-bold pb-2 border-b border-[#E2E8E0] dark:border-[#1F382C]">
              Kết quả Giá vốn & Lợi nhuận gộp
            </h3>
            <div className="flex justify-between"><span>Tổng chi phí lô:</span><strong>{formatVND(costResult.totalBatchCostVnd)}</strong></div>
            <div className="flex justify-between"><span>Giá vốn trên mỗi kg:</span><strong className="text-[#103D2C] dark:text-[#F5D78E]">{formatVND(costResult.unitCostPerKg)}/kg</strong></div>
            <div className="flex justify-between pt-2 border-t border-[#E2E8E0] dark:border-[#1F382C]">
              <span>Doanh thu thuần ({formatNumber(costDraft.soldKg)} kg):</span>
              <strong>{formatVND(costResult.netRevenueVnd)}</strong>
            </div>
            <div className="flex justify-between"><span>Giá vốn hàng đã bán (COGS):</span><strong>{formatVND(costResult.cogsSoldVnd)}</strong></div>
            <div className="flex justify-between text-sm font-bold text-[#16A34A] pt-2 border-t border-[#E2E8E0] dark:border-[#1F382C]">
              <span>Lợi nhuận gộp:</span>
              <span>{formatVND(costResult.grossProfitVnd)}</span>
            </div>
            <div className="flex justify-between"><span>Biên lợi nhuận gộp:</span><strong>{costResult.grossMarginPct}%</strong></div>
            <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] mt-2 space-y-1">
              <div className="flex justify-between"><span>Tồn kho còn lại:</span><strong>{formatNumber(costResult.remainingKg)} kg</strong></div>
              <div className="flex justify-between"><span>Giá trị tồn kho còn lại:</span><strong>{formatVND(costResult.remainingInventoryValueVnd)}</strong></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (subView === 'finance-ar') {
    const arOrders = state.salesOrders.filter((o) => o.status !== 'Đã hủy');
    return (
      <div className="space-y-6">
        <PageHeader
          title="Quản lý Công nợ Phải thu Khách hàng (AR)"
          subtitle="Theo dõi tổng phải thu, đã thanh toán, phân loại quá hạn và đối soát thu tiền."
          actions={
            <button
              type="button"
              onClick={() => {
                setPayForm({
                  direction: 'Thu',
                  referenceDocId: arOrders.find((o) => o.debtAmountVnd > 0)?.id || '',
                  partyName: '',
                  amountVnd: 10000000,
                  method: 'Chuyển khoản',
                  category: 'Thu tiền bán hàng',
                  notes: '',
                });
                setOpenPayModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Ghi nhận Phiếu thu</span>
            </button>
          }
        />

        <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/25 border border-[#F59E0B]/40 p-3 text-xs text-[#92400E] dark:text-[#FCD34D] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Lưu ý: Phân hệ quản lý tài chính vận hành nội bộ, không thay thế phần mềm kế toán thuế hoặc hóa đơn điện tử chính thức.</span>
        </div>

        <DataTable
          data={arOrders}
          searchFilter={(o, q) => o.code.toLowerCase().includes(q)}
          columns={[
            { key: 'code', label: 'Đơn hàng', render: (o) => <span className="font-mono font-bold text-xs">{o.code}</span> },
            { key: 'cus', label: 'Khách hàng', render: (o) => <span className="font-semibold">{state.customers.find((c) => c.id === o.customerId)?.name}</span> },
            { key: 'total', label: 'Phải thu', align: 'right', render: (o) => <span className="tabular-nums">{formatVND(o.grandTotalVnd)}</span> },
            { key: 'paid', label: 'Đã thu', align: 'right', render: (o) => <span className="tabular-nums text-[#16A34A]">{formatVND(o.paidAmountVnd)}</span> },
            { key: 'debt', label: 'Còn phải thu', align: 'right', sortValue: (o) => o.debtAmountVnd, render: (o) => <span className="tabular-nums font-bold text-[#DC2626]">{formatVND(o.debtAmountVnd)}</span> },
            {
              key: 'cls',
              label: 'Phân loại công nợ',
              render: (o) => {
                const due = new Date(new Date(o.orderDate).getTime() + 15 * 86400000).toISOString();
                const cls = classifyDebtStatus(o.grandTotalVnd, o.paidAmountVnd, due, new Date('2026-12-16'));
                return <StatusLabel text={cls} tone={inferStatusTone(cls)} />;
              },
            },
          ]}
        />

        {renderPaymentModal()}
      </div>
    );
  }

  if (subView === 'finance-ap') {
    const apOrders = state.purchaseOrders.filter((p) => p.status !== 'Đã hủy');
    return (
      <div className="space-y-6">
        <PageHeader
          title="Quản lý Công nợ Phải trả Nhà cung cấp (AP)"
          subtitle="Đối soát tiền thu mua nông sản với hợp tác xã và nhà vườn."
          actions={
            <button
              type="button"
              onClick={() => {
                setPayForm({
                  direction: 'Chi',
                  referenceDocId: apOrders.find((p) => p.debtAmountVnd > 0)?.id || '',
                  partyName: '',
                  amountVnd: 10000000,
                  method: 'Chuyển khoản',
                  category: 'Chi thu mua nông sản',
                  notes: '',
                });
                setOpenPayModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Ghi nhận Phiếu chi</span>
            </button>
          }
        />

        <DataTable
          data={apOrders}
          searchFilter={(p, q) => p.code.toLowerCase().includes(q)}
          columns={[
            { key: 'code', label: 'Phiếu thu mua', render: (p) => <span className="font-mono font-bold text-xs">{p.code}</span> },
            { key: 'sup', label: 'Nhà cung cấp', render: (p) => <span className="font-semibold">{state.suppliers.find((s) => s.id === p.supplierId)?.name}</span> },
            { key: 'total', label: 'Phải trả', align: 'right', render: (p) => <span className="tabular-nums">{formatVND(p.payableTotalVnd)}</span> },
            { key: 'paid', label: 'Đã trả', align: 'right', render: (p) => <span className="tabular-nums text-[#16A34A]">{formatVND(p.paidAmountVnd)}</span> },
            { key: 'debt', label: 'Còn phải trả', align: 'right', sortValue: (p) => p.debtAmountVnd, render: (p) => <span className="tabular-nums font-bold text-[#DC2626]">{formatVND(p.debtAmountVnd)}</span> },
            {
              key: 'cls',
              label: 'Phân loại',
              render: (p) => {
                const due = new Date(new Date(p.dateTime).getTime() + 15 * 86400000).toISOString();
                const cls = classifyDebtStatus(p.payableTotalVnd, p.paidAmountVnd, due, new Date('2026-12-16'));
                return <StatusLabel text={cls} tone={inferStatusTone(cls)} />;
              },
            },
          ]}
        />

        {renderPaymentModal()}
      </div>
    );
  }

  function renderPaymentModal() {
    return (
      <Modal
        open={openPayModal}
        onClose={() => setOpenPayModal(false)}
        title={`Lập Phiếu ${payForm.direction} Tiền`}
        footer={
          <>
            <button type="button" onClick={() => setOpenPayModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button
              type="button"
              onClick={() => {
                let partyId: string | undefined;
                let partyName = payForm.partyName;
                let referenceDocCode: string | undefined;
                if (payForm.direction === 'Thu' && payForm.referenceDocId) {
                  const so = state.salesOrders.find((o) => o.id === payForm.referenceDocId);
                  const cus = state.customers.find((c) => c.id === so?.customerId);
                  partyId = cus?.id;
                  partyName = cus?.name || partyName || 'Khách hàng';
                  referenceDocCode = so?.code;
                } else if (payForm.direction === 'Chi' && payForm.referenceDocId) {
                  const po = state.purchaseOrders.find((p) => p.id === payForm.referenceDocId);
                  const sup = state.suppliers.find((s) => s.id === po?.supplierId);
                  partyId = sup?.id;
                  partyName = sup?.name || partyName || 'Nhà cung cấp';
                  referenceDocCode = po?.code;
                }
                const res = recordPayment({
                  organizationId: state.organization.id,
                  date: new Date().toISOString().slice(0, 10),
                  direction: payForm.direction,
                  partyType: payForm.direction === 'Thu' ? 'Khách hàng' : 'Nhà cung cấp',
                  partyId,
                  partyName: partyName || 'Chi phí vận hành nội bộ',
                  referenceDocId: payForm.referenceDocId || undefined,
                  referenceDocCode,
                  amountVnd: payForm.amountVnd,
                  method: payForm.method,
                  category: payForm.category,
                  notes: payForm.notes,
                });
                if (res.ok) setOpenPayModal(false);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              Xác nhận ghi sổ
            </button>
          </>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold block mb-1">Chứng từ công nợ liên kết</label>
            <select
              value={payForm.referenceDocId}
              onChange={(e) => setPayForm({ ...payForm, referenceDocId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
            >
              <option value="">-- Thanh toán không gắn đơn --</option>
              {payForm.direction === 'Thu'
                ? state.salesOrders
                    .filter((o) => o.debtAmountVnd > 0)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.code} · {state.customers.find((c) => c.id === o.customerId)?.name} (Nợ: {formatVND(o.debtAmountVnd)})
                      </option>
                    ))
                : state.purchaseOrders
                    .filter((p) => p.debtAmountVnd > 0)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} · {state.suppliers.find((s) => s.id === p.supplierId)?.name} (Nợ: {formatVND(p.debtAmountVnd)})
                      </option>
                    ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Số tiền thanh toán (VNĐ)</label>
              <input type="number" min={1000} step={100000} value={payForm.amountVnd} onChange={(e) => setPayForm({ ...payForm, amountVnd: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Hình thức</label>
              <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value as PaymentTransaction['method'] })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                <option value="Chuyển khoản">Chuyển khoản</option>
                <option value="Tiền mặt">Tiền mặt</option>
                <option value="L/C - Ngân hàng">L/C - Ngân hàng</option>
              </select>
            </div>
          </div>
        </div>
      </Modal>
    );
  }

  // Revenue & Expenses Payments Ledger
  const filteredPayments = state.payments.filter((p) =>
    subView === 'finance-expenses' ? p.direction === 'Chi' : p.direction === 'Thu'
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={subView === 'finance-expenses' ? 'Quản lý Chi phí & Phiếu Chi' : 'Quản lý Doanh thu & Phiếu Thu'}
        subtitle="Ghi nhận giao dịch thu chi thực tế, tự động đối trừ công nợ đơn hàng và phiếu thu mua."
        actions={
          <button
            type="button"
            onClick={() => {
              setPayForm({
                direction: subView === 'finance-expenses' ? 'Chi' : 'Thu',
                referenceDocId: '',
                partyName: '',
                amountVnd: 5000000,
                method: 'Chuyển khoản',
                category: subView === 'finance-expenses' ? 'Chi phí vận chuyển' : 'Thu tiền bán hàng',
                notes: '',
              });
              setOpenPayModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo phiếu {subView === 'finance-expenses' ? 'chi' : 'thu'}</span>
          </button>
        }
      />

      <DataTable
        data={filteredPayments}
        searchFilter={(p, q) => p.code.toLowerCase().includes(q) || p.partyName.toLowerCase().includes(q)}
        columns={[
          { key: 'code', label: 'Mã phiếu', render: (p) => <span className="font-mono font-bold text-xs">{p.code}</span> },
          { key: 'date', label: 'Ngày', render: (p) => <span className="text-xs tabular-nums">{formatDateVN(p.date)}</span> },
          { key: 'party', label: 'Đối tượng', render: (p) => <span className="font-semibold">{p.partyName}</span> },
          { key: 'cat', label: 'Hạng mục', render: (p) => <span className="text-xs">{p.category}</span> },
          { key: 'ref', label: 'Chứng từ', render: (p) => <span className="font-mono text-xs">{p.referenceDocCode || '—'}</span> },
          {
            key: 'amt',
            label: 'Số tiền',
            align: 'right',
            sortValue: (p) => p.amountVnd,
            render: (p) => (
              <span className={`font-bold tabular-nums ${p.direction === 'Thu' ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                {p.direction === 'Thu' ? '+' : '-'}{formatVND(p.amountVnd)}
              </span>
            ),
          },
        ]}
      />

      {renderPaymentModal()}
    </div>
  );
};
