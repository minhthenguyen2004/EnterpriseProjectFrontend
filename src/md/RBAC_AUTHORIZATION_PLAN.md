# Kế Hoạch Triển Khai Tính Năng Phân Quyền (RBAC & Permission-Based Authorization)

Tài liệu này đề xuất kiến trúc và lộ trình triển khai hệ thống phân quyền (**Role-Based Access Control — RBAC** kết hợp **Permission-based**) cho toàn bộ các chức năng hiện có trên cả **Frontend** (`src/features/`) và **Backend** (`src/backend/EnterpriseProject`).

---

## 1. Mục Tiêu & Nguyên Tắc Thiết Kế

- **Bảo mật hai lớp:**
  - **Backend (Bắt buộc):** Kiểm tra quyền tại tầng API bằng Spring Security (`@PreAuthorize`) trước khi thực thi logic nghiệp vụ.
  - **Frontend (Trải nghiệm người dùng):** Ẩn/vô hiệu hóa menu, route, và các nút thao tác (Thêm, Sửa, Xóa, Điều khiển, Mở khóa...) tương ứng với quyền của người dùng đang đăng nhập.
- **Linh hoạt (Permission-based):** Thay vì hardcode theo tên Role ở khắp nơi, hệ thống gán **Permission** cho **Role**, và gán **Role** cho **User** (`cardId`). Khi cần thay đổi quyền của một vai trò, chỉ cần cấu hình lại mà không cần sửa code.

---

## 2. Danh Sách Chức Năng & Ma Trận Quyền Hạn (Permission Matrix)

Dựa trên cấu trúc module hiện tại trong `src/features/` và các Controller trong `src/backend/EnterpriseProject/.../controller/`, hệ thống được chia thành các nhóm quyền sau:

### 2.1. Nhóm Quản Lý & Giám Sát (`src/features/management`)

| Module / Chức năng                                            | Controller tương ứng      | Mã quyền đề xuất (Permissions)                 |
| :------------------------------------------------------------ | :------------------------ | :--------------------------------------------- |
| **Quản lý dây chuyền tự động** (`automation_line_management`) | `AutolineController`      | `AUTOLINE_MGMT:VIEW`, `AUTOLINE_MGMT:EXPORT`   |
| **Quản lý trạng thái máy** (`machine_status_management`)      | `MachineStatusController` | `MACHINE_STATUS:VIEW`, `MACHINE_STATUS:UPDATE` |

### 2.2. Nhóm Cấu Hình & Điều Khiển (`src/features/config`)

| Module / Chức năng                                              | Controller tương ứng           | Mã quyền đề xuất (Permissions)                                                                   |
| :-------------------------------------------------------------- | :----------------------------- | :----------------------------------------------------------------------------------------------- |
| **Điều khiển dây chuyền** (`automation_line_control`)           | `AutolineControlController`    | `AUTOLINE_CONTROL:VIEW`, `AUTOLINE_CONTROL:EXECUTE`                                              |
| **Thao tác dây chuyền** (`autoline_operations`)                 | `AutolineOperationsController` | `AUTOLINE_OPS:VIEW`, `AUTOLINE_OPS:EXECUTE`                                                      |
| **Cấu hình & Mở khóa Carrier** (`carrier`)                      | `CarrierController`            | `CARRIER:VIEW`, `CARRIER:CREATE`, `CARRIER:UPDATE`, `CARRIER:DELETE`, `CARRIER:UNLOCK`           |
| **Cấu hình máy** (`machine`)                                    | `MachineConfigController`      | `MACHINE_CONFIG:VIEW`, `MACHINE_CONFIG:CREATE`, `MACHINE_CONFIG:UPDATE`, `MACHINE_CONFIG:DELETE` |
| **Mã lỗi MES** (`mes_error_code`)                               | _(Chưa có / Mock)_             | `MES_ERROR_CODE:VIEW`, `MES_ERROR_CODE:CREATE`, `MES_ERROR_CODE:UPDATE`, `MES_ERROR_CODE:DELETE` |
| **Cấu hình sản phẩm** (`products/nvidia`, `products/anonymity`) | _(Chưa có / Mock)_             | `PRODUCT_CONFIG:VIEW`, `PRODUCT_CONFIG:CREATE`, `PRODUCT_CONFIG:UPDATE`, `PRODUCT_CONFIG:DELETE` |
| **Cấu hình Rack & Tổng quan Rack** (`rack`, `rack/overview`)    | _(Chưa có / Mock)_             | `RACK_CONFIG:VIEW`, `RACK_CONFIG:CREATE`, `RACK_CONFIG:UPDATE`, `RACK_CONFIG:DELETE`             |
| **Bố trí trạm** (`station-layout`)                              | _(Chưa có / Mock)_             | `STATION_LAYOUT:VIEW`, `STATION_LAYOUT:UPDATE`                                                   |

