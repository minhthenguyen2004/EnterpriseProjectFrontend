# Phân Tích & Dự Đoán Chi Tiết Luồng `PRECHECK` Trong Dự Án

Tài liệu này tổng hợp và phân tích toàn bộ luồng nghiệp vụ **PRECHECK** dựa trên hệ thống Entity, Repository, Service (`src/backend/EnterpriseProject`), giao diện Frontend (`src/features/`) và các tài liệu đặc tả hiện có trong dự án.

---

## 1. Mục Đích Của Pha `PRECHECK`

`PRECHECK` là **cổng kiểm tra điều kiện tiên quyết** do máy/trạm tự động gọi lên hệ thống **trước khi** thực hiện kẹp đồ gá, lắp linh kiện hoặc gia công sản phẩm. Mục tiêu của `PRECHECK` gồm:

1. **Xác thực trạm & công nhân:** Đảm bảo máy (`ipAddress` / `machineName`), dây chuyền (`lineName`) đang cấu hình hợp lệ và đúng công nhân được phân công đứng máy.
2. **Xác thực khay (`carrierCode`) & vòng đời khay:** Kiểm tra khay tồn tại, không bị khóa (`LOCKED`), chưa vượt quá giới hạn sử dụng (`CarrierConfig`).
3. **Xác thực luồng công đoạn (Routing & Step):** Kiểm tra sản phẩm (`SN` / `Carrier`) đang đi đúng thứ tự bước (`StepConfig`), không nhảy cóc trạm hoặc đi ngược bước khi chưa `UNDO`.
4. **Kiểm tra trước linh kiện (Keyparts / `kps`):** Đối soát các mã linh kiện/vật tư quét được ở đầu vào khớp với ma trận `ProductConfig` (cả định dạng, độ dài, `prefix`).
5. **Khóa phiên tiền kiểm (`precheck_status`):** Ghi nhận trạng thái đã qua `PRECHECK` (`is_pre_check = TRUE`) để pha tiếp theo (`AUTOLINK` / `UPLOADDATA`) đối soát, tránh tráo linh kiện hoặc bỏ qua bước kiểm tra.

---

## 2. Các Entity & Bảng CSDL Liên Quan Trực Tiếp

| Bảng / Entity                                           | Vai trò trong luồng `PRECHECK`                                                                                                                                                            |
| :------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`precheck_status`** (`PrecheckStatus.java`)           | Lưu phiên xác thực sơ bộ: `ipAddress`, `machineName`, `productName`, `productType`, `lineName`, `groupName`, `step`, `carrierCode`, `isPreCheck` (`TRUE`/`FALSE`), `preCheckDate`.        |
| **`precheck_status_datas`** (`PrecheckStatusData.java`) | Lưu chi tiết các cặp Key-Value (`idKey` → `ProductConfig.id`, `value`) quét được trong phiên `PRECHECK` để đối soát lại ở pha `AUTOLINK`.                                                 |
| **`step_configs`** (`StepConfig.java`)                  | Chứa cấu hình luồng bước theo `productName`, `productType`, `lineName`, `step`, và cờ `isSfcPreCheck` (`BooleanFlag`) quyết định bước đó có bắt buộc qua kiểm tra SFC PreCheck hay không. |
| **`machine_configs`** (`MachineConfig.java`)            | Xác định máy đang gọi API (`ipAddress`, `machineName`, `groupName`, `step`, `lineName`) và các cờ kiểm tra (`checkSn`, `checkCarrier`, `checkKeyparts`...).                               |
| **`product_configs`** (`ProductConfig.java`)            | Định nghĩa danh sách các khóa/linh kiện cần quét (`keyName`, `displayName`) tại từng `(productName, productType, step, groupName)`.                                                       |
| **`carriers` & `carrier_configs`**                      | Kiểm tra tình trạng khay (`ACTIVE` / `LOCKED`), số lần sử dụng, giới hạn bảo trì.                                                                                                         |
| **`sn_details`** (`SnDetail.java`)                      | Tra cứu lịch sử bước gần nhất của `SN` / `Carrier` để kiểm tra routing (đã qua bước trước chưa, có bị `FAIL` trước đó không).                                                             |

---

## 3. Sơ Đồ Luồng Thực Thi `PRECHECK` (Dự Kiến & Đối Chiếu)

