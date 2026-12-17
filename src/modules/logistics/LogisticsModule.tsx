import React, { useState } from 'react';
import { AlertTriangle, Plus, Truck } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { Shipment } from '../../types/erp';
import { DataTable, Modal, PageHeader, StatusLabel, inferStatusTone } from '../../components/ui';
import { formatDateTimeVN, formatNumber, formatVND } from '../../utils/formulas';

export const LogisticsModule: React.FC<{
  subView: 'delivery-dispatch' | 'vehicles' | 'drivers';
}> = ({ subView }) => {
  const { state, createShipment, updateShipmentStatus } = useErp();
  const [openModal, setOpenModal] = useState(false);

  const readyOrders = state.salesOrders.filter((o) => o.status !== 'Đã hủy');
  const [form, setForm] = useState({
    salesOrderId: readyOrders[0]?.id || '',
    vehicleId: state.vehicles[0]?.id || '',
    driverId: state.drivers[0]?.id || '',
    pickupLocation: 'Kho Lạnh Bình Dương',
    deliveryLocation: 'Kho khách hàng / Cảng Cát Lái',
    shippingCostVnd: 650000,
    storageCondition: 'Xe tải lạnh 10–13°C',
  });

  if (subView === 'vehicles') {
    return (
      <div className="space-y-6">
        <PageHeader title="Quản lý Phương tiện Vận chuyển" subtitle="Danh sách đội xe tải lạnh và xe container liên kết." />
        <DataTable
          data={state.vehicles}
          columns={[
            { key: 'code', label: 'Mã xe', render: (v) => <span className="font-mono font-bold text-xs">{v.code}</span> },
            { key: 'plate', label: 'Biển số', render: (v) => <span className="font-mono font-semibold">{v.plateNumber}</span> },
            { key: 'type', label: 'Loại phương tiện', render: (v) => <span>{v.type}</span> },
            { key: 'cap', label: 'Tải trọng', align: 'right', render: (v) => <span className="tabular-nums">{formatNumber(v.capacityKg)} kg</span> },
            { key: 'st', label: 'Trạng thái', render: (v) => <StatusLabel text={v.status} tone={inferStatusTone(v.status)} /> },
          ]}
        />
      </div>
    );
  }

  if (subView === 'drivers') {
    return (
      <div className="space-y-6">
        <PageHeader title="Quản lý Đội ngũ Tài xế" subtitle="Theo dõi bằng lái, liên hệ và tình trạng phân công giao hàng." />
        <DataTable
          data={state.drivers}
          columns={[
            { key: 'name', label: 'Họ tên tài xế', render: (d) => <span className="font-semibold">{d.name}</span> },
            { key: 'phone', label: 'Điện thoại', render: (d) => <span className="font-mono text-xs">{d.phone}</span> },
            { key: 'lic', label: 'Hạng GPLX', render: (d) => <span className="font-semibold">{d.licenseClass}</span> },
            { key: 'st', label: 'Trạng thái', render: (d) => <StatusLabel text={d.status} tone={inferStatusTone(d.status)} /> },
          ]}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Điều phối Giao hàng & Vận tải (Logistics)"
        subtitle="Phân công xe, tài xế, theo dõi điều kiện bảo quản và cập nhật biên bản giao nhận."
        actions={
          <button
            type="button"
            onClick={() => setOpenModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
          >
            <Plus className="w-4 h-4" />
            <span>Điều phối chuyến mới</span>
          </button>
        }
      />

      <div className="rounded-xl bg-[#FEF3C7]/60 dark:bg-[#78350F]/25 border border-[#F59E0B]/40 p-3.5 flex items-start gap-2.5 text-xs text-[#92400E] dark:text-[#FCD34D]">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Chế độ Demo: Chưa tích hợp định vị GPS thực tế trên phương tiện. Trạng thái hành trình được cập nhật thủ công và gắn nhãn mô phỏng Demo.
        </span>
      </div>

      <DataTable
        data={state.shipments}
        searchFilter={(s, q) => s.code.toLowerCase().includes(q) || s.deliveryLocation.toLowerCase().includes(q)}
        columns={[
          {
            key: 'code',
            label: 'Mã chuyến & Đơn hàng',
            render: (s) => {
              const so = state.salesOrders.find((o) => o.id === s.salesOrderId);
              return (
                <div>
                  <div className="font-mono font-bold text-xs">{s.code}</div>
                  <div className="text-[11px] font-mono text-[#64748B]">{so?.code} · {formatDateTimeVN(s.plannedAt)}</div>
                </div>
              );
            },
          },
          {
            key: 'veh',
            label: 'Phương tiện & Tài xế',
            render: (s) => {
              const v = state.vehicles.find((x) => x.id === s.vehicleId);
              const d = state.drivers.find((x) => x.id === s.driverId);
              return (
                <div className="text-xs">
                  <div className="font-semibold">{v?.plateNumber} ({v?.type})</div>
                  <div className="text-[#64748B]">{d?.name} · {d?.phone}</div>
                </div>
              );
            },
          },
          {
            key: 'route',
            label: 'Điểm giao & Bảo quản',
            render: (s) => (
              <div className="text-xs">
                <div className="truncate max-w-[200px]">{s.deliveryLocation}</div>
                <div className="text-[#64748B]">{s.storageCondition}</div>
              </div>
            ),
          },
          { key: 'wt', label: 'KL / Cước', align: 'right', render: (s) => <span className="text-xs tabular-nums">{formatNumber(s.weightKg)} kg · {formatVND(s.shippingCostVnd)}</span> },
          {
            key: 'status',
            label: 'Cập nhật trạng thái',
            render: (s) => (
              <select
                value={s.status}
                onChange={(e) => updateShipmentStatus(s.id, e.target.value as Shipment['status'])}
                className="text-xs px-2 py-1 rounded border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]"
              >
                {(['Chờ điều phối', 'Đã điều xe', 'Đã lấy hàng', 'Đang vận chuyển', 'Đã giao', 'Phát sinh sự cố', 'Hoàn tất'] as Shipment['status'][]).map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            ),
          },
        ]}
      />

      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Điều phối Chuyến giao hàng"
        footer={
          <>
            <button type="button" onClick={() => setOpenModal(false)} className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0]">Hủy</button>
            <button
              type="button"
              onClick={() => {
                const so = state.salesOrders.find((o) => o.id === form.salesOrderId);
                const weightKg = so?.items.reduce((s, it) => s + it.quantityKg, 0) || 500;
                createShipment({
                  organizationId: state.organization.id,
                  salesOrderId: form.salesOrderId,
                  lotCodes: so?.items.map((it) => state.inventoryLots.find((l) => l.id === it.lotId)?.lotCode || 'FIFO') || [],
                  vehicleId: form.vehicleId,
                  driverId: form.driverId,
                  pickupLocation: form.pickupLocation,
                  deliveryLocation: form.deliveryLocation,
                  plannedAt: new Date().toISOString(),
                  weightKg,
                  cartonCount: Math.ceil(weightKg / 10),
                  shippingCostVnd: form.shippingCostVnd,
                  storageCondition: form.storageCondition,
                  simulatedGpsLabel: 'Dữ liệu điều phối Demo (Chưa kết nối GPS)',
                  status: 'Đã điều xe',
                  notes: 'Điều phối từ trung tâm Logistics',
                });
                setOpenModal(false);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              Xác nhận điều xe
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="sm:col-span-2">
            <label className="font-semibold block mb-1">Đơn hàng giao</label>
            <select value={form.salesOrderId} onChange={(e) => setForm({ ...form, salesOrderId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {readyOrders.map((o) => <option key={o.id} value={o.id}>{o.code} · {state.customers.find((c) => c.id === o.customerId)?.name}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Phương tiện</label>
            <select value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {state.vehicles.map((v) => <option key={v.id} value={v.id}>{v.plateNumber} - {v.type}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold block mb-1">Tài xế</label>
            <select value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
              {state.drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold block mb-1">Điểm giao hàng</label>
            <input value={form.deliveryLocation} onChange={(e) => setForm({ ...form, deliveryLocation: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
          </div>
        </div>
      </Modal>
    </div>
  );
};
