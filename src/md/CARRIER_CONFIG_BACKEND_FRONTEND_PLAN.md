# Kế Hoạch Ghép Nối Backend & Frontend — Cấu Hình & Giám Sát Khay Chứa (Carrier Config)

Tài liệu này mô tả hiện trạng đối chiếu giữa Backend (`src/backend/EnterpriseProject`) và Frontend (`src/features/config/carrier`), thiết kế REST API Contract, ánh xạ dữ liệu (Data Mapping), và lộ trình triển khai ghép nối dữ liệu thật thay thế toàn bộ mock data.

---

## 1. Hiện Trạng Hiện Tại

### 1.1. Phía Backend (`src/backend/EnterpriseProject`)

- **Đã có sẵn Entities & Repositories:**
  - [Carrier.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/Carrier.java) (`carriers`):
    - `carrierCode` (PK, `String`), `carrierType`, `totalCycleCount`, `currentCycleCount`, `lastCycleCompletedTime`, `lastInspectionTime`, `lastInspectionBy`, `lastInspectionResult`, `status` (`ACTIVE`, `WARNING`, `INSPECTION_REQUIRED`, `LOCKED`), `createdTime`, `updatedTime`, `lineName`, `productType`, `productName`.
  - [CarrierConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/CarrierConfig.java) (`carrier_configs`):
    - `id` (PK, `Long`), `productName`, `productType`, `lineName`, `carrierType`, `carrierCode`, `endStep` (`Integer`), `maxCycleCount`, `warningCycleCount`, `maxIntervalHours`, `fixedScheduleTimes`, `isActive` (`BooleanFlag`), `description`, `createdTime`, `updatedTime`.
  - [CarrierInspectionLog.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/CarrierInspectionLog.java) (`carrier_inspection_logs`):
    - `id` (PK, `Long`), `carrierCode`, `inspectionType`, `inspector`, `result`, `actionTaken`, `cycleCountAtInspection`, `note`, `inspectionTime`.
  - Repositories:
    - [CarrierRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/CarrierRepository.java)
    - [CarrierConfigRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/CarrierConfigRepository.java)
    - [CarrierInspectionLogRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/CarrierInspectionLogRepository.java)
  - Response wrapper chuẩn: `DataResponse<T>` (`DataResponse.ok(...)`).
- **Chưa có:**
  - Chưa có `CarrierController`, `CarrierService`, `CarrierServiceImpl`, và các DTO cho Carrier monitoring / lifecycle config / inspection / lock-unlock.
  - Các query filter động cho `Carrier` và `CarrierConfig` chưa được viết trong repository.

### 1.2. Phía Frontend (`src/features/config/carrier`)

- **Đã có sẵn giao diện hoàn chỉnh tại [CarrierConfigPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/CarrierConfigPage.jsx):**
  - **Tab 1 — Giám sát thời gian thực ([CarrierRealtimeTab.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/components/tabs/realtime/CarrierRealtimeTab.jsx)):**
    - 5 thẻ KPI: `total`, `normal` (`ACTIVE`), `warning` (`WARNING`), `inspection` (`INSPECTION_REQUIRED`), `locked` (`LOCKED`).
    - Bộ lọc tìm kiếm: `searchCarrierCode`, `searchLineName`, `searchProductName`, `selectedStatus`, `pageSize`.
    - Bảng `CarrierRealtimeTable` + phân trang `Pagination`.
    - Thao tác trên từng khay: Kiểm định dung sai ([CarrierInspectionModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/components/modals/CarrierInspectionModal.jsx)), Khóa / Mở khóa ([CarrierLockActionModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/components/modals/CarrierLockActionModal.jsx)).
  - **Tab 2 — Cấu hình vòng đời ([CarrierLifecycleTab.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/components/tabs/lifecycle/CarrierLifecycleTab.jsx)):**
    - Bảng `CarrierLifecycleConfigTable` hỗ trợ CRUD đầy đủ (Thêm / Sửa / Xóa / Bật-Tắt / Làm mới).
- **Đang dùng Mock Data:**
  - [useCarrierData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/hooks/useCarrierData.js) đang đọc `MOCK_CARRIERS` và `DEFAULT_LIFECYCLE_CONFIGS` từ [carrierMockData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/mock/carrierMockData.js); mọi thao tác lock/unlock/inspect/CRUD hiện chỉ cập nhật state local.

---

## 2. Đối Chiếu Dữ Liệu (Data Mapping & Gap Analysis)

### 2.1. Tab 1: Giám sát thời gian thực (`Carrier` + `CarrierConfig` + `CarrierInspectionLog`)

