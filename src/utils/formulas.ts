import { QcLotStatus } from '../types/erp';

export function formatVND(amount: number): string {
  if (!Number.isFinite(amount)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatUSD(amount: number): string {
  if (!Number.isFinite(amount)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(val: number, decimals = 0): string {
  if (!Number.isFinite(val)) return '0';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function formatDateVN(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTimeVN(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Công thức Phiếu thu mua:
 * Khối lượng tịnh = Khối lượng tổng - Khối lượng bì (không cho phép âm hoặc bì > tổng)
 * Thành tiền = Khối lượng tịnh x Đơn giá
 */
export function calcPurchaseItem(grossKg: number, tareKg: number, unitPriceVnd: number) {
  const safeGross = Math.max(0, Number(grossKg) || 0);
  const safeTare = Math.max(0, Number(tareKg) || 0);
  const validTare = Math.min(safeTare, safeGross);
  const safePrice = Math.max(0, Number(unitPriceVnd) || 0);
  const netKg = Math.max(0, Number((safeGross - validTare).toFixed(2)));
  const lineTotalVnd = Math.round(netKg * safePrice);
  return {
    grossKg: safeGross,
    tareKg: validTare,
    netKg,
    unitPriceVnd: safePrice,
    lineTotalVnd,
    isInvalidTare: safeTare > safeGross,
  };
}

/**
 * Công thức tổng phiếu thu mua & công nợ
 */
export function calcPurchaseTotals(
  items: { lineTotalVnd: number }[],
  deductionVnd: number,
  paidAmountVnd: number
) {
  const subtotalVnd = items.reduce((sum, item) => sum + Math.max(0, item.lineTotalVnd || 0), 0);
  const safeDeduction = Math.max(0, Math.min(subtotalVnd, Number(deductionVnd) || 0));
  const payableTotalVnd = Math.max(0, subtotalVnd - safeDeduction);
  const safePaid = Math.max(0, Number(paidAmountVnd) || 0);
  const debtAmountVnd = Math.max(0, payableTotalVnd - safePaid);
  const overpaymentVnd = Math.max(0, safePaid - payableTotalVnd);
  return {
    subtotalVnd,
    deductionVnd: safeDeduction,
    payableTotalVnd,
    paidAmountVnd: safePaid,
    debtAmountVnd,
    overpaymentVnd,
  };
}

/**
 * Công thức tồn kho khả dụng:
 * Tồn khả dụng = Tồn thực tế có thể sử dụng - Tồn đã giữ cho đơn hàng
 * Luôn loại trừ hàng cách ly, không đạt QC hoặc bị khóa.
 */
export function calcAvailableStock(
  onHandKg: number,
  reservedKg: number,
  quarantinedKg: number,
  qcStatus: QcLotStatus,
  recalled?: boolean
): number {
  if (recalled) return 0;
  if (qcStatus !== 'Đạt') return 0;
  return Math.max(0, Number((onHandKg - reservedKg - quarantinedKg).toFixed(2)));
}

/**
 * Công thức sơ chế / sản xuất:
 * Hao hụt = Tổng đầu vào - Thành phẩm - Phụ phẩm
 * Tỷ lệ hao hụt = Hao hụt / Tổng đầu vào * 100%
 * Hiệu suất thành phẩm = Thành phẩm / Tổng đầu vào * 100%
 */
export function calcProductionYield(
  totalInputKg: number,
  outputKg: number,
  byproductKg: number
) {
  const safeInput = Math.max(0, Number(totalInputKg) || 0);
  const safeOutput = Math.max(0, Number(outputKg) || 0);
  const safeByproduct = Math.max(0, Number(byproductKg) || 0);
  const lossKg = Math.max(0, Number((safeInput - safeOutput - safeByproduct).toFixed(2)));
  const lossRatePct = safeInput > 0 ? Number(((lossKg / safeInput) * 100).toFixed(2)) : 0;
  const yieldPct = safeInput > 0 ? Number(((safeOutput / safeInput) * 100).toFixed(2)) : 0;
  return {
    lossKg,
    lossRatePct,
    yieldPct,
  };
}

/**
 * Công thức tính giá vốn & lợi nhuận gộp theo lô đồng nhất (Phần 23)
 * Không lấy toàn bộ giá trị lô hàng chưa bán trừ vào doanh thu hàng đã bán.
 */
export function calcLotCosting(params: {
  purchaseCostVnd: number;
  inboundFreightVnd: number;
  processingCostVnd: number;
  packagingCostVnd: number;
  directLaborVnd: number;
  otherAllocatedVnd: number;
  finishedKg: number;
  soldKg: number;
  avgSalePriceVnd: number;
}) {
  const totalBatchCostVnd =
    Math.max(0, params.purchaseCostVnd) +
    Math.max(0, params.inboundFreightVnd) +
    Math.max(0, params.processingCostVnd) +
    Math.max(0, params.packagingCostVnd) +
    Math.max(0, params.directLaborVnd) +
    Math.max(0, params.otherAllocatedVnd);

  const safeFinishedKg = Math.max(0, params.finishedKg);
  const unitCostPerKg = safeFinishedKg > 0 ? totalBatchCostVnd / safeFinishedKg : 0;
  const safeSoldKg = Math.max(0, Math.min(safeFinishedKg, params.soldKg));
  const cogsSoldVnd = Math.round(safeSoldKg * unitCostPerKg);
  const netRevenueVnd = Math.round(safeSoldKg * Math.max(0, params.avgSalePriceVnd));
  const grossProfitVnd = netRevenueVnd - cogsSoldVnd;
  const grossMarginPct = netRevenueVnd > 0 ? Number(((grossProfitVnd / netRevenueVnd) * 100).toFixed(2)) : 0;
  const remainingKg = Math.max(0, Number((safeFinishedKg - safeSoldKg).toFixed(2)));
  const remainingInventoryValueVnd = Math.round(remainingKg * unitCostPerKg);

  return {
    totalBatchCostVnd,
    unitCostPerKg: Math.round(unitCostPerKg),
    cogsSoldVnd,
    netRevenueVnd,
    grossProfitVnd,
    grossMarginPct,
    remainingKg,
    remainingInventoryValueVnd,
  };
}

export type DebtClassification =
  | 'Chưa đến hạn'
  | 'Sắp đến hạn'
  | 'Quá hạn'
  | 'Thanh toán một phần'
  | 'Đã thanh toán'
  | 'Thanh toán thừa';

export function classifyDebtStatus(
  totalAmount: number,
  paidAmount: number,
  dueDateIso: string,
  nowDate: Date = new Date()
): DebtClassification {
  if (paidAmount > totalAmount) return 'Thanh toán thừa';
  if (paidAmount >= totalAmount && totalAmount > 0) return 'Đã thanh toán';
  const due = new Date(dueDateIso);
  const diffDays = Math.ceil((due.getTime() - nowDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Quá hạn';
  if (paidAmount > 0 && paidAmount < totalAmount) return 'Thanh toán một phần';
  if (diffDays <= 7) return 'Sắp đến hạn';
  return 'Chưa đến hạn';
}

export function generateDocCode(prefix: string, seqNumber: number, date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const seq = String(seqNumber).padStart(4, '0');
  return `${prefix}-${y}${m}${d}-${seq}`;
}
