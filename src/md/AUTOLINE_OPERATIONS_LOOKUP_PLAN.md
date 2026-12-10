# Kế Hoạch Triển Khai — Autoline Operations (Chỉ Hiển Thị Lịch Sử Tra Cứu)

Tài liệu này mô tả kế hoạch ghép nối Backend (`src/backend/EnterpriseProject`) và Frontend (`src/features/config/autoline_operations`) cho tính năng **Autoline Operations** với phạm vi **chỉ thực hiện tra cứu và hiển thị lịch sử lộ trình sản xuất** (theo Serial Number, Carrier Code hoặc Keypart). Các thao tác ghi/điều khiển khác (`Undo`, `Change Carrier`, `Clear Undo`, `Reset Carrier`) **chưa thực hiện** trong giai đoạn này.

---

## 1. Hiện Trạng Hiện Tại

### 1.1. Phía Backend (`src/backend/EnterpriseProject`)

- **Đã có sẵn Entities & Repositories phục vụ tra cứu lịch sử:**
  - [SnDetail.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetail.java) & [SnDetailRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/SnDetailRepository.java): Lưu lịch sử từng lượt phôi qua mỗi công đoạn (`serialNumber`, `carrierCode`, `productName`, `productType`, `lineName`, `groupName`, `step`, `inStationTime`, `cycleTime`, `employeeId`, `errorCode`, `status`, `mo`).
  - [SnDetailData.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetailData.java) & [SnDetailDataRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/SnDetailDataRepository.java): Lưu dữ liệu Keypart / EAV (`value`) gắn với `SnDetail` (dùng khi tra cứu theo mã Keypart).
  - [LinkCarrier.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/LinkCarrier.java) & `LinkCarrierRepository`: Ghi nhận liên kết `carrierCode` ↔ `serialNumber`.
  - `MachineConfigRepository`, `StepConfigRepository`, `ErrorLogRepository`, `ErrorConfigRepository`: Cung cấp cấu hình trạm/step của line và mô tả mã lỗi.
- **Chưa có:**
  - Chưa có `AutolineOperationsController`, `AutolineOperationsService`, `AutolineOperationsServiceImpl` và DTO trả về cho màn hình tra cứu.

### 1.2. Phía Frontend (`src/features/config/autoline_operations`)

- **Đã có sẵn giao diện tại [AutolineOperationsPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/autoline_operations/AutolineOperationsPage.jsx):**
  - `AutolineTopScannerBar`: Thanh tìm kiếm theo từ khóa + chọn chế độ quét.
  - [ProductionRoutingTable.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/autoline_operations/components/ProductionRoutingTable.jsx): Bảng hiển thị danh sách công đoạn (`routingSteps`), tiến độ `completedSteps / totalSteps` và trạng thái từng bước (`PASS`, `FAIL`, `PENDING`).
  - [StageDetailsSidebar.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/autoline_operations/components/StageDetailsSidebar.jsx): Hiển thị công đoạn đang chọn (`CurrentMOGroup`), thông tin sản phẩm (`ProductInfo`: `serialNumber`, `carrierCode`, `productName`, `productCategory`, `lineName`), nút xem chi tiết công đoạn ([StageDetailHistoryModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/autoline_operations/components/modals/StageDetailHistoryModal.jsx)), và khối thao tác đặc biệt (`SpecialManipulation`).
- **Đang dùng Mock Data:**
  - [useAutolineOperations.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/autoline_operations/hooks/useAutolineOperations.js) đang đọc `INITIAL_PRODUCT_OPERATION` và `MOCK_SEARCHABLE_ITEMS` từ [autolineOperationsMockData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/autoline_operations/mock/autolineOperationsMockData.js).

---

## 2. Luồng Tra Cứu & Ánh Xạ Dữ Liệu (Data Mapping)

### 2.1. Xác định đối tượng tra cứu (`query`)
Khi người dùng nhập từ khóa `query` (mã SN, mã Carrier hoặc giá trị Keypart):
1. Tìm trong `SnDetail` theo `serialNumber` mới nhất (`findFirstBySerialNumberOrderByInStationTimeDesc`).
2. Nếu không thấy, tìm theo `carrierCode` mới nhất trong `SnDetail` (`findFirstByCarrierCodeOrderByInStationTimeDesc`) hoặc `LinkCarrier` để lấy ra `serialNumber` đang/đã gắn với khay đó.
3. Nếu vẫn không thấy, tìm trong `SnDetailData` theo `value` (Keypart) để suy ra `SnDetail` và `serialNumber`.
4. Nếu không tìm thấy bản ghi nào → trả về `404` / thông báo không tìm thấy dữ liệu lịch sử.