```mermaid
flowchart TD
    A["Máy/Trạm gửi request PRECHECK<br/>(ipAddress, machineName, carrierCode, sn, kps...)"] --> B{"1. Tìm MachineConfig<br/>theo ipAddress / machineName"}
    B -- "Không tìm thấy / Máy khóa" --> E1["Trả lỗi: Máy chưa cấu hình / bị khóa"]
    B -- "Hợp lệ" --> C{"2. Kiểm tra Operator & Session<br/>(nếu áp dụng quản lý ca)"}
    C -- "Sai người / Chưa mở ca" --> E2["Chặn: Công nhân chưa được phân công trạm này"]
    C -- "Hợp lệ" --> D{"3. Kiểm tra Carrier<br/>(carriers & carrier_configs)"}
    D -- "Khay LOCKED / Hết hạn" --> E3["Chặn: Khay đang bị khóa hoặc cần bảo trì"]
    D -- "Hợp lệ" --> F{"4. Kiểm tra Routing / StepConfig<br/>& isSfcPreCheck"}
    F -- "Sai bước / Nhảy trạm" --> E4["Chặn: Sản phẩm chưa qua công đoạn trước"]
    F -- "Đúng bước" --> G{"5. Kiểm tra Keyparts (kps)<br/>theo ProductConfig"}
    G -- "Thiếu / Sai định dạng kps" --> E5["Chặn: Linh kiện không hợp lệ"]
    G -- "Khớp" --> H{"6. Kiểm tra trùng lặp PreCheck<br/>(Đã PreCheck mà chưa AutoLink?)"}
    H -- "Bị đúp PreCheck" --> E6["Trả về code = 22 (Duplicate PreCheck)"]
    H -- "Chưa PreCheck" --> I["7. Lưu precheck_status (is_pre_check = TRUE)<br/>& precheck_status_datas (kps)"]
    I --> J["Trả về OK: Cho phép máy chạy sang pha AUTOLINK / UPLOADDATA"]
```

---

## 4. Liên Kết Giữa `PRECHECK` → `AUTOLINK` → `UPLOADDATA`

1. **Pha 1 — `PRECHECK`:**
   - Tạo bản ghi `precheck_status` với `is_pre_check = TRUE`, `pre_check_date = Instant.now()`.
   - Lưu danh sách `kps` vào `precheck_status_datas`.
   - Nếu máy gửi đúp `PRECHECK` trong khi khay/trạm chưa thực hiện `AUTOLINK` → trả về mã `code = 22`.
2. **Pha 2 — `AUTOLINK`:**
   - Truy vấn `precheck_status` mới nhất theo `carrier_code` (`findFirstByCarrierCodeOrderByPreCheckDateDescIdDesc`).
   - Xác nhận `is_pre_check == TRUE`. Nếu chưa qua `PRECHECK` → chặn ngay.
   - Đối soát giá trị `kps` gửi lên ở `AUTOLINK` phải khớp với `precheck_status_datas` đã lưu ở pha `PRECHECK` (tránh tráo linh kiện giữa 2 pha).
3. **Pha 3 — `UPLOADDATA`:**
   - Lưu dữ liệu đo kiểm (`aoi_datas`, `screw_data`, `press_fit_datas`, `sn_details`, `sn_details_datas`) và đánh dấu hoàn tất bước (`PASS`/`FAIL`).

---

## 5. Hiện Trạng Tích Hợp Trong Codebase Hiện Tại

- **Backend (`AutolineControlServiceImpl.java`):**
  - Trong `getSfcContext(...)` (dòng 661–704): hệ thống gọi `precheckStatusRepository.findFirstByCarrierCodeOrderByPreCheckDateDescIdDesc(...)` để kiểm tra `isPreCheck == BooleanFlag.TRUE`.
  - Nếu đã qua `PRECHECK` (hoặc đã có giá trị keypart từ `sn_details_datas`), trường `sfcPrecheck` của từng keypart trong `SfcContextResponseDto` được gán `"PASSED"`, ngược lại là `"PENDING"`.
- **Frontend (`src/features/config/automation_line_control/`):**
  - Bảng `SfcKeypartsTable.jsx` hiển thị cột trạng thái **SFC Precheck** (`PASSED` / `PENDING`) cho từng linh kiện của sản phẩm/khay đang thao tác.
  - Trang `MachineConfigFormModal` / `StepConfig` quản lý cờ `isSfcPreCheck` cho từng bước công đoạn.

