# Kịch Bản Test Case — API Check Progress

Tài liệu tổng hợp các kịch bản kiểm thử (Postman / cURL / QA) cho API **Check Progress** (`POST /api/machines/automation/autoApiCheckProgress`) dựa trên logic đã triển khai trong `CheckProgressService.java`.

---

## 1. Thông Tin Chung

- **Method & Endpoint**: `POST /api/machines/automation/autoApiCheckProgress`
- **Headers**: `Content-Type: application/json`
- **Authentication**: Không yêu cầu JWT (`permitAll()` trong `WebSecurityConfig.java`)
- **Quy ước `code` trả về**:
  - `code = 0`: Hoàn thành lưu trình (`IS COMPLETED = "true"`) **hoặc** không tìm thấy lịch sử sản xuất.
  - `code = 23`: Chưa hoàn thành lưu trình (`IS COMPLETED = "false"`), có bước bị `FAIL`, hoặc còn `SCREW FAIL POSITION`.
  - `code = 1`: Thiếu tham số đầu vào bắt buộc (`CARRIER CODE`/`SERIAL NUMBER`/`KPVALUE`, hoặc thiếu `PRODUCT NAME`/`PRODUCT TYPE`).

---

## 2. Bảng Tổng Hợp Kịch Bản Test

| Mã TC     | Chế độ tra cứu  | Điều kiện dữ liệu giả lập                                                                                     | `code` kỳ vọng | `IS COMPLETED` | Mục tiêu kiểm tra                                                                            |
| --------- | --------------- | ------------------------------------------------------------------------------------------------------------- | -------------- | -------------- | -------------------------------------------------------------------------------------------- |
| **TC-01** | `CARRIER CODE`  | Đã `PASS` đủ từ Step 1 đến `MAX STEP`, không có lỗi siết ốc                                                   | `0`            | `"true"`       | Luồng hoàn thành chuẩn qua `CARRIER CODE`                                                    |
| **TC-02** | `CARRIER CODE`  | Đang `PASS` đến Step 5 / `MAX STEP = 10`, chưa có step fail                                                   | `23`           | `"false"`      | Luồng chưa hoàn thành lưu trình (mã `23`)                                                    |
| **TC-03** | `CARRIER CODE`  | Step 1–5 `PASS`, Step 6 `FAIL` (`error_code = E001`)                                                          | `23`           | `"false"`      | `REAL STEP = 6`, `CURRENT STEP = 5`, `ERROR STEP = 6`, `ERROR CODE = E001`, `message` báo lỗi Step 6 |
| **TC-04** | `CARRIER CODE`  | `sn_details` đã `PASS` tới `MAX STEP`, nhưng `screw_datas` lần siết cuối có `position_1, position_3` = `FAIL` | `23`           | `"false"`      | `SCREW FAIL POSITION` chặn `IS COMPLETED = "false"`, trả `code = 23`                         |
| **TC-05** | `CARRIER CODE`  | `CARRIER CODE` không có trong `link_carriers` và `sn_details`                                                 | `0`            | `"false"`      | Không tìm thấy lịch sử: `code = 0`, trả đủ 9 field `kps` chuẩn, các step = `"0"`, `ERROR STEP`/`ERROR CODE` = `""` |
| **TC-06** | `SERIAL NUMBER` | Đã từng `PASS` Step 5 (10:00), sau đó rework lại Step 2 `PASS` (10:20) rồi Step 3 `FAIL` (10:25)              | `23`           | `"false"`      | `CURRENT STEP` lấy bước `PASS` mới nhất theo thời gian (`2`), `REAL STEP = 3`                |
| **TC-07** | `KPVALUE`       | `KPVALUE` tồn tại trong `sn_details_datas` gắn với SN đang chạy dở                                            | `23`           | `"false"`      | Tra cứu ngược từ `sn_details_datas` $\rightarrow$ `sn_details` $\rightarrow$ `link_carriers` |
| **TC-08** | `CARRIER CODE`  | Cùng `CARRIER CODE` có lịch sử ở `PRODUCT TYPE = SWB SA_1`, nhưng request hỏi `PRODUCT TYPE = OSFP BOARD`     | `0`            | `"false"`      | Kiểm tra `WHERE` `AND` đủ 3 field, không trả nhầm dữ liệu của `PRODUCT TYPE` khác            |
| **TC-09** | Thiếu dữ liệu   | Thiếu `PRODUCT NAME` hoặc `PRODUCT TYPE`, hoặc thiếu cả 3 mã định danh                                        | `1`            | _(rỗng)_       | Validate đầu vào bắt buộc trả `code = 1`                                                     |

