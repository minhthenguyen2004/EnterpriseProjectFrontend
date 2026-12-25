# Nhận Xét Trường `ImagePath` (`AoiDatas.csv`) & Thiết Kế Thư Mục Lưu Ảnh AOI

Tài liệu này phân tích cấu trúc thực tế của cột `ImagePath` trong [AoiDatas.csv](file:///d:/EnterpriseProjectFrontend/enterprise-project-frontend/src/backend/EnterpriseProject/src/main/java/com/example/EnterpriseProject/docs/Automation%20Line%20Database/AoiDatas.csv) và đề xuất mô hình tổ chức thư mục lưu trữ ảnh tối ưu cho sản xuất.

---

## 1. Hiện Trạng `ImagePath` Trong `AoiDatas.csv`

Ví dụ thực tế từ dữ liệu:

- `\CCDMachine\GB300\MGMT\ASSY_VI\UNKNOWN\Sequence3\summary_1.jpeg`
- `\CCDMachine\GB300\MGMT\ASSY_VI\UNKNOWN\Sequence3\overview_13.jpeg`
- `\CCDMachine\GB300\MGMT\ASSY_VI\UNKNOWN\Sequence3\detail_13.jpeg`

Cấu trúc phân cấp hiện tại đang là:

```text
\<Root>\<ProductName>\<ProductType>\<GroupName>\<SerialNumber>\<Sequence>\<ImageType>_<Fov>.jpeg
```

### 1.1. Điểm Tốt

- **Lưu đường dẫn tương đối (Relative Path):** Không hardcode ổ đĩa (`D:\`, `C:\`) hay IP server vào DB, giúp dễ di chuyển thư mục gốc sang NAS/File Server khác.
- **Phân loại ảnh rõ ràng:** Tách biệt theo 3 loại `summary_*`, `overview_*`, `detail_*` gắn với số `Fov` (`1..18`).

### 1.2. Vấn Đề & Rủi Ro Cần Khắc Phục

1. **Nguy cơ ghi đè file khi `SerialNumber` rỗng (`UNKNOWN`):**
   - Trong CSV, các dòng 19–57 có `SerialNumber` rỗng (chỉ có `CarrierCode = MTCJ7791-094`), nên đường dẫn sinh ra là `...\UNKNOWN\Sequence3\overview_1.jpeg`.
   - Nếu nhiều khay khác nhau cùng chạy qua trạm `ASSY_VI` mà chưa có `SN`, chúng sẽ ghi đè vào cùng thư mục `UNKNOWN\Sequence3\`.
2. **Thiếu phân vùng theo Thời gian (`YYYY-MM-DD`) & `IdSNDetail`:**
   - Sau vài tháng vận hành, hàng trăm nghìn thư mục `SN` dồn chung vào 1 cấp thư mục `GroupName` sẽ làm chậm thao tác đọc/tìm file của hệ điều hành và rất khó nén/xóa (archive) ảnh cũ theo tháng.
3. **Dùng dấu `\` (Windows Path Separator):**
   - Dữ liệu lưu `\` (`\CCDMachine\...`). Khi Frontend hiển thị qua `<img src="...">` hoặc Backend chạy trên Linux/Docker, cần chuẩn hóa `\` → `/`.
4. **Trường `ServerName` & `CropImagePath` đang trống:**
   - Nếu xưởng có nhiều máy AOI lưu ảnh cục bộ hoặc nhiều NAS, việc thiếu `ServerName` (hoặc Base URL key) sẽ khiến Backend không biết lấy ảnh từ server nào.

---

## 2. Đề Xuất Cấu Trúc Thư Mục Lưu Ảnh Hợp Lý

### 2.1. Cấu Trúc Thư Mục Chuẩn (Khuyên Dùng)

```text
/data/aoi-images/                          <-- Root Storage (NAS / Share Folder)
 └── {ProductName}/                        <-- VD: GB300, SALAMANDRA
      └── {YYYY-MM}/                       <-- Phân vùng theo Tháng (dễ backup/xóa cũ)
           └── {DD}/                       <-- Phân vùng theo Ngày
                └── {GroupName}/           <-- VD: AOI1, AOI2, AOI3, ASSY_VI
                     └── {Identifier}_{IdSNDetail}/   <-- SN hoặc CarrierCode + IdSNDetail (tránh trùng tuyệt đối)
                          ├── summary_1.jpeg
                          ├── overview_1.jpeg
                          ├── detail_1.jpeg
                          └── crop/                   <-- Ảnh cắt lỗi (CropImagePath) nếu FAIL
                               └── detail_13_crop.jpeg
```

**Ví dụ `ImagePath` lưu trong DB (chuẩn hóa dấu `/`):**

```text
/GB300/2026-06/30/ASSY_VI/MTCJ7791-094_371/overview_13.jpeg
```

_(Nếu có `SerialNumber` thì ưu tiên `{SerialNumber}_{IdSNDetail}`, nếu chưa có `SN` thì fallback sang `{CarrierCode}_{IdSNDetail}` — tuyệt đối không dùng `UNKNOWN` chung chung)._

---

## 3. Cách Kết Nối & Serve Ảnh Lên Frontend

1. **Cấu hình đường dẫn gốc trong `application.properties` (Backend):**
   ```properties
   aoi.image.base-dir=D:/CCDMachine
   ```
2. **Viết 1 API / Resource Handler phục vụ ảnh:**
   - **Cách A (Spring Boot `WebConfig`):** Map `/aoi-images/**` → `file:${aoi.image.base-dir}/`.
   - **Cách B (Controller an toàn hơn — chống Path Traversal):**
     - `GET /api/aoi-images?path=/CCDMachine/...`
     - Backend chuẩn hóa `path.replace("\\", "/")`, kiểm tra `Path.normalize()` nằm trong `base-dir`, rồi trả về `Resource` với `MediaType.IMAGE_JPEG`.
3. **Hiển thị trên Frontend:**
   - Chuẩn hóa đường dẫn cũ từ DB:
     ```js
     const imageUrl = `${VITE_BACKEND_URL}/api/aoi-images?path=${encodeURIComponent(item.imagePath)}`;
     ```
   - Nhờ vậy, cả dữ liệu **cũ** (`\CCDMachine\...`) lẫn dữ liệu **mới** (`/GB300/2026-06/30/...`) đều hiển thị bình thường trên web mà không cần sửa lại dữ liệu lịch sử.
