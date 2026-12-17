import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Download,
  LayoutGrid,
  List,
  MapPin,
  Plus,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { GrowingArea } from '../../types/erp';
import {
  DataTable,
  Drawer,
  Modal,
  PageHeader,
  StatusLabel,
  TableColumn,
  inferStatusTone,
} from '../../components/ui';
import { formatDateVN, formatNumber } from '../../utils/formulas';
import { exportToCSV, exportToXLSX } from '../../utils/exportUtils';
import { GENERATED_IMAGES } from '../../data/demoSeed';

export const FarmsModule: React.FC<{
  subView: 'growing-areas' | 'seasons' | 'cultivation-logs' | 'harvest-plans';
}> = ({ subView }) => {
  const {
    state,
    addGrowingArea,
    updateGrowingArea,
    addSeason,
    addCultivationLog,
    addHarvestPlan,
  } = useErp();

  const [viewMode, setViewMode] = useState<'table' | 'grid' | 'map'>('table');
  const [regionFilter, setRegionFilter] = useState('all');
  const [cropFilter, setCropFilter] = useState('all');
  const [selectedArea, setSelectedArea] = useState<GrowingArea | null>(null);
  const [openAddArea, setOpenAddArea] = useState(false);
  const [openAddSeason, setOpenAddSeason] = useState(false);
  const [openAddLog, setOpenAddLog] = useState(false);
  const [openAddHarvest, setOpenAddHarvest] = useState(false);

  // Form states
  const [areaForm, setAreaForm] = useState({
    internalCode: `VT-NB-${String(state.growingAreas.length + 1).padStart(3, '0')}`,
    officialPucCode: '',
    name: '',
    farmerName: '',
    supplierId: state.suppliers[0]?.id || '',
    phone: '',
    email: '',
    address: '',
    province: 'Tiền Giang',
    region: 'Đồng bằng sông Cửu Long',
    gpsLat: 10.36,
    gpsLng: 106.05,
    areaHa: 5,
    cropType: 'Sầu riêng Ri6',
    variety: 'Ri6',
    expectedYieldKg: 25000,
    certificationInfo: 'Chưa gắn chứng nhận chính thức',
    notes: '',
  });

  const [seasonForm, setSeasonForm] = useState({
    code: `MV-2027-${String(state.seasons.length + 1).padStart(2, '0')}`,
    growingAreaId: state.growingAreas[0]?.id || '',
    name: '',
    cropType: 'Sầu riêng Ri6',
    startDate: '2026-12-16',
    expectedHarvestDate: '2027-04-15',
    areaHa: 5,
    expectedYieldKg: 20000,
    picName: 'Trần Văn Bảy',
    notes: '',
  });

  const [logForm, setLogForm] = useState({
    date: '2026-12-16',
    taskTitle: '',
    performer: 'Kỹ sư Trần Văn Bảy',
    growingAreaId: state.growingAreas[0]?.id || '',
    seasonId: state.seasons[0]?.id || '',
    inputMaterial: '',
    quantity: 50,
    unit: 'kg',
    result: 'Đạt yêu cầu theo dõi',
    notes: '',
  });

  const [harvestForm, setHarvestForm] = useState({
    growingAreaId: state.growingAreas[0]?.id || '',
    seasonId: state.seasons[0]?.id || '',
    plannedDate: '2026-12-22',
    estimatedKg: 4500,
    assignedTeam: 'Đội thu hoạch Tiền Giang 01',
    notes: '',
  });

  const regions = useMemo(() => Array.from(new Set(state.growingAreas.map((g) => g.region))), [state.growingAreas]);
  const crops = useMemo(() => Array.from(new Set(state.growingAreas.map((g) => g.cropType))), [state.growingAreas]);

  const filteredAreas = useMemo(
    () =>
      state.growingAreas.filter((g) => {
        if (regionFilter !== 'all' && g.region !== regionFilter) return false;
        if (cropFilter !== 'all' && g.cropType !== cropFilter) return false;
        return true;
      }),
    [state.growingAreas, regionFilter, cropFilter]
  );

  const areaColumns: TableColumn<GrowingArea>[] = [
    {
      key: 'internalCode',
      label: 'Mã vùng trồng',
      sortValue: (r) => r.internalCode,
      render: (r) => (
        <div>
          <div className="font-mono font-semibold text-xs">{r.internalCode}</div>
          <div className="text-[11px] text-[#64748B]">
            {r.officialPucCode ? `PUC: ${r.officialPucCode}` : 'Chưa có mã PUC chính thức'}
          </div>
        </div>
      ),
    },
    {
      key: 'name',
      label: 'Tên vùng trồng & Chủ vườn',
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <div className="font-semibold text-sm">{r.name}</div>
          <div className="text-xs text-[#64748B]">{r.farmerName} · {r.province}</div>
        </div>
      ),
    },
    {
      key: 'cropType',
      label: 'Cây trồng',
      sortValue: (r) => r.cropType,
      render: (r) => (
        <div>
          <div className="text-xs font-medium">{r.cropType}</div>
          <div className="text-[11px] text-[#64748B]">Giống: {r.variety}</div>
        </div>
      ),
    },
    {
      key: 'areaHa',
      label: 'Diện tích (ha)',
      align: 'right',
      sortValue: (r) => r.areaHa,
      render: (r) => <span className="font-semibold tabular-nums">{r.areaHa} ha</span>,
    },
    {
      key: 'yield',
      label: 'Thu hoạch / Dự kiến',
      align: 'right',
      sortValue: (r) => r.expectedYieldKg,
      render: (r) => (
        <span className="text-xs tabular-nums">
          {formatNumber(r.harvestedYieldKg)} / {formatNumber(r.expectedYieldKg)} kg
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Trạng thái',
      sortValue: (r) => r.status,
      render: (r) => <StatusLabel text={r.status} tone={inferStatusTone(r.status)} />,
    },
  ];

  const handleSaveArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaForm.name.trim() || !areaForm.farmerName.trim()) return;
    addGrowingArea({
      organizationId: state.organization.id,
      branchId: state.activeBranchId === 'all' ? 'br-mekong' : state.activeBranchId,
      internalCode: areaForm.internalCode,
      officialPucCode: areaForm.officialPucCode.trim() || undefined,
      name: areaForm.name.trim(),
      farmerName: areaForm.farmerName.trim(),
      supplierId: areaForm.supplierId,
      phone: areaForm.phone || '0909000111',
      email: areaForm.email || 'vuon@nhavuon.demo',
      address: areaForm.address || areaForm.province,
      province: areaForm.province,
      region: areaForm.region,
      gpsLat: Number(areaForm.gpsLat) || 10.36,
      gpsLng: Number(areaForm.gpsLng) || 106.05,
      areaHa: Number(areaForm.areaHa) || 1,
      cropType: areaForm.cropType,
      variety: areaForm.variety,
      seasonId: state.seasons[0]?.id || '',
      expectedYieldKg: Number(areaForm.expectedYieldKg) || 0,
      harvestedYieldKg: 0,
      certificationInfo: areaForm.certificationInfo,
      imageUrl: GENERATED_IMAGES.heroFarm,
      status: 'Đang canh tác',
      notes: areaForm.notes,
    });
    setOpenAddArea(false);
  };

  if (subView === 'seasons') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Quản lý Mùa vụ & Tiến độ Thu hoạch"
          subtitle="Theo dõi chu kỳ mùa vụ theo vùng trồng, diện tích, sản lượng dự kiến và thực tế."
          actions={
            <button
              type="button"
              onClick={() => setOpenAddSeason(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo mùa vụ</span>
            </button>
          }
        />

        {/* Timeline / Calendar Strip */}
        <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
          <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#398D45]" />
            <span>Timeline mùa vụ hiện hành</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {state.seasons.slice(0, 6).map((s) => {
              const ga = state.growingAreas.find((g) => g.id === s.growingAreaId);
              return (
                <div key={s.id} className="p-3.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/40 dark:bg-[#0E1C15]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#103D2C] dark:text-[#8BC34A]">{s.code}</span>
                    <StatusLabel text={s.status} tone={inferStatusTone(s.status)} />
                  </div>
                  <div className="text-sm font-semibold mt-1">{s.name}</div>
                  <div className="text-xs text-[#64748B] mt-0.5">{ga?.name}</div>
                  <div className="mt-2 pt-2 border-t border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between text-[11px] tabular-nums">
                    <span>Thu hoạch DK: {formatDateVN(s.expectedHarvestDate)}</span>
                    <span className="font-semibold">{formatNumber(s.expectedYieldKg)} kg</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <DataTable
          data={state.seasons}
          searchFilter={(s, q) => s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q) || s.cropType.toLowerCase().includes(q)}
          searchPlaceholder="Tìm mã mùa vụ, tên mùa vụ..."
          columns={[
            { key: 'code', label: 'Mã mùa vụ', sortValue: (s) => s.code, render: (s) => <span className="font-mono font-semibold text-xs">{s.code}</span> },
            {
              key: 'name',
              label: 'Mùa vụ & Vùng trồng',
              sortValue: (s) => s.name,
              render: (s) => (
                <div>
                  <div className="font-semibold">{s.name}</div>
                  <div className="text-xs text-[#64748B]">{state.growingAreas.find((g) => g.id === s.growingAreaId)?.name}</div>
                </div>
              ),
            },
            { key: 'dates', label: 'Bắt đầu -> Thu hoạch DK', render: (s) => <span className="text-xs tabular-nums">{formatDateVN(s.startDate)} → {formatDateVN(s.expectedHarvestDate)}</span> },
            { key: 'yield', label: 'Sản lượng (Thực/DK)', align: 'right', sortValue: (s) => s.expectedYieldKg, render: (s) => <span className="text-xs tabular-nums">{formatNumber(s.actualYieldKg)} / {formatNumber(s.expectedYieldKg)} kg</span> },
            { key: 'status', label: 'Trạng thái', render: (s) => <StatusLabel text={s.status} tone={inferStatusTone(s.status)} /> },
          ]}
        />

        <Modal
          open={openAddSeason}
          onClose={() => setOpenAddSeason(false)}
          title="Tạo mùa vụ canh tác mới"
          footer={
            <>
              <button type="button" onClick={() => setOpenAddSeason(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  if (!seasonForm.name.trim()) return;
                  addSeason({
                    organizationId: state.organization.id,
                    ...seasonForm,
                    actualYieldKg: 0,
                    status: 'Lập kế hoạch',
                  });
                  setOpenAddSeason(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Lưu mùa vụ
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Mã mùa vụ</label>
              <input value={seasonForm.code} onChange={(e) => setSeasonForm({ ...seasonForm, code: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Vùng trồng</label>
              <select value={seasonForm.growingAreaId} onChange={(e) => setSeasonForm({ ...seasonForm, growingAreaId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.growingAreas.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Tên mùa vụ *</label>
              <input value={seasonForm.name} onChange={(e) => setSeasonForm({ ...seasonForm, name: e.target.value })} placeholder="VD: Vụ Xuân Hè Sầu riêng Ri6 2027" className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Ngày bắt đầu</label>
              <input type="date" value={seasonForm.startDate} onChange={(e) => setSeasonForm({ ...seasonForm, startDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Ngày dự kiến thu hoạch</label>
              <input type="date" value={seasonForm.expectedHarvestDate} onChange={(e) => setSeasonForm({ ...seasonForm, expectedHarvestDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Sản lượng dự kiến (kg)</label>
              <input type="number" min={0} value={seasonForm.expectedYieldKg} onChange={(e) => setSeasonForm({ ...seasonForm, expectedYieldKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Người phụ trách</label>
              <input value={seasonForm.picName} onChange={(e) => setSeasonForm({ ...seasonForm, picName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  if (subView === 'cultivation-logs') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Nhật ký Canh tác Thực địa"
          subtitle="Ghi nhận công việc chăm sóc, vật tư sử dụng và kết quả kiểm tra vườn."
          actions={
            <button
              type="button"
              onClick={() => setOpenAddLog(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
            >
              <Plus className="w-4 h-4" />
              <span>Ghi nhật ký</span>
            </button>
          }
        />

        <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/25 border border-[#F59E0B]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#92400E] dark:text-[#FCD34D]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Lưu ý chuyên môn: Hệ thống chỉ lưu trữ nhật ký vật tư thực tế do kỹ sư/nhà vườn nhập và không tự động khuyến cáo liều lượng hóa chất hay gắn chứng nhận khi chưa có phê duyệt chuyên môn.
          </span>
        </div>

        <DataTable
          data={state.cultivationLogs}
          searchFilter={(l, q) => l.taskTitle.toLowerCase().includes(q) || l.inputMaterial.toLowerCase().includes(q)}
          columns={[
            { key: 'date', label: 'Ngày', sortValue: (l) => l.date, render: (l) => <span className="text-xs tabular-nums">{formatDateVN(l.date)}</span> },
            {
              key: 'task',
              label: 'Công việc & Vùng trồng',
              render: (l) => (
                <div>
                  <div className="font-semibold">{l.taskTitle}</div>
                  <div className="text-xs text-[#64748B]">{state.growingAreas.find((g) => g.id === l.growingAreaId)?.name}</div>
                </div>
              ),
            },
            { key: 'mat', label: 'Vật tư ghi nhận', render: (l) => <span className="text-xs">{l.inputMaterial} ({l.quantity} {l.unit})</span> },
            { key: 'perf', label: 'Người thực hiện', render: (l) => <span className="text-xs">{l.performer}</span> },
            { key: 'res', label: 'Kết quả', render: (l) => <span className="text-xs text-[#16A34A]">{l.result}</span> },
          ]}
        />

        <Modal
          open={openAddLog}
          onClose={() => setOpenAddLog(false)}
          title="Thêm nhật ký canh tác"
          footer={
            <>
              <button type="button" onClick={() => setOpenAddLog(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  if (!logForm.taskTitle.trim()) return;
                  addCultivationLog({ organizationId: state.organization.id, ...logForm });
                  setOpenAddLog(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Lưu nhật ký
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Ngày thực hiện</label>
              <input type="date" value={logForm.date} onChange={(e) => setLogForm({ ...logForm, date: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Vùng trồng</label>
              <select value={logForm.growingAreaId} onChange={(e) => setLogForm({ ...logForm, growingAreaId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.growingAreas.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Nội dung công việc *</label>
              <input value={logForm.taskTitle} onChange={(e) => setLogForm({ ...logForm, taskTitle: e.target.value })} placeholder="VD: Bón phân hữu cơ đợt 2" className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Vật tư sử dụng</label>
              <input value={logForm.inputMaterial} onChange={(e) => setLogForm({ ...logForm, inputMaterial: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold block mb-1">Số lượng</label>
                <input type="number" min={0} value={logForm.quantity} onChange={(e) => setLogForm({ ...logForm, quantity: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Đơn vị</label>
                <input value={logForm.unit} onChange={(e) => setLogForm({ ...logForm, unit: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
              </div>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  if (subView === 'harvest-plans') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Kế hoạch Thu hoạch & Lịch nhắc"
          subtitle="Điều phối đội thu hoạch, dự báo sản lượng về kho và nhắc lịch kiểm tra vùng trồng."
          actions={
            <button
              type="button"
              onClick={() => setOpenAddHarvest(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Lập lịch thu hoạch</span>
            </button>
          }
        />
        <DataTable
          data={state.harvestPlans}
          columns={[
            { key: 'date', label: 'Ngày dự kiến', sortValue: (h) => h.plannedDate, render: (h) => <span className="tabular-nums text-xs font-semibold">{formatDateVN(h.plannedDate)}</span> },
            { key: 'area', label: 'Vùng trồng', render: (h) => <span>{state.growingAreas.find((g) => g.id === h.growingAreaId)?.name}</span> },
            { key: 'kg', label: 'Sản lượng DK', align: 'right', sortValue: (h) => h.estimatedKg, render: (h) => <span className="tabular-nums font-semibold">{formatNumber(h.estimatedKg)} kg</span> },
            { key: 'team', label: 'Đội phụ trách', render: (h) => <span className="text-xs">{h.assignedTeam}</span> },
            { key: 'status', label: 'Trạng thái', render: (h) => <StatusLabel text={h.status} tone={inferStatusTone(h.status)} /> },
          ]}
        />
        <Modal
          open={openAddHarvest}
          onClose={() => setOpenAddHarvest(false)}
          title="Lập kế hoạch thu hoạch"
          footer={
            <>
              <button type="button" onClick={() => setOpenAddHarvest(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
              <button
                type="button"
                onClick={() => {
                  addHarvestPlan({ organizationId: state.organization.id, ...harvestForm, status: 'Chờ thu hoạch' });
                  setOpenAddHarvest(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Lưu kế hoạch
              </button>
            </>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Vùng trồng</label>
              <select value={harvestForm.growingAreaId} onChange={(e) => setHarvestForm({ ...harvestForm, growingAreaId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.growingAreas.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select>
            </div>
            <div>
              <label className="font-semibold block mb-1">Ngày thu hoạch dự kiến</label>
              <input type="date" value={harvestForm.plannedDate} onChange={(e) => setHarvestForm({ ...harvestForm, plannedDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Sản lượng dự kiến (kg)</label>
              <input type="number" min={0} value={harvestForm.estimatedKg} onChange={(e) => setHarvestForm({ ...harvestForm, estimatedKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Đội phụ trách</label>
              <input value={harvestForm.assignedTeam} onChange={(e) => setHarvestForm({ ...harvestForm, assignedTeam: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý Vùng trồng & Mã số Vùng trồng"
        subtitle="Quản lý 24+ vùng nguyên liệu liên kết, tọa độ GPS, hồ sơ chứng nhận và lịch sử thu mua."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1 ${viewMode === 'table' ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'}`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Bảng</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1 ${viewMode === 'grid' ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'}`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Thẻ</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1 ${viewMode === 'map' ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'}`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Tọa độ GPS</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                exportToXLSX(
                  'nasani-vung-trong',
                  'Vung_Trong',
                  filteredAreas.map((g) => ({
                    Mã_Nội_Bộ: g.internalCode,
                    Mã_PUC: g.officialPucCode || 'Chưa có',
                    Tên_Vùng: g.name,
                    Chủ_Vườn: g.farmerName,
                    Tỉnh: g.province,
                    Diện_Tích_Ha: g.areaHa,
                    Cây_Trồng: g.cropType,
                    Dự_Kiến_Kg: g.expectedYieldKg,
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
              onClick={() => setOpenAddArea(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white hover:bg-[#164B35]"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm vùng trồng</span>
            </button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
        >
          <option value="all">Tất cả khu vực</option>
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
        >
          <option value="all">Tất cả loại cây trồng</option>
          {crops.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#64748B]">
          Tổng diện tích đang hiển thị:{' '}
          <strong className="text-[#172B21] dark:text-white tabular-nums">
            {filteredAreas.reduce((s, x) => s + x.areaHa, 0).toFixed(1)} ha
          </strong>
        </span>
      </div>

      {viewMode === 'table' && (
        <DataTable
          data={filteredAreas}
          columns={areaColumns}
          searchFilter={(r, q) =>
            r.internalCode.toLowerCase().includes(q) ||
            r.name.toLowerCase().includes(q) ||
            r.farmerName.toLowerCase().includes(q) ||
            r.province.toLowerCase().includes(q)
          }
          searchPlaceholder="Tìm mã nội bộ, tên vùng, chủ vườn, tỉnh..."
          onRowClick={(r) => setSelectedArea(r)}
        />
      )}

      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAreas.map((g) => (
            <div
              key={g.id}
              onClick={() => setSelectedArea(g)}
              className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] overflow-hidden cursor-pointer hover:border-[#398D45] transition-colors"
            >
              <img
                src={g.imageUrl || GENERATED_IMAGES.heroFarm}
                alt={g.name}
                className="w-full h-36 object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[#398D45]">{g.internalCode}</span>
                  <StatusLabel text={g.status} tone={inferStatusTone(g.status)} />
                </div>
                <h3 className="text-sm font-bold mt-1">{g.name}</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {g.farmerName} · {g.province} · {g.areaHa} ha
                </p>
                <div className="mt-3 pt-3 border-t border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between text-xs tabular-nums">
                  <span>{g.cropType}</span>
                  <span className="font-semibold">DK: {formatNumber(g.expectedYieldKg)} kg</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === 'map' && (
        <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold">Bản đồ phân bố tọa độ GPS vùng trồng (Mô phỏng tọa độ Demo)</h3>
              <p className="text-xs text-[#64748B]">Hiển thị vị trí tương đối theo vĩ độ / kinh độ (Chưa kết nối Google Maps API).</p>
            </div>
          </div>
          <div className="relative w-full h-[380px] rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] overflow-hidden p-4">
            {filteredAreas.map((g) => {
              const xPct = Math.min(92, Math.max(8, ((g.gpsLng - 105.0) / 4.0) * 100));
              const yPct = Math.min(90, Math.max(10, (1 - (g.gpsLat - 9.5) / 5.5) * 100));
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedArea(g)}
                  style={{ left: `${xPct}%`, top: `${yPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group"
                  title={`${g.name} (${g.gpsLat}, ${g.gpsLng})`}
                >
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#103D2C] text-white text-[10px] font-semibold shadow hover:bg-[#398D45] whitespace-nowrap">
                    <MapPin className="w-3 h-3 text-[#D5A43C]" />
                    <span>{g.internalCode}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Detail Drawer */}
      <Drawer
        open={Boolean(selectedArea)}
        onClose={() => setSelectedArea(null)}
        title={selectedArea?.name || ''}
        subtitle={
          selectedArea
            ? `${selectedArea.internalCode} · ${selectedArea.officialPucCode ? `PUC: ${selectedArea.officialPucCode}` : 'Chưa có mã số vùng trồng chính thức'}`
            : ''
        }
      >
        {selectedArea && (
          <div className="space-y-5 text-sm">
            <img
              src={selectedArea.imageUrl || GENERATED_IMAGES.heroFarm}
              alt={selectedArea.name}
              className="w-full h-44 object-cover rounded-xl"
              referrerPolicy="no-referrer"
            />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                <div className="text-[#64748B]">Chủ vườn / Nhà cung cấp</div>
                <div className="font-semibold mt-0.5">{selectedArea.farmerName}</div>
                <div className="text-[#64748B] mt-0.5">{selectedArea.phone}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                <div className="text-[#64748B]">Tọa độ & Diện tích</div>
                <div className="font-semibold mt-0.5 tabular-nums">{selectedArea.areaHa} ha</div>
                <div className="text-[#64748B] mt-0.5 tabular-nums">GPS: {selectedArea.gpsLat}, {selectedArea.gpsLng}</div>
              </div>
              <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                <div className="text-[#64748B]">Hồ sơ chứng nhận</div>
                <div className="font-semibold mt-0.5">{selectedArea.certificationInfo}</div>
                {selectedArea.certValidTo && <div className="text-[#64748B]">Hết hạn: {formatDateVN(selectedArea.certValidTo)}</div>}
              </div>
              <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                <div className="text-[#64748B]">Sản lượng thu hoạch / dự kiến</div>
                <div className="font-semibold mt-0.5 tabular-nums">
                  {formatNumber(selectedArea.harvestedYieldKg)} / {formatNumber(selectedArea.expectedYieldKg)} kg
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold mb-2">Lịch sử thu mua từ vùng trồng này</h4>
              <div className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C] border border-[#E2E8E0] dark:border-[#1F382C] rounded-lg">
                {state.purchaseOrders
                  .filter((p) => p.growingAreaId === selectedArea.id)
                  .slice(0, 5)
                  .map((p) => (
                    <div key={p.id} className="px-3 py-2 flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold">{p.code}</span>
                      <span>{formatDateVN(p.dateTime)}</span>
                      <StatusLabel text={p.status} tone={inferStatusTone(p.status)} />
                    </div>
                  ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold mb-2">Lô hàng liên quan</h4>
              <div className="flex flex-wrap gap-2">
                {state.inventoryLots
                  .filter((l) => l.growingAreaId === selectedArea.id)
                  .slice(0, 6)
                  .map((l) => (
                    <span key={l.id} className="px-2.5 py-1 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] font-mono text-xs">
                      {l.lotCode}
                    </span>
                  ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-[#E2E8E0] dark:border-[#1F382C]">
              <button
                type="button"
                onClick={() => {
                  updateGrowingArea(selectedArea.id, {
                    status: selectedArea.status === 'Lưu trữ' ? 'Đang canh tác' : 'Lưu trữ',
                  });
                  setSelectedArea(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C]"
              >
                {selectedArea.status === 'Lưu trữ' ? 'Kích hoạt lại' : 'Lưu trữ hồ sơ'}
              </button>
              <button
                type="button"
                onClick={() =>
                  exportToCSV(
                    `vung-trong-${selectedArea.internalCode}`,
                    ['Mã nội bộ', 'Mã PUC', 'Tên vùng', 'Chủ vườn', 'Diện tích (ha)'],
                    [[selectedArea.internalCode, selectedArea.officialPucCode || '', selectedArea.name, selectedArea.farmerName, selectedArea.areaHa]]
                  )
                }
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
              >
                Xuất hồ sơ CSV
              </button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Add Growing Area Modal */}
      <Modal
        open={openAddArea}
        onClose={() => setOpenAddArea(false)}
        title="Thêm Vùng trồng mới"
        subtitle="Mã vùng trồng nội bộ không tự động thay thế mã số vùng trồng chính thức (PUC)."
        footer={
          <>
            <button type="button" onClick={() => setOpenAddArea(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button type="submit" form="add-area-form" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white">Lưu vùng trồng</button>
          </>
        }
      >
        <form id="add-area-form" onSubmit={handleSaveArea} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="font-semibold block mb-1">Mã vùng trồng nội bộ *</label>
            <input required value={areaForm.internalCode} onChange={(e) => setAreaForm({ ...areaForm, internalCode: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Mã số vùng trồng chính thức (nếu có)</label>
            <input value={areaForm.officialPucCode} onChange={(e) => setAreaForm({ ...areaForm, officialPucCode: e.target.value })} placeholder="Để trống nếu chưa cấp" className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold block mb-1">Tên vùng trồng *</label>
            <input required value={areaForm.name} onChange={(e) => setAreaForm({ ...areaForm, name: e.target.value })} placeholder="VD: Vùng trồng Sầu riêng Cai Lậy Khu B" className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Chủ vườn *</label>
            <input required value={areaForm.farmerName} onChange={(e) => setAreaForm({ ...areaForm, farmerName: e.target.value })} placeholder="VD: Ông Nguyễn Văn Tư" className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Nhà cung cấp liên kết</label>
            <select value={areaForm.supplierId} onChange={(e) => setAreaForm({ ...areaForm, supplierId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Tỉnh / Thành phố</label>
            <input value={areaForm.province} onChange={(e) => setAreaForm({ ...areaForm, province: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Khu vực</label>
            <input value={areaForm.region} onChange={(e) => setAreaForm({ ...areaForm, region: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Loại cây trồng</label>
            <input value={areaForm.cropType} onChange={(e) => setAreaForm({ ...areaForm, cropType: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Diện tích (ha)</label>
            <input type="number" step="0.1" min={0.1} value={areaForm.areaHa} onChange={(e) => setAreaForm({ ...areaForm, areaHa: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Sản lượng dự kiến (kg)</label>
            <input type="number" min={0} value={areaForm.expectedYieldKg} onChange={(e) => setAreaForm({ ...areaForm, expectedYieldKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Hồ sơ chứng nhận</label>
            <input value={areaForm.certificationInfo} onChange={(e) => setAreaForm({ ...areaForm, certificationInfo: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
        </form>
      </Modal>
    </div>
  );
};
