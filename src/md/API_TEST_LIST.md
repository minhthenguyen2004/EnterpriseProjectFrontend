# Danh Sách API Backend Để Test (Auth & Access Control + Business APIs)

Base URL: `http://localhost:8080`
Header bắt buộc (trừ `/api/auth/login` và `/api/auth/logout`):

```http
Authorization: Bearer <jwtToken>
Content-Type: application/json
```

---

## 1. Authentication (`AuthController`)

### 1.1. Đăng nhập

- **POST** `/api/auth/login` _(Public)_

```json
{
  "cardId": "CARD001",
  "password": "12345678"
}
```

### 1.2. Lấy thông tin user hiện tại (kèm roles & permissions)

- **GET** `/api/auth/me` _(Authenticated)_

### 1.3. Đăng xuất

- **POST** `/api/auth/logout` _(Public)_

---

## 2. Access Control (`AccessControlController`)

### 2.1. Danh sách người dùng (kèm roles & permissions)

- **GET** `/api/access-control/users` _(Quyền: `ACCESS_CONTROL:VIEW`)_

### 2.2. Tạo tài khoản mới

- **POST** `/api/access-control/users` _(Quyền: `USER:CREATE`)_

```json
{
  "cardId": "CARD180",
  "username": "testuser180",
  "fullName": "Nguyễn Văn Test",
  "password": "12345678",
  "department": "Phòng Kỹ Thuật",
  "role": "ROLE_USER"
}
```

_(Giá trị `role`: `ROLE_USER`, `ROLE_ADMIN`, hoặc `ROLE_SUPER_ADMIN`)_

### 2.3. Cập nhật thông tin cơ bản user

- **PUT** `/api/access-control/users/{userId}`

```json
{
  "fullName": "Nguyễn Văn Đã Sửa",
  "department": "Ban Quản Trị",
  "status": "ACTIVE"
}
```

_(Giá trị `status`: `ACTIVE` hoặc `LOCKED`)_

### 2.4. Khóa / Mở khóa tài khoản

- **PATCH** `/api/access-control/users/{userId}/status`

```json
{
  "status": "LOCKED"
}
```

### 2.5. Gán Role cho user

- **PUT** `/api/access-control/users/{userId}/roles` _(Quyền: `USER:ASSIGN_ROLE`)_

```json
[1]
```

_(Body là mảng `roleId`)_

### 2.6. Bật / Tắt quyền chi tiết riêng cho từng user (`user_permissions`)

- **PUT** `/api/access-control/users/{userId}/permissions`

```json
["AUTOLINE_MGMT:VIEW", "MACHINE_STATUS:VIEW", "CARRIER:VIEW"]
```

_(Body là mảng `permission.code`)_

### 2.7. Xóa tài khoản user

- **DELETE** `/api/access-control/users/{userId}`

### 2.8. Danh sách Roles & Permissions

- **GET** `/api/access-control/roles`
- **GET** `/api/access-control/permissions`

### 2.9. Cập nhật quyền mặc định của 1 Role

- **PUT** `/api/access-control/roles/{roleId}/permissions` _(Quyền: `ROLE:UPDATE`)_

```json
["AUTOLINE_MGMT:VIEW", "MACHINE_STATUS:VIEW"]
```

### 2.10. Cập nhật mapping URL cho 1 Permission

- **PUT** `/api/access-control/permissions/{permissionId}/mapping`

```json
{
  "httpMethod": "GET",
  "urlPattern": "/api/machine-status/**"
}
```

---

## 3. Các API Nghiệp Vụ (Kiểm Tra Qua `DynamicAuthorizationManager`)

| Nhóm                 | Method   | Endpoint                                                             | Permission yêu cầu      |
| :------------------- | :------- | :------------------------------------------------------------------- | :---------------------- |
| **Autoline Mgmt**    | `GET`    | `/api/autoline/filters`, `/api/autoline/overview`                    | `AUTOLINE_MGMT:VIEW`    |
| **Machine Status**   | `GET`    | `/api/machine-status`, `/api/machine-status/{id}/history`            | `MACHINE_STATUS:VIEW`   |
| **Machine Status**   | `PUT`    | `/api/machine-status/{id}/status`                                    | `MACHINE_STATUS:UPDATE` |
| **Autoline Control** | `GET`    | `/api/autoline-control/options`, `/api/autoline-control/action-logs` | `AUTOLINE_CONTROL:VIEW` |
| **Autoline Ops**     | `GET`    | `/api/autoline-operations/lookup`                                    | `AUTOLINE_OPS:VIEW`     |
| **Carrier**          | `GET`    | `/api/carriers/realtime`, `/api/carriers/configs`                    | `CARRIER:VIEW`          |
| **Carrier**          | `POST`   | `/api/carriers/configs`                                              | `CARRIER:CREATE`        |
| **Carrier**          | `PUT`    | `/api/carriers/configs/{id}`                                         | `CARRIER:UPDATE`        |
| **Carrier**          | `POST`   | `/api/carriers/{carrierCode}/unlock`, `/api/carriers/unlock/batch`   | `CARRIER:UNLOCK`        |
| **Carrier**          | `DELETE` | `/api/carriers/configs/{id}`                                         | `CARRIER:DELETE`        |
| **Machine Config**   | `GET`    | `/api/machine-configs`, `/api/machine-configs/{id}`                  | `MACHINE_CONFIG:VIEW`   |
| **Machine Config**   | `POST`   | `/api/machine-configs`                                               | `MACHINE_CONFIG:CREATE` |
| **Machine Config**   | `PUT`    | `/api/machine-configs/{id}`                                          | `MACHINE_CONFIG:UPDATE` |
| **Machine Config**   | `DELETE` | `/api/machine-configs/{id}`                                          | `MACHINE_CONFIG:DELETE` |
| **API Log**          | `GET`    | `/api/api-request-logs`, `/api/api-request-logs/filters`             | `API_LOG:VIEW`          |
