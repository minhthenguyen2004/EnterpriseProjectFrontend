# Đánh Giá Kiến Trúc State Management (Store - Reducer - Action) Toàn Dự Án

Tài liệu này tổng hợp kết quả rà soát toàn bộ các tính năng hiện có trong `src/features/`, đánh giá xem tính năng nào **nên sử dụng Redux Global Store (`store - reducer - action`)**, tính năng nào **chỉ nên dùng `useReducer` cục bộ**, và tính năng nào **không cần** (giữ nguyên Custom Hook + `useState`).

---

## 1. Hiện Trạng Kiến Trúc State Trong Dự Án

- **Redux Store (`src/store/`)**:
  - Đã cài đặt `@reduxjs/toolkit` (`^2.12.0`) và `react-redux` (`^9.3.0`).
  - Hiện tại `store.js` mới chỉ cấu hình duy nhất `authReducer` (viết theo kiểu Redux truyền thống `switch-case` + Thunk trong `src/store/action/index.js`) để quản lý đăng nhập, JWT token và phân quyền (`username`, `cardId`, `roles`).
- **Context API (`src/context/`)**:
  - `ThemeProvider`: Quản lý thương hiệu giao diện (`foxconn` / `nvidia`) và `light` / `dark`.
  - `SidebarProvider`: Quản lý trạng thái đóng/mở thanh điều hướng bên trái.
- **Custom Hooks theo từng Feature (`src/features/**/hooks/`)**:
  - Hầu hết các màn hình nghiệp vụ hiện nay đang quản lý state bằng `useState`, `useMemo`, `useCallback` bên trong hook riêng của từng trang.

---

## 2. Bảng Tổng Hợp Đánh Giá Theo Từng Tính Năng

| Nhóm | Tính năng / Màn hình | Đường dẫn (`src/features/...`) | Đề xuất kiến trúc | Mức độ cần thiết |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | **Login & Session** | `auth/` | **Redux Store - Reducer - Action** *(Đang dùng)* | **Bắt buộc** |
| **Config** | **Automation Line Control** | `config/automation_line_control/` | **Redux Store - Reducer - Action** | **Nên dùng** |
| **Config** | **Machine Config** | `config/machine/` | **Redux Store** (Master List) + **`useReducer`** (Form 7 Tab) | **Nên dùng** |
| **Config** | **MES Error Code List** | `config/mes_error_code/` | **Redux Store** (Cache từ điển lỗi dùng chung) | **Nên cân nhắc** |
| **Products** | **Product NVIDIA Config** | `products/nvidia/` | **Redux Store** (Master Data dùng chung khi nối API) | **Nên cân nhắc** |
| **Config** | **Autoline Operations** | `config/autoline_operations/` | **`useReducer` cục bộ** (Không cần Global Store) | **Không cần Store** |
| **Config** | **Rack Overview Config** | `config/rack/overview/` | **`useReducer` cục bộ** (Không cần Global Store) | **Không cần Store** |
| **Config** | **Unlock Carrier** | `config/carrier/components/unlock_carrier/` | **Custom Hook (`useState` / `useReducer` cục bộ)** | **Không cần Store** |
| **Config** | **Rack Config** | `config/rack/` | **Custom Hook (`useState`)** | **Không cần** |
| **Config** | **Carrier Config** | `config/carrier/` | **Custom Hook (`useState`)** | **Không cần** |
| **Config** | **Station Layout Control** | `config/station-layout/` | **Không cần** *(Hiện là UI tĩnh; sau này làm Canvas kéo-thả thì dùng `useReducer` cục bộ)* | **Không cần** |
| **Management** | **Automation Line Management** | `management/automation_line_management/` | **Custom Hook (`useState` + Polling)** | **Không cần** |
| **Management** | **Machine Status Management** | `management/machine_status_management/` | **Custom Hook (`useState` + Polling)** | **Không cần** |
| **API Mgmt** | **API Request History** | `api_management/api_request_history/` | **Custom Hook (`useState`)** | **Không cần** |
| **Misc** | **NotFound (404)** | `misc/` | **Không cần state** | **Không cần** |

---

## 3. Phân Tích Chi Tiết Từng Nhóm

### Nhóm A: Các tính năng NÊN / BẮT BUỘC dùng Store - Reducer - Action (Redux Global Store)

