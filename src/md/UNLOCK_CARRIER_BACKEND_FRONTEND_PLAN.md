# Kế Hoạch Triển Khai Chức Năng Unlock Carriers (Backend & Frontend)

## 1. Mục tiêu

Kết nối hoàn chỉnh chức năng **Unlock Carriers** (Mở khóa khay gá phôi / Jig / Pallet) giữa **Backend (Spring Boot)** và **Frontend (React)**, thay thế hoàn toàn dữ liệu giả lập (`INITIAL_LOCKED_CARRIERS`, `INITIAL_UNLOCK_HISTORY`) bằng dữ liệu thực từ database (`carriers`, `carrier_inspection_logs`).

---

## 2. Hiện trạng hệ thống

- **Backend**:
  - Đã có Entity `Carrier`, `CarrierInspectionLog` và `CarrierController` (`/api/carriers`) với các endpoint cơ bản:
    - `GET /api/carriers/realtime`
    - `GET /api/carriers/{carrierCode}/inspections`
    - `POST /api/carriers/{carrierCode}/inspect`
    - `POST /api/carriers/{carrierCode}/lock`
    - `POST /api/carriers/{carrierCode}/unlock`
  - Chưa có endpoint lấy lịch sử mở khóa gần đây toàn hệ thống (`RecentUnlockHistoryTable`), chưa có endpoint mở khóa theo Line và mở khóa hàng loạt (Batch).
- **Frontend**:
  - Đã có giao diện hoàn chỉnh tại `src/features/config/carrier/components/unlock_carrier/`:
    - `UnlockCarrierPage.jsx`
    - `UnlockGeneralInfoCard.jsx` (thông tin chung: `employeeId`, `inspectionType`, `resetCycleCount`, `result`, `note`)
    - `UnlockCarrierTabsNav.jsx` (3 chế độ: `single` - Quét 1 khay, `line` - Mở khóa theo Line, `batch` - Mở khóa hàng loạt)
    - `RecentUnlockHistoryTable.jsx` (bảng lịch sử mở khóa gần đây)
  - Hook `useUnlockCarrier.js` hiện đang dùng mock data từ `unlockCarrierMockData.js`.

---

## 3. Kế hoạch triển khai Backend

### 3.1. Repository & DTO

- **Repository (`CarrierInspectionLogRepository.java`, `CarrierRepository.java`)**:
  - Thêm `findTop50ByOrderByCreatedDateDesc()` (hoặc dùng `Pageable`) trong `CarrierInspectionLogRepository` để lấy danh sách lịch sử kiểm tra / mở khóa mới nhất.
  - Thêm `findByLineNameAndStatusIgnoreCase(String lineName, String status)` trong `CarrierRepository` để lấy danh sách khay đang `LOCKED` theo chuyền.
- **DTO (`com.example.EnterpriseProject.payload.dto.carrier`)**:
  - `CarrierUnlockRequest`: `employeeId`, `inspectionType`, `resetCycleCount`, `result`, `note`, `lineName`, `productName`, `carrierCodes` (dùng chung hoặc tách cho Single / Line / Batch).
  - `CarrierUnlockResultDto`: `unlockedCount`, `failedCodes`, `unlockedCarriers`, `logs`.

### 3.2. Service & Controller (`CarrierService`, `CarrierServiceImpl`, `CarrierController`)

Mở rộng `CarrierController` (`/api/carriers`):

1. `GET /api/carriers/unlock/history`:
   - Trả về danh sách lịch sử mở khóa / kiểm tra gần đây (mặc định 50 bản ghi mới nhất) để hiển thị trên `RecentUnlockHistoryTable`.
2. `POST /api/carriers/{carrierCode}/unlock`:
   - Cập nhật trạng thái khay từ `LOCKED` sang `ACTIVE` (hoặc `AVAILABLE`), reset `currentCycle` về `0` nếu `resetCycleCount = true`, đồng thời lưu bản ghi vào `carrier_inspection_logs`.
3. `POST /api/carriers/unlock/line`:
   - Mở khóa tất cả các khay đang `LOCKED` thuộc `lineName` (và tùy chọn `productName`), cập nhật trạng thái + reset cycle (nếu chọn) + ghi log cho từng khay.
4. `POST /api/carriers/unlock/batch`:
   - Nhận danh sách `carrierCodes`, thực hiện mở khóa hàng loạt và trả về báo cáo số khay thành công / mã không hợp lệ.

---

## 4. Kế hoạch triển khai Frontend

### 4.1. Service API (`src/features/config/carrier/services/unlockCarrierApi.js`)

Tạo các hàm gọi API qua `api` (`src/api/api.js`):

- `getCarriersForUnlock(params, config)` -> `GET /api/carriers/realtime`
- `getRecentUnlockHistory(config)` -> `GET /api/carriers/unlock/history`
- `unlockSingleCarrier(carrierCode, payload)` -> `POST /api/carriers/{carrierCode}/unlock`
- `unlockCarriersByLine(payload)` -> `POST /api/carriers/unlock/line`
- `unlockCarriersBatch(payload)` -> `POST /api/carriers/unlock/batch`

### 4.2. Cập nhật Hook `useUnlockCarrier.js`

- Loại bỏ `INITIAL_LOCKED_CARRIERS` và `INITIAL_UNLOCK_HISTORY`.
- Khi mount: gọi song song `getCarriersForUnlock()` và `getRecentUnlockHistory()` để nạp danh sách khay hiện có và lịch sử mở khóa thật.
- **Tab 1 (`single`)**: Khi quét/nhập mã khay, tìm trong danh sách khay thực từ API (hoặc gọi `GET /api/carriers/realtime?carrierCode=...`); khi bấm mở khóa, gọi `unlockSingleCarrier(carrierCode, generalInfo)`.
- **Tab 2 (`line`)**: Lọc số lượng khay đang `LOCKED` theo chuyền từ dữ liệu thật; khi bấm mở khóa theo chuyền, gọi `unlockCarriersByLine(...)`.
- **Tab 3 (`batch`)**: Parse danh sách mã khay nhập vào, gọi `unlockCarriersBatch(...)`.
- Sau mỗi thao tác mở khóa thành công: hiển thị toast thông báo, cập nhật lại danh sách khay và lịch sử mở khóa gần đây.

---

## 5. Kiểm thử & Xác minh

1. **Backend**: Chạy `.\mvnw.cmd clean compile test-compile` đảm bảo biên dịch thành công.
2. **Frontend**: Chạy `npm run build` đảm bảo không có lỗi build.
3. **End-to-End**:
   - Kiểm tra khóa một khay ở màn hình Carrier Config, sau đó sang **Unlock Carriers** để quét và mở khóa ở cả 3 tab (`Single`, `By Line`, `Batch`).
   - Xác minh trạng thái khay chuyển về hoạt động, cycle được reset (nếu tick chọn) và lịch sử mới xuất hiện trong `RecentUnlockHistoryTable`.
