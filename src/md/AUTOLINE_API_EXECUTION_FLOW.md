# Luồng Thực Thi API AutoLine (`PRECHECK`, `AUTOLINK`, `UPLOADDATA`)

Tài liệu này tổng hợp luồng thực thi chuẩn cho hệ thống **AutoLine** dựa trên:

- **Tài liệu API thiết bị:** `SR_API_Salamandra-699-9N62F-0150-200(SWB_PCBA)_V4_1` (23 slides).
- **Cấu trúc CSDL hiện có:** `machine_configs`, `step_configs`, `product_configs`, `carriers`, `carrier_configs`, `link_carriers`, `link_carrier_datas`, `carrier_swap_history`, `precheck_status`, `precheck_status_datas`, `sn_details`, `sn_details_datas`, `aoi_datas`, `screw_data`, `press_fit_datas`, `error_logs`.
- **Cấu hình trạm trong Machine Config:** `is_auto_line`, `is_sfc_pre_check`, `is_sfc_station`, `send_sfc_on_pass_only`, `allow_fail_pass_through`, `resolve_carrier_from_sn`, `allow_carrier_swap`, `twin_step`, `upload_data_mode`.

---

## 1. Chuẩn Giao Tiếp API Chung

- **Endpoint chính:** `POST /api/ODMMachine/Automation/AutoApiSalamandra`
- **Payload chuẩn:**
  - `data_type`: `"PRECHECK"` | `"AUTOLINK"` | `"UPLOADDATA"` | `"UNDO"` | `"RESET"`
  - `carriercode`, `serialnumber`, `step` (`STEP01`..`STEPXX`), `groupname`, `stationip`, `username`, `password`
  - `kps`: Mảng `[{ kpname, kpvalue }]`
  - `result` (`PASS`/`FAIL`/`N/A`), `errorcode`, `cycletime`
  - Dữ liệu mở rộng theo máy: `aoidata`, `screwdata`, `pressfitdata`
- **Response chuẩn:** `{ "code": 0, "message": "success", "data": "..." }` (`code = 0` hoặc `22` là thành công; `code != 0` là lỗi).

---

## 2. Luồng Thực Thi Chi Tiết 3 Pha

### Pha 1: `PRECHECK` — Kiểm tra điều kiện trước khi máy chạy

1. **Xác thực & Định tuyến trạm (`machine_configs`, `step_configs`):**
   - Kiểm tra `stationip`, `step`, `carriercode` không rỗng.
   - Tra `machine_configs` theo `station_ip` (và kiểm tra `is_active = TRUE`, `is_auto_line = TRUE`).
   - Đối chiếu `step` và `groupname` gửi lên có khớp với cấu hình trạm không.
2. **Kiểm tra vòng đời & trạng thái khay gá (`carriers`, `carrier_configs`):**
   - Kiểm tra khay không ở trạng thái `LOCKED` hoặc `NEED_INSPECTION`.
   - Kiểm tra `current_cycle_count < max_cycle_count` và chưa quá hạn `max_interval_hours` / mốc giờ cố định (`fixed_schedule_times`).
3. **Định danh Serial Number (`link_carriers`):**
   - Nếu `step > 1` và máy chỉ gửi `carriercode` (khi `step_configs.resolve_carrier_from_sn = TRUE`): tra `link_carriers` để lấy `serial_number` đang gắn với khay.
   - Nếu `step == 1` và khay đang kẹt trong chu trình cũ chưa hoàn thành → chặn (yêu cầu `UNDO`/`RESET`).
4. **Kiểm tra công đoạn trước & Trạm song song (`sn_details`, `step_configs`):**
   - Nếu `step > 1` và `allow_fail_pass_through = FALSE`: kiểm tra trong `sn_details` xem `serial_number` đã `PASS` ở bước trước đó chưa.
   - Nếu `twin_step > 0` và trạm song song đã hoàn thành → trả `code = 0` (cho phép bỏ qua tự động).
5. **Kiểm tra Keyparts đầu vào (`product_configs`):**
   - Lấy danh sách khóa `is_active = TRUE` theo `product_name`, `product_type`, `step`, `group_name`.
   - Kiểm tra đủ các khóa bắt buộc (`is_require = TRUE`, trừ `is_by_pass = TRUE`), không trùng giá trị giữa 2 khóa trong cùng payload, và không trùng với sản phẩm khác đã liên kết.
   - Nếu trạm trước đã ghi nhận keypart (`main_key` / `is_verify = TRUE`), đối soát giá trị hiện tại phải khớp với trạm trước.
6. **Kiểm tra SFC (chỉ khi `is_sfc_pre_check = TRUE`):**
   - Gọi SFC kiểm tra `serial_number` có tồn tại trong `R107`, đúng `WIP Group`, không bị cờ lỗi `R_`, và hợp lệ BOM.
7. **Lưu kết quả PreCheck (`precheck_status`, `precheck_status_datas`):**
   - Ghi `is_pre_check = TRUE`, `pre_check_date = now` và lưu danh sách `kps` vào `precheck_status_datas`. (Nếu máy gọi đúp PreCheck khi chưa Link → trả `code = 22`).

---

### Pha 2: `AUTOLINK` — Khóa liên kết Khay / SN / Keyparts & Ghi nhận gia công

1. **Xác nhận đã qua PreCheck (`precheck_status`):**
   - Kiểm tra khay/trạm hiện tại đã có bản ghi `precheck_status` với `is_pre_check = TRUE` chưa. Nếu chưa → chặn ngay.