---

## 6. Điểm Mở Rộng & Lưu Ý Khi Triển Khai Đầy Đủ

1. **Tích hợp xác thực công nhân (`Operator` & `MachineSession`):** Theo đặc tả `OPERATOR_MANAGEMENT_AND_PRECHECK_WORKFLOW.md`, khi máy gọi `PRECHECK` có thể kiểm tra thêm `operator_code + password` và phiên trực `ACTIVE` tại `machine_id`.
2. **Đặt lại trạng thái sau khi hoàn tất hoặc `UNDO`/`RESET`:** Khi sản phẩm bị `UNDO` hoặc `RESET` chu kỳ trên ALABEL Helpers, cần dọn hoặc vô hiệu hóa phiên `precheck_status` cũ của khay/bước đó để máy có thể `PRECHECK` lại từ đầu mà không bị báo lỗi trùng (`code = 22`).
3. **Ghi nhận nhật ký (`ApiRequestLog` & `ErrorLog`):** Mọi lần `PRECHECK` thất bại nên ghi vào `error_logs` để hiển thị trên tab **Error Logs** của ALABEL Helpers.

---

## 7. Cách Tính Năng `Machine Configs` Quyết Định Luồng `PRECHECK`

**Có.** Toàn bộ hành vi của `PRECHECK` được quyết định trực tiếp bởi bộ cấu hình trong tính năng **Machine Config** (`src/features/config/machine`), cụ thể qua 3 lớp dữ liệu sau:

### 7.1. Định danh máy & trạng thái hoạt động (`machine_configs` — [MachineConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineConfig.java))

- Từ `stationIp` (hoặc `machineName`) máy gửi lên, hệ thống tra ra:
  - `isActive`: Nếu `false` → **Chặn ngay** (máy đang bị vô hiệu hóa).
  - Ngữ cảnh sản xuất: `productName`, `productType`, `lineName`, `groupName`, `step` để làm khóa tra cứu sang `step_configs` và `product_configs`.

### 7.2. Các cờ điều phối luồng trong Tab Routing Configs (`step_configs` — [StepConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/StepConfig.java))

Mỗi bước `step` được cấu hình trong `MachineConfigFormModal` mang các cờ quyết định trực tiếp nhánh rẽ của `PRECHECK`:

| Cờ cấu hình (`StepConfig`)                  | Tác động trực tiếp lên luồng `PRECHECK`                                                                                                                |
| :------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`isSfcPreCheck`** (`TRUE`/`FALSE`)        | Quyết định bước này **có bắt buộc gọi kiểm tra SFC PreCheck** hay không. Nếu `TRUE`, hệ thống đối soát trạng thái SFC trước khi cho phép kẹp/chạy máy. |
| **`isSfcStation`** (`TRUE`/`FALSE`)         | Xác định trạm có kết nối đồng bộ SFC hay chỉ chạy cục bộ.                                                                                              |
| **`isAutoLine`** (`TRUE`/`FALSE`)           | Xác định trạm thuộc dây chuyền tự động (áp dụng kiểm tra khay RFID & liên kết `PRECHECK` → `AUTOLINK`).                                                |
| **`resolveCarrierFromSN`** (`TRUE`/`FALSE`) | Nếu máy chỉ gửi `SN` mà không có `carrierCode`, khi bật cờ này hệ thống tự động suy ra `carrierCode` từ lịch sử `SN`.                                  |
| **`allowCarrierSwap`** (`TRUE`/`FALSE`)     | Cho phép hoặc chặn khi phát hiện `carrierCode` gửi lên khác với khay đã gắn ở bước trước.                                                              |
| **`allowFail`** (`TRUE`/`FALSE`)            | Nếu `FALSE`, khi lần chạy ở bước trước có kết quả `FAIL` → `PRECHECK` **chặn ngay**; nếu `TRUE` → vẫn cho phép đi tiếp/rework.                         |
| **`sfcTriggerStep` & `sfcOnlyPass`**        | Chỉ định step kích hoạt gửi SFC và điều kiện chỉ kích hoạt khi kết quả đạt `PASS`.                                                                     |
| **`mainKey`**                               | Tên khóa định danh chính (keypart/SN) bắt buộc phải có mặt trong `kps` ở pha `PRECHECK`.                                                               |
| **`twinStep`**                              | Nếu khác `0`, cho phép sản phẩm đi vào `step` hoặc `twinStep` tương đương mà không bị báo lỗi sai routing.                                             |

