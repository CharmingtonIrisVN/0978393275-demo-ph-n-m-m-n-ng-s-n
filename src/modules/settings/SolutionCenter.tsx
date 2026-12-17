import React, { useState } from 'react';
import { Award, CheckCircle2, FileSpreadsheet, Layers, Printer, Sparkles } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { DemoBusinessModel } from '../../types/erp';
import { ErpRoute } from '../../layouts/ErpLayout';
import { PageHeader, StatusLabel } from '../../components/ui';
import { exportToXLSX } from '../../utils/exportUtils';

const BUSINESS_MODELS: {
  key: DemoBusinessModel;
  title: string;
  desc: string;
  suggestedOrg: string;
  defaultRoute: ErpRoute;
  focusModules: string[];
}[] = [
  {
    key: 'all',
    title: 'Hệ sinh thái Toàn diện (Full ERP)',
    desc: 'Vận hành khép kín từ vùng trồng, thu mua, kho lạnh, QC, sơ chế, đóng gói QR đến xuất khẩu và tài chính.',
    suggestedOrg: 'CÔNG TY CỔ PHẦN NÔNG SẢN XANH NASANI',
    defaultRoute: 'dashboard',
    focusModules: ['NASANI FARM', 'PROCUREMENT', 'WMS & QC', 'PRODUCTION', 'TRACE QR', 'EXPORT', 'FINANCE'],
  },
  {
    key: 'procurement',
    title: 'Doanh nghiệp Thu mua Nông sản',
    desc: 'Tối ưu cân điện tử, tính trọng lượng tịnh Gross-Tare-Net, công nợ nhà vườn và điều phối nhập kho.',
    suggestedOrg: 'CÔNG TY THU MUA NÔNG SẢN NASANI ĐỒNG BẰNG',
    defaultRoute: 'purchase-orders',
    focusModules: ['Nhà cung cấp', 'Phiếu thu mua', 'Trạm cân', 'Công nợ phải trả'],
  },
  {
    key: 'cooperative',
    title: 'Hợp tác xã & Vùng nguyên liệu',
    desc: 'Quản lý hộ xã viên, nhật ký canh tác chuẩn hóa, kế hoạch thu hoạch và Cổng Nhà vườn Mobile.',
    suggestedOrg: 'HỢP TÁC XÃ NÔNG NGHIỆP CÔNG NGHỆ CAO NASANI',
    defaultRoute: 'growing-areas',
    focusModules: ['Vùng trồng', 'Mùa vụ', 'Nhật ký canh tác', 'Cổng Nhà vườn'],
  },
  {
    key: 'processing',
    title: 'Nhà máy Sơ chế & Đóng gói',
    desc: 'Theo dõi lệnh sơ chế đa lô, tỷ lệ thu hồi thành phẩm/phụ phẩm/hao hụt và in tem QR đóng gói.',
    suggestedOrg: 'NHÀ MÁY SƠ CHẾ & CHẾ BIẾN NÔNG SẢN NASANI',
    defaultRoute: 'processing-orders',
    focusModules: ['Kiểm định QC', 'Lệnh sơ chế', 'Hao hụt', 'Đóng gói & QR'],
  },
  {
    key: 'cold_storage',
    title: 'Kho lạnh & Lưu trữ Nông sản',
    desc: 'Quản lý tồn kho theo lô, vị trí kệ/pallet, FEFO/FIFO, cảnh báo cận hạn và giám sát nhiệt độ kho lạnh.',
    suggestedOrg: 'TRUNG TÂM KHO LẠNH NÔNG SẢN NASANI LOGISTICS',
    defaultRoute: 'cold-storage',
    focusModules: ['Kho lạnh IoT Demo', 'Quản lý lô FEFO', 'Chuyển kho', 'Cảnh báo cận hạn'],
  },
  {
    key: 'distributor',
    title: 'Nhà phân phối & Chuỗi Cửa hàng',
    desc: 'Bảng giá sỉ/đại lý đa kênh, báo giá chuyển đơn 1-1, CRM Pipeline, điều phối xe và Cổng Đại lý.',
    suggestedOrg: 'HỆ THỐNG PHÂN PHỐI NÔNG SẢN SẠCH NASANI RETAIL',
    defaultRoute: 'sales-orders',
    focusModules: ['Bảng giá đa kênh', 'Báo giá & Đơn hàng', 'CRM Pipeline', 'Cổng Khách hàng'],
  },
  {
    key: 'exporter',
    title: 'Công ty Xuất khẩu Nông sản',
    desc: 'Hợp đồng xuất khẩu USD/VND, checklist hồ sơ theo thị trường (Nhật, EU, Mỹ, Trung Quốc) và Container.',
    suggestedOrg: 'NASANI AGRICULTURAL EXPORT CORPORATION',
    defaultRoute: 'export-contracts',
    focusModules: ['Hợp đồng xuất khẩu', 'Hồ sơ kiểm dịch/CO', 'Container ETD/ETA', 'Truy xuất QR quốc tế'],
  },
];

