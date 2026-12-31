# Kế Hoạch Triển Khai Tính Năng API Check Progress

Tài liệu này mô tả chi tiết thiết kế và kế hoạch triển khai API **Check Progress** dựa trên đặc tả 3 chế độ tra cứu (`CHECK CARRIER CODE`, `CHECK SERIAL NUMBER`, `CHECK KPS`) và cấu trúc database/codebase hiện tại của dự án (`EnterpriseProject`).

---

## 1. Mục Tiêu & Phạm Vi

- Cung cấp 1 API thống nhất cho máy móc / trạm sản xuất (hoặc client) tra cứu nhanh tiến trình hoàn thiện của sản phẩm theo **Carrier Code**, **Serial Number**, hoặc **Keypart Value (KPS)**.
- Trả về đầy đủ thông tin:
  - `SERIAL NUMBER`
  - `CARRIER CODE`
  - `MAX STEP` (tổng số step theo nhóm `productType`)
  - `REAL STEP`
  - `CURRENT STEP`
  - `ERROR STEP`
  - `ERROR CODE`
  - `SCREW FAIL POSITION`
  - `IS COMPLETED`
  - Danh sách các **Keypart gửi lên SFC** (`is_sfc = 1`) đã được link ở các trạm trước đó (`sn_details_datas` join `product_configs`)

---

## 2. Đặc Tả API Contract

### 2.1. Endpoint Đề Xuất

- **Method & Path**: `POST /api/machines/automation/autoApiCheckProgress`
- **Content-Type**: `application/json`
- **Authentication**: Đưa vào danh sách `permitAll()` trong `WebSecurityConfig.java` nếu máy trong xưởng gọi trực tiếp không kèm JWT (tương tự `/api/machine-status/*/status`).

### 2.2. Request Body (3 Chế Độ Tra Cứu)

Client/Máy gửi lên mảng `kps` chứa danh sách `{ "kpname", "kpvalue" }`:

#### Chế độ 1: `CHECK CARRIER CODE`

```json
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "{need scan}" },
    { "kpname": "PRODUCT NAME", "kpvalue": "..." },
    { "kpname": "PRODUCT TYPE", "kpvalue": "..." }
  ]
}
```

#### Chế độ 2: `CHECK SERIAL NUMBER`

```json
{
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "{need scan}" },
    { "kpname": "PRODUCT NAME", "kpvalue": "..." },
    { "kpname": "PRODUCT TYPE", "kpvalue": "..." }
  ]
}
```

#### Chế độ 3: `CHECK KPS`

```json
{
  "kps": [
    { "kpname": "KPVALUE", "kpvalue": "{need scan}" },
    { "kpname": "PRODUCT NAME", "kpvalue": "..." },
    { "kpname": "PRODUCT TYPE", "kpvalue": "..." }
  ]
}
```

### 2.3. Response Body Chuẩn

```json
{
  "code": 0,
  "message": "...",
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "..." },
    { "kpname": "CARRIER CODE", "kpvalue": "..." },
    { "kpname": "MAX STEP", "kpvalue": "..." },
    { "kpname": "REAL STEP", "kpvalue": "..." },
    { "kpname": "CURRENT STEP", "kpvalue": "..." },
    { "kpname": "ERROR STEP", "kpvalue": "..." },
    { "kpname": "ERROR CODE", "kpvalue": "..." },
    { "kpname": "SCREW FAIL POSITION", "kpvalue": "positon_1, positon_2,..." },
    { "kpname": "IS COMPLETED", "kpvalue": "true/false" },
    { "kpname": "<SFC_KEYPART_NAME_1>", "kpvalue": "..." },
    { "kpname": "<SFC_KEYPART_NAME_2>", "kpvalue": "..." }
  ]
}
```

> [!IMPORTANT]
> **Lưu ý về cấu trúc Response (`code` vs `status`)**:
> Class `APIResponse.java` hiện có trong project đang dùng field `status` (`status`, `message`, `kps`). Trong khi đặc tả ảnh yêu cầu field `code` (`code`, `message`, `kps`).
> **Đề xuất**: Tạo DTO riêng `CheckProgressResponse` với 3 field `code`, `message`, `kps` để khớp 100% với đặc tả của máy, không làm ảnh hưởng các API cũ đang dùng `APIResponse`.

---

## 3. Luồng Xử Lý Backend Chi Tiết