---

## 3. Chi Tiết Request & Response Kỳ Vọng

### TC-01: Check theo `CARRIER CODE` — Hoàn thành lưu trình (`code = 0`)

**Điều kiện DB**:

- `machine_configs` (`SALAMANDRA`, `OSFP BOARD`): `MAX(step) = 8`.
- `link_carriers` / `sn_details`: `MTCJ8622-001` gắn `SN001`, đã `PASS` đủ đến Step 8, `screw_datas` không có lỗi.

**Request**:

```json
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-001" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "OSFP BOARD" }
  ]
}
```

**Response kỳ vọng**:

```json
{
  "code": 0,
  "message": "SAN PHAM SN001 DA HOAN THANH CHU TRINH! 产品 SN001 已完成流程！",
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "SN001" },
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-001" },
    { "kpname": "MAX STEP", "kpvalue": "8" },
    { "kpname": "REAL STEP", "kpvalue": "8" },
    { "kpname": "CURRENT STEP", "kpvalue": "8" },
    { "kpname": "ERROR STEP", "kpvalue": "" },
    { "kpname": "ERROR CODE", "kpvalue": "" },
    { "kpname": "SCREW FAIL POSITION", "kpvalue": "" },
    { "kpname": "IS COMPLETED", "kpvalue": "true" },
    { "kpname": "PCBA_SN", "kpvalue": "PCBA-001" }
  ]
}
```

---

### TC-02: Check theo `CARRIER CODE` — Chưa hoàn thành lưu trình (`code = 23`)

**Điều kiện DB**:

- `MAX STEP = 8`, `SN002` mới đi qua Step 1 $\rightarrow$ Step 5 đều `PASS`, chưa có step nào `FAIL`.

**Request**:

```json
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-002" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "OSFP BOARD" }
  ]
}
```

**Response kỳ vọng**:

```json
{
  "code": 23,
  "message": "SAN PHAM SN002 CHUA HOAN THANH CHU TRINH. DANG O STEP 5 / MAX STEP 8 产品 SN002 未完成流程，当前位于 STEP 5 / MAX STEP 8！",
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "SN002" },
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-002" },
    { "kpname": "MAX STEP", "kpvalue": "8" },
    { "kpname": "REAL STEP", "kpvalue": "5" },
    { "kpname": "CURRENT STEP", "kpvalue": "5" },
    { "kpname": "ERROR STEP", "kpvalue": "" },
    { "kpname": "ERROR CODE", "kpvalue": "" },
    { "kpname": "SCREW FAIL POSITION", "kpvalue": "" },
    { "kpname": "IS COMPLETED", "kpvalue": "false" },
    { "kpname": "PCBA_SN", "kpvalue": "PCBA-002" }
  ]
}
```

---

### TC-03: Check theo `CARRIER CODE` — Có bước bị `FAIL` (`code = 23`)

**Điều kiện DB**:

- `MAX STEP = 8`, `SN003` đã `PASS` Step 1–5, đến Step 6 bị `status = "FAIL"`, `error_code = "ERR_SCREW_01"`.

**Request**:

```json
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-003" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "OSFP BOARD" }
  ]
}
```

**Response kỳ vọng**:

```json
{
  "code": 23,
  "message": "SAN PHAM SN003 BI LOI TAI STEP 6 (MA LOI: ERR_SCREW_01)! 产品 SN003 在 STEP 6 发生异常（错误代码：ERR_SCREW_01) DANG O STEP 5/MAX STEP 8",
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "SN003" },
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-003" },
    { "kpname": "MAX STEP", "kpvalue": "8" },
    { "kpname": "REAL STEP", "kpvalue": "6" },
    { "kpname": "CURRENT STEP", "kpvalue": "5" },
    { "kpname": "ERROR STEP", "kpvalue": "6" },
    { "kpname": "ERROR CODE", "kpvalue": "ERR_SCREW_01" },
    { "kpname": "SCREW FAIL POSITION", "kpvalue": "" },
    { "kpname": "IS COMPLETED", "kpvalue": "false" }
  ]
}
```

---

### TC-04: Check theo `CARRIER CODE` — Có lỗi siết ốc `SCREW FAIL POSITION` (`code = 23`)

**Điều kiện DB**:

- `SN004` có `screw_datas` ở `id_sn_detail` mới nhất với `position_1 = FAIL`, `position_2 = PASS`, `position_3 = NG`.

**Request**:

```json
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-004" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "OSFP BOARD" }
  ]
}
```

