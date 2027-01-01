---
paths:
  - "Infrastructure/Project.SoQuy.Infrastructure.MySql/**"
  - "Core/Project.SoQuy.Domain/Repositories/**"
  - "Core/Project.SoQuy.Domain/Entities/**"
---

# Dữ liệu — EF Core / MySQL

## Entity & cấu hình
- Kế thừa `BaseEntity` (Id, `CreatedAt/By`, `UpdatedAt/By`, `IsDeleted`), trừ bảng nối / Identity.
- Mỗi entity một `internal sealed XxxEntityConfiguration : IEntityTypeConfiguration<XxxEntity>` ở `Configurations/<nhóm>/`, tự nạp qua
  `ApplyConfigurationsFromAssembly`. Không cấu hình inline, không attribute EF trên entity. Thêm `DbSet` vào `SoQuyDbContext`.
- Số tiền: dùng `decimal` với độ chính xác khai báo rõ, KHÔNG `float` / `double`.
- Bản ghi xoá mềm luôn bị lọc (query filter hoặc trong repository), kể cả bản ghi con.

## Repository
- `internal sealed`, kế thừa `RepositoryBase<TEntity>`, đăng ký trong `MySqlFactory`. KHÔNG gọi `SaveChanges` / `CommitAsync`.
- Chỉ đọc → `AsNoTracking()` + chỉ lấy cột cần. Không N+1: lấy theo lô.
- `ExecuteUpdateAsync` / `ExecuteDeleteAsync` ghi ngay và bỏ qua change tracker.

## Migration
- Tên `<HànhĐộng><ĐốiTượng>` (VD `AddTransactions`), không `Update1` / `Fix`. API đang chạy khoá DLL Debug → thêm `--configuration Release`.
- Đọc lại Up / Down trước khi báo xong; không sửa migration đã áp dụng. KHÔNG `database update` khi chưa được đồng ý.
- Provider `MySql.EntityFrameworkCore`: bỏ qua `UseCollation` (đặt tay bằng `migrationBuilder.Sql`), không có `HasFilter`
  (dùng cột sinh + UNIQUE), SQL thô viết tên cột bằng dấu `` ` ``, Guid là `char(36)` (so như chuỗi).
- Tìm không dấu tiếng Việt: collation cột `utf8mb4_0900_ai_ci`. KHÔNG dùng `utf8mb4_vi_0900_ai_ci` (coi ơ / ô / đ là chữ riêng).