| Trường UI Frontend | Nguồn Backend | Cách tính / Ánh xạ |
| :--- | :--- | :--- |
| `id` | `Carrier.carrierCode` | Dùng `carrierCode` làm định danh duy nhất (PK của `carriers`). |
| `carrierCode` | `Carrier.carrierCode` | Khớp trực tiếp. |
| `carrierType` | `Carrier.carrierType` | Khớp trực tiếp. |
| `lineName` | `Carrier.lineName` | Khớp trực tiếp. |
| `productName` | `Carrier.productName` | Khớp trực tiếp. |
| `productType` | `Carrier.productType` | Khớp trực tiếp. |
| `currentCycles` | `Carrier.currentCycleCount` | Khớp trực tiếp (`0` nếu null). |
| `totalCycles` | `Carrier.totalCycleCount` | Khớp trực tiếp (`0` nếu null). |
| `maxCycles` | `CarrierConfig.maxCycleCount` | Tìm config khớp nhất theo thứ tự ưu tiên: `(carrierCode)` → `(lineName, productName, carrierType)` → `(carrierType)` → mặc định `5000`. |
| `warningCycles` | `CarrierConfig.warningCycleCount` | Lấy cùng `CarrierConfig` ở trên, mặc định `4500`. |
| `usagePercentage` | Tính toán | `round1(currentCycles * 100.0 / maxCycles)`. |
| `hoursSinceLastInspection` | `Carrier.lastInspectionTime` | Số giờ từ `lastInspectionTime` đến `Instant.now()` (`0` nếu null). |
| `lastInspectionDate` | `Carrier.lastInspectionTime` | Format `"yyyy-MM-dd HH:mm"` theo múi giờ hệ thống. |
| `lastInspector` | `Carrier.lastInspectionBy` | Khớp trực tiếp. |
| `lastInspectionResult` | `Carrier.lastInspectionResult` | Khớp trực tiếp. |
| `status` | `Carrier.status` | `ACTIVE` / `WARNING` / `INSPECTION_REQUIRED` / `LOCKED`. |
| `severity` | Suy ra từ `status` | `LOCKED`→`critical`, `INSPECTION_REQUIRED`→`urgent`, `WARNING`→`warning`, `ACTIVE`→`normal`. |
| `lockReason` | `CarrierInspectionLog.note` | Lấy bản ghi log gần nhất có `actionTaken = 'LOCK'` khi `status == 'LOCKED'`. |
| `rfidTag` / `stationName` | Tùy chọn | Có thể trả `carrierCode` / `"-"` hoặc bổ sung cột DB nếu cần sau. |

### 2.2. Tab 2: Cấu hình vòng đời (`CarrierConfig`)

| Trường UI (`lifecycleConfigs`) | Cột Entity `CarrierConfig` | Ghi chú |
| :--- | :--- | :--- |
| `id` | `id` (`Long`) | PK tự tăng. |
| `lineName` | `lineName` | Tên chuyền. |
| `productName` | `productName` | Tên sản phẩm. |
| `productType` | `productType` | Loại sản phẩm. |
| `carrierType` | `carrierType` | Loại khay. |
| `assignedCarrierCode` | `carrierCode` | Mã khay gán cụ thể (hoặc để trống/ALL áp dụng chung). |
| `endStep` | `endStep` (`Integer`) | Chấp nhận số nguyên từ FE (parse từ input số hoặc chuỗi step nếu có). |
| `maxCycles` | `maxCycleCount` | Chu kỳ tối đa trước khi khóa. |
| `warningCycles` | `warningCycleCount` | Ngưỡng cảnh báo. |
| `maxInspectionHours` | `maxIntervalHours` | Giới hạn giờ giữa 2 lần kiểm định. |
| `fixedInspectionHours` | `fixedScheduleTimes` | Lưu chuỗi khung giờ/chu kỳ cố định. |
| `isActive` | `isActive` (`BooleanFlag`) | Map `true ↔ BooleanFlag.TRUE`, `false ↔ BooleanFlag.FALSE`. |
| `description` | `description` | Mô tả tùy chọn. |

---

## 3. Thiết Kế REST API Contract (`/api/carriers`)

Tất cả endpoint trả về chuẩn `DataResponse<T>` (`status`, `message`, `data`) và được bảo vệ qua JWT (`WebSecurityConfig` mặc định `.anyRequest().authenticated()`).

### 3.1. Tab 1 — Giám sát & Thao tác Khay

1. **`GET /api/carriers/realtime`**
   - **Query params:** `carrierCode`, `lineName`, `productName`, `status` (mặc định `ALL`).
   - **Response `data`:**
     - `kpi`: `{ total, normal, warning, inspection, locked }`
     - `items`: Danh sách `CarrierRealtimeItemDto` (đầy đủ thông tin khay, `maxCycles`, `usagePercentage`, `hoursSinceLastInspection`, `status`, `severity`, `lockReason`).
2. **`GET /api/carriers/{carrierCode}/inspections`**
   - Trả về lịch sử kiểm định / khóa mở khóa (`List<CarrierInspectionLog>`) sắp xếp mới nhất trước.
