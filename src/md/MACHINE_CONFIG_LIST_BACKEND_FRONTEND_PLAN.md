# Tài Liệu Ghép Nối Backend & Frontend — Quản Lý Cấu Hình Máy (`MachineConfigPage`)

Tài liệu này tổng hợp toàn bộ kiến trúc, API contract và các phần đã hoàn thành khi kết nối Backend (`src/backend/EnterpriseProject`) và Frontend (`src/features/config/machine`) cho module **Machine Configuration**:

- **Phần A (Đã hoàn thành):** Danh sách cấu hình máy (`GET /api/machine-configs`), KPI tổng quan, bảng 13 cột thu gọn, cột `Step` (chỉ hiển thị số + badge `SFC` theo `isSfcStation`), cột `Keys` (`isSfc/total` từ `product_configs`), tìm kiếm, lọc theo cột (Portal), sắp xếp, phân trang và modal xem chi tiết (`MachineConfigDetailModal`).
- **Phần B (Đã hoàn thành):** Thêm mới (`POST`), Xem chi tiết (`GET /{id}`), Sửa (`PUT /{id}`) và Xóa (`DELETE /{id}`) cấu hình máy cùng 5 cờ vận hành Tab 1 (`machine_configs`).
- **Phần C (Đã hoàn thành):** Kết nối Backend & Frontend cho **6 tab cấu hình chuyên sâu còn lại** trong `MachineConfigFormModal` (Validation Keys, Routing Configs, UPH Config, Screw Config, Pressfit Config, History & Restore / Rollback).

---

## 1. Bảng Chính (`MachineConfigPage`) — Phần A & Phần B

### 1.1. Backend (`src/backend/EnterpriseProject`)

- **Entity & Enum:**
  - [MachineConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/MachineConfig.java) (`machine_configs`): thông tin định danh & vị trí trạm máy (`customer`, `factory`, `floor`, `productName`, `productType`, `lineName`, `groupName`, `step`, `machineName`, `stationIp`, `hostName`, `description`), cờ `isActive`, `createDate`, `updateDate` _(đã tách 5 cờ vận hành sang `step_configs`)_.
  - [StepConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/StepConfig.java) (`step_configs`): dùng `BooleanFlag` (`@Enumerated(EnumType.STRING)` — `TRUE`/`FALSE`) đồng bộ cho tất cả 7 cờ (`allowCarrierSwap`, `resolveCarrierFromSN`, `isSfcStation`, `isAutoLine`, `allowFail`, `sfcOnlyPass`, `isSfcPreCheck`) để lưu trọn vẹn 5 cờ vận hành Tab 1 cùng quy tắc định tuyến (`mainKey`, `uploadDataMode`, `twinStep`, `sfcTriggerStep`).
  - [ProductConfig.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ProductConfig.java) (`product_configs`): đã cấu hình `@Enumerated(EnumType.STRING)` (`length = 10`) cho các trường `BooleanFlag`.
- **Repository:**
  - [MachineConfigRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/MachineConfigRepository.java): `findAllByOrderByIdAsc()`, `existsByStationIp(...)`, `existsByStationIpAndIdNot(...)`.
  - [ProductConfigRepository.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/repository/ProductConfigRepository.java): `countKeysGrouped(@Param("sfcFlag") BooleanFlag sfcFlag)` và `findByMachineScope(...)`.
- **DTOs & Input:**
  - `MachineConfigSummaryDto`, `MachineConfigListResponseDto`, `MachineConfigDetailDto` (có `createDate`, `updateDate` và 5 cờ vận hành), `MachineConfigUpsertRequest`.