### 2.3. Nhóm Quản Lý API (`src/features/api_management`)

| Module / Chức năng                          | Controller tương ứng      | Mã quyền đề xuất (Permissions) |
| :------------------------------------------ | :------------------------ | :----------------------------- |
| **Lịch sử gọi API** (`api_request_history`) | `ApiRequestLogController` | `API_LOG:VIEW`                 |

### 2.4. Nhóm Quản Trị Hệ Thống (Mới — phục vụ phân quyền)

| Module / Chức năng               | Controller mới             | Mã quyền đề xuất (Permissions)                                               |
| :------------------------------- | :------------------------- | :--------------------------------------------------------------------------- |
| **Quản lý người dùng**           | `UserManagementController` | `USER:VIEW`, `USER:CREATE`, `USER:UPDATE`, `USER:DELETE`, `USER:ASSIGN_ROLE` |
| **Quản lý vai trò & phân quyền** | `RolePermissionController` | `ROLE:VIEW`, `ROLE:CREATE`, `ROLE:UPDATE`, `ROLE:DELETE`                     |

---

## 3. Đề Xuất Các Vai Trò Mặc Định (Default Roles)

| Vai trò (Role) | Mô tả                       | Phạm vi quyền hạn                                                                                                                                                                                                         |
| :------------- | :-------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`ADMIN`**    | Quản trị viên hệ thống      | Toàn bộ quyền (`*`), bao gồm quản lý User, Role, Permission và xem `API_LOG:VIEW`.                                                                                                                                        |
| **`ENGINEER`** | Kỹ sư tự động hóa / Bảo trì | Toàn quyền xem, cấu hình (`MACHINE_CONFIG`, `CARRIER`, `RACK_CONFIG`, `PRODUCT_CONFIG`, `MES_ERROR_CODE`, `STATION_LAYOUT`), điều khiển (`AUTOLINE_CONTROL:EXECUTE`, `AUTOLINE_OPS:EXECUTE`), mở khóa (`CARRIER:UNLOCK`). |
| **`OPERATOR`** | Nhân viên vận hành          | Xem trạng thái máy, xem autoline, thực hiện một số thao tác vận hành được cấp phép (`AUTOLINE_OPS:VIEW`, `MACHINE_STATUS:VIEW`). Không được xóa/sửa cấu hình hệ thống.                                                    |
| **`VIEWER`**   | Người xem / Giám sát        | Chỉ có quyền `:VIEW` trên các màn hình Dashboard/Monitoring (`MACHINE_STATUS:VIEW`, `AUTOLINE_MGMT:VIEW`).                                                                                                                |

---

## 4. Thiết Kế Phía Backend (`src/backend/EnterpriseProject`)

### 4.1. Cơ sở dữ liệu & Entity

- **`Role` Entity:** `id`, `name` (VD: `ADMIN`, `ENGINEER`), `description`.
- **`Permission` Entity:** `id`, `code` (VD: `CARRIER:UNLOCK`), `module` (VD: `CARRIER`), `description`.
- **Quan hệ:**
  - `User` ↔ `Role` (`@ManyToMany` qua bảng `user_roles`).
  - `Role` ↔ `Permission` (`@ManyToMany` qua bảng `role_permissions`).

### 4.2. Authentication & JWT (`AuthController`, `JwtUtils`, `UserDetailsImpl`)

- Khi đăng nhập thành công (`POST /api/auth/login`), `UserDetailsImpl` load danh sách `roles` và `permissions` (dưới dạng `GrantedAuthority`).
- `LoginResponse` trả về thêm:
  ```json
  {
    "token": "...",
    "cardId": "...",
    "roles": ["ENGINEER"],
    "permissions": ["MACHINE_STATUS:VIEW", "CARRIER:UNLOCK", ...]
  }
  ```
- Bổ sung endpoint `GET /api/auth/me` để Frontend lấy lại thông tin user + permissions mới nhất khi reload trang.

### 4.3. Bảo vệ Endpoint (`WebSecurityConfig` — Không cần `@PreAuthorize` trên từng Controller)

Thay vì gắn `@PreAuthorize` rải rác lên từng method của Controller, có thể dùng một trong hai cách sau:

- **Cách A — Cấu hình tập trung (`requestMatchers`):** Khai báo toàn bộ luật `HttpMethod + URL Pattern -> Authority` tại `SecurityFilterChain` trong `WebSecurityConfig.java`.
- **Cách B — Phân quyền động từ Database (`DynamicAuthorizationManager` - Khuyên dùng):**
  - Bổ sung `httpMethod` và `urlPattern` vào bảng `Permission` (hoặc bảng `api_permissions`).
  - Viết `DynamicAuthorizationManager implements AuthorizationManager<RequestAuthorizationContext>` đọc mapping từ DB (có cache), so khớp request bằng `AntPathRequestMatcher` và kiểm tra `GrantedAuthority`.
  - Cho phép Admin thay đổi quyền của từng API ngay trên giao diện Website mà không cần sửa code hay build lại Backend.
