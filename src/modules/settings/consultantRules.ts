export interface ConsultantSurveyInput {
  companyName: string;
  currentWebsite: string;
  businessSector: string;
  products: string;
  branchCount: string;
  warehouseCount: string;
  staffCount: string;
  averageVolume: string;
  procurementModel: string;
  hasFactory: boolean;
  hasExport: boolean;
  targetMarkets: string;
  currentSoftware: string;
  currentPainPoints: string;
  growthNeeds: string;
  expectedBudget: string;
}

export interface ModuleRecommendation {
  moduleName: string;
  priority: string;
  purpose: string;
}

export interface DepartmentBenefit {
  department: string;
  benefit: string;
}

export interface ImplementationPhase {
  phase: string;
  timelineNote: string;
  scope: string;
}

export interface ConsultantProposal {
  generatedAt: string;
  mode: 'gemini' | 'demo_rules';
  modeLabel: string;
  businessModelAnalysis: string;
  surveyIssues: string[];
  recommendedWebsite: string;
  recommendedSoftware: string;
  priorityModules: string[];
  moduleDescriptions: ModuleRecommendation[];
  departmentBenefits: DepartmentBenefit[];
  proposedWorkflow: string[];
  seoSuggestions: string[];
  marketingKeywords: string[];
  marketingPlatforms: string[];
  implementationPhases: ImplementationPhase[];
  zaloPitch: string;
  emailPitch: string;
  partnerDiscoveryQuestions: string[];
  evaluationKpis: string[];
}

export const DEFAULT_SURVEY: ConsultantSurveyInput = {
  companyName: '',
  currentWebsite: '',
  businessSector: 'Thu mua, sơ chế & xuất khẩu nông sản',
  products: 'Sầu riêng Ri6, Xoài Cát Chu, Thanh long ruột đỏ',
  branchCount: '2 chi nhánh',
  warehouseCount: '3 kho (gồm 1 kho lạnh)',
  staffCount: '45 nhân sự',
  averageVolume: '150 tấn/tháng',
  procurementModel: 'Thu mua trực tiếp nhà vườn & HTX liên kết',
  hasFactory: true,
  hasExport: true,
  targetMarkets: 'Nội địa (siêu thị/đại lý) & Xuất khẩu (Trung Quốc, Nhật Bản)',
  currentSoftware: 'Excel rời rạc, Zalo nhóm và phần mềm kế toán độc lập',
  currentPainPoints:
    'Chưa kiểm soát được hao hụt sau sơ chế, khó đối chiếu công nợ nhà vườn theo mã cân và mất thời gian làm hồ sơ truy xuất nguồn gốc xuất khẩu.',
  growthNeeds:
    'Số hóa trạm cân thu mua, quản lý tồn kho theo lô FEFO, gắn mã QR truy xuất từng lô hàng và nâng cấp website tiếp nhận khách sỉ/đối tác xuất khẩu.',
  expectedBudget: '',
};

