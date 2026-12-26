# WDLab04 – JavaScript, DOM, Events & API

**Sinh viên:** Lương Thị Thu Huyền – **MSSV:** 23110164

## Nội dung

| Thư mục | Mô tả |
|---|---|
| `ReadNest-extended/` | Ứng dụng quản lý sách ReadNest, bổ sung 5 tính năng |
| `RecipeBox/` | Ứng dụng quản lý công thức nấu ăn |

## ReadNest – tính năng bổ sung

- Chế độ sáng/tối, ghi nhớ lựa chọn
- Cập nhật tiến độ đọc (+10 trang)
- Phím tắt: `/` để tìm kiếm, `Esc` để xóa từ khóa
- Phân trang, 8 cuốn mỗi trang
- Hoàn tác xóa trong 5 giây

## RecipeBox – chức năng

- Xem, thêm, sửa, xóa công thức
- Tìm theo tên hoặc nguyên liệu; lọc theo loại, độ khó, yêu thích; sắp xếp
- Kiểm tra dữ liệu nhập
- Lưu dữ liệu bằng `localStorage`, khôi phục dữ liệu gốc
- Tìm món từ [TheMealDB](https://www.themealdb.com/) (cần mạng)

Công nghệ: HTML, CSS, JavaScript thuần.

## Cách chạy

Ứng dụng dùng `fetch` để đọc file JSON nên cần chạy qua máy chủ cục bộ, không mở trực tiếp file HTML.

- **VS Code:** cài Live Server, chuột phải vào `index.html` → *Open with Live Server*.
- **Python:** chạy `python -m http.server 5500` tại thư mục gốc, rồi mở:
  - <http://localhost:5500/ReadNest-extended/>
  - <http://localhost:5500/RecipeBox/>