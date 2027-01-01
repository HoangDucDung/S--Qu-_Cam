---
paths:
  - "app/**"
  - "components/**"
  - "constants/**"
  - "lib/format/**"
  - "lib/errors/**"
  - "types/**"
---

# Kiểm tra dữ liệu nhập (khớp backend)

- Giới hạn độ dài ở `constants/fieldLimits.ts`, CÙNG số với hằng backend (`UserFieldConstants`…). Đổi một bên thì đổi cả hai.
- MỌI ô nhập gửi lên máy chủ có `maxLength={HẰNG}`; hàm validate thuần ở `lib/format/` kiểm tra lại bằng cùng hằng.
- Mật khẩu: độ dài tối thiểu báo trong hàm validate, không chặn khi đang gõ.
- Lỗi 400 mã 107–111: `resolveErrorMessage` hiện câu máy chủ gửi; 106: câu chung. Không tự viết câu riêng cho từng mã.
- Test: đúng giới hạn → hợp lệ; vượt 1 ký tự → báo lỗi; ô nhập có `maxLength` đúng hằng.