**Response kỳ vọng**:

```json
{
  "code": 23,
  "message": "...",
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "SN004" },
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-004" },
    { "kpname": "MAX STEP", "kpvalue": "8" },
    { "kpname": "REAL STEP", "kpvalue": "8" },
    { "kpname": "CURRENT STEP", "kpvalue": "8" },
    { "kpname": "ERROR STEP", "kpvalue": "" },
    { "kpname": "ERROR CODE", "kpvalue": "" },
    { "kpname": "SCREW FAIL POSITION", "kpvalue": "position_1, position_3" },
    { "kpname": "IS COMPLETED", "kpvalue": "false" }
  ]
}
```

---

### TC-05: Không tìm thấy lịch sử sản xuất (`code = 0`, step = `"0"`, đủ 7 field `kps`)

**Request**:

```json
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ9999-NOT-EXIST" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "OSFP BOARD" }
  ]
}
```

**Response kỳ vọng**:

```json
{
  "code": 0,
  "message": "KHONG TIM THAY LICH SU SAN XUAT CUA CARRIER CODE MTCJ9999-NOT-EXIST! 未找到载具码 MTCJ9999-NOT-EXIST 的生产历史!",
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "" },
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ9999-NOT-EXIST" },
    { "kpname": "MAX STEP", "kpvalue": "0" },
    { "kpname": "REAL STEP", "kpvalue": "0" },
    { "kpname": "CURRENT STEP", "kpvalue": "0" },
    { "kpname": "ERROR STEP", "kpvalue": "" },
    { "kpname": "ERROR CODE", "kpvalue": "" },
    { "kpname": "SCREW FAIL POSITION", "kpvalue": "" },
    { "kpname": "IS COMPLETED", "kpvalue": "false" }
  ]
}
```

---

### TC-06: Check theo `SERIAL NUMBER` — Trường hợp Rework rồi bị `FAIL`

**Điều kiện DB**:

- `SN006` có lịch sử:
  - 10:00: Step 5 `PASS`
  - 10:20: Undo về Step 2 $\rightarrow$ Step 2 `PASS`
  - 10:25: Step 3 `FAIL` (`error_code = E_AOI`)

**Request**:

```json
{
  "kps": [
    { "kpname": "SERIAL NUMBER", "kpvalue": "SN006" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "OSFP BOARD" }
  ]
}
```

**Response kỳ vọng**:

- `REAL STEP` = `"3"` (bản ghi mới nhất)
- `CURRENT STEP` = `"2"` (bước `PASS` mới nhất lúc 10:20)
- `code` = `23`, `IS COMPLETED` = `"false"`

---

### TC-07: Check theo `KPVALUE` (Keypart)

**Request**:

```json
{
  "kps": [
    { "kpname": "KPVALUE", "kpvalue": "KP-88990011" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "OSFP BOARD" }
  ]
}
```

**Kiểm tra**:

- Hệ thống join `sn_details_datas` $\leftrightarrow$ `sn_details` với `WHERE value = 'KP-88990011' AND product_name = 'SALAMANDRA' AND product_type = 'OSFP BOARD'`.
- Trả về đúng `SERIAL NUMBER`, `CARRIER CODE` và trạng thái tiến trình của SN chứa keypart đó.

---

### TC-08: Kiểm tra lọc `WHERE` đủ 3 field (`PRODUCT NAME` + `PRODUCT TYPE`)

**Điều kiện DB**:

- `MTCJ8622-001` có dữ liệu ở `SALAMANDRA` / `SWB SA_1`, nhưng **không có** dữ liệu ở `SALAMANDRA` / `OSFP BOARD`.

**Request**:

```json
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-001" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" },
    { "kpname": "PRODUCT TYPE", "kpvalue": "OSFP BOARD" }
  ]
}
```

**Response kỳ vọng**:

- Không lấy nhầm dữ liệu của `SWB SA_1`; trả về không tìm thấy lịch sử (`code = 0`, các step = `"0"`, `IS COMPLETED = "false"`).

---

### TC-09: Thiếu tham số bắt buộc (`code = 1`)

**Request** (thiếu `PRODUCT TYPE`):

```json
{
  "kps": [
    { "kpname": "CARRIER CODE", "kpvalue": "MTCJ8622-001" },
    { "kpname": "PRODUCT NAME", "kpvalue": "SALAMANDRA" }
  ]
}
```

**Response kỳ vọng**:

```json
{
  "code": 1,
  "message": "THIEU THONG TIN PRODUCT NAME HOAC PRODUCT TYPE!",
  "kps": []
}
```