- Xử lý ngoại lệ `AccessDeniedException` trong `GlobalExceptionHandler` trả về HTTP `403 Forbidden` với format chuẩn `APIResponse`.

---

## 5. Thiết Kế Phía Frontend (`src/`)

### 5.1. Lưu trữ & Hook phân quyền

- **Auth Store / Context:** Lưu `roles: string[]` và `permissions: string[]` từ `LoginResponse` (hoặc `/api/auth/me`).
- **Tạo custom hook `usePermission()`:**
  - `hasPermission(permissionCode)`: kiểm tra 1 quyền (nếu có role `ADMIN` thì trả về `true`).
  - `hasAnyPermission([code1, code2])`: kiểm tra có ít nhất 1 quyền.
  - `hasRole(roleName)`: kiểm tra vai trò.

### 5.2. Bảo vệ Route (`src/routes/routesConfig.jsx` & `ProtectedRoute.jsx`)

- Thêm thuộc tính `requiredPermissions?: string[]` vào cấu hình từng route trong `routesConfig.jsx`.
- Cập nhật `ProtectedRoute.jsx`:
  - Chưa đăng nhập → chuyển hướng `/login`.
  - Đã đăng nhập nhưng thiếu `requiredPermissions` → chuyển hướng `/403` (Trang Không có quyền truy cập trong `src/features/misc`).
- Lọc danh sách Menu/Sidebar dựa trên `requiredPermissions` để người dùng chỉ thấy các mục mình được phép vào.

### 5.3. Bảo vệ Giao diện / Nút bấm (`<PermissionGate>`)

- Tạo component `<PermissionGate permission="CARRIER:UNLOCK" fallback={null}>`:
  - Bọc các nút nhạy cảm như: **Mở khóa Carrier**, **Khởi động/Dừng dây chuyền**, **Thêm/Sửa/Xóa cấu hình**, **Xuất dữ liệu**.
- Với các nút cần hiển thị nhưng không cho bấm, truyền `disabled={!hasPermission(...)}` kèm Tooltip thông báo _"Bạn không có quyền thực hiện thao tác này"_.

### 5.4. Giao Diện Quản Trị Phân Quyền Trên Website (Access Control UI)

Xây dựng module quản trị phân quyền trực tiếp trên website (đề xuất đặt tại `src/features/management/access_control` hoặc `src/features/config/access_control`, chỉ user có quyền `USER:VIEW` / `ROLE:VIEW` mới thấy trên Sidebar):

1. **Tab 1 — Quản lý Người dùng (`User Management`):**
   - Bảng danh sách tài khoản (`cardId`, họ tên, phòng ban, trạng thái `ACTIVE/LOCKED`, danh sách Role đang giữ).
   - Tìm kiếm theo `cardId` / tên, lọc theo Role hoặc trạng thái.
   - Thao tác: Tạo tài khoản mới, Sửa thông tin, **Gán / Gỡ nhiều Role cho User** (Modal/Drawer chọn Role), Khóa / Mở khóa tài khoản, Reset mật khẩu.

2. **Tab 2 — Quản lý Vai trò & Ma trận Phân quyền (`Role & Permission Matrix`):**
   - Danh sách các Role (`ADMIN`, `ENGINEER`, `OPERATOR`, `VIEWER`, hoặc Role tự tạo mới).
   - Khi chọn một Role, hiển thị **Bảng Ma trận Quyền hạn (Permission Matrix)** nhóm theo từng module (`Management`, `Config`, `API Management`, `System Admin`):
     - Các cột hành động: `Xem (VIEW)`, `Tạo (CREATE)`, `Sửa (UPDATE)`, `Xóa (DELETE)`, `Thực thi/Điều khiển (EXECUTE/UNLOCK)`.
     - Hỗ trợ nút **"Chọn tất cả theo module"** và **"Lưu thay đổi"**.
   - Tạo mới / Nhân bản (Clone) Role, Xóa Role (chặn xóa nếu Role đang có User sử dụng).

3. **Tab 3 — Cấu hình Quyền API Động (`API Endpoint Mapping` — nếu dùng `DynamicAuthorizationManager`):**
   - Hiển thị danh sách các API endpoint (`HTTP Method`, `URL Pattern`, `Permission Code` tương ứng).
   - Cho phép Admin gán lại `Permission Code` cho từng API endpoint trực tiếp trên web mà không cần deploy lại Backend.