export const SURVEY_PRESETS: { id: string; label: string; data: ConsultantSurveyInput }[] = [
  {
    id: 'exporter',
    label: 'Mẫu 1: Doanh nghiệp Thu mua & Xuất khẩu Trái cây',
    data: {
      companyName: 'Công ty TNHH Nông sản Nhiệt đới Mekong Delta',
      currentWebsite: 'https://mekongtropical-demo.vn',
      businessSector: 'Thu mua, sơ chế đóng gói & xuất khẩu trái cây tươi',
      products: 'Sầu riêng Monthong/Ri6, Dừa xiêm xanh, Bưởi da xanh',
      branchCount: '2 chi nhánh (Tiền Giang, TP.HCM)',
      warehouseCount: '4 kho (2 kho lạnh, 1 kho đóng gói, 1 kho vật tư)',
      staffCount: '65 nhân sự',
      averageVolume: '280 tấn/tháng',
      procurementModel: 'Liên kết 35 nhà vườn mã số vùng trồng (PUC) + Trạm cân tại vựa',
      hasFactory: true,
      hasExport: true,
      targetMarkets: 'Trung Quốc, Nhật Bản, EU và chuỗi siêu thị nội địa',
      currentSoftware: 'Excel quản lý kho, cân thủ công ghi sổ, Zalo báo giá',
      currentPainPoints:
        'Thất thoát trọng lượng cân Gross-Tare-Net, khó truy ngược lô nào bị lỗi QC khi đóng container và chưa tính được giá vốn thực tế từng container.',
      growthNeeds:
        'Quản lý khép kín từ mã vùng trồng -> trạm cân -> kho lạnh FEFO -> đóng gói QR -> hồ sơ xuất khẩu & giá vốn theo lô.',
      expectedBudget: 'Khách hàng chưa cung cấp — cần khảo sát kỹ thuật trước khi đề xuất phạm vi',
    },
  },
  {
    id: 'coop',
    label: 'Mẫu 2: Hợp tác xã Nông nghiệp & Vùng nguyên liệu',
    data: {
      companyName: 'Hợp tác xã Nông sản Sạch Cao Nguyên Xanh',
      currentWebsite: 'Chưa có website chính thức',
      businessSector: 'Hợp tác xã vùng nguyên liệu & cung ứng nông sản VietGAP',
      products: 'Bơ 034, Chanh dây, Cà phê đặc sản, Rau củ Đà Lạt',
      branchCount: '1 trụ sở chính & 2 điểm tập kết',
      warehouseCount: '2 kho sơ chế mát',
      staffCount: '22 nhân sự điều hành & 48 hộ xã viên',
      averageVolume: '75 tấn/tháng',
      procurementModel: 'Bao tiêu hộ xã viên theo mùa vụ & nhật ký canh tác chuẩn',
      hasFactory: false,
      hasExport: false,
      targetMarkets: 'Chuỗi cửa hàng thực phẩm sạch & nhà máy chế biến trong nước',
      currentSoftware: 'Sổ tay giấy, nhóm chat Zalo và bảng tính Excel',
      currentPainPoints:
        'Hộ xã viên ghi nhật ký canh tác rời rạc, khó dự báo sản lượng thu hoạch trước 2 tuần và hay nhầm lẫn công nợ ứng vật tư.',
      growthNeeds:
        'Triển khai Cổng Nhà vườn cho xã viên báo lịch thu hoạch, quản lý công nợ thu mua minh bạch và website giới thiệu sản phẩm sạch kèm QR truy xuất.',
      expectedBudget: 'Ưu tiên triển khai theo từng giai đoạn tinh gọn',
    },
  },
  {
    id: 'distributor',
    label: 'Mẫu 3: Nhà phân phối & Chuỗi Cửa hàng Nông sản',
    data: {
      companyName: 'Hệ thống Phân phối Nông sản Sạch An Phú',
      currentWebsite: 'https://anphufresh-demo.vn (website giới thiệu cũ, chưa chuẩn SEO)',
      businessSector: 'Phân phối sỉ B2B, đại lý và chuỗi cửa hàng nông sản sạch',
      products: 'Trái cây đặc sản 3 miền, gạo ST25, nông sản đóng hộp',
      branchCount: '5 chi nhánh / cửa hàng khu vực',
      warehouseCount: '2 kho trung tâm & 5 kho cửa hàng',
      staffCount: '50 nhân sự',
      averageVolume: '110 tấn/tháng',
      procurementModel: 'Thu mua từ nhiều HTX và nhà vườn đầu mối',
      hasFactory: false,
      hasExport: false,
      targetMarkets: 'Kênh B2B (nhà hàng, bếp ăn, đại lý tỉnh) & bán lẻ đô thị',
      currentSoftware: 'Phần mềm bán hàng lẻ cơ bản, không quản lý lô & hạn dùng FEFO',
      currentPainPoints:
        'Hàng cận hạn bị tồn kho không được đẩy bán trước, bảng giá sỉ/đại lý thay đổi liên tục gây sai giá đơn hàng và thiếu quy trình chăm sóc khách hàng B2B.',
      growthNeeds:
        'Chuẩn hóa kho FEFO liên chi nhánh, báo giá chuyển đơn 1 chạm, Cổng Đại lý tự đặt hàng và Website mới tích hợp SEO hút lead B2B.',
      expectedBudget: '',
    },
  },
];

