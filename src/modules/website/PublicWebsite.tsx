import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, QrCode, ShieldCheck } from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { GENERATED_IMAGES } from '../../data/demoSeed';
import { formatNumber, formatUSD, formatVND } from '../../utils/formulas';

export const PublicWebsite: React.FC<{
  onReturnToErp: () => void;
  onTraceCode: (code: string) => void;
}> = ({ onReturnToErp, onTraceCode }) => {
  const { state, createCrmLead } = useErp();

  const [traceInput, setTraceInput] = useState('NASANI-TRACE-2027-000001');
  const [traceResult, setTraceResult] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [formError, setFormError] = useState('');

  const [quoteForm, setQuoteForm] = useState({
    name: '',
    companyName: '',
    phone: '',
    email: '',
    productInterest: state.products[0]?.nameVi || 'Sầu riêng Ri6 Loại A',
    estimatedVolumeKg: 2000,
    unit: 'kg',
    targetMarket: 'Nội địa B2B / Siêu thị',
    deliveryAddress: '',
    qualityRequirement: 'Hàng Loại A có mã truy xuất QR',
    notes: '',
  });

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const lot = state.inventoryLots.find(
      (l) => l.traceCode.toLowerCase() === traceInput.trim().toLowerCase()
    );
    if (!lot) {
      setTraceResult('Không tìm thấy mã truy xuất này trong hệ thống Demo.');
      return;
    }
    const prd = state.products.find((p) => p.id === lot.productId);
    const ga = state.growingAreas.find((g) => g.id === lot.growingAreaId);
    setTraceResult(
      `${prd?.nameVi} · Lô ${lot.lotCode} · Vùng trồng: ${ga?.province || 'Việt Nam'} · Kiểm định QC: ${lot.qcStatus} · Đóng gói: ${lot.packagingDate || lot.receivedDate}`
    );
  };

  const handleSubmitLead = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmittedSuccess(false);
    if (!quoteForm.name.trim() || !quoteForm.phone.trim() || !quoteForm.email.includes('@')) {
      setFormError('Vui lòng nhập đầy đủ Họ tên, Số điện thoại và Email hợp lệ.');
      return;
    }
    const res = createCrmLead({
      organizationId: state.organization.id,
      name: quoteForm.name.trim(),
      companyName: quoteForm.companyName.trim() || quoteForm.name.trim(),
      phone: quoteForm.phone.trim(),
      email: quoteForm.email.trim(),
      productInterest: quoteForm.productInterest,
      estimatedVolumeKg: Math.max(1, Number(quoteForm.estimatedVolumeKg) || 100),
      unit: quoteForm.unit,
      targetMarket: quoteForm.targetMarket,
      deliveryAddress: quoteForm.deliveryAddress || 'Liên hệ trực tiếp',
      qualityRequirement: quoteForm.qualityRequirement,
      source: 'Website',
      stage: 'Khách hàng mới',
      assignedTo: 'Phan Thanh Trúc',
      nextFollowUpDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      notes: quoteForm.notes,
    });
    if (res.ok) {
      setSubmittedSuccess(true);
      setQuoteForm((prev) => ({ ...prev, name: '', companyName: '', phone: '', email: '', notes: '' }));
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8F0] dark:bg-[#0B1712] text-[#172B21] dark:text-[#ECF3EE]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#12231B]/95 backdrop-blur-sm border-b border-[#E2E8E0] dark:border-[#1F382C] px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
          <a href="#top" className="text-lg font-display font-bold tracking-tight whitespace-nowrap shrink-0" style={{ color: state.organization.primaryColor }}>
            {state.organization.logoText}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#64748B] dark:text-[#94A89C]">
            <a href="#san-pham" className="hover:text-[#172B21] dark:hover:text-white whitespace-nowrap shrink-0">Sản phẩm</a>
            <a href="#vung-trong" className="hover:text-[#172B21] dark:hover:text-white whitespace-nowrap shrink-0">Vùng trồng</a>
            <a href="#quy-trinh" className="hover:text-[#172B21] dark:hover:text-white whitespace-nowrap shrink-0">Quy trình</a>
            <a href="#truy-xuat" className="hover:text-[#172B21] dark:hover:text-white whitespace-nowrap shrink-0">Truy xuất QR</a>
            <a href="#xuat-khau" className="hover:text-[#172B21] dark:hover:text-white whitespace-nowrap shrink-0">Xuất khẩu</a>
          </nav>

          <div className="shrink-0">
            <a
              href="#nhan-bao-gia"
              className="px-4 py-2 text-xs font-semibold rounded-lg text-white whitespace-nowrap shrink-0"
              style={{ backgroundColor: state.organization.primaryColor }}
            >
              Nhận báo giá
            </a>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section id="top" className="relative overflow-hidden">
        <div className="relative h-[460px] sm:h-[520px] w-full">
          <img
            src={GENERATED_IMAGES.heroFarm}
            alt="Vùng trồng nông sản liên kết NASANI"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />
          <div className="absolute inset-0 max-w-7xl mx-auto px-6 flex flex-col justify-end pb-12 text-white">
            <p className="text-xs font-semibold tracking-wider text-[#F5D78E] mb-2">
              {state.organization.name} · {state.organization.slogan}
            </p>
            <h1 className="text-3xl sm:text-5xl font-display font-bold max-w-3xl text-balance leading-tight">
              Nông sản Việt Nam minh bạch nguồn gốc từ vùng trồng đến đối tác toàn cầu
            </h1>
            <p className="mt-3 text-sm sm:text-base text-white/85 max-w-2xl">
              Quản trị đồng bộ thu mua, kiểm định chất lượng QC, bảo quản kho lạnh và truy xuất mã QR từng lô hàng trên nền tảng NASANI Smart Agriculture ERP 2027.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#nhan-bao-gia"
                className="px-5 py-2.5 rounded-lg text-xs font-bold text-[#103D2C]"
                style={{ backgroundColor: state.organization.goldColor }}
              >
                Gửi yêu cầu báo giá B2B
              </a>
              <button
                type="button"
                onClick={onReturnToErp}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-white/15 hover:bg-white/25 text-white backdrop-blur-sm border border-white/25"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại Hệ thống Quản trị ERP</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Supply Capacity Proof Strip */}
      <section className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-xs text-[#64748B]">Vùng trồng liên kết (Demo)</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{state.growingAreas.length} vùng</div>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-xs text-[#64748B]">Nhà vườn & HTX cung ứng</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{state.suppliers.length} đối tác</div>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-xs text-[#64748B]">Danh mục nông sản chủ lực</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{state.products.length} SKU</div>
        </div>
        <div className="p-5 rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="text-xs text-[#64748B]">Hệ thống kho & kho lạnh</div>
          <div className="text-2xl font-bold tabular-nums mt-1">{state.warehouses.length} trung tâm</div>
        </div>
      </section>

      {/* Featured Products */}
      <section id="san-pham" className="max-w-7xl mx-auto px-6 py-10 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">01. Sản phẩm Nông sản Chủ lực</h2>
            <p className="text-sm text-[#64748B] mt-1">Đóng gói theo quy cách nội địa, siêu thị và xuất khẩu.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {state.products.slice(0, 6).map((p) => (
            <div key={p.id} className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] overflow-hidden">
              {p.imageUrl ? (
                <img src={p.imageUrl} alt={p.nameVi} className="w-full h-44 object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-44 bg-[#164B35] flex items-end p-4 text-white font-bold">{p.nameVi}</div>
              )}
              <div className="p-4 space-y-2">
                <div className="text-xs text-[#64748B]">{p.category} · {p.origin}</div>
                <h3 className="text-base font-bold">{p.nameVi}</h3>
                <p className="text-xs text-[#64748B] line-clamp-2">{p.shortDesc}</p>
                <div className="pt-2 border-t border-[#E2E8E0] dark:border-[#1F382C] flex justify-between items-center text-xs tabular-nums">
                  <span>Sỉ tham khảo: <strong>{formatVND(p.wholesalePriceVnd)}/kg</strong></span>
                  <span className="font-semibold text-[#398D45]">XK: {formatUSD(p.exportPriceUsd)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Growing Areas & Processing Workflow */}
      <section id="quy-trinh" className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        <div id="vung-trong" className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-2xl font-bold">02. Quy trình từ Vùng trồng đến Khách hàng</h2>
            <p className="text-sm text-[#64748B] mt-2">
              Mỗi lô hàng đều đi qua 6 bước kiểm soát dữ liệu tập trung trên ERP trước khi đến tay đối tác.
            </p>
            <ol className="mt-5 space-y-2.5 text-sm">
              <li>1. Theo dõi vùng trồng & nhật ký canh tác thực địa</li>
              <li>2. Thu mua cân điện tử & định danh lô nguyên liệu</li>
              <li>3. Kiểm định chất lượng QC đầu vào (khóa lô không đạt)</li>
              <li>4. Sơ chế, phân loại & đóng gói theo quy cách thị trường</li>
              <li>5. Bảo quản kho lạnh & gán mã truy xuất QR duy nhất</li>
              <li>6. Điều phối giao hàng nội địa & xuất khẩu chính ngạch</li>
            </ol>
          </div>
          <div className="p-3.5 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] text-xs text-[#64748B] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#398D45] shrink-0 mt-0.5" />
            <span>Thông tin chứng nhận và năng lực hiển thị trên trang này là dữ liệu mẫu trình diễn Demo, chỉ công bố chứng nhận thực tế khi doanh nghiệp cung cấp hồ sơ xác thực.</span>
          </div>
        </div>
        <div className="rounded-xl overflow-hidden border border-[#E2E8E0] dark:border-[#1F382C]">
          <img src={GENERATED_IMAGES.coldStorage} alt="Nhà máy sơ chế và kho lạnh NASANI" className="w-full h-full object-cover min-h-[320px]" referrerPolicy="no-referrer" />
        </div>
      </section>

      {/* Public QR Lookup & Export */}
      <section id="truy-xuat" className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-6 space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[#398D45]" />
            <span>03. Tra cứu Nguồn gốc Nông sản (Công khai)</span>
          </h2>
          <p className="text-xs text-[#64748B]">Nhập mã trên tem sản phẩm (VD: NASANI-TRACE-2027-000001). Trang công khai không hiển thị giá thu mua hay dữ liệu tài chính nội bộ.</p>
          <form onSubmit={handleLookup} className="flex gap-2">
            <input
              value={traceInput}
              onChange={(e) => setTraceInput(e.target.value)}
              className="flex-1 px-3 py-2 text-xs font-mono rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent"
            />
            <button type="submit" className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#103D2C] text-white">
              Tra cứu
            </button>
          </form>
          {traceResult && (
            <div className="p-3.5 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15] text-xs space-y-2">
              <div className="font-semibold">{traceResult}</div>
              <button type="button" onClick={() => onTraceCode(traceInput)} className="text-[#398D45] font-semibold underline">
                Mở chi tiết hành trình truy xuất trong hệ thống
              </button>
            </div>
          )}
        </div>

        <div id="xuat-khau" className="rounded-xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-6 space-y-3">
          <h2 className="text-xl font-bold">04. Thị trường Xuất khẩu & Đại lý</h2>
          <p className="text-xs text-[#64748B]">
            Kết nối giao thương nông sản với các đối tác tại Nhật Bản, Singapore, Trung Quốc, Hàn Quốc và Châu Âu theo điều kiện FOB / CIF.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
              <div className="text-[#64748B]">Hồ sơ xuất khẩu đang theo dõi</div>
              <div className="font-bold text-base mt-0.5 tabular-nums">{state.exportContracts.length} hợp đồng</div>
            </div>
            <div className="p-3 rounded-lg bg-[#F4F8F0] dark:bg-[#0E1C15]">
              <div className="text-[#64748B]">Tổng sản lượng chào bán</div>
              <div className="font-bold text-base mt-0.5 tabular-nums">
                {formatNumber(state.exportContracts.reduce((s, e) => s + e.quantityKg, 0))} kg
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quote & Dealer Lead Form -> Connected Directly to ERP CRM */}
      <section id="nhan-bao-gia" className="max-w-4xl mx-auto px-6 py-12">
        <div className="rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-2xl font-bold">05. Gửi Yêu cầu Báo giá & Đăng ký Đại lý</h2>
            <p className="text-sm text-[#64748B] mt-1">
              Yêu cầu gửi từ biểu mẫu này sẽ được ghi nhận trực tiếp thành Lead trong phân hệ CRM và thông báo cho nhân viên kinh doanh.
            </p>
          </div>

          {submittedSuccess && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Đã tiếp nhận và lưu yêu cầu báo giá thành công vào CRM! Bộ phận kinh doanh sẽ liên hệ trong thời gian sớm nhất.</span>
            </div>
          )}

          {formError && (
            <div className="p-3 rounded-lg bg-red-50 text-xs text-[#DC2626] border border-red-200">{formError}</div>
          )}

          <form onSubmit={handleSubmitLead} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="font-semibold block mb-1">Họ và tên *</label>
              <input required value={quoteForm.name} onChange={(e) => setQuoteForm({ ...quoteForm, name: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Tên doanh nghiệp / Cửa hàng</label>
              <input value={quoteForm.companyName} onChange={(e) => setQuoteForm({ ...quoteForm, companyName: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Số điện thoại *</label>
              <input required value={quoteForm.phone} onChange={(e) => setQuoteForm({ ...quoteForm, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Email *</label>
              <input required type="email" value={quoteForm.email} onChange={(e) => setQuoteForm({ ...quoteForm, email: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Sản phẩm quan tâm</label>
              <select value={quoteForm.productInterest} onChange={(e) => setQuoteForm({ ...quoteForm, productInterest: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                {state.products.map((p) => <option key={p.id} value={p.nameVi}>{p.nameVi}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold block mb-1">Số lượng dự kiến</label>
                <input type="number" min={1} value={quoteForm.estimatedVolumeKg} onChange={(e) => setQuoteForm({ ...quoteForm, estimatedVolumeKg: Number(e.target.value) })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent tabular-nums" />
              </div>
              <div>
                <label className="font-semibold block mb-1">Đơn vị</label>
                <select value={quoteForm.unit} onChange={(e) => setQuoteForm({ ...quoteForm, unit: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0E1C15]">
                  <option value="kg">kg</option>
                  <option value="tấn">tấn</option>
                  <option value="thùng">thùng</option>
                  <option value="container">container</option>
                </select>
              </div>
            </div>
            <div>
              <label className="font-semibold block mb-1">Thị trường tiêu thụ</label>
              <input value={quoteForm.targetMarket} onChange={(e) => setQuoteForm({ ...quoteForm, targetMarket: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Địa điểm giao hàng</label>
              <input value={quoteForm.deliveryAddress} onChange={(e) => setQuoteForm({ ...quoteForm, deliveryAddress: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div className="sm:col-span-2">
              <label className="font-semibold block mb-1">Yêu cầu chất lượng & Ghi chú</label>
              <textarea rows={2} value={quoteForm.notes} onChange={(e) => setQuoteForm({ ...quoteForm, notes: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-transparent" />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <button type="submit" className="px-6 py-2.5 rounded-lg text-xs font-bold text-white" style={{ backgroundColor: state.organization.primaryColor }}>
                Gửi yêu cầu báo giá
              </button>
            </div>
          </form>
        </div>
      </section>

      <footer className="border-t border-[#E2E8E0] dark:border-[#1F382C] py-8 px-6 text-xs text-[#64748B]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between gap-4">
          <div>
            <div className="font-bold text-[#172B21] dark:text-white">{state.organization.name}</div>
            <div>{state.organization.address} · Hotline: {state.organization.phone} · Email: {state.organization.email}</div>
          </div>
          <div>NASANI SMART AGRICULTURE ERP 2027 · Developed by NASANI.</div>
        </div>
      </footer>
    </div>
  );
};