4. **Tab 4 — Nhật ký Phân quyền (`Audit Log` - Tùy chọn mở rộng):**
   - Ghi nhận lại ai đã thay đổi Role của User nào, hoặc sửa Permission của Role nào, vào thời gian nào để phục vụ kiểm tra bảo mật.

---

## 6. Lộ Trình Triển Khai (Implementation Roadmap)

1. **Phase 1 — Backend Core (DB & Security):**
   - Tạo Entity & Repository cho `Role`, `Permission`.
   - Viết Data Seeder khởi tạo sẵn 4 Role mặc định và toàn bộ danh sách Permission ở Mục 2.
   - Cập nhật `UserDetailsImpl`, `LoginResponse`, `GET /api/auth/me` và bật `@EnableMethodSecurity`.
2. **Phase 2 — Backend API Protection & Admin API:**
   - Gắn `@PreAuthorize` cho toàn bộ 7 Controller nghiệp vụ hiện có.
   - Xây dựng `UserManagementController` và `RolePermissionController`.
3. **Phase 3 — Frontend Auth & Route Guard:**
   - Cập nhật Auth Store/Context lưu `roles` và `permissions`.
   - Xây dựng `usePermission()`, `<PermissionGate>`, trang `403 Forbidden`.
   - Cập nhật `routesConfig.jsx`, `ProtectedRoute.jsx` và lọc Sidebar Menu.
4. **Phase 4 — Frontend UI Guard & Admin UI:**
   - Áp dụng `<PermissionGate>` vào các nút thao tác trong `config/*`, `management/*`, `api_management/*`.
   - Xây dựng màn hình Quản lý User & Phân quyền Role.
5. **Phase 5 — Kiểm thử (Testing):**
   - Test gọi API trực tiếp (Postman/Swagger) với các tài khoản `ADMIN`, `ENGINEER`, `OPERATOR`, `VIEWER` để đảm bảo trả về `403` đúng quy định.
   - Test giao diện Frontend: ẩn/hiện menu, nút bấm và chặn truy cập URL trực tiếp.

---

## 7. Kế Hoạch Cập Nhật Theo Yêu Cầu Mới (3 Vai Trò Chung & Giao Diện Hệ Thống)

### 7.1. Phân Quyền Chi Tiết Trong `WebSecurityConfig.java`

Cấu trúc phân quyền trong `SecurityFilterChain` của [WebSecurityConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/security/WebSecurityConfig.java) được chia rõ thành 4 tầng:

1. **Nhóm Public (Không cần đăng nhập — `permitAll()`):**
   - `HttpMethod.OPTIONS, "/**"` (CORS preflight)
   - `/api/auth/**` (Login, Logout)
   - `/api/public/**`
   - Swagger & OpenAPI: `/v2/api-docs`, `/v3/api-docs/**`, `/swagger-ui/**`, `/swagger-ui.html`, `/swagger-resources/**`, `/configuration/**`, `/webjars/**`
   - `/favicon.ico`, `/error`

2. **Nhóm Quản trị Hệ thống (`/api/access-control/**`, `/api/admin/**`):**
   - Chỉ `ADMIN` và `SUPER_ADMIN` được phép truy cập (riêng thao tác tạo/gán quyền `SUPER_ADMIN` chỉ dành cho `SUPER_ADMIN`).

3. **Nhóm Nghiệp vụ (`DynamicAuthorizationManager`):**
   - Toàn bộ các API nghiệp vụ còn lại (`/api/autoline/**`, `/api/machine-status/**`, `/api/carriers/**`, `/api/machine-config/**`, `/api/autoline-control/**`, `/api/autoline-operations/**`, `/api/api-logs/**`) đi qua `DynamicAuthorizationManager`:
     - **`USER`**: Chủ yếu hiện các quyền **Xem (`:VIEW`)** trên các màn hình giám sát, cấu hình và tra cứu.
     - **`ADMIN`**: Bao gồm quyền của `USER` và hiện thêm các quyền **Thêm (`:CREATE`), Sửa (`:UPDATE`), Xóa (`:DELETE`), Thực thi/Điều khiển (`:EXECUTE`, `:UNLOCK`)** trên các module nghiệp vụ & cấu hình.
     - **`SUPER_ADMIN`**: Có **tất cả các quyền ở trên**, cộng thêm quyền **Tạo tài khoản (`USER:CREATE`)** và **Gán quyền hạn cho các quyền dưới (`USER:ASSIGN_ROLE`, `ROLE:UPDATE`, quản trị phân quyền hệ thống)** (`bypass` mọi kiểm tra chi tiết).

4. **Xử lý lỗi bảo mật:**
   - Chưa đăng nhập → `AuthEntryPoint` trả về `401 Unauthorized`.
   - Không đủ quyền → `AccessDeniedHandler` trả về `403 Forbidden`.