3. **`POST /api/carriers/{carrierCode}/inspect`**
   - **Body:** `{ inspector, coplanarity, result, resetCycles, notes }`
   - **Xử lý Backend (`@Transactional`):**
     - Ghi 1 bản ghi vào `CarrierInspectionLog` (`inspectionType = "PM_INSPECTION"`, `actionTaken = resetCycles ? "RESET_CYCLE" : "INSPECT"`, `cycleCountAtInspection = carrier.getCurrentCycleCount()`).
     - Cập nhật `Carrier`: `lastInspectionTime = now`, `lastInspectionBy = inspector`, `lastInspectionResult = result`, nếu `resetCycles == true` thì `currentCycleCount = 0`, tính lại `status` theo ngưỡng config (`PASS` & `usage < warning` → `ACTIVE`).
     - Trả về `CarrierRealtimeItemDto` đã cập nhật.
4. **`POST /api/carriers/{carrierCode}/lock`**
   - **Body:** `{ reason, operator }`
   - **Xử lý Backend (`@Transactional`):**
     - Đặt `carrier.status = "LOCKED"`, `updatedTime = now`.
     - Ghi log vào `CarrierInspectionLog` với `actionTaken = "LOCK"`, `note = reason`.
5. **`POST /api/carriers/{carrierCode}/unlock`**
   - **Body:** `{ reason, operator }`
   - **Xử lý Backend (`@Transactional`):**
     - Tính lại `status` dựa trên `currentCycleCount` so với `warningCycleCount` / `maxCycleCount` (`INSPECTION_REQUIRED`, `WARNING`, hoặc `ACTIVE`), `updatedTime = now`.
     - Ghi log vào `CarrierInspectionLog` với `actionTaken = "UNLOCK"`, `note = reason`.

### 3.2. Tab 2 — CRUD Cấu hình vòng đời (`CarrierConfig`)

1. **`GET /api/carriers/configs`**
   - Trả về `List<CarrierLifecycleConfigDto>` (có thể lọc tùy chọn theo `lineName`, `productName`, `carrierType`, `isActive`).
2. **`POST /api/carriers/configs`**
   - Tạo mới `CarrierConfig`, set `createdTime` & `updatedTime`, trả về `201 Created` với `CarrierLifecycleConfigDto`.
3. **`PUT /api/carriers/configs/{id}`**
   - Cập nhật `CarrierConfig` theo `id`, trả về `CarrierLifecycleConfigDto`.
4. **`PATCH /api/carriers/configs/{id}/toggle-active`**
   - Đảo trạng thái `isActive` (`BooleanFlag.TRUE` ↔ `BooleanFlag.FALSE`).
5. **`DELETE /api/carriers/configs/{id}`**
   - Xóa bản ghi `CarrierConfig` theo `id`.

---

## 4. Lộ Trình Triển Khai

### Giai đoạn 1 — Backend (`src/backend/EnterpriseProject`)
1. Tạo các DTO trong `payload/dto/carrier/`:
   - `CarrierRealtimeResponseDto.java` (gồm `KpiDto` và `CarrierItemDto`)
   - `CarrierInspectRequest.java`, `CarrierLockRequest.java`
   - `CarrierLifecycleConfigDto.java`, `CarrierLifecycleConfigRequest.java`
2. Bổ sung query cần thiết trong `CarrierRepository`, `CarrierConfigRepository`, `CarrierInspectionLogRepository`.
3. Tạo `CarrierService.java` và `CarrierServiceImpl.java`:
   - Áp dụng thuật toán match `CarrierConfig` cho từng `Carrier` để tính `maxCycles`, `warningCycles`, `usagePercentage`, `hoursSinceLastInspection`.
   - Xử lý giao dịch `inspect`, `lock`, `unlock` (cập nhật `Carrier` + ghi `CarrierInspectionLog`) và CRUD `CarrierConfig`.
4. Tạo `CarrierController.java` tại `@RequestMapping("/api/carriers")`.
5. Biên dịch kiểm tra với `.\mvnw.cmd clean compile test-compile` (JDK 17).

### Giai đoạn 2 — Frontend (`src/features/config/carrier`)
1. Tạo service API [carrierApi.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/services/carrierApi.js) dùng Axios instance chung (`src/api/api.js`) gọi đầy đủ các endpoint `/api/carriers/...`.
2. Cập nhật [useCarrierData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/hooks/useCarrierData.js):
   - Tải dữ liệu thật khi mount qua `GET /api/carriers/realtime` và `GET /api/carriers/configs` (hỗ trợ `AbortController`, `isLoading`, `error`).
   - Kết nối `refreshData`, `lockCarrier`, `unlockCarrier`, `inspectCarrier`, `addLifecycleConfig`, `updateLifecycleConfig`, `deleteLifecycleConfig`, `toggleLifecycleConfigActive`, `refreshLifecycleConfigs` với API thật, đồng thời cập nhật state + KPI sau mỗi thao tác.
3. Kiểm tra lại [CarrierConfigPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/CarrierConfigPage.jsx) và các modal (`CarrierInspectionModal`, `CarrierLockActionModal`, bảng `CarrierLifecycleConfig`) để hiển thị loading/error rõ ràng nếu API thất bại.
4. Kiểm tra build Frontend với `npm run build`.

