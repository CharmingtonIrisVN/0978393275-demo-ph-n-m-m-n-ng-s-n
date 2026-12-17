import {
  AppNotification,
  AppTask,
  AuditLogEntry,
  AutomationRule,
  Branch,
  CrmLead,
  CrmStage,
  CultivationLog,
  Customer,
  Driver,
  ErpState,
  ExportContract,
  GrowingArea,
  HarvestPlan,
  InventoryLot,
  InventoryMovement,
  LotCostRecord,
  Organization,
  PackagingOrder,
  PaymentTransaction,
  PriceListEntry,
  Product,
  ProductionOrder,
  PurchaseOrder,
  QcLotStatus,
  QualityInspection,
  Quotation,
  RoleKey,
  SalesOrder,
  Season,
  Shipment,
  StockCountRecord,
  Supplier,
  UserAccount,
  Vehicle,
  Warehouse,
} from '../types/erp';
import { calcProductionYield, calcPurchaseItem, calcPurchaseTotals } from '../utils/formulas';

export const GENERATED_IMAGES = {
  heroFarm: '/src/assets/images/hero_nasani_farm_1797489309367.jpg',
  coldStorage: '/src/assets/images/nasani_cold_storage_1797489307488.jpg',
  durianRi6: '/src/assets/images/product_durian_ri6_1797489311197.jpg',
  mangoCat: '/src/assets/images/product_mango_cat_1797489310347.jpg',
  dragonFruit: '/src/assets/images/product_dragonfruit_1797489310843.jpg',
  directorAvatar: '/src/assets/images/avatar_director_1797489311019.jpg',
};

function isoDaysAgo(days: number): string {
  const d = new Date('2026-12-16T09:00:00Z');
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString();
}