const SUBSYSTEMS = [
  '1. Quản lý Vùng trồng & Mã định danh',
  '2. Quản lý Mùa vụ & Nhật ký canh tác',
  '3. Kế hoạch Thu hoạch & Cổng Nhà vườn',
  '4. Quản lý Nhà cung cấp & Hợp đồng',
  '5. Thu mua & Trạm cân Gross-Tare-Net',
  '6. Bảng giá Nông sản theo mùa/vùng',
  '7. Quản lý Kho đa chi nhánh (Ledger)',
  '8. Nhập kho / Xuất kho / Chuyển kho nội bộ',
  '9. Kiểm kê định kỳ & Kho lạnh IoT Demo',
  '10. Kiểm định Chất lượng QC & Kho cách ly',
  '11. Sơ chế & Kiểm soát tỷ lệ hao hụt',
  '12. Phân loại & Đóng gói thành phẩm',
  '13. Truy xuất nguồn gốc QR Code 2 chiều',
  '14. Danh mục Sản phẩm đa cấp độ giá',
  '15. Báo giá & Đơn hàng bán đa kênh',
  '16. Quản lý Khách hàng & Đại lý',
  '17. CRM Pipeline 7 giai đoạn & Website Lead',
  '18. Điều phối Giao hàng, Xe & Tài xế',
  '19. Hợp đồng Xuất khẩu & Bộ chứng từ',
  '20. Thu chi, Công nợ AR/AP & Giá vốn theo lô',
  '21. Trung tâm 18 Báo cáo & Xuất Excel',
  '22. NASANI Agri AI Assistant & Analytics',
  '23. Trung tâm Tự động hóa IF-THEN',
  '24. Nhân sự, Phân quyền RBAC & Audit Logs',
  '25. Website Công khai & White-label Brand',
];

