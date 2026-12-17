# NASANI SMART AGRICULTURE ERP 2027

**Hệ thống Quản trị Nông sản Thông minh NASANI 2027**  
Slogan: *KẾT NỐI NÔNG NGHIỆP – TỐI ƯU QUẢN TRỊ – PHÁT TRIỂN BỀN VỮNG*  
Phát triển giải pháp công nghệ bởi **NASANI**.

---

## 1. Giới thiệu Tổng quan

NASANI SMART AGRICULTURE ERP 2027 là nền tảng quản trị doanh nghiệp nông nghiệp tích hợp liên hoàn:
**ERP + CRM + WMS + SCM + QR Traceability + Agri AI + Connected Public Website + Mobile Farmer Portal + Customer/Dealer Portal**.

Phục vụ toàn diện 10 nhóm đối tượng trong chuỗi cung ứng nông sản:
Doanh nghiệp thu mua, Hợp tác xã, Nhà vườn/Vùng nguyên liệu, Nhà máy sơ chế, Nhà máy chế biến, Doanh nghiệp đóng gói, Kho lạnh, Nhà phân phối/Đại lý, Công ty xuất khẩu và Chuỗi cửa hàng nông sản sạch.

---

## 2. Hướng dẫn Cài đặt & Chạy Dự án

```bash
# 1. Cài đặt thư viện
npm install

# 2. Chạy môi trường phát triển (Express + Vite SPA trên cổng 3000)
npm run dev

# 3. Kiểm tra biên dịch & Build Production
npm run build
npm start
```

### Cấu hình biến môi trường (`.env`)
- `GEMINI_API_KEY`: Khóa API Gemini chạy **phía server** (`server.ts` -> `/api/ai/chat`). Tuyệt đối không đặt khóa API trong mã nguồn Frontend.
  - Nếu chưa cấu hình `GEMINI_API_KEY`, trợ lý **NASANI Agri AI** sẽ tự động chạy ở chế độ **`AI SIMULATION – DỮ LIỆU DEMO`**, trả lời chính xác dựa trên dữ liệu đang lưu trong trình duyệt.
- `PORT`: Cổng chạy server (mặc định `3000`).

---

## 3. Phân biệt DEMO MODE vs PRODUCTION MODE

| Tiêu chí | DEMO MODE (Hiện tại) | PRODUCTION MODE (Triển khai thực tế) |
|---|---|---|
| Lưu trữ dữ liệu | `localStorage` (`nasani_erp_2027_v1`), giữ nguyên khi tải lại trang | PostgreSQL / Supabase / Firebase Firestore tập trung |
| Sao lưu / Khôi phục | Xuất JSON, Nhập JSON, Khôi phục mẫu có hộp thoại xác nhận | Backup tự động hàng ngày trên Cloud |
| Đăng nhập & Phân quyền | Mô phỏng chuyển 15 vai trò Demo để kiểm thử RBAC | Xác thực JWT/OAuth và kiểm soát RBAC phía server |
| Agri AI | Gọi `/api/ai/chat` (Gemini nếu có Key, Simulation Demo nếu chưa có) | Gemini Interactions API phía server theo phân quyền doanh nghiệp |
| Cảm biến kho lạnh & GPS | Dữ liệu mô phỏng (gắn nhãn rõ Demo) | Tích hợp Gateway MQTT/HTTP IoT & thiết bị GPS thực tế |

---

## 4. Kiến trúc Thư mục Dự án

