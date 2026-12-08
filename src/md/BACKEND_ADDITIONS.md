# Kế Hoạch Bổ Sung Backend & Ghép API Toàn Hệ Thống

Tài liệu này tổng hợp toàn bộ **bảng mới (Entity), trường dữ liệu cần bổ sung/chỉnh sửa, API Controller/Service** ở Backend (`src/backend/EnterpriseProject`) và **tầng kết nối Frontend** cho 6 phân hệ chính hiện đang dùng dữ liệu mock.

## Tổng Quan Nhanh Theo Phân Hệ

| STT | Phân hệ (Frontend)                                               | Bảng mới cần tạo                     | Chỉnh sửa Entity hiện có                                                   | Controller cần bổ sung                                            |
| :-: | :--------------------------------------------------------------- | :----------------------------------- | :------------------------------------------------------------------------- | :---------------------------------------------------------------- |
|  1  | **Cấu hình máy** (`config/machine`)                              | `MachineConfig` (`machine_configs`)  | `ScrewConfig`, `UphConfig`                                                 | `MachineConfigController` (`/api/machine-configs`)                |
|  2  | **Cấu hình sản phẩm** (`config/products`)                        | `ProductModel` (`product_models`)    | — _(dùng thêm `SnDetail` tra cứu SN)_                                      | `ProductModelController` (`/api/product-models`)                  |
|  3  | **Quản lý dây chuyền** (`management/automation_line_management`) | —                                    | — _(join `MachineConfig`, `SnDetail`, `ErrorLog`, `ExtentData`)_           | `AutolineController` (`/api/autoline`)                            |
|  4  | **Quản lý khay gá** (`config/carrier`)                           | —                                    | `CarrierConfig` _(chỉ thêm `@Enumerated`)_; join `SnDetail`/`LinkCarrier`  | `CarrierController` (`/api/carriers`, `/api/carrier-configs`)     |
|  5  | **Điều khiển chuyền** (`config/automation_line_control`)         | —                                    | — *(join `ProductConfig`/`SnDetail`; `canRestore` tính động ở DTO)*        | `SfcControlController`, `AlabelController`, `ActionLogController` |
|  6  | **Lịch sử API Request** (`api_management/api_request_history`)   | `ApiRequestLog` (`api_request_logs`) | — _(thêm `ApiRequestLoggingFilter`)_                                       | `ApiRequestLogController` (`/api/request-logs`)                   |

---

## 1. Cấu Hình Máy (`src/features/config/machine`)

### 1.1. Bảng mới: `MachineConfig` (`machine_configs`)

Hiện tại Backend mới có `MachineStatus` (lưu trạng thái chạy tức thời `RUN`/`IDLE`/`STOP`/`ERROR`) và chưa có bảng chính lưu cấu hình trạm máy. Cần tạo `entity/MachineConfig.java` (kế thừa `BaseTimeEntity` để có `createDate`/`updateDate` hoặc khai báo `createdAt`/`updatedAt`):

