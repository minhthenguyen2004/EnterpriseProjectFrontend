# Kế Hoạch Ghép Nối Backend & Frontend — Quản Lý Dây Chuyền Tự Động (`AutomationLineManagement`)

Tài liệu này trình bày hiện trạng đối chiếu giữa Backend (`src/backend/EnterpriseProject`) và giao diện Frontend (`src/features/management/automation_line_management`), thiết kế API Contract, và lộ trình từng bước để thay thế hoàn toàn dữ liệu mock bằng dữ liệu thời gian thực từ cơ sở dữ liệu.

---

## 1. Hiện Trạng Hiện Tại

### 1.1. Phía Backend (`src/backend/EnterpriseProject`)

- **Đã có sẵn toàn bộ Entity & Repository nền tảng (không cần tạo bảng mới):**
  - [MachineStatus.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineStatus.java) & [MachineStatusHistory.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineStatusHistory.java): trạng thái chạy tức thời (`RUN`/`IDLE`/`STOP`/`ERROR`) và lịch sử chuyển trạng thái.
  - [MachineConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineConfig.java): danh mục trạm máy trên chuyền (`lineName`, `factory`, `step`, `machineName`, `stationIp`, `hostName`, `productName`, `productType`).
  - [SnDetail.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetail.java) & [SnDetailData.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/SnDetailData.java): giao dịch từng Serial Number qua trạm (`passQty`, `failQty`, `goodQty`, `cycleTime`, `inStationTime`, `status`, `errorCode`) và dữ liệu Keypart EAV (`idKey` → `ProductConfig`).
  - [UphConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/UphConfig.java): định mức `targetUph`, `targetCycleTime`.
  - [ErrorLog.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ErrorLog.java) & [ErrorConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ErrorConfig.java): nhật ký lỗi theo máy/SN và từ điển mô tả mã lỗi.
  - [AoiData.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/AoiData.java) & [ScrewData.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ScrewData.java): dữ liệu kiểm tra AOI và dữ liệu siết vít gắn với `idSnDetail`.
  - [DataResponse.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/payload/output/DataResponse.java): wrapper chuẩn cho REST API.
- **Chưa có:**
  - Các query tổng hợp theo khung giờ, theo chuyền/máy trên `SnDetailRepository`, `MachineStatusHistoryRepository`, `ErrorLogRepository`, `SnDetailDataRepository`.
  - `AutolineService` / `AutolineServiceImpl` và `AutolineController` (`/api/autoline`).

### 1.2. Phía Frontend (`src/features/management/automation_line_management`)

- **Đã hoàn thiện giao diện & tương tác:**
  - [AutomationLineManagement.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/automation_line_management/AutomationLineManagement.jsx): Header Bar (Auto Refresh, làm mới thủ công), thanh Active Filter Chips, 6 thẻ KPI (`TopKpiRow`), chuỗi máy nằm ngang (`MachineFlowRow` + `MachineCard` đã tối ưu hiển thị `machineName`, `status`, `input/output/ng/yieldRate`, `productType`), 3 biểu đồ phân tích đáy (`BottomAnalyticsRow`) và Modal chi tiết máy (`MachineDetailModal`).
  - [AutolineFilterDrawer.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/automation_line_management/components/filter/AutolineFilterDrawer.jsx): lọc theo khoảng ngày giờ (`enableDateTime`, `startDate`, `endDate`), Tên sản phẩm (`productName`), Chuyền (`lineId`), Loại sản phẩm (`productTypeId`).