export function generateDemoConsultationProposal(
  survey: ConsultantSurveyInput
): ConsultantProposal {
  const name = survey.companyName.trim() || 'Doanh nghiệp Nông sản Mục tiêu';
  const products = survey.products.trim() || 'nông sản chủ lực';
  const sector = survey.businessSector.trim() || 'Kinh doanh nông sản';
  const markets = survey.targetMarkets.trim() || 'Thị trường nội địa';
  const hasMultiSite =
    /\d+/.test(survey.branchCount + survey.warehouseCount) &&
    (Number((survey.branchCount.match(/\d+/) || ['1'])[0]) > 1 ||
      Number((survey.warehouseCount.match(/\d+/) || ['1'])[0]) > 1);
  const isCoopOrDirectFarm =
    survey.procurementModel.toLowerCase().includes('vườn') ||
    survey.procurementModel.toLowerCase().includes('htx') ||
    survey.procurementModel.toLowerCase().includes('hợp tác') ||
    sector.toLowerCase().includes('vùng trồng') ||
    sector.toLowerCase().includes('hợp tác xã');

  const priorityModules: string[] = [
    'NASANI PROCUREMENT (Thu mua & Trạm cân Gross-Tare-Net)',
    'NASANI WMS (Quản lý kho theo lô FIFO/FEFO & Chuyển kho)',
    'NASANI QC (Kiểm định chất lượng & Kho cách ly)',
    'NASANI TRACE (Truy xuất nguồn gốc QR Code 2 chiều)',
    'NASANI SALES & CRM (Báo giá, Đơn hàng & Pipeline đại lý)',
    'NASANI FINANCE (Công nợ AR/AP & Giá vốn theo lô)',
  ];

  if (isCoopOrDirectFarm) {
    priorityModules.unshift('NASANI FARM (Vùng trồng, Mùa vụ, Nhật ký canh tác & Cổng Nhà vườn)');
  }
  if (survey.hasFactory) {
    priorityModules.splice(
      3,
      0,
      'NASANI PRODUCTION (Lệnh sơ chế, Định mức hao hụt & Đóng gói tem nhãn)'
    );
  }
  if (survey.hasExport) {
    priorityModules.push('NASANI EXPORT & LOGISTICS (Hợp đồng XK, Bộ chứng từ CO/Kiểm dịch & Container)');
  }
  priorityModules.push('NASANI WEBSITE & AGRI AI (Website hút Lead chuẩn SEO & Trợ lý phân tích)');

  const moduleDescriptions: ModuleRecommendation[] = [
    ...(isCoopOrDirectFarm
      ? [
          {
            moduleName: 'NASANI FARM & Cổng Nhà vườn',
            priority: 'Ưu tiên Cao (Giai đoạn 1)',
            purpose: `Số hóa hồ sơ vùng trồng (${products}), nhật ký phân bón/thuốc BVTV, dự báo sản lượng thu hoạch và cho phép nhà vườn đăng ký lịch giao hàng trực tuyến.`,
          },
        ]
      : []),
    {
      moduleName: 'NASANI PROCUREMENT & Trạm cân',
      priority: 'Ưu tiên Cao (Giai đoạn 1)',
      purpose: `Chuẩn hóa quy trình ${survey.procurementModel || 'thu mua'}, tính trọng lượng tịnh Gross-Tare-Net, trừ tạp chất và tự động ghi nhận công nợ nhà vườn minh bạch.`,
    },
    {
      moduleName: 'NASANI WMS & Kho lạnh',
      priority: 'Ưu tiên Cao (Giai đoạn 1)',
      purpose: `Quản lý đồng bộ ${survey.warehouseCount || 'hệ thống kho'} theo từng lô hàng, vị trí pallet, xuất kho theo FEFO/FIFO và cảnh báo lô cận hạn hoặc quá nhiệt.`,
    },
    {
      moduleName: 'NASANI QC (Kiểm tra chất lượng)',
      priority: 'Ưu tiên Cao (Giai đoạn 1)',
      purpose:
        'Kiểm mẫu đầu vào/đầu ra (Brix, độ ẩm, tỷ lệ lỗi/hỏng). Lô không đạt tự động khóa xuất bán thường và chuyển sang kho cách ly.',
    },
    ...(survey.hasFactory
      ? [
          {
            moduleName: 'NASANI PRODUCTION & Đóng gói',
            priority: 'Ưu tiên Cao (Giai đoạn 1-2)',
            purpose:
              'Tạo lệnh sơ chế đa lô nguyên liệu, tự động tính tỷ lệ thu hồi thành phẩm/phụ phẩm/hao hụt và xuất tem nhãn thùng đóng gói.',
          },
        ]
      : []),
    {
      moduleName: 'NASANI TRACE (Truy xuất nguồn gốc QR)',
      priority: 'Ưu tiên Trung bình - Cao (Giai đoạn 2)',
      purpose: `Gắn mã QR duy nhất cho từng lô ${products}, cho phép đối tác và người tiêu dùng quét xem nguồn gốc vùng trồng, ngày thu hoạch, kết quả QC.`,
    },
    {
      moduleName: 'NASANI SALES, CRM & Cổng Đại lý',
      priority: 'Ưu tiên Trung bình (Giai đoạn 2)',
      purpose: `Quản lý bảng giá sỉ/đại lý/xuất khẩu, báo giá chuyển đơn 1 chạm, kiểm tra giữ hàng tồn khả dụng và theo dõi CRM Pipeline ${markets}.`,
    },
    ...(survey.hasExport
      ? [
          {
            moduleName: 'NASANI EXPORT & Logistics',
            priority: 'Ưu tiên Cao (Giai đoạn 2)',
            purpose: `Theo dõi hợp đồng xuất khẩu sang ${markets}, checklist chứng từ (Phytosanitary, C/O, Packing List, Bill of Lading) và lịch tàu Container ETD/ETA.`,
          },
        ]
      : []),
    {
      moduleName: 'NASANI FINANCE (Công nợ & Giá vốn lô)',
      priority: 'Ưu tiên Cao (Giai đoạn 2-3)',
      purpose:
        'Tổng hợp công nợ phải trả nhà vườn (AP), phải thu khách hàng (AR), và tính giá vốn thực tế trên từng lô hàng từ lúc thu mua đến sơ chế/vận chuyển.',
    },
    {
      moduleName: 'NASANI WEBSITE & AGRI AI',
      priority: 'Ưu tiên Mở rộng (Giai đoạn 3)',
      purpose:
        'Nâng cấp website B2B/B2C kết nối trực tiếp giỏ danh mục sản phẩm ERP, form nhận yêu cầu báo giá vào CRM và trợ lý AI tổng hợp số liệu vận hành.',
    },
  ];

  const departmentBenefits: DepartmentBenefit[] = [
    {
      department: 'Ban Giám đốc & Chủ doanh nghiệp',
      benefit: `Nắm bắt tức thời bức tranh thu mua (${survey.averageVolume || 'sản lượng kỳ'}), tồn kho liên ${survey.warehouseCount || 'kho'}, công nợ và biên lợi nhuận từng lô mà không cần chờ tổng hợp Excel thủ công.`,
    },
    {
      department: 'Bộ phận Thu mua & Phát triển vùng nguyên liệu',
      benefit:
        'Loại bỏ nhầm lẫn phiếu cân giấy, đối chiếu công nợ với hộ dân/HTX nhanh chóng và chủ động kế hoạch thu hái theo sản lượng dự kiến.',
    },
    {
      department: 'Bộ phận Kho vận & Kiểm định QC',
      benefit:
        'Quản lý tồn khả dụng thực tế (On-hand trừ Giữ hàng trừ Cách ly), áp dụng FEFO giảm hư hỏng tồn kho và truy vết nhanh lô lỗi.',
    },
    ...(survey.hasFactory
      ? [
          {
            department: 'Bộ phận Nhà máy Sơ chế & Đóng gói',
            benefit:
              'Kiểm soát chặt tỷ lệ hao hụt từng ca sản xuất/dây chuyền và đồng bộ mã lô thành phẩm với tem QR đóng gói.',
          },
        ]
      : []),
    {
      department: 'Bộ phận Kinh doanh, Marketing & Xuất khẩu',
      benefit: `Tạo báo giá nhanh theo bảng giá chuẩn, nhận lead trực tiếp từ Website/Zalo vào CRM và hoàn thiện bộ hồ sơ ${survey.hasExport ? 'xuất khẩu' : 'giao hàng'} đúng hạn.`,
    },
    {
      department: 'Bộ phận Kế toán – Tài chính',
      benefit:
        'Giảm đối soát chéo thủ công giữa trạm cân, kho và hóa đơn bán hàng; minh bạch giá vốn theo từng lô hàng xuất bán.',
    },
  ];

  const proposedWorkflow: string[] = [
    isCoopOrDirectFarm
      ? 'Bước 1 (Vùng trồng): Cập nhật mã vùng trồng, nhật ký canh tác và lịch thu hoạch dự kiến trên NASANI Farm / Cổng Nhà vườn.'
      : 'Bước 1 (Kế hoạch thu mua): Chốt bảng giá thu mua theo mùa vụ/phân hạng và lập kế hoạch tiếp nhận theo nhà cung cấp.',
    'Bước 2 (Thu mua & Trạm cân): Cân điện tử Gross-Tare-Net tại vựa/nhà máy, chốt phiếu thu mua và ghi nhận công nợ phải trả (AP).',
    'Bước 3 (Nhập kho & QC): Nhập kho tạo mã lô (LOT) & mã truy xuất (TRACE) ở trạng thái Chờ QC; bộ phận QC kiểm mẫu đánh giá đạt/cách ly.',
    survey.hasFactory
      ? 'Bước 4 (Sơ chế & Đóng gói): Xuất nguyên liệu vào lệnh sơ chế, ghi nhận thành phẩm/hao hụt, phân loại và dán tem QR cho từng thùng hàng.'
      : 'Bước 4 (Phân loại & Bảo quản): Phân bổ hàng đạt QC vào kho lạnh/kho mát theo chuẩn FEFO/FIFO và kiểm soát nhiệt độ bảo quản.',
    'Bước 5 (Bán hàng & Xuất kho): Lập báo giá -> Chuyển đơn hàng giữ tồn -> Xuất kho trừ tồn lô đạt chuẩn QC & giao vận.',
    survey.hasExport
      ? 'Bước 6 (Xuất khẩu & Đối soát): Hoàn tất hồ sơ kiểm dịch/C/O, gán Container vận chuyển và chốt công nợ AR + giá vốn lô hàng.'
      : 'Bước 6 (Đối soát tài chính & QR): Khách hàng quét QR xác thực nguồn gốc; Kế toán đối soát thu chi AR/AP và báo cáo lãi gộp theo lô.',
  ];

  const budgetNote = survey.expectedBudget.trim()
    ? `Theo ngân sách dự kiến khách hàng chia sẻ (${survey.expectedBudget}), đề xuất ưu tiên triển khai cuốn chiếu từ các phân hệ lõi để tối ưu chi phí đầu tư ban đầu.`
    : 'Khách hàng chưa cung cấp ngân sách dự kiến; chưa tự động đưa ra giá trị hợp đồng chính thức — cần buổi khảo sát kỹ thuật chuyên sâu để chốt phạm vi và báo giá chính xác.';

  return {
    generatedAt: new Date().toISOString(),
    mode: 'demo_rules',
    modeLabel: 'BỘ QUY TẮC TƯ VẤN DEMO – CHƯA KẾT NỐI AI API',
    businessModelAnalysis: [
      `${name} hoạt động trong lĩnh vực "${sector}" với nhóm sản phẩm chủ lực (${products}), quy mô ${survey.branchCount || 'nhiều điểm'}, ${survey.warehouseCount || 'hệ thống kho'} và đội ngũ ${survey.staffCount || 'nhân sự vận hành'}, sản lượng trung bình ${survey.averageVolume || 'theo mùa vụ'}.`,
      `Với mô hình thu mua "${survey.procurementModel}"${survey.hasFactory ? ' kết hợp nhà máy sơ chế/đóng gói' : ''}${survey.hasExport ? ` và định hướng xuất khẩu sang ${markets}` : ` phục vụ thị trường ${markets}`}, điểm nghẽn chính hiện tại (${survey.currentPainPoints || 'quản lý thủ công'}) phát sinh do công cụ hiện tại (${survey.currentSoftware || 'Excel/rời rạc'}) chưa liên thông dữ liệu theo mã lô xuyên suốt.`,
      budgetNote,
    ].join('\n\n'),
    surveyIssues: [
      `Quy trình cân hàng & phân hạng thực tế tại điểm thu mua (${survey.procurementModel}): xác định phần trăm trừ tạp chất và cách xử lý hàng loại 2/loại 3.`,
      `Cơ chế quản lý ${survey.warehouseCount || 'kho bãi'}: phân biệt kho thường, kho lạnh bảo quản và khu vực cách ly hàng lỗi QC.`,
      ...(survey.hasFactory
        ? ['Định mức thu hồi thành phẩm, phụ phẩm và ngưỡng hao hụt cho phép theo từng công đoạn sơ chế/đóng gói.']
        : []),
      ...(survey.hasExport
        ? [`Yêu cầu chứng từ & mã truy xuất bắt buộc của thị trường ${markets} (PUC, mã cơ sở đóng gói, kiểm dịch thực vật, C/O).`]
        : []),
      `Mức độ chuẩn hóa dữ liệu từ công cụ hiện tại (${survey.currentSoftware || 'Excel/phần mềm cũ'}) để lên phương án chuyển đổi dữ liệu đầu kỳ an toàn.`,
      `Quy trình phê duyệt giá bán sỉ, hạn mức công nợ đại lý và phân quyền xem giá vốn/lợi nhuận giữa ${survey.staffCount || 'các bộ phận'}.`,
    ],
    recommendedWebsite: [
      survey.currentWebsite && !survey.currentWebsite.toLowerCase().includes('chưa')
        ? `Nâng cấp website hiện tại (${survey.currentWebsite}) thành Cổng Thông tin Doanh nghiệp & Giao dịch B2B/B2C đồng bộ trực tiếp với ERP NASANI.`
        : `Triển khai Website Doanh nghiệp Nông sản chuẩn B2B/B2C & Xuất khẩu (hỗ trợ song ngữ Việt - Anh theo thị trường ${markets}).`,
      `Các trang cốt lõi cần có: (1) Trang chủ giới thiệu năng lực cung ứng (${survey.averageVolume || 'năng lực mùa vụ'}), (2) Danh mục sản phẩm & tiêu chuẩn chất lượng (${products}), (3) Trang Tra cứu Truy xuất nguồn gốc QR Code công khai theo từng lô hàng, (4) Hồ sơ vùng trồng/nhà máy/chứng nhận, (5) Form Yêu cầu Báo giá Sỉ & Đối tác Xuất khẩu đổ thẳng về CRM Pipeline.`,
    ].join('\n'),
    recommendedSoftware: [
      `Triển khai nền tảng quản trị tổng thể NASANI SMART AGRICULTURE ERP 2027 trên kiến trúc dữ liệu tập trung${hasMultiSite ? ' hỗ trợ đa chi nhánh & đa kho theo thời gian thực' : ''}.`,
      `Kết nối xuyên suốt từ Thu mua -> Kho & QC -> ${survey.hasFactory ? 'Nhà máy sơ chế & ' : ''}Truy xuất QR -> Bán hàng CRM${survey.hasExport ? ' -> Xuất khẩu Container' : ''} -> Tài chính công nợ & Giá vốn theo lô, kèm phân quyền RBAC chi tiết theo từng phòng ban.`,
    ].join('\n'),
    priorityModules,
    moduleDescriptions,
    departmentBenefits,
    proposedWorkflow,
    seoSuggestions: [
      `Xây dựng cụm nội dung (Topic Cluster) xoay quanh sản phẩm chủ lực (${products}) gắn với vùng trồng, mùa vụ thu hoạch, quy trình kiểm định QC và tiêu chuẩn xuất khẩu.`,
      `Tối ưu trang danh mục sản phẩm B2B bằng cấu trúc Schema Product/Organization, URL thân thiện tiếng Việt & tiếng Anh (nếu đánh thị trường ${markets}).`,
      `Tạo landing page chuyên biệt cho trang Truy xuất nguồn gốc QR và hồ sơ năng lực cung ứng sỉ để tăng độ tin cậy với đối tác mua hàng (B2B Buyers).`,
      'Chuẩn hóa tốc độ tải trang trên di động, tối ưu thẻ Title/Meta Description, hình ảnh thực tế tại vựa/nhà máy kèm thẻ Alt mô tả đúng sản phẩm và xuất xứ.',
      'Lưu ý: Không ước tính hoặc cam kết số lượng tìm kiếm SEO hàng tháng khi chưa đo lường thực tế qua công cụ kiểm tra từ khóa chuyên dụng.',
    ],
    marketingKeywords: [
      `Nhóm từ khóa sản phẩm & nguồn cung sỉ: "nguồn cung sỉ ${products}", "nhà cung cấp ${products} đạt chuẩn", "thu mua đóng gói ${products}".`,
      `Nhóm từ khóa năng lực & chứng nhận: "${sector}", "nông sản truy xuất nguồn gốc QR", "kho lạnh bảo quản nông sản đạt chuẩn".`,
      ...(survey.hasExport
        ? [`Nhóm từ khóa xuất khẩu (VI/EN): "xuất khẩu ${products} sang ${markets}", "wholesale Vietnamese agricultural supplier", "traceable fruit exporter Vietnam".`]
        : [`Nhóm từ khóa đại lý & siêu thị: "nhà phân phối nông sản sạch cho siêu thị", "hợp tác đại lý nông sản đặc sản".`]),
      'Ghi chú kiểm chứng: Danh sách từ khóa mang tính định hướng nội dung; không đính kèm số liệu search volume giả định.',
    ],
    marketingPlatforms: [
      'Website Doanh nghiệp chuẩn SEO & Trang Tra cứu QR: Kênh trung tâm đón khách hàng tìm kiếm chủ động và chuyển đổi Form báo giá về CRM.',
      'Zalo Official Account (Zalo OA) & Zalo Cá nhân đội Sales: Kênh gửi bảng giá theo tuần, hình ảnh lô hàng vừa đóng gói và chăm sóc đại lý/nhà vườn.',
      'Facebook Fanpage & Hội nhóm Nông sản Sỉ / Xuất nhập khẩu: Giới thiệu mùa vụ thu hoạch, video thực tế tại kho/nhà máy.',
      ...(survey.hasExport
        ? [
            'LinkedIn & Sàn B2B Quốc tế (Alibaba, TradeIndia, Hội chợ chuyên ngành): Tiếp cận nhà nhập khẩu tại ' + markets + '.',
          ]
        : ['TikTok / YouTube Shorts: Kể câu chuyện vùng trồng sạch, quy trình sơ chế đóng gói tạo niềm tin thương hiệu.']),
    ],
    implementationPhases: [
      {
        phase: 'Giai đoạn 1: Chuẩn hóa Dữ liệu Lõi, Thu mua & Kho vận',
        timelineNote: 'Phạm vi ưu tiên triển khai đầu tiên (lịch trình chi tiết chốt sau khảo sát)',
        scope: `Thiết lập danh mục sản phẩm, nhà cung cấp, chi nhánh/kho, phân quyền người dùng, vận hành phiếu thu mua/trạm cân, nhập kho tạo mã lô, kiểm định QC và theo dõi tồn kho FIFO/FEFO.`,
      },
      {
        phase: 'Giai đoạn 2: Sản xuất, Truy xuất QR, Bán hàng & Xuất khẩu',
        timelineNote: 'Triển khai nối tiếp khi dữ liệu kho đã vận hành ổn định',
        scope: `${survey.hasFactory ? 'Vận hành lệnh sơ chế/đóng gói kiểm soát hao hụt, ' : ''}phát hành mã QR truy xuất nguồn gốc, quy trình Báo giá -> Đơn hàng -> CRM Pipeline${survey.hasExport ? ' và bộ hồ sơ Hợp đồng Xuất khẩu/Container' : ''}.`,
      },
      {
        phase: 'Giai đoạn 3: Tài chính Giá vốn, Website & Tự động hóa AI',
        timelineNote: 'Hoàn thiện quản trị nâng cao & mở rộng tăng trưởng',
        scope:
          'Đối soát công nợ AR/AP, bảng tính giá vốn & lãi gộp theo lô, triển khai Website B2B chuẩn SEO kết nối CRM, bật cảnh báo Automation và trợ lý Agri AI.',
      },
    ],
    zaloPitch: [
      `Chào anh/chị đại diện ${name}, em là chuyên viên tư vấn giải pháp chuyển đổi số nông nghiệp từ NASANI.`,
      `Qua tìm hiểu mô hình ${sector} với sản lượng ${survey.averageVolume || 'lớn'} (${products}) của bên mình, NASANI nhận thấy việc liên thông dữ liệu từ khâu thu mua${survey.hasFactory ? ', sơ chế kiểm soát hao hụt,' : ''} quản lý kho theo lô đến ${survey.hasExport ? 'hồ sơ xuất khẩu & QR truy xuất' : 'bán hàng & công nợ'} sẽ giúp giảm đáng kể thao tác nhập lại trên ${survey.currentSoftware || 'Excel'}.`,
      `Em xin phép gửi anh/chị bản đề xuất kiến trúc giải pháp gợi ý cho ${name} và hẹn một buổi demo trực tiếp 20 phút trên dữ liệu mô phỏng đúng ngành hàng của bên mình. Anh/chị tiện khung giờ nào trong tuần này ạ?`,
    ].join('\n\n'),
    emailPitch: [
      `Tiêu đề: Đề xuất Giải pháp Quản trị Chuỗi cung ứng Nông sản & Truy xuất QR dành riêng cho ${name}`,
      '',
      `Kính gửi Ban Giám đốc và Quý Anh/Chị đại diện ${name},`,
      '',
      `Cảm ơn Quý doanh nghiệp đã chia sẻ thông tin về quy mô vận hành (${survey.branchCount || 'đa điểm'}, ${survey.warehouseCount || 'hệ thống kho'}, sản lượng ${survey.averageVolume || 'hiện tại'}) cùng những trăn trở trong quá trình kiểm soát vận hành.`,
      '',
      `Đội ngũ NASANI xin gửi bản đề xuất lộ trình số hóa phù hợp với đặc thù ${products} và định hướng thị trường ${markets}:`,
      `1. Chuẩn hóa quy trình thu mua/cân hàng và quản lý tồn kho theo mã lô (FIFO/FEFO) gắn kiểm định QC.`,
      survey.hasFactory
        ? `2. Theo dõi lệnh sơ chế, tỷ lệ thu hồi và đóng gói tem QR truy xuất nguồn gốc 2 chiều.`
        : `2. Tích hợp mã QR truy xuất nguồn gốc minh bạch cho từng lô hàng phân phối.`,
      `3. Đồng bộ Báo giá – Đơn hàng – CRM${survey.hasExport ? ' – Hồ sơ Xuất khẩu' : ''} – Công nợ AR/AP và Giá vốn thực tế theo lô.`,
      '',
      `Trân trọng kính mời Quý Anh/Chị sắp xếp một buổi khảo sát chi tiết (online hoặc trực tiếp) để đội ngũ kỹ thuật NASANI đánh giá quy trình thực tế và trình diễn trực tiếp trên hệ thống.`,
      '',
      `Trân trọng,`,
      `Đội ngũ Tư vấn Giải pháp – NASANI SMART AGRICULTURE ERP 2027`,
    ].join('\n'),
    partnerDiscoveryQuestions: [
      `1. Tỷ lệ sai lệch hoặc hao hụt trọng lượng từ lúc cân thu mua (${survey.procurementModel}) đến khi nhập kho/đóng gói hiện đang được ghi nhận như thế nào?`,
      '2. Doanh nghiệp có phân loại nhiều hạng chất lượng (Loại 1, Loại 2, Hàng dạt) ngay tại trạm cân hay sau khi đưa về kho/nhà máy?',
      '3. Khi một lô hàng bị khách phản hồi chất lượng, hiện tại mất bao lâu để truy ngược lại nhà vườn, ngày thu mua và nhân viên QC phụ trách?',
      `4. Với ${survey.warehouseCount || 'các kho hiện có'}, hàng hóa được xuất theo nguyên tắc cận hạn (FEFO) hay theo vị trí xếp dỡ tiện lợi?`,
      ...(survey.hasFactory
        ? [
            '5. Một lệnh sơ chế có gộp nhiều lô nguyên liệu từ các nhà vườn khác nhau không, và tỷ lệ phụ phẩm/vỏ bỏ được xử lý hạch toán ra sao?',
          ]
        : [
            '5. Hàng hóa trước khi giao khách có trải qua bước sang chiết, phân loại lại hay đóng hộp theo quy cách đại lý yêu cầu không?',
          ]),
      ...(survey.hasExport
        ? [
            `6. Thị trường ${markets} hiện yêu cầu những loại mã định danh nào trên bao bì/tem QR (mã PUC, mã cơ sở đóng gói, số lô kiểm dịch)?`,
          ]
        : [
            `6. Bảng giá cho các nhóm khách hàng (${markets}) thay đổi theo ngày hay cố định theo tuần/hợp đồng?`,
          ]),
      '7. Công nợ ứng tiền/vật tư cho nhà vườn hoặc hạn mức công nợ đại lý hiện do bộ phận nào phê duyệt và đối soát vào thời điểm nào?',
      '8. Ai là người có quyền xem giá vốn nhập và biên lợi nhuận gộp thực tế của từng lô hàng?',
      `9. Dữ liệu từ ${survey.currentSoftware || 'hệ thống cũ'} cần chuyển đổi sang hệ thống mới gồm những danh mục nào (nhà vườn, khách hàng, tồn đầu kỳ)?`,
      '10. Tiêu chí quan trọng nhất giúp Ban Giám đốc đánh giá việc triển khai phần mềm thành công sau 3 tháng đầu tiên là gì?',
    ],
    evaluationKpis: [
      'Chỉ số đo lường đề xuất (không phải cam kết định lượng đã xác minh): Thời gian lập phiếu thu mua & đối soát công nợ nhà vườn theo kỳ.',
      'Chỉ số đo lường đề xuất: Tỷ lệ chính xác giữa tồn kho thực tế khi kiểm kê và tồn kho sổ sách theo từng lô (LOT).',
      'Chỉ số đo lường đề xuất: Thời gian truy xuất đầy đủ lịch sử 1 lô hàng (từ mã vùng trồng/nhà cung cấp -> QC -> kho -> khách hàng).',
      survey.hasFactory
        ? 'Chỉ số đo lường đề xuất: Tỷ lệ kiểm soát hao hụt sơ chế theo từng dây chuyền/ca sản xuất và sai lệch định mức.'
        : 'Chỉ số đo lường đề xuất: Tỷ lệ giảm hàng cận hạn/hư hỏng nhờ điều phối xuất kho theo FEFO.',
      'Chỉ số đo lường đề xuất: Tốc độ phản hồi báo giá cho khách hàng/đại lý từ lúc tiếp nhận yêu cầu trên Website/Zalo đến lúc chốt đơn trên CRM.',
      'Chỉ số đo lường đề xuất: Mức độ đầy đủ và đúng hạn của bộ chứng từ giao hàng / xuất khẩu trên mỗi lô xuất bán.',
    ],
  };
}

