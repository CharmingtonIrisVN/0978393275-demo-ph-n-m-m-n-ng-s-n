import React, { useMemo, useState } from 'react';
import { Kanban, List, Plus } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { CrmLead, CrmStage } from '../../types/erp';
import { DataTable, Modal, PageHeader, StatusLabel, inferStatusTone } from '../../components/ui';
import { formatDateVN, formatNumber } from '../../utils/formulas';
import { HorizontalMetricBars } from '../../components/Charts';

const STAGES: CrmStage[] = [
  'Khách hàng mới',
  'Đang liên hệ',
  'Đã tư vấn',
  'Đã gửi báo giá',
  'Đang đàm phán',
  'Thành công',
  'Không thành công',
];

export const CrmModule: React.FC<{ subView: 'crm-pipeline' | 'marketing' }> = ({ subView }) => {
  const { state, createCrmLead, updateCrmLeadStage } = useErp();
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [dragLeadId, setDragLeadId] = useState<string | null>(null);
  const [openAddLead, setOpenAddLead] = useState(false);

  const [leadForm, setLeadForm] = useState({
    name: '',
    companyName: '',
    phone: '',
    email: '',
    productInterest: state.products[0]?.nameVi || 'Sầu riêng Ri6 Loại A',
    estimatedVolumeKg: 3000,
    targetMarket: 'Nội địa B2B',
    source: 'Direct B2B' as CrmLead['source'],
    notes: '',
  });

  const conversionRate = useMemo(() => {
    const total = state.crmLeads.length;
    const won = state.crmLeads.filter((l) => l.stage === 'Thành công').length;
    return total > 0 ? ((won / total) * 100).toFixed(1) : '0.0';
  }, [state.crmLeads]);

  const sourceBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    state.crmLeads.forEach((l) => {
      counts[l.source] = (counts[l.source] || 0) + 1;
    });
    return Object.entries(counts).map(([label, value]) => ({ label, value, color: '#398D45' }));
  }, [state.crmLeads]);

  if (subView === 'marketing') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Marketing & Hiệu quả Nguồn Lead"
          subtitle="Theo dõi chuyển đổi từ Website công khai, hội chợ nông sản, giới thiệu và kênh B2B."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
            <div className="text-xs text-[#64748B]">Tổng Lead đang theo dõi</div>
            <div className="text-2xl font-bold tabular-nums mt-1">{state.crmLeads.length}</div>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
            <div className="text-xs text-[#64748B]">Lead từ Website công khai</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-[#398D45]">
              {state.crmLeads.filter((l) => l.source === 'Website').length}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
            <div className="text-xs text-[#64748B]">Tỷ lệ chuyển đổi thành công</div>
            <div className="text-2xl font-bold tabular-nums mt-1 text-[#103D2C] dark:text-[#F5D78E]">{conversionRate}%</div>
          </div>
        </div>
        <HorizontalMetricBars title="Phân bổ Lead theo nguồn tiếp nhận" items={sourceBreakdown} valueFormatter={(v) => `${v} lead`} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quản lý CRM & Đường ống Kinh doanh (Pipeline)"
        subtitle={`Kéo thả thẻ giữa các cột hoặc chọn trạng thái · Tỷ lệ chuyển đổi thành công: ${conversionRate}%`}
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B] p-0.5">
              <button type="button" onClick={() => setViewMode('kanban')} className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1 ${viewMode === 'kanban' ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'}`}>
                <Kanban className="w-3.5 h-3.5" />
                <span>Kanban</span>
              </button>
              <button type="button" onClick={() => setViewMode('table')} className={`px-2.5 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1 ${viewMode === 'table' ? 'bg-[#103D2C] text-white' : 'text-[#64748B]'}`}>
                <List className="w-3.5 h-3.5" />
                <span>Bảng</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setOpenAddLead(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm cơ hội Lead</span>
            </button>
          </div>
        }
      />

      {viewMode === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const leads = state.crmLeads.filter((l) => l.stage === stage);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragLeadId) {
                    updateCrmLeadStage(dragLeadId, stage);
                    setDragLeadId(null);
                  }
                }}
                className="w-72 shrink-0 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] flex flex-col max-h-[640px]"
              >
                <div className="px-3.5 py-2.5 border-b border-[#E2E8E0] dark:border-[#1F382C] flex items-center justify-between">
                  <span className="text-xs font-bold">{stage}</span>
                  <span className="text-xs font-mono font-semibold text-[#64748B]">{leads.length}</span>
                </div>
                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {leads.map((lead) => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={() => setDragLeadId(lead.id)}
                      className="p-3 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/60 dark:bg-[#0E1C15] cursor-grab space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                        <span className="font-mono font-semibold">{lead.code}</span>
                        <span>{lead.source}</span>
                      </div>
                      <div className="text-xs font-bold">{lead.name}</div>
                      <div className="text-[11px] text-[#64748B]">{lead.productInterest} · {formatNumber(lead.estimatedVolumeKg)} {lead.unit}</div>
                      <div className="pt-1.5 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-[#64748B]">Hẹn: {formatDateVN(lead.nextFollowUpDate)}</span>
                        <select
                          value={lead.stage}
                          onChange={(e) => updateCrmLeadStage(lead.id, e.target.value as CrmStage)}
                          aria-label="Đổi giai đoạn"
                          className="text-[10px] px-1.5 py-0.5 rounded border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
                        >
                          {STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable
          data={state.crmLeads}
          searchFilter={(l, q) => l.name.toLowerCase().includes(q) || l.productInterest.toLowerCase().includes(q)}
          columns={[
            { key: 'code', label: 'Mã Lead', render: (l) => <span className="font-mono text-xs font-bold">{l.code}</span> },
            {
              key: 'name',
              label: 'Khách hàng tiềm năng',
              render: (l) => (
                <div>
                  <div className="font-semibold">{l.name}</div>
                  <div className="text-xs text-[#64748B]">{l.phone} · {l.source}</div>
                </div>
              ),
            },
            { key: 'prd', label: 'Nhu cầu', render: (l) => <span className="text-xs">{l.productInterest} ({formatNumber(l.estimatedVolumeKg)} {l.unit})</span> },
            { key: 'stage', label: 'Giai đoạn', render: (l) => <StatusLabel text={l.stage} tone={inferStatusTone(l.stage)} /> },
            { key: 'pic', label: 'Phụ trách', render: (l) => <span className="text-xs">{l.assignedTo}</span> },
          ]}
        />
      )}

      <Modal
        open={openAddLead}
        onClose={() => setOpenAddLead(false)}
        title="Thêm Lead / Cơ hội Kinh doanh"
        footer={
          <>
            <button type="button" onClick={() => setOpenAddLead(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button
              type="button"
              onClick={() => {
                if (!leadForm.name.trim()) return;
                createCrmLead({
                  organizationId: state.organization.id,
                  name: leadForm.name,
                  companyName: leadForm.companyName || leadForm.name,
                  phone: leadForm.phone || '0909888777',
                  email: leadForm.email || 'lead@buyer.demo',
                  productInterest: leadForm.productInterest,
                  estimatedVolumeKg: leadForm.estimatedVolumeKg,
                  unit: 'kg',
                  targetMarket: leadForm.targetMarket,
                  deliveryAddress: 'TP. HCM',
                  qualityRequirement: 'Hàng đạt chuẩn QC',
                  source: leadForm.source,
                  stage: 'Khách hàng mới',
                  assignedTo: 'Phan Thanh Trúc',
                  nextFollowUpDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
                  notes: leadForm.notes,
                });
                setOpenAddLead(false);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              Lưu Lead CRM
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="font-semibold block mb-1">Tên khách hàng / Đối tác *</label>
            <input value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Số điện thoại</label>
            <input value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Nguồn khách hàng</label>
            <select value={leadForm.source} onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value as CrmLead['source'] })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              <option value="Direct B2B">Direct B2B</option>
              <option value="Website">Website</option>
              <option value="Hội chợ">Hội chợ</option>
              <option value="Giới thiệu">Giới thiệu</option>
              <option value="Facebook/Zalo">Facebook/Zalo</option>
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Sản phẩm quan tâm</label>
            <input value={leadForm.productInterest} onChange={(e) => setLeadForm({ ...leadForm, productInterest: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Sản lượng dự kiến (kg)</label>
            <input type="number" min={1} value={leadForm.estimatedVolumeKg} onChange={(e) => setLeadForm({ ...leadForm, estimatedVolumeKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