```mermaid
flowchart TD
    A["Nhận Request { kps }"] --> B["Parse kps (case-insensitive):\nPRODUCT NAME, PRODUCT TYPE,\nCARRIER CODE / SERIAL NUMBER / KPVALUE"]
    B --> C{"Xác định chế độ tra cứu"}
    C -->|"Có SERIAL NUMBER"| D1["Mode: SERIAL_NUMBER\nTìm Carrier đang gắn từ link_carriers / sn_details"]
    C -->|"Có CARRIER CODE"| D2["Mode: CARRIER_CODE\nTra link_carriers -> lấy SERIAL NUMBER\n(fallback sn_details mới nhất)"]
    C -->|"Có KPVALUE"| D3["Mode: KPS\nTra sn_details_datas (value = KPVALUE)\n-> join sn_details lấy SN & Carrier"]
    C -->|"Thiếu cả 3"| E1["Trả lỗi: code != 0\n(Thiếu mã định danh tra cứu)"]

    D1 & D2 & D3 --> F{"Tìm thấy Serial Number?"}
    F -->|"Không"| E2["Trả lỗi: code != 0\n(Không tìm thấy SN/Carrier/Keypart trong hệ thống)"]
    F -->|"Có"| G["Xác định Product Name & Product Type\n(ưu tiên từ request, fallback từ sn_details mới nhất)"]

    G --> H["Tính MAX STEP từ machine_configs / step_configs\ntheo (productName, productType)"]
    H --> I["Truy vấn lịch sử sn_details của SN:\n- REAL STEP (step mới nhất)\n- CURRENT STEP (step hiện tại / đã PASS cao nhất)"]
    I --> J["Truy vấn screw_datas của SN:\nLọc result != PASS -> gom position lỗi\nFormat: 'positon_1, positon_2'"]
    J --> K["Xác định IS COMPLETED:\ntrue nếu đã PASS tại MAX STEP, ngược lại false"]
    K --> L["Trả về CheckProgressResponse\n(code: 0, message, kps 7 phần tử)"]
```

### 3.1. Chi tiết cách tính từng trường đầu ra

