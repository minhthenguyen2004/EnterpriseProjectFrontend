# Kế Hoạch Ghép Nối Backend & Frontend — Quản Lý Trạng Thái Máy (Machine Status)

Tài liệu này trình bày chi tiết hiện trạng đối chiếu giữa Backend (`src/backend/EnterpriseProject`) và giao diện Frontend hiện tại (`src/features/management/machine_status_management`), thiết kế API Contract, và lộ trình từng bước để ghép nối dữ liệu thời gian thực.

---

## 1. Hiện Trạng Hiện Tại

### 1.1. Phía Backend (`src/backend/EnterpriseProject`)

- **Đã có sẵn:**
  - Entity [MachineStatus.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineStatus.java):
    - `id`, `ipAddress`, `machineName`, `productName`, `productType`, `lineName`, `groupName`, `step`, `status` (mặc định `"RUN"`), `createDate`, `updateDate`, `statusHistories`.
  - Entity [MachineStatusHistory.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineStatusHistory.java):
    - `id`, `machineStatus`, `currentStatus`, `newStatus`, `updateDate`.
  - Repository:
    - [MachineStatusRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/MachineStatusRepository.java): `findByIpAddress`, `findByStatus`, `findByLineName`.
    - [MachineStatusHistoryRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/MachineStatusHistoryRepository.java): `findByMachineStatus_IdOrderByUpdateDateDesc`.
  - Security & CORS:
    - [WebConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/security/WebConfig.java) đã mở CORS cho `http://localhost:5173` (`allowCredentials = true`).
    - [WebSecurityConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/security/WebSecurityConfig.java) đang mở `.requestMatchers("/api/machines/**").permitAll()` (hoặc yêu cầu JWT qua `.anyRequest().authenticated()`).
- **Chưa có:**
  - Chưa có `MachineStatusController` và `MachineStatusService` (hiện `controller/` mới chỉ có `AuthController.java`).
  - [APIResponse.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/payload/output/APIResponse.java) hiện mới chỉ có `status`, `message`, `kps` — chưa có trường `data` dùng chung cho các endpoint trả về danh sách/object.

### 1.2. Phía Frontend (`src/features/management/machine_status_management`)

- **Đã có sẵn:**
  - Axios instance tại [api.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/api/api.js) cấu hình `baseURL: ${VITE_BACKEND_URL}/api` và interceptor tự động đính kèm `Authorization: Bearer <jwtToken>`.
  - [MachineStatusHeaderBar.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/machine_status_management/components/header/MachineStatusHeaderBar.jsx): Header Bar, chọn chu kỳ Auto Refresh (`autoRefreshSeconds`), nút Làm mới, nút mở Bộ lọc.
  - [MachineStatusTopKpiRow.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/machine_status_management/components/top_kpi/MachineStatusTopKpiRow.jsx): 3 ô KPI (Tổng số máy, Đang chạy `RUN`, Dừng máy `STOP + IDLE + ERROR`).
  - [MachineStatusFilterDrawer.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/machine_status_management/components/filter/MachineStatusFilterDrawer.jsx): Hiện tại chỉ lọc theo **2 tiêu chí**:
    1. **Loại sản phẩm (`productType`)** — danh sách động `productTypeOptions` từ dữ liệu máy.
    2. **Trạng thái vận hành (`status`)** — `all`, `RUN`, `IDLE`, `STOP`, `ERROR`.
  - [MachineStatusRectCard.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/machine_status_management/components/machine_grid/MachineStatusRectCard.jsx):
    - **Chế độ Tiêu chuẩn (Standard):** Hiển thị `#code` (hoặc `#id`), `status` badge, `name`, `model`, `ip` (kèm nút copy IP), và **`productType` (Loại sản phẩm)**. _(Đã bỏ 3 mục cũ là Chương trình, Khu vực, Vị trí)._
    - **Chế độ Thu gọn (Compact):** Hiển thị `#code`, `status` badge, `name`, `ip`, `productType`.
- **Đang dùng Mock Data:**
  - [useMachineStatusData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/machine_status_management/hooks/useMachineStatusData.js) đang đọc `INITIAL_MACHINES` từ `machineStatusMockData.js` và giả lập refresh bằng `setTimeout`.
  - State `selectedMachine` đã có trong hook nhưng [MachineStatusManagement.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/management/machine_status_management/MachineStatusManagement.jsx) chưa render Modal chi tiết & lịch sử trạng thái máy khi click vào thẻ máy.

---

## 2. Đối Chiếu Dữ Liệu (Data Mapping & Gap Analysis)