- **Service & Controller:**
  - [MachineConfigServiceImpl.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/service/MachineConfigServiceImpl.java): CRUD `machine_configs`, validate trùng `stationIp` (`409 Conflict`), tính `keys` theo `Map` (`1` query gom nhóm tránh `N+1`), đọc & đồng bộ 5 cờ vận hành Tab 1 + badge `SFC` trực tiếp với bảng `step_configs` (`StepConfig`), tự động ghi `ActionLog` khi Create / Update / Delete.
  - [MachineConfigController.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/controller/MachineConfigController.java):
    - `GET /api/machine-configs`
    - `GET /api/machine-configs/{id}`
    - `POST /api/machine-configs`
    - `PUT /api/machine-configs/{id}`
    - `DELETE /api/machine-configs/{id}`
  - [GlobalExceptionHandler.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/validation/GlobalExceptionHandler.java): xử lý `ResponseStatusException` trả `APIResponse(false, message)`.

### 1.2. Frontend (`src/features/config/machine`)

- **API & Mapper:**
  - [machineConfigApi.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/services/machineConfigApi.js)
  - [machineConfigMapper.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/mappers/machineConfigMapper.js): `formatStepLabel` (trả số bước thuần như `"1"`), `parseStepNumber`, `mapMachineSummaryFromApi`, `mapMachineDetailFromApi` (map `createdAt`, `updatedAt`), `mapMachineFormToRequest`.
- **Giao diện bảng & lọc (`components/table/`):**
  - [MachineConfigTable.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/table/MachineConfigTable.jsx) & [MachineConfigTableRow.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/table/MachineConfigTableRow.jsx): thu gọn độ rộng cột (`px-2`, `min-w-*` gọn gàng); cột `Step` chỉ hiện số và kèm badge `SFC` khi `isSfcStation = true`.
  - [MachineColumnFilterDropdown.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/table/MachineColumnFilterDropdown.jsx): render popover qua `createPortal(..., document.body)` với `position: fixed` để tránh bị `overflow-x-auto` che nút **Apply**; sửa key i18n (`columnFilter.clearAll`, `columnFilter.noValues`, `columnFilter.resetColumn`) và đồng bộ màu `isFoxconn`.
  - Sửa nút **Reset** không lặp 2 icon (`locales/{vi,en,zh}/machine.json`).
- **Modal Xem Chi Tiết (`MachineConfigDetailModal.jsx`):**
  - [MachineConfigDetailModal.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/modals/MachineConfigDetailModal.jsx): loại bỏ class `dark:*` gây chìm chữ ở theme NVIDIA, sửa toàn bộ key i18n sai, bỏ trường mock cũ (`stationCode`, `sequenceOrder`, `targetUph`, `targetCycleTime`, `targetUpd`), hiển thị đúng thông số thật (`machineName`, `step` + badge `SFC`, `keys`, 5 cờ vận hành và thời gian `createDate`/`updateDate` tải từ `GET /{id}`).

---

## 2. Kết Nối 6 Tab Cấu Hình Chuyên Sâu — Phần C

Tất cả các tab trong `MachineConfigFormModal` đều đọc/ghi trực tiếp với Database thông qua các endpoint đặt dưới `/api/machine-configs/{machineId}/...` (xử lý tại [MachineConfigController.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/controller/MachineConfigController.java) và [MachineSubConfigServiceImpl.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/service/MachineSubConfigServiceImpl.java)).