---

### 7.2. Trang Đăng Ký Tài Khoản (Mục `Hệ thống`)

- **Vị trí Menu:** Nằm trong nhóm **HỆ THỐNG** trên Sidebar (`/system/register-user` hoặc `/register-user`).
- **Chức năng:**
  - Form tạo tài khoản mới: `Card ID`, `Username`, `Họ tên`, `Mật khẩu`, `Phòng ban`.
  - **Chọn Quyền chung (Bắt buộc chọn 1 trong 3):**
    - `USER`
    - `ADMIN`
    - `SUPER ADMIN`
  - Gọi API `POST /api/access-control/users` để tạo user và gán role tương ứng.

---

### 7.3. Trang Phân Quyền Hệ Thống (Chỉ 1 Bảng Duy Nhất)

- **Giao diện chính:** Chỉ hiển thị **1 bảng duy nhất** danh sách người dùng (`Card ID`, `Họ tên`, `Phòng ban`, `Quyền chung`, `Trạng thái`, `Thao tác`).
- **Mỗi dòng có 3 nút:**
  1. **Xem chi tiết:** Mở Modal hiển thị đầy đủ thông tin tài khoản, quyền chung và danh sách quyền chi tiết đang có.
  2. **Sửa thông tin:** Mở Modal cho phép chỉnh sửa `Họ tên`, `Phòng ban`, `Trạng thái (ACTIVE / LOCKED)`.
  3. **Phân quyền:** Mở Modal Phân quyền với luồng 2 bước:
     - **Bước 1 — Chọn Quyền chung:** Dropdown/Radio chọn `USER`, `ADMIN`, hoặc `SUPER ADMIN`.
     - **Bước 2 — Bật/Tắt Quyền chi tiết:** Hệ thống tự động **lọc ra danh sách các quyền chi tiết tương ứng với Quyền chung vừa chọn** (theo nhóm module), cho phép người dùng **bật/tắt (toggle)** từng quyền rồi bấm **Lưu**.

---

## 8. Phác Thảo Giao Diện & Thống Kê Chi Tiết Toàn Bộ API Hiện Có

### 8.1. Phác Thảo Giao Diện (Wireframe)

#### A. Trang Đăng Ký Tài Khoản (Mục `Hệ thống` -> `/register-user`)

```text
+-------------------------------------------------------------------+
| [PageHeaderBar] Đăng Ký Tài Khoản Mới                             |
+-------------------------------------------------------------------+
|  Card ID *         : [_______________________]                    |
|  Username *        : [_______________________]                    |
|  Họ và tên *       : [_______________________]                    |
|  Mật khẩu *        : [_______________________]                    |
|  Phòng ban         : [_______________________]                    |
|                                                                   |
|  Quyền chung *     : ( ) USER   ( ) ADMIN   ( ) SUPER ADMIN       |
|                                                                   |
|                      [ Hủy ]   [ Tạo tài khoản ]                  |
+-------------------------------------------------------------------+
```

#### B. Trang Phân Quyền Hệ Thống (Mục `Hệ thống` -> `/access-control` — Chỉ 1 bảng duy nhất)

```text
+-------------------------------------------------------------------+
| [PageHeaderBar] Phân Quyền Hệ Thống                    [Làm mới]  |
+-------------------------------------------------------------------+
| Tìm kiếm: [Card ID / Họ tên...]   Lọc Role: [Tất cả v]            |
+-------------------------------------------------------------------+
| Card ID | Họ tên        | Phòng ban | Quyền chung | Trạng thái | Thao tác |
|---------|---------------|-----------|-------------|------------|----------|
| CARD001 | Nguyễn Q. Trị | Ban QT    | SUPER ADMIN | ACTIVE     | [Xem] [Sửa] [Phân quyền] |
| CARD004 | Phạm N. Dùng  | Kỹ thuật  | USER        | ACTIVE     | [Xem] [Sửa] [Phân quyền] |
+-------------------------------------------------------------------+

[Modal Phân quyền khi bấm nút "Phân quyền"]:
+-------------------------------------------------------------------+
| Phân quyền cho: CARD004 - Phạm N. Dùng                        [X] |
+-------------------------------------------------------------------+
| 1. Chọn Quyền chung:  (•) USER   ( ) ADMIN   ( ) SUPER ADMIN      |
|-------------------------------------------------------------------|
| 2. Quyền chi tiết tương ứng (Bật/Tắt):                            |
|   [x] MACHINE_STATUS:VIEW      [x] AUTOLINE_MGMT:VIEW             |
|   [x] CARRIER:VIEW             [ ] API_LOG:VIEW                   |
|   ... (tự động lọc danh sách quyền theo Quyền chung đã chọn)     |
+-------------------------------------------------------------------+
|                                        [ Đóng ]   [ Lưu thay đổi] |
+-------------------------------------------------------------------+
```

