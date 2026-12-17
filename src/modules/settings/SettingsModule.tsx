import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  RefreshCw,
  ShieldCheck,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PermissionKey, RoleKey } from '../../types/erp';
import { DataTable, Modal, PageHeader, StatusLabel, TableColumn } from '../../components/ui';
import { formatDateTimeVN } from '../../utils/formulas';
import { GENERATED_IMAGES } from '../../data/demoSeed';
import { SupabaseBackendPanel } from './SupabaseBackendPanel';

const ALL_PERMISSIONS: { key: PermissionKey; label: string }[] = [
  { key: 'view', label: 'Xem dữ liệu' },
  { key: 'create', label: 'Tạo mới' },
  { key: 'edit', label: 'Chỉnh sửa' },
  { key: 'archive', label: 'Lưu trữ' },
  { key: 'approve', label: 'Duyệt / QC' },
  { key: 'export', label: 'Xuất file' },
  { key: 'view_cost', label: 'Xem giá vốn' },
  { key: 'view_profit', label: 'Xem lợi nhuận' },
  { key: 'view_debt', label: 'Xem công nợ' },
  { key: 'manage_users', label: 'Quản lý nhân sự' },
  { key: 'manage_settings', label: 'Cấu hình hệ thống' },
];

const ROLE_MATRIX: Record<RoleKey, PermissionKey[]> = {
  super_admin: ALL_PERMISSIONS.map((p) => p.key),
  owner: ALL_PERMISSIONS.map((p) => p.key),
  director: ['view', 'create', 'edit', 'approve', 'export', 'view_cost', 'view_profit', 'view_debt'],
  farm_manager: ['view', 'create', 'edit', 'approve', 'export'],
  procurement_staff: ['view', 'create', 'edit', 'export'],
  warehouse_manager: ['view', 'create', 'edit', 'approve', 'export'],
  warehouse_staff: ['view', 'create', 'edit'],
  qc_staff: ['view', 'create', 'edit', 'approve', 'export'],
  production_staff: ['view', 'create', 'edit'],
  sales_staff: ['view', 'create', 'edit', 'export'],
  accountant: ['view', 'create', 'edit', 'approve', 'export', 'view_cost', 'view_profit', 'view_debt'],
  export_staff: ['view', 'create', 'edit', 'export'],
  logistics_staff: ['view', 'create', 'edit', 'export'],
  farmer: ['view', 'create'],
  customer_dealer: ['view', 'create'],
};

