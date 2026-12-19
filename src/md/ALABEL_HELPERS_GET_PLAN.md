# Kế Hoạch Thực Thi ALabel Helpers (Chỉ Các API `GET` Dữ Liệu)

Tài liệu này mô tả kế hoạch triển khai và chuẩn hóa các hàm **ALabel Helpers** (chỉ tập trung vào các luồng **GET dữ liệu**, không bao gồm các thao tác ghi/điều khiển) cho Backend (`AutolineControlController`) và Frontend (`src/features/config/automation_line_control`).

---

## 1. Phạm Vi Các API `GET` ALabel

| STT | Method | Endpoint | Chức năng |
| :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/autoline-control/alabel/lookup` | Tra cứu thông tin ALabel theo `serialNumber` / `carrierCode` / `lineName` |
| 2 | `GET` | `/api/autoline-control/alabel/sn-details` | Lấy danh sách chi tiết Serial Number (`SnDetail` / `SnDetailData`) |
| 3 | `GET` | `/api/autoline-control/alabel/error-logs` | Lấy nhật ký lỗi ALabel (`ErrorLog`) theo điều kiện lọc |

---

## 2. Kế Hoạch Phía Backend (`src/backend/EnterpriseProject`)

1. **Helper Class / Service (`ALabelHelperService` hoặc trong `AutolineControlService`):**
   - Tách riêng các hàm helper thuần đọc dữ liệu:
     - `lookupALabel(String keyword, String lineName)`: chuẩn hóa chuỗi tìm kiếm (`trim`, `toUpperCase`), tra cứu thông tin sản phẩm/trạm.
     - `getSnDetails(String sn, String lineName, String groupName, Pageable pageable)`: truy vấn `SnDetailRepository` / `SnDetailDataRepository` có phân trang.
     - `getALabelErrorLogs(String lineName, String machineName, Instant from, Instant to, Pageable pageable)`: truy vấn `ErrorLogRepository` theo khoảng thời gian.
2. **Controller (`AutolineControlController.java`):**
   - Đảm bảo 3 endpoint `GET` trên nhận đầy đủ `@RequestParam` tùy chọn (`required = false`), trả về format chuẩn `ResponseEntity.ok(...)`.
   - Quyền truy cập: `AUTOLINE_CONTROL:VIEW` (đã được bảo vệ bởi `DynamicAuthorizationManager`).

---

## 3. Kế Hoạch Phía Frontend (`src/features/config/automation_line_control`)

1. **Service (`services/autolineControlApi.js`):**
   - Tạo / chuẩn hóa các hàm helper gọi API `GET`:
     - `lookupALabel(params)` → `GET /autoline-control/alabel/lookup`
     - `getALabelSnDetails(params)` → `GET /autoline-control/alabel/sn-details`
     - `getALabelErrorLogs(params)` → `GET /autoline-control/alabel/error-logs`
2. **Custom Hook (`hooks/useALabelHelpers.js`):**
   - Quản lý state `loading`, `error`, `lookupResult`, `snDetails`, `errorLogs`.
   - Hỗ trợ tìm kiếm nhanh, phân trang và thông báo lỗi qua `showCenterNotify` nếu gọi API thất bại.
3. **Giao diện (`components/alabel/`):**
   - Thanh tìm kiếm + bộ lọc (`lineName`, `sn`, khoảng thời gian).
   - Bảng hiển thị kết quả tra cứu `SN Details` và `Error Logs` (chỉ đọc).

---

## 4. Lộ Trình Thực Thi

1. **Bước 1:** Kiểm tra & hoàn thiện 3 hàm `GET` helper trong Backend (`AutolineControlController` + Service).
2. **Bước 2:** Bổ sung 3 hàm gọi API vào `autolineControlApi.js` và viết hook `useALabelHelpers.js`.
3. **Bước 3:** Kết nối dữ liệu thật vào tab/màn hình ALabel trên Frontend và test với `Postman` + giao diện web.


---

## 5. Đối Chiếu & Bổ Sung Từ Thư Mục `components/alabel`

Sau khi rà soát toàn bộ các component trong `src/features/config/automation_line_control/components/alabel/`, các tính năng `GET` dữ liệu cần có gồm:

| STT | Component / Sub-tab | API `GET` tương ứng | Dữ liệu hiển thị |
| :--- | :--- | :--- | :--- |
| 1 | `AlabelProcessLookup.jsx` (`ProcedureResult`, `SearchCriteria`) | `GET /api/autoline-control/alabel/lookup` | Kết quả tra cứu quy trình ALabel theo `serialNumber` / `carrierCode` / `productType` |
| 2 | `SnDetailsSubTab.jsx` (`SnDetailsTable`, `ModelTopLimitSelect`) | `GET /api/autoline-control/alabel/sn-details` | Bảng chi tiết SN (`SnDetail`) có lọc theo Model và giới hạn số dòng (`topLimit`) |
| 3 | `ErrorLogsSubTab.jsx` (`ErrorLogsTable`, `ErrorFilterDropdowns`) | `GET /api/autoline-control/alabel/error-logs` | Bảng nhật ký lỗi ALabel (`ErrorLog`) có lọc theo loại lỗi / SN / Carrier |
| 4 | `AlabelExecutionLogs.jsx` (`alabelLogHelpers.js`) | `GET /api/autoline-control/action-logs` | Nhật ký thực thi ALABEL (Console thời gian thực, lọc theo level & từ khóa) |
| 5 | Dropdowns (`ProductTypeDropdownMenu`, `ModelTopLimitSelect`, `ErrorFilterDropdowns`) | `GET /api/autoline-control/options` | Danh sách tùy chọn `productType`, `model`, `errorType` nạp cho bộ lọc |

---

## 6. Luồng Dữ Liệu Chi Tiết & Đồng Bộ Liên Hoàn (Production Process Lookup → Action Dispatcher)

### 6.1. Production Process Lookup (`AlabelProcessLookup.jsx`)
- Khi người dùng tra cứu theo **SN**, **Carrier Code** hoặc **Keypart**:
  - **Product Family (Model):** Tự động load ra `productType` tương ứng mà sản phẩm đang nằm ở đó.
  - **Current Process Result:**
    - **Target Identifier:** Mã định danh chính của đối tượng đang tra cứu (`serialNumber` hoặc `carrierCode`).
    - **WIP Status:** `groupName` **kế tiếp** mà sản phẩm sẽ đi tới trong routing.
    - **Current Station:** `groupName` **hiện tại** của sản phẩm.
    - **RFID Carrier Tray:** Mã khay (`carrierCode`) đang đi cùng sản phẩm.
    - **Bound Keyparts:** Danh sách các linh kiện thành phần (Keypart SN) đã được gắn/liên kết vào sản phẩm ở các trạm trước.

### 6.2. Đồng Bộ Tự Động Sang Các Sub-Tab Trong `ALABEL ACTION DISPATCHER`
Dữ liệu sau khi tra cứu thành công ở **Production Process Lookup** sẽ tự động điền (auto-fill) và nạp danh sách cho các sub-tab bên dưới:

1. **UNDO / RESET (`UndoResetSubTab.jsx`):**
   - **Target Object Code:** Tự động điền `SN / Carrier` đã tra cứu ở bước trước.
   - **Product Family:** Tự động chọn `productType` từ bước trước.
   - **Revert to Which Target Step:** Tự động load toàn bộ danh sách các `step` thuộc `productType` đã tìm được.
2. **Transfer (`TransferSubTab.jsx`):**
   - **Serial Number** & **Old Carrier:** Tự động điền từ kết quả tra cứu bước trước.
   - **Product Family:** Tự động điền `productType` từ bước trước.
   - **Destination Router Step:** Tự động load danh sách các step đích theo `productType`.
3. **Xóa Undo (`ClearUndoSubTab.jsx`) & Change Keypart (`ChangeKeypartSubTab.jsx`):**
   - Tự động điền `Target Object Code` (`SN / Carrier`) và `Product Family` (`productType`) tương tự từ bước trước.
4. **SN Details (`SnDetailsSubTab.jsx`):**
   - Tự động điền `Target Object Code` và `Product Family` từ bước trước.
   - Khi nhấn **Query SN Details**, gọi API `GET` lấy dữ liệu từ bảng `sn_details` (hoặc `sn_details_data` nếu cần).
5. **Error Logs (`ErrorLogsSubTab.jsx`):**
   - Tự động điền `Target Object Code` / `Product Family` tương tự từ bước trước và gọi API `GET` lấy dữ liệu từ bảng `error_logs`.
6. **Bù `sn_details` (`CompensateSnDetailSubTab.jsx`):**
   - *(Ghi chú: Nghiên cứu & triển khai ở giai đoạn sau).*