### 7.3. Danh sách khóa kiểm tra trong Tab Validation Keys (`product_configs` — [ProductConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ProductConfig.java))

- Dựa vào `(productName, productType, step, groupName)`, hệ thống lấy toàn bộ danh sách `ProductConfig` đang kích hoạt (`isActive = TRUE`) để kiểm tra xem payload `kps` máy gửi lên ở pha `PRECHECK` có đủ khóa và đúng quy tắc dữ liệu hay không.

---

## 8. Bảng Đối Chiếu Mã Lỗi Thực Tế Trong Luồng `PRECHECK` (Từ `error_code_guide_V4 (1).xlsx`)

Dựa trên tài liệu mã lỗi sản xuất thực tế (`SFC Error Codes Map`), từng bước kiểm tra trong luồng `PRECHECK` sẽ trả về các mã lỗi tương ứng dưới đây:

### 8.1. Nhóm Lỗi Kiểm Tra Ngữ Cảnh & Cấu Hình Máy (`MachineConfig` / `ProductConfig`)

| Mã lỗi (`code`) | Điều kiện kích hoạt trong `PRECHECK`                                                            | Hướng xử lý                                          |
| :-------------- | :---------------------------------------------------------------------------------------------- | :--------------------------------------------------- |
| **`1`**         | `ipAddress` hoặc JSON rỗng, hoặc lỗi định tuyến (IP thuộc công đoạn X nhưng gọi ở công đoạn Y). | Kiểm tra lại LAN, payload và cấu hình IP trạm.       |
| **`2`**         | `ipAddress` chưa được khai báo trong `machine_configs` / `step_configs`.                        | Khai báo bổ sung IP máy trạm trên hệ thống.          |
| **`3`**         | Sản phẩm `[Model]` chưa được cấu hình phím linh kiện (`ProductConfig`) tại trạm này.            | Bổ sung `KeyName` cho Model trong `product_configs`. |
| **`14`**        | Lỗi ngoại lệ SQL Server / Stored Procedure (`[ProcedureName]` dòng `[Line]`).                   | Kiểm tra SQL Error Log.                              |

### 8.2. Nhóm Lỗi Khay (`Carrier` & `CarrierConfig`)

| Mã lỗi (`code`) | Điều kiện kích hoạt trong `PRECHECK`                                                                                                                                                    | Hướng xử lý                                                                         |
| :-------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| **`4`**         | `carrierCode` bị trống.                                                                                                                                                                 | Kiểm tra đầu đọc barcode / tem khay.                                                |
| **`25`**        | **Hết tuổi thọ khay:** `CurrentCycleCount >= MaxCycleCount` trong `carrier_configs`.                                                                                                    | Đưa khay về TE/Tooling bảo dưỡng và reset chu trình.                                |
| **`26`**        | **Quá hạn kiểm định / Chưa kiểm định đầu ca / Bị khóa:** Khay `LOCKED`, quá `MaxIntervalHours` hoặc chưa kiểm định theo `FixedScheduleTimes` (07:30, 19:30) → chuyển `NEED_INSPECTION`. | QA/Kỹ thuật kiểm định dung sai và gọi `Shared_ConfirmCarrierInspection` để mở khóa. |

### 8.3. Nhóm Lỗi Routing & Trạng Thái Sản Phẩm (`StepConfig` & `SnDetail`)