Với thiết kế UI tối giản hiện tại, **Backend Entity `MachineStatus` đã gần như khớp hoàn toàn** với Frontend (không cần bổ sung thêm `factoryId`, `floorId`, `areaId`, `program`, `location` nữa):

| Trường trên UI Frontend                | Nguồn Backend `MachineStatus`                        | Trạng thái / Cách xử lý                                                                                  |
| :------------------------------------- | :--------------------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| `id`                                   | `id`                                                 | **Khớp** (`Long`)                                                                                        |
| `code` (hiển thị `#ST-01`)             | `step`                                               | **Map sẵn:** Format từ `step` thành `ST-01` (`ST-${String(step).padStart(2, '0')}`), fallback `MC-${id}` |
| `name`                                 | `machineName`                                        | **Khớp**                                                                                                 |
| `ip`                                   | `ipAddress`                                          | **Khớp**                                                                                                 |
| `productType`                          | `productType`                                        | **Khớp 100%** (hiển thị trên thẻ máy & dùng cho bộ lọc `productType`)                                    |
| `status` (`RUN`/`IDLE`/`STOP`/`ERROR`) | `status`                                             | **Khớp 100%** (hiển thị badge/viền thẻ, tính KPI & dùng cho bộ lọc `status`)                             |
| `model`                                | `lineName` / `groupName` _(hoặc thêm field `model`)_ | Nếu chưa có cột `model` ở DB, có thể hiển thị `${productName} • ${lineName}` hoặc `groupName`            |
| `lastPing`                             | `updateDate` (`Instant`)                             | **Tính từ `updateDate`**: Frontend chuyển đổi thành `"3s trước"`, `"2m trước"`...                        |

---

## 3. Thiết Kế API Contract (REST API)

Đề xuất đặt base path tại `/api/machine-status` (hoặc `/api/machines/status` nếu dùng rule `/api/machines/**` đang có trong `WebSecurityConfig`).

### 3.1. Lấy danh sách trạng thái máy + KPI tổng quan

- **Endpoint:** `GET /api/machine-status`
- **Query Params (tùy chọn):**
  - `productType` (mặc định `all` hoặc bỏ trống = lấy tất cả)
  - `status` (`all` | `RUN` | `IDLE` | `STOP` | `ERROR`)
  - `sortBy` (`default` | `name` | `ip` | `status`)
- **Response `200 OK`:**

```json
{
  "status": 0,
  "message": "Success",
  "data": {
    "machines": [
      {
        "id": 1,
        "ipAddress": "192.168.10.101",
        "machineName": "Laser Marking Station #01",
        "productName": "NVIDIA HGX B200",
        "productType": "AI GPU Accelerator Board",
        "lineName": "Line 01",
        "groupName": "SMT Group A",
        "step": 1,
        "status": "RUN",
        "updateDate": "2026-11-26T06:20:00Z"
      }
    ],
    "productTypes": [
      "AI GPU Accelerator Board",
      "NVLink Switch Blade",
      "High-Density Server Tray",
      "Titanium Power Shelf"
    ],
    "summary": {
      "total": 24,
      "run": 18,
      "idle": 3,
      "stop": 2,
      "error": 1
    }
  }
}
```

### 3.2. Lấy lịch sử chuyển đổi trạng thái của 1 máy

- **Endpoint:** `GET /api/machine-status/{id}/history`
- **Response `200 OK`:** Trả danh sách từ `MachineStatusHistoryRepository.findByMachineStatus_IdOrderByUpdateDateDesc(id)`:

```json
{
  "status": 0,
  "message": "Success",
  "data": [
    {
      "id": 105,
      "currentStatus": "RUN",
      "newStatus": "ERROR",
      "updateDate": "2026-11-26T06:15:10Z"
    }
  ]
}
```

### 3.3. Cập nhật / Đồng bộ trạng thái máy

- **Endpoint:** `PUT /api/machine-status/{id}/status`
- **Request Body:** `{ "status": "STOP" }`
- **Logic Backend:**
  1. Tìm `MachineStatus` theo `id`.
  2. Nếu `newStatus` khác `currentStatus` → tự động ghi 1 bản ghi vào `machine_status_history`.
  3. Cập nhật `status` và `updateDate = Instant.now()`.

---

## 4. Lộ Trình Triển Khai Từng Bước

### Giai đoạn 1: Bổ sung Backend (Spring Boot)

1. **Mở rộng Response Wrapper / DTO:**
   - Thêm field `MachineStatusResponse` để trả payload chuẩn JSON như mục 3.
   - Tạo `MachineStatusDto`, `MachineStatusSummaryDto`, `MachineStatusHistoryDto` trong `payload/dto/`.