---

### 8.2. Thống Kê Chi Tiết Toàn Bộ API Hiện Có (Từ Backend Controllers)

| Nhóm / Controller                                        | Method   | Endpoint đầy đủ                                                         | Quyền đề xuất (`Permission`) |
| :------------------------------------------------------- | :------- | :---------------------------------------------------------------------- | :--------------------------- |
| **Auth** (`AuthController`)                              | `POST`   | `/api/auth/login`                                                       | _Public_ (`permitAll`)       |
|                                                          | `POST`   | `/api/auth/logout`                                                      | _Public_ (`permitAll`)       |
|                                                          | `GET`    | `/api/auth/me`                                                          | _Authenticated_              |
| **Access Control** (`AccessControlController`)           | `GET`    | `/api/access-control/users`                                             | `ADMIN`, `SUPER_ADMIN`       |
|                                                          | `PUT`    | `/api/access-control/users/{userId}/roles`                              | `SUPER_ADMIN`                |
|                                                          | `PATCH`  | `/api/access-control/users/{userId}/status`                             | `ADMIN`, `SUPER_ADMIN`       |
|                                                          | `GET`    | `/api/access-control/roles`                                             | `ADMIN`, `SUPER_ADMIN`       |
|                                                          | `PUT`    | `/api/access-control/roles/{roleId}/permissions`                        | `SUPER_ADMIN`                |
|                                                          | `GET`    | `/api/access-control/permissions`                                       | `ADMIN`, `SUPER_ADMIN`       |
|                                                          | `PUT`    | `/api/access-control/permissions/{permissionId}/mapping`                | `SUPER_ADMIN`                |
| **Autoline Management** (`AutolineController`)           | `GET`    | `/api/autoline/filters`                                                 | `AUTOLINE_MGMT:VIEW`         |
|                                                          | `GET`    | `/api/autoline/overview`                                                | `AUTOLINE_MGMT:VIEW`         |
|                                                          | `GET`    | `/api/autoline/machines/{ipAddress}/detail`                             | `AUTOLINE_MGMT:VIEW`         |
|                                                          | `GET`    | `/api/autoline/machines/{ipAddress}/telemetry`                          | `AUTOLINE_MGMT:VIEW`         |
|                                                          | `GET`    | `/api/autoline/sn-details/{snDetailId}/telemetry`                       | `AUTOLINE_MGMT:VIEW`         |
| **Machine Status** (`MachineStatusController`)           | `GET`    | `/api/machine-status`                                                   | `MACHINE_STATUS:VIEW`        |
|                                                          | `GET`    | `/api/machine-status/{id}/history`                                      | `MACHINE_STATUS:VIEW`        |
|                                                          | `PUT`    | `/api/machine-status/{id}/status`                                       | `MACHINE_STATUS:UPDATE`      |
| **Autoline Control** (`AutolineControlController`)       | `GET`    | `/api/autoline-control/options`                                         | `AUTOLINE_CONTROL:VIEW`      |
|                                                          | `GET`    | `/api/autoline-control/sfc/context`                                     | `AUTOLINE_CONTROL:VIEW`      |
|                                                          | `GET`    | `/api/autoline-control/alabel/lookup`                                   | `AUTOLINE_CONTROL:VIEW`      |
|                                                          | `GET`    | `/api/autoline-control/alabel/sn-details`                               | `AUTOLINE_CONTROL:VIEW`      |
|                                                          | `GET`    | `/api/autoline-control/alabel/error-logs`                               | `AUTOLINE_CONTROL:VIEW`      |
|                                                          | `GET`    | `/api/autoline-control/action-logs`                                     | `AUTOLINE_CONTROL:VIEW`      |
| **Autoline Operations** (`AutolineOperationsController`) | `GET`    | `/api/autoline-operations/lookup`                                       | `AUTOLINE_OPS:VIEW`          |
| **Carrier** (`CarrierController`)                        | `GET`    | `/api/carriers/realtime`                                                | `CARRIER:VIEW`               |
|                                                          | `GET`    | `/api/carriers/{carrierCode}/inspections`                               | `CARRIER:VIEW`               |
|                                                          | `POST`   | `/api/carriers/{carrierCode}/inspect`                                   | `CARRIER:UPDATE`             |
|                                                          | `POST`   | `/api/carriers/{carrierCode}/lock`                                      | `CARRIER:UPDATE`             |
|                                                          | `POST`   | `/api/carriers/{carrierCode}/unlock`                                    | `CARRIER:UNLOCK`             |
|                                                          | `GET`    | `/api/carriers/unlock/history`                                          | `CARRIER:VIEW`               |
|                                                          | `POST`   | `/api/carriers/unlock/line`                                             | `CARRIER:UNLOCK`             |
|                                                          | `POST`   | `/api/carriers/unlock/batch`                                            | `CARRIER:UNLOCK`             |
|                                                          | `GET`    | `/api/carriers/configs`                                                 | `CARRIER:VIEW`               |
|                                                          | `POST`   | `/api/carriers/configs`                                                 | `CARRIER:CREATE`             |
|                                                          | `PUT`    | `/api/carriers/configs/{id}`                                            | `CARRIER:UPDATE`             |
|                                                          | `PATCH`  | `/api/carriers/configs/{id}/toggle-active`                              | `CARRIER:UPDATE`             |
|                                                          | `DELETE` | `/api/carriers/configs/{id}`                                            | `CARRIER:DELETE`             |
| **Machine Config** (`MachineConfigController`)           | `GET`    | `/api/machine-configs`                                                  | `MACHINE_CONFIG:VIEW`        |
|                                                          | `GET`    | `/api/machine-configs/{id}`                                             | `MACHINE_CONFIG:VIEW`        |
|                                                          | `POST`   | `/api/machine-configs`                                                  | `MACHINE_CONFIG:CREATE`      |
|                                                          | `PUT`    | `/api/machine-configs/{id}`                                             | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `DELETE` | `/api/machine-configs/{id}`                                             | `MACHINE_CONFIG:DELETE`      |
|                                                          | `GET`    | `/api/machine-configs/{id}/validation-keys`                             | `MACHINE_CONFIG:VIEW`        |
|                                                          | `POST`   | `/api/machine-configs/{id}/validation-keys`                             | `MACHINE_CONFIG:CREATE`      |
|                                                          | `PUT`    | `/api/machine-configs/{id}/validation-keys/{keyId}`                     | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `PATCH`  | `/api/machine-configs/{id}/validation-keys/{keyId}/toggle-active`       | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `DELETE` | `/api/machine-configs/{id}/validation-keys/{keyId}`                     | `MACHINE_CONFIG:DELETE`      |
|                                                          | `GET`    | `/api/machine-configs/{id}/routing-configs`                             | `MACHINE_CONFIG:VIEW`        |
|                                                          | `PUT`    | `/api/machine-configs/{id}/routing-configs/step-settings`               | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `POST`   | `/api/machine-configs/{id}/routing-configs/twin-steps`                  | `MACHINE_CONFIG:CREATE`      |
|                                                          | `PUT`    | `/api/machine-configs/{id}/routing-configs/twin-steps/{stepId}`         | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `DELETE` | `/api/machine-configs/{id}/routing-configs/twin-steps/{stepId}`         | `MACHINE_CONFIG:DELETE`      |
|                                                          | `GET`    | `/api/machine-configs/{id}/uph-config`                                  | `MACHINE_CONFIG:VIEW`        |
|                                                          | `PUT`    | `/api/machine-configs/{id}/uph-config`                                  | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `GET`    | `/api/machine-configs/{id}/screw-configs`                               | `MACHINE_CONFIG:VIEW`        |
|                                                          | `POST`   | `/api/machine-configs/{id}/screw-configs`                               | `MACHINE_CONFIG:CREATE`      |
|                                                          | `PUT`    | `/api/machine-configs/{id}/screw-configs/{screwId}`                     | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `PATCH`  | `/api/machine-configs/{id}/screw-configs/{screwId}/toggle-active`       | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `DELETE` | `/api/machine-configs/{id}/screw-configs/{screwId}`                     | `MACHINE_CONFIG:DELETE`      |
|                                                          | `GET`    | `/api/machine-configs/{id}/pressfit-configs`                            | `MACHINE_CONFIG:VIEW`        |
|                                                          | `POST`   | `/api/machine-configs/{id}/pressfit-configs`                            | `MACHINE_CONFIG:CREATE`      |
|                                                          | `PUT`    | `/api/machine-configs/{id}/pressfit-configs/{pressfitId}`               | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `PATCH`  | `/api/machine-configs/{id}/pressfit-configs/{pressfitId}/toggle-active` | `MACHINE_CONFIG:UPDATE`      |
|                                                          | `DELETE` | `/api/machine-configs/{id}/pressfit-configs/{pressfitId}`               | `MACHINE_CONFIG:DELETE`      |
|                                                          | `GET`    | `/api/machine-configs/{id}/history`                                     | `MACHINE_CONFIG:VIEW`        |
|                                                          | `POST`   | `/api/machine-configs/{id}/history/{logId}/rollback`                    | `MACHINE_CONFIG:UPDATE`      |
| **API Request Log** (`ApiRequestLogController`)          | `GET`    | `/api/api-request-logs/filters`                                         | `API_LOG:VIEW`               |
|                                                          | `GET`    | `/api/api-request-logs`                                                 | `API_LOG:VIEW`               |