#### 1. Authentication & User Session (`src/features/auth`) — *Đang dùng (Bắt buộc)*
- **Lý do:** Thông tin `jwtToken`, `username`, `cardId`, `roles` được truy xuất ở nhiều nơi ngoài phạm vi trang Login như `ProtectedRoute`, `PublicRoute`, `Header`, `useMesErrorCodeData` (kiểm tra quyền RBAC), và các component trong `automation_line_control` (lấy `cardId` người thao tác).
- **Khuyến nghị:** Giữ nguyên ở Redux Store. Có thể nâng cấp `authReducer.js` và `action/index.js` sang `createSlice` + `createAsyncThunk` của `@reduxjs/toolkit` để giảm boilerplate.

#### 2. Automation Line Control (`src/features/config/automation_line_control`) — *Nên chuyển sang Redux Store*
- **Lý do:**
  - Đây là trang công cụ vận hành/kiểm thử có nhiều tab liên kết chặt chẽ (`SFC Switch Helpers`, `SFC Adapter Helpers`, `Alabel Helper`, `Action Logs & Restore`).
  - Có các state quan trọng cần giữ xuyên suốt phiên làm việc: `accessToken` SFC, `latestTransaction` / Terminal Console logs, danh sách `keyparts` đang chọn, và lịch sử `Action Logs & Restore` (Rollback).
  - Nếu người dùng đang test dở trên chuyền và chuyển sang trang `API Request History` để soi log rồi quay lại, dùng Redux Store giúp **không bị mất Access Token, Terminal Console và trạng thái đang thao tác**.
  - Hiện tại nhiều component con đang phải gọi `useSelector` lấy `auth` rải rác; gom vào một slice `autolineControlSlice` sẽ giúp luồng dữ liệu tập trung và dễ debug hơn.

#### 3. Machine Config (`src/features/config/machine`) — *Nên dùng Store cho danh sách Master*
- **Lý do:**
  - Danh sách trạm máy (`machines` gồm IP, HostName, Step, Line, Group, UPH...) là **dữ liệu gốc (Master Data)** liên quan trực tiếp đến `Machine Status Management` và `Automation Line Management`.
  - Khi người dùng Thêm / Sửa / Xóa máy ở `Machine Config`, việc cập nhật qua Redux Store giúp các màn hình giám sát đồng bộ ngay lập tức mà không cần fetch lại dư thừa.
  - *Lưu ý:* Phần modal `MachineConfigFormModal` có 7 tab con (`Flags`, `Validation Keys`, `Routing Configs`, `UPH`, `Screw`, `Pressfit`, `History & Restore`). State nháp bên trong modal này **không nên** đẩy lên Global Store, mà chỉ nên dùng `useReducer` cục bộ trong modal, khi bấm **Lưu** mới dispatch action cập nhật Global Store.

#### 4. MES Error Code List (`src/features/config/mes_error_code`) & Product NVIDIA (`src/features/products/nvidia`) — *Nên cân nhắc khi tích hợp Backend*
- **Lý do:**
  - Bảng mã lỗi MES và danh mục Model/Product là **dữ liệu danh mục dùng chung (Shared Master Data / Reference Data)** để tra cứu chéo ở các màn hình vận hành và báo cáo lỗi.
  - Hiện tại `useMesErrorCodeData` đang tự đồng bộ `localStorage`. Khi nối API thật, đưa 2 danh mục này vào Redux Store (hoặc RTK Query) giúp cache dữ liệu dùng chung toàn ứng dụng, tránh gọi API lặp lại mỗi lần chuyển route.

---

### Nhóm B: Các tính năng chỉ cần `useReducer` cục bộ (KHÔNG cần Redux Global Store)

Những tính năng này có nghiệp vụ chuyển trạng thái phức tạp hoặc có cơ chế **Undo / Rollback**, nhưng dữ liệu chỉ sống trong phạm vi trang đó, không chia sẻ sang trang khác:

1. **Autoline Operations (`src/features/config/autoline_operations`)**
   - Hook `useAutolineOperations` đang quản lý `productData.routingSteps`, `undoStack` (lịch sử hoàn tác), `scanMode`, và 4 modal (`Detail`, `ChangeCarrier`, `Camera`, `Image`).
   - **Đánh giá:** Dùng `useReducer` cục bộ với các action như `PASS_STEP`, `CHANGE_CARRIER`, `UNDO_LAST_ACTION`, `SEARCH_PRODUCT` sẽ giúp logic Undo/Step rõ ràng hơn nhiều, nhưng **không cần** đưa lên Global Redux Store vì khi rời trang là kết thúc phiên tra cứu sản phẩm đó.