```text
├── server.ts                          # Express server + proxy /api/ai/chat (@google/genai)
├── src/
│   ├── types/erp.ts                   # Toàn bộ TypeScript schema cho 30+ thực thể ERP
│   ├── utils/
│   │   ├── formulas.ts                # Công thức cân tịnh, tồn khả dụng, hao hụt, giá vốn, định dạng VNĐ
│   │   └── exportUtils.ts             # Xuất CSV (UTF-8 BOM), Excel (.xlsx), Sao lưu JSON
│   ├── data/demoSeed.ts               # Bộ dữ liệu mẫu liên kết xuyên suốt 24 vùng trồng, 100 lô, 50 PO, 50 SO
│   ├── context/ErpContext.tsx         # Repository trung tâm + LocalStorage + Rule kiểm soát nghiệp vụ
│   ├── components/                    # UI Kit (Modal, Drawer, DataTable, StatusLabel), Charts SVG, QR Widget
│   ├── layouts/ErpLayout.tsx          # Sidebar 9 nhóm chức năng, Header lọc chi nhánh/kho, Footer
│   └── modules/
│       ├── dashboard/                 # Dashboard Tổng quan, Trung tâm điều hành, Công việc & Cảnh báo
│       ├── farms/                     # Vùng trồng, Mùa vụ, Nhật ký canh tác, Kế hoạch thu hoạch
│       ├── procurement/               # Nhà cung cấp, Phiếu thu mua, Trạm cân, Bảng giá, Hợp đồng
│       ├── inventory/                 # Kho đa điểm, Nhập/Xuất/Chuyển kho, Kiểm kê, Kho lạnh IoT Demo, Lô FEFO
│       ├── quality/                   # Kiểm định QC & Kho cách ly
│       ├── production/                # Lệnh sơ chế đa lô, Hao hụt, Phân loại & Đóng gói tem QR
│       ├── traceability/              # Truy xuất QR 2 chiều, Camera Scan, Public-safe & Recall flag
│       ├── sales/                     # Sản phẩm, Báo giá (1-1), Đơn hàng (đặt giữ chỗ/xuất kho), Khách hàng
│       ├── crm/                       # Pipeline Kanban 7 giai đoạn & Marketing Lead
│       ├── logistics/                 # Điều phối giao hàng, Phương tiện, Tài xế
│       ├── export/                    # Hợp đồng xuất khẩu, Chứng từ theo thị trường, Container ETD/ETA
│       ├── finance/                   # Thu chi, Công nợ AR/AP, Giá vốn theo lô (tính trên kg đã bán)
│       ├── reports/                   # Trung tâm 18 báo cáo xuất Excel/CSV/In
│       ├── portals/                   # Cổng Nhà vườn Mobile & Cổng Khách hàng/Đại lý
│       ├── website/                   # Website Công khai kết nối trực tiếp Lead CRM & Tra cứu QR
│       ├── ai/                        # NASANI Agri AI Assistant, AI Analytics & Automation Center
│       └── settings/                  # Nhân sự, Ma trận RBAC, Audit Logs, Cấu hình Brand, Solution Center
```

---

## 5. Các Nghiệp vụ & Quy tắc Kiểm soát Đã Hoàn Thiện

1. **Thu mua & Trạm cân**: Trọng lượng tịnh `netKg = grossKg - tareKg` (`tareKg <= grossKg`, không âm), tính khấu trừ & công nợ/trả thừa, chống nhập kho 2 lần trên cùng 1 phiếu.
2. **Kho & Kiểm định QC**: Mọi biến động qua sổ cái `inventory_movements`; tự động khóa xuất kho lô có QC chưa `Đạt`, bị cách ly hoặc bị thu hồi; chuyển kho nội bộ ghi 2 bút toán nguyên tử không làm sai tổng tồn; kiểm kê tạo phiếu điều chỉnh minh bạch.
3. **Sản xuất & Truy xuất QR**: Lệnh sơ chế hỗ trợ nhiều lô đầu vào + phụ gia, tính tỷ lệ thu hồi/hao hụt và giữ nguyên `parentLotIds`; tạo mã QR quét được, tải ảnh PNG, in nhãn và quét bằng Camera (`BarcodeDetector`).
4. **Kinh doanh & Giá vốn**: Chuyển đổi Báo giá -> Đơn hàng 1-1 có khóa trùng; xác nhận đơn giữ chỗ tồn (`reservedKg`), hủy đơn nhả giữ chỗ, xuất kho trừ tồn thật; tính giá vốn hàng bán chỉ theo sản lượng đã bán (`soldKg * unitCostPerKg`).
5. **Tương tác Cổng & Website**: Khách gửi form báo giá trên Website tạo ngay Lead trong CRM; tra cứu mã QR trên Website mở dữ liệu truy xuất an toàn (ẩn giá thu mua và công nợ nội bộ).
6. **White-label & 7 Kịch bản Demo**: Đổi tên công ty, slogan, màu sắc và kịch bản ngành hàng trực tiếp trong **NASANI Solution Center**.

---

## 6. Giới hạn Minh bạch (Integrations Chưa Cấu hình Thực)

- **Database Server (Supabase/PostgreSQL/Firebase)**: Chưa kết nối máy chủ thực; ứng dụng sử dụng lớp `ErpContext` lưu cục bộ trong trình duyệt để sẵn sàng thay thế bằng API/Repository thực.
- **Thiết bị phần cứng IoT & GPS**: Số liệu nhiệt độ/độ ẩm kho lạnh và vị trí GPS xe tải hiển thị nhãn **Demo/Mô phỏng**.
- **Hóa đơn điện tử & Chứng nhận bên thứ 3**: Hệ thống quản lý tài chính vận hành nội bộ và không tự động cấp chứng nhận VSATTP, VietGAP hay mã số vùng trồng chính thức của cơ quan nhà nước.
