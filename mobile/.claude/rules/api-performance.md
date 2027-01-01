---
paths:
  - "lib/api/**"
  - "hooks/**"
  - "app/**"
  - "components/**"
  - "types/**"
---

# Lọc / đếm / cộng ở MÁY CHỦ

- KHÔNG lấy cả danh sách rồi `.filter` / `.length` / `.reduce` trên app để ra tập con, số đếm hay tổng tiền → thêm tham số lọc hoặc endpoint tổng hợp.
- Trước khi thêm lời gọi API: (1) API sẵn có đủ chưa → dùng lại, chung query key; (2) cần tập con / tổng → thêm tham số ở backend;
  (3) thiếu vài trường nhỏ → mở rộng DTO; (4) dữ liệu phụ, nặng → API riêng, gọi khi cần (`enabled`), có `limit`.
- Hook có tham số lọc → query key chứa tham số đó.
- Đổi API → cập nhật `lib/api`, `types`, `testing/flow/fakeBackend.ts` (giả lập đúng việc lọc ở máy chủ) + test URL gửi đi.
