# Implementation Plan: TK-01 Đăng ký, đăng nhập (app)

**Branch**: `002-dang-ky-dang-nhap` (tên tính năng; git đang ở `main`) | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

## Summary

Người dùng đăng ký và đăng nhập bằng Google hoặc Apple qua cùng hai nút, không có mật khẩu. Backend đã có mã cho phần này (chưa commit), nên
kế hoạch chỉ gồm việc ở app:

- Thêm bước xác nhận tên và điều khoản. Chưa bấm tạo thì không lưu gì.
- Apple chạy được cả trên Android, qua trình duyệt.
- Mất mạng lúc làm mới phiên không còn làm người dùng bị đăng xuất.
- Xóa hẳn màn và mã mật khẩu, OTP, 2 lớp.
- Chuyển app sang giao diện màu cam theo thiết kế.

Link mời (US3) chỉ chốt giao diện, vì API quỹ và lời mời chưa có.

## Technical Context

**Language/Version**: TypeScript ~6.0 strict, React 19.3, React Native 0.88.1

**Primary Dependencies**: Expo SDK 58, Expo Router 58, TanStack Query v5, Zustand 4, `@react-native-google-signin/google-signin` 13.1,
`expo-apple-authentication`, `expo-crypto`, `expo-linking`. Thêm hai gói chữ `@expo-google-fonts/unbounded` và
`@expo-google-fonts/be-vietnam-pro`; bỏ `inter` và `baloo-2`. Không thêm thư viện native

**Storage**: AsyncStorage (token phiên; `state` và `nonce` Apple tối đa 10 phút). Bước xác nhận chỉ nằm trong bộ nhớ

**Testing**: Jest + React Native Testing Library; test luồng với `testing/flow/fakeBackend.ts`

**Target Platform**: iOS và Android, development build. Expo Go không đăng nhập được

**Project Type**: Ứng dụng điện thoại gọi hai API (Auth 5362, Business 5377)

**Performance Goals**: Mở lại app không chờ mạng để vào danh sách quỹ. Đăng nhập xong vào app ngay, không chờ hồ sơ

**Constraints**: Không lưu thông tin người dùng trước khi họ xác nhận. Không ghi token vào log. Chữ đạt tương phản 4,5:1

**Scale/Scope**: 2 màn mới, 3 màn dựng lại, 4 màn xóa, đổi token giao diện cho cả app, 2 đề nghị bổ sung cho backend

Không còn mục NEEDS CLARIFICATION. Các giả định kỹ thuật chưa thử trên máy nằm ở phần Rủi ro.

## Constitution Check

`.specify/memory/constitution.md` còn là **mẫu trống**, nên không có nguyên tắc nào để đối chiếu. Dùng `CLAUDE.md` và `.claude/rules/` làm
cổng thay thế, giống kế hoạch backend.

| Cổng | Trước thiết kế | Sau thiết kế |
|---|---|---|
| Một chiều API → hook → UI | Lệch: nút Google chứa mã SDK | Đạt: SDK chuyển vào `lib/auth/` |
| Không chép dữ liệu máy chủ vào Zustand | Đạt | Đạt: `pendingSignUpStore` là bản nháp, không persist |
| Lỗi qua `ErrorCode` và `resolveErrorMessage` | Thiếu mã 1025 | Đạt |
| Ô nhập có `maxLength` khớp backend | Đạt | Đạt: dùng lại `FULL_NAME_MAX_LENGTH` = 50 |
| Chuỗi bọc `t('…')`, có tiếng Anh | Đạt | Đạt |
| Nút gọi API dùng `GuardedPressable` | Đạt | Đạt |
| Không thêm thư viện native khi chưa hỏi | Đạt | Đạt |
| Không chạy `expo prebuild` | Đạt | Đạt: sửa tay `AndroidManifest.xml` |
| Phong cách nền kem, Baloo 2 (`ui-theme.md`) | Đạt | **Lệch có lý do**, xem Complexity Tracking |
| Route và màn mới có trong hạ tầng test | Đạt | Đạt: cập nhật `fakeBackend.ts`, `renderApp.tsx` |

Kết luận: qua cổng, với một điểm lệch có lý do.

## Project Structure

### Documentation (this feature)

```text
specs/002-dang-ky-dang-nhap/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── auth-client.md
│   └── ui-screens.md
├── checklists/requirements.md
└── tasks.md                 # do /speckit-tasks tạo
```

### Source Code (từ `mobile/`)