| Tên trường (Java)      | Tên cột DB                | Kiểu dữ liệu                     | Ghi chú / Nguồn từ Frontend                                              |
| :--------------------- | :------------------------ | :------------------------------- | :----------------------------------------------------------------------- |
| `id`                   | `id`                      | `Long` (PK, Auto)                | Khóa chính                                                               |
| `customer`             | `customer`                | `String(100)`                    | Khách hàng (`NVIDIA`, `Foxconn`...)                                      |
| `factory`              | `factory`                 | `String(150)`                    | Nhà máy                                                                  |
| `floor`                | `floor`                   | `String(50)`                     | Tầng xưởng (`1F`, `2F`...)                                               |
| `productName`          | `product_name`            | `String(100)`                    | Tên sản phẩm                                                             |
| `productType`          | `product_type`            | `String(55)`                     | Loại sản phẩm                                                            |
| `lineName`             | `line_name`               | `String(100)`                    | Chuyền sản xuất                                                          |
| `groupName`            | `group_name`              | `String(100)`                    | Nhóm máy                                                                 |
| `step`                 | `step`                    | `Integer` _(hoặc `String(100)`)_ | Công đoạn sản xuất (nếu dùng `Integer` cần map với `ST01` ở FE)          |
| `machineName`          | `machine_name`            | `String(100)` (Not Null)         | Tên định danh máy                                                        |
| `stationIp`            | `station_ip`              | `String(45)` (Not Null)          | Địa chỉ IP trạm (IPv4)                                                   |
| `hostName`             | `host_name`               | `String(150)` (Not Null)         | Tên host mạng                                                            |
| `description`          | `description`             | `String(500)`                    | Mô tả trạm máy                                                           |
| `isActive`             | `is_active`               | `Boolean`                        | Trạng thái bật/tắt trạm máy (`Active` / `Standby` ở bảng chính & bộ lọc) |
| `isAutoLine`           | `is_auto_line`            | `BooleanFlag` (`TRUE`/`FALSE`)   | Cờ Tab 1: Máy thuộc dây chuyền tự động                                   |
| `isSfcPreCheck`        | `is_sfc_pre_check`        | `BooleanFlag` (`TRUE`/`FALSE`)   | Cờ Tab 1: Kiểm tra PreCheck với SFC trước khi vào trạm                   |
| `isSfcStation`         | `is_sfc_station`          | `BooleanFlag` (`TRUE`/`FALSE`)   | Cờ Tab 1: Trạm gửi kết quả (`Insert Result`) lên SFC                     |
| `sendSfcOnPassOnly`    | `send_sfc_on_pass_only`   | `BooleanFlag` (`TRUE`/`FALSE`)   | Cờ Tab 1: Chỉ gửi kết quả sang SFC khi `PASS`                            |
| `allowFailPassThrough` | `allow_fail_pass_through` | `BooleanFlag` (`TRUE`/`FALSE`)   | Cờ Tab 1: Cho phép sản phẩm `FAIL` đi tiếp qua trạm                      |

> **Lưu ý thiết kế:** Không cần lưu `stationCode`, `sequenceOrder` (không có ô nhập ở Form) hay `targetUph`, `targetCycleTime`, `targetUpd` (đã lưu ở `uph_configs` — `UphConfig`). Riêng cột `Keys` trên bảng chính là **tỉ lệ số key gửi lên SFC / tổng số key** (`is_sfc = TRUE / tổng số key` trong `product_configs`), được tính động trong `MachineConfigSummaryDto`.

### 1.2. Chỉnh sửa Entity đã có