- **Đang dùng Mock Data:**
  - [useAutolineData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/automation_line_management/hooks/useAutolineData.js) gọi `getAutolineData(filter)` từ [autolineMockData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/automation_line_management/data/autolineMockData.js) và giả lập refresh bằng `setTimeout`.
  - [AutolineFilterDrawer.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/automation_line_management/components/filter/AutolineFilterDrawer.jsx#L4-L13) đang đọc mảng cứng `LINES`, `PRODUCT_TYPES`, `POPULAR_SUGGESTIONS`.
  - [MachineDetailModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/automation_line_management/components/machine_modal/MachineDetailModal.jsx#L22-L25) gọi `getMachineModalData(machine)` từ [machineModalMockData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/automation_line_management/data/machineModalMockData.js) và chưa tải lại 3 tab (`KeyPartsTab`, `AoiDataTab`, `ScrewDataTab`) theo dòng Serial Number đang chọn.

---

## 2. Đối Chiếu Dữ Liệu (Data Mapping & Gap Analysis)

### 2.1. Màn hình chính (`Overview`)

| Thành phần UI Frontend                              | Nguồn Backend & Cách tính                                  | Ghi chú ghép nối                                                                                                                                                                                                                                        |
| :-------------------------------------------------- | :--------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Bộ lọc (`filters`)**                              | `MachineConfig` + `MachineStatus`                          | Lấy distinct `(lineName, factory)` cho `lines`, distinct `productType` cho `productTypes`, distinct `productName` cho gợi ý sản phẩm.                                                                                                                   |
| **6 thẻ KPI (`TopKpiRow`)**                         | `SnDetail` + `UphConfig`                                   | `input = passQty + failQty` (hoặc tổng bản ghi ở trạm đầu/toàn line); `output = passQty`; `ngCount = failQty`; `yieldRate = output / input * 100`; `uph = total / hours`; `cycleTime = AVG(SnDetail.cycleTime)`; `performance = uph / targetUph * 100`. |
| **Chuỗi máy (`MachineFlowRow` / `MachineCard`)**    | `MachineConfig` JOIN `MachineStatus` + tổng hợp `SnDetail` | Sắp xếp theo `step ASC`. `status` lấy từ `MachineStatus` (nếu thiếu mặc định `IDLE`/`STOP`); `input/output/ngCount/yieldRate` tính từ `SnDetail` theo `ipAddress` (hoặc `machineName` + `step`) trong khoảng thời gian lọc.                             |
| **Top Error Codes (`TopErrorCodeWidget`)**          | `ErrorLog` + `ErrorConfig`                                 | Group theo `errorCode` trong khoảng thời gian lọc, đếm `count`, tính `percentage`, lấy `title` từ `ErrorConfig` (fallback `logMessage`), lấy `station` từ `MachineConfig` theo `ipAddress` / `step`.                                                    |
| **Yield & Output Trend (`YieldOutputTrendWidget`)** | `SnDetail` + `UphConfig`                                   | Group `SnDetail` theo khung giờ (`HH:00`), tính `output` (Pass) và `yieldRate`, gắn `targetYield` (mặc định `98.5`).                                                                                                                                    |
| **Runtime Overview (`MachineRuntimeWidget`)**       | `MachineStatusHistory` (+ `MachineStatus`)                 | Tính tổng thời lượng ở mỗi trạng thái `RUN`, `IDLE`, `STOP`, `ERROR` trong khoảng thời gian lọc cho từng máy và tổng toàn chuyền → suy ra `runPct`, `idlePct`, `stopPct`, `errorPct`, `availability`.                                                   |

### 2.2. Modal Chi Tiết Máy (`MachineDetailModal`)

| Thành phần Modal                          | Nguồn Backend                       | Ghi chú map trường                                                                                                                                                                                           |
| :---------------------------------------- | :---------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Info Card** (`info`)                    | `MachineConfig` + `MachineStatus`   | `productName`, `productType`, `lineName`, `groupName`, `machineName`, `ipAddress`, `serialNumber` (SN mới nhất vừa chạy qua trạm hoặc mã trạm).                                                              |
| **Runtime Card** (`runtime`)              | `MachineStatusHistory`              | Tổng thời gian cửa sổ lọc, `runTime`, `idleTime`, `stopTime`, `errorTime` (format `"Xh Ym"`), phần trăm và `availability`.                                                                                   |
| **Serial Number Table** (`serialNumbers`) | `SnDetail`                          | Danh sách lượt gia công gần nhất tại trạm (`serialNumber`, `sequence = stationSequence`, `dateTime = inStationTime`, `result = status`, `errorCode`), giới hạn top 50–100 bản ghi mới nhất trong khoảng lọc. |
| **Biểu đồ Yield & Error theo giờ**        | `SnDetail` & `ErrorLog`             | `hourlyYieldData` (`hour`, `passQty`, `failQty`, `yieldRate`); `hourlyErrorCodeData` (`hour`, `totalErrors`, `errors: [{ code, name, count }]`).                                                             |
| **Tab Key Parts (`KeyPartsTab`)**         | `SnDetailData` JOIN `ProductConfig` | Theo `idSnDetail` của SN đang chọn: `step`, `keyName` (`ProductConfig.displayName` / `keyName`), `value`.                                                                                                    |
| **Tab AOI Data (`AoiDataTab`)**           | `AoiData`                           | Theo `idSnDetail` (hoặc `serialNumber`): map `fov` (BE) → `pov` (FE), `type`, `camera`, `result`, `description` → `defectDetail`, `score` → `confidence`, `imagePath`/`cropImagePath`.                       |
| **Tab Screw Data (`ScrewDataTab`)**       | `ScrewData`                         | Theo `idSnDetail` (hoặc `serialNumber`): `position`, `action`, `torque` (`+ unitTorque`), `angle`, `time` → `timeS`, `result`, `errorCode`, `createdTime` → `time`.                                          |

---

## 3. Thiết Kế API Contract (`AutolineController` — `/api/autoline`)

Tất cả endpoint trả về qua wrapper `DataResponse<T>` (`{ status, message, data }`) và đi qua JWT Bearer Token hiện tại.

### 3.1. Lấy danh sách tùy chọn bộ lọc

- **Endpoint:** `GET /api/autoline/filters`
- **Response `200 OK`:**

```json
{
  "status": "OK",
  "message": "Success",
  "data": {
    "lines": [{ "id": "LINE_1", "name": "LINE_1", "factory": "F07" }],
    "productTypes": [
      { "id": "all", "name": "Tất cả loại sản phẩm" },
      { "id": "SWB PCBA", "name": "SWB PCBA" }
    ],
    "productSuggestions": ["SALAMANDRA", "NVIDIA HGX B200"]
  }
}
```

### 3.2. Lấy dữ liệu tổng quan dây chuyền

- **Endpoint:** `GET /api/autoline/overview`
- **Query Params:**
  - `lineName` (chuỗi tên chuyền, tùy chọn — mặc định lấy chuyền đầu tiên nếu trống)
  - `productType` (`all` hoặc tên loại sản phẩm)
  - `productName` (từ khóa lọc tên sản phẩm, tùy chọn)
  - `startDate` & `endDate` (ISO LocalDateTime, vd `2026-10-24T08:00`, tùy chọn — mặc định 8 giờ gần nhất hoặc ngày hôm nay)
- **Response `200 OK`:** `{ kpi, machines, topErrors, hourlyTrend, runtimeOverview }` (khớp đúng cấu trúc prop hiện tại của `TopKpiRow`, `MachineFlowRow`, `BottomAnalyticsRow`).

### 3.3. Lấy chi tiết một trạm máy

- **Endpoint:** `GET /api/autoline/machines/{ipAddress}/detail`
- **Query Params:** `lineName`, `step`, `startDate`, `endDate`
- **Response `200 OK`:** `{ info, runtime, serialNumbers, hourlyYieldData, hourlyErrorCodeData, keyParts, aoiData, screwData }` (khớp đúng `modalData` của `MachineDetailModal.jsx`, mặc định load `keyParts`/`aoiData`/`screwData` cho bản ghi SN đầu tiên trong `serialNumbers`).

### 3.4. Lấy dữ liệu vi mô theo Serial Number được chọn trong Modal

- **Endpoint:** `GET /api/autoline/sn-details/{snDetailId}/telemetry`
- **Response `200 OK`:** `{ keyParts, aoiData, screwData }` — giúp người dùng bấm vào bất kỳ dòng nào trên `SerialNumberTable` để xem đúng Key Parts, ảnh AOI và lực siết vít của SN đó.

---

## 4. Các Bước Triển Khai

### Giai đoạn 1: Backend (`src/backend/EnterpriseProject`)

1. **Bổ sung truy vấn trong Repository:**
   - `SnDetailRepository`: query lọc theo `(lineName, productType, productName, startTime, endTime)` và tổng hợp theo `ipAddress`/`step` + khung giờ.
   - `MachineStatusHistoryRepository`: query lịch sử chuyển trạng thái theo danh sách `ipAddress` trong khoảng `(startTime, endTime)` để tính thời gian `RUN`/`IDLE`/`STOP`/`ERROR`.
   - `ErrorLogRepository`: query đếm lỗi theo `errorCode` và theo giờ trong khoảng thời gian lọc.
   - `SnDetailDataRepository`: join `ProductConfig` theo `idKey` để lấy `keyName`/`displayName`.
2. **Tạo DTOs (`payload/dto/autoline/`):**
   - `AutolineFilterOptionsDto`
   - `AutolineOverviewDto` (`KpiDto`, `AutolineMachineCardDto`, `TopErrorDto`, `HourlyTrendDto`, `RuntimeOverviewDto`)
   - `AutolineMachineDetailDto` & `SnTelemetryDto`
3. **Tạo Service & Controller:**
   - `service/AutolineService.java` & `service/AutolineServiceImpl.java`
   - `controller/AutolineController.java` (`@RequestMapping("/api/autoline")`)

### Giai đoạn 2: Frontend (`src/features/management/automation_line_management`)

1. **Tạo `services/autolineApi.js`:**
   - `getAutolineFilters()`, `getAutolineOverview(params, { signal })`, `getAutolineMachineDetail(ipAddress, params, { signal })`, `getSnTelemetry(snDetailId, { signal })`.
2. **Nâng cấp `hooks/useAutolineData.js`:**
   - Tải `filterOptions` từ `/api/autoline/filters` khi mount; tự chọn `lineId` đầu tiên nếu chưa có.
   - Thay `getAutolineData(filter)` bằng gọi `getAutolineOverview(...)` kèm `AbortController` khi đổi filter hoặc auto-refresh; bổ sung state `isLoading` và `error`.
3. **Cập nhật `AutolineFilterDrawer.jsx` & `ActiveFilterChipsBar.jsx`:**
   - Đọc `lines`, `productTypes`, `productSuggestions` động từ `filterOptions` thay cho hằng số mock; đồng bộ `draftFilter` khi `filter` thay đổi bằng `useEffect`.
4. **Nâng cấp `MachineDetailModal.jsx` & `SerialNumberTable.jsx`:**
   - Khi mở modal, gọi `getAutolineMachineDetail(...)` thay cho `getMachineModalData(machine)` (có trạng thái loading/error).
   - Khi click chọn 1 dòng trên `SerialNumberTable`, gọi `getSnTelemetry(sn.id)` để cập nhật động 3 tab `KeyPartsTab`, `AoiDataTab`, `ScrewDataTab`.

---

## 5. Checklist Kiểm Tra Sau Khi Ghép Nối

- [ ] Backend biên dịch sạch (`.\mvnw.cmd clean compile` bằng JDK 17) và Swagger hiển thị đủ 4 endpoint dưới `/api/autoline`.
- [ ] `AutolineFilterDrawer` hiển thị đúng danh sách Line, Product Type và gợi ý Product Name thật từ DB.
- [ ] Thay đổi bộ lọc ngày giờ / chuyền / loại sản phẩm hoặc bật Auto-Refresh cập nhật đúng 6 thẻ KPI, chuỗi máy `MachineFlowRow` và 3 biểu đồ `BottomAnalyticsRow`.
- [ ] Click vào một thẻ máy mở `MachineDetailModal` hiển thị đúng số liệu theo giờ, bảng `SerialNumberTable`, và bấm vào từng SN tải đúng dữ liệu 3 tab `Key Parts`, `AOI Data`, `Screw Data`.
- [ ] `npm run build` hoàn thành không lỗi.