| Tab trong Form Modal         | Bảng DB / Entity                       | Scope khớp theo máy                                       | Endpoints Backend (`/api/machine-configs/{id}/...`)                                                          | Frontend Hook / Component                                                                                                                                                                             |
| :--------------------------- | :------------------------------------- | :-------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tab 2: Validation Keys**   | `product_configs` (`ProductConfig`)    | `(productName, productType, step, groupName)`             | `GET`, `POST`, `PUT /{keyId}`, `PATCH /{keyId}/toggle-active`, `DELETE /{keyId}`                             | [MachineValidationKeysTab.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/modals/form/tabs/validation_keys/MachineValidationKeysTab.jsx) |
| **Tab 3: Routing Configs**   | `step_configs` (`StepConfig`)          | `(productName, productType, lineName, step)`              | `GET /routing-configs`, `PUT /routing-configs/step-settings`, `POST/PUT/DELETE /routing-configs/twin-steps`  | [MachineRoutingConfigsTab.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/modals/form/tabs/routing_configs/MachineRoutingConfigsTab.jsx) |
| **Tab 4: UPH Config**        | `uph_configs` (`UphConfig`)            | `(productName, productType, lineName, step)`              | `GET /uph-config`, `PUT /uph-config` (upsert `targetUph`, `targetCycleTime`, `warningThreshold`, `isActive`) | [MachineUphConfigTab.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/modals/form/tabs/uph_config/MachineUphConfigTab.jsx)                |
| **Tab 5: Screw Config**      | `screw_configs` (`ScrewConfig`)        | `(productName, productType, lineName, step, machineName)` | `GET`, `POST`, `PUT /{screwId}`, `PATCH /{screwId}/toggle-active`, `DELETE /{screwId}`                       | [useScrewConfigTab.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/modals/form/tabs/screw_config/useScrewConfigTab.js)                    |
| **Tab 6: Pressfit Config**   | `press_fit_configs` (`PressFitConfig`) | `(productName, productType, lineName, step, machineName)` | `GET`, `POST`, `PUT /{pressfitId}`, `PATCH /{pressfitId}/toggle-active`, `DELETE /{pressfitId}`              | [usePressfitConfigTab.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/modals/form/tabs/pressfit_config/usePressfitConfigTab.js)           |
| **Tab 7: History & Restore** | `action_logs` (`ActionLog`)            | `machineName` hoặc `(productName, lineName, step)`        | `GET /history`, `POST /history/{logId}/rollback`                                                             | [useHistoryRestoreTab.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/modals/form/tabs/history_restore/useHistoryRestoreTab.js)           |

### Điểm nổi bật của Phần C

1. **Không còn dùng dữ liệu giả mặc định (`DEFAULT_MACHINE_*`)**: Khi mở form **Sửa**, [useMachineConfigForm.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/components/modals/form/hooks/useMachineConfigForm.js) tự động tải song song dữ liệu thật của cả 6 tab từ Backend; khi ở chế độ **Tạo mới**, các tab khởi tạo rỗng và sẽ tự động lưu kèm sau khi `POST /api/machine-configs` trả về `id` máy mới (trong `handleCreateMachine` ở [useMachineConfigData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/hooks/useMachineConfigData.js)).
2. **Đồng bộ cột `Keys` theo thời gian thực**: Mọi thao tác thêm / sửa / xóa trên Tab 2 (`Validation Keys`) tự động gọi `onRefreshMachines` để cập nhật lại tỉ lệ `isSfc/total` ngoài bảng danh sách máy.
3. **Audit Trail & Rollback thật ([MachineAuditLogHelper.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/service/MachineAuditLogHelper.java))**:
   - Mọi thao tác `CREATE` / `UPDATE` / `DELETE` trên `machine_configs`, `product_configs`, `step_configs`, `uph_configs`, `screw_configs`, `press_fit_configs` đều tự động lưu bản ghi `ActionLog` kèm thông tin người thực hiện (`employeeId`, `userName` từ `SecurityContextHolder`) và JSON `oldValues` / `newValues` để hiển thị trong `AuditLogDiffModal`.
   - Tính năng **Rollback** trên Tab 7 thực sự khôi phục dữ liệu ở bảng đích trong DB, ghi log `ROLLBACK` mới và tải lại toàn bộ dữ liệu modal + bảng chính.

---

## 3. Trạng Thái Kiểm Tra & Lưu Ý Vận Hành

- [x] **Backend (`.\mvnw.cmd clean compile -q` với JDK 17):** Biên dịch thành công (`exit code 0`).
- [x] **Frontend (`npm run build`):** Build Vite thành công (`exit code 0`).
- [ ] **Chưa bao gồm:** Import Excel (`MachineExcelImportModal`) hiện vẫn xử lý preview ở Frontend (chưa gọi API bulk import).
- **Lưu ý:** Cần **restart ứng dụng Spring Boot Backend** sau các thay đổi Java để nạp toàn bộ endpoint mới tại `/api/machine-configs/{id}/...` trước khi thao tác trên giao diện.