export const DemoRoleLoginModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onRoleSelected?: (role: RoleKey) => void;
}> = ({ open, onClose, onRoleSelected }) => {
  const { state, activeUser, switchUser, backendStatus, supabaseUser, supabaseProfile } = useErp();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Chuyển Vai trò Tài khoản Demo (15 Nhóm Quyền)"
      subtitle="Cho phép kiểm thử phân quyền ERP, Cổng Nhà vườn và Cổng Khách hàng ngay lập tức."
      size="xl"
    >
      <div className="space-y-4">
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 space-y-1">
          {backendStatus.connected && supabaseUser ? (
            <p>
              <strong>Supabase Auth đang hoạt động:</strong> {supabaseUser.email} (Vai trò máy chủ:{' '}
              <strong>{supabaseProfile?.roleLabel || activeUser.roleLabel}</strong>). Quyền hạn thực tế trên API &amp; RLS được kiểm soát ở máy chủ Supabase.
            </p>
          ) : (
            <p>
              Lưu ý: Đây là màn hình chuyển vai trò mô phỏng trong <strong>DEMO MODE</strong> (lưu cục bộ). Để đăng nhập <strong>Supabase Auth</strong> &amp; bật RBAC máy chủ, vào mục <strong>Sao lưu &amp; Khôi phục</strong> hoặc <strong>Cấu hình hệ thống</strong>.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {state.users.map((u) => {
            const isCurrent = u.id === activeUser.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  switchUser(u.id);
                  if (onRoleSelected) onRoleSelected(u.role);
                  onClose();
                }}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  isCurrent
                    ? 'border-[#398D45] bg-[#F4F8F0] dark:bg-[#172E23]'
                    : 'border-[#E2E8E0] dark:border-[#1F382C] hover:bg-[#F4F8F0]/60 dark:hover:bg-[#172E23]/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img
                    src={u.avatarUrl || GENERATED_IMAGES.directorAvatar}
                    alt={u.fullName}
                    className="w-10 h-10 rounded-full object-cover border border-[#E2E8E0]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold truncate">{u.fullName}</div>
                    <div className="text-xs font-semibold text-[#398D45] truncate">{u.roleLabel}</div>
                    <div className="text-[11px] text-[#64748B] truncate">{u.department}</div>
                  </div>
                </div>
                {isCurrent && (
                  <div className="mt-2 pt-2 border-t border-[#E2E8E0] dark:border-[#1F382C]">
                    <StatusLabel text="Đang đăng nhập" tone="green" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
};

export const SettingsModule: React.FC<{
  subView: 'hr-users' | 'rbac-permissions' | 'system-settings' | 'audit-logs' | 'backup-restore';
  onOpenRoleModal: () => void;
}> = ({ subView, onOpenRoleModal }) => {
  const {
    state,
    activeUser,
    hasPermission,
    switchUser,
    updateOrganization,
    backupDemoData,
    restoreDemoData,
    importDemoDataJson,
    showToast,
  } = useErp();

  const [orgForm, setOrgForm] = useState(state.organization);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (subView === 'hr-users') {
    const columns: TableColumn<(typeof state.users)[number]>[] = [
      { key: 'name', label: 'Họ và tên', render: (u) => <span className="font-semibold">{u.fullName}</span> },
      { key: 'role', label: 'Vai trò', render: (u) => u.roleLabel },
      { key: 'dept', label: 'Phòng ban', render: (u) => u.department },
      { key: 'email', label: 'Email', render: (u) => u.email },
      { key: 'phone', label: 'Điện thoại', render: (u) => u.phone },
      { key: 'status', label: 'Trạng thái', render: (u) => <StatusLabel text={u.status} tone="green" /> },
      {
        key: 'act',
        label: 'Thao tác Demo',
        render: (u) => (
          <button
            type="button"
            onClick={() => switchUser(u.id)}
            className="text-xs font-semibold text-[#398D45] hover:underline"
          >
            {u.id === activeUser.id ? 'Đang dùng' : 'Chuyển sang tài khoản này'}
          </button>
        ),
      },
    ];

    return (
      <div className="space-y-6">
        <PageHeader
          title="Quản lý Nhân sự & Tài khoản (15 Vai trò)"
          subtitle="Danh sách nhân sự vận hành hệ thống ERP theo phòng ban và vai trò."
          actions={
            <button
              type="button"
              onClick={onOpenRoleModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <UserCheck className="w-4 h-4" />
              <span>Đổi vai trò Demo</span>
            </button>
          }
        />

        <DataTable
          data={state.users}
          columns={columns}
          searchFilter={(u, q) =>
            u.fullName.toLowerCase().includes(q) ||
            u.roleLabel.toLowerCase().includes(q) ||
            u.department.toLowerCase().includes(q)
          }
        />
      </div>
    );
  }

  if (subView === 'rbac-permissions') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Ma trận Phân quyền Người dùng (RBAC)"
          subtitle="Kiểm soát quyền truy cập giá vốn, lợi nhuận, công nợ, duyệt phiếu và quản trị theo vai trò."
          actions={
            <button
              type="button"
              onClick={onOpenRoleModal}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              Thử nghiệm vai trò khác
            </button>
          }
        />

        <div className="p-4 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] text-xs flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#398D45] shrink-0" />
          <span>
            Vai trò hiện tại: <strong>{activeUser.roleLabel}</strong> ({activeUser.fullName}). Quyền xem giá vốn/lợi nhuận:{' '}
            <strong>{hasPermission('view_profit') ? 'Được phép' : 'Bị ẩn theo phân quyền'}</strong>.
          </span>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F8F0] dark:bg-[#0E1C15] border-b border-[#E2E8E0] dark:border-[#1F382C]">
              <tr>
                <th className="px-4 py-3 font-bold">Vai trò</th>
                {ALL_PERMISSIONS.map((p) => (
                  <th key={p.key} className="px-2.5 py-3 text-center font-semibold whitespace-nowrap">
                    {p.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
              {state.users.map((u) => {
                const perms = ROLE_MATRIX[u.role] || [];
                return (
                  <tr key={u.id} className={u.id === activeUser.id ? 'bg-[#F4F8F0]/60 dark:bg-[#172E23]' : ''}>
                    <td className="px-4 py-2.5 font-semibold whitespace-nowrap">{u.roleLabel}</td>
                    {ALL_PERMISSIONS.map((p) => (
                      <td key={p.key} className="px-2.5 py-2.5 text-center">
                        {perms.includes(p.key) ? (
                          <span className="text-[#16A34A] font-bold">✓</span>
                        ) : (
                          <span className="text-[#94A3B8]">–</span>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (subView === 'audit-logs') {
    const columns: TableColumn<(typeof state.auditLogs)[number]>[] = [
      { key: 'ts', label: 'Thời gian', render: (a) => formatDateTimeVN(a.timestamp) },
      { key: 'actor', label: 'Người thực hiện', render: (a) => <span className="font-semibold">{a.actor}</span> },
      { key: 'role', label: 'Vai trò', render: (a) => a.role },
      { key: 'act', label: 'Hành động', render: (a) => <StatusLabel text={a.action} tone="blue" /> },
      { key: 'ent', label: 'Đối tượng', render: (a) => <span className="font-mono-num">{a.entity}</span> },
      { key: 'det', label: 'Chi tiết', render: (a) => a.detail },
    ];

    return (
      <div className="space-y-6">
        <PageHeader
          title="Nhật ký Hoạt động Hệ thống (Audit Logs)"
          subtitle="Ghi nhận các thao tác tạo phiếu, kiểm định QC, chuyển kho, sản xuất, bán hàng và khôi phục dữ liệu."
        />
        <DataTable
          data={state.auditLogs}
          columns={columns}
          searchFilter={(a, q) =>
            a.actor.toLowerCase().includes(q) ||
            a.action.toLowerCase().includes(q) ||
            a.entity.toLowerCase().includes(q) ||
            a.detail.toLowerCase().includes(q)
          }
        />
      </div>
    );
  }

  if (subView === 'backup-restore') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Sao lưu & Khôi phục Dữ liệu Demo"
          subtitle="Dữ liệu thao tác được lưu bền vững trong LocalStorage và không tự động reset khi tải lại trang."
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#F4F8F0] dark:bg-[#172E23] text-[#103D2C] dark:text-[#8BC34A] flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Sao lưu Dữ liệu Demo (JSON)</h3>
              <p className="text-xs text-[#64748B] mt-1">
                Tải toàn bộ vùng trồng, phiếu thu mua, lô tồn kho, đơn hàng, công nợ và nhật ký hiện tại ra file JSON.
              </p>
            </div>
            <button
              type="button"
              onClick={backupDemoData}
              className="w-full py-2.5 rounded-xl bg-[#103D2C] text-white text-sm font-semibold hover:bg-[#164B35]"
            >
              Tải bản sao lưu JSON
            </button>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-4">
            <div className="w-10 h-10 rounded-xl bg-[#F4F8F0] dark:bg-[#172E23] text-[#398D45] flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Nhập từ bản sao lưu JSON</h3>
              <p className="text-xs text-[#64748B] mt-1">
                Khôi phục lại toàn bộ trạng thái từ tệp JSON đã sao lưu trước đó.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (typeof reader.result === 'string') {
                    importDemoDataJson(reader.result);
                  }
                };
                reader.readAsText(file);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 rounded-xl border border-[#103D2C] text-[#103D2C] dark:border-[#8BC34A] dark:text-[#8BC34A] text-sm font-semibold"
            >
              Chọn tệp JSON khôi phục
            </button>
          </div>

          <div className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-red-200 dark:border-red-900/60 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-950/30 text-[#DC2626] flex items-center justify-center">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#DC2626]">Khôi phục dữ liệu mẫu gốc</h3>
              <p className="text-xs text-[#64748B] mt-1">
                Đưa toàn bộ dữ liệu về bộ dữ liệu Demo ban đầu. Thao tác này yêu cầu xác nhận trước khi thực hiện.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 rounded-xl bg-[#DC2626] text-white text-sm font-semibold hover:opacity-90"
            >
              Khôi phục dữ liệu Demo
            </button>
          </div>
        </div>

        <SupabaseBackendPanel />

        <Modal
          open={confirmReset}
          onClose={() => setConfirmReset(false)}
          title="Xác nhận khôi phục dữ liệu Demo"
          size="md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 text-sm rounded-lg border border-[#E2E8E0] dark:border-[#1F382C]"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  restoreDemoData();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#DC2626] text-white"
              >
                Xác nhận khôi phục
              </button>
            </>
          }
        >
          <div className="flex items-start gap-3 text-sm">
            <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            <p>
              Toàn bộ phiếu thu mua, đơn hàng, nhật ký và cấu hình bạn đã nhập thủ công sẽ được thay thế bằng bộ dữ liệu Demo chuẩn ban đầu. Hãy chắc chắn bạn đã sao lưu JSON nếu cần giữ lại.
            </p>
          </div>
        </Modal>
      </div>
    );
  }

  // system-settings
  return (
    <div className="space-y-6">
      <PageHeader
        title="Cấu hình Hệ thống & White-label Doanh nghiệp"
        subtitle="Tùy chỉnh tên doanh nghiệp, logo chữ, màu nhận diện, thông tin liên hệ hiển thị trên ERP, phiếu in và Website công khai."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateOrganization(orgForm);
          showToast('success', 'Đã lưu cấu hình thương hiệu doanh nghiệp');
        }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]"
      >
        <div className="space-y-3 text-sm">
          <div>
            <label className="text-xs font-semibold block mb-1">Tên doanh nghiệp</label>
            <input
              type="text"
              value={orgForm.name}
              onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Slogan thương hiệu</label>
            <input
              type="text"
              value={orgForm.slogan}
              onChange={(e) => setOrgForm({ ...orgForm, slogan: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Logo chữ viết tắt</label>
              <input
                type="text"
                value={orgForm.logoText}
                onChange={(e) => setOrgForm({ ...orgForm, logoText: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Mã số thuế</label>
              <input
                type="text"
                value={orgForm.taxCode}
                onChange={(e) => setOrgForm({ ...orgForm, taxCode: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Màu chủ đạo (Forest Green)</label>
              <input
                type="color"
                value={orgForm.primaryColor}
                onChange={(e) => setOrgForm({ ...orgForm, primaryColor: e.target.value })}
                className="w-full h-10 rounded-lg border border-[#E2E8E0]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Màu nhấn (Gold)</label>
              <input
                type="color"
                value={orgForm.goldColor}
                onChange={(e) => setOrgForm({ ...orgForm, goldColor: e.target.value })}
                className="w-full h-10 rounded-lg border border-[#E2E8E0]"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3 text-sm">
          <div>
            <label className="text-xs font-semibold block mb-1">Địa chỉ trụ sở</label>
            <input
              type="text"
              value={orgForm.address}
              onChange={(e) => setOrgForm({ ...orgForm, address: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold block mb-1">Hotline</label>
              <input
                type="text"
                value={orgForm.phone}
                onChange={(e) => setOrgForm({ ...orgForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold block mb-1">Email</label>
              <input
                type="email"
                value={orgForm.email}
                onChange={(e) => setOrgForm({ ...orgForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1">Website</label>
            <input
              type="text"
              value={orgForm.website}
              onChange={(e) => setOrgForm({ ...orgForm, website: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F4F8F0]/50 dark:bg-[#0E1C15]"
            />
          </div>

          <div className="pt-4">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#103D2C] text-white font-semibold hover:bg-[#164B35]"
            >
              Lưu &amp; Áp dụng toàn hệ thống
            </button>
          </div>
        </div>
      </form>

      <SupabaseBackendPanel />
    </div>
  );
};
