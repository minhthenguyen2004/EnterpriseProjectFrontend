# Kế Hoạch Triển Khai Tính Năng Reset / Undo API (`autoApiReset`)

Tài liệu này mô tả thiết kế chi tiết và kế hoạch triển khai API **UNDO / RESET** cho máy móc / trạm sản xuất trong `EnterpriseProject`.

---

## 1. Mục Tiêu & Phạm Vi

- Cho phép máy trạm hoặc hệ thống điều khiển gửi yêu cầu **hoàn tác về một bước (`UNDO`)** hoặc **reset chu kỳ (`RESET`)** cho một `serialnumber` / `carriercode`.
- Xác thực người thao tác qua `username` và `password` gửi trực tiếp trong payload.
- Định danh ngữ cảnh sản phẩm / chuyền / trạm qua `stationip` (đối chiếu `machine_configs`) và `groupname`.
- Đồng bộ trạng thái với **API Check Progress** (`autoApiCheckProgress`) để sau khi `UNDO` về Step 1 hoặc `RESET`, hệ thống nhận diện đúng trạng thái sẵn sàng chạy lại.

---

## 2. Đặc Tả API Contract

### 2.1. Endpoint Đề Xuất

- **Method & Path**: `POST /api/machines/automation/autoApiReset`
- **Content-Type**: `application/json`
- **Authentication**: Đưa vào `permitAll()` trong `WebSecurityConfig.java` (tương tự `autoApiCheckProgress`), vì API tự xác thực `username` / `password` trong JSON body.

### 2.2. Request Body

```json
{
  "carriercode": "{carrier code}",
  "serialnumber": "{serial number}",
  "step": "STEPXX",
  "username": "V0923834",
  "password": "V0923834",
  "data_type": "UNDO / RESET",
  "groupname": "{group name}",
  "stationip": "{machine ip address}"
}
```

#### Quy ước từng field đầu vào:

| Field          | Bắt buộc   | Mô tả & Xử lý                                                                                                      |
| -------------- | ---------- | ------------------------------------------------------------------------------------------------------------------ |
| `carriercode`  | Có\*       | Mã khay Carrier. (\*Ít nhất phải có `carriercode` hoặc `serialnumber`).                                            |
| `serialnumber` | Có\*       | Mã Serial Number của sản phẩm. Nếu thiếu sẽ tự tra từ `link_carriers` / `sn_details` theo `carriercode`.           |
| `step`         | Khi `UNDO` | Định dạng `"STEPXX"` (vd: `"STEP01"`, `"STEP05"`, hoặc `"5"`). Backend parse lấy phần số nguyên `targetStep`.      |
| `username`     | Có         | Mã nhân viên / tài khoản thực hiện (`V0923834`).                                                                   |
| `password`     | Có         | Mật khẩu xác thực tài khoản.                                                                                       |
| `data_type`    | Có         | Chỉ nhận `"UNDO"` hoặc `"RESET"` (không phân biệt hoa/thường).                                                     |
| `groupname`    | Tùy chọn   | Tên nhóm trạm (vd: `"AOI3"`, `"PRESS_FIT"`).                                                                       |
| `stationip`    | Có         | IP của máy gửi request, dùng để tra `machine_configs` lấy `productName`, `productType`, `lineName`, `machineName`. |

### 2.3. Response Body Đề Xuất

```json
{
  "code": 0,
  "message": "UNDO THANH CONG SAN PHAM [SN] VE STEP XX! / RESET THANH CONG...",
  "data": {
    "serialNumber": "...",
    "carrierCode": "...",
    "dataType": "UNDO",
    "targetStep": 1,
    "affectedRows": 3,
    "operator": "V0923834"
  }
}
```

---

## 3. Luồng Xử Lý Backend Chi Tiết