| Entity hiện có                      | File Backend                                                                                                                                                                                   | Phần cần thêm / sửa                                                  | Lý do đối chiếu từ Frontend                                                                       |
| :---------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------ |
| **`ScrewConfig`** (`screw_configs`) | [ScrewConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ScrewConfig.java#L88-L95) | Thêm `@Enumerated(EnumType.STRING)` cho `isRequire` và `isActive`    | Hiện JPA mặc định lưu `0/1` thay vì `"TRUE"/"FALSE"` (khác với `PressFitConfig` và `StepConfig`)  |
| **`UphConfig`** (`uph_configs`)     | [UphConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/UphConfig.java#L48-L50)     | Đổi `warningThreshold` từ `Integer` → `BigDecimal(5,2)` _(tùy chọn)_ | Tab 4 (`UphTaktTimeCard`) cho phép nhập dung sai cảnh báo dạng thập phân (vd `5.0`, `step="0.5"`) |

\_(Các Entity [ProductConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ProductConfig.java), [StepConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/StepConfig.java), [PressFitConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/PressFitConfig.java) và [ActionLog.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ActionLog.java) đã đủ trường cho Tab 2, Tab 3, Tab 6 và Tab 7).\*

### 1.3. Backend API & Frontend

- **Backend (`MachineConfigController` — `/api/machine-configs`):**
  - **Repository:** `MachineConfigRepository` (`findByStationIp`, `existsByStationIpAndIdNot`, lọc theo các tiêu chí) và các query theo `(productName, productType, lineName, step, groupName, machineName)` trên `ProductConfigRepository`, `StepConfigRepository`, `UphConfigRepository`, `ScrewConfigRepository`, `PressFitConfigRepository`, `ActionLogRepository`.
  - **DTOs:** `MachineConfigSummaryDto` (kèm trường computed `keys` dạng `"3/10"`), `MachineConfigDetailDto` (gom thông tin máy + dữ liệu 7 tab), `MachineConfigUpsertRequest`, `MachineExcelImportRequest`.
  - **Endpoints:** `GET /api/machine-configs`, `GET /api/machine-configs/{id}`, `POST /api/machine-configs`, `PUT /api/machine-configs/{id}`, `DELETE /api/machine-configs/{id}`, `POST /api/machine-configs/import`, `POST /api/machine-configs/{id}/rollback/{logId}` (tự động ghi `ActionLog`).
- **Frontend (`src/features/config/machine/`):**
  - Tạo `services/machineConfigApi.js` và `mappers/machineConfigMapper.js` (map `step` `ST01` ↔ `1`, parse `ActionLog` JSON diff cho `AuditLogDiffModal`, map `BooleanFlag` ↔ `boolean`).
  - Nâng cấp `hooks/useMachineConfigData.js` bỏ mock data, gọi `GET /api/machine-configs/{id}` khi mở Edit/Detail.

---

## 2. Cấu Hình Sản Phẩm (`src/features/config/products`)

Backend hiện mới có [`ProductConfig.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ProductConfig.java) (bảng **Validation Keys** của máy) và [`SnDetail.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetail.java) (giao dịch sản xuất theo Serial Number), chưa có bảng quản lý danh mục Model/Sản phẩm (`ProductNvidiaPage`).

### 2.1. Bảng mới: `ProductModel` (`product_models`)

Tạo `entity/ProductModel.java` (kế thừa `BaseTimeEntity` để có `createDate`/`updateDate` → map sang `updatedAt` ở DTO):

| Tên trường (Java) | Tên cột DB      | Kiểu dữ liệu                      | Ghi chú / Nguồn từ Frontend                                                    |
| :---------------- | :-------------- | :-------------------------------- | :----------------------------------------------------------------------------- |
| `id`              | `id`            | `Long` (PK, Auto)                 | Khóa chính (cột `ID` trên bảng)                                                |
| `customer`        | `customer`      | `String(100)` (Not Null)          | Khách hàng (`NVIDIA`...), nhập ở `AddEditProductModal` & CSV import            |
| `modelSerial`     | `model_serial`  | `String(100)` (Not Null, Unique)  | Mã Model (`GB200-NVL72`...), hiển thị cột `MODEL` trên `ProductTable`          |
| `productName`     | `product_name`  | `String(150)` (Not Null)          | Tên dòng sản phẩm (`Blackwell GB200`...), hiển thị cột `PRODUCT`               |
| `modelName`       | `model_name`    | `String(500)` (Not Null)          | Tên/mô tả chi tiết model, hiển thị cột `MODEL NAME`                            |
| `serialPrefix`    | `serial_prefix` | `String(100)`                     | Tiền tố Serial Number (`SN-GB200-NVL72`...) dùng trong CSV import & tra cứu SN |
| `status`          | `status`        | `String(20)` (default `"ACTIVE"`) | Trạng thái (`ACTIVE` / `INACTIVE`)                                             |

### 2.2. Backend API & Frontend

- **Backend (`ProductModelController` — `/api/product-models`):**
  - **Repository:** `ProductModelRepository` (`findByModelSerialIgnoreCase`, `existsByModelSerialIgnoreCaseAndIdNot`, lọc/phân trang) và `SnDetailRepository` (`findFirstBySerialNumberIgnoreCaseOrderByIdDesc` để tra cứu Model từ SN thực tế).
  - **DTOs:** `ProductModelDto`, `ProductModelUpsertRequest`, `ProductModelImportRequest`.
  - **Endpoints:** `GET /api/product-models`, `POST /api/product-models`, `PUT /api/product-models/{id}`, `DELETE /api/product-models/{id}`, `POST /api/product-models/import`, `GET /api/product-models/search-by-sn?sn=...` (ưu tiên tìm trong `sn_details`, fallback so khớp `serialPrefix` / `modelSerial` trong `product_models`).
- **Frontend (`src/features/config/products/nvidia/`):**
  - Tạo `services/productNvidiaApi.js`.
  - Nâng cấp `hooks/useProductNvidiaData.js`, `SearchSerialNumberModal.jsx` (gọi `/search-by-sn`) và `ImportProductFileModal.jsx` (parse CSV/Excel thật thay cho 3 dòng preview mock).

---

## 3. Quản Lý Dây Chuyền Tự Động (`src/features/management/automation_line_management`)

Backend đã có sẵn hầu hết Entity cần thiết: [`MachineStatus.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineStatus.java), [`MachineStatusHistory.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineStatusHistory.java), [`SnDetail.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetail.java), [`SnDetailData.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetailData.java), [`UphConfig.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/UphConfig.java), [`ErrorLog.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ErrorLog.java), [`ErrorConfig.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ErrorConfig.java), [`AoiData.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/AoiData.java) và [`ScrewData.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ScrewData.java).

### 3.1. Cách ghép dữ liệu bằng JOIN (không cần thêm cột mới)

| Thành phần giao diện                                                  | Bảng / Nguồn dữ liệu JOIN            | Cách xử lý ở Service                                                                                                                                                                                                                   |
| :-------------------------------------------------------------------- | :----------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Thẻ máy (`MachineCard`)**: `machineName`, `hostName`, `productType` | `MachineStatus` + `MachineConfig`    | Join `MachineStatus` với `MachineConfig` (theo `ipAddress` / `machineName`) để lấy `hostName`; `machineName` và `productType` lấy trực tiếp từ `MachineStatus`. _(Bỏ `protocol`, `temp`, `pressure` hoặc đọc từ `ExtentData` nếu có)._ |
| **Cảnh báo trên thẻ máy**: `alarmMessage`, `idleReason`               | `ErrorLog`                           | Khi `MachineStatus.status = "ERROR"`, join/query bản ghi `ErrorLog` mới nhất theo `ipAddress` để lấy `errorCode` + `logMessage`.                                                                                                       |
| **Tab `AoiDataTab` & `ScrewDataTab`**                                 | `AoiData` / `ScrewData` + `SnDetail` | Join qua `idSnDetail` → `SnDetail` (`ipAddress`, `step`) để lọc đúng máy; map `AoiData.fov` (BE) ↔ `pov` (FE).                                                                                                                         |
| **Thông tin `factory` trên bộ lọc Line**                              | `MachineConfig` / `SnDetail`         | Join/distinct `(lineName, factory)` từ `MachineConfig` hoặc `SnDetail`.                                                                                                                                                                |

### 3.2. Backend API & Frontend

- **Backend (`AutolineController` — `/api/autoline`):**
  - **Repository:** Bổ sung query tổng hợp trên `SnDetailRepository` (Input/Output/NG/CycleTime theo máy & theo giờ), `MachineStatusHistoryRepository` (tổng thời gian `RUN`/`IDLE`/`STOP`/`ERROR` để tính `runtimeOverview` & `availability`), `ErrorLogRepository` (Top N mã lỗi & lỗi theo giờ), `AoiDataRepository` & `ScrewDataRepository`.
  - **DTOs:** `AutolineFilterOptionsDto`, `AutolineOverviewDto` (`kpi`, `machines`, `topErrors`, `hourlyTrend`, `runtimeOverview`), `AutolineMachineDetailDto` (`info`, `runtime`, `serialNumbers`, `hourlyYieldData`, `hourlyErrorCodeData`, `keyParts`, `aoiData`, `screwData`).
  - **Endpoints:** `GET /api/autoline/filters`, `GET /api/autoline/overview`, `GET /api/autoline/machines/{ipAddress}/detail`.
- **Frontend (`src/features/management/automation_line_management/`):**
  - Tạo `services/autolineApi.js` (hỗ trợ `AbortController` khi đổi filter hoặc auto-refresh).
  - Nâng cấp `hooks/useAutolineData.js` và `MachineDetailModal.jsx` để dùng API thật thay cho mock. _(Đã cập nhật sẵn `MachineCard.jsx` hiển thị `machineName`, `hostName`, `productType` và chuẩn hóa badge `ERROR`)_.

---

## 4. Quản Lý & Cấu Hình Khay Gá (`src/features/config/carrier`)

Backend đã có đủ 4 Entity: [`Carrier.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/Carrier.java), [`CarrierConfig.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/CarrierConfig.java), [`CarrierInspectionLog.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/CarrierInspectionLog.java) và [`CarrierSwapHistory.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/CarrierSwapHistory.java), nhưng chưa có Controller/Service/DTO.

### 4.1. Chỉnh sửa Entity & Cách JOIN dữ liệu (không thêm cột DB)

| Entity hiện có                          | File Backend                                                                                                                                                                                       | Phần cần sửa / JOIN                                                                                                                                     | Lý do đối chiếu từ Frontend & DB thực tế                                                                                  |
| :-------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------ |
| **`CarrierConfig`** (`carrier_configs`) | [CarrierConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/CarrierConfig.java#L59-L61) | Thêm `@Enumerated(EnumType.STRING)` cho `isActive` (`BooleanFlag`)                                                                                      | Chỉ là annotation JPA (không thêm cột DB), tránh JPA lưu `0/1` thay vì `"TRUE"/"FALSE"`.                                  |
| **`Carrier`** (`carriers`)              | [Carrier.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/Carrier.java)                     | **Không thêm cột** — join `SnDetail` / `LinkCarrier` để lấy `stationName` (`machineName`/`step`), join `CarrierInspectionLog` lấy `lockReason` (`note`) | DB thực tế (`Carriers.csv`) đã đủ; trạm hiện tại của khay lấy từ giao dịch mới nhất trong `sn_details` / `link_carriers`. |

> **Lưu ý mapping:**
>
> - [`CarrierInspectionLog.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/CarrierInspectionLog.java) **đã đủ cột** theo DB thực tế (`CarrierInspectionLogs.csv`): sử dụng cột `actionTaken` (`RESET_CYCLE` / `CONTINUE` / `LOCKED`) để suy ra `resetCycleCount` (`actionTaken == "RESET_CYCLE"`) và `statusAfter` (`actionTaken == "LOCKED"` → `"LOCKED"`, còn lại → `"ACTIVE"`).
> - `AddEditForm.jsx` nhập `endStep` dạng text và `fixedInspectionHours` dạng số giờ — cần mapper hoặc thống nhất với `endStep` (`Integer`) và `fixedScheduleTimes` (`String`) ở `CarrierConfig`.

### 4.2. Backend API & Frontend

- **Backend (`CarrierController` — `/api/carriers` & `/api/carrier-configs`):**
  - **DTOs:** `CarrierRealtimeDto` (gộp `Carrier` + định mức `CarrierConfig`, tự tính `usagePercentage`, `hoursSinceLastInspection`, `severity` và map `lockReason` từ `CarrierInspectionLog.note` mới nhất khi `status = "LOCKED"`), `CarrierInspectRequest` (`inspector`, `result`, `resetCycles`, `notes`), `CarrierLockRequest` (`reason`), `CarrierUnlockRequest` (`employeeId`, `inspectionType` [`SHIFT_START`/`PERIODIC`/`MANUAL`], `resetCycleCount`, `result` [`PASS`/`FAIL`], `note`, kèm `carrierCodes` hoặc `productName`/`productType`/`lineName`), `CarrierConfigDto`, `CarrierConfigUpsertRequest`.
  - **Giám sát & Vận hành Khay (`/api/carriers`):**
    - `GET /api/carriers` (phân trang `page`/`size`, lọc `carrierCode`, `lineName` [tìm `lineName`/`stationName`], `productName`, `status`, trả kèm `kpiStats`: `total`, `normal`, `warning`, `inspection`, `locked`)
    - `GET /api/carriers/lookup?code=...` (tra cứu nhanh khay theo `carrierCode` cho `SingleCarrierScannerTab` & `CameraScannerModal`)
    - `POST /api/carriers/{carrierCode}/inspect` (ghi `CarrierInspectionLog` với `actionTaken = RESET_CYCLE` / `CONTINUE` / `LOCKED`, cập nhật `lastInspection*`, reset `currentCycleCount = 0` nếu `resetCycles = true`)
    - `POST /api/carriers/{carrierCode}/lock` (chuyển `status = "LOCKED"`, ghi `CarrierInspectionLog` với `actionTaken = "LOCKED"` và lưu lý do vào `note`)
    - `POST /api/carriers/{carrierCode}/unlock`, `POST /api/carriers/unlock-batch`, `POST /api/carriers/unlock-line` (mở khóa 1 khay / nhiều khay / toàn line; chỉ chuyển `status = "ACTIVE"` khi `result == "PASS"`, nếu `FAIL` giữ `LOCKED`)
    - `GET /api/carriers/unlock-history` (lấy lịch sử mở khóa cho `RecentUnlockHistoryTable`)
  - **Cấu hình Vòng đời (`/api/carrier-configs`):** `GET`, `POST`, `PUT /{id}`, `DELETE /{id}`.
- **Frontend (`src/features/config/carrier/`):**
  - Tạo `services/carrierApi.js`.
  - Nâng cấp `hooks/useCarrierData.js` và `hooks/useUnlockCarrier.js` thay mock data bằng API thật.

---

## 5. Điều Khiển Chuyền Tự Động (`src/features/config/automation_line_control`)

Backend đã có sẵn các Entity nền tảng: [`LinkCarrier.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/LinkCarrier.java), [`LinkCarrierData.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/LinkCarrierData.java), [`PrecheckStatus.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/PrecheckStatus.java), [`PrecheckStatusData.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/PrecheckStatusData.java), [`SnDetail.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetail.java), [`SnDetailData.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetailData.java), [`CarrierSwapHistory.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/CarrierSwapHistory.java), [`ErrorLog.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ErrorLog.java) và [`ActionLog.java`](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ActionLog.java), nhưng chưa có Controller/Service cho 4 tab.

### 5.1. Cách JOIN dữ liệu & Bổ sung tối thiểu trên Entity đã có

| Entity hiện có                          | File Backend                                                                                                                                                                             | Phần xử lý / JOIN                                                                                                                                                                                                              | Lý do đối chiếu từ Frontend                                                                                                           |
| :-------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **`SnDetailData`** (`sn_details_datas`) | [SnDetailData.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetailData.java) | **Không thêm cột** — join `ProductConfig` qua `idKey = ProductConfig.id` để lấy `keyName` / `displayName`; join `SnDetail` để lấy `station` (`machineName`), `updatedAt` (`inStationTime`)                                     | Sub-tab **SNDetails**, **Bù `sn_detail`** và **Đổi Keypart** chỉ cần `keyName`, `value`, `station`, `updatedAt` — đều đã có qua JOIN. |
| **`ActionLog`** (`action_logs`)         | [ActionLog.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ActionLog.java)       | **Không thêm cột** — tận dụng `oldValues` / `newValues` (`LONGTEXT` JSON) lưu payload/response/metadata; `canRestore` tính động ở DTO (`"SUCCESS".equals(status) && oldValues != null && !"restore".equalsIgnoreCase(actionType)`) | Giữ nguyên cấu trúc `action_logs` cho Tab 4 (`ActionLogsRestoreTab`, `ActionLogDetailModal`).                                 |

### 5.2. Backend API & Frontend

- **Backend (3 nhóm Controller):**
  1. **SFC Switch & Adapter (`SfcControlController` — `/api/sfc`):**
     - `GET /api/sfc/keyparts`, `POST /api/sfc/token`, `POST /api/sfc/insert-sn`, `POST /api/sfc/check-sn`, `POST /api/sfc/check-keyparts`, `POST /api/sfc/insert-result`, `POST /api/sfc/undo-link`.
  2. **ALABEL Helper (`AlabelController` — `/api/alabel`):**
     - `GET /api/alabel/process-lookup` (tra cứu tiến trình theo `sn` / `carrier` / `keypart`)
     - `POST /api/alabel/undo-reset`, `POST /api/alabel/transfer`, `POST /api/alabel/clear-undo`, `POST /api/alabel/compensate-sn-detail`, `POST /api/alabel/change-keypart` (tự động ghi `ActionLog`)
     - `GET /api/alabel/sn-details`, `GET /api/alabel/error-logs`.
  3. **Action Logs & Restore (`ActionLogController` — `/api/action-logs`):**
     - `GET /api/action-logs` (lọc theo `actionType`, `category`, `status`, `search`, phân trang)
     - `POST /api/action-logs/{id}/restore` (khôi phục từ `oldValues`, đổi log cũ thành `RESTORED` và ghi log mới loại `restore`).
- **Frontend (`src/features/config/automation_line_control/`):**
  - Tạo `services/autolineControlApi.js` (hoặc tách `sfcControlApi.js`, `alabelApi.js`, `actionLogApi.js`).
  - Nâng cấp `useAutolineControlData.js`, `useAlabelHelperData.js` và `useActionLogsRestoreData.js` bỏ mock data.

---

## 6. Lịch Sử API Request (`src/features/api_management/api_request_history`)

Backend hiện chưa có bảng lưu HTTP Request/Response (hiện mới có `ActionLog` chỉ phục vụ audit thao tác người dùng).

### 6.1. Bảng mới: `ApiRequestLog` (`api_request_logs`)

Tạo `entity/ApiRequestLog.java` (đánh index trên `request_time`, `client_ip`, `controller`, `area`):

| Tên trường (Java)  | Tên cột DB           | Kiểu dữ liệu      | Ghi chú / Nguồn từ Frontend                                                |
| :----------------- | :------------------- | :---------------- | :------------------------------------------------------------------------- |
| `id`               | `id`                 | `Long` (PK, Auto) | Khóa chính                                                                 |
| `clientIp`         | `client_ip`          | `String(45)`      | Địa chỉ IP máy trạm / gateway (`192.168.10.45`...)                         |
| `method`           | `method`             | `String(10)`      | Phương thức HTTP (`GET`, `POST`, `PUT`, `DELETE`, `PATCH`)                 |
| `url`              | `url`                | `String(500)`     | Đường dẫn API (`/api/v1/sfc/switch/insert-sn`...)                          |
| `statusCode`       | `status_code`        | `Integer`         | Mã HTTP (`200`, `201`, `400`, `401`, `403`, `404`, `500`)                  |
| `statusText`       | `status_text`        | `String(50)`      | Nhãn trạng thái (`OK`, `Bad Request`...)                                   |
| `requestTime`      | `request_time`       | `Instant`         | Thời điểm nhận request                                                     |
| `processingTimeMs` | `processing_time_ms` | `Long`            | Thời gian xử lý (ms)                                                       |
| `area`             | `area`               | `String(50)`      | Khu vực (`SMT`, `ASSEMBLY`, `TESTING`, `PRESSFIT`, `PACKAGING`)            |
| `controller`       | `controller`         | `String(100)`     | Tên Controller xử lý (`SfcSwitchController`, `MachineConfigController`...) |
| `action`           | `action`             | `String(100)`     | Tên Action / Method (`InsertSerialNumber`, `CheckKeyParts`...)             |
| `requestBody`      | `request_body`       | `LONGTEXT`        | Nội dung JSON Request Body                                                 |
| `responseBody`     | `response_body`      | `LONGTEXT`        | Nội dung JSON Response Body                                                |

### 6.2. Hạ tầng ghi log, Backend API & Frontend

- **Backend:**
  - **Logging Filter:** Tạo `ApiRequestLoggingFilter` (`OncePerRequestFilter` với `ContentCachingRequestWrapper` & `ContentCachingResponseWrapper`) để tự động đo `processingTimeMs`, bắt payload và lưu bất đồng bộ (`@Async`) vào `api_request_logs` (loại trừ `/api/request-logs`).
  - **Repository & Controller (`ApiRequestLogController` — `/api/request-logs`):**
    - `GET /api/request-logs`: Lọc theo `dateTime`, `area`, `controller`, `action`, `clientIp`, sắp xếp `requestTime DESC`, giới hạn `topLimit` (`50`/`100`/`200`/`500`/`1000`).
    - `GET /api/request-logs/filters` _(tùy chọn)_: Trả về danh sách `areas`, `controllers`, `actions`, `clientIps` thực tế.
- **Frontend (`src/features/api_management/api_request_history/`):**
  - Tạo `services/apiRequestHistoryApi.js` và nâng cấp `hooks/useApiRequestHistoryData.js` gọi API thật khi nhấn **Query Data**.