| `kpname`               | Nguồn dữ liệu & Logic tính toán                                                                                                                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SERIAL NUMBER`        | - Mode `SERIAL_NUMBER`: lấy từ input.<br>- Mode `CARRIER_CODE`: lấy từ `link_carriers.serial_number` (hoặc `sn_details` mới nhất theo `carrier_code`).<br>- Mode `KPS`: lấy từ `sn_details.serial_number` thông qua `sn_details_datas.id_sn_detail`.                     |
| `CARRIER CODE`         | - Mode `CARRIER_CODE`: lấy từ input.<br>- Mode `SERIAL_NUMBER` / `KPS`: tra `link_carriers` theo `serial_number`, nếu không có thì lấy `carrier_code` từ bản ghi `sn_details` mới nhất.                                                                                  |
| `MAX STEP`             | `COUNT(DISTINCT step)` trong bảng `machine_configs` (fallback `step_configs`) lọc theo `product_name` và `product_type` (tổng số step theo nhóm `product_type`).                                                                                                         |
| `REAL STEP`            | `step` của bản ghi `sn_details` mới nhất (`ORDER BY in_station_time DESC, id DESC`) của `serial_number` (thuộc `product_name`, `product_type`).                                                                                                                          |
| `CURRENT STEP`         | `step` của bản ghi đạt trạng thái `PASS` mới nhất (`ORDER BY in_station_time DESC, id DESC`) trong `sn_details`. Nếu chưa có step nào `PASS` thì trả `"0"`.                                                                                                              |
| `ERROR STEP`           | `step` của bước bị lỗi (`status != PASS` hoặc `error_code` khác rỗng) ở trạng thái mới nhất của từng step. Nếu không có lỗi trả `""`.                                                                                                                                    |
| `ERROR CODE`           | `error_code` (fallback `status` / `"FAIL"`) của bước bị lỗi tương ứng với `ERROR STEP`. Nếu không có lỗi trả `""`.                                                                                                                                                       |
| `SCREW FAIL POSITION`  | Truy vấn `screw_datas` theo `serial_number` (hoặc `id_sn_detail` của lần chạy siết ốc gần nhất chưa đạt), lọc các dòng có `result` khác `"PASS"` (ví dụ `"FAIL"` / `"NG"`), nối các `position` bằng `", "` (ví dụ: `"positon_1, positon_2"`). Nếu không có lỗi trả `""`. |
| `IS COMPLETED`         | `"true"` nếu `CURRENT STEP >= MAX STEP` (và bản ghi tại `MAX STEP` có `status = 'PASS'`, không còn lỗi siết ốc ở lần chạy cuối); ngược lại trả `"false"`.                                                                                                                |
| `Keyparts đã link SFC` | Truy vấn `sn_details_datas` của các lượt chạy trong `sn_details` kết hợp `product_configs` (`is_sfc = TRUE`), lấy các cặp `{ kpname: key_name, kpvalue: value }` mới nhất (loại bỏ giá trị rỗng và các key chuẩn ở trên) để nối vào mảng `kps`.                          |

### 3.2. Quy tắc format trường `message` (Song ngữ Việt - Trung)

Thứ tự ưu tiên kiểm tra trạng thái để sinh chuỗi `message`:

| Trạng thái                       | Điều kiện                                                                                                  | Format `message`                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Không tìm thấy lịch sử**    | Không tìm thấy `SERIAL NUMBER` hoặc không có dữ liệu trong `sn_details`                                    | - Mode `CARRIER CODE`: `"KHONG TIM THAY LICH SU SAN XUAT CUA CARRIER CODE [Mã carrier code]! 未找到载具码 [Mã carrier code] 的生产历史!"`<br>- Mode `SERIAL NUMBER`: `"KHONG TIM THAY LICH SU SAN XUAT CUA SERIAL NUMBER [Mã SN]! 未找到序列号 [Mã SN] 的生产历史!"`<br>- Mode `KPVALUE`: `"KHONG TIM THAY LICH SU SAN XUAT CUA KPVALUE [Mã KP]! 未找到物料码 [Mã KP] 的生产历史!"` |
| **2. Có bước bị FAIL**           | Trong chu trình hiện tại có bước có trạng thái `FAIL` / lỗi (`error_code` khác rỗng hoặc `status != PASS`) | `"SAN PHAM [serial number] BI LOI TAI STEP X (MA LOI: Y)! 产品 [serial number] 在 STEP X 发生异常（错误代码：Y) DANG O STEP Z/MAX STEP T"`<br>_(Trong đó: `X` = step bị lỗi, `Y` = `errorCode`, `Z` = `CURRENT STEP`, `T` = `MAX STEP`)_                                                                                                                                            |
| **3. Hoàn thành chu trình**      | `IS COMPLETED = "true"` (đã `PASS` đủ đến `MAX STEP`)                                                      | `"SAN PHAM [serial number] DA HOAN THANH CHU TRINH! 产品 [serial number] 已完成流程！"`                                                                                                                                                                                                                                                                                             |
| **4. Chưa hoàn thành chu trình** | Chưa đạt `MAX STEP` (`IS COMPLETED = "false"`) và không có bước fail                                       | `"SAN PHAM [serial number] CHUA HOAN THANH CHU TRINH. DANG O STEP X / MAX STEP Y 产品 [serial number] 未完成流程，当前位于 STEP X / MAX STEP Y！"`<br>_(Trong đó: `X` = `CURRENT STEP`, `Y` = `MAX STEP`)_                                                                                                                                                                          |

---

## 4. Điểm Cần Xác Nhận Trước Khi Code

1. **Ý nghĩa phân biệt `REAL STEP` và `CURRENT STEP`**:
   - Theo `PRECHECK_FLOW_ANALYSIS.md` (`Shared_GetSnProgress`), có 2 cách hiểu phổ biến:
     - **Cách A**: `REAL STEP` = step ở bản ghi `sn_details` mới nhất (kể cả đang `FAIL`), còn `CURRENT STEP` = step cao nhất đã `PASS` (hoặc step tiếp theo cần chạy).
     - **Cách B**: `CURRENT STEP` = step hiện tại đang đứng trong `sn_details`, còn `REAL STEP` = step thực tế đã hoàn thành hợp lệ (hoặc đếm số step đã đi qua).
   - Cần xác nhận lại theo logic SP `[AutoLine].[Shared_GetSnProgress]` / `[AutoLine].[Shared_GetSnProgressByKp]` trong SQL Server hiện tại của bạn.
2. **Giá trị `code` khi `IS COMPLETED = "false"`**:
   - Nếu API này là **API tra cứu thuần túy** cho máy đọc trạng thái: luôn trả `code: 0` khi tìm thấy dữ liệu, và máy tự đọc `IS COMPLETED` (`"true"` / `"false"`) cùng `SCREW FAIL POSITION`.
   - Nếu API này dùng như **cổng chặn Precheck** (theo `error_code_guide_V4`, mã `23`): khi `IS COMPLETED = "false"` có trả `code: 23` hay vẫn trả `code: 0`?
3. **Cách lấy `SCREW FAIL POSITION` khi SN đã được siết lại (rework/retry)**:
   - Chỉ lấy `position` lỗi của **lần chạy siết ốc mới nhất** (`MAX(id_sn_detail)` tại trạm screw), hay lấy toàn bộ lỗi chưa được pass lại? Đề xuất chỉ lấy các vị trí vẫn đang lỗi ở lần `id_sn_detail` siết ốc gần nhất (hoặc theo trạng thái mới nhất của từng `position`).

---

## 5. Danh Sách File Dự Kiến Tạo / Chỉnh Sửa (Backend)

| Thành phần       | File dự kiến                                                                                                                                                         | Mô tả                                                                                                                                                                  |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Request DTO**  | `payload/input/CheckProgressRequest.java`                                                                                                                            | Nhận `List<KpsDto> kps`.                                                                                                                                               |
| **Response DTO** | `payload/output/CheckProgressResponse.java`                                                                                                                          | Trả `{ code, message, kps }`.                                                                                                                                          |
| **Service**      | `service/CheckProgressService.java` (hoặc tích hợp vào `AutolineService`)                                                                                            | Xử lý 3 mode (`CARRIER CODE`, `SERIAL NUMBER`, `KPVALUE`), tính `MAX/REAL/CURRENT STEP`, `SCREW FAIL POSITION`, `IS COMPLETED`.                                        |
| **Repositories** | - `SnDetailRepository.java`<br>- `SnDetailDataRepository.java`<br>- `LinkCarrierRepository.java`<br>- `MachineConfigRepository.java`<br>- `ScrewDataRepository.java` | Bổ sung các query tìm SN theo `kpvalue`, `MAX(step)` theo `productName` + `productType`, bản ghi `sn_details` mới nhất, và danh sách `position` fail từ `screw_datas`. |
| **Controller**   | `controller/MachineAutomationController.java` _(mới, `@RequestMapping("/api/machines/automation")`)_                                                                 | Thêm endpoint `@PostMapping("/autoApiCheckProgress")`.                                                                                                                 |
| **Security**     | `security/WebSecurityConfig.java`                                                                                                                                    | Cấu hình `permitAll()` cho endpoint `/api/machines/automation/autoApiCheckProgress` (nếu máy gọi trực tiếp không qua login JWT).                                       |

---

## 6. Test Cases Mẫu (Postman / cURL)

### Test 1: Check theo Carrier Code

```json
POST /api/machines/automation/autoApiCheckProgress
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8619-001" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "SWB SA_1" }
  ]
}
```

### Test 2: Check theo Serial Number

```json
POST /api/machines/automation/autoApiCheckProgress
{
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "SN8839210492-NV" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "SWB SA_1" }
  ]
}
```

### Test 3: Check theo KPS (Keypart)

```json
POST /api/machines/automation/autoApiCheckProgress
{
  "kps": [
    { "kpname": "KPVALUE", "kpvalue": "KP-123456789" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "SWB SA_1" }
  ]
}
```

### Kết quả kỳ vọng (Ví dụ sản phẩm chưa hoàn thành, có lỗi siết ốc)

```json
{
  "code": 23,
  "message": "SAN PHAM SN8839210492-NV CHUA HOAN THANH CHU TRINH. DANG O STEP 5 / MAX STEP 10 产品 SN8839210492-NV 未完成流程，当前位于 STEP 5 / MAX STEP 10！",
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "SN8839210492-NV" },
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8619-001" },
    { "kpname": "MAX STEP", "kpvalue": "10" },
    { "kpname": "REAL STEP", "kpvalue": "6" },
    { "kpname": "CURRENT STEP", "kpvalue": "5" },
    { "kpname": "ERROR STEP", "kpvalue": "" },
    { "kpname": "ERROR CODE", "kpvalue": "" },
    { "kpname": "SCREW FAIL POSITION", "kpvalue": "position_1, position_3" },
    { "kpname": "IS COMPLETED", "kpvalue": "false" },
    { "kpname": "PCBA_SN", "kpvalue": "PCBA-998877" }
  ]
}
```
