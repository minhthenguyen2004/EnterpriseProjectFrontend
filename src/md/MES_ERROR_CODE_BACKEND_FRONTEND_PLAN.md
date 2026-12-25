# Kế Hoạch Ghép Nối Backend & Frontend — Danh Mục Mã Lỗi MES (MES Error Code List)

Tài liệu này mô tả hiện trạng đối chiếu giữa Backend (`src/backend/EnterpriseProject`) và Frontend (`src/features/config/mes_error_code`), phân tích chênh lệch dữ liệu (Schema Gap Analysis), thiết kế REST API Contract, cấu hình phân quyền RBAC động (`DynamicAuthorizationManager`), và lộ trình triển khai ghép nối dữ liệu thật thay thế hoàn toàn mock data / `localStorage`.

> **Vị trí tài liệu:** `src/md/MES_ERROR_CODE_BACKEND_FRONTEND_PLAN.md`  
> **Tài liệu UI tham chiếu:** [MES_ERROR_CODE_LIST_PLAN.md](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/md/MES_ERROR_CODE_LIST_PLAN.md)  
> **Route áp dụng:** `/config/mes-error-code`

---

## 1. Hiện Trạng Hiện Tại

### 1.1. Phía Backend (`src/backend/EnterpriseProject`)

- **Đã có sẵn Entity & Repository:**
  - [ErrorConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ErrorConfig.java) (bảng `error_configs`):
    - `errorKey` (`Integer`, PK, cột `error_key`) — ví dụ: `200`, `400`, `411`, `435`, `500`.
    - `codeValue` (`Integer`, `nullable = false`, cột `code_value`) — ví dụ: `0`, `1`, `4`, `25`, `14`.
    - `description` (`String`, `length = 500`, cột `description`) — mô tả tổng hợp song ngữ (ví dụ: `"Lỗi định tuyến sequential / Carrier routing sequence failed"`).
  - [ErrorConfigRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/ErrorConfigRepository.java):
    - `findByErrorKey(Integer errorKey)`
    - `findByCodeValue(Integer codeValue)`
    - `findByDescriptionContainingIgnoreCase(String keyword)`
  - [ErrorLog.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ErrorLog.java) (bảng `error_logs`) & `ErrorLogRepository.java`: lưu nhật ký lỗi phát sinh thực tế theo `error_code`, `serial_number`, `line_name`, `group_name`, `log_message`.
  - Dữ liệu mẫu gốc trong DB dump / CSV: [ErrorConfigs.csv](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/docs/Automation%20Line%20Database/ErrorConfigs.csv) (28 bản ghi mã lỗi HTTP/MES).