2. **Rack Overview Config (`src/features/config/rack/overview`)**
   - Hook `useRackOverviewData.js` (~567 dòng) đang quản lý cấu trúc cây 4 tầng: `Faces -> Groups -> Racks -> Slots`.
   - **Đánh giá:** Việc cập nhật lồng nhau 4 tầng bằng `useState` rất dài và dễ sai sót. Tách thành `rackOverviewReducer` cục bộ (`ADD_FACE`, `DELETE_SLOT`, `APPROVE_SLOT`, `RENAME_GROUP`...) sẽ làm code sạch và dễ test, nhưng **không cần** Global Store.

3. **Unlock Carrier (`src/features/config/carrier/components/unlock_carrier`)**
   - Quản lý 3 tab quét (`single`, `line`, `batch`), thông tin chung và lịch sử mở khóa tạm thời. Chỉ phục vụ riêng trang Unlock Carrier nên giữ ở local hook (có thể dùng `useReducer` nếu luồng batch mở rộng thêm).

---

### Nhóm C: Các tính năng KHÔNG CẦN Store - Reducer - Action

Các tính năng này nên giữ nguyên kiến trúc **Custom Hook + `useState`** hiện tại để tránh làm phình Redux Store và sinh code dư thừa (boilerplate):

1. **Automation Line Management (`src/features/management/automation_line_management`)**
   - Màn hình Dashboard giám sát KPI và luồng máy theo thời gian thực (có polling `autoRefresh`). Dữ liệu mang tính tức thời (ephemeral) và chỉ hiển thị tại trang này.
2. **Machine Status Management (`src/features/management/machine_status_management`)**
   - Tương tự trên: polling trạng thái Online/Standby/Alarm, lọc theo Drawer và xem chi tiết máy. Không chia sẻ state ra ngoài.
3. **Rack Config (`src/features/config/rack`)**
   - CRUD bảng danh sách Rack chuẩn (tìm kiếm, lọc cột, sắp xếp, phân trang, modal tạo/sửa/xóa). Toàn bộ state gói gọn trong `useRackConfigData`.
4. **Carrier Config (`src/features/config/carrier`)**
   - CRUD danh sách khay, giới hạn chu kỳ, chính sách AutoLock. Các trang khác không đọc trực tiếp state UI của trang này; khi có API thật, trang nào cần dữ liệu sẽ gọi API tương ứng.
5. **API Request History (`src/features/api_management/api_request_history`)**
   - Màn hình tra cứu log API theo bộ lọc (`hasQueried`, `logs`, `jsonModal`). Dữ liệu log thường rất lớn và chỉ phục vụ truy vấn tại chỗ, tuyệt đối không nên lưu vào Redux Store để tránh tốn bộ nhớ.
6. **Station Layout Control (`src/features/config/station-layout`)**
   - Hiện mới là giao diện khung (placeholder). Chưa cần Store; nếu tương lai phát triển trình kéo-thả sơ đồ trạm có Undo/Redo thì dùng `useReducer` cục bộ.
7. **Theme & Sidebar (`src/context/`)**
   - Đã dùng React Context (`ThemeContext`, `SidebarContext`) rất gọn nhẹ và phù hợp cho global UI state ít thay đổi, không cần chuyển sang Redux.

---

## 4. Khuyến Nghị Triển Khai Tiếp Theo

1. **Không nên Redux hóa toàn bộ 100% tính năng:** Chỉ đưa vào Redux Store những gì thực sự cần chia sẻ liên trang (`auth`, Master Data dùng chung như `machine`, `mesErrorCode`, `product`) hoặc cần giữ trạng thái phiên làm việc khi chuyển route (`automation_line_control`).
2. **Tận dụng `@reduxjs/toolkit` đã cài sẵn:** Các reducer/action mới nên viết bằng `createSlice` và `createAsyncThunk` thay vì `switch-case` thủ công như `authReducer.js` hiện tại.
3. **Với các trang CRUD & Dashboard độc lập:** Tiếp tục giữ mô hình Custom Hook (`use*Data.js`) như hiện tại là tối ưu, dễ đọc và dễ bảo trì nhất.

