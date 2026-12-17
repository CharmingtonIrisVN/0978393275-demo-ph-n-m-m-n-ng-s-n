export type Language = 'vi' | 'en';
export type ThemeMode = 'light' | 'dark';

export type RoleKey =
  | 'super_admin'
  | 'owner'
  | 'director'
  | 'farm_manager'
  | 'procurement_staff'
  | 'warehouse_manager'
  | 'warehouse_staff'
  | 'qc_staff'
  | 'production_staff'
  | 'sales_staff'
  | 'accountant'
  | 'export_staff'
  | 'logistics_staff'
  | 'farmer'
  | 'customer_dealer';

export type PermissionKey =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'approve'
  | 'export'
  | 'view_cost'
  | 'view_profit'
  | 'view_debt'
  | 'manage_users'
  | 'manage_settings';

export type DemoBusinessModel =
  | 'all'
  | 'procurement'
  | 'cooperative'
  | 'processing'
  | 'cold_storage'
  | 'distributor'
  | 'exporter'
  | 'retail_chain';

export interface Organization {
  id: string;
  code: string;
  name: string;
  slogan: string;
  taxCode: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  primaryColor: string;
  goldColor: string;
  logoText: string;
  logoUrl?: string;
  currency: string;
  timezone: string;
}

export interface Branch {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  province: string;
  managerName: string;
  phone: string;
}

export interface UserAccount {
  id: string;
  organizationId: string;
  branchId: string;
  fullName: string;
  email: string;
  phone: string;
  role: RoleKey;
  roleLabel: string;
  department: string;
  status: 'Hoạt động' | 'Tạm khóa';
  linkedSupplierId?: string;
  linkedCustomerId?: string;
  avatarUrl?: string;
}

