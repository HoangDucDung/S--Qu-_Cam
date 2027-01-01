---
paths:
  - "Core/Project.SoQuy.Application/**"
  - "Core/Project.SoQuy.Application.Contract/DTOs/**"
  - "Core/Project.SoQuy.Domain/Entities/**"
  - "Core/Project.SoQuy.Domain/Models/**"
  - "Tests/Project.SoQuy.Application.Tests/Mappings/**"
---

# Map đối tượng — `SoQuyAutoMapper`

- **Mọi** map DTO ↔ DTO / entity / model khai báo ở `Core/Project.SoQuy.Application/SoQuyAutoMapper.cs`, mỗi nhóm một `private void XxxMapping()`.
  Service chỉ gọi `Mapper.Map(...)`; không viết `ToDto()` hay `new XxxDto { A = e.A, … }`.
- Giá trị theo ngữ cảnh (UserId, trạng thái mặc định, `Clock()`) gán ngay sau khi map, ở service.
- DTO ghép nhiều nguồn → `internal sealed record XxxSource` ở `Mappings/`, mỗi record một file.
- Map vào entity: bắt đầu bằng `.IgnoreBaseEntity()` và `Ignore()` rõ mọi trường không lấy từ nguồn.
- Chuẩn hoá đơn giản (`Trim()`, `null` → rỗng) được đặt trong map; kiểm tra hợp lệ / ném lỗi thì KHÔNG.
- `MapFrom` là expression tree: không dùng `?.`.
- Được dựng trực tiếp: DTO "vỏ" (`CursorPagedResponseDto<T>`), DTO từ vài giá trị rời (`AuthResponseDto { RequiresTwoFactor = true }`).
- Test `SoQuyAutoMapperTests.Configuration_IsValid` phải luôn pass; test service dùng mapper THẬT (`TestMapper.Instance`).