export const SolutionCenter: React.FC<{ onNavigate: (r: ErpRoute) => void }> = ({ onNavigate }) => {
  const { state, setDemoModel, updateOrganization, showToast } = useErp();
  const [brandPreviewName, setBrandPreviewName] = useState(state.organization.name);
  const [brandLogoText, setBrandLogoText] = useState(state.organization.logoText);

  const exportProposal = () => {
    exportToXLSX(
      'NASANI_Solution_Proposal_2027',
      'GiaiPhapERP',
      SUBSYSTEMS.map((s, idx) => ({
        STT: idx + 1,
        PhanHe: s,
        TrangThaiTrongDemo: 'Đã hoàn thiện & Vận hành trực tiếp',
        DoanhNghiepMucTieu: brandPreviewName,
      }))
    );
    showToast('success', 'Đã xuất Đề xuất Giải pháp NASANI 2027 ra file Excel');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="NASANI SOLUTION CENTER · Trung tâm Demo Tư vấn Khách hàng"
        subtitle="Chuyển đổi kịch bản Demo theo 7 mô hình doanh nghiệp nông nghiệp, tùy biến thương hiệu tức thì và xuất đề xuất giải pháp."
        actions={
          <>
            <button
              type="button"
              onClick={() => onNavigate('ai-solution-consultant')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-[#D5A43C] text-[#103D2C] hover:brightness-95"
            >
              <Sparkles className="w-4 h-4" />
              <span>Mở AI Business Solution Consultant</span>
            </button>
            <button
              type="button"
              onClick={exportProposal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B]"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Xuất Đề xuất Excel</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white"
            >
              <Printer className="w-4 h-4" />
              <span>In Tài liệu Giải pháp</span>
            </button>
          </>
        }
      />

      {/* Quick White-label Bar */}
      <div className="p-5 rounded-2xl bg-[#103D2C] text-white flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-white/75 block mb-1">Tên Khách hàng Demo (White-label tức thì)</label>
            <input
              type="text"
              value={brandPreviewName}
              onChange={(e) => setBrandPreviewName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-white/10 border border-white/20 text-white"
            />
          </div>
          <div>
            <label className="text-[11px] text-white/75 block mb-1">Logo chữ viết tắt</label>
            <input
              type="text"
              value={brandLogoText}
              onChange={(e) => setBrandLogoText(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg bg-white/10 border border-white/20 text-white"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            updateOrganization({ name: brandPreviewName, logoText: brandLogoText });
            showToast('success', 'Đã cập nhật thương hiệu Demo toàn hệ thống');
          }}
          className="px-5 py-2.5 rounded-xl bg-[#D5A43C] text-[#103D2C] text-sm font-bold hover:opacity-90 shrink-0"
        >
          Áp dụng tên khách hàng ngay
        </button>
      </div>

      {/* 7 Business Models */}
      <div>
        <h2 className="text-base font-bold mb-3 flex items-center gap-2">
          <Award className="w-4 h-4 text-[#D5A43C]" />
          <span>Chọn Mô hình Khách hàng để Trình diễn (7 Kịch bản)</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BUSINESS_MODELS.map((m) => {
            const active = state.activeDemoModel === m.key;
            return (
              <div
                key={m.key}
                className={`p-5 rounded-xl border flex flex-col justify-between gap-4 transition-colors ${
                  active
                    ? 'bg-[#F4F8F0] dark:bg-[#172E23] border-[#398D45]'
                    : 'bg-white dark:bg-[#12231B] border-[#E2E8E0] dark:border-[#1F382C]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold">{m.title}</h3>
                    {active && <StatusLabel text="Đang chọn" tone="green" />}
                  </div>
                  <p className="text-xs text-[#64748B] mt-2">{m.desc}</p>
                  <div className="mt-3 text-[11px] text-[#103D2C] dark:text-[#8BC34A] font-medium">
                    Trọng tâm: {m.focusModules.join(' · ')}
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-[#E2E8E0] dark:border-[#1F382C]">
                  <button
                    type="button"
                    onClick={() => {
                      setDemoModel(m.key);
                      setBrandPreviewName(m.suggestedOrg);
                      updateOrganization({ name: m.suggestedOrg });
                      onNavigate(m.defaultRoute);
                    }}
                    className="flex-1 py-2 rounded-lg bg-[#103D2C] text-white text-xs font-semibold hover:bg-[#164B35]"
                  >
                    Kích hoạt & Mở phân hệ chính
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 25 Subsystems Catalog */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
        <h2 className="text-base font-bold mb-4 flex items-center gap-2">
          <Layers className="w-4 h-4 text-[#398D45]" />
          <span>Kiến trúc 25 Phân hệ Kết nối Xuyên suốt trong NASANI ERP 2027</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {SUBSYSTEMS.map((sub) => (
            <div
              key={sub}
              className="flex items-center gap-2 p-2.5 rounded-lg bg-[#F4F8F0]/70 dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span className="font-medium">{sub}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