export function buildCustomConsultantPrompt(survey: ConsultantSurveyInput): string {
  return [
    'VAI TRÒ: Bạn là Chuyên gia Kiến trúc Giải pháp Chuyển đổi số Nông nghiệp (ERP + CRM + WMS + QC + QR Traceability + Website) của NASANI.',
    '',
    'HỒ SƠ DOANH NGHIỆP KHẢO SÁT:',
    `- Tên doanh nghiệp: ${survey.companyName || '[Chưa nhập]'}`,
    `- Website hiện tại: ${survey.currentWebsite || '[Chưa có]'}`,
    `- Lĩnh vực kinh doanh: ${survey.businessSector || '[Chưa nhập]'}`,
    `- Sản phẩm kinh doanh: ${survey.products || '[Chưa nhập]'}`,
    `- Quy mô: ${survey.branchCount || '-'} chi nhánh | ${survey.warehouseCount || '-'} kho | ${survey.staffCount || '-'} nhân sự`,
    `- Sản lượng trung bình: ${survey.averageVolume || '[Chưa nhập]'}`,
    `- Mô hình thu mua: ${survey.procurementModel || '[Chưa nhập]'}`,
    `- Nhà máy sơ chế/chế biến: ${survey.hasFactory ? 'Có' : 'Không'}`,
    `- Hoạt động xuất khẩu: ${survey.hasExport ? 'Có' : 'Không'}`,
    `- Thị trường mục tiêu: ${survey.targetMarkets || '[Chưa nhập]'}`,
    `- Phần mềm đang dùng: ${survey.currentSoftware || '[Chưa nhập]'}`,
    `- Khó khăn hiện tại: ${survey.currentPainPoints || '[Chưa nhập]'}`,
    `- Nhu cầu phát triển: ${survey.growthNeeds || '[Chưa nhập]'}`,
    `- Ngân sách dự kiến khách cung cấp: ${survey.expectedBudget || 'Khách chưa cung cấp'}`,
    '',
    'YÊU CẦU ĐẦU RA (16 MỤC):',
    '1. Phân tích mô hình doanh nghiệp | 2. Các vấn đề cần khảo sát | 3. Website cần triển khai | 4. Phần mềm cần triển khai | 5. Danh sách phân hệ ưu tiên | 6. Mô tả công dụng từng phân hệ | 7. Lợi ích theo bộ phận | 8. Quy trình đề xuất | 9. Gợi ý SEO | 10. Từ khóa Marketing | 11. Nền tảng Marketing | 12. Lộ trình triển khai theo giai đoạn | 13. Tin nhắn giới thiệu Zalo | 14. Email giới thiệu | 15. Danh sách câu hỏi khảo sát đối tác | 16. KPI đánh giá hiệu quả.',
    '',
    'RÀNG BUỘC BẮT BUỘC:',
    '- Không tự động đưa ra giá trị hợp đồng, báo giá tiền tệ, lượng tìm kiếm SEO hoặc doanh thu dự kiến dưới dạng số liệu đã xác minh.',
    '- Trình bày rõ ràng, chuyên nghiệp, bám sát nghiệp vụ ngành nông sản Việt Nam.',
  ].join('\n');
}