---

### 8.3. Kế Hoạch Bật/Tắt Quyền Hạn Theo Từng API & Role

1. **Tự động khởi tạo (Data Seeding) toàn bộ API ở Mục 8.2:**
   - Bổ sung vào `DataInitializer.java` danh sách toàn bộ `Permission` tương ứng với các API ở Mục 8.2 (gồm `code`, `module`, `httpMethod`, `urlPattern`, `description`).
   - Gán mặc định khi khởi tạo lần đầu:
     - **`ROLE_USER`**: Bật mặc định các quyền `:VIEW`.
     - **`ROLE_ADMIN`**: Bật mặc định toàn bộ quyền nghiệp vụ & cấu hình (`:VIEW`, `:CREATE`, `:UPDATE`, `:DELETE`, `:UNLOCK`, `:EXECUTE`).
     - **`ROLE_SUPER_ADMIN`**: Toàn quyền (luôn `bypass` trong `DynamicAuthorizationManager`).

2. **Luồng Bật/Tắt trực tiếp theo Role:**
   - Trong Modal **Phân quyền**, sau khi chọn **Quyền chung** (`USER`, `ADMIN`, `SUPER ADMIN`):
     - Danh sách quyền chi tiết được **nhóm theo từng Module** (`Autoline Management`, `Machine Status`, `Carrier`, `Machine Config`, `API Log`, ...).
     - Mỗi mục hiển thị rõ: **Switch Bật/Tắt** + **Mã quyền (`code`)** + **API tương ứng (`METHOD /api/...`)**.
     - Hỗ trợ nút **"Bật/Tắt tất cả"** theo từng Module.
   - Khi bấm **Lưu**, Frontend gọi `PUT /api/access-control/roles/{roleId}/permissions` để cập nhật bảng `role_permissions`; `DynamicAuthorizationManager` sẽ áp dụng ngay lập tức cho mọi request tiếp theo mà không cần khởi động lại Backend.

