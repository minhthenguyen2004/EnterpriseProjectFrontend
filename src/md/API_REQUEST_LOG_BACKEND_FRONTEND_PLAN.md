# Kế Hoạch Triển Khai Chức Năng API Request Log (Backend & Frontend)

## 1. Mục tiêu
Kết nối hoàn chỉnh chức năng **API Request Log** (lịch sử gọi API) giữa **Backend (Spring Boot)** và **Frontend (React)**, thay thế dữ liệu mock (`MOCK_API_REQUEST_LOGS`) bằng dữ liệu thực từ bảng `api_request_logs` trong database.

---

## 2. Hiện trạng hệ thống
- **Backend**:
  - Đã có Entity `ApiRequestLog` ([ApiRequestLog.java](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/entity/ApiRequestLog.java)) ánh xạ bảng `api_request_logs` với các trường: `id`, `clientIp`, `method`, `url`, `statusCode`, `statusText`, `requestTime`, `processingTimeMs`, `area`, `controller`, `action`, `requestBody`, `responseBody`.
  - Chưa có `Repository`, `DTO`, `Service`, `Controller` và `Filter/Interceptor` tự động ghi nhận request/response.
- **Frontend**:
  - Đã có giao diện hoàn chỉnh tại `src/features/api_management/api_request_history/`:
    - `ApiRequestHistoryPage.jsx`
    - `ApiRequestFilterBar.jsx` (lọc theo `dateTime`, `area`, `controller`, `action`, `clientIp`, `topLimit`)
    - `ApiRequestLogsTable.jsx`
    - `ApiRequestJsonModal.jsx` (xem toàn văn `requestBody` / `responseBody`)
    - `useApiRequestHistoryData.js` (hiện đang dùng `MOCK_API_REQUEST_LOGS`).

---

## 3. Kế hoạch triển khai Backend

### 3.1. Repository
Tạo `ApiRequestLogRepository.java` trong `com.example.EnterpriseProject.repository`:
- Kế thừa `JpaRepository<ApiRequestLog, Long>`.
- Viết query lọc động theo các tiêu chí:
  - `requestTime >= startTime` (khi có `dateTime`)
  - `area` (bỏ qua nếu `ALL` hoặc null)
  - `controller` (bỏ qua nếu `ALL` hoặc null)
  - `action` (bỏ qua nếu `ALL` hoặc null)
  - `clientIp` (bỏ qua nếu `ALL` hoặc null)
  - Sắp xếp `ORDER BY requestTime DESC, id DESC` và giới hạn số lượng bằng `Pageable` (`PageRequest.of(0, topLimit)`).
- Các query lấy danh sách giá trị distinct cho bộ lọc:
  - `findDistinctAreas()`
  - `findDistinctControllers()`
  - `findDistinctActions()`
  - `findDistinctClientIps()`

### 3.2. DTO
Tạo các DTO trong `com.example.EnterpriseProject.payload.dto.apilog`:
- `ApiRequestLogItemDto`: `id`, `clientIp`, `method`, `url`, `statusCode`, `statusText`, `requestTime`, `processingTimeMs`, `area`, `controller`, `action`, `requestBody`, `responseBody`.
- `ApiRequestLogFilterOptionsDto`: `areas`, `controllers`, `actions`, `clientIps`.
- `ApiRequestLogResponseDto`: `logs`, `totalCount`, `successCount`, `errorCount`, `avgProcessingTimeMs`.

### 3.3. Service & Controller
- Tạo `ApiRequestLogService` & `ApiRequestLogServiceImpl`:
  - `getFilterOptions()`: trả về danh sách `areas`, `controllers`, `actions`, `clientIps`.
  - `queryLogs(dateTime, area, controller, action, clientIp, topLimit)`: truy vấn DB, tính toán thống kê KPI (`totalCount`, `successCount`, `errorCount`, `avgProcessingTimeMs`) và trả về `ApiRequestLogResponseDto`.
- Tạo `ApiRequestLogController` (`/api/api-request-logs`):
  - `GET /api/api-request-logs/filters`: lấy options cho bộ lọc.
  - `GET /api/api-request-logs`: truy vấn danh sách log theo params (`dateTime`, `area`, `controller`, `action`, `clientIp`, `topLimit`).

### 3.4. Tự động ghi nhận API Request Log (Filter / Interceptor)
- Tạo `ApiRequestLoggingFilter` (kế thừa `OncePerRequestFilter`) hoặc `HandlerInterceptor`:
  - Bọc `HttpServletRequest` bằng `ContentCachingRequestWrapper` và `HttpServletResponse` bằng `ContentCachingResponseWrapper` để đọc được `requestBody` và `responseBody`.
  - Đo thời gian xử lý (`processingTimeMs`).
  - Trích xuất `area`, `controller`, `action` từ `HandlerMethod` (nếu có) hoặc từ URL path.
  - Bỏ qua các endpoint tĩnh hoặc chính endpoint `/api/api-request-logs` để tránh ghi log đệ quy.
  - Lưu bất đồng bộ (`@Async`) hoặc sau khi hoàn tất response để không làm chậm API chính.

---

## 4. Kế hoạch triển khai Frontend

### 4.1. Service API
Tạo `src/features/api_management/api_request_history/services/apiRequestLogApi.js`:
- `getApiRequestLogFilters(config)` -> `GET /api/api-request-logs/filters`
- `queryApiRequestLogs(params, config)` -> `GET /api/api-request-logs`

### 4.2. Cập nhật Hook `useApiRequestHistoryData.js`
- Loại bỏ `MOCK_API_REQUEST_LOGS`.
- Gọi `getApiRequestLogFilters()` khi mount để đổ dữ liệu thật vào các dropdown `Area`, `Controller`, `Action`, `Client IP`.
- Cập nhật `handleQueryData` gọi `queryApiRequestLogs(filters)` với `AbortController` để tránh race condition.
- Giữ nguyên logic `hasQueried` (chỉ hiển thị bảng sau khi bấm **Query Data**), thống kê KPI và Modal xem JSON.

---

## 5. Kiểm thử & Xác minh
1. **Backend**: Chạy `.\mvnw.cmd clean compile test-compile` đảm bảo biên dịch thành công.
2. **Frontend**: Chạy `npm run build` đảm bảo không có lỗi syntax/import.
3. **End-to-End**:
   - Gọi một số API bất kỳ trên hệ thống để sinh dữ liệu trong bảng `api_request_logs`.
   - Mở trang **API Request History**, chọn bộ lọc và bấm **Query Data**.
   - Kiểm tra dữ liệu bảng, thống kê KPI và bấm xem chi tiết JSON `Request Body` / `Response Body`.