function dateDaysOffset(days: number): string {
  const d = new Date('2026-12-16T09:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createDemoSeed(): ErpState {
  const org: Organization = {
    id: 'org-nasani-demo',
    code: 'NASANI-AGRI',
    name: 'NASANI AGRICULTURE DEMO COMPANY',
    slogan: 'KẾT NỐI NÔNG NGHIỆP – TỐI ƯU QUẢN TRỊ – PHÁT TRIỂN BỀN VỮNG',
    taxCode: '0319876543',
    address: 'Khu Công Nghệ Cao Nông Nghiệp, Lô B12, TP. Thủ Đức, TP. Hồ Chí Minh',
    phone: '028 3899 2027',
    email: 'contact@nasani-agri.demo',
    website: 'https://nasani-agri.demo',
    primaryColor: '#103D2C',
    goldColor: '#D5A43C',
    logoText: 'NASANI',
    currency: 'VND',
    timezone: 'Asia/Ho_Chi_Minh',
  };

  const branches: Branch[] = [
    {
      id: 'br-hcm',
      organizationId: org.id,
      code: 'CN-HCM',
      name: 'Trụ sở TP. Hồ Chí Minh & Xuất khẩu',
      province: 'TP. Hồ Chí Minh',
      managerName: 'Nguyễn Minh Tuấn',
      phone: '0901 202 701',
    },
    {
      id: 'br-mekong',
      organizationId: org.id,
      code: 'CN-MD',
      name: 'Chi nhánh ĐBSCL - Tiền Giang',
      province: 'Tiền Giang',
      managerName: 'Trần Thanh Phong',
      phone: '0901 202 702',
    },
    {
      id: 'br-taynguyen',
      organizationId: org.id,
      code: 'CN-TN',
      name: 'Chi nhánh Tây Nguyên - Đắk Lắk',
      province: 'Đắk Lắk',
      managerName: 'Lê Hoàng Nam',
      phone: '0901 202 703',
    },
  ];

  const roleConfigs: { role: RoleKey; label: string; name: string; dept: string }[] = [
    { role: 'super_admin', label: 'Super Admin', name: 'Nguyễn Minh Tuấn', dept: 'Ban Công nghệ NASANI' },
    { role: 'owner', label: 'Chủ doanh nghiệp', name: 'Phạm Thị Ngọc Lan', dept: 'Hội đồng Quản trị' },
    { role: 'director', label: 'Giám đốc', name: 'Võ Hoàng Minh', dept: 'Ban Giám đốc' },
    { role: 'farm_manager', label: 'Quản lý vùng trồng', name: 'Trần Văn Bảy', dept: 'Phòng Nông nghiệp' },
    { role: 'procurement_staff', label: 'Nhân viên thu mua', name: 'Lê Thị Hồng Nhung', dept: 'Phòng Thu mua' },
    { role: 'warehouse_manager', label: 'Quản lý kho', name: 'Huỳnh Quốc Bảo', dept: 'Trung tâm Kho vận' },
    { role: 'warehouse_staff', label: 'Nhân viên kho', name: 'Đặng Văn Hải', dept: 'Kho lạnh Bình Dương' },
    { role: 'qc_staff', label: 'Nhân viên QC', name: 'Ngô Thị Thu Thảo', dept: 'Phòng Kiểm định QC' },
    { role: 'production_staff', label: 'Nhân viên sản xuất', name: 'Bùi Đức Thắng', dept: 'Nhà máy Sơ chế' },
    { role: 'sales_staff', label: 'Nhân viên kinh doanh', name: 'Phan Thanh Trúc', dept: 'Phòng Kinh doanh B2B' },
    { role: 'accountant', label: 'Kế toán', name: 'Đoàn Thị Mai Anh', dept: 'Phòng Tài chính' },
    { role: 'export_staff', label: 'Nhân viên xuất khẩu', name: 'Trịnh Quang Huy', dept: 'Phòng Xuất khẩu' },
    { role: 'logistics_staff', label: 'Nhân viên Logistics', name: 'Lý Văn Cường', dept: 'Điều phối Vận tải' },
    { role: 'farmer', label: 'Nhà vườn', name: 'Chú Sáu Riêng (Cai Lậy)', dept: 'Cổng Nhà vườn' },
    { role: 'customer_dealer', label: 'Khách hàng và đại lý', name: 'Đại lý Nông Sản Sạch Mekong', dept: 'Cổng Khách hàng' },
  ];

  const users: UserAccount[] = roleConfigs.map((rc, idx) => ({
    id: `usr-${idx + 1}`,
    organizationId: org.id,
    branchId: branches[idx % branches.length].id,
    fullName: rc.name,
    email: `${rc.role}@nasani-agri.demo`,
    phone: `0908${String(100000 + idx * 1357).slice(0, 6)}`,
    role: rc.role,
    roleLabel: rc.label,
    department: rc.dept,
    status: 'Hoạt động',
    linkedSupplierId: rc.role === 'farmer' ? 'sup-1' : undefined,
    linkedCustomerId: rc.role === 'customer_dealer' ? 'cus-1' : undefined,
    avatarUrl: idx <= 2 ? GENERATED_IMAGES.directorAvatar : undefined,
  }));

  const warehouses: Warehouse[] = [
    {
      id: 'wh-raw',
      organizationId: org.id,
      branchId: 'br-mekong',
      code: 'KHO-NL-01',
      name: 'Kho Nguyên liệu Cai Lậy (Tiền Giang)',
      type: 'Kho nguyên liệu',
      address: 'QL1A, TX. Cai Lậy, Tiền Giang',
      region: 'Đồng bằng sông Cửu Long',
      capacityKg: 250000,
    },
    {
      id: 'wh-proc',
      organizationId: org.id,
      branchId: 'br-mekong',
      code: 'KHO-SC-02',
      name: 'Kho Sơ chế & Đóng gói Long An',
      type: 'Kho sơ chế',
      address: 'KCN Long Hậu, Cần Giuộc, Long An',
      region: 'Đông Nam Bộ',
      capacityKg: 180000,
    },
    {
      id: 'wh-cold',
      organizationId: org.id,
      branchId: 'br-hcm',
      code: 'KHO-LANH-03',
      name: 'Kho Lạnh Trung tâm Bình Dương',
      type: 'Kho lạnh',
      address: 'VSIP II, TP. Thủ Dầu Một, Bình Dương',
      region: 'Đông Nam Bộ',
      capacityKg: 300000,
      sensorDevice: 'SENS-BD-CL01 (Mô phỏng Demo)',
      currentTempC: 11.8,
      currentHumidityPct: 86,
      lastSensorAt: isoDaysAgo(0),
    },
    {
      id: 'wh-fin',
      organizationId: org.id,
      branchId: 'br-hcm',
      code: 'KHO-TP-04',
      name: 'Kho Thành phẩm & Chờ xuất Cát Lái',
      type: 'Kho thành phẩm',
      address: 'Cảng Cát Lái, TP. Thủ Đức, TP. HCM',
      region: 'TP. Hồ Chí Minh',
      capacityKg: 220000,
      sensorDevice: 'SENS-CL-TP02 (Mô phỏng Demo)',
      currentTempC: 13.2,
      currentHumidityPct: 82,
      lastSensorAt: isoDaysAgo(0),
    },
    {
      id: 'wh-qc',
      organizationId: org.id,
      branchId: 'br-taynguyen',
      code: 'KHO-CL-05',
      name: 'Kho Cách ly & Kiểm định Tây Nguyên',
      type: 'Kho cách ly',
      address: 'TP. Buôn Ma Thuột, Đắk Lắk',
      region: 'Tây Nguyên',
      capacityKg: 90000,
    },
  ];

  // 30 Products
  const productSeeds: [string, string, string, string, string, string, number, number, number, number, number, string?][] = [
    ['SR-RI6-A', 'Sầu riêng Ri6 Loại A', 'Ri6 Durian Grade A', 'Trái cây tươi', 'Ri6', 'Tiền Giang', 85000, 125000, 108000, 102000, 4.8, GENERATED_IMAGES.durianRi6],
    ['SR-RI6-B', 'Sầu riêng Ri6 Loại B', 'Ri6 Durian Grade B', 'Trái cây tươi', 'Ri6', 'Bến Tre', 65000, 95000, 84000, 79000, 3.7, GENERATED_IMAGES.durianRi6],
    ['SR-MT-A', 'Sầu riêng Monthong Loại A', 'Monthong Durian Grade A', 'Trái cây tươi', 'Monthong', 'Đắk Lắk', 92000, 138000, 118000, 112000, 5.2, GENERATED_IMAGES.durianRi6],
    ['SR-DONG', 'Sầu riêng Ri6 cấp đông múi', 'Frozen Ri6 Durian Pulp', 'Nông sản chế biến', 'Ri6', 'Tiền Giang', 165000, 260000, 225000, 210000, 9.6, GENERATED_IMAGES.durianRi6],
    ['XC-HL-A', 'Xoài cát Hòa Lộc Loại A', 'Cat Hoa Loc Mango A', 'Trái cây tươi', 'Cát Hòa Lộc', 'Đồng Tháp', 48000, 78000, 66000, 62000, 3.1, GENERATED_IMAGES.mangoCat],
    ['XC-CHU-A', 'Xoài cát Chu Cao Lãnh', 'Cat Chu Mango', 'Trái cây tươi', 'Cát Chu', 'Đồng Tháp', 32000, 55000, 45000, 42000, 2.2, GENERATED_IMAGES.mangoCat],
    ['XC-SAY', 'Xoài cát sấy dẻo xuất khẩu', 'Dried Mango Slices', 'Nông sản sấy khô', 'Cát Chu', 'Long An', 145000, 230000, 195000, 185000, 8.8, GENERATED_IMAGES.mangoCat],
    ['TL-DO-A', 'Thanh long ruột đỏ Loại A', 'Red Flesh Dragon Fruit A', 'Trái cây tươi', 'Ruột đỏ H14', 'Bình Thuận', 24000, 44000, 36000, 34000, 1.85, GENERATED_IMAGES.dragonFruit],
    ['TL-TR-A', 'Thanh long ruột trắng Loại A', 'White Flesh Dragon Fruit A', 'Trái cây tươi', 'Ruột trắng', 'Long An', 18000, 35000, 28000, 26000, 1.45, GENERATED_IMAGES.dragonFruit],
    ['TL-SAY', 'Thanh long đỏ sấy giòn', 'Crispy Dried Dragon Fruit', 'Nông sản sấy khô', 'Ruột đỏ', 'Bình Thuận', 180000, 280000, 240000, 228000, 10.5, GENERATED_IMAGES.dragonFruit],
    ['DUA-XIEM', 'Dừa tươi Xiêm xanh gọt trọc', 'Fresh Siamese Coconut', 'Trái cây tươi', 'Xiêm xanh', 'Bến Tre', 12000, 24000, 19000, 17500, 1.05],
    ['BUOI-DX', 'Bưởi da xanh Bến Tre Loại 1', 'Green Skin Pomelo', 'Trái cây tươi', 'Da xanh', 'Bến Tre', 36000, 62000, 52000, 48000, 2.4],
    ['CHUOI-NM', 'Chuối già Nam Mỹ xuất khẩu', 'Cavendish Banana Export', 'Trái cây tươi', 'Cavendish', 'Tây Ninh', 15000, 28000, 23000, 21500, 1.15],
    ['MIT-THAI', 'Mít Thái siêu sớm Loại 1', 'Thai Jackfruit Grade 1', 'Trái cây tươi', 'Siêu sớm', 'Tiền Giang', 22000, 42000, 34000, 32000, 1.6],
    ['CF-ROB', 'Cà phê nhân Robusta S18', 'Robusta Green Bean S18', 'Cây công nghiệp', 'Robusta', 'Đắk Lắk', 112000, 145000, 132000, 128000, 5.4],
    ['CF-ARA', 'Cà phê nhân Arabica Cầu Đất', 'Arabica Green Bean', 'Cây công nghiệp', 'Arabica', 'Lâm Đồng', 148000, 198000, 178000, 170000, 7.2],
    ['HT-DEN', 'Hồ tiêu đen ASTA xuất khẩu', 'Black Pepper ASTA', 'Gia vị xuất khẩu', 'Tiêu Vĩnh Linh', 'Gia Lai', 135000, 178000, 162000, 156000, 6.6],
    ['HD-W320', 'Hạt điều nhân trắng W320', 'Cashew Kernel W320', 'Hạt dinh dưỡng', 'W320', 'Bình Phước', 175000, 245000, 215000, 205000, 8.9],
    ['GAO-ST25', 'Gạo thơm ST25 Túi 5kg', 'ST25 Fragrant Rice', 'Lương thực', 'ST25', 'Sóc Trăng', 27000, 39000, 34000, 32000, 1.45],
    ['KL-MAT', 'Khoai lang mật Đà Lạt', 'Honey Sweet Potato', 'Rau củ quả', 'Khoai mật', 'Lâm Đồng', 19000, 34000, 28000, 26000, 1.25],
    ['KL-TIM', 'Khoai lang tím Nhật Bản', 'Japanese Purple Sweet Potato', 'Rau củ quả', 'Tím Nhật', 'Vĩnh Long', 17000, 31000, 25000, 23500, 1.15],
    ['RC-CTHAO', 'Cải thảo hữu cơ Đà Lạt', 'Organic Napa Cabbage', 'Rau củ quả', 'Hữu cơ', 'Lâm Đồng', 14000, 26000, 21000, 19500, 0.95],
    ['RC-CACHUA', 'Cà chua bi Nova VietGAP', 'Cherry Tomato VietGAP', 'Rau củ quả', 'Nova', 'Lâm Đồng', 25000, 45000, 37000, 35000, 1.7],
    ['CD-TIM', 'Chanh dây tím xuất khẩu', 'Purple Passion Fruit', 'Trái cây tươi', 'Đài Nông 1', 'Gia Lai', 26000, 46000, 38000, 36000, 1.9],
    ['BO-034', 'Bơ sáp 034 Bảo Lộc', '034 Avocado', 'Trái cây tươi', '034', 'Lâm Đồng', 34000, 62000, 50000, 47000, 2.3],
    ['CAM-SANH', 'Cam sành Vĩnh Long Loại 1', 'Vinh Long King Orange', 'Trái cây tươi', 'Cam sành', 'Vĩnh Long', 16000, 29000, 24000, 22500, 1.1],
    ['OT-XK', 'Ớt chỉ thiên cấp đông XK', 'Frozen Bird Eye Chili', 'Gia vị xuất khẩu', 'Chỉ thiên', 'Đồng Tháp', 42000, 72000, 60000, 57000, 2.6],
    ['CHANH-KH', 'Chanh không hạt Long An', 'Seedless Lime', 'Trái cây tươi', 'Chanh bông tím', 'Long An', 21000, 38000, 31000, 29000, 1.5],
    ['CACAO-LM', 'Hạt cacao lên men chuẩn UTZ', 'Fermented Cocoa Bean', 'Cây công nghiệp', 'Trinitario', 'Bến Tre', 118000, 162000, 145000, 138000, 6.1],
    ['MACCA-TN', 'Hạt mắc ca nứt vỏ Tây Nguyên', 'Cracked Macadamia Nut', 'Hạt dinh dưỡng', 'OC', 'Đắk Lắk', 185000, 275000, 238000, 225000, 9.8],
  ];

  const products: Product[] = productSeeds.map((p, idx) => {
    const isCold = p[3] === 'Trái cây tươi' || p[3] === 'Rau củ quả' || p[3] === 'Nông sản chế biến';
    return {
      id: `prd-${idx + 1}`,
      organizationId: org.id,
      sku: p[0],
      code: `SP-${String(idx + 1).padStart(3, '0')}`,
      nameVi: p[1],
      nameEn: p[2],
      category: p[3],
      variety: p[4],
      origin: p[5],
      grade: idx % 5 === 1 ? 'Loại B' : idx % 4 === 3 ? 'Xuất khẩu' : 'Loại A',
      baseUnit: 'kg',
      kgPerBox: p[3] === 'Nông sản sấy khô' ? 2 : p[3] === 'Cây công nghiệp' ? 50 : 10,
      packagingSpec:
        p[3] === 'Nông sản sấy khô'
          ? 'Thùng 2kg (10 túi x 200g)'
          : p[3] === 'Cây công nghiệp'
          ? 'Bao đay 50kg'
          : 'Thùng carton 10kg có lót xốp',
      shortDesc: `${p[1]} tuyển chọn từ vùng trồng ${p[5]}, kiểm soát dư lượng và truy xuất QR.`,
      description: `Sản phẩm ${p[1]} (${p[2]}) được thu mua trực tiếp từ hệ thống nhà vườn liên kết tại ${p[5]}, kiểm định QC tại kho và lưu trữ theo tiêu chuẩn bảo quản riêng.`,
      imageUrl: p[11],
      purchasePriceVnd: p[6],
      retailPriceVnd: p[7],
      wholesalePriceVnd: p[8],
      dealerPriceVnd: p[9],
      exportPriceUsd: p[10],
      minStockKg: 1200,
      fifoMode: p[3] === 'Trái cây tươi' || p[3] === 'Rau củ quả' ? 'FEFO' : 'FIFO',
      coldStorageMinTemp: p[0] === 'SR-DONG' || p[0] === 'OT-XK' ? -20 : isCold ? 8 : 18,
      coldStorageMaxTemp: p[0] === 'SR-DONG' || p[0] === 'OT-XK' ? -16 : isCold ? 14 : 25,
      coldStorageMinHumidity: isCold ? 80 : 55,
      coldStorageMaxHumidity: isCold ? 90 : 70,
      status: 'Đang kinh doanh',
    };
  });

  const priceList: PriceListEntry[] = products.map((p, idx) => ({
    id: `pl-${idx + 1}`,
    organizationId: org.id,
    productId: p.id,
    grade: p.grade,
    region: p.origin,
    effectiveDate: '2026-12-01',
    seasonName: 'Vụ Đông Xuân 2026-2027',
    minQtyKg: 100,
    unit: 'kg',
    currency: 'VND',
    purchasePrice: p.purchasePriceVnd,
    wholesalePrice: p.wholesalePriceVnd,
    retailPrice: p.retailPriceVnd,
    dealerPrice: p.dealerPriceVnd,
    exportPrice: p.exportPriceUsd,
    updatedBy: 'Võ Hoàng Minh',
    updatedAt: isoDaysAgo(10),
  }));

  const provinces = [
    { province: 'Tiền Giang', region: 'Đồng bằng sông Cửu Long', lat: 10.36, lng: 106.05 },
    { province: 'Bến Tre', region: 'Đồng bằng sông Cửu Long', lat: 10.24, lng: 106.38 },
    { province: 'Đồng Tháp', region: 'Đồng bằng sông Cửu Long', lat: 10.49, lng: 105.68 },
    { province: 'Vĩnh Long', region: 'Đồng bằng sông Cửu Long', lat: 10.25, lng: 105.97 },
    { province: 'Bình Thuận', region: 'Nam Trung Bộ', lat: 10.93, lng: 108.1 },
    { province: 'Long An', region: 'Đồng bằng sông Cửu Long', lat: 10.69, lng: 106.24 },
    { province: 'Đắk Lắk', region: 'Tây Nguyên', lat: 12.67, lng: 108.04 },
    { province: 'Lâm Đồng', region: 'Tây Nguyên', lat: 11.94, lng: 108.45 },
    { province: 'Gia Lai', region: 'Tây Nguyên', lat: 13.98, lng: 108.0 },
    { province: 'Bình Phước', region: 'Đông Nam Bộ', lat: 11.75, lng: 106.72 },
  ];

  // 30 Suppliers
  const supplierNames = [
    'HTX Sầu riêng Ngũ Hiệp',
    'Vườn Chú Sáu Cai Lậy',
    'HTX Xoài cát Hòa Lộc Mỹ Xương',
    'Trang trại Thanh long Hàm Thuận Nam',
    'HTX Dừa Xiêm Xanh Giồng Trôm',
    'Nhà vườn Bưởi Da Xanh Tân Phú',
    'HTX Cà phê Ea Ktur',
    'Vườn Sầu riêng Krông Pắc',
    'HTX Rau Sạch Đơn Dương',
    'Trang trại Chuối Tây Ninh',
    'HTX Hồ tiêu Chư Sê',
    'Cơ sở Hạt điều Bù Đăng',
    'HTX Gạo ST25 Mỹ Xuyên',
    'Vườn Khoai lang Bình Tân',
    'Trang trại Mít Thái Cái Bè',
    'HTX Cà phê Cầu Đất',
    'Nhà vườn Bơ 034 Bảo Lâm',
    'HTX Chanh dây Mang Yang',
    'Vườn Cam sành Trà Ôn',
    'HTX Chanh không hạt Bến Lức',
    'Vườn Cacao Châu Thành',
    'HTX Mắc ca Krông Năng',
    'Trang trại Ớt Thanh Bình',
    'Nhà vườn Mít Ba Tơ',
    'HTX Xoài Cao Lãnh 2',
    'Trang trại Thanh long Châu Thành',
    'Vườn Sầu riêng Chợ Lách',
    'HTX Rau VietGAP Lạc Dương',
    'Trang trại Dừa Hữu cơ Mỏ Cày',
    'HTX Nông nghiệp Xanh Củ Chi',
  ];

  const suppliers: Supplier[] = supplierNames.map((name, idx) => {
    const prov = provinces[idx % provinces.length];
    const groups: Supplier['group'][] = ['Hợp tác xã', 'Nhà vườn', 'Trang trại liên kết', 'Thương lái'];
    return {
      id: `sup-${idx + 1}`,
      organizationId: org.id,
      branchId: prov.region === 'Tây Nguyên' ? 'br-taynguyen' : 'br-mekong',
      code: `NCC-${String(idx + 1).padStart(3, '0')}`,
      name,
      group: groups[idx % groups.length],
      taxCode: idx % 2 === 0 ? `1201${String(100000 + idx * 321).slice(0, 6)}` : undefined,
      phone: `091${String(2000000 + idx * 7891).slice(0, 7)}`,
      email: `ncc${idx + 1}@nhavuon.demo`,
      address: `Ấp ${idx + 1}, ${prov.province}`,
      province: prov.province,
      productCategories: [products[idx % products.length].category],
      monthlyCapacityKg: 18000 + (idx % 6) * 7500,
      lastTradePriceVnd: products[idx % products.length].purchasePriceVnd,
      totalSuppliedKg: 12500 + idx * 1400,
      currentPayableVnd: 0, // computed/synced from POs below
      paymentTerms: idx % 2 === 0 ? 'Thanh toán 70% khi nhận hàng, 30% sau 15 ngày' : 'Thanh toán chuyển khoản sau QC',
      contractCode: `HDTM-2026-${String(idx + 1).padStart(3, '0')}`,
      notes: 'Đối tác cung ứng ổn định thuộc mạng lưới liên kết Demo.',
      status: 'Đang hợp tác',
      createdAt: isoDaysAgo(90 - idx),
    };
  });

  // 24 Growing Areas
  const growingAreas: GrowingArea[] = Array.from({ length: 24 }, (_, idx) => {
    const prov = provinces[idx % provinces.length];
    const sup = suppliers[idx % suppliers.length];
    const prd = products[idx % 16];
    const hasOfficialPuc = idx % 3 !== 2;
    const expected = 18000 + (idx % 7) * 6000;
    const harvested = idx % 4 === 0 ? Math.round(expected * 0.72) : Math.round(expected * 0.35);
    return {
      id: `ga-${idx + 1}`,
      organizationId: org.id,
      branchId: sup.branchId,
      internalCode: `VT-NB-${String(idx + 1).padStart(3, '0')}`,
      officialPucCode: hasOfficialPuc ? `VN-${prov.province.slice(0, 2).toUpperCase()}OR-${String(1045 + idx)}` : undefined,
      name: `Vùng trồng ${prd.variety} ${prov.province} #${idx + 1}`,
      farmerName: sup.name,
      supplierId: sup.id,
      phone: sup.phone,
      email: sup.email,
      address: sup.address,
      province: prov.province,
      region: prov.region,
      gpsLat: Number((prov.lat + (idx % 5) * 0.03).toFixed(4)),
      gpsLng: Number((prov.lng + (idx % 4) * 0.03).toFixed(4)),
      areaHa: Number((4.5 + (idx % 8) * 2.2).toFixed(1)),
      cropType: prd.nameVi.split(' Loại')[0],
      variety: prd.variety,
      seasonId: `sea-${(idx % 15) + 1}`,
      expectedYieldKg: expected,
      harvestedYieldKg: harvested,
      certificationInfo: idx % 2 === 0 ? 'VietGAP (Hồ sơ Demo đính kèm)' : 'Chưa gắn chứng nhận chính thức',
      certValidFrom: idx % 2 === 0 ? '2026-01-15' : undefined,
      certValidTo: idx % 2 === 0 ? '2027-06-30' : undefined,
      imageUrl: GENERATED_IMAGES.heroFarm,
      status: idx % 5 === 0 ? 'Đang thu hoạch' : idx % 5 === 1 ? 'Sắp thu hoạch' : 'Đang canh tác',
      notes: 'Mã vùng trồng nội bộ chỉ dùng quản trị; mã số vùng trồng chính thức chỉ cập nhật khi có giấy xác nhận cơ quan chức năng.',
      createdAt: isoDaysAgo(120 - idx),
      updatedAt: isoDaysAgo(idx % 15),
    };
  });

  // 15 Seasons
  const seasons: Season[] = Array.from({ length: 15 }, (_, idx) => {
    const ga = growingAreas[idx % growingAreas.length];
    return {
      id: `sea-${idx + 1}`,
      organizationId: org.id,
      code: `MV-2026-${String(idx + 1).padStart(2, '0')}`,
      growingAreaId: ga.id,
      name: `Vụ ${idx % 2 === 0 ? 'Đông Xuân' : 'Thu Đông'} ${ga.cropType} - Đợt ${idx + 1}`,
      cropType: ga.cropType,
      startDate: dateDaysOffset(-95 + idx * 3),
      expectedHarvestDate: dateDaysOffset(5 + idx * 4),
      actualHarvestDate: idx < 5 ? dateDaysOffset(-2 + idx) : undefined,
      areaHa: ga.areaHa,
      expectedYieldKg: ga.expectedYieldKg,
      actualYieldKg: idx < 5 ? Math.round(ga.expectedYieldKg * 0.92) : 0,
      picName: 'Trần Văn Bảy',
      status: idx < 4 ? 'Đang thu hoạch' : idx < 11 ? 'Đang thực hiện' : 'Lập kế hoạch',
      notes: 'Theo dõi sinh trưởng định kỳ mỗi tuần.',
    };
  });

  const cultivationLogs: CultivationLog[] = Array.from({ length: 16 }, (_, idx) => {
    const ga = growingAreas[idx % growingAreas.length];
    const sea = seasons[idx % seasons.length];
    const tasks = [
      'Kiểm tra độ ẩm đất và hệ thống tưới nhỏ giọt',
      'Bón phân hữu cơ vi sinh theo lịch kỹ thuật',
      'Tỉa cành tạo tán và kiểm tra sâu bệnh tự nhiên',
      'Đánh giá độ già trái chuẩn bị thu hoạch',
    ];
    return {
      id: `clog-${idx + 1}`,
      organizationId: org.id,
      date: dateDaysOffset(-18 + idx),
      taskTitle: tasks[idx % tasks.length],
      performer: idx % 2 === 0 ? 'Chú Sáu Riêng' : 'Kỹ sư Trần Văn Bảy',
      growingAreaId: ga.id,
      seasonId: sea.id,
      inputMaterial: idx % 2 === 0 ? 'Phân hữu cơ vi sinh Omina' : 'Nước tưới tuần hoàn',
      quantity: 45 + (idx % 4) * 15,
      unit: idx % 2 === 0 ? 'kg' : 'm3',
      result: 'Đạt yêu cầu sinh trưởng ổn định',
      notes: 'Ghi nhận nhật ký canh tác thực địa (không bao gồm chỉ định hóa chất chưa duyệt).',
    };
  });

  const harvestPlans: HarvestPlan[] = Array.from({ length: 12 }, (_, idx) => {
    const ga = growingAreas[idx % growingAreas.length];
    const sea = seasons[idx % seasons.length];
    return {
      id: `hp-${idx + 1}`,
      organizationId: org.id,
      growingAreaId: ga.id,
      seasonId: sea.id,
      plannedDate: dateDaysOffset(idx - 2),
      estimatedKg: 3500 + idx * 600,
      assignedTeam: idx % 2 === 0 ? 'Đội thu hoạch Tiền Giang 01' : 'Đội thu hoạch Tây Nguyên 02',
      status: idx < 3 ? 'Đã thu hoạch' : idx < 7 ? 'Đã xác nhận' : 'Chờ thu hoạch',
      notes: 'Chuẩn bị rổ nhựa và xe lạnh trung chuyển về kho.',
    };
  });

  // 50 Purchase Orders
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 50 }, (_, idx) => {
    const sup = suppliers[idx % suppliers.length];
    const ga = growingAreas[idx % growingAreas.length];
    const prd1 = products[idx % 20];
    const prd2 = products[(idx + 1) % 20];
    const gross1 = 900 + (idx % 6) * 250;
    const tare1 = 40 + (idx % 3) * 10;
    const item1Calc = calcPurchaseItem(gross1, tare1, prd1.purchasePriceVnd);
    const gross2 = 450 + (idx % 4) * 100;
    const tare2 = 20;
    const item2Calc = calcPurchaseItem(gross2, tare2, prd2.purchasePriceVnd);
    const items = [
      {
        id: `poi-${idx + 1}-1`,
        productId: prd1.id,
        grade: prd1.grade,
        ...item1Calc,
        unit: 'kg',
        notes: 'Hàng tuyển tại vườn',
      },
      {
        id: `poi-${idx + 1}-2`,
        productId: prd2.id,
        grade: prd2.grade,
        ...item2Calc,
        unit: 'kg',
        notes: 'Phân loại tại bãi cân',
      },
    ];
    const deduction = idx % 5 === 0 ? 500000 : 0;
    const paidRatio = idx < 35 ? 1 : idx < 43 ? 0.6 : 0;
    const rawTotal = items.reduce((s, x) => s + x.lineTotalVnd, 0) - deduction;
    const paid = Math.round(rawTotal * paidRatio);
    const totals = calcPurchaseTotals(items, deduction, paid);
    const status: PurchaseOrder['status'] =
      idx < 36
        ? 'Hoàn tất'
        : idx < 42
        ? 'Đã tiếp nhận hàng'
        : idx < 46
        ? 'Chờ kiểm tra chất lượng'
        : idx < 48
        ? 'Chờ duyệt'
        : 'Nháp';
    const dStr = dateDaysOffset(-49 + idx).replace(/-/g, '');
    return {
      id: `po-${idx + 1}`,
      organizationId: org.id,
      branchId: sup.branchId,
      code: `PM-${dStr}-${String(idx + 1).padStart(4, '0')}`,
      dateTime: isoDaysAgo(49 - idx),
      supplierId: sup.id,
      growingAreaId: ga.id,
      warehouseId: idx % 3 === 0 ? 'wh-cold' : 'wh-raw',
      picName: 'Lê Thị Hồng Nhung',
      seasonId: ga.seasonId,
      paymentMethod: idx % 3 === 0 ? 'Công nợ 15 ngày' : 'Chuyển khoản',
      items,
      ...totals,
      status,
      inventoryPosted: status === 'Hoàn tất' || status === 'Đã tiếp nhận hàng',
      notes: `Thu mua đợt ${idx + 1} từ ${sup.name}`,
      createdAt: isoDaysAgo(49 - idx),
      updatedAt: isoDaysAgo(49 - idx),
    };
  });

  // Sync supplier payable totals from POs
  suppliers.forEach((sup) => {
    sup.currentPayableVnd = purchaseOrders
      .filter((po) => po.supplierId === sup.id && po.status !== 'Đã hủy')
      .reduce((s, po) => s + po.debtAmountVnd, 0);
  });

  // 100 Inventory Lots (linked cleanly to POs, suppliers, growing areas, products)
  const inventoryLots: InventoryLot[] = Array.from({ length: 100 }, (_, idx) => {
    const po = purchaseOrders[idx % 42]; // only from received/completed POs
    const prd = products[idx % products.length];
    const wh = warehouses[idx % 4]; // avoid putting all in quarantine
    const qcStatus: QcLotStatus =
      idx < 78
        ? 'Đạt'
        : idx < 88
        ? 'Chờ kiểm tra'
        : idx < 95
        ? 'Đang kiểm tra'
        : 'Không đạt';
    const finalWarehouseId = qcStatus === 'Không đạt' ? 'wh-qc' : wh.id;
    const onHandKg = 800 + (idx % 12) * 320;
    const quarantinedKg = qcStatus === 'Không đạt' ? onHandKg : 0;
    const receivedDaysAgo = (idx % 35) + 1;
    return {
      id: `lot-${idx + 1}`,
      organizationId: org.id,
      lotCode: `LOT-2027-${String(idx + 1).padStart(4, '0')}`,
      traceCode: `NASANI-TRACE-2027-${String(idx + 1).padStart(6, '0')}`,
      productId: prd.id,
      warehouseId: finalWarehouseId,
      rackLocation: `Kệ ${String.fromCharCode(65 + (idx % 6))}-${String((idx % 12) + 1).padStart(2, '0')}`,
      palletCode: `PLT-${String(idx + 1).padStart(4, '0')}`,
      supplierId: po.supplierId,
      growingAreaId: po.growingAreaId,
      purchaseOrderId: po.id,
      parentLotIds: [],
      receivedDate: dateDaysOffset(-receivedDaysAgo),
      productionDate: idx % 3 === 0 ? dateDaysOffset(-receivedDaysAgo + 1) : undefined,
      packagingDate: idx % 2 === 0 ? dateDaysOffset(-receivedDaysAgo + 1) : undefined,
      expiryDate: dateDaysOffset(prd.fifoMode === 'FEFO' ? 14 - (idx % 10) : 180),
      onHandKg,
      reservedKg: 0, // updated when Sales Orders reserve stock
      quarantinedKg,
      unitCostVnd: Math.round(prd.purchasePriceVnd * 1.07),
      qcStatus,
      createdAt: isoDaysAgo(receivedDaysAgo),
      updatedAt: isoDaysAgo(receivedDaysAgo),
    };
  });

  // 20 QC Inspections
  const qualityInspections: QualityInspection[] = Array.from({ length: 20 }, (_, idx) => {
    const lot = inventoryLots[70 + idx]; // includes Đạt, Chờ kiểm tra, Đang kiểm tra, Không đạt
    const prd = products.find((p) => p.id === lot.productId)!;
    return {
      id: `qc-${idx + 1}`,
      organizationId: org.id,
      code: `QC-2027-${String(idx + 1).padStart(4, '0')}`,
      lotId: lot.id,
      productId: prd.id,
      purchaseOrderId: lot.purchaseOrderId,
      inspectorName: 'Ngô Thị Thu Thảo',
      inspectedAt: isoDaysAgo(idx % 14),
      weightSampleKg: 25,
      sizeGrade: prd.grade,
      colorScore: lot.qcStatus === 'Không đạt' ? '6.5/10 (Chưa đồng đều)' : '9.2/10 (Chuẩn màu)',
      brixOrRipeness: prd.category === 'Trái cây tươi' ? 'Brix 14.5% - Độ chín 80%' : 'Độ ẩm 11.2%',
      moisturePct: prd.category === 'Cây công nghiệp' ? 11.5 : 78,
      defectRatePct: lot.qcStatus === 'Không đạt' ? 18.5 : 2.1,
      spoilageRatePct: lot.qcStatus === 'Không đạt' ? 7.2 : 0.4,
      labNote: 'Kiểm tra cảm quan và mẫu ngẫu nhiên theo quy trình nội bộ.',
      result: lot.qcStatus,
      targetWarehouseId: lot.warehouseId,
      approvedBy: lot.qcStatus === 'Đạt' ? 'Ngô Thị Thu Thảo' : undefined,
      notes: lot.qcStatus === 'Không đạt' ? 'Khóa phân bổ xuất kho thường, chuyển kho cách ly.' : 'Đủ điều kiện lưu kho/xuất bán.',
    };
  });

  // 15 Production Orders
  const productionOrders: ProductionOrder[] = Array.from({ length: 15 }, (_, idx) => {
    const inputLot = inventoryLots[idx];
    const outPrd = products[(idx + 3) % products.length];
    const inputKg = 1000 + (idx % 4) * 250;
    const outputKg = Math.round(inputKg * 0.88);
    const byproductKg = Math.round(inputKg * 0.07);
    const calc = calcProductionYield(inputKg, outputKg, byproductKg);
    return {
      id: `prod-${idx + 1}`,
      organizationId: org.id,
      branchId: 'br-mekong',
      code: `LSX-2027-${String(idx + 1).padStart(4, '0')}`,
      date: dateDaysOffset(-20 + idx),
      facility: 'Nhà máy sơ chế Long An',
      lineName: `Dây chuyền ${idx % 2 === 0 ? 'Sơ chế Rửa - Cấp đông' : 'Phân loại & Sấy'}`,
      shift: idx % 2 === 0 ? 'Ca sáng' : 'Ca chiều',
      picName: 'Bùi Đức Thắng',
      inputLots: [{ lotId: inputLot.id, usedKg: inputKg }],
      additivesKg: 0,
      totalInputKg: inputKg,
      outputProductId: outPrd.id,
      outputWarehouseId: 'wh-proc',
      outputKg,
      byproductKg,
      ...calc,
      processingCostVnd: 350000 + idx * 45000,
      createdLotId: inventoryLots[20 + idx].id,
      status: idx < 12 ? 'Hoàn thành' : 'Đang sơ chế',
      notes: 'Liên kết truy xuất 1-1 từ lô nguyên liệu sang thành phẩm.',
    };
  });

  // Link lineage on created lots
  productionOrders.forEach((po) => {
    if (po.createdLotId) {
      const targetLot = inventoryLots.find((l) => l.id === po.createdLotId);
      if (targetLot) {
        targetLot.productionOrderId = po.id;
        targetLot.parentLotIds = po.inputLots.map((x) => x.lotId);
      }
    }
  });

  // 20 Packaging Orders
  const packagingOrders: PackagingOrder[] = Array.from({ length: 20 }, (_, idx) => {
    const lot = inventoryLots[idx];
    const prd = products.find((p) => p.id === lot.productId)!;
    const netPerUnit = prd.kgPerBox;
    const cartons = 40 + (idx % 6) * 15;
    return {
      id: `pkg-${idx + 1}`,
      organizationId: org.id,
      code: `DG-2027-${String(idx + 1).padStart(4, '0')}`,
      lotId: lot.id,
      productId: prd.id,
      specName: prd.packagingSpec,
      packagingType: 'Carton 5 lớp + Tem QR truy xuất',
      netWeightPerUnitKg: netPerUnit,
      tareWeightPerUnitKg: 0.6,
      unitCount: cartons,
      cartonCount: cartons,
      palletCount: Math.max(1, Math.ceil(cartons / 40)),
      totalNetKg: cartons * netPerUnit,
      packagingDate: dateDaysOffset(-15 + (idx % 15)),
      operatorName: 'Bùi Đức Thắng',
      targetMarket: idx % 3 === 0 ? 'Xuất khẩu Trung Quốc / Nhật Bản' : 'Siêu thị & Đại lý Nội địa',
      packagingCostVnd: cartons * 12000,
      status: idx < 16 ? 'Đã đóng gói' : 'Chờ đóng gói',
    };
  });

  // 80 Customers
  const customerGroups: Customer['group'][] = [
    'Đại lý',
    'Siêu thị',
    'Nhà phân phối',
    'Nhà nhập khẩu',
    'Khách hàng mua sỉ',
    'Nhà hàng',
    'Đối tác quốc tế',
    'Nhà máy',
    'Khách hàng lẻ',
  ];
  const customerBaseNames = [
    'Siêu thị Nông Sản Xanh Mekong',
    'Chuỗi Cửa hàng Thực phẩm Sạch An Tâm',
    'Công ty TNHH Xuất nhập khẩu Phương Đông',
    'Đại lý Trái cây Nhiệt đới Thủ Đức',
    'Nhà phân phối FreshMart Miền Nam',
    'Tập đoàn Thực phẩm Á Châu (Singapore)',
    'Hệ thống Bếp Việt Organic',
    'Công ty Chế biến Nước ép Hoa Quả Việt',
    'Kobe Agri Trading Co., Ltd (Nhật Bản)',
    'Chuỗi Siêu thị Metro Fresh Hà Nội',
  ];

  const customers: Customer[] = Array.from({ length: 80 }, (_, idx) => {
    const grp = customerGroups[idx % customerGroups.length];
    const isIntl = grp === 'Nhà nhập khẩu' || grp === 'Đối tác quốc tế';
    return {
      id: `cus-${idx + 1}`,
      organizationId: org.id,
      code: `KH-${String(idx + 1).padStart(3, '0')}`,
      name: `${customerBaseNames[idx % customerBaseNames.length]} #${Math.floor(idx / 10) + 1}`,
      companyName: `${customerBaseNames[idx % customerBaseNames.length]} - CN ${idx + 1}`,
      group: grp,
      contactPerson: `Anh/Chị ${['Minh', 'Hương', 'Tuấn', 'Thảo', 'Long', 'Mai', 'Khanh', 'Ngọc'][idx % 8]}`,
      phone: `093${String(1000000 + idx * 4321).slice(0, 7)}`,
      email: `khachhang${idx + 1}@partner.demo`,
      address: isIntl ? 'Singapore / Tokyo Logistics Hub' : `Quận ${(idx % 10) + 1}, TP. Hồ Chí Minh`,
      country: isIntl ? (idx % 2 === 0 ? 'Nhật Bản' : 'Singapore') : 'Việt Nam',
      productNeeds: [products[idx % 10].nameVi],
      expectedVolumeKg: 3000 + (idx % 8) * 1500,
      leadSource: ['Website', 'Direct B2B', 'Hội chợ', 'Giới thiệu'][idx % 4],
      salesPic: 'Phan Thanh Trúc',
      currentReceivableVnd: 0,
      createdAt: isoDaysAgo(100 - idx),
    };
  });

  // 18 CRM Leads
  const crmStages: CrmStage[] = [
    'Khách hàng mới',
    'Đang liên hệ',
    'Đã tư vấn',
    'Đã gửi báo giá',
    'Đang đàm phán',
    'Thành công',
    'Không thành công',
  ];
  const crmLeads: CrmLead[] = Array.from({ length: 18 }, (_, idx) => ({
    id: `lead-${idx + 1}`,
    organizationId: org.id,
    code: `LEAD-2027-${String(idx + 1).padStart(3, '0')}`,
    name: `Đối tác thu mua ${['Sài Gòn Fresh', 'Tokyo Fruits', 'Hà Nội Xanh', 'Đà Nẵng Mart', 'Bangkok Tropics', 'Seoul Agro'][idx % 6]} ${idx + 1}`,
    companyName: `Công ty Đối tác ${idx + 1}`,
    phone: `0977${String(110000 + idx * 1234).slice(0, 6)}`,
    email: `lead${idx + 1}@buyer.demo`,
    productInterest: products[idx % 12].nameVi,
    estimatedVolumeKg: 2500 + (idx % 5) * 1000,
    unit: 'kg',
    targetMarket: idx % 3 === 0 ? 'Xuất khẩu' : 'Nội địa B2B',
    deliveryAddress: 'Cảng Cát Lái / TP. HCM',
    qualityRequirement: 'Hàng Loại A, có mã truy xuất QR',
    source: (['Website', 'Hội chợ', 'Giới thiệu', 'Direct B2B', 'Facebook/Zalo'] as CrmLead['source'][])[idx % 5],
    stage: crmStages[idx % crmStages.length],
    assignedTo: 'Phan Thanh Trúc',
    nextFollowUpDate: dateDaysOffset((idx % 7) + 1),
    notes: 'Quan tâm nguồn hàng ổn định theo mùa vụ.',
    createdAt: isoDaysAgo(20 - (idx % 18)),
  }));

  // 40 Quotations
  const quotations: Quotation[] = Array.from({ length: 40 }, (_, idx) => {
    const cus = customers[idx % customers.length];
    const prd = products[idx % products.length];
    const qty = 500 + (idx % 6) * 200;
    const price = cus.group === 'Đại lý' ? prd.dealerPriceVnd : prd.wholesalePriceVnd;
    const lineTotal = qty * price;
    const isConverted = idx < 25;
    return {
      id: `qt-${idx + 1}`,
      organizationId: org.id,
      code: `BG-2027-${String(idx + 1).padStart(4, '0')}`,
      customerId: cus.id,
      channel: cus.group === 'Đối tác quốc tế' || cus.group === 'Nhà nhập khẩu' ? 'Xuất khẩu' : 'B2B',
      createdDate: dateDaysOffset(-35 + idx),
      validUntil: dateDaysOffset(15 + (idx % 10)),
      items: [
        {
          id: `qti-${idx + 1}`,
          productId: prd.id,
          quantityKg: qty,
          unit: 'kg',
          unitPriceVnd: price,
          discountPct: 0,
          lineTotalVnd: lineTotal,
        },
      ],
      totalVnd: lineTotal,
      paymentTerms: 'Thanh toán 50% cọc, 50% khi giao hàng',
      deliveryTerms: 'Giao tại kho bên mua / Cảng Cát Lái',
      status: isConverted ? 'Chuyển thành đơn hàng' : idx < 32 ? 'Đã gửi' : idx < 36 ? 'Khách chấp thuận' : 'Đang thương lượng',
      convertedOrderId: isConverted ? `so-${idx + 1}` : undefined,
      notes: 'Báo giá theo bảng giá hiệu lực tháng 12/2026.',
    };
  });

  // 50 Sales Orders (strictly referencing QC-passed lots!)
  const passedLots = inventoryLots.filter((l) => l.qcStatus === 'Đạt');
  const salesOrders: SalesOrder[] = Array.from({ length: 50 }, (_, idx) => {
    const cus = customers[idx % customers.length];
    const lot = passedLots[idx % passedLots.length];
    const prd = products.find((p) => p.id === lot.productId)!;
    const qty = Math.min(350 + (idx % 5) * 80, Math.floor(lot.onHandKg * 0.4));
    const unitPrice = cus.group === 'Đại lý' ? prd.dealerPriceVnd : prd.wholesalePriceVnd;
    const lineTotal = qty * unitPrice;
    const shipping = 450000 + (idx % 3) * 200000;
    const grandTotal = lineTotal + shipping;
    const status: SalesOrder['status'] =
      idx < 34
        ? 'Hoàn tất'
        : idx < 40
        ? 'Đang vận chuyển'
        : idx < 45
        ? 'Đóng gói'
        : idx < 48
        ? 'Đã xác nhận'
        : 'Đơn mới';
    const stockReserved = status === 'Đang vận chuyển' || status === 'Đóng gói' || status === 'Đã xác nhận';
    const goodsIssued = status === 'Hoàn tất' || status === 'Đang vận chuyển';
    const paid =
      status === 'Hoàn tất'
        ? idx % 7 === 0
          ? Math.round(grandTotal * 0.5)
          : grandTotal
        : idx % 3 === 0
        ? Math.round(grandTotal * 0.3)
        : 0;

    if (stockReserved && !goodsIssued) {
      lot.reservedKg = Math.min(lot.onHandKg, lot.reservedKg + qty);
    }

    return {
      id: `so-${idx + 1}`,
      organizationId: org.id,
      branchId: idx % 4 === 0 ? 'br-mekong' : 'br-hcm',
      code: `DH-2027-${String(idx + 1).padStart(4, '0')}`,
      customerId: cus.id,
      quotationId: idx < 25 ? `qt-${idx + 1}` : undefined,
      warehouseId: lot.warehouseId,
      channel: cus.group === 'Nhà nhập khẩu' || cus.group === 'Đối tác quốc tế' ? 'Xuất khẩu' : 'B2B',
      orderDate: dateDaysOffset(-32 + Math.floor(idx * 0.65)),
      items: [
        {
          id: `soi-${idx + 1}`,
          productId: prd.id,
          lotId: lot.id,
          quantityKg: qty,
          unit: 'kg',
          unitPriceVnd: unitPrice,
          discountPct: 0,
          lineTotalVnd: lineTotal,
        },
      ],
      subtotalVnd: lineTotal,
      taxVnd: 0,
      shippingFeeVnd: shipping,
      grandTotalVnd: grandTotal,
      paidAmountVnd: paid,
      debtAmountVnd: Math.max(0, grandTotal - paid),
      status,
      stockReserved,
      goodsIssued,
      notes: `Đơn hàng giao cho ${cus.name}`,
    };
  });

  // Sync customer receivables
  customers.forEach((cus) => {
    cus.currentReceivableVnd = salesOrders
      .filter((so) => so.customerId === cus.id && so.status !== 'Đã hủy')
      .reduce((s, so) => s + so.debtAmountVnd, 0);
  });

  // Inventory Movements ledger
  const inventoryMovements: InventoryMovement[] = [
    ...purchaseOrders
      .filter((po) => po.inventoryPosted)
      .slice(0, 20)
      .map((po, i) => ({
        id: `mov-in-${i + 1}`,
        organizationId: org.id,
        docCode: `PNK-${String(i + 1).padStart(4, '0')}`,
        type: 'Nhập kho thu mua' as const,
        lotId: inventoryLots[i].id,
        productId: inventoryLots[i].productId,
        warehouseId: po.warehouseId,
        quantityDeltaKg: po.items.reduce((s, it) => s + it.netKg, 0),
        balanceAfterKg: inventoryLots[i].onHandKg,
        referenceDocId: po.id,
        performedBy: 'Huỳnh Quốc Bảo',
        createdAt: po.createdAt,
        notes: `Nhập kho từ phiếu thu mua ${po.code}`,
      })),
    ...salesOrders
      .filter((so) => so.goodsIssued)
      .slice(0, 20)
      .map((so, i) => {
        const lotId = so.items[0].lotId!;
        const lot = inventoryLots.find((l) => l.id === lotId)!;
        return {
          id: `mov-out-${i + 1}`,
          organizationId: org.id,
          docCode: `PXK-${String(i + 1).padStart(4, '0')}`,
          type: 'Xuất kho bán hàng' as const,
          lotId,
          productId: so.items[0].productId,
          warehouseId: so.warehouseId,
          quantityDeltaKg: -so.items[0].quantityKg,
          balanceAfterKg: lot.onHandKg,
          referenceDocId: so.id,
          performedBy: 'Đặng Văn Hải',
          createdAt: isoDaysAgo(20 - i),
          notes: `Xuất kho giao đơn hàng ${so.code}`,
        };
      }),
  ];

  // Vehicles, Drivers & 15 Shipments
  const vehicles: Vehicle[] = [
    { id: 'veh-1', code: 'XE-01', plateNumber: '51D-882.45', type: 'Xe tải lạnh 10T', capacityKg: 10000, status: 'Đang chạy' },
    { id: 'veh-2', code: 'XE-02', plateNumber: '63C-145.90', type: 'Xe tải lạnh 5T', capacityKg: 5000, status: 'Sẵn sàng' },
    { id: 'veh-3', code: 'XE-03', plateNumber: '51C-990.12', type: 'Xe container lạnh 40ft', capacityKg: 26000, status: 'Đang chạy' },
    { id: 'veh-4', code: 'XE-04', plateNumber: '66C-056.78', type: 'Xe tải thường 3.5T', capacityKg: 3500, status: 'Sẵn sàng' },
  ];

  const drivers: Driver[] = [
    { id: 'drv-1', name: 'Nguyễn Văn Hùng', phone: '0909 111 222', licenseClass: 'FC', status: 'Đang giao hàng' },
    { id: 'drv-2', name: 'Trần Minh Tâm', phone: '0909 333 444', licenseClass: 'C', status: 'Sẵn sàng' },
    { id: 'drv-3', name: 'Lê Quốc Việt', phone: '0909 555 666', licenseClass: 'FC', status: 'Đang giao hàng' },
    { id: 'drv-4', name: 'Phạm Văn An', phone: '0909 777 888', licenseClass: 'C', status: 'Sẵn sàng' },
  ];

  const shipments: Shipment[] = Array.from({ length: 15 }, (_, idx) => {
    const so = salesOrders[idx + 25];
    const lot = inventoryLots.find((l) => l.id === so.items[0].lotId)!;
    const cus = customers.find((c) => c.id === so.customerId)!;
    const st: Shipment['status'] =
      idx < 7 ? 'Hoàn tất' : idx < 11 ? 'Đang vận chuyển' : idx < 13 ? 'Đã điều xe' : 'Chờ điều phối';
    return {
      id: `shp-${idx + 1}`,
      organizationId: org.id,
      code: `VC-2027-${String(idx + 1).padStart(4, '0')}`,
      salesOrderId: so.id,
      lotCodes: [lot.lotCode],
      vehicleId: vehicles[idx % vehicles.length].id,
      driverId: drivers[idx % drivers.length].id,
      pickupLocation: 'Kho Lạnh Bình Dương / Cát Lái',
      deliveryLocation: cus.address,
      plannedAt: isoDaysAgo(7 - (idx % 7)),
      actualDeliveredAt: st === 'Hoàn tất' ? isoDaysAgo(6 - (idx % 6)) : undefined,
      weightKg: so.items[0].quantityKg,
      cartonCount: Math.ceil(so.items[0].quantityKg / 10),
      shippingCostVnd: so.shippingFeeVnd,
      storageCondition: 'Bảo quản lạnh 10–13°C',
      simulatedGpsLabel:
        st === 'Đang vận chuyển'
          ? 'Trạng thái mô phỏng Demo: Đang di chuyển qua QL1A - Long An (Chưa kết nối GPS thực)'
          : 'Dữ liệu điều phối Demo nội bộ',
      status: st,
      notes: 'Kiểm tra nhiệt độ thùng xe trước khi giao.',
    };
  });

  // 10 Export Contracts
  const exportContracts: ExportContract[] = Array.from({ length: 10 }, (_, idx) => {
    const cus = customers.filter((c) => c.country !== 'Việt Nam')[idx % 5] || customers[idx];
    const prd = products[idx % 12];
    const qty = 12000 + idx * 1500;
    const valueUsd = Number((qty * prd.exportPriceUsd).toFixed(2));
    const markets = ['Trung Quốc', 'Nhật Bản', 'Singapore', 'Hàn Quốc', 'EU - Hà Lan'];
    const dest = markets[idx % markets.length];
    return {
      id: `exp-${idx + 1}`,
      organizationId: org.id,
      code: `XK-2027-${String(idx + 1).padStart(4, '0')}`,
      customerId: cus.id,
      destinationCountry: dest,
      productId: prd.id,
      quantityKg: qty,
      packagingSpec: `${prd.packagingSpec} · Pallet ISPM-15`,
      exportPriceUsdPerKg: prd.exportPriceUsd,
      exchangeRateVnd: 25400,
      totalValueUsd: valueUsd,
      incoterms: idx % 2 === 0 ? 'CIF' : 'FOB',
      paymentMethod: idx % 2 === 0 ? 'L/C' : 'T/T 30/70',
      containerNo: `MSKU${String(4021900 + idx * 137)}`,
      carrier: idx % 2 === 0 ? 'Maersk Line' : 'ONE Line',
      portOfLoading: 'Cảng Cát Lái (VNSGN)',
      portOfDischarge: dest === 'Nhật Bản' ? 'Cảng Kobe (JPUKB)' : dest === 'Singapore' ? 'PSA Singapore' : 'Cảng Thâm Quyến',
      etd: dateDaysOffset(idx - 3),
      eta: dateDaysOffset(idx + 8),
      documents: [
        { name: 'Commercial Invoice', requiredForMarket: true, status: 'Đã kiểm tra' },
        { name: 'Packing List', requiredForMarket: true, status: 'Đã kiểm tra' },
        { name: 'Hợp đồng ngoại thương', requiredForMarket: true, status: 'Đã kiểm tra' },
        { name: 'Bill of Lading (Vận đơn)', requiredForMarket: true, status: idx < 5 ? 'Đã kiểm tra' : 'Đang chuẩn bị' },
        { name: 'Chứng thư Kiểm dịch thực vật (Phyto)', requiredForMarket: prd.category === 'Trái cây tươi', status: idx < 4 ? 'Đã kiểm tra' : 'Chưa có' },
        { name: 'Chứng nhận xuất xứ (C/O Form D/E/VJ)', requiredForMarket: dest !== 'Singapore', status: idx < 6 ? 'Đã kiểm tra' : 'Đang chuẩn bị' },
      ],
      status: idx < 3 ? 'Đã thông quan' : idx < 6 ? 'Đang vận tải biển' : 'Đang chuẩn bị hồ sơ',
    };
  });

  // 25 Payment Transactions
  const payments: PaymentTransaction[] = [
    ...salesOrders.slice(0, 15).map((so, idx) => {
      const cus = customers.find((c) => c.id === so.customerId)!;
      return {
        id: `pay-in-${idx + 1}`,
        organizationId: org.id,
        code: `PT-2027-${String(idx + 1).padStart(4, '0')}`,
        date: dateDaysOffset(-20 + idx),
        direction: 'Thu' as const,
        partyType: 'Khách hàng' as const,
        partyId: cus.id,
        partyName: cus.name,
        referenceDocId: so.id,
        referenceDocCode: so.code,
        amountVnd: so.paidAmountVnd || so.grandTotalVnd,
        method: 'Chuyển khoản' as const,
        category: 'Thu tiền bán hàng' as const,
        notes: `Thu tiền đơn hàng ${so.code}`,
      };
    }),
    ...purchaseOrders.slice(0, 10).map((po, idx) => {
      const sup = suppliers.find((s) => s.id === po.supplierId)!;
      return {
        id: `pay-out-${idx + 1}`,
        organizationId: org.id,
        code: `PC-2027-${String(idx + 1).padStart(4, '0')}`,
        date: dateDaysOffset(-18 + idx),
        direction: 'Chi' as const,
        partyType: 'Nhà cung cấp' as const,
        partyId: sup.id,
        partyName: sup.name,
        referenceDocId: po.id,
        referenceDocCode: po.code,
        amountVnd: po.paidAmountVnd || po.payableTotalVnd,
        method: 'Chuyển khoản' as const,
        category: 'Chi thu mua nông sản' as const,
        notes: `Thanh toán thu mua phiếu ${po.code}`,
      };
    }),
  ];

  // Lot Costing records (including exact Section 23 example as first record)
  const lotCosts: LotCostRecord[] = [
    {
      id: 'lc-demo-ref',
      lotId: inventoryLots[0].id,
      purchaseCostVnd: 15000000,
      inboundFreightVnd: 500000,
      processingCostVnd: 350000,
      packagingCostVnd: 300000,
      directLaborVnd: 0,
      otherAllocatedVnd: 0,
      finishedKg: 950,
      soldKg: 600,
      avgSalePriceVnd: 22000,
    },
    ...inventoryLots.slice(1, 10).map((lot, idx) => {
      const prd = products.find((p) => p.id === lot.productId)!;
      const finishedKg = Math.round(lot.onHandKg * 0.92);
      const soldKg = Math.round(finishedKg * 0.65);
      return {
        id: `lc-${idx + 2}`,
        lotId: lot.id,
        purchaseCostVnd: finishedKg * prd.purchasePriceVnd,
        inboundFreightVnd: 850000,
        processingCostVnd: 620000,
        packagingCostVnd: 480000,
        directLaborVnd: 450000,
        otherAllocatedVnd: 200000,
        finishedKg,
        soldKg,
        avgSalePriceVnd: prd.wholesalePriceVnd,
      };
    }),
  ];

  const stockCounts: StockCountRecord[] = [
    {
      id: 'sc-1',
      code: 'KK-2027-0001',
      warehouseId: 'wh-cold',
      lotId: inventoryLots[2].id,
      systemKg: inventoryLots[2].onHandKg,
      actualKg: inventoryLots[2].onHandKg - 15,
      varianceKg: -15,
      countedBy: 'Huỳnh Quốc Bảo',
      countedAt: isoDaysAgo(2),
      notes: 'Hao hụt tự nhiên độ ẩm khi lưu kho lạnh.',
    },
  ];

  const automationRules: AutomationRule[] = [
    {
      id: 'rule-low-stock',
      name: 'Cảnh báo tồn kho dưới ngưỡng tối thiểu',
      conditionText: 'IF tồn khả dụng sản phẩm < ngưỡng tối thiểu',
      actionText: 'THEN tạo thông báo đề xuất thu mua cho Bộ phận Thu mua',
      enabled: true,
      lastTriggeredAt: isoDaysAgo(0),
      triggerCount: 3,
    },
    {
      id: 'rule-qc-block',
      name: 'Khóa xuất kho lô không đạt QC',
      conditionText: 'IF kết quả kiểm định lô = Không đạt hoặc Cách ly',
      actionText: 'THEN khóa phân bổ xuất kho thường & chuyển trạng thái cách ly',
      enabled: true,
      lastTriggeredAt: isoDaysAgo(0),
      triggerCount: 5,
    },
    {
      id: 'rule-debt-due',
      name: 'Nhắc công nợ đến hạn / quá hạn',
      conditionText: 'IF đơn hàng / phiếu thu mua còn công nợ > 0',
      actionText: 'THEN tạo nhiệm vụ nhắc thanh toán cho Kế toán & Kinh doanh',
      enabled: true,
      lastTriggeredAt: isoDaysAgo(1),
      triggerCount: 8,
    },
    {
      id: 'rule-web-lead',
      name: 'Thông báo Lead mới từ Website',
      conditionText: 'IF khách gửi Form báo giá từ Website công khai',
      actionText: 'THEN tạo Lead CRM & gửi thông báo cho Nhân viên kinh doanh',
      enabled: true,
      lastTriggeredAt: isoDaysAgo(1),
      triggerCount: 4,
    },
    {
      id: 'rule-harvest-soon',
      name: 'Nhắc lịch thu hoạch sắp tới',
      conditionText: 'IF kế hoạch thu hoạch trong vòng 3 ngày tới',
      actionText: 'THEN tạo nhắc việc cho Quản lý vùng trồng & Thu mua',
      enabled: true,
      lastTriggeredAt: isoDaysAgo(0),
      triggerCount: 2,
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'noti-1',
      title: 'Cảnh báo 5 lô hàng không đạt QC đang cách ly',
      message: 'Các lô LOT-2027-0096 đến LOT-2027-0100 đã bị khóa xuất kho thường theo quy tắc QC.',
      severity: 'warning',
      module: 'quality',
      createdAt: isoDaysAgo(0),
      read: false,
    },
    {
      id: 'noti-2',
      title: 'Kế hoạch thu hoạch Sầu riêng Ri6 sắp đến hạn',
      message: 'Vùng trồng Cai Lậy dự kiến thu hoạch 4.200 kg trong 48 giờ tới.',
      severity: 'info',
      module: 'farms',
      createdAt: isoDaysAgo(0),
      read: false,
    },
    {
      id: 'noti-3',
      title: 'Đơn hàng xuất khẩu XK-2027-0004 cần hoàn tất Phyto',
      message: 'Chứng thư kiểm dịch thực vật đang chờ kiểm tra trước ETD.',
      severity: 'warning',
      module: 'export',
      createdAt: isoDaysAgo(1),
      read: false,
    },
  ];

  const tasks: AppTask[] = [
    {
      id: 'tsk-1',
      title: 'Kiểm định QC cho 10 lô hàng đang chờ tại Kho Nguyên liệu',
      module: 'quality',
      assignedTo: 'Ngô Thị Thu Thảo',
      dueDate: dateDaysOffset(1),
      priority: 'Cao',
      status: 'Đang làm',
      sourceRule: 'Quy trình QC đầu vào',
    },
    {
      id: 'tsk-2',
      title: 'Đối soát công nợ khách hàng các đơn hoàn tất tuần trước',
      module: 'finance',
      assignedTo: 'Đoàn Thị Mai Anh',
      dueDate: dateDaysOffset(2),
      priority: 'Cao',
      status: 'Chờ xử lý',
      sourceRule: 'Nhắc công nợ định kỳ',
    },
    {
      id: 'tsk-3',
      title: 'Điều phối xe lạnh cho đơn hàng DH-2027-0041',
      module: 'logistics',
      assignedTo: 'Lý Văn Cường',
      dueDate: dateDaysOffset(1),
      priority: 'Trung bình',
      status: 'Chờ xử lý',
    },
    {
      id: 'tsk-4',
      title: 'Liên hệ báo giá Lead Website Sài Gòn Fresh',
      module: 'crm',
      assignedTo: 'Phan Thanh Trúc',
      dueDate: dateDaysOffset(0),
      priority: 'Cao',
      status: 'Chờ xử lý',
      sourceRule: 'Lead Website mới',
    },
  ];

  const auditLogs: AuditLogEntry[] = [
    {
      id: 'aud-1',
      timestamp: isoDaysAgo(0),
      actor: 'Nguyễn Minh Tuấn',
      role: 'Super Admin',
      action: 'Khởi tạo dữ liệu Demo',
      entity: 'Hệ thống',
      detail: 'Khởi tạo bộ dữ liệu liên kết NASANI AGRICULTURE DEMO COMPANY.',
    },
  ];

  return {
    organization: org,
    branches,
    users,
    activeUserId: users[0].id,
    activeBranchId: 'all',
    activeWarehouseId: 'all',
    activeDemoModel: 'all',
    growingAreas,
    seasons,
    cultivationLogs,
    harvestPlans,
    suppliers,
    products,
    priceList,
    purchaseOrders,
    warehouses,
    inventoryLots,
    inventoryMovements,
    stockCounts,
    qualityInspections,
    productionOrders,
    packagingOrders,
    customers,
    crmLeads,
    quotations,
    salesOrders,
    vehicles,
    drivers,
    shipments,
    exportContracts,
    payments,
    lotCosts,
    notifications,
    tasks,
    automationRules,
    auditLogs,
  };
}