| Mã lỗi (`code`) | Điều kiện kích hoạt trong `PRECHECK`                                                                         | Hướng xử lý                                                         |
| :-------------- | :----------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------ |
| **`0`**         | **Bỏ qua trạm song song (Twin Step):** Sản phẩm đã hoàn thành ở trạm đối ứng (`twinStep`).                   | Không phải lỗi; cho khay đi thẳng sang trạm tiếp theo.              |
| **`5`**         | Sản phẩm chưa qua trạm trước hoặc lần chạy trước bị `FAIL` (khi `allowFail = FALSE`).                        | Trả khay về trạm trước hoặc đưa sang khu vực RE / Undo.             |
| **`6`**         | Sản phẩm đang trong chu trình chưa hoàn thành nhưng lại quét vào `Step 1`.                                   | Chuyển khay sang trạm Undo thực hiện `RESET` về Step 1.             |
| **`11`**        | `Serial Number` không khớp (`Carrier` đang gắn với `SN_X` nhưng gửi `SN_Y`, khi `allowCarrierSwap = FALSE`). | Kiểm tra tráo nhầm sản phẩm/khay hoặc dùng trạm `AllowCarrierSwap`. |
| **`22`**        | **Double-call PreCheck:** Máy gọi `PRECHECK` 2 lần liên tiếp cho cùng 1 khay khi chưa `AUTOLINK`.            | Client bỏ qua cảnh báo và chạy tiếp sang `AUTOLINK`.                |

### 8.4. Nhóm Lỗi Kiểm Tra Linh Kiện (`kps` & `ProductConfig`)

| Mã lỗi (`code`) | Điều kiện kích hoạt trong `PRECHECK`                                                     | Hướng xử lý                                             |
| :-------------- | :--------------------------------------------------------------------------------------- | :------------------------------------------------------ |
| **`12`**        | Thiếu dữ liệu bắt buộc (`KeyName` có `IsRequire = 1`).                                   | Quét bổ sung đầy đủ tem linh kiện bắt buộc.             |
| **`13`**        | `KeyName` gửi lên (`Val_Curr`) không khớp với giá trị đã khóa ở trạm trước (`Val_Prev`). | Đối chiếu lại tem trên sản phẩm thực tế với trạm trước. |
| **`15`**        | Giá trị `KEY_VALUE` của `KEY_NAME` đã từng được liên kết cho một sản phẩm khác trước đó. | Thay linh kiện mới có barcode duy nhất.                 |
| **`20`**        | Trùng lặp cùng 1 giá trị quét cho 2 khóa khác nhau (`KEY_A` và `KEY_B`) trong 1 payload. | Quét riêng đúng tem của từng vị trí linh kiện.          |

### 8.5. Nhóm Lỗi SFC / MES PreCheck (`code = 101` — Khi `StepConfig.isSfcPreCheck = TRUE`)

| Mã lỗi SFC                    | Ý nghĩa trong pha `PRECHECK`                                                                       |
| :---------------------------- | :------------------------------------------------------------------------------------------------- |
| **`MES_10120`**               | Không tìm thấy `SN` trong bảng `R107` của SFC MES (chưa Input trạm 1 hoặc chưa có MO).             |
| **`MES_10011`**               | Quét sai trạm (`WIP GROUP` trên SFC khác với `MY GROUP` hiện tại).                                 |
| **`MES_10033` / `MES_10020`** | Sai mã linh kiện / chưa setup `CONFIG12` hoặc sai định dạng KPS.                                   |
| **`MES_10001` / `BOM COUNT`** | Số lượng KPS đã liên kết hoặc gửi lên không đủ so với `CONFIG12` / `BOM`.                          |
| **`MES_10091`**               | Linh kiện con (`SN_WIP`) chưa hoàn thành lưu trình trước đó hoặc chưa nhập kho (`NOT IS STOCKIN`). |
| **`MES_10080` / `MES_10085`** | Trùng KPS đã link trên `R108` hoặc bị đúp trong bảng tạm `C_TEMP_KEYPART_T`.                       |
| **`MES_10007`**               | `SN` đã có cờ lỗi `R_`, bắt buộc chuyển sang khu vực `RE` sửa chữa.                                |
| **`IP CHUA DC THIET LAP`**    | IP/HostName máy trạm chưa khai báo trên hệ thống SFC.                                              |
| **`DAO.LinkKpsAsync Fail`**   | Lỗi kết nối mạng / Token tới dịch vụ SFC Adapter.                                                  |

### 8.6. Mã Lỗi Liên Kết Sang Pha `AUTOLINK` & `UPLOADDATA`

- **`7`**: Khay chưa qua `PRECHECK` tại trạm này (bắt buộc chạy `PRECHECK` trước `AUTOLINK`).
- **`21`**: Giá trị `kps` gửi ở `AUTOLINK` (`LinkVal`) không khớp với `precheck_status_datas` (`PreCheckVal`).
- **`16` / `18` / `24`**: Kết quả kiểm tra `FAIL` / lỗi lực siết vít (`SCREW FAIL`) / lỗi lực nhấn (`PRESSFIT FAIL`).

