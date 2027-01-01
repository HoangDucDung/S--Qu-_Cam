---
paths:
  - "Presentation/**"
  - "Core/Project.SoQuy.Application/Services/**"
  - "Core/Project.SoQuy.Domain/Repositories/**"
  - "Infrastructure/Project.SoQuy.Infrastructure.MySql/**"
---

# Lọc / đếm / cộng ở SQL — không bắt app tải thừa

- **Tập con** → tham số lọc trên endpoint sẵn có, `Where` trước `Take`.
- **Số đếm, tổng tiền** → endpoint riêng trả DTO nhỏ, MỘT câu SQL gom nhóm. KHÔNG `ToListAsync()` rồi `.Count()` / `.Sum()` / `.Where()` trong service.
- Vài trường nhỏ luôn đi cùng một màn → thêm vào DTO của API màn đó. Dữ liệu phụ, nặng → endpoint riêng có `limit`.
- Danh sách có thể dài → phân trang (`cursor` + `limit`).
- Quyền xem (`UserId == userId && !IsDeleted`) nằm trong truy vấn; thêm bộ lọc không được nới quyền.
- Tham số mới có mặc định giữ hành vi cũ để app bản cũ không vỡ.