export interface GrowingArea {
  id: string;
  organizationId: string;
  branchId: string;
  internalCode: string;
  officialPucCode?: string;
  name: string;
  farmerName: string;
  supplierId: string;
  phone: string;
  email: string;
  address: string;
  province: string;
  region: string;
  gpsLat: number;
  gpsLng: number;
  areaHa: number;
  cropType: string;
  variety: string;
  seasonId: string;
  expectedYieldKg: number;
  harvestedYieldKg: number;
  certificationInfo: string;
  certValidFrom?: string;
  certValidTo?: string;
  imageUrl?: string;
  status: 'Đang canh tác' | 'Sắp thu hoạch' | 'Đang thu hoạch' | 'Tạm ngừng' | 'Lưu trữ';
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Season {
  id: string;
  organizationId: string;
  code: string;
  growingAreaId: string;
  name: string;
  cropType: string;
  startDate: string;
  expectedHarvestDate: string;
  actualHarvestDate?: string;
  areaHa: number;
  expectedYieldKg: number;
  actualYieldKg: number;
  picName: string;
  status: 'Lập kế hoạch' | 'Đang thực hiện' | 'Đang thu hoạch' | 'Hoàn thành';
  notes: string;
}

export interface CultivationLog {
  id: string;
  organizationId: string;
  date: string;
  taskTitle: string;
  performer: string;
  growingAreaId: string;
  seasonId: string;
  inputMaterial: string;
  quantity: number;
  unit: string;
  result: string;
  notes: string;
  photoLabel?: string;
}

export interface HarvestPlan {
  id: string;
  organizationId: string;
  growingAreaId: string;
  seasonId: string;
  plannedDate: string;
  estimatedKg: number;
  assignedTeam: string;
  status: 'Chờ thu hoạch' | 'Đã xác nhận' | 'Đã thu hoạch';
  notes: string;
}

export interface Supplier {
  id: string;
  organizationId: string;
  branchId: string;
  code: string;
  name: string;
  group: 'Nhà vườn' | 'Hợp tác xã' | 'Thương lái' | 'Trang trại liên kết';
  taxCode?: string;
  phone: string;
  email: string;
  address: string;
  province: string;
  productCategories: string[];
  monthlyCapacityKg: number;
  lastTradePriceVnd: number;
  totalSuppliedKg: number;
  currentPayableVnd: number;
  paymentTerms: string;
  contractCode?: string;
  notes: string;
  status: 'Đang hợp tác' | 'Tạm ngưng';
  createdAt: string;
}

export interface Product {
  id: string;
  organizationId: string;
  sku: string;
  code: string;
  nameVi: string;
  nameEn: string;
  category: string;
  variety: string;
  origin: string;
  grade: 'Loại A' | 'Loại B' | 'Loại C' | 'Xuất khẩu' | 'Sơ chế';
  baseUnit: 'kg' | 'tấn' | 'thùng' | 'hộp' | 'túi';
  kgPerBox: number;
  packagingSpec: string;
  shortDesc: string;
  description: string;
  imageUrl?: string;
  purchasePriceVnd: number;
  retailPriceVnd: number;
  wholesalePriceVnd: number;
  dealerPriceVnd: number;
  exportPriceUsd: number;
  minStockKg: number;
  fifoMode: 'FIFO' | 'FEFO';
  coldStorageMinTemp: number;
  coldStorageMaxTemp: number;
  coldStorageMinHumidity: number;
  coldStorageMaxHumidity: number;
  status: 'Đang kinh doanh' | 'Ngừng kinh doanh';
}

export interface PriceListEntry {
  id: string;
  organizationId: string;
  productId: string;
  grade: string;
  region: string;
  effectiveDate: string;
  seasonName: string;
  minQtyKg: number;
  unit: string;
  currency: 'VND' | 'USD';
  purchasePrice: number;
  wholesalePrice: number;
  retailPrice: number;
  dealerPrice: number;
  exportPrice: number;
  updatedBy: string;
  updatedAt: string;
}

export interface PurchaseItem {
  id: string;
  productId: string;
  grade: string;
  grossKg: number;
  tareKg: number;
  netKg: number;
  unit: string;
  unitPriceVnd: number;
  lineTotalVnd: number;
  notes: string;
}

export type PurchaseStatus =
  | 'Nháp'
  | 'Chờ duyệt'
  | 'Đã xác nhận'
  | 'Chờ kiểm tra chất lượng'
  | 'Đã tiếp nhận hàng'
  | 'Hoàn tất'
  | 'Đã hủy';

export interface PurchaseOrder {
  id: string;
  organizationId: string;
  branchId: string;
  code: string;
  dateTime: string;
  supplierId: string;
  growingAreaId: string;
  warehouseId: string;
  picName: string;
  seasonId: string;
  paymentMethod: 'Tiền mặt' | 'Chuyển khoản' | 'Công nợ 15 ngày' | 'Công nợ 30 ngày';
  items: PurchaseItem[];
  subtotalVnd: number;
  deductionVnd: number;
  payableTotalVnd: number;
  paidAmountVnd: number;
  debtAmountVnd: number;
  overpaymentVnd: number;
  status: PurchaseStatus;
  inventoryPosted: boolean;
  qcInspectionId?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type WarehouseType =
  | 'Kho nguyên liệu'
  | 'Kho sơ chế'
  | 'Kho thành phẩm'
  | 'Kho lạnh'
  | 'Kho cách ly'
  | 'Kho hàng lỗi'
  | 'Kho chờ xuất';

export interface Warehouse {
  id: string;
  organizationId: string;
  branchId: string;
  code: string;
  name: string;
  type: WarehouseType;
  address: string;
  region: string;
  capacityKg: number;
  sensorDevice?: string;
  currentTempC?: number;
  currentHumidityPct?: number;
  lastSensorAt?: string;
}

export type QcLotStatus =
  | 'Chờ kiểm tra'
  | 'Đang kiểm tra'
  | 'Chờ kết quả'
  | 'Đạt'
  | 'Không đạt'
  | 'Chờ phân loại lại'
  | 'Cách ly'
  | 'Đã xử lý'
  | 'Đã hủy';

export interface InventoryLot {
  id: string;
  organizationId: string;
  lotCode: string;
  traceCode: string;
  productId: string;
  warehouseId: string;
  rackLocation: string;
  palletCode: string;
  supplierId: string;
  growingAreaId: string;
  purchaseOrderId?: string;
  productionOrderId?: string;
  parentLotIds: string[];
  receivedDate: string;
  productionDate?: string;
  packagingDate?: string;
  expiryDate?: string;
  onHandKg: number;
  reservedKg: number;
  quarantinedKg: number;
  unitCostVnd: number;
  qcStatus: QcLotStatus;
  recalled?: boolean;
  recallReason?: string;
  createdAt: string;
  updatedAt: string;
}

export type MovementType =
  | 'Nhập kho thu mua'
  | 'Nhập kho thành phẩm'
  | 'Xuất kho bán hàng'
  | 'Xuất kho sản xuất'
  | 'Chuyển kho xuất'
  | 'Chuyển kho nhập'
  | 'Điều chỉnh kiểm kê'
  | 'Hao hụt / Hủy hàng';

export interface InventoryMovement {
  id: string;
  organizationId: string;
  docCode: string;
  type: MovementType;
  lotId: string;
  productId: string;
  warehouseId: string;
  targetWarehouseId?: string;
  quantityDeltaKg: number;
  balanceAfterKg: number;
  referenceDocId: string;
  performedBy: string;
  createdAt: string;
  notes: string;
}

export interface QualityInspection {
  id: string;
  organizationId: string;
  code: string;
  lotId: string;
  productId: string;
  purchaseOrderId?: string;
  inspectorName: string;
  inspectedAt: string;
  weightSampleKg: number;
  sizeGrade: string;
  colorScore: string;
  brixOrRipeness: string;
  moisturePct: number;
  defectRatePct: number;
  spoilageRatePct: number;
  labNote: string;
  result: QcLotStatus;
  targetWarehouseId: string;
  approvedBy?: string;
  notes: string;
}

export interface ProductionOrder {
  id: string;
  organizationId: string;
  branchId: string;
  code: string;
  date: string;
  facility: string;
  lineName: string;
  shift: 'Ca sáng' | 'Ca chiều' | 'Ca đêm';
  picName: string;
  inputLots: { lotId: string; usedKg: number }[];
  additivesKg: number;
  totalInputKg: number;
  outputProductId: string;
  outputWarehouseId: string;
  outputKg: number;
  byproductKg: number;
  lossKg: number;
  lossRatePct: number;
  yieldPct: number;
  processingCostVnd: number;
  createdLotId?: string;
  status: 'Nháp' | 'Đang sơ chế' | 'Hoàn thành';
  notes: string;
}

export interface PackagingOrder {
  id: string;
  organizationId: string;
  code: string;
  lotId: string;
  productId: string;
  specName: string;
  packagingType: string;
  netWeightPerUnitKg: number;
  tareWeightPerUnitKg: number;
  unitCount: number;
  cartonCount: number;
  palletCount: number;
  totalNetKg: number;
  packagingDate: string;
  operatorName: string;
  targetMarket: string;
  packagingCostVnd: number;
  status: 'Chờ đóng gói' | 'Đã đóng gói';
}

export interface TraceabilityEvent {
  id: string;
  step: 'Vùng trồng' | 'Thu hoạch' | 'Thu mua' | 'Kiểm định' | 'Sơ chế' | 'Đóng gói' | 'Phân phối';
  timestamp: string;
  location: string;
  actor: string;
  detail: string;
  publicVisible: boolean;
}

export interface Customer {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  companyName: string;
  group:
    | 'Khách hàng lẻ'
    | 'Khách hàng mua sỉ'
    | 'Đại lý'
    | 'Siêu thị'
    | 'Nhà hàng'
    | 'Nhà máy'
    | 'Nhà phân phối'
    | 'Nhà nhập khẩu'
    | 'Đối tác quốc tế';
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  country: string;
  productNeeds: string[];
  expectedVolumeKg: number;
  leadSource: string;
  salesPic: string;
  currentReceivableVnd: number;
  createdAt: string;
}

export type CrmStage =
  | 'Khách hàng mới'
  | 'Đang liên hệ'
  | 'Đã tư vấn'
  | 'Đã gửi báo giá'
  | 'Đang đàm phán'
  | 'Thành công'
  | 'Không thành công';

export interface CrmLead {
  id: string;
  organizationId: string;
  code: string;
  name: string;
  companyName: string;
  phone: string;
  email: string;
  productInterest: string;
  estimatedVolumeKg: number;
  unit: string;
  targetMarket: string;
  deliveryAddress: string;
  qualityRequirement: string;
  source: 'Website' | 'Hội chợ' | 'Giới thiệu' | 'Direct B2B' | 'Facebook/Zalo';
  stage: CrmStage;
  assignedTo: string;
  nextFollowUpDate: string;
  notes: string;
  createdAt: string;
}

export interface OrderItemLine {
  id: string;
  productId: string;
  lotId?: string;
  quantityKg: number;
  unit: string;
  unitPriceVnd: number;
  discountPct: number;
  lineTotalVnd: number;
}

export type QuotationStatus =
  | 'Nháp'
  | 'Đã gửi'
  | 'Đang thương lượng'
  | 'Khách chấp thuận'
  | 'Chuyển thành đơn hàng'
  | 'Hết hiệu lực';

export interface Quotation {
  id: string;
  organizationId: string;
  code: string;
  customerId: string;
  channel: 'B2C' | 'B2B' | 'Đại lý' | 'Nhà phân phối' | 'Xuất khẩu';
  createdDate: string;
  validUntil: string;
  items: OrderItemLine[];
  totalVnd: number;
  paymentTerms: string;
  deliveryTerms: string;
  status: QuotationStatus;
  convertedOrderId?: string;
  notes: string;
}

export type SalesOrderStatus =
  | 'Đơn mới'
  | 'Đã xác nhận'
  | 'Đang chuẩn bị'
  | 'Đóng gói'
  | 'Chờ giao hàng'
  | 'Đang vận chuyển'
  | 'Đã giao'
  | 'Hoàn tất'
  | 'Đã hủy';

export interface SalesOrder {
  id: string;
  organizationId: string;
  branchId: string;
  code: string;
  customerId: string;
  quotationId?: string;
  warehouseId: string;
  channel: 'B2C' | 'B2B' | 'Đại lý' | 'Nhà phân phối' | 'Xuất khẩu';
  orderDate: string;
  items: OrderItemLine[];
  subtotalVnd: number;
  taxVnd: number;
  shippingFeeVnd: number;
  grandTotalVnd: number;
  paidAmountVnd: number;
  debtAmountVnd: number;
  status: SalesOrderStatus;
  stockReserved: boolean;
  goodsIssued: boolean;
  notes: string;
}

export interface Vehicle {
  id: string;
  code: string;
  plateNumber: string;
  type: 'Xe tải lạnh 5T' | 'Xe tải lạnh 10T' | 'Xe container lạnh 40ft' | 'Xe tải thường 3.5T';
  capacityKg: number;
  status: 'Sẵn sàng' | 'Đang chạy' | 'Bảo trì';
}

export interface Driver {
  id: string;
  name: string;
  phone: string;
  licenseClass: string;
  status: 'Sẵn sàng' | 'Đang giao hàng';
}

export type ShipmentStatus =
  | 'Chờ điều phối'
  | 'Đã điều xe'
  | 'Đã lấy hàng'
  | 'Đang vận chuyển'
  | 'Đã giao'
  | 'Phát sinh sự cố'
  | 'Hoàn tất';

export interface Shipment {
  id: string;
  organizationId: string;
  code: string;
  salesOrderId: string;
  lotCodes: string[];
  vehicleId: string;
  driverId: string;
  pickupLocation: string;
  deliveryLocation: string;
  plannedAt: string;
  actualDeliveredAt?: string;
  weightKg: number;
  cartonCount: number;
  shippingCostVnd: number;
  storageCondition: string;
  simulatedGpsLabel: string;
  status: ShipmentStatus;
  notes: string;
}

export interface ExportDocumentItem {
  name: string;
  requiredForMarket: boolean;
  status: 'Chưa có' | 'Đang chuẩn bị' | 'Đã kiểm tra';
}

export interface ExportContract {
  id: string;
  organizationId: string;
  code: string;
  customerId: string;
  destinationCountry: string;
  productId: string;
  quantityKg: number;
  packagingSpec: string;
  exportPriceUsdPerKg: number;
  exchangeRateVnd: number;
  totalValueUsd: number;
  incoterms: 'FOB' | 'CIF' | 'CFR' | 'EXW' | 'DDP';
  paymentMethod: 'L/C' | 'T/T 30/70' | 'D/P';
  containerNo: string;
  carrier: string;
  portOfLoading: string;
  portOfDischarge: string;
  etd: string;
  eta: string;
  documents: ExportDocumentItem[];
  status: 'Đang chuẩn bị hồ sơ' | 'Đã đóng container' | 'Đang vận tải biển' | 'Đã thông quan' | 'Hoàn tất';
}

export interface PaymentTransaction {
  id: string;
  organizationId: string;
  code: string;
  date: string;
  direction: 'Thu' | 'Chi';
  partyType: 'Khách hàng' | 'Nhà cung cấp' | 'Chi phí vận hành';
  partyId?: string;
  partyName: string;
  referenceDocId?: string;
  referenceDocCode?: string;
  amountVnd: number;
  method: 'Chuyển khoản' | 'Tiền mặt' | 'L/C - Ngân hàng';
  category:
    | 'Thu tiền bán hàng'
    | 'Chi thu mua nông sản'
    | 'Chi phí vận chuyển'
    | 'Chi phí sơ chế'
    | 'Chi phí đóng gói'
    | 'Chi phí lưu kho'
    | 'Chi phí nhân công & khác';
  notes: string;
}

export interface LotCostRecord {
  id: string;
  lotId: string;
  purchaseCostVnd: number;
  inboundFreightVnd: number;
  processingCostVnd: number;
  packagingCostVnd: number;
  directLaborVnd: number;
  otherAllocatedVnd: number;
  finishedKg: number;
  soldKg: number;
  avgSalePriceVnd: number;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  module: string;
  createdAt: string;
  read: boolean;
}

export interface AppTask {
  id: string;
  title: string;
  module: string;
  assignedTo: string;
  dueDate: string;
  priority: 'Cao' | 'Trung bình' | 'Thấp';
  status: 'Chờ xử lý' | 'Đang làm' | 'Hoàn thành';
  sourceRule?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  conditionText: string;
  actionText: string;
  enabled: boolean;
  lastTriggeredAt?: string;
  triggerCount: number;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  entity: string;
  detail: string;
}

export interface StockCountRecord {
  id: string;
  code: string;
  warehouseId: string;
  lotId: string;
  systemKg: number;
  actualKg: number;
  varianceKg: number;
  countedBy: string;
  countedAt: string;
  notes: string;
}

export interface ErpState {
  organization: Organization;
  branches: Branch[];
  users: UserAccount[];
  activeUserId: string;
  activeBranchId: string;
  activeWarehouseId: string;
  activeDemoModel: DemoBusinessModel;
  growingAreas: GrowingArea[];
  seasons: Season[];
  cultivationLogs: CultivationLog[];
  harvestPlans: HarvestPlan[];
  suppliers: Supplier[];
  products: Product[];
  priceList: PriceListEntry[];
  purchaseOrders: PurchaseOrder[];
  warehouses: Warehouse[];
  inventoryLots: InventoryLot[];
  inventoryMovements: InventoryMovement[];
  stockCounts: StockCountRecord[];
  qualityInspections: QualityInspection[];
  productionOrders: ProductionOrder[];
  packagingOrders: PackagingOrder[];
  customers: Customer[];
  crmLeads: CrmLead[];
  quotations: Quotation[];
  salesOrders: SalesOrder[];
  vehicles: Vehicle[];
  drivers: Driver[];
  shipments: Shipment[];
  exportContracts: ExportContract[];
  payments: PaymentTransaction[];
  lotCosts: LotCostRecord[];
  notifications: AppNotification[];
  tasks: AppTask[];
  automationRules: AutomationRule[];
  auditLogs: AuditLogEntry[];
}