---

## 9. Bảng Tổng Hợp Hạng Mục Tính Năng Theo Từng Role

| Nhóm / Hạng mục tính năng | `USER` | `ADMIN` | `SUPER ADMIN` |
| :--- | :--- | :--- | :--- |
| **1. Quản lý Dây chuyền Tự động** (`/autoline-management`) | Xem tổng quan, lọc, xem chi tiết máy & telemetry | Toàn quyền của `USER` + xuất dữ liệu | Toàn quyền |
| **2. Quản lý Trạng thái Máy** (`/machine-status`) | Xem trạng thái máy & lịch sử | Toàn quyền của `USER` + cập nhật trạng thái máy | Toàn quyền |
| **3. Điều khiển Dây chuyền** (`/config/automation-line-control`) | Xem thông tin, tra cứu SFC / Alabel / Action Log | Toàn quyền của `USER` + thực thi điều khiển | Toàn quyền |
| **4. Thao tác Dây chuyền** (`/config/autoline-operations`) | Tra cứu thao tác dây chuyền | Toàn quyền của `USER` + thực thi thao tác | Toàn quyền |
| **5. Cấu hình & Mở khóa Khay (Carrier)** (`/config/carrier`, `/config/unlock-carrier`) | Xem trạng thái realtime, lịch sử kiểm tra & mở khóa | Toàn quyền của `USER` + Thêm/Sửa/Xóa cấu hình, Kiểm tra, Khóa/Mở khóa khay | Toàn quyền |
| **6. Cấu hình Máy** (`/config/machine`) | Xem danh sách, chi tiết, routing, UPH, screw, pressfit, lịch sử | Toàn quyền của `USER` + Thêm/Sửa/Xóa cấu hình & Rollback lịch sử | Toàn quyền |
| **7. Mã lỗi MES, Sản phẩm, Rack, Bố trí trạm** | Xem thông tin cấu hình | Toàn quyền của `USER` + Thêm/Sửa/Xóa cấu hình | Toàn quyền |
| **8. Lịch sử gọi API** (`/api-management/api-request-history`) | Xem & lọc lịch sử gọi API | Xem & lọc lịch sử gọi API | Toàn quyền |
| **9. Hệ thống — Phân quyền hệ thống** (`/access-control`) | *Không có quyền truy cập* | Xem danh sách user, sửa thông tin cơ bản & khóa/mở khóa user | Toàn quyền + **Gán Role & Bật/Tắt quyền chi tiết** |
| **10. Hệ thống — Đăng ký tài khoản** (`/register-user`) | *Không có quyền truy cập* | *Không có quyền truy cập* | **Tạo tài khoản mới** & chọn quyền chung (`USER`, `ADMIN`, `SUPER ADMIN`) |
