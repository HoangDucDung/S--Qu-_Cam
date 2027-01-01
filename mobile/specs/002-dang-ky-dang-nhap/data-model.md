# Data Model: TK-01 Đăng ký, đăng nhập (app)

**Ngày**: 2027-01-01 | Lý do: [research.md](./research.md) | Dữ liệu máy chủ: `backend/SoQuyBackend/specs/002-dang-ky-dang-nhap/data-model.md`

## Kiểu dữ liệu từ máy chủ

### `AuthResponse` — `types/auths/AuthResponse.ts` (sửa)

| Trường | Kiểu | Ghi chú |
|---|---|---|
| `accessToken`, `refreshToken` | `string` | Rỗng khi `requiresRegistration` |
| `userId`, `fullName`, `email` | `string` | `fullName`, `email` có thể rỗng |
| `requiresRegistration` | `boolean` | Thay cho `requiresTwoFactor` |
| `legalVersion` | `string`, có thể thiếu | Phiên bản điều khoản hiện hành, để hỏi đồng ý |
| `roles` | `string[]` | — |

### `UserProfile` — `types/auths/UserProfile.ts` (sửa)

- Bỏ `hasPassword`. `email` có thể là chuỗi rỗng.
- Thêm `loginProviders?: AuthProvider[]`; thiếu nghĩa là máy chủ chưa hỗ trợ.

## Kiểu dữ liệu của app

### `AuthProvider`

`'google' | 'apple'`

### `ProviderCredential`

| Nhánh | Trường |
|---|---|
| `google` | `token` |
| `apple` | `identityToken`, `nonce`, `fullName` (chỉ có ở lần đầu) |

### `PendingSignUp` — `store/auths/pendingSignUpStore.ts` (mới)

Chỉ nằm trong bộ nhớ. Không persist, không ghi log, không đưa vào tham số route.

| Trường | Kiểu | Nguồn |
|---|---|---|
| `credential` | `ProviderCredential` | Google hoặc Apple |
| `suggestedName` | `string` | `fullName` của phản hồi; rỗng thì lấy tên Apple. Cắt còn 50 ký tự |
| `email` | `string` | Phản hồi |
| `legalVersion` | `string` | Phản hồi; thiếu thì hằng `LEGAL_VERSION` |

### `ConfirmAccountForm`

| Trường | Quy tắc | Câu lỗi |
|---|---|---|
| `fullName` | 1–50 ký tự sau khi bỏ dấu cách hai đầu (`FULL_NAME_MAX_LENGTH`) | "Bạn chưa nhập tên hiển thị" |
| `acceptedTerms` | Phải là `true`. **Mặc định `false`** | "Bạn cần đồng ý để tạo tài khoản" |

Báo cả hai lỗi cùng lúc. Sửa ô nào thì xóa lỗi của ô đó.

### `PendingAppleWebSignIn` — AsyncStorage `soquy_apple_pending` (chỉ Android)

| Trường | Quy tắc |
|---|---|
| `state` | Ngẫu nhiên, tối đa 128 ký tự, phải khớp giá trị trả về |
| `nonce` | Nonce gốc, tối đa 128 ký tự. Apple chỉ nhận bản băm |
| `createdAt` | Quá 10 phút là bỏ |

Đọc là xóa, kể cả khi sai `state`. Lần mở mới ghi đè lần cũ.

### Phiên trên máy

Hai khóa đang có: `soquy_jwt_token`, `soquy_refresh_token`. Không đổi tên khóa.

## Chuyển trạng thái

### Đăng nhập

```text
[Nghỉ] ─bấm nút─► [Chờ nhà cung cấp] ─có token─► [Gọi login/*]
   ▲                  │ hủy: không báo lỗi          │
   ├──────────────────┘                             ├─ có tài khoản ─► lưu token ─► [Trong app]
   ├──────────── lỗi: khối đỏ, bấm lại ◄────────────┤
   │                                                └─ requiresRegistration ─► [Xác nhận]
   │                                                                              │
   ├─ quay lại / chọn cách khác / token hết hạn: xóa PendingSignUp ◄──────────────┤
   │                                                                              └─ register/* ─► lưu token ─► [Trong app]
```

Apple trên Android: mở trình duyệt xong là về [Nghỉ] ngay, để người dùng tự đóng trình duyệt vẫn bấm lại được. Kết quả đi vào qua
`/auth/apple`.

### Phiên

```text
[Trong app] ─401─► làm mới ─200─► [Trong app]
                     ├─ mất mạng, 408, 429, 5xx ─► giữ phiên, báo lỗi
                     └─ 4xx khác ─► xóa phiên ─► [Nghỉ] + "Phiên đăng nhập đã hết hạn"
[Trong app] ─đăng xuất, xác nhận─► gọi logout (lỗi vẫn tiếp tục) ─► xóa token và cache ─► [Nghỉ]
```