### 2.2. Dựng danh sách lịch sử công đoạn (`routingSteps`)
Từ `serialNumber` (và `productName`, `productType`, `lineName` của bản ghi mới nhất):
- Lấy danh sách `SnDetail` của `serialNumber` đó (kết hợp khung step từ `MachineConfig` của cùng `lineName` + `productName` để biết các công đoạn chưa chạy `PENDING` nếu cần, hoặc hiển thị đầy đủ các step đã cấu hình trên line).
- Với mỗi step:
  - `stepNumber`: `step`
  - `stepCode`: `"STEP-" + String.format("%02d", step)`
  - `stationName`: `machineName` (từ `SnDetail` hoặc `MachineConfig`)
  - `groupName`: `groupName`
  - `stationDescription`: `MachineConfig.description` (nếu có)
  - `passTimestamp`: `inStationTime` (format `"yyyy-MM-dd HH:mm:ss"`, `null` nếu chưa qua trạm)
  - `status`: `"PASS"` / `"FAIL"` / `"PENDING"`
  - `inspectorId`: `employeeId`
  - `cycleTimeSeconds`: `cycleTime`
  - `errorCode`: `errorCode`
  - `errorDescription`: Tra từ `ErrorConfig` hoặc `ErrorLog.logMessage` theo `errorCode` (khi `status == FAIL`).

### 2.3. Thông tin tổng quan sản phẩm (`ProductOperationDto`)
| Trường UI Frontend | Nguồn Backend |
| :--- | :--- |
| `codeType` | Loại mã khớp được (`"Serial Number (SN)"` / `"Carrier Code"` / `"Keypart"`) |
| `serialNumber` | `SnDetail.serialNumber` |
| `carrierCode` | `SnDetail.carrierCode` (mới nhất của SN) |
| `productName` | `SnDetail.productName` |
| `productCategory` | `SnDetail.productType` |
| `lineName` | `SnDetail.lineName` |
| `totalSteps` | Tổng số step trong `routingSteps` |
| `completedSteps` | Số step có `status == "PASS"` |
| `selectedStepNumber` | Step mới nhất của SN (hoặc step đầu tiên nếu chưa có) |
| `routingSteps` | Danh sách `RoutingStepDto` đã dựng ở mục 2.2 |

---

## 3. Thiết Kế API Contract (`/api/autoline-operations`)

Giai đoạn này chỉ cần **1 endpoint read-only**:

- **Endpoint:** `GET /api/autoline-operations/lookup`
- **Query Params:**
  - `query` (bắt buộc): Mã SN, Carrier Code hoặc Keypart cần tra cứu.
- **Response (`DataResponse<AutolineOperationLookupDto>`):**
  - Trả về đầy đủ `codeType`, `serialNumber`, `carrierCode`, `productName`, `productCategory`, `lineName`, `totalSteps`, `completedSteps`, `selectedStepNumber`, `routingSteps`.
- **Phạm vi loại trừ (chưa triển khai ở giai đoạn này):**
  - Không tạo API cho `Undo`, `Change Carrier`, `Clear Undo`, `Reset Carrier`.
  - Trên Frontend, có thể tạm ẩn hoặc disable kèm ghi chú *"Chức năng đang phát triển"* đối với khối thao tác đặc biệt (`SpecialManipulation`) để tránh thao tác nhầm trên dữ liệu giả lập.

---

## 4. Lộ Trình Triển Khai

### Giai đoạn 1 — Backend (`src/backend/EnterpriseProject`)
1. Bổ sung query tìm kiếm theo `value` trong `SnDetailDataRepository` (nếu cần tra theo Keypart) và query lấy toàn bộ `SnDetail` của 1 `serialNumber` sắp xếp theo thời gian/step.
2. Tạo DTO `AutolineOperationLookupDto.java` (gồm `RoutingStepDto`) trong `payload/dto/autoline/`.
3. Tạo `AutolineOperationsService.java` & `AutolineOperationsServiceImpl.java` xử lý `lookupOperationHistory(String query)`.
4. Tạo `AutolineOperationsController.java` với `@GetMapping("/lookup")`.
5. Kiểm tra biên dịch với `.\mvnw.cmd clean compile test-compile` (JDK 17).

### Giai đoạn 2 — Frontend (`src/features/config/autoline_operations`)
1. Tạo service [autolineOperationsApi.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/autoline_operations/services/autolineOperationsApi.js) gọi `GET /autoline-operations/lookup`.
2. Cập nhật [useAutolineOperations.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/autoline_operations/hooks/useAutolineOperations.js):
   - Bỏ mock data mặc định (`INITIAL_PRODUCT_OPERATION`, `MOCK_SEARCHABLE_ITEMS`); khi chưa tra cứu hiển thị trạng thái trống hướng dẫn nhập mã SN / Carrier / Keypart.
   - `handleSearch` gọi `GET /autoline-operations/lookup` (có `isSearching`, `searchError`, `AbortController`) và cập nhật `productData` + `selectedStepNumber`.
3. Cập nhật `AutolineOperationsPage.jsx` / `StageDetailsSidebar.jsx` để hiển thị trạng thái loading/empty/error rõ ràng và khóa/chưa kích hoạt phần `SpecialManipulation` (do chưa triển khai trong giai đoạn này).
4. Kiểm tra build Frontend với `npm run build`.

