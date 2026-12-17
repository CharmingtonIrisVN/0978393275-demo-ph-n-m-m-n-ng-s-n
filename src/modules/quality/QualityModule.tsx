import React, { useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { QcLotStatus, QualityInspection } from '../../types/erp';
import {
  DataTable,
  Modal,
  PageHeader,
  StatusLabel,
  TableColumn,
  inferStatusTone,
} from '../../components/ui';
import { formatDateTimeVN, formatNumber } from '../../utils/formulas';

export const QualityModule: React.FC = () => {
  const { state, submitQcInspection } = useErp();
  const [inspectLotId, setInspectLotId] = useState<string | null>(null);
  const [qcForm, setQcForm] = useState({
    result: 'Đạt' as QcLotStatus,
    defectRatePct: 2.0,
    spoilageRatePct: 0.5,
    moisturePct: 76,
    brixOrRipeness: 'Brix 14.2% · Độ chín 80%',
    colorScore: '9.0/10 · Đồng đều',
    targetWarehouseId: state.warehouses[2]?.id || 'wh-cold',
    notes: 'Đạt tiêu chuẩn phân loại xuất kho.',
  });

  const pendingLots = state.inventoryLots.filter(
    (l) => l.qcStatus === 'Chờ kiểm tra' || l.qcStatus === 'Đang kiểm tra' || l.qcStatus === 'Chờ kết quả'
  );

  const cols: TableColumn<QualityInspection>[] = [
    {
      key: 'code',
      label: 'Phiếu QC & Lô hàng',
      sortValue: (q) => q.code,
      render: (q) => {
        const lot = state.inventoryLots.find((l) => l.id === q.lotId);
        return (
          <div>
            <div className="font-mono text-xs font-bold">{q.code}</div>
            <div className="text-[11px] font-mono text-[#64748B]">{lot?.lotCode}</div>
          </div>
        );
      },
    },
    {
      key: 'product',
      label: 'Sản phẩm',
      render: (q) => (
        <div>
          <div className="font-semibold">{state.products.find((p) => p.id === q.productId)?.nameVi}</div>
          <div className="text-xs text-[#64748B]">Mẫu: {q.weightSampleKg} kg · {q.brixOrRipeness}</div>
        </div>
      ),
    },
    {
      key: 'rates',
      label: 'Khuyết tật / Hư hỏng',
      align: 'right',
      render: (q) => (
        <span className="text-xs tabular-nums">
          {q.defectRatePct}% / {q.spoilageRatePct}%
        </span>
      ),
    },
    {
      key: 'inspector',
      label: 'Kiểm định viên',
      render: (q) => (
        <div className="text-xs">
          <div>{q.inspectorName}</div>
          <div className="text-[11px] text-[#64748B]">{formatDateTimeVN(q.inspectedAt)}</div>
        </div>
      ),
    },
    {
      key: 'result',
      label: 'Kết luận QC',
      sortValue: (q) => q.result,
      render: (q) => <StatusLabel text={q.result} tone={inferStatusTone(q.result)} />,
    },
    {
      key: 'action',
      label: 'Thao tác',
      render: (q) => (
        <button
          type="button"
          onClick={() => {
            setInspectLotId(q.lotId);
            setQcForm({
              result: q.result,
              defectRatePct: q.defectRatePct,
              spoilageRatePct: q.spoilageRatePct,
              moisturePct: q.moisturePct,
              brixOrRipeness: q.brixOrRipeness,
              colorScore: q.colorScore,
              targetWarehouseId: q.targetWarehouseId,
              notes: q.notes,
            });
          }}
          className="px-2.5 py-1 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] hover:bg-[#F4F8F0] dark:hover:bg-[#1A3127]"
        >
          Kiểm tra / Cập nhật
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kiểm tra Chất lượng Nông sản (NASANI QC)"
        subtitle="Quy trình kiểm định đầu vào & thành phẩm: Tiếp nhận -> Chấm tiêu chí -> Phê duyệt -> Khóa hoặc cho phép xuất kho."
      />

      <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/25 border border-[#F59E0B]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#92400E] dark:text-[#FCD34D]">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Quy tắc kiểm soát chất lượng: Chỉ nhân viên QC hoặc cấp quản lý được xác nhận kết quả. Lô hàng "Không đạt" hoặc "Cách ly" sẽ bị khóa xuất kho thường. Phần mềm không tự động cấp chứng nhận an toàn thực phẩm bên ngoài.
        </span>
      </div>

      {/* Pending QC Queue */}
      <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
        <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#D97706]" />
          <span>Hàng chờ kiểm tra chất lượng ({pendingLots.length} lô)</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {pendingLots.slice(0, 9).map((lot) => {
            const prd = state.products.find((p) => p.id === lot.productId);
            return (
              <div key={lot.id} className="p-3.5 rounded-xl border border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold">{lot.lotCode}</div>
                  <div className="text-xs font-semibold truncate">{prd?.nameVi}</div>
                  <div className="text-[11px] text-[#64748B] tabular-nums">{formatNumber(lot.onHandKg)} kg · {lot.qcStatus}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setInspectLotId(lot.id);
                    setQcForm((prev) => ({ ...prev, targetWarehouseId: lot.warehouseId }));
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#103D2C] text-white shrink-0"
                >
                  Đánh giá
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <DataTable
        data={state.qualityInspections}
        columns={cols}
        searchFilter={(q, query) => {
          const lot = state.inventoryLots.find((l) => l.id === q.lotId);
          return q.code.toLowerCase().includes(query) || Boolean(lot?.lotCode.toLowerCase().includes(query));
        }}
        searchPlaceholder="Tìm mã phiếu QC, mã lô..."
      />

      <Modal
        open={Boolean(inspectLotId)}
        onClose={() => setInspectLotId(null)}
        title="Phiếu Đánh giá Chất lượng Lô hàng"
        subtitle={inspectLotId ? `Lô: ${state.inventoryLots.find((l) => l.id === inspectLotId)?.lotCode}` : ''}
        footer={
          <>
            <button type="button" onClick={() => setInspectLotId(null)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button
              type="button"
              onClick={() => {
                if (!inspectLotId) return;
                const res = submitQcInspection({ lotId: inspectLotId, ...qcForm });
                if (res.ok) setInspectLotId(null);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              Phê duyệt kết quả QC
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="font-semibold block mb-1">Kết luận QC</label>
            <select
              value={qcForm.result}
              onChange={(e) => setQcForm({ ...qcForm, result: e.target.value as QcLotStatus })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
            >
              <option value="Đạt">Đạt (Cho phép xuất kho)</option>
              <option value="Không đạt">Không đạt (Khóa & chuyển kho cách ly)</option>
              <option value="Cách ly">Cách ly chờ kiểm nghiệm</option>
              <option value="Chờ phân loại lại">Chờ phân loại lại</option>
              <option value="Đang kiểm tra">Đang kiểm tra</option>
              <option value="Đã hủy">Đã hủy</option>
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Chuyển về kho</label>
            <select
              value={qcForm.targetWarehouseId}
              onChange={(e) => setQcForm({ ...qcForm, targetWarehouseId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
            >
              {state.warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Tỷ lệ khuyết tật (%)</label>
            <input type="number" step="0.1" min={0} max={100} value={qcForm.defectRatePct} onChange={(e) => setQcForm({ ...qcForm, defectRatePct: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Tỷ lệ hư hỏng (%)</label>
            <input type="number" step="0.1" min={0} max={100} value={qcForm.spoilageRatePct} onChange={(e) => setQcForm({ ...qcForm, spoilageRatePct: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Độ Brix / Độ chín</label>
            <input value={qcForm.brixOrRipeness} onChange={(e) => setQcForm({ ...qcForm, brixOrRipeness: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Độ ẩm (%)</label>
            <input type="number" step="0.1" min={0} max={100} value={qcForm.moisturePct} onChange={(e) => setQcForm({ ...qcForm, moisturePct: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold block mb-1">Ghi chú chuyên môn</label>
            <textarea rows={2} value={qcForm.notes} onChange={(e) => setQcForm({ ...qcForm, notes: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