2. **Mở rộng `MachineStatusRepository`:**
   - Thêm query lọc theo `productType` và `status` (ví dụ `findByProductTypeAndStatus` hoặc `@Query` hỗ trợ `null`/tất cả) và `findDistinctProductTypes()` để trả danh sách `productTypes` cho bộ lọc.
3. **Viết `MachineStatusService` & `MachineStatusController`:**
   - `GET /api/machine-status`: Trả danh sách máy, danh sách `productTypes`, và `summary` KPI.
   - `GET /api/machine-status/{id}/history`: Trả lịch sử thay đổi trạng thái của máy.
   - `PUT /api/machine-status/{id}/status`: Cập nhật trạng thái mới và ghi log vào `MachineStatusHistory`.
4. **Seed dữ liệu test & Security:**
   - Kiểm tra rule `/api/machine-status/**` trong `WebSecurityConfig.java` (yêu cầu `.authenticated()` khi chạy thật với JWT).

### Giai đoạn 2: Xây dựng Service & Mapper ở Frontend (React)

1. **Tạo API Service (`src/features/management/machine_status_management/services/machineStatusApi.js`):**
   - Sử dụng `api` từ `../../../../api/api`:
     - `fetchMachineStatuses(params)`
     - `fetchMachineStatusHistory(machineId)`
     - `updateMachineStatus(machineId, status)`
2. **Tạo Mapper (`src/features/management/machine_status_management/mappers/machineStatusMapper.js`):**
   - Luồng dữ liệu chuẩn: `services/machineStatusApi.js` → `mappers/machineStatusMapper.js` → `hooks/useMachineStatusData.js` → Components.
   - Các hàm helper dùng chung toàn app (như `formatRelativeTime` tính `"3s trước"`) đặt tại `src/utils/dateUtils.js`.
   - Chuyển đổi từng item từ Backend DTO sang shape của `MachineStatusRectCard`:
     - `id: dto.id`
     - `code: dto.step ? 'ST-' + String(dto.step).padStart(2, '0') : 'MC-' + dto.id`
     - `name: dto.machineName`
     - `model: dto.productName || dto.lineName || dto.groupName || ''`
     - `productType: dto.productType || '-'`
     - `ip: dto.ipAddress`
     - `status: (dto.status || 'RUN').toUpperCase()`
     - `updateDate: dto.updateDate`

### Giai đoạn 3: Kết nối Hook `useMachineStatusData.js` & Hoàn thiện UI

1. **Nâng cấp `useMachineStatusData.js`:**
   - Thay `INITIAL_MACHINES` bằng `machines = []`, bổ sung `isLoading`, `error`.
   - Gọi `fetchMachineStatuses()` khi mount, khi bấm Refresh thủ công, và trong `setInterval` (`autoRefreshSeconds`).
   - Sử dụng `AbortController` để hủy request cũ nếu người dùng chuyển trang hoặc polling chồng chéo.
   - Cập nhật `productTypeOptions` từ API (`data.productTypes`) hoặc tính từ danh sách `machines` nhận về.
   - Lọc (`productType`, `status`) và sắp xếp (`name`, `ip`, `status`) có thể xử lý tại Client (khi số máy < 500) hoặc truyền trực tiếp qua Query Params lên Backend.
2. **Bổ sung Modal Chi Tiết & Lịch Sử Máy (tùy chọn mở rộng):**
   - Dùng state `selectedMachine` đã có sẵn trong `useMachineStatusData.js` để mở Modal xem thông tin chi tiết (`productName`, `lineName`, `groupName`, `step`, `updateDate`) và gọi `fetchMachineStatusHistory(selectedMachine.id)` hiển thị timeline chuyển trạng thái.
3. **Trạng thái Loading / Error:**
   - Hiển thị skeleton khi tải lần đầu (`isLoading`).
   - Nếu polling nền bị lỗi mạng, giữ nguyên danh sách máy đang hiển thị và hiện cảnh báo nhẹ kèm nút thử lại.

### Giai đoạn 4: Kiểm thử tích hợp (End-to-End Verification)

1. Khởi chạy Backend Spring Boot (`localhost:8080`) và test 3 endpoint qua Swagger UI (`/swagger-ui.html`).
2. Đăng nhập Frontend (`localhost:5173`) để lấy JWT token trong `localStorage.auth`.
3. Mở `/machine-status` và kiểm tra:
   - Thẻ máy hiển thị đúng `code`, `status`, `name`, `model`, `ip`, `productType` từ DB.
   - Bộ lọc Drawer lọc chính xác theo `productType` và `status`, `activeCount` trên Header/Handle cập nhật đúng (`0` / `1` / `2`).
   - Auto-Refresh (`10s` / `30s` / `60s`) và Refresh thủ công cập nhật dữ liệu mới nhất từ DB.