2. **Đối soát dữ liệu giữa PreCheck và AutoLink (`precheck_status_datas`):**
   - Các `kps` gửi lên ở pha `AUTOLINK` phải khớp với giá trị đã xác thực ở pha `PRECHECK` trước đó (tránh tráo linh kiện giữa 2 pha).
3. **Liên kết / Đổi khay (`link_carriers`, `link_carrier_datas`, `carrier_swap_history`):**
   - Tại trạm đầu vào (`STEP01`): tạo bản ghi liên kết `carrier_code ↔ serial_number` vào `link_carriers` và lưu chi tiết vào `link_carrier_datas`.
   - Tại trạm lật mặt/đổi khay (`allow_carrier_swap = TRUE`, ví dụ `S1-5` AOI2): cập nhật `new_carrier_code` và ghi lịch sử đổi khay vào `carrier_swap_history`.
4. **Lưu dữ liệu gia công & đo kiểm (`sn_details`, `sn_details_datas`, bảng chuyên dụng):**
   - Ghi lượt chạy vào `sn_details` (`status`, `pass_qty`/`fail_qty`, `cycle_time`, `error_code`, `in_station_time`).
   - Lưu `kps` vào `sn_details_datas`.
   - Tùy loại máy, lưu dữ liệu mở rộng vào `aoi_datas` (`aoidata`), `screw_data` (`screwdata`), `press_fit_datas` (`pressfitdata`).
   - Nếu `result = FAIL`: ghi thêm vào `error_logs`.
5. **Đẩy dữ liệu sang SFC (nếu `is_sfc_station = TRUE`):**
   - Nếu `send_sfc_on_pass_only = TRUE`: chỉ đẩy sang SFC khi `result = PASS`.
   - Gom các keypart có `is_sfc = TRUE` (từ `product_configs`) để gọi SFC (`InsertSN` / `CheckKeyParts` / `InsertTestResult`).
6. **Cập nhật chu kỳ khay (`carriers`):**
   - Tăng `current_cycle_count` và `total_cycle_count`; nếu chạm ngưỡng `warning_cycle_count` / `max_cycle_count` thì cập nhật trạng thái khay (`WARNING` / `LOCKED`).

---

### Pha 3: `UPLOADDATA` — Gửi dữ liệu đo kiểm sau gia công

- Trong tài liệu API (Slide 10–23), `UPLOADDATA` có cấu trúc gần tương đương `AUTOLINK` (`result`, `errorcode`, `cycletime`, `aoidata`, `screwdata`, `pressfitdata`), dùng cho các máy tách riêng bước **Upload kết quả đo kiểm** sau khi đã liên kết:
  1. Kiểm tra cấu hình trạm (`machine_configs`, `step_configs.upload_data_mode`).
  2. Lưu/cập nhật kết quả `PASS`/`FAIL`, `errorcode`, `cycletime` vào `sn_details` (và `error_logs` nếu `FAIL`).
  3. Lưu dữ liệu chi tiết vào `aoi_datas`, `screw_data`, `press_fit_datas`.
  4. Thực hiện đẩy SFC nếu `is_sfc_station = TRUE` (tuân theo `send_sfc_on_pass_only`).

---

## 3. Áp Dụng Thực Tế Trên Chuyền `SALAMANDRA - SWB PCBA` (Slide 9–23)

| Trạm                                | Tên máy                                | Group Name         | Điểm đặc biệt theo tài liệu API                                                            |
| :---------------------------------- | :------------------------------------- | :----------------- | :----------------------------------------------------------------------------------------- |
| **S1-1** (`ST01`)                   | Loading Inspection & Labelling         | `AOI1`             | Nhập `carriercode` + `serialnumber`, `PRECHECK` → `AUTOLINK` / `UPLOADDATA` kèm `aoidata`. |
| **S1-2** (`ST02`)                   | Stiffener Install                      | `ASSY_STIFFENER`   | Chỉ quét `carriercode` (suy ra SN từ `link_carriers`), gửi kèm `screwdata`.                |
| **S1-3-1 / S1-3-2** (`ST03`/`ST04`) | OSFP Cage Assembly                     | `PRESS_FIT_CAGE_B` | Quét `kps`: `FILLER LEFT 1` / `FILLER RIGHT 1` ở cả `PRECHECK` và `AUTOLINK`.              |
| **S1-4** (`ST05`)                   | Pressing Machine                       | `PRESS_FIT`        | Gửi `carriercode` + `serialnumber`, kèm cả `screwdata` và `pressfitdata`.                  |
| **S1-5** (`ST01` Bottom)            | Inspection & Flipping (Carrier Change) | `AOI2`             | Điểm **lật mặt & đổi khay** (`allow_carrier_swap = TRUE`), gửi `aoidata`.                  |
| **S1-6-1 / S1-6-2 / S1-7**          | OSFP / QSFP Cage Assembly              | `PRESS_FIT_CAGE_T` | Quét `kps`: `FILLER LEFT 2` / `FILLER RIGHT 2` ở `PRECHECK` và `AUTOLINK`.                 |
| **S1-8**                            | Pressing Machine (Bottom)              | `PRESS_FIT1`       | Gửi `screwdata` và `pressfitdata`.                                                         |
| **S1-9-1 / S1-9-2 / S1-10**         | Filler Tooling Removal & Unloading     | `AOI3`             | Tháo tooling & kiểm tra AOI cuối chuyền (`aoidata`).                                       |