---

## 9. Chi Tiết Luồng `UPLOADDATA` (Gửi Dữ Liệu Đo Kiểm Sau Gia Công)

### 9.1. Vai Trò & Điều Kiện Kích Hoạt
- `UPLOADDATA` được máy/trạm gọi **sau khi gia công hoặc đo kiểm xong** để gửi kết quả (`PASS`/`FAIL`), thời gian chu kỳ (`cycletime`), mã lỗi (`errorcode`) và dữ liệu chi tiết (`aoidata`, `screwdata`, `pressfitdata`).
- Hành vi của pha này được điều khiển bởi **`StepConfig.uploadDataMode`** (cấu hình trong `Machine Config → Tab Routing Configs`) kết hợp với `isSfcStation`, `sfcOnlyPass`, `sfcTriggerStep`.

### 9.2. Các Bước Xử Lý Chi Tiết Trong `UPLOADDATA`
1. **Xác thực ngữ cảnh trạm (`MachineConfig` & `StepConfig`):**
   - Kiểm tra `stationIp` / `machineName` hợp lệ, `isActive = true` (nếu sai → `code = 1` hoặc `2`).
   - Đọc `uploadDataMode` của bước hiện tại để xác định chế độ ghi đè / cập nhật hay tạo mới bản ghi `sn_details`.
2. **Kiểm tra thông số kỹ thuật chuyên dụng (nếu có):**
   - **Máy siết vít (`screwdata`):** Đối chiếu lực siết (Torque) và góc quay (Angle) với cấu hình trong **`ScrewConfig`** (`screw_configs`). Nếu vượt ngưỡng → trả về **`code = 18` (`SCREW FAIL`)**.
   - **Máy ép (`pressfitdata`):** Đối chiếu lực nhấn (Force), hành trình (Distance) và thời gian giữ (Time) với **`PressFitConfig`** (`press_fit_configs`). Nếu không đạt → trả về **`code = 24` (`PRESSFIT FAIL`)**.
   - **Kết quả tổng thể `result = FAIL`:** Trả về **`code = 16`** và ghi chi tiết vào **`error_logs`**.
3. **Lưu dữ liệu gia công & đo kiểm:**
   - Ghi/cập nhật bảng **`sn_details`** (`status`, `pass_qty`/`fail_qty`, `cycle_time`, `error_code`, `in_station_time`).
   - Lưu `kps` vào **`sn_details_datas`**.
   - Lưu dữ liệu đo kiểm chi tiết vào bảng chuyên dụng tương ứng: **`aoi_datas`**, **`screw_data`**, **`press_fit_datas`**.
4. **Đồng bộ sang hệ thống SFC / IT MES (nếu `isSfcStation = TRUE`):**
   - Kiểm tra cờ **`sfcOnlyPass`** (hoặc `send_sfc_on_pass_only`): nếu bật thì **chỉ đẩy lên SFC khi `result = PASS`**; nếu `FAIL` thì chỉ lưu nội bộ AutoLine + `error_logs`.
   - Kiểm tra `sfcTriggerStep`: chỉ gọi SFC (`InsertTestResult` / `LinkKps`) khi đạt đúng bước kích hoạt. Nếu SFC từ chối → trả về **`code = 101`**.
5. **Cập nhật vòng đời khay (`carriers`):**
   - Tăng `current_cycle_count` và `total_cycle_count` cho khay đang mang sản phẩm; nếu chạm ngưỡng bảo trì/giới hạn trong `carrier_configs` → cập nhật trạng thái khay để chặn ở lần `PRECHECK` tiếp theo (`code = 25` / `26`).

---

## 10. Chi Tiết Luồng `AUTOLINK` (Liên Kết Khay, Sản Phẩm & Lưu Dữ Liệu Công Đoạn)

### 10.1. Vai Trò & Điều Kiện Tiên Quyết
- `AUTOLINK` là pha thực thi chính sau khi máy đã qua `PRECHECK` và hoàn tất lắp ráp / gá đặt linh kiện tại trạm.
- **Bắt buộc:** Phải có phiên `precheck_status` hợp lệ (`is_pre_check = TRUE`) tại trạm/khay hiện tại (nếu chưa qua `PRECHECK` → trả về **`code = 7`**).

