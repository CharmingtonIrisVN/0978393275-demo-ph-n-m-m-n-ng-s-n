import React, { useMemo, useState } from 'react';
import { Calendar, FileText, Lock, Plus, Sprout } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PageHeader, StatusLabel, inferStatusTone } from '../../components/ui';
import { formatDateVN, formatNumber, formatVND } from '../../utils/formulas';

export const FarmerPortal: React.FC = () => {
  const { state, activeUser, addCultivationLog, addHarvestPlan } = useErp();
  const [tab, setTab] = useState<'areas' | 'logs' | 'harvest' | 'transactions'>('areas');
  const [taskTitle, setTaskTitle] = useState('');
  const [inputMaterial, setInputMaterial] = useState('Phân hữu cơ vi sinh');
  const [qty, setQty] = useState(30);
  const [harvestDate, setHarvestDate] = useState('2026-12-23');
  const [harvestKg, setHarvestKg] = useState(3200);

  const mySupplierId = activeUser.linkedSupplierId || state.suppliers[0]?.id;
  const mySupplier = state.suppliers.find((s) => s.id === mySupplierId);
  const myAreas = useMemo(
    () => state.growingAreas.filter((g) => g.supplierId === mySupplierId),
    [state.growingAreas, mySupplierId]
  );
  const myAreaIds = useMemo(() => new Set(myAreas.map((a) => a.id)), [myAreas]);
  const mySeasons = useMemo(
    () => state.seasons.filter((s) => myAreaIds.has(s.growingAreaId)),
    [state.seasons, myAreaIds]
  );
  const myLogs = useMemo(
    () => state.cultivationLogs.filter((l) => myAreaIds.has(l.growingAreaId)),
    [state.cultivationLogs, myAreaIds]
  );
  const myPOs = useMemo(
    () => state.purchaseOrders.filter((p) => p.supplierId === mySupplierId),
    [state.purchaseOrders, mySupplierId]
  );
  const myDebt = myPOs.reduce((s, p) => s + p.debtAmountVnd, 0);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <PageHeader
        title="Cổng Thông tin Nhà vườn (Mobile-Optimized)"
        subtitle={`Xin chào: ${mySupplier?.name || activeUser.fullName} · Chỉ hiển thị dữ liệu vùng trồng và giao dịch của riêng bạn.`}
      />

      <div className="p-3 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] flex items-center gap-2 text-xs text-[#64748B]">
        <Lock className="w-4 h-4 text-[#398D45] shrink-0" />
        <span>Phân quyền bảo mật: Nhà vườn không xem được giá vốn bán ra, lợi nhuận doanh nghiệp hoặc dữ liệu của nhà cung cấp khác.</span>
      </div>

      {/* Quick Mobile KPI Strip */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="p-3 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-[11px] text-[#64748B]">Vùng trồng</div>
          <div className="text-lg font-bold tabular-nums">{myAreas.length}</div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-[11px] text-[#64748B]">Phiếu đã giao</div>
          <div className="text-lg font-bold tabular-nums">{myPOs.length}</div>
        </div>
        <div className="p-3 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-[11px] text-[#64748B]">Công nợ của tôi</div>
          <div className="text-sm sm:text-base font-bold text-[#103D2C] dark:text-[#F5D78E] tabular-nums">{formatVND(myDebt)}</div>
        </div>
      </div>

      {/* Touch Navigation Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] text-xs">
        {(
          [
            ['areas', 'Vùng & Vụ'],
            ['logs', 'Nhật ký'],
            ['harvest', 'Báo thu hoạch'],
            ['transactions', 'Giao dịch'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`py-2.5 px-2 rounded-lg font-semibold transition-colors ${
              tab === k ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {tab === 'areas' && (
        <div className="space-y-3">
          {myAreas.map((a) => (
            <div key={a.id} className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#398D45]">{a.internalCode}</span>
                <StatusLabel text={a.status} tone={inferStatusTone(a.status)} />
              </div>
              <div className="font-bold text-sm">{a.name}</div>
              <div className="text-xs text-[#64748B]">
                Cây trồng: {a.cropType} · {a.areaHa} ha · Sản lượng dự kiến: {formatNumber(a.expectedYieldKg)} kg
              </div>
            </div>
          ))}
          {mySeasons.map((s) => (
            <div key={s.id} className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] text-xs flex justify-between items-center">
              <div>
                <div className="font-bold">{s.name}</div>
                <div className="text-[#64748B]">Thu hoạch dự kiến: {formatDateVN(s.expectedHarvestDate)}</div>
              </div>
              <StatusLabel text={s.status} tone={inferStatusTone(s.status)} />
            </div>
          ))}
        </div>
      )}

      {tab === 'logs' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3 text-xs">
            <div className="font-bold text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#398D45]" />
              <span>Cập nhật nhật ký canh tác nhanh</span>
            </div>
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Công việc đã làm (VD: Tưới nhỏ giọt, cắt tỉa cành)..."
              className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent"
            />
            <div className="grid grid-cols-2 gap-2">
              <input value={inputMaterial} onChange={(e) => setInputMaterial(e.target.value)} placeholder="Vật tư sử dụng" className="px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
              <input type="number" min={0} value={qty} onChange={(e) => setQty(Number(e.target.value))} placeholder="Số lượng" className="px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!taskTitle.trim() || !myAreas[0]) return;
                addCultivationLog({
                  organizationId: state.organization.id,
                  date: new Date().toISOString().slice(0, 10),
                  taskTitle,
                  performer: mySupplier?.name || activeUser.fullName,
                  growingAreaId: myAreas[0].id,
                  seasonId: mySeasons[0]?.id || state.seasons[0]?.id || '',
                  inputMaterial,
                  quantity: qty,
                  unit: 'kg',
                  result: 'Nhà vườn cập nhật thực địa',
                  notes: 'Gửi từ Farmer Portal Mobile',
                });
                setTaskTitle('');
              }}
              className="w-full py-2.5 rounded-lg bg-[#103D2C] text-white font-semibold"
            >
              Gửi nhật ký canh tác
            </button>
          </div>

          <div className="space-y-2">
            {myLogs.map((l) => (
              <div key={l.id} className="p-3.5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] text-xs">
                <div className="flex justify-between font-semibold">
                  <span>{l.taskTitle}</span>
                  <span className="text-[#64748B] tabular-nums">{formatDateVN(l.date)}</span>
                </div>
                <div className="text-[#64748B] mt-1">{l.inputMaterial} · {l.quantity} {l.unit}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'harvest' && (
        <div className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3 text-xs">
          <div className="font-bold text-sm flex items-center gap-2">
            <Sprout className="w-4 h-4 text-[#398D45]" />
            <span>Đăng ký sản lượng dự kiến & Báo thu hoạch</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="font-semibold block mb-1">Ngày thu hoạch dự kiến</label>
              <input type="date" value={harvestDate} onChange={(e) => setHarvestDate(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Sản lượng báo thu hoạch (kg)</label>
              <input type="number" min={10} value={harvestKg} onChange={(e) => setHarvestKg(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!myAreas[0]) return;
              addHarvestPlan({
                organizationId: state.organization.id,
                growingAreaId: myAreas[0].id,
                seasonId: mySeasons[0]?.id || state.seasons[0]?.id || '',
                plannedDate: harvestDate,
                estimatedKg: harvestKg,
                assignedTeam: 'Nhà vườn tự báo thu hoạch',
                status: 'Chờ thu hoạch',
                notes: 'Đăng ký từ Cổng Nhà vườn',
              });
            }}
            className="w-full py-2.5 rounded-lg bg-[#103D2C] text-white font-semibold"
          >
            Gửi lịch báo thu hoạch cho Bộ phận Thu mua
          </button>
        </div>
      )}

      {tab === 'transactions' && (
        <div className="space-y-2.5">
          {myPOs.map((po) => (
            <div key={po.id} className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] text-xs flex justify-between items-center">
              <div>
                <div className="font-mono font-bold">{po.code}</div>
                <div className="text-[#64748B]">{formatDateVN(po.dateTime)} · {formatNumber(po.items.reduce((s, i) => s + i.netKg, 0))} kg</div>
              </div>
              <div className="text-right tabular-nums">
                <div className="font-bold">{formatVND(po.payableTotalVnd)}</div>
                <div className="text-[#DC2626]">Còn nợ: {formatVND(po.debtAmountVnd)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