```mermaid
flowchart TD
    A["Nhận Request JSON"] --> B["1. Validate đầu vào:\n- data_type in {UNDO, RESET}\n- Có carriercode hoặc serialnumber\n- Có username, password, stationip"]
    B -->|"Thiếu/Sai format"| E1["Trả code != 0\n(Lỗi dữ liệu đầu vào)"]
    B --> C["2. Xác thực tài khoản:\nTìm user theo username + kiểm tra password"]
    C -->|"Sai user/pass"| E2["Trả code != 0\n(Xác thực thất bại)"]
    C --> D["3. Tra ngữ cảnh máy:\nTìm MachineConfig theo stationip\n-> productName, productType, lineName"]
    D --> F["4. Resolve SerialNumber & CarrierCode:\n- Thiếu SN -> tra link_carriers / sn_details theo carrier\n- Thiếu Carrier -> tra theo SN"]
    F -->|"Không tìm thấy SN"| E3["Trả code != 0\n(Không tìm thấy sản phẩm)"]
    F --> G{"5. Phân nhánh data_type"}
    G -->|"UNDO"| H1["Parse step ('STEPXX' -> targetStep)\n- sn_details: UPDATE status = 'UNDONE' (step >= targetStep)\n- link_carriers: INSERT bản ghi mới status = 'UNDO'"]
    G -->|"RESET"| H2["- sn_details: UPDATE status = 'UNDONE' toàn bộ phạm vi\n- link_carriers: INSERT bản ghi mới status = 'FORCE_UNDO'\n(reset từ bước đánh cờ về máy đầu của product_type)"]
    H1 & H2 --> I["6. Ghi ActionLog (Audit Trail):\nLưu username, stationip, data_type, step, trước/sau"]
    I --> J["7. Trả Response code = 0"]
```

### Quy ước trạng thái 2 bảng dữ liệu:

| Bảng | Các trạng thái hợp lệ | Cách ghi nhận khi UNDO / RESET / CLEAR_UNDO |
|---|---|---|
| **`sn_details`** | `PASS`, `FAIL`, `UNDONE`, `REWORK`, `MEASURE_PENDING` | Cập nhật `status = 'UNDONE'` cho các bản ghi trong phạm vi cần hoàn tác/reset (không xóa dòng).<br>- Lưu ý: `REWORK` (chờ/đang sửa chữa) và `MEASURE_PENDING` (chờ đo kiểm) không phải `PASS` và cũng không phải `UNDONE`. |
| **`link_carriers`** | `PASS`, `FAIL`, `UNDO`, `FORCE_UNDO`, `CLEAR_UNDO_REWORK` | **Không thay đổi `status` của bản ghi cũ**, thay vào đó **INSERT thêm 1 bản ghi mới** mang trạng thái tương ứng (`UNDO`, `FORCE_UNDO`, `CLEAR_UNDO_REWORK`) kèm `in_station_time` mới nhất để giữ nguyên lịch sử.<br>- **`FORCE_UNDO`**: Thực chất là trạng thái đánh dấu thao tác hoàn tác / cưỡng chế hoàn tác, còn phạm vi các bước bị `UNDONE` trong `sn_details` phụ thuộc vào `targetStep` mà người dùng chọn:<br>&nbsp;&nbsp;• *Ví dụ 1 (`2632V633951201`, `SWB PCBA`)*: hoàn tác về `Step 1` $\rightarrow$ `sn_details` chuyển `Step 1..5` thành `UNDONE`.<br>&nbsp;&nbsp;• *Ví dụ 2 (`64361255530004`, `LED SA`)*: hoàn tác về `Step 3` $\rightarrow$ `sn_details` chỉ chuyển `Step 3` thành `UNDONE`, `Step 1..2` vẫn `PASS`. |

### Chi tiết xử lý theo `data_type`:

1. **`data_type = "UNDO"` (Hoàn tác về `targetStep`)**:
   - Parse `"STEPXX"` $\rightarrow$ `targetStep` (vd: `"STEP03"` $\rightarrow$ `3`, `"STEP01"` $\rightarrow$ `1`).
   - Trên **`sn_details`**: cập nhật `status = 'UNDONE'` cho các bản ghi của `serialNumber` thuộc `(productName, productType)` có `step >= targetStep` (và `status != 'UNDONE'`). Các bước `< targetStep` vẫn giữ nguyên `PASS`.
   - Trên **`link_carriers`**: **INSERT bản ghi mới** với `status = 'UNDO'` (hoặc `FORCE_UNDO` khi cưỡng chế), giữ nguyên các bản ghi cũ.
   - Nếu `targetStep == 1` (toàn bộ `sn_details` trong `product_type` đều là `UNDONE`), `CheckProgressService` nhận `CURRENT STEP = 0` và trả về: `"SAN PHAM [...] CHUA BAT DAU HOAC DA UNDONE, SAN SANG CHAY STEP 1"`.
   - Nếu `targetStep > 1` (vd `UNDO` về `Step 3`, `Step 1..2` vẫn `PASS`), `CheckProgressService` lấy bước `PASS` mới nhất (`CURRENT STEP = 2`).
2. **`data_type = "RESET"` (Reset từ bước đánh cờ về máy đầu của `product_type` / toàn chu trình)**:
   - Trên **`sn_details`**: cập nhật `status = 'UNDONE'` cho **toàn bộ** bản ghi của `serialNumber` trong phạm vi chọn (từ bước hiện tại về máy đầu của `product_type` hoặc toàn bộ chuyền).
   - Trên **`link_carriers`**: **INSERT bản ghi mới** với `status = 'FORCE_UNDO'` để đánh dấu reset về máy đầu của `product_type` và giữ nguyên lịch sử cũ.
   - Sau khi `RESET`, gọi `autoApiCheckProgress` sẽ nhận `CURRENT STEP = 0`, `REAL STEP = 0`, và thông báo `"SAN PHAM [...] CHUA BAT DAU HOAC DA UNDONE, SAN SANG CHAY STEP 1"`.
3. **Đồng bộ truy vấn `link_carriers` & `sn_details` (`LinkCarrierRepository` & `CheckProgressService`)**:
   - Do `link_carriers` lưu lịch sử theo kiểu **append-only (INSERT bản ghi mới)**, khi kiểm tra liên kết hiện tại phải lấy **bản ghi mới nhất** (`ORDER BY in_station_time DESC, id DESC LIMIT 1`).
   - Nếu bản ghi mới nhất đó có `status` là `'UNDO'` hoặc `'FORCE_UNDO'` $\rightarrow$ coi như đã gỡ liên kết / đang chờ chạy lại (không tụt xuống lấy nhầm dòng `'PASS'` cũ phía dưới).
   - Nếu bản ghi mới nhất là `'PASS'` hoặc `'CLEAR_UNDO_REWORK'` $\rightarrow$ liên kết đang hoạt động bình thường.
   - Trên `sn_details`, `CURRENT STEP` tính theo bước `PASS` mới nhất (bỏ qua các dòng `UNDONE`); chỉ trả trạng thái `CHUA BAT DAU HOAC DA UNDONE` khi không còn bước `PASS` nào (`CURRENT STEP = 0`).
   - **Quy tắc `station_sequence` khi chạy lại sau `UNDONE`**:
     - Các lượt chạy cũ bị `UNDONE` vẫn giữ nguyên `station_sequence` và `pass_qty` cũ (chỉ đổi `status = 'UNDONE'`).
     - Khi sản phẩm chạy lại tại trạm đó, hệ thống **INSERT bản ghi mới** với `station_sequence = MAX(station_sequence) + 1`.
     - Khi đánh giá tiến độ của từng `step`, chỉ xét **trạng thái của lượt chạy mới nhất** (`station_sequence` / `in_station_time` mới nhất) — ví dụ trường hợp `2638F620115101` (`SWB PCBA`, `ST05`, `Step 5`): dù `station_sequence = 1..4` đều là `UNDONE`, lượt mới nhất `station_sequence = 5` là `PASS` nên `Step 5` vẫn được tính là hoàn thành (`PASS`).