### 10.2. Các Bước Xử Lý Chi Tiết Trong `AUTOLINK`
1. **Xác nhận phiên `PRECHECK` (`precheck_status`):**
   - Truy vấn `precheckStatusRepository.findFirstByCarrierCodeOrderByPreCheckDateDescIdDesc(carrierCode)`.
   - Kiểm tra `isPreCheck == BooleanFlag.TRUE`. Nếu không có hoặc `FALSE` → chặn ngay với **`code = 7`**.
2. **Đối soát dữ liệu `kps` giữa `PRECHECK` và `AUTOLINK` (`precheck_status_datas`):**
   - So sánh các cặp `(idKey, value)` gửi lên ở `AUTOLINK` với dữ liệu đã lưu trong `precheck_status_datas` ở pha `PRECHECK`.
   - Nếu có sự sai lệch (tráo linh kiện giữa 2 pha) → chặn ngay với **`code = 21`**.
   - Nếu có linh kiện trùng với sản phẩm khác đã link trước đó → trả về **`code = 15`**.
3. **Liên kết hoặc Đổi khay (`link_carriers`, `link_carrier_datas`, `carrier_swap_history`):**
   - **Trạm đầu vào (Step 1):** Tạo bản ghi liên kết `carrierCode ↔ serialNumber` trong `link_carriers` và lưu chi tiết key vào `link_carrier_datas`.
   - **Các trạm giữa chuyền (`resolveCarrierFromSN`):** Nếu máy chỉ gửi `carrierCode` (không gửi `SN`), hệ thống tự tra `link_carriers` để lấy `serialNumber` đang gắn trên khay. Nếu `SN` gửi lên khác với `SN` đang gắn trên khay (khi `allowCarrierSwap = FALSE`) → trả về **`code = 11`**.
   - **Trạm lật mặt / đổi khay (`StepConfig.allowCarrierSwap = TRUE`):** Cập nhật `newCarrierCode` cho `serialNumber` trong `link_carriers` và ghi nhận lịch sử chuyển khay vào `carrier_swap_history`.
4. **Lưu dữ liệu gia công & đo kiểm (`sn_details`, `sn_details_datas`, bảng chuyên dụng):**
   - Ghi nhận lượt chạy vào `sn_details` (`status`, `passQty`/`failQty`, `cycleTime`, `errorCode`, `inStationTime`).
   - Lưu toàn bộ `kps` vào `sn_details_datas`.
   - Lưu dữ liệu đo kiểm mở rộng vào `aoi_datas`, `screw_data`, `press_fit_datas` (kiểm tra ngưỡng vít/ép; nếu lỗi → `code = 18` / `24`, nếu `FAIL` → `code = 16` và ghi `error_logs`).
5. **Đồng bộ sang SFC / IT MES (nếu `StepConfig.isSfcStation = TRUE`):**
   - Kiểm tra `sfcOnlyPass`: nếu bật thì chỉ đẩy sang SFC khi `result = PASS`.
   - Gom các keypart có `isSfc = TRUE` trong `product_configs` để gọi SFC (`InsertSN` / `CheckKeyParts` / `InsertTestResult`). Nếu SFC báo lỗi → trả về **`code = 101`**.
6. **Cập nhật chu kỳ khay (`carriers`):**
   - Tăng `current_cycle_count` và `total_cycle_count`; nếu chạm ngưỡng trong `carrier_configs` → cập nhật trạng thái khay (`WARNING` / `LOCKED` / `NEED_INSPECTION`) cho lần `PRECHECK` tiếp theo.

---

## 11. Sơ Đồ Luồng Tổng Hợp 3 Pha (`PRECHECK` → `AUTOLINK` → `UPLOADDATA`)

