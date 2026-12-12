# Kế Hoạch Ghép Nối Backend & Frontend — Điều Khiển Chuyền Tự Động (Automation Line Control - Phạm Vi Tìm Kiếm & Tra Cứu Dữ Liệu)

Tài liệu này mô tả kế hoạch ghép nối **Backend** (`src/backend/EnterpriseProject`) và **Frontend** (`src/features/config/automation_line_control`) cho trang **`/config/automation-line`**.

> **Phạm vi triển khai hiện tại (Read-Only / Search & Lookup Only):**
> Chỉ thực thi các API **tìm kiếm, lọc và tra cứu dữ liệu** từ CSDL. Toàn bộ các thao tác ghi/phát lệnh/thay đổi dữ liệu (SFC dispatch, Undo/Reset, Transfer, Clear Undo, Bù `sn_detail`, Đổi Keypart, Safe Restore) **chưa triển khai ở giai đoạn này** do chưa có lưu trình nghiệp vụ chính thức.

---

## 1. Phạm Vi Các Tab Cần Ghép Nối Tìm Kiếm Dữ Liệu

### 1.1. Danh Mục Bộ Lọc Dùng Chung (`options`)

- Nguồn dữ liệu: `machine_configs`, `product_models`, `product_configs`, `error_logs`.
- Mục đích: Nạp danh sách dòng sản phẩm (`models`), danh sách trạm (`stations` kèm `hostName`, `stationIp`, `lineName`, `step`), danh sách chuyền (`lines`), `errorSources`, `phases` thật thay cho hằng số mock.

### 1.2. Tab 1 (`sfc_switch`) & Tab 2 (`sfc_adapter`) — Tìm Kiếm Context & Keyparts (Phân tách theo `customer`)

- **Phân biệt dữ liệu giữa 2 tab theo `customer` (`machine_configs.customer`):**
  - Tab **SFC Switch Helpers (`mode="switch"`)** chỉ tải danh mục và tìm kiếm dữ liệu thuộc nhóm `customer` của **Switch**.
  - Tab **SFC Adapter Helpers (`mode="adapter"`)** chỉ tải danh mục và tìm kiếm dữ liệu thuộc nhóm `customer` của **Adapter**.
  - Backend nhận tham số `mode` (`switch` | `adapter`) và `customer` (tùy chọn) để lọc trên bảng `machine_configs` (`WHERE LOWER(TRIM(customer)) = ...` hoặc theo bảng ánh xạ `mode -> customer` cấu hình ở Backend; lưu ý với dữ liệu mẫu `MachineConfigs.csv` hiện tại chỉ có `customer = 'NVIDIA'`, cần map hoặc bổ sung bản ghi `customer` tương ứng khi test).
- **Thực thi:**
  - Khi người dùng chọn tab (`switch` / `adapter`), nhập `searchTerm` (SN hoặc Carrier Code), chọn `productFamily` hoặc `stationGroup` và tìm kiếm trên `SfcFilterBar`, Frontend gọi API lấy:
    - Thông tin trạm (`host`, `stationIp`, `lineName`, `step`, `customer`) từ `machine_configs` / `sn_details`.
    - Danh sách **SFC Keyparts** (7 cột: `keyName`, `keyValue`, `step`, `sfcFlag`, `sfcPrecheck`, `isRequired`) từ `product_configs` kết hợp `sn_details_datas` / `link_carrier_datas` / `precheck_status` của đúng sản phẩm thuộc `customer` đó.
- **Chưa làm (ngoài phạm vi):**
  - Các nút phát lệnh SFC (`ADAPTER_GetAccessTokenSFC`, `InsertSerialNumberSFC`, `CheckSerialNumberSFC`, `CheckKeyPartsSFC`, `InsertTestResultSFC`, `UndoLinkSFC`).

### 1.3. Tab 3 (`a_label_helpers`) — Tra Cứu Tiến Trình, SNDetails & Error Logs

- **Thực thi (3 luồng tìm kiếm):**
  1. **Tra cứu tiến trình (`AlabelProcessLookup` & `ProcedureResult`):** Tìm theo `sn` | `carrier` | `keypart` (tùy chọn `model`), trả về `detectedModel`, `carrierId`, `currentStation`, `routerStep`, `wipStatus`, `keypartsCount` và `routeHistory` từ `sn_details`, `link_carriers`, `sn_details_datas`, `machine_configs`.
  2. **Sub-tab 6 — `SNDetails`:** Tìm kiếm dữ liệu `sn_details` / `sn_details_datas` theo `targetType` (`sn`/`carrier`), `targetCode`, `model`, `topLimit`.
  3. **Sub-tab 7 — `Error Logs`:** Tìm kiếm nhật ký lỗi từ `error_logs` theo `targetType`, `targetCode`, `model`, `productType`, `line`, `errorSource`, `stage`, `station`, `topLimit`.
- **Chưa làm (ngoài phạm vi):**
  - 5 sub-tabs thao tác ghi: `undo_reset`, `transfer`, `clear_undo`, `compensate_detail`, `change_keypart`.

### 1.4. Tab 4 (`action_logs`) — Tìm Kiếm Lịch Sử Kiểm Toán

- **Thực thi:**
  - Tìm kiếm, lọc và phân trang danh sách bản ghi từ bảng `action_logs` theo 5 tiêu chí (`fromDate`, `toDate`, `actionType`, `subsystem`, `keyword`, `page`, `size`).
  - Hỗ trợ xem chi tiết (`ActionLogDetailModal`), đối soát Diff (`ActionLogDiffModal` parse từ `oldValues` / `newValues`), và xuất CSV dữ liệu đã lọc.
- **Chưa làm (ngoài phạm vi):**
  - Thao tác hoàn nguyên trạng thái (**Safe Restore**).

