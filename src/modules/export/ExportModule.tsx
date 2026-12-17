import React, { useState } from 'react';
import { AlertTriangle, Plus, Ship } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { ExportContract } from '../../types/erp';
import { DataTable, Drawer, Modal, PageHeader, StatusLabel, inferStatusTone } from '../../components/ui';
import { formatDateVN, formatNumber, formatUSD } from '../../utils/formulas';

export const ExportModule: React.FC<{
  subView: 'export-contracts' | 'export-docs' | 'containers';
}> = ({ subView }) => {
  const { state, createExportContract, updateExportDocStatus } = useErp();
  const [selectedExp, setSelectedExp] = useState<ExportContract | null>(null);
  const [openModal, setOpenModal] = useState(false);

  const [form, setForm] = useState({
    customerId: state.customers.find((c) => c.country !== 'Việt Nam')?.id || state.customers[0]?.id || '',
    destinationCountry: 'Nhật Bản',
    productId: state.products[0]?.id || '',
    quantityKg: 14000,
    exportPriceUsdPerKg: 4.8,
    incoterms: 'CIF' as ExportContract['incoterms'],
    paymentMethod: 'L/C' as ExportContract['paymentMethod'],
    containerNo: 'MSKU9012884',
    carrier: 'Maersk Line',
    portOfLoading: 'Cảng Cát Lái (VNSGN)',
    portOfDischarge: 'Cảng Kobe (JPUKB)',
    etd: '2026-12-24',
    eta: '2027-01-04',
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          subView === 'export-docs'
            ? 'Checklist Hồ sơ & Chứng từ Xuất khẩu theo Thị trường'
            : subView === 'containers'
            ? 'Quản lý Container, Lịch tàu ETD/ETA & Vận chuyển Biển'
            : 'Quản lý Hợp đồng Xuất khẩu Nông sản'
        }
        subtitle="Theo dõi hợp đồng ngoại thương, ngoại tệ, Incoterms và danh mục chứng từ cấu hình theo từng thị trường."
        actions={
          <button
            type="button"
            onClick={() => setOpenModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo hồ sơ xuất khẩu</span>
          </button>
        }
      />

      <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/25 border border-[#F59E0B]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#92400E] dark:text-[#FCD34D]">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Lưu ý nghiệp vụ: Danh mục chứng từ thay đổi theo từng thị trường và sản phẩm. Hệ thống chỉ hỗ trợ theo dõi tiến độ chuẩn bị và không tự động xác nhận lô hàng đã đủ điều kiện pháp lý thông quan khi chưa có kiểm tra thực tế.
        </span>
      </div>

      <DataTable
        data={state.exportContracts}
        searchFilter={(e, q) => e.code.toLowerCase().includes(q) || e.destinationCountry.toLowerCase().includes(q) || e.containerNo.toLowerCase().includes(q)}
        onRowClick={(e) => setSelectedExp(e)}
        columns={[
          {
            key: 'code',
            label: 'Hợp đồng & Container',
            render: (e) => (
              <div>
                <div className="font-mono font-bold text-xs">{e.code}</div>
                <div className="text-[11px] font-mono text-[#64748B]">{e.containerNo} · {e.carrier}</div>
              </div>
            ),
          },
          {
            key: 'dest',
            label: 'Thị trường & Khách hàng',
            render: (e) => (
              <div>
                <div className="font-semibold">{e.destinationCountry} ({e.incoterms})</div>
                <div className="text-xs text-[#64748B]">{state.customers.find((c) => c.id === e.customerId)?.name}</div>
              </div>
            ),
          },
          {
            key: 'prd',
            label: 'Sản phẩm & Sản lượng',
            render: (e) => (
              <div className="text-xs">
                <div className="font-semibold">{state.products.find((p) => p.id === e.productId)?.nameVi}</div>
                <div className="tabular-nums text-[#64748B]">{formatNumber(e.quantityKg)} kg</div>
              </div>
            ),
          },
          { key: 'val', label: 'Giá trị USD', align: 'right', render: (e) => <span className="font-bold tabular-nums">{formatUSD(e.totalValueUsd)}</span> },
          { key: 'etd', label: 'ETD → ETA', render: (e) => <span className="text-xs tabular-nums">{formatDateVN(e.etd)} → {formatDateVN(e.eta)}</span> },
          {
            key: 'docs',
            label: 'Hồ sơ kiểm tra',
            render: (e) => {
              const done = e.documents.filter((d) => d.status === 'Đã kiểm tra').length;
              return <span className="text-xs font-semibold tabular-nums">{done}/{e.documents.length} chứng từ</span>;
            },
          },
          { key: 'status', label: 'Tiến độ', render: (e) => <StatusLabel text={e.status} tone={inferStatusTone(e.status)} /> },
        ]}
      />

      <Drawer
        open={Boolean(selectedExp)}
        onClose={() => setSelectedExp(null)}
        title={`Hồ sơ Xuất khẩu ${selectedExp?.code || ''}`}
        subtitle={selectedExp ? `${selectedExp.destinationCountry} · ${selectedExp.portOfLoading} → ${selectedExp.portOfDischarge}` : ''}
      >
        {selectedExp && (() => {
          const live = state.exportContracts.find((x) => x.id === selectedExp.id) || selectedExp;
          return (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                  <div className="text-[#64748B]">Container & Hãng tàu</div>
                  <div className="font-bold mt-0.5 font-mono">{live.containerNo}</div>
                  <div>{live.carrier} · {live.incoterms} · {live.paymentMethod}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
                  <div className="text-[#64748B]">Giá trị hợp đồng</div>
                  <div className="font-bold mt-0.5 text-sm tabular-nums">{formatUSD(live.totalValueUsd)}</div>
                  <div className="tabular-nums">Tỷ giá tham chiếu: {formatNumber(live.exchangeRateVnd)} VNĐ/USD</div>
                </div>
              </div>

              <div>
                <h4 className="font-bold mb-2">Checklist Chứng từ theo thị trường ({live.destinationCountry})</h4>
                <div className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C] border border-[#E2E8E0] dark:border-[#1F382C] rounded-lg">
                  {live.documents.map((doc) => (
                    <div key={doc.name} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold">{doc.name}</div>
                        <div className="text-[11px] text-[#64748B]">{doc.requiredForMarket ? 'Yêu cầu cho thị trường này' : 'Tùy chọn theo điều kiện lô hàng'}</div>
                      </div>
                      <select
                        value={doc.status}
                        onChange={(e) =>
                          updateExportDocStatus(
                            live.id,
                            doc.name,
                            e.target.value as ExportContract['documents'][number]['status']
                          )
                        }
                        className="px-2 py-1 rounded border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
                      >
                        <option value="Chưa có">Chưa có</option>
                        <option value="Đang chuẩn bị">Đang chuẩn bị</option>
                        <option value="Đã kiểm tra">Đã kiểm tra</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}
      </Drawer>

      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Tạo Hợp đồng Xuất khẩu mới"
        footer={
          <>
            <button type="button" onClick={() => setOpenModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button
              type="button"
              onClick={() => {
                createExportContract({
                  organizationId: state.organization.id,
                  customerId: form.customerId,
                  destinationCountry: form.destinationCountry,
                  productId: form.productId,
                  quantityKg: form.quantityKg,
                  packagingSpec: 'Thùng carton xuất khẩu · Pallet ISPM-15',
                  exportPriceUsdPerKg: form.exportPriceUsdPerKg,
                  exchangeRateVnd: 25400,
                  totalValueUsd: Number((form.quantityKg * form.exportPriceUsdPerKg).toFixed(2)),
                  incoterms: form.incoterms,
                  paymentMethod: form.paymentMethod,
                  containerNo: form.containerNo,
                  carrier: form.carrier,
                  portOfLoading: form.portOfLoading,
                  portOfDischarge: form.portOfDischarge,
                  etd: form.etd,
                  eta: form.eta,
                  documents: [
                    { name: 'Commercial Invoice', requiredForMarket: true, status: 'Đang chuẩn bị' },
                    { name: 'Packing List', requiredForMarket: true, status: 'Đang chuẩn bị' },
                    { name: 'Hợp đồng ngoại thương', requiredForMarket: true, status: 'Đã kiểm tra' },
                    { name: 'Chứng thư Kiểm dịch thực vật (Phyto)', requiredForMarket: form.destinationCountry !== 'Singapore', status: 'Chưa có' },
                  ],
                  status: 'Đang chuẩn bị hồ sơ',
                });
                setOpenModal(false);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              Lưu hồ sơ xuất khẩu
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="font-semibold block mb-1">Thị trường đích</label>
            <input value={form.destinationCountry} onChange={(e) => setForm({ ...form, destinationCountry: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Sản phẩm xuất khẩu</label>
            <select value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {state.products.map((p) => <option key={p.id} value={p.id}>{p.nameVi}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Sản lượng (kg)</label>
            <input type="number" min={100} value={form.quantityKg} onChange={(e) => setForm({ ...form, quantityKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Giá xuất (USD/kg)</label>
            <input type="number" step="0.1" min={0.1} value={form.exportPriceUsdPerKg} onChange={(e) => setForm({ ...form, exportPriceUsdPerKg: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
