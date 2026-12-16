# Thống Kê Các Loại Thông Báo Đang Sử Dụng Trong Dự Án

Tài liệu này tổng hợp toàn bộ cơ chế hiển thị thông báo hiện có trong Frontend (`src/`).

---

## 1. Thông Báo Giữa Màn Hình (`CenterNotification` / `showCenterNotify`)
- **Component:** [CenterNotification.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/components/common/CenterNotification.jsx)
- **Host toàn cục:** `<CenterNotificationHost />` gắn tại [App.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/App.jsx#L33)
- **Loại hỗ trợ:** `success`, `fail` / `error`, `warning`, `info`
- **Vị trí đang sử dụng:**
  - [api.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/api/api.js#L33): Báo lỗi `403 Forbidden` khi gọi API không đủ quyền.
  - [index.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/store/action/index.js#L32-L50): Thông báo đăng nhập thành công / thất bại và đăng xuất thành công.
  - [MachineConfigPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/MachineConfigPage.jsx#L83-L103): Chặn ngay khi nhấn Thêm / Sửa / Xóa cấu hình máy mà không có quyền.

---

## 2. React Hot Toast (`toast.success` / `toast.error`)
- **Thư viện:** `react-hot-toast` (`<Toaster position="top-center" />` tại [App.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/App.jsx#L32))
- **Vị trí đang còn sử dụng:**
  - [useUnlockCarrier.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/hooks/useUnlockCarrier.js): Thông báo kết quả mở khóa khay.
  - [useMachineConfigData.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/hooks/useMachineConfigData.js): Thông báo thêm/sửa/xóa/rollback cấu hình máy.
  - [useMachineExcelImport.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/machine/hooks/useMachineExcelImport.js): Thông báo kết quả import Excel.

---

## 3. Thông Báo Nội Tuyến Trong Trang (Inline Alert / Banner State)
- **Cơ chế:** Dùng state cục bộ (`message`, `feedback`, `toastMessage`) render trực tiếp thành khung thông báo trên đầu trang/form.
- **Vị trí đang sử dụng:**
  - [AccessControlPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/authorization/access_control/AccessControlPage.jsx): Hiển thị `message` khi lưu thông tin, phân quyền hoặc xóa user.
  - [RegisterUserPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/authorization/account_registration/RegisterUserPage.jsx): Hiển thị `feedback` (`success` / `error`) khi tạo tài khoản mới.
  - [CarrierConfigPage.jsx](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/config/carrier/CarrierConfigPage.jsx): Dùng state `toastMessage`.

---

## 4. Hộp Thoại Xác Nhận Trình Duyệt (`window.confirm`)
- **Vị trí đang sử dụng:**
  - [useAccessControl.js](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/features/authorization/access_control/hooks/useAccessControl.js): Xác nhận trước khi xóa tài khoản người dùng.


---

## 5. Kết Quả Rà Soát Đầy Đủ Trong `src/features/`

### 5.1. Nhóm Dùng Custom Toast / Banner Cục Bộ (`toastMessage` / `setToast` / `alert`)
- **API Management:** `ApiRequestHistoryPage.jsx`, `useApiRequestHistoryData.js`
- **Auth:** `NormalLogin.jsx`
- **Autoline Operations:** `AutolineOperationsPage.jsx`, `useAutolineOperations.js`
- **Automation Line Control:** `ActionLogsRestoreTab.jsx`, `useActionLogsRestoreData.js`
- **Carrier:** `CarrierConfigPage.jsx`, `UnlockCarrierPage.jsx`, `CarrierInspectionModal.jsx`, `CarrierLifecycleConfig.jsx`
- **Machine Config (Tabs):** `MachineHistoryRestoreTab.jsx`, `useHistoryRestoreTab.js`, `MachinePressfitConfigTab.jsx`, `usePressfitConfigTab.js`, `MachineRoutingConfigsTab.jsx`, `MachineScrewConfigTab.jsx`, `useScrewConfigTab.js`, `MachineUphConfigTab.jsx`, `MachineValidationKeysTab.jsx`
- **MES Error Code:** `MesErrorCodeListPage.jsx`, `useMesErrorCodeData.js`
- **Products (NVIDIA):** `ProductNvidiaPage.jsx`, `useProductNvidiaData.js`, `ImportProductFileModal.jsx`
- **Rack & Rack Overview:** `RackConfigPage.jsx`, `useRackConfigData.js`, `RackOverviewConfigPage.jsx`, `useRackOverviewData.js`

### 5.2. Nhóm Modal Xác Nhận (`DeleteConfirmation` / `ConfirmModal`)
- `src/features/config/carrier/components/tabs/lifecycle/DeleteConfirmation.jsx`
- `src/features/config/mes_error_code/components/modals/DeleteMesErrorConfirmModal.jsx`
- `src/features/authorization/access_control/hooks/useAccessControl.js` (`window.confirm`)