---

## 2. Thiết Kế REST API Contract (`/api/autoline-control`) — Chỉ Đọc (GET)

Tất cả endpoint trả về chuẩn `DataResponse<T>` (`{ status: 0, message: "Success", data: ... }`) và được bảo vệ qua JWT.

1. **`GET /api/autoline-control/options`**
   - **Query params:** `mode` (`switch` | `adapter`, tùy chọn) để lọc `models` và `stations` theo `customer` tương ứng trong `machine_configs`.
   - Trả về danh mục bộ lọc động (`models`, `stations`, `lines`, `customers`, `errorSources`, `phases`).

2. **`GET /api/autoline-control/sfc/context`**
   - **Query params:** `mode` (`switch` | `adapter`), `customer` (optional), `searchTerm`, `productFamily`, `stationGroup`.
   - **Response:** `{ customer, host, stationIp, lineName, step, keyparts: List<SfcKeypartItemDto> }`.

3. **`GET /api/autoline-control/alabel/lookup`**
   - **Query params:** `searchType` (`sn` | `carrier` | `keypart`), `query`, `model` (optional).
   - **Response:** `AlabelProcessLookupDto` (`identifier`, `type`, `detectedModel`, `modelCode`, `carrierId`, `carrierStatus`, `currentStation`, `routerStep`, `wipStatus`, `keypartsCount`, `lastUpdated`, `routeHistory`).

4. **`GET /api/autoline-control/alabel/sn-details`**
   - **Query params:** `targetType`, `targetCode`, `model`, `topLimit`.
   - **Response:** Danh sách bản ghi `sn_details` / `sn_details_datas` (`id`, `key`, `value`, `station`, `updatedAt`, `status`).

5. **`GET /api/autoline-control/alabel/error-logs`**
   - **Query params:** `targetType`, `targetCode`, `model`, `productType`, `line`, `errorSource`, `stage`, `station`, `topLimit`.
   - **Response:** Danh sách bản ghi từ `error_logs` (`id`, `station`, `code`, `source`, `stage`, `message`, `time`, `sn`, `carrierCode`).

6. **`GET /api/autoline-control/action-logs`**
   - **Query params:** `fromDate`, `toDate`, `actionType`, `subsystem`, `keyword`, `page`, `size`.
   - **Response:** `{ items: List<ActionLogItemDto>, totalRecords, totalPages, currentPage }`.

---

## 3. Cấu Trúc File Dự Kiến Khởi Tạo & Cập Nhật

### 3.1. Phía Backend (`src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject`)

- **Repositories (Cập nhật query tìm kiếm):**
  - `repository/ActionLogRepository.java`: Thêm query lọc động theo thời gian, `actionType`, `category`, `keyword` hỗ trợ `Pageable`.
  - `repository/ErrorLogRepository.java`: Thêm query lọc đa tiêu chí cho Sub-tab `Error Logs`.
- **DTOs (Tạo mới trong `payload/dto/control/`):**
  - `AutolineControlOptionsDto.java`
  - `SfcContextResponseDto.java`
  - `AlabelProcessLookupDto.java`, `AlabelSnDetailRowDto.java`, `AlabelErrorLogRowDto.java`
  - `ActionLogPageResponseDto.java`, `ActionLogItemDto.java`
- **Service & Controller (Tạo mới):**
  - `service/AutolineControlService.java`
  - `service/AutolineControlServiceImpl.java` (tách các hàm đọc/tìm kiếm rõ ràng cho `options`, `sfcContext`, `alabelLookup`, `snDetails`, `errorLogs`, `actionLogs`)
  - `controller/AutolineControlController.java` (`/api/autoline-control`)

### 3.2. Phía Frontend (`src/features/config/automation_line_control`)

- **API Client (Tạo mới):**
  - `services/autolineControlApi.js`: Đóng gói 6 hàm `GET` tới `/autoline-control/...`.
- **Custom Hooks (Cập nhật phần tìm kiếm):**
  - `hooks/useAutolineControlData.js`: Nạp options và gọi `GET /autoline-control/sfc/context` khi tìm kiếm SN/Carrier; giữ nguyên phần nút phát lệnh SFC chưa kết nối API.
  - `hooks/useAlabelHelperData.js`: Kết nối API thật cho `handleProcessLookup`, sub-tab `sndetails`, và sub-tab `error_logs`; các sub-tab thao tác ghi chưa kết nối API.
  - `hooks/useActionLogsRestoreData.js`: Kết nối API phân trang `GET /autoline-control/action-logs` cho tìm kiếm/lọc/xem Diff/xuất CSV; nút Safe Restore tạm giữ hoặc thông báo chưa hỗ trợ do chưa có lưu trình.

---

## 4. Lộ Trình Thực Thi & Kiểm Thử

1. **Bước 1 (Backend):** Cập nhật `ActionLogRepository`, `ErrorLogRepository`, tạo DTOs, `AutolineControlServiceImpl` và `AutolineControlController` (chỉ gồm 6 endpoint `GET`).
2. **Bước 2 (Frontend):** Tạo `autolineControlApi.js` và cập nhật phần tìm kiếm trong 3 custom hooks (`useAutolineControlData.js`, `useAlabelHelperData.js`, `useActionLogsRestoreData.js`).
3. **Bước 3 (Kiểm thử):**
   - Chạy `.\mvnw.cmd clean compile test-compile` (JDK 17) → `BUILD SUCCESS`.
   - Chạy `npm run build` → exit code `0`.
   - Kiểm tra tìm kiếm dữ liệu thật trên cả 4 Tab (SFC Context/Keyparts, ALABEL Process Lookup, Sub-tab SNDetails, Sub-tab Error Logs, và Action Logs).
