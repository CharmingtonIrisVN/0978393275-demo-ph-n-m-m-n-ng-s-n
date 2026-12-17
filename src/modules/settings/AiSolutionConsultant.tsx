import React, { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileSpreadsheet,
  Globe,
  HelpCircle,
  Layers,
  Mail,
  MessageSquare,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Target,
  Terminal,
  TrendingUp,
  Workflow,
} from 'lucide-react';
import { useErp } from '../../context/ErpContext';
import { PageHeader, StatusLabel } from '../../components/ui';
import { exportToXLSX } from '../../utils/exportUtils';
import {
  buildCustomConsultantPrompt,
  ConsultantProposal,
  ConsultantSurveyInput,
  DEFAULT_SURVEY,
  formatProposalAsPlainText,
  generateDemoConsultationProposal,
  SURVEY_PRESETS,
} from './consultantRules';

const SURVEY_STORAGE_KEY = 'nasani_ai_solution_consultant_v1';

type ConsultantFocusTab =
  | 'all'
  | 'analysis'
  | 'modules'
  | 'marketing'
  | 'script'
  | 'prompt';

interface SavedConsultantState {
  survey: ConsultantSurveyInput;
  proposal: ConsultantProposal | null;
  customPrompt: string;
}

function loadSavedState(): SavedConsultantState {
  try {
    const raw = localStorage.getItem(SURVEY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedConsultantState;
      if (parsed && parsed.survey) {
        return {
          survey: { ...DEFAULT_SURVEY, ...parsed.survey },
          proposal: parsed.proposal || null,
          customPrompt: parsed.customPrompt || '',
        };
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return {
    survey: DEFAULT_SURVEY,
    proposal: null,
    customPrompt: '',
  };
}

export const AiSolutionConsultant: React.FC = () => {
  const { showToast } = useErp();

  const initial = useMemo(() => loadSavedState(), []);
  const [survey, setSurvey] = useState<ConsultantSurveyInput>(initial.survey);
  const [proposal, setProposal] = useState<ConsultantProposal | null>(initial.proposal);
  const [customPrompt, setCustomPrompt] = useState<string>(initial.customPrompt);
  const [focusTab, setFocusTab] = useState<ConsultantFocusTab>('all');
  const [loading, setLoading] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setGeminiConfigured(Boolean(d?.geminiConfigured)))
      .catch(() => setGeminiConfigured(false));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        SURVEY_STORAGE_KEY,
        JSON.stringify({ survey, proposal, customPrompt })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [survey, proposal, customPrompt]);

  const updateField = <K extends keyof ConsultantSurveyInput>(
    key: K,
    value: ConsultantSurveyInput[K]
  ) => {
    setSurvey((prev) => ({ ...prev, [key]: value }));
  };

  const runConsultantAction = async (
    actionType: 'analyze' | 'proposal' | 'script' | 'modules',
    nextTab: ConsultantFocusTab
  ) => {
    if (!survey.companyName.trim()) {
      showToast('warning', 'Thiếu tên doanh nghiệp', 'Vui lòng nhập Tên doanh nghiệp trước khi phân tích.');
      return;
    }

    setLoading(true);
    setApiError(null);
    setFocusTab(nextTab);

    try {
      const res = await fetch('/api/ai/solution-consultant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ survey, actionType }),
      });
      const data = await res.json();

      if (data?.configured === false || data?.mode === 'demo_rules') {
        const demoProposal = generateDemoConsultationProposal(survey);
        setProposal(demoProposal);
        setGeminiConfigured(false);
        showToast(
          'info',
          'Đã tạo bằng Bộ quy tắc tư vấn Demo',
          'Chưa kết nối Gemini AI API nên hệ thống áp dụng quy tắc tư vấn Demo có ghi nhãn.'
        );
        return;
      }

      if (!res.ok || data?.mode === 'error') {
        const msg = data?.error || 'Không thể nhận phản hồi từ Gemini AI API.';
        setApiError(msg);
        showToast('error', 'Lỗi từ AI API', msg);
        return;
      }

      if (data?.proposal) {
        const liveProposal: ConsultantProposal = {
          generatedAt: new Date().toISOString(),
          mode: 'gemini',
          modeLabel: 'GEMINI AI API · ĐÃ KẾT NỐI',
          ...data.proposal,
        };
        setProposal(liveProposal);
        setGeminiConfigured(true);
        showToast('success', 'Đã tạo đề xuất từ Gemini AI API', survey.companyName);
      }
    } catch {
      const msg = 'Không thể gọi API /api/ai/solution-consultant.';
      setApiError(msg);
      showToast('error', 'Lỗi kết nối máy chủ', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleUseDemoRulesExplicitly = () => {
    if (!survey.companyName.trim()) {
      showToast('warning', 'Thiếu tên doanh nghiệp', 'Vui lòng nhập Tên doanh nghiệp.');
      return;
    }
    setProposal(generateDemoConsultationProposal(survey));
    setApiError(null);
    showToast('info', 'Đã tạo bằng Bộ quy tắc tư vấn Demo có ghi nhãn');
  };

  const handleBuildPrompt = () => {
    const prompt = buildCustomConsultantPrompt(survey);
    setCustomPrompt(prompt);
    setFocusTab('prompt');
    showToast('success', 'Đã tạo Prompt tùy chỉnh', 'Bạn có thể chỉnh sửa thêm hoặc Copy để sử dụng ngay.');
  };

  const handleCopyContent = async () => {
    const textToCopy =
      focusTab === 'prompt'
        ? customPrompt || buildCustomConsultantPrompt(survey)
        : proposal
        ? formatProposalAsPlainText(survey, proposal)
        : buildCustomConsultantPrompt(survey);

    try {
      await navigator.clipboard.writeText(textToCopy);
      showToast(
        'success',
        'Đã sao chép nội dung vào Clipboard',
        focusTab === 'prompt' ? 'Đã copy Prompt tùy chỉnh.' : 'Đã copy toàn bộ 16 mục Đề xuất.'
      );
    } catch {
      showToast('warning', 'Trình duyệt hạn chế Clipboard', 'Hãy chọn nội dung và nhấn Ctrl+C.');
    }
  };

  const handleExportData = () => {
    const activeProposal = proposal || generateDemoConsultationProposal(survey);
    const rows: Record<string, string | number>[] = [
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Tên doanh nghiệp', NoiDung: survey.companyName || '-' },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Website hiện tại', NoiDung: survey.currentWebsite || '-' },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Lĩnh vực kinh doanh', NoiDung: survey.businessSector },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Sản phẩm kinh doanh', NoiDung: survey.products },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Số lượng chi nhánh', NoiDung: survey.branchCount },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Số lượng kho', NoiDung: survey.warehouseCount },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Số lượng nhân sự', NoiDung: survey.staffCount },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Sản lượng trung bình', NoiDung: survey.averageVolume },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Mô hình thu mua', NoiDung: survey.procurementModel },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Có nhà máy hay không', NoiDung: survey.hasFactory ? 'Có' : 'Không' },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Có xuất khẩu hay không', NoiDung: survey.hasExport ? 'Có' : 'Không' },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Thị trường mục tiêu', NoiDung: survey.targetMarkets },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Phần mềm đang sử dụng', NoiDung: survey.currentSoftware },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Khó khăn hiện tại', NoiDung: survey.currentPainPoints },
      { Nhom: 'HỒ SƠ KHẢO SÁT', Muc: 'Nhu cầu phát triển', NoiDung: survey.growthNeeds },
      {
        Nhom: 'HỒ SƠ KHẢO SÁT',
        Muc: 'Ngân sách dự kiến khách cung cấp',
        NoiDung: survey.expectedBudget || 'Khách chưa cung cấp',
      },
      { Nhom: 'NGUỒN TẠO ĐỀ XUẤT', Muc: 'Chế độ', NoiDung: activeProposal.modeLabel },
      { Nhom: '1. PHÂN TÍCH MÔ HÌNH', Muc: 'Phân tích tổng quan', NoiDung: activeProposal.businessModelAnalysis },
      { Nhom: '2. VẤN ĐỀ CẦN KHẢO SÁT', Muc: 'Checklist khảo sát', NoiDung: activeProposal.surveyIssues.join(' | ') },
      { Nhom: '3. WEBSITE CẦN TRIỂN KHAI', Muc: 'Đề xuất Website', NoiDung: activeProposal.recommendedWebsite },
      { Nhom: '4. PHẦN MỀM CẦN TRIỂN KHAI', Muc: 'Đề xuất ERP', NoiDung: activeProposal.recommendedSoftware },
      { Nhom: '5. DANH SÁCH PHÂN HỆ ƯU TIÊN', Muc: 'Phân hệ', NoiDung: activeProposal.priorityModules.join(' | ') },
      {
        Nhom: '6. CÔNG DỤNG TỪNG PHÂN HỆ',
        Muc: 'Chi tiết phân hệ',
        NoiDung: activeProposal.moduleDescriptions
          .map((m) => `${m.moduleName} (${m.priority}): ${m.purpose}`)
          .join(' | '),
      },
      {
        Nhom: '7. LỢI ÍCH THEO BỘ PHẬN',
        Muc: 'Phòng ban',
        NoiDung: activeProposal.departmentBenefits
          .map((d) => `${d.department}: ${d.benefit}`)
          .join(' | '),
      },
      { Nhom: '8. QUY TRÌNH ĐỀ XUẤT', Muc: 'Các bước vận hành', NoiDung: activeProposal.proposedWorkflow.join(' -> ') },
      { Nhom: '9. GỢI Ý SEO', Muc: 'Chiến lược SEO', NoiDung: activeProposal.seoSuggestions.join(' | ') },
      { Nhom: '10. TỪ KHÓA MARKETING', Muc: 'Nhóm từ khóa', NoiDung: activeProposal.marketingKeywords.join(' | ') },
      { Nhom: '11. NỀN TẢNG MARKETING', Muc: 'Kênh triển khai', NoiDung: activeProposal.marketingPlatforms.join(' | ') },
      {
        Nhom: '12. PHƯƠNG ÁN TRIỂN KHAI',
        Muc: 'Theo giai đoạn',
        NoiDung: activeProposal.implementationPhases
          .map((p) => `${p.phase} (${p.timelineNote}): ${p.scope}`)
          .join(' | '),
      },
      { Nhom: '13. NỘI DUNG ZALO', Muc: 'Tin nhắn giới thiệu', NoiDung: activeProposal.zaloPitch },
      { Nhom: '14. NỘI DUNG EMAIL', Muc: 'Thư chào giải pháp', NoiDung: activeProposal.emailPitch },
      {
        Nhom: '15. CÂU HỎI KHẢO SÁT ĐỐI TÁC',
        Muc: 'Bộ câu hỏi',
        NoiDung: activeProposal.partnerDiscoveryQuestions.join(' | '),
      },
      { Nhom: '16. KPI ĐÁNH GIÁ HIỆU QUẢ', Muc: 'Chỉ số đo lường', NoiDung: activeProposal.evaluationKpis.join(' | ') },
    ];

    const safeSlug = (survey.companyName || 'KhachHang')
      .replace(/[^a-zA-Z0-9\u00C0-\u1EF9]+/g, '_')
      .slice(0, 32);
    exportToXLSX(`NASANI_Consultant_${safeSlug}`, 'DeXuatGiaiPhap', rows);
    showToast('success', 'Đã xuất dữ liệu đề xuất ra file Excel (.xlsx)');
  };

  const showSectionGroup = (group: Exclude<ConsultantFocusTab, 'all' | 'prompt'>) =>
    focusTab === 'all' || focusTab === group;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="AI BUSINESS SOLUTION CONSULTANT"
          subtitle="Phân hệ hỗ trợ nhân viên kinh doanh NASANI khảo sát doanh nghiệp nông sản và lập đề xuất giải pháp ERP, Website, SEO & kịch bản tư vấn."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {geminiConfigured === true ? (
                <StatusLabel text="AI API: Gemini sẵn sàng" tone="green" />
              ) : (
                <StatusLabel text="Chế độ Demo Rules (Chưa kết nối AI API)" tone="amber" />
              )}
              <select
                aria-label="Nạp hồ sơ mẫu khảo sát"
                defaultValue=""
                onChange={(e) => {
                  const found = SURVEY_PRESETS.find((p) => p.id === e.target.value);
                  if (found) {
                    setSurvey(found.data);
                    showToast('info', 'Đã nạp hồ sơ mẫu khảo sát', found.label);
                  }
                }}
                className="text-xs px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B] font-medium"
              >
                <option value="" disabled>
                  Nạp hồ sơ mẫu nhanh...
                </option>
                {SURVEY_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setSurvey(DEFAULT_SURVEY);
                  setProposal(null);
                  setCustomPrompt('');
                  showToast('info', 'Đã làm mới biểu mẫu khảo sát');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#12231B] hover:bg-[#F4F8F0] dark:hover:bg-[#172E23]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Làm mới</span>
              </button>
            </div>
          }
        />
      </div>

      {/* Survey Input Form (16 fields) */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-5 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8E0] dark:border-[#1F382C]">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#398D45]" />
            <h2 className="text-sm font-bold">
              Hồ sơ Khảo sát Doanh nghiệp Nông sản (16 Thông tin đầu vào)
            </h2>
          </div>
          <span className="text-[11px] text-[#64748B]">
            Dữ liệu tự động lưu cục bộ trong trình duyệt để không mất khi tải lại trang.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="font-semibold block mb-1">
              1. Tên doanh nghiệp <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              value={survey.companyName}
              onChange={(e) => updateField('companyName', e.target.value)}
              placeholder="VD: Công ty TNHH Nông sản Xanh Mekong"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">2. Website hiện tại</label>
            <input
              type="text"
              value={survey.currentWebsite}
              onChange={(e) => updateField('currentWebsite', e.target.value)}
              placeholder="VD: https://... hoặc Chưa có"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">3. Lĩnh vực kinh doanh</label>
            <input
              type="text"
              value={survey.businessSector}
              onChange={(e) => updateField('businessSector', e.target.value)}
              placeholder="VD: Thu mua, sơ chế, kho lạnh, xuất khẩu..."
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">4. Sản phẩm kinh doanh</label>
            <input
              type="text"
              value={survey.products}
              onChange={(e) => updateField('products', e.target.value)}
              placeholder="VD: Sầu riêng, Xoài, Cà phê, Rau củ..."
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">5. Số lượng chi nhánh</label>
            <input
              type="text"
              value={survey.branchCount}
              onChange={(e) => updateField('branchCount', e.target.value)}
              placeholder="VD: 2 chi nhánh"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">6. Số lượng kho</label>
            <input
              type="text"
              value={survey.warehouseCount}
              onChange={(e) => updateField('warehouseCount', e.target.value)}
              placeholder="VD: 3 kho (gồm 1 kho lạnh)"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">7. Số lượng nhân sự</label>
            <input
              type="text"
              value={survey.staffCount}
              onChange={(e) => updateField('staffCount', e.target.value)}
              placeholder="VD: 45 nhân sự"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">8. Sản lượng trung bình</label>
            <input
              type="text"
              value={survey.averageVolume}
              onChange={(e) => updateField('averageVolume', e.target.value)}
              placeholder="VD: 150 tấn/tháng"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">9. Mô hình thu mua</label>
            <input
              type="text"
              value={survey.procurementModel}
              onChange={(e) => updateField('procurementModel', e.target.value)}
              placeholder="VD: Trực tiếp nhà vườn, HTX, thương lái..."
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">10. Có nhà máy hay không</label>
            <select
              value={survey.hasFactory ? 'yes' : 'no'}
              onChange={(e) => updateField('hasFactory', e.target.value === 'yes')}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            >
              <option value="yes">Có nhà máy sơ chế / đóng gói / chế biến</option>
              <option value="no">Không có nhà máy</option>
            </select>
          </div>

          <div>
            <label className="font-semibold block mb-1">11. Có xuất khẩu hay không</label>
            <select
              value={survey.hasExport ? 'yes' : 'no'}
              onChange={(e) => updateField('hasExport', e.target.value === 'yes')}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            >
              <option value="yes">Có xuất khẩu</option>
              <option value="no">Không xuất khẩu (Thị trường nội địa)</option>
            </select>
          </div>

          <div>
            <label className="font-semibold block mb-1">12. Thị trường mục tiêu</label>
            <input
              type="text"
              value={survey.targetMarkets}
              onChange={(e) => updateField('targetMarkets', e.target.value)}
              placeholder="VD: Nội địa siêu thị, Trung Quốc, Nhật, EU..."
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="font-semibold block mb-1">13. Phần mềm đang sử dụng</label>
            <input
              type="text"
              value={survey.currentSoftware}
              onChange={(e) => updateField('currentSoftware', e.target.value)}
              placeholder="VD: Excel, Zalo, phần mềm kế toán rời rạc..."
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div>
            <label className="font-semibold block mb-1">
              16. Ngân sách dự kiến (nếu khách cung cấp)
            </label>
            <input
              type="text"
              value={survey.expectedBudget}
              onChange={(e) => updateField('expectedBudget', e.target.value)}
              placeholder="Để trống nếu khách chưa cung cấp"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
            />
          </div>

          <div className="xl:col-span-3 grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold block mb-1">14. Khó khăn hiện tại</label>
              <textarea
                rows={3}
                value={survey.currentPainPoints}
                onChange={(e) => updateField('currentPainPoints', e.target.value)}
                placeholder="Mô tả các điểm nghẽn cân hàng, hao hụt, tồn kho, QC, công nợ, hồ sơ xuất khẩu..."
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">15. Nhu cầu phát triển</label>
              <textarea
                rows={3}
                value={survey.growthNeeds}
                onChange={(e) => updateField('growthNeeds', e.target.value)}
                placeholder="Mục tiêu mở rộng chi nhánh, truy xuất QR, website hút khách sỉ, quản trị lãi gộp..."
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14]"
              />
            </div>
          </div>
        </div>

        {/* 8 Required Action Buttons */}
        <div className="pt-4 border-t border-[#E2E8E0] dark:border-[#1F382C] flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void runConsultantAction('analyze', 'analysis')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#164B35] text-white text-xs font-semibold hover:bg-[#1D6044] disabled:opacity-50"
          >
            <Search className="w-3.5 h-3.5 text-[#F5D78E]" />
            <span>Phân tích doanh nghiệp</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void runConsultantAction('proposal', 'all')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#103D2C] text-white text-xs font-bold shadow-sm ring-1 ring-[#D5A43C]/60 hover:bg-[#164B35] disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#F5D78E]" />
            <span>{loading ? 'Đang tạo đề xuất...' : 'Tạo đề xuất giải pháp'}</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void runConsultantAction('script', 'script')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#398D45] text-[#103D2C] dark:text-[#86EFAC] bg-[#F4F8F0] dark:bg-[#172E23] text-xs font-semibold hover:brightness-95 disabled:opacity-50"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Tạo kịch bản tư vấn</span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => void runConsultantAction('modules', 'modules')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D5A43C] text-[#9A6B13] dark:text-[#F5D78E] bg-[#D5A43C]/10 text-xs font-semibold hover:bg-[#D5A43C]/20 disabled:opacity-50"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Tạo danh sách phân hệ</span>
          </button>

          <button
            type="button"
            onClick={handleBuildPrompt}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0D1A14] text-xs font-semibold hover:bg-[#F4F8F0] dark:hover:bg-[#172E23]"
          >
            <Terminal className="w-3.5 h-3.5 text-[#398D45]" />
            <span>Tạo Prompt tùy chỉnh</span>
          </button>

          <div className="sm:ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyContent()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0D1A14] text-xs font-semibold hover:bg-[#F4F8F0] dark:hover:bg-[#172E23]"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copy nội dung</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E2E8E0] dark:border-[#1F382C] bg-white dark:bg-[#0D1A14] text-xs font-semibold hover:bg-[#F4F8F0] dark:hover:bg-[#172E23]"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In đề xuất</span>
            </button>

            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D5A43C] text-[#103D2C] text-xs font-bold hover:brightness-95"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Xuất dữ liệu</span>
            </button>
          </div>
        </div>
      </section>

      {apiError && (
        <section className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs no-print">
          <div className="space-y-1">
            <div className="font-bold text-[#B91C1C] dark:text-[#F87171]">
              Không thể nhận phản hồi từ AI API: {apiError}
            </div>
            <p className="text-[#7F1D1D] dark:text-red-200/80">
              Bạn có thể thử lại sau ít giây hoặc chủ động chọn sử dụng Bộ quy tắc tư vấn Demo có ghi nhãn để tiếp tục làm việc ngay.
            </p>
          </div>
          <button
            type="button"
            onClick={handleUseDemoRulesExplicitly}
            className="px-3.5 py-2 rounded-xl bg-[#103D2C] text-white font-semibold shrink-0 hover:bg-[#164B35]"
          >
            Dùng Bộ quy tắc Demo có ghi nhãn
          </button>
        </section>
      )}

      {/* Custom Prompt View */}
      {focusTab === 'prompt' && (
        <section className="p-6 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#398D45]" />
              <h3 className="text-sm font-bold">Prompt Tùy Chỉnh (Đã lồng 16 thông tin doanh nghiệp)</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyContent()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#103D2C] text-white text-xs font-semibold"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Prompt</span>
              </button>
              {proposal && (
                <button
                  type="button"
                  onClick={() => setFocusTab('all')}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8E0] dark:border-[#1F382C] text-xs font-semibold"
                >
                  Quay lại Đề xuất 16 mục
                </button>
              )}
            </div>
          </div>
          <textarea
            rows={16}
            value={customPrompt || buildCustomConsultantPrompt(survey)}
            onChange={(e) => setCustomPrompt(e.target.value)}
            className="w-full p-3.5 rounded-xl border border-[#E2E8E0] dark:border-[#1F382C] bg-[#F8FBF5] dark:bg-[#0D1A14] font-mono text-xs leading-relaxed"
          />
        </section>
      )}

      {/* Proposal Empty State */}
      {!proposal && focusTab !== 'prompt' && (
        <section className="p-8 rounded-2xl bg-white dark:bg-[#12231B] border border-dashed border-[#CBD5E1] dark:border-[#1F382C] text-center space-y-3 no-print">
          <Bot className="w-10 h-10 text-[#398D45] mx-auto" />
          <h3 className="text-base font-bold">Sẵn sàng khởi tạo Bản Đề Xuất Giải Pháp 16 Mục</h3>
          <p className="text-xs text-[#64748B] dark:text-[#96AA9E] max-w-2xl mx-auto">
            Nhập thông tin doanh nghiệp ở biểu mẫu phía trên (hoặc chọn 1 hồ sơ mẫu nhanh) rồi bấm{' '}
            <strong>Tạo đề xuất giải pháp</strong> để sinh đầy đủ 16 mục từ Phân tích mô hình, Danh sách phân hệ, Quy trình, SEO/Marketing đến Zalo, Email, Câu hỏi khảo sát và KPI.
          </p>
        </section>
      )}

      {/* 16-Section Generated Proposal */}
      {proposal && focusTab !== 'prompt' && (
        <div className="space-y-5">
          {/* Mode Banner + Focus Tabs */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <StatusLabel
                  text={proposal.modeLabel}
                  tone={proposal.mode === 'gemini' ? 'green' : 'amber'}
                />
                <span className="text-xs font-bold text-[#103D2C] dark:text-[#F5D78E]">
                  Hồ sơ: {survey.companyName || 'Doanh nghiệp Nông sản'}
                </span>
              </div>
              <p className="text-[11px] text-[#64748B] dark:text-[#96AA9E] flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span>
                  Nguyên tắc minh bạch: Không tự động đưa ra giá trị hợp đồng, lượng tìm kiếm SEO hoặc doanh thu dự kiến dưới dạng số liệu đã xác minh.
                </span>
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5 no-print">
              {[
                { id: 'all' as ConsultantFocusTab, label: 'Tất cả 16 mục' },
                { id: 'analysis' as ConsultantFocusTab, label: 'Phân tích & KPI' },
                { id: 'modules' as ConsultantFocusTab, label: 'Phân hệ & Quy trình' },
                { id: 'marketing' as ConsultantFocusTab, label: 'SEO & Marketing' },
                { id: 'script' as ConsultantFocusTab, label: 'Zalo, Email & Lộ trình' },
                { id: 'prompt' as ConsultantFocusTab, label: 'Prompt tùy chỉnh' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    if (t.id === 'prompt' && !customPrompt) {
                      setCustomPrompt(buildCustomConsultantPrompt(survey));
                    }
                    setFocusTab(t.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    focusTab === t.id
                      ? 'bg-[#103D2C] text-white'
                      : 'bg-[#F4F8F0] dark:bg-[#0D1A14] text-[#5A6B62] dark:text-[#96AA9E] hover:text-[#172B21] dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sections 1 & 2 */}
          {showSectionGroup('analysis') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 text-[#103D2C] dark:text-[#F5D78E]">
                  <Target className="w-4 h-4 text-[#398D45]" />
                  <span>1. Phân tích mô hình doanh nghiệp</span>
                </h3>
                <p className="text-xs leading-relaxed whitespace-pre-line text-[#172B21] dark:text-[#DCE8E0]">
                  {proposal.businessModelAnalysis}
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 text-[#103D2C] dark:text-[#F5D78E]">
                  <ClipboardCheck className="w-4 h-4 text-[#D5A43C]" />
                  <span>2. Các vấn đề cần khảo sát</span>
                </h3>
                <ul className="space-y-2 text-xs">
                  {proposal.surveyIssues.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-bold text-[#398D45] shrink-0">{idx + 1}.</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Sections 3, 4, 5, 6, 7, 8 */}
          {showSectionGroup('modules') && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-2.5">
                  <h3 className="text-sm font-bold flex items-center gap-2 text-[#103D2C] dark:text-[#F5D78E]">
                    <Globe className="w-4 h-4 text-[#398D45]" />
                    <span>3. Website cần triển khai</span>
                  </h3>
                  <p className="text-xs leading-relaxed whitespace-pre-line">{proposal.recommendedWebsite}</p>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-2.5">
                  <h3 className="text-sm font-bold flex items-center gap-2 text-[#103D2C] dark:text-[#F5D78E]">
                    <Layers className="w-4 h-4 text-[#D5A43C]" />
                    <span>4. Phần mềm cần triển khai</span>
                  </h3>
                  <p className="text-xs leading-relaxed whitespace-pre-line">{proposal.recommendedSoftware}</p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2 text-[#103D2C] dark:text-[#F5D78E]">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  <span>5. Danh sách phân hệ ưu tiên</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  {proposal.priorityModules.map((mod, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 p-3 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C]"
                    >
                      <span className="w-5 h-5 rounded-md bg-[#103D2C] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-semibold">{mod}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold">6. Mô tả công dụng từng phân hệ</h3>
                <div className="overflow-x-auto rounded-xl border border-[#E2E8E0] dark:border-[#1F382C]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F4F8F0] dark:bg-[#0E1C15] border-b border-[#E2E8E0] dark:border-[#1F382C]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Phân hệ</th>
                        <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap">Mức độ ưu tiên</th>
                        <th className="px-3.5 py-2.5 font-semibold">Công dụng &amp; Giá trị giải quyết</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8E0] dark:divide-[#1F382C]">
                      {proposal.moduleDescriptions.map((m, idx) => (
                        <tr key={idx}>
                          <td className="px-3.5 py-2.5 font-bold whitespace-nowrap">{m.moduleName}</td>
                          <td className="px-3.5 py-2.5 whitespace-nowrap">
                            <StatusLabel text={m.priority} tone="green" />
                          </td>
                          <td className="px-3.5 py-2.5 leading-relaxed">{m.purpose}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                  <h3 className="text-sm font-bold">7. Lợi ích đối với từng bộ phận</h3>
                  <div className="space-y-2.5 text-xs">
                    {proposal.departmentBenefits.map((d, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-[#F8FBF5] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C]"
                      >
                        <div className="font-bold text-[#103D2C] dark:text-[#F5D78E]">{d.department}</div>
                        <div className="mt-1 text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{d.benefit}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Workflow className="w-4 h-4 text-[#398D45]" />
                    <span>8. Quy trình hoạt động đề xuất</span>
                  </h3>
                  <ol className="space-y-2.5 text-xs">
                    {proposal.proposedWorkflow.map((step, idx) => (
                      <li
                        key={idx}
                        className="p-3 rounded-xl bg-[#F8FBF5] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] leading-relaxed"
                      >
                        {step}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          )}

          {/* Sections 9, 10, 11 */}
          {showSectionGroup('marketing') && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold">9. Gợi ý SEO</h3>
                <ul className="space-y-2 text-xs leading-relaxed">
                  {proposal.seoSuggestions.map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#398D45] font-bold">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold">10. Gợi ý từ khóa Marketing</h3>
                <ul className="space-y-2 text-xs leading-relaxed">
                  {proposal.marketingKeywords.map((k, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#D5A43C] font-bold">•</span>
                      <span>{k}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold">11. Gợi ý nền tảng Marketing</h3>
                <ul className="space-y-2 text-xs leading-relaxed">
                  {proposal.marketingPlatforms.map((p, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#398D45] font-bold">•</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Sections 12, 13, 14 */}
          {showSectionGroup('script') && (
            <div className="space-y-5">
              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold">12. Phương án triển khai theo giai đoạn</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {proposal.implementationPhases.map((ph, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-[#F4F8F0] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] space-y-1.5"
                    >
                      <div className="font-bold text-[#103D2C] dark:text-[#F5D78E]">{ph.phase}</div>
                      <div className="text-[11px] font-semibold text-[#398D45]">{ph.timelineNote}</div>
                      <p className="text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{ph.scope}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[#2563EB]" />
                      <span>13. Nội dung giới thiệu qua Zalo</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(proposal.zaloPitch);
                        showToast('success', 'Đã sao chép tin nhắn Zalo');
                      }}
                      className="text-[11px] font-semibold text-[#398D45] hover:underline no-print"
                    >
                      Copy Zalo
                    </button>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FBF5] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] text-xs whitespace-pre-line leading-relaxed">
                    {proposal.zaloPitch}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#D5A43C]" />
                      <span>14. Nội dung giới thiệu qua Email</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(proposal.emailPitch);
                        showToast('success', 'Đã sao chép nội dung Email');
                      }}
                      className="text-[11px] font-semibold text-[#398D45] hover:underline no-print"
                    >
                      Copy Email
                    </button>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F8FBF5] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C] text-xs whitespace-pre-line leading-relaxed">
                    {proposal.emailPitch}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sections 15 & 16 */}
          {(focusTab === 'all' || focusTab === 'analysis' || focusTab === 'script') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-[#398D45]" />
                  <span>15. Danh sách câu hỏi khảo sát đối tác</span>
                </h3>
                <ul className="space-y-2 text-xs leading-relaxed">
                  {proposal.partnerDiscoveryQuestions.map((q, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded-lg bg-[#F8FBF5] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C]"
                    >
                      {q}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#12231B] border border-[#E2E8E0] dark:border-[#1F382C] space-y-3">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#D5A43C]" />
                  <span>16. KPI đánh giá hiệu quả</span>
                </h3>
                <ul className="space-y-2 text-xs leading-relaxed">
                  {proposal.evaluationKpis.map((k, idx) => (
                    <li
                      key={idx}
                      className="p-2.5 rounded-lg bg-[#F8FBF5] dark:bg-[#0E1C15] border border-[#E2E8E0] dark:border-[#1F382C]"
                    >
                      {k}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