- **Nơi đang sử dụng `ErrorConfigRepository` (cần giữ tương thích ngược):**
  - [AutolineOperationsServiceImpl.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/service/AutolineOperationsServiceImpl.java#L221-L228): map `String.valueOf(e.getCodeValue()) -> e.getDescription()`.
  - [AutolineServiceImpl.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/service/AutolineServiceImpl.java#L602): tra cứu mô tả lỗi theo `codeValue`.
- **Chưa có:**
  - Chưa có `MesErrorCodeController` (hoặc `ErrorConfigController`), `ErrorConfigService`, `ErrorConfigServiceImpl`, và các DTO cho CRUD + tìm kiếm + phân trang.
  - Chưa có các cột mở rộng (`owner`, `severity`, `applicable_stations`, `message_en`, `message_vi`, `troubleshooting_guide`, `error_code`, `updated_time`, `updated_by`) trong bảng `error_configs`.
  - Chưa khai báo permission codes cho `error_configs` trong [DataInitializer.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/config/DataInitializer.java) (mọi request nghiệp vụ đều đi qua [DynamicAuthorizationManager.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/security/DynamicAuthorizationManager.java)).
- **Quy ước chung của Backend:**
  - Wrapper response chuẩn: `DataResponse<T>` (`status`, `message`, `data`).
  - Bảo mật: JWT Bearer token + `DynamicAuthorizationManager` kiểm tra theo bảng `permissions` (`urlPattern` + `httpMethod`).

### 1.2. Phía Frontend (`src/features/config/mes_error_code`)

- **Đã có sẵn giao diện hoàn chỉnh tại [MesErrorCodeListPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/MesErrorCodeListPage.jsx):**
  - Thanh tìm kiếm & nút thêm mới: [MesErrorFilterBar.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/MesErrorFilterBar.jsx) (tìm kiếm theo từ khóa, nút Thêm mã lỗi bị disable khi `!canModify`, kèm thanh **Dev Role Switcher** để test nhanh `admin` / `manager` / `operator`).
  - Bảng 4 cột: [MesErrorCodeTable.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/MesErrorCodeTable.jsx) (`#`, `Error Code`, `Owner`, `Message (EN)` kèm dòng phụ `messageVi` mờ bên dưới).
  - Menu chuột phải: [MesErrorContextMenu.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/MesErrorContextMenu.jsx) (`Edit`, `Delete`).
  - Modals:
    - [MesErrorDetailModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/modals/MesErrorDetailModal.jsx): hiển thị `errorCode`, `owner`, `messageEn`, `messageVi`, `troubleshootingGuide`.
    - [AddEditMesErrorModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/modals/AddEditMesErrorModal.jsx) + [useAddEditMesErrorForm.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/hooks/useAddEditMesErrorForm.js).
    - [DeleteMesErrorConfirmModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/modals/DeleteMesErrorConfirmModal.jsx).
  - Phân trang dùng chung: `Pagination.jsx`.
  - Axios client chuẩn: [api.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/api/api.js) (tự đính kèm `Authorization: Bearer <token>` và tự động hiển thị thông báo khi gặp `403 Forbidden`).
- **Đang dùng Mock Data & `localStorage`:**
  - [useMesErrorCodeData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/hooks/useMesErrorCodeData.js) đọc/ghi `INITIAL_MES_ERROR_CODES` vào `localStorage` (`mes_error_codes_master_list`).
  - Chưa có trạng thái `loading`, `error`, hay lời gọi API thật tới Backend.
  - Đang mặc định `return ['admin']` khi không tìm thấy role trong Redux/`localStorage`.
  - Validation trong [useAddEditMesErrorForm.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/hooks/useAddEditMesErrorForm.js#L53-L57) đang ép `errorCode` bắt đầu bằng `ERR_` (cần điều chỉnh linh hoạt nếu dùng mã số `errorKey` từ DB hoặc cho phép cả 2).

---

## 2. Phân Tích Chênh Lệch Dữ Liệu (Data Mapping & Gap Analysis)

### 2.1. Vấn đề cốt lõi giữa `ErrorConfig` (BE) và UI (FE)

Bảng `error_configs` hiện tại rất gọn (3 cột: `error_key`, `code_value`, `description`), trong khi UI `mes_error_code` được thiết kế như một từ điển tra cứu lỗi chi tiết gồm nhiều trường hơn (`owner`, `severity`, `applicableStations`, `messageEn`, `messageVi`, `troubleshootingGuide`, `updatedAt`, `updatedBy`).

### 2.2. Phương án mở rộng đề xuất (Giữ tương thích ngược 100%)

Mở rộng trực tiếp entity `ErrorConfig` (bảng `error_configs`) bằng các cột **nullable / có giá trị mặc định**, **KHÔNG xóa hoặc đổi tên** 3 cột cũ (`error_key`, `code_value`, `description`) để đảm bảo `AutolineOperationsServiceImpl` và `AutolineServiceImpl` tiếp tục hoạt động bình thường.

| Trường UI Frontend | Cột Entity `ErrorConfig` (Mới / Cũ) | Kiểu dữ liệu DB | Ghi chú / Quy tắc ánh xạ |
| :--- | :--- | :--- | :--- |
| `id` | `error_key` (cũ, PK) | `INT` | Định danh duy nhất bản ghi. Khi trả JSON vẫn có `id` (= `errorKey`) để FE không phải sửa `selectedRowId` / `key`. |
| `errorKey` | `error_key` (cũ, PK) | `INT` | Hiển thị bổ sung cho kỹ sư (ví dụ: `412`, `435`). |
| `codeValue` | `code_value` (cũ, `NOT NULL`) | `INT` | Mã code nội bộ của máy/SFC (ví dụ: `5`, `25`). Khi tạo mới từ FE nếu không nhập thì auto-gán bằng `max(code_value) + 1`. |
| `errorCode` | `error_code` (mới, unique nullable) | `VARCHAR(100)` | Mã chuỗi hiển thị (ví dụ: `ERR_CARRIER_LIFECYCLE_EXPIRED`). Nếu null (dữ liệu cũ), BE fallback trả `"ERR_" + errorKey` (ví dụ: `"ERR_412"`). |
| `owner` | `owner` (mới, nullable) | `VARCHAR(30)` | `PE`, `TE`, `ME`, `QA`, `MES/IT`. Mặc định `"MES/IT"` nếu null. |
| `severity` | `severity` (mới, nullable) | `VARCHAR(20)` | `Critical`, `Major`, `Minor`, `Warning`. Mặc định `"Major"` nếu null. |
| `applicableStations` | `applicable_stations` (mới, nullable) | `VARCHAR(500)` | Lưu dạng chuỗi phân cách dấu phẩy (`"ALL_STATIONS"` hoặc `"AOI_01, AOI_02"`). DTO convert qua lại `List<String> ↔ String`. |
| `messageEn` | `message_en` (mới, nullable) | `VARCHAR(500)` | Nếu null ở bản ghi cũ, BE tách phần sau dấu `/` của `description` (fallback toàn bộ `description`). |
| `messageVi` | `message_vi` (mới, nullable) | `VARCHAR(500)` | Nếu null ở bản ghi cũ, BE tách phần trước dấu `/` của `description` (fallback `""`). |
| `description` | `description` (cũ) | `VARCHAR(500)` | Khi Create/Update từ FE, BE tự động đồng bộ `description = messageVi + " / " + messageEn` (cắt tối đa 500 ký tự) để các màn Autoline luôn có mô tả mới nhất. |
| `troubleshootingGuide` | `troubleshooting_guide` (mới, nullable) | `TEXT` | Quy trình khắc phục sự cố (SOP). |
| `updatedAt` | `updated_time` (mới, nullable) | `TIMESTAMP` | Tự cập nhật `Instant.now()` khi tạo/sửa; format ISO hoặc `"yyyy-MM-dd HH:mm:ss"`. |
| `updatedBy` | `updated_by` (mới, nullable) | `VARCHAR(100)` | Lấy từ `SecurityContextHolder.getContext().getAuthentication().getName()`. |

> **Lưu ý:** Nếu team không muốn sửa bảng `error_configs` gốc, phương án thay thế là tạo bảng phụ `error_config_details` (quan hệ 1-1 qua `error_key` FK). Tuy nhiên, mở rộng trực tiếp `error_configs` với cột nullable đơn giản hơn, ít join hơn và phù hợp với quy mô dữ liệu nhỏ (~30–200 mã lỗi).

---

## 3. Thiết Kế REST API Contract (`/api/error-codes`)

Tất cả endpoint trả về chuẩn `DataResponse<T>` (`status`, `message`, `data`).

### 3.1. Danh sách Endpoint

| Method | Endpoint | Mục đích | Quyền (`Permission.code`) |
| :---: | :--- | :--- | :--- |
| `GET` | `/api/error-codes` | Lấy danh sách mã lỗi (hỗ trợ tìm kiếm, lọc theo `owner`, `severity`, phân trang) | `MES_ERROR:VIEW` |
| `GET` | `/api/error-codes/{errorKey}` | Lấy chi tiết 1 mã lỗi (mở Detail Modal) | `MES_ERROR:VIEW` |
| `POST` | `/api/error-codes` | Thêm mới mã lỗi MES | `MES_ERROR:CREATE` |
| `PUT` | `/api/error-codes/{errorKey}` | Cập nhật thông tin mã lỗi MES | `MES_ERROR:UPDATE` |
| `DELETE` | `/api/error-codes/{errorKey}` | Xóa mã lỗi MES | `MES_ERROR:DELETE` |

### 3.2. Chi tiết từng Endpoint

#### 1. `GET /api/error-codes`
- **Query params:**
  - `keyword` (optional, String): tìm kiếm gần đúng (ignore-case) trên `errorKey`, `errorCode`, `codeValue`, `messageEn`, `messageVi`, `description`, `owner`, `troubleshootingGuide`.
  - `owner` (optional, String): lọc theo bộ phận (`ALL` hoặc bỏ trống = tất cả).
  - `severity` (optional, String): lọc theo mức độ nghiêm trọng.
  - `page` (optional, int, default `0` hoặc `1` — thống nhất `page` 0-based phía BE hoặc 1-based theo convention của các controller hiện tại).
  - `size` (optional, int, default `10`).
- **Response `data`:**
  ```json
  {
    "items": [
      {
        "id": 412,
        "errorKey": 412,
        "codeValue": 5,
        "errorCode": "ERR_412",
        "owner": "MES/IT",
        "severity": "Major",
        "applicableStations": ["ALL_STATIONS"],
        "messageEn": "Carrier routing sequence failed",
        "messageVi": "Lỗi định tuyến sequential",
        "description": "Lỗi định tuyến sequential / Carrier routing sequence failed",
        "troubleshootingGuide": "",
        "updatedAt": "2026-12-23T06:00:00Z",
        "updatedBy": "admin"
      }
    ],
    "page": 1,
    "size": 10,
    "totalRecords": 28,
    "totalPages": 3
  }
  ```

#### 2. `GET /api/error-codes/{errorKey}`
- **Response `data`:** 1 object `ErrorConfigDto` như trên.
- Nếu không tồn tại → trả `404 Not Found` qua `GlobalExceptionHandler`.

#### 3. `POST /api/error-codes`
- **Request Body (`ErrorConfigUpsertRequest`):**
  ```json
  {
    "errorKey": 450,
    "codeValue": 27,
    "errorCode": "ERR_AOI_SOLDER_BRIDGE",
    "owner": "TE",
    "severity": "Critical",
    "applicableStations": ["AOI_STATION_01", "AOI_STATION_02"],
    "messageEn": "Solder bridging detected between adjacent pins.",
    "messageVi": "Phát hiện cầu hàn thiếc dính chập giữa các chân pin.",
    "troubleshootingGuide": "1. Chuyển bo sang trạm Rework..."
  }
  ```
- **Validate Backend:**
  - `errorKey` nếu truyền vào không được trùng (`409 Conflict` hoặc `400 Bad Request`). Nếu không truyền, tự sinh `max(errorKey) + 1`.
  - `codeValue` nếu không truyền, tự sinh `max(codeValue) + 1`.
  - `errorCode` không được trùng nếu có giá trị.
  - `messageEn` bắt buộc (non-blank).
  - Tự đồng bộ `description = messageVi + " / " + messageEn` (truncate 500 ký tự).
  - Gán `updatedAt = Instant.now()`, `updatedBy = currentUsername`.
- **Response:** `201 Created` với `DataResponse.ok(dto)`.

#### 4. `PUT /api/error-codes/{errorKey}`
- **Request Body:** giống `POST` (không cho đổi PK `errorKey`).
- Nếu `errorKey` không tồn tại → `404 Not Found`.
- Tự đồng bộ lại `description`, `updatedAt`, `updatedBy`.
- **Response:** `200 OK` với `DataResponse.ok(dto)`.

#### 5. `DELETE /api/error-codes/{errorKey}`
- Nếu không tồn tại → `404 Not Found`.
- Xóa bản ghi khỏi `error_configs` (lưu ý: `error_logs` lưu `error_code` dạng String rời, không có FK cứng tới `error_configs` nên xóa không gây lỗi khóa ngoại, nhưng nên cảnh báo người dùng trong modal xác nhận).
- **Response:** `200 OK` với `DataResponse.ok(null)`.

---

## 4. Phân Quyền RBAC (DynamicAuthorizationManager)

Cần khai báo thêm 4 permission trong [DataInitializer.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/config/DataInitializer.java) theo đúng mẫu của `CARRIER:*` và `MACHINE_CONFIG:*`:

```java
new Permission("MES_ERROR:VIEW", "MES_ERROR", "Xem danh mục mã lỗi MES", "GET", "/api/error-codes/**"),
new Permission("MES_ERROR:CREATE", "MES_ERROR", "Thêm mới mã lỗi MES", "POST", "/api/error-codes"),
new Permission("MES_ERROR:UPDATE", "MES_ERROR", "Cập nhật mã lỗi MES", "PUT", "/api/error-codes/*"),
new Permission("MES_ERROR:DELETE", "MES_ERROR", "Xóa mã lỗi MES", "DELETE", "/api/error-codes/*"),
```

- Vai trò `USER` / `OPERATOR`: chỉ được gán `MES_ERROR:VIEW`.
- Vai trò `ADMIN` / `MANAGER`: được gán đầy đủ `MES_ERROR:VIEW`, `MES_ERROR:CREATE`, `MES_ERROR:UPDATE`, `MES_ERROR:DELETE`.
- **Lưu ý phía Frontend:**
  - Khi người dùng gọi API ghi (`POST`/`PUT`/`DELETE`) mà không có quyền, [api.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/api/api.js#L33-L36) đã có interceptor tự bắt `403` và gọi `showCenterNotify`.
  - Gỡ bỏ mặc định `return ['admin']` trong [useMesErrorCodeData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/hooks/useMesErrorCodeData.js#L67-L74) — thay bằng kiểm tra quyền thật từ `auth.permissions` hoặc `auth.roles` (ưu tiên `permissions` chứa `MES_ERROR:CREATE` / `UPDATE` / `DELETE` nếu backend đã trả về khi login/me).
  - Ẩn hoặc chỉ hiển thị thanh **Dev Role Switcher** (`mockRoleOverride`) khi `import.meta.env.DEV === true`.

---

## 5. Lộ Trình Triển Khai

### Giai đoạn 1 — Backend (`src/backend/EnterpriseProject`)
1. **Cập nhật Entity `ErrorConfig.java`:** thêm các cột nullable `error_code`, `owner`, `severity`, `applicable_stations`, `message_en`, `message_vi`, `troubleshooting_guide`, `updated_time`, `updated_by` (giữ nguyên `error_key`, `code_value`, `description`).
2. **Migration / Seed dữ liệu:** đảm bảo 28 dòng hiện có từ `ErrorConfigs.csv` được backfill hợp lý khi cần (hoặc để Service tự fallback khi đọc nếu cột mới là `null`).
3. **Cập nhật `ErrorConfigRepository.java`:** thêm method `existsByErrorCodeIgnoreCase(String errorCode)`, query `@Query` tìm kiếm động với `Pageable` theo `keyword`, `owner`, `severity`, và `findTopByOrderByErrorKeyDesc()` / `findTopByOrderByCodeValueDesc()`.
4. **Tạo DTO package `payload/dto/errorcode/`:**
   - `ErrorConfigDto.java`
   - `ErrorConfigPageResponseDto.java`
   - `ErrorConfigUpsertRequest.java` (dùng `@Valid` nếu cần)
5. **Tạo Service:**
   - `ErrorConfigService.java`
   - `ErrorConfigServiceImpl.java` (gồm logic tách `description` -> `messageVi`/`messageEn` fallback cho dữ liệu cũ, đồng bộ ngược vào `description` khi lưu).
6. **Tạo Controller:**
   - `ErrorConfigController.java` (`@RequestMapping("/api/error-codes")`, annotation OpenAPI `@Tag` / `@Operation`).
7. **Đăng ký quyền trong `DataInitializer.java`:** thêm 4 permission `MES_ERROR:*`.

### Giai đoạn 2 — Frontend API Service
1. Tạo file `src/features/config/mes_error_code/api/mesErrorCodeApi.js` dùng `api` từ [api.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/api/api.js):
   - `fetchErrorCodes(params)` → `GET /error-codes`
   - `fetchErrorCodeDetail(errorKey)` → `GET /error-codes/${errorKey}`
   - `createErrorCode(payload)` → `POST /error-codes`
   - `updateErrorCode(errorKey, payload)` → `PUT /error-codes/${errorKey}`
   - `deleteErrorCode(errorKey)` → `DELETE /error-codes/${errorKey}`

### Giai đoạn 3 — Cập Nhật Hook & UI (`src/features/config/mes_error_code`)
1. **Cập nhật [useMesErrorCodeData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/hooks/useMesErrorCodeData.js):**
   - Gỡ bỏ `localStorage` persistence và `INITIAL_MES_ERROR_CODES`.
   - Thêm state `isLoading`, `isSubmitting`, `loadError`.
   - Gọi `fetchErrorCodes({ keyword: debouncedSearchTerm, page: currentPage, size: pageSize })` trong `useEffect` (debounce 300ms cho tìm kiếm).
   - `handleSaveErrorCode`: gọi `createErrorCode` / `updateErrorCode`, sau đó reload danh sách và hiện toast thành công; bắt lỗi `400`/`409`/`403` từ BE và hiển thị thông báo rõ ràng.
   - `handleConfirmDelete`: gọi `deleteErrorCode(id)`, reload danh sách (lùi về trang trước nếu trang hiện tại rỗng).
   - Cập nhật logic RBAC (`canModify`, hoặc tách `canCreate` / `canUpdate` / `canDelete`) dựa trên auth thật; không fallback về `['admin']`.
2. **Cập nhật [MesErrorCodeListPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/MesErrorCodeListPage.jsx) & [MesErrorCodeTable.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/MesErrorCodeTable.jsx):**
   - Truyền `isLoading` và `error` xuống bảng để hiển thị skeleton/spinner và nút Thử lại (`Retry`) khi lỗi mạng.
   - Giữ nguyên bố cục 4 cột `#`, `Error Code`, `Owner`, `Message (EN)`; có thể hiển thị thêm `errorKey` / `codeValue` nhỏ cạnh `errorCode` nếu cần đối soát với DB.
3. **Cập nhật [AddEditMesErrorModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/modals/AddEditMesErrorModal.jsx) & [useAddEditMesErrorForm.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/hooks/useAddEditMesErrorForm.js):**
   - Disable nút submit và hiển thị trạng thái `"Đang lưu..."` khi `isSubmitting === true`.
   - Bổ sung input `errorKey` & `codeValue` (hoặc tùy chọn tự động sinh ở mode `add`, khóa readonly ở mode `edit`).
   - Bổ sung lại select `severity` (hiện `SEVERITY_OPTIONS` đã được import sẵn trong `AddEditMesErrorModal.jsx` và có field trong `useAddEditMesErrorForm.js` nhưng chưa render trên form).
   - Không đóng modal nếu API trả lỗi (để người dùng sửa lại dữ liệu thay vì phải nhập lại).
4. **Cập nhật [MesErrorFilterBar.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/mes_error_code/components/MesErrorFilterBar.jsx):**
   - Ẩn thanh `Dev Role Switcher` khi chạy production (`import.meta.env.DEV`).

### Giai đoạn 4 — Dọn dẹp Mock & Kiểm thử
- Xóa hoặc chỉ giữ `mock/mesErrorCodeMockData.js` cho mục đích tài liệu/unit test (không import vào hook chính nữa).
- Xóa key cũ `mes_error_codes_master_list` trong `localStorage` nếu cần.

---

## 6. Checklist Kiểm Thử Tích Hợp (Verification)

- [ ] **Backward compatibility:** Kiểm tra các màn sử dụng `AutolineOperationsServiceImpl` / `AutolineServiceImpl` vẫn đọc đúng mô tả lỗi từ `error_configs` sau khi thêm/sửa từ UI mới.
- [ ] **Load danh sách & dữ liệu cũ:** Mở `/config/mes-error-code` hiển thị đủ 28 mã lỗi từ bảng `error_configs` (các bản ghi chưa có `message_en`/`message_vi` riêng vẫn tách và hiển thị đúng từ `description`).
- [ ] **Tìm kiếm & Phân trang server-side:** Tìm theo `errorKey` (`412`), `codeValue` (`25`), `errorCode`, nội dung EN/VI đều trả đúng kết quả và reset về trang 1.
- [ ] **CRUD đầy đủ:** Thêm mới mã lỗi → reload trang vẫn còn → click xem chi tiết đúng thông tin → sửa nội dung → reload trang vẫn cập nhật → xóa → xác nhận biến mất khỏi DB.
- [ ] **Validate lỗi trùng:** Tạo mã lỗi trùng `errorKey` hoặc `errorCode` nhận phản hồi `400`/`409` rõ ràng, modal không bị đóng.
- [ ] **RBAC thực tế:**
  - Đăng nhập tài khoản `USER` / `OPERATOR`: nút Thêm và menu chuột phải Sửa/Xóa bị disable; nếu gọi API trực tiếp bằng token đó bị Backend chặn `403 Forbidden`.
  - Đăng nhập tài khoản `ADMIN` / `MANAGER`: thao tác đầy đủ CRUD thành công.
- [ ] **Dual-theme:** Kiểm tra hiển thị loading / error / empty state / modals trên cả Foxconn theme và NVIDIA theme.