```text
app/
├── _layout.tsx                            # sửa: font, khai báo màn
├── +native-intent.ts                      # mới: nhận kết quả Apple trên Android
├── auth/login.tsx                         # dựng lại: hai nút
├── auth/confirm-account.tsx               # mới: tên và điều khoản
├── auth/apple.tsx                         # mới: màn chờ khi từ trình duyệt về
├── (tabs)/index.tsx, (tabs)/profile.tsx   # dựng lại
└── profile-info.tsx                       # sửa: không hiện username
components/
├── auths/ProviderButton.tsx               # mới: thay GoogleLoginButton, AppleLoginButton, SocialLoginRow
├── business/ConfirmDialogHost.tsx         # sửa: bảng trượt, nút không phải màu đỏ
└── ui/Checkbox.tsx, FundCardsArt.tsx      # mới; ErrorBanner, Button, Input sửa
hooks/auths/
├── useSocialSignIn.ts                     # mới: một luồng cho cả hai nhà cung cấp, gọi useEnterApp
├── useConfirmAccount.ts                   # mới: gọi register/*
├── useEnterApp.ts, useAppleReturn.ts      # mới: vào app; hoàn tất Apple trên Android
└── useLogout.ts, useForceLogout.ts        # giữ; nơi duy nhất đăng ký force logout
lib/
├── apiClient.ts                           # sửa: danh sách công khai, làm mới phiên
├── api/auths/auth.ts, api/business/*.ts   # sửa
├── auth/googleAuthentication.ts           # mới
├── auth/appleAuthentication.ts            # sửa; auth/appleWebSignIn.ts mới (Android)
├── errors/resolveErrorMessage.ts          # sửa: 1025 trước 5xx
├── format/accountEmail.ts, confirmAccountForm.ts            # mới
└── i18n/en.ts
store/auths/pendingSignUpStore.ts          # mới
types/auths/                               # AuthResponse, UserProfile sửa; AuthProvider, ProviderCredential mới
design/palettes.ts, design/tokens.ts, theme/controls.ts      # giá trị màu cam
constants/errorCode.ts, errorMessage.ts, legalDocuments.ts, fieldLimits.ts
app.config.ts, .env.example, android/app/src/main/AndroidManifest.xml
testing/flow/fakeBackend.ts, renderApp.tsx, flowMocks.ts; __tests__/ cây giống mã nguồn
```

**Structure Decision**: Giữ nguyên cây thư mục và ba tầng hiện có.

### Tệp bị xóa

- Màn: `app/auth/register.tsx`, `forgot-password.tsx`, `verify-email.tsx`, `verify-2fa.tsx`.
- Component: `OtpCodeInput`, `GoogleLoginButton`, `AppleLoginButton`, `SocialLoginRow`, `LegalConsentText`, `LoginLoadingOverlay`,
  `ChangePasswordModal`.
- Hook: `useAuth` (thay bằng hai hook mới), `useChangePassword`, `useForgotPassword`, `useVerify2FALogin`, `useAppleSignInAvailable`.
- Hàm và type: `registerForm`, `changePasswordForm`, các `*Input` của mật khẩu, OTP, 2 lớp, `RegisterFieldErrors`.
- Test đi kèm các tệp trên. Kiểm nơi dùng trước khi xóa `lib/format/email.ts` và hình gà con (`ChickScene`, `Awning`).

## Thứ tự làm

Mỗi bước phải sạch `tsc` và pass test trước khi sang bước sau.

1. **Chuẩn bị**: `npm ci`, chạy test để có mốc ban đầu.
2. **Nền giao diện** (R9): màu, chữ, nút, ô nhập; cập nhật `ui-theme.md`.
3. **Tạo tài khoản** (US1): type, API, store, hai hook, màn đăng nhập, màn xác nhận, trang chủ trống, backend giả.
4. **Xóa mã mật khẩu** (R8) và test cũ, làm ngay trong US1 vì màn đăng nhập mới không còn dùng tới. **Hết bước này là MVP.**
5. **Apple trên Android** (R3), thử trên máy thật ngay khi có Services ID và tên miền, vì kết quả có thể buộc sửa backend.
6. **Đăng nhập lại** (US2): giữ phiên (R4, R5), tên và email hiển thị. Phần giữ phiên tách rời được, có thể làm sớm hơn.
7. **Đăng xuất và Cá nhân** (US4): dựng lại hồ sơ, bảng xác nhận.
8. **Tài liệu**: `CLAUDE.md`, `.env.example`, `testing/flow/README.md`.
9. **Kiểm tay** theo [quickstart.md](./quickstart.md).
10. **Link mời** (US3): **bị chặn** tới khi có Q-01 và TV-01.

## Rủi ro và phụ thuộc

- **Apple trên Android chưa thử**: Chrome có thể chặn đường quay về app. Cách lùi: callback trả trang có nút "Mở Sổ Quỹ".
- **Phát hành cùng backend**: app cũ không đăng nhập được với backend mới và ngược lại.
- **Điều khoản**: phiên bản lấy từ `legalVersion` của `login/*`, nên đổi điều khoản không chặn đăng ký ở app cũ (R10).
- **Cấu hình ngoài mã nguồn**: Google client ID, Apple Services ID, tên miền HTTPS, Apple Developer Program.
- **Đổi giao diện ảnh hưởng cả app**: test so màu theo `lightColors` tự đổi theo; test so chữ hoặc hình gà con phải sửa.
- **Pháp lý**: nội dung điều khoản còn nhắc mật khẩu; việc không hỏi tuổi cần người có chuyên môn xem (theo spec).

## Cần Vân quyết

Không chặn việc bắt đầu; kế hoạch đang dùng phương án mặc định.

1. **Màu cam cho cả app** ngay ở tính năng này. Mặc định: có (R9).
2. **`expo-secure-store`** để cất token an toàn hơn. Mặc định: chưa thêm, vì là thư viện native (R5).
3. **Hai bổ sung backend** ở [auth-client.md](./contracts/auth-client.md#xin-backend-thêm). Mặc định: app chạy được khi chưa có.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Bỏ phong cách nền kem và Baloo 2 trong `ui-theme.md` | Thiết kế và prototype đã chuyển sang màu cam | Giữ hai phong cách làm app đổi giao diện ngay sau đăng nhập và phải làm lại ở Q-01. Quy tắc được sửa cùng lúc |