4. **Ghi Audit Log (`action_logs`)**:
   - Lưu đầy đủ `username` (người thực hiện), `stationip`, `groupname`, `carriercode`, `serialnumber`, `data_type`, `step`, thời gian thực hiện.

---

## 4. Điểm Cần Xác Nhận Trước Khi Code

1. **Quy tắc ghi dữ liệu `sn_details` & `link_carriers`**: Đã chốt:
   - `sn_details`: 5 trạng thái (`PASS`, `FAIL`, `UNDONE`, `REWORK`, `MEASURE_PENDING`) — chuyển `status = 'UNDONE'` theo phạm vi `targetStep` / chu kỳ.
   - `link_carriers`: 5 trạng thái (`PASS`, `FAIL`, `UNDO`, `FORCE_UNDO`, `CLEAR_UNDO_REWORK`) — **INSERT bản ghi mới** thay vì sửa bản ghi cũ.
2. **Xác thực `username` / `password`**:
   - Kiểm tra trực tiếp bằng bảng `users` hiện tại của hệ thống (`UserRepository` + `PasswordEncoder`), hay chỉ cần kiểm tra tồn tại `employee_id` / tài khoản có quyền thao tác?

---

## 5. Danh Sách File Dự Kiến Tạo / Chỉnh Sửa (Backend)

| Thành phần       | File dự kiến                                  | Mô tả                                                                                                                                                            |
| ---------------- | --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Request DTO**  | `payload/input/ResetApiRequest.java`          | Ánh xạ `carriercode`, `serialnumber`, `step`, `username`, `password`, `data_type`, `groupname`, `stationip`.                                                     |
| **Response DTO** | `payload/output/ResetApiResponse.java`        | Trả `{ code, message, data }`.                                                                                                                                   |
| **Service**      | `service/ResetApiService.java`                | Validate, xác thực user, resolve SN/Carrier/MachineConfig, thực thi `UNDO` / `RESET` (`sn_details` $\rightarrow$ `UNDONE`, `link_carriers` $\rightarrow$ INSERT bản ghi mới `UNDO` / `FORCE_UNDO`) và ghi `ActionLog`. |
| **Repositories** | `repository/LinkCarrierRepository.java`       | Lấy bản ghi mới nhất theo `(carrierCode/serialNumber, productName, productType)` và kiểm tra `status` mới nhất không thuộc `UNDO` / `FORCE_UNDO`.                                       |
| **Controller**   | `controller/MachineAutomationController.java` | Thêm `@PostMapping("/autoApiReset")`.                                                                                                                            |
| **Security**     | `security/WebSecurityConfig.java`             | Thêm `.requestMatchers(HttpMethod.POST, "/api/machines/automation/autoApiReset").permitAll()`.                                                                   |

---

## 6. Test Cases Mẫu (Postman)

### Test 1: `UNDO` về `STEP01`

```json
POST /api/machines/automation/autoApiReset
{
  "carriercode": "MTCJ8623-001",
  "serialnumber": "2649TG25170301",
  "step": "STEP01",
  "username": "V0923834",
  "password": "V0923834",
  "data_type": "UNDO",
  "groupname": "AOI1",
  "stationip": "192.168.40.25"
}
```

### Test 2: `RESET` toàn bộ chu trình

```json
POST /api/machines/automation/autoApiReset
{
  "carriercode": "MTCJ8623-001",
  "serialnumber": "2649TG25170301",
  "step": "STEP00",
  "username": "V0923834",
  "password": "V0923834",
  "data_type": "RESET",
  "groupname": "AOI3",
  "stationip": "192.168.40.39"
}
```
