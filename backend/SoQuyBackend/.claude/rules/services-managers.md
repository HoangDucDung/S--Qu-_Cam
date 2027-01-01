---
paths:
  - "Core/Project.SoQuy.Application/Services/**"
  - "Core/Project.SoQuy.Application/ServiceFactory.cs"
  - "Core/Project.SoQuy.Application.Contract/Services/**"
  - "Core/Project.SoQuy.Domain/Managers/**"
  - "Core/Project.SoQuy.Domain/DomainFactory.cs"
---

# Service (Application) & Manager (Domain)

## Service
- `internal sealed class XxxService(ILazyloadProvider lazyloadProvider) : SoQuyServiceBase<XxxService>(lazyloadProvider), IXxxService`.
- Luồng: kiểm tra đầu vào / quyền → Manager → Repository → `UnitOfWork.CommitAsync()` một lần → `Mapper.Map<TDto>(…)`.
- Người dùng hiện tại là tham số `Guid userId` (controller lấy từ `UserContext`), không đọc từ DTO.
- Tài nguyên của người khác → ném "không tìm thấy", không lộ là dữ liệu có tồn tại.
- Logic phụ thuộc thời gian → `internal Func<DateTime> Clock` để test thay được.

## Manager
- Giữ logic của MỘT đối tượng: validate, sinh mã / token, chuẩn hoá. Không `CommitAsync()`, không map DTO, không biết HTTP.
  Ngoại lệ có sẵn: `UserSoQuyManager` bọc ASP.NET Identity (Identity tự lưu).

## Ghi dữ liệu
- Nhiều thao tác ghi trong một nghiệp vụ → MỘT `CommitAsync()`. Nhiều bước phải cùng thành công (tệp + nhiều bảng) → transaction,
  `catch` → rollback + dọn tệp đã ghi, rồi `throw;`.
- Xoá tệp vật lý SAU khi commit; lỗi xoá tệp chỉ `LogWarning`.
- Xoá dữ liệu nghiệp vụ là xoá mềm (`IsDeleted = true`), tự đánh dấu cả bản ghi con.
- Tác vụ phụ (thông báo…) chạy sau commit, bọc `try/catch` — không được làm hỏng nghiệp vụ chính.