export function formatProposalAsPlainText(
  survey: ConsultantSurveyInput,
  proposal: ConsultantProposal
): string {
  const lines: string[] = [
    `BẢN ĐỀ XUẤT GIẢI PHÁP CHUYỂN ĐỔI SỐ NÔNG NGHIỆP - NASANI`,
    `Doanh nghiệp: ${survey.companyName || 'Chưa nhập tên'}`,
    `Chế độ tạo: [${proposal.modeLabel}]`,
    `============================================================`,
    '',
    `1. PHÂN TÍCH MÔ HÌNH DOANH NGHIỆP`,
    proposal.businessModelAnalysis,
    '',
    `2. CÁC VẤN ĐỀ CẦN KHẢO SÁT`,
    ...proposal.surveyIssues.map((x, i) => `${i + 1}. ${x}`),
    '',
    `3. WEBSITE CẦN TRIỂN KHAI`,
    proposal.recommendedWebsite,
    '',
    `4. PHẦN MỀM CẦN TRIỂN KHAI`,
    proposal.recommendedSoftware,
    '',
    `5. DANH SÁCH PHÂN HỆ ƯU TIÊN`,
    ...proposal.priorityModules.map((x, i) => `- ${i + 1}. ${x}`),
    '',
    `6. MÔ TẢ CÔNG DỤNG TỪNG PHÂN HỆ`,
    ...proposal.moduleDescriptions.map((m) => `- ${m.moduleName} (${m.priority}): ${m.purpose}`),
    '',
    `7. LỢI ÍCH ĐỐI VỚI TỪNG BỘ PHẬN`,
    ...proposal.departmentBenefits.map((d) => `- ${d.department}: ${d.benefit}`),
    '',
    `8. QUY TRÌNH HOẠT ĐỘNG ĐỀ XUẤT`,
    ...proposal.proposedWorkflow,
    '',
    `9. GỢI Ý SEO`,
    ...proposal.seoSuggestions.map((x) => `- ${x}`),
    '',
    `10. GỢI Ý TỪ KHÓA MARKETING`,
    ...proposal.marketingKeywords.map((x) => `- ${x}`),
    '',
    `11. GỢI Ý NỀN TẢNG MARKETING`,
    ...proposal.marketingPlatforms.map((x) => `- ${x}`),
    '',
    `12. PHƯƠNG ÁN TRIỂN KHAI THEO GIAI ĐOẠN`,
    ...proposal.implementationPhases.map((p) => `- ${p.phase} (${p.timelineNote}): ${p.scope}`),
    '',
    `13. NỘI DUNG GIỚI THIỆU QUA ZALO`,
    proposal.zaloPitch,
    '',
    `14. NỘI DUNG GIỚI THIỆU QUA EMAIL`,
    proposal.emailPitch,
    '',
    `15. DANH SÁCH CÂU HỎI KHẢO SÁT ĐỐI TÁC`,
    ...proposal.partnerDiscoveryQuestions,
    '',
    `16. KPI ĐÁNH GIÁ HIỆU QUẢ`,
    ...proposal.evaluationKpis.map((x) => `- ${x}`),
  ];
  return lines.join('\n');
}