```mermaid
flowchart TD
    Start(["Máy / Trạm gửi Request<br/>(data_type: PRECHECK | AUTOLINK | UPLOADDATA)"]) --> CheckCfg{"1. Kiểm tra MachineConfig<br/>& isActive (Code 1, 2, 3)"}
    CheckCfg -- "Không hợp lệ" --> ErrCfg["Trả lỗi cấu hình (Code 1, 2, 3)"]
    CheckCfg -- "Hợp lệ" --> RouteType{"Phân nhánh theo data_type"}

    %% ================= PHA 1: PRECHECK =================
    RouteType -- "PRECHECK" --> P1_Carrier{"Kiểm tra Carrier & Vòng đời<br/>(Code 4, 25, 26)"}
    P1_Carrier -- "Khay lỗi / Khóa / Hết hạn" --> ErrP1["Chặn PreCheck (Code 4, 25, 26)"]
    P1_Carrier -- "OK" --> P1_Step{"Kiểm tra StepConfig, Routing,<br/>TwinStep & allowFail (Code 0, 5, 6, 11)"}
    P1_Step -- "Sai routing / Lỗi trước" --> ErrP2["Chặn PreCheck (Code 5, 6, 11)"]
    P1_Step -- "OK" --> P1_Kps{"Kiểm tra Keyparts (kps) & SFC PreCheck<br/>(Code 12, 13, 15, 20, 101)"}
    P1_Kps -- "Lỗi KPS / SFC" --> ErrP3["Chặn PreCheck (Code 12..20, 101)"]
    P1_Kps -- "OK" --> P1_Dup{"Đã PreCheck mà chưa AutoLink?"}
    P1_Dup -- "Có (Double-call)" --> WarnDup["Cảnh báo Code 22 (Cho chạy tiếp)"]
    P1_Dup -- "Chưa" --> P1_Save["Lưu precheck_status (is_pre_check = TRUE)<br/>& precheck_status_datas"]
    P1_Save --> Done1(["Trả OK (Code 0): Máy bắt đầu gia công"])

    %% ================= PHA 2: AUTOLINK =================
    RouteType -- "AUTOLINK" --> A1_Pre{"Đã có precheck_status = TRUE?"}
    A1_Pre -- "Chưa PreCheck" --> ErrA1["Chặn AutoLink (Code 7)"]
    A1_Pre -- "Đã qua" --> A2_Match{"Đối soát kps với precheck_status_datas<br/>(Code 15, 21)"}
    A2_Match -- "Lệch / Trùng KPS" --> ErrA2["Chặn AutoLink (Code 15, 21)"]
    A2_Match -- "Khớp" --> A3_Link["Liên kết / Đổi khay<br/>(link_carriers, carrier_swap_history)"]
    A3_Link --> A4_Save["Lưu sn_details, sn_details_datas<br/>& aoi_datas / screw_data / press_fit_datas"]
    A4_Save --> SharedEnd

    %% ================= PHA 3: UPLOADDATA =================
    RouteType -- "UPLOADDATA" --> U1_Mode{"Đọc StepConfig.uploadDataMode<br/>& kiểm tra thông số đo"}
    U1_Mode --> U2_Spec{"Kiểm tra ScrewConfig / PressFitConfig<br/>& Result (Code 16, 18, 24)"}
    U2_Spec -- "FAIL / Lỗi lực vít / Lỗi lực ép" --> U_Fail["Ghi error_logs & sn_details (FAIL)"]
    U2_Spec -- "PASS" --> U_Pass["Lưu sn_details (PASS), sn_details_datas<br/>& aoi_datas / screw_data / press_fit_datas"]
    U_Fail --> SharedEnd
    U_Pass --> SharedEnd

    %% ================= HẬU XỬ LÝ CHUNG (AUTOLINK + UPLOADDATA) =================
    SharedEnd{"StepConfig.isSfcStation = TRUE?"} -- "Có" --> CheckPassOnly{"sfcOnlyPass = TRUE & FAIL?"}
    CheckPassOnly -- "Đúng (Bỏ qua SFC)" --> UpdateCycle
    CheckPassOnly -- "Đẩy SFC" --> CallSfc{"Gọi SFC Adapter<br/>(InsertSN / CheckKPS / InsertResult)"}
    CallSfc -- "Lỗi SFC" --> ErrSfc["Trả lỗi SFC (Code 101)"]
    CallSfc -- "OK" --> UpdateCycle
    SharedEnd -- "Không" --> UpdateCycle["Cập nhật chu kỳ khay (carriers)<br/>& cảnh báo nếu chạm ngưỡng"]
    UpdateCycle --> DoneAll(["Hoàn tất (Code 0)"])
```
