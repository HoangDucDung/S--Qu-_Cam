# CLAUDE.md — App Sổ Quỹ

File này chỉ giữ thông tin cần ở MỌI phiên; quy ước chi tiết ở `.claude/rules/` (tự nạp theo đường dẫn).

## Lệnh

```bash
npm run start:device          # Hằng ngày, với development build (đổi cấu hình / thư viện → thêm -- --clear)
npm run start:go              # Expo Go: chỉ xem được tới màn đăng nhập, KHÔNG đăng nhập được
npm run adb:reverse           # Emulator Android: chuyển tiếp cổng 8081, 5362, 5377 về máy tính
npm test                      # Toàn bộ test (npm run test:flows: chỉ test luồng)
npx tsc --noEmit              # Kiểm tra kiểu — phải sạch trước khi báo xong
npm run ios:build:dev         # Build dev client iOS trên EAS (cần EAS_PROJECT_ID)
# Android: KHÔNG chạy `npx expo prebuild` — nó xoá & tạo lại cả android/ (được git theo dõi).
# Đổi cấu hình native → sửa app.config.ts VÀ sửa tay android/.
```

### Chạy trên điện thoại thật
- **Expo Go** không đăng nhập được (Google thiếu module native, token Apple mang mã app của Expo) → bấm nút thì báo lý do (`IS_EXPO_GO`).
- **Development build iOS** trên Windows phải qua EAS, cần Apple Developer Program.
- `scripts/startDevice.js` tự tìm IP Wi-Fi và trỏ `EXPO_PUBLIC_*_API_URL` sang cổng HTTP; đổi IP → `-- --clear`.
- Điện thoại và máy tính cùng Wi-Fi; tường lửa Windows mở inbound TCP 8081, 5362, 5377.

## Tech stack

React Native 0.88 + Expo SDK 58 (React 19.3, New Architecture) · TypeScript strict · Expo Router · TanStack Query v5 (dữ liệu máy chủ) ·
Zustand (trạng thái UI) · `lib/apiClient.ts` trên Fetch · `design/tokens.ts` + `theme/` · AsyncStorage (JWT).

## Cấu trúc

```
app/                      Màn Expo Router: auth/*, (tabs)/index + profile, profile-info, funds/*; +native-intent nhận link Apple
components/ui/            Component nền tảng — không import hooks / store / API
components/business/, components/auths/
hooks/<auths|business>/   Tầng service: TanStack Query + Zustand
lib/api/<auths|business>/ Tầng API: gọi authApi / businessApi
lib/                      Hàm thuần dùng chung (format, errors, notify, feedback, navigation, i18n…)
store/, types/, constants/, design/, theme/
__tests__/, testing/      Test + hạ tầng test (backend giả, renderApp)
```

Một chiều: **API (`lib/api`) → Service (`hooks`) → UI (`app`, `components`)**. UI chỉ gọi hook.

## Thêm một tính năng

1. `types/business/Xxx.ts` → `lib/api/business/xxx.ts` → `hooks/business/xxxKeys.ts` + `useXxx.ts` → component → màn ở `app/`.
2. Tab mới: thêm file ở `app/(tabs)/`, `Tabs.Screen` ở `app/(tabs)/_layout.tsx` và mục ở `MAIN_TABS` (`components/business/MainTabBar.tsx`).
3. Test: route vào `testing/flow/fakeBackend.ts`, màn vào `testing/flow/renderApp.tsx`.
4. Chuỗi mới: bọc `t('…')`, thêm bản tiếng Anh vào `lib/i18n/en.ts`.

## Quỹ (Q-01)

Đặc tả và kế hoạch: `specs/001-tao-sua-quy/`. Màn ở `app/funds/`: `create` → `[id]/invite` → `[id]/index`; `[id]/edit` (chỉ chủ quỹ).

- `FundForm` dùng chung cho tạo và sửa. Ảnh gửi SAU khi lưu thông tin; ảnh lỗi không làm mất quỹ (`useFundMutations.ts`).
- Tạo quỹ: một lần mở màn dùng một `requestId`, thử lại KHÔNG sinh mã mới (trừ lỗi 3137).
- Loại quỹ đã khóa (`isTypeLocked`) luôn lấy từ máy chủ. Số quy đổi loại quỹ chỉ nằm ở `lib/api/business/funds.ts`.
- Chưa làm (chỉ có khung, `showComingSoon`): mời, ghi thu chi, duyệt, giao dịch, đóng tiền, báo cáo, thành viên.

## Cấu hình

`.env` (chép từ `.env.example`, không commit): `EXPO_PUBLIC_AUTH_API_URL`, `EXPO_PUBLIC_BUSINESS_API_URL`,
`EXPO_PUBLIC_GOOGLE_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`; Apple trên Android: `EXPO_PUBLIC_APPLE_SERVICES_ID`,
`EXPO_PUBLIC_APPLE_REDIRECT_URL`. Cấu hình Expo ở `app.config.ts`.

## Đăng nhập

CHỈ Google và Apple, không có mật khẩu. Đặc tả: `specs/002-dang-ky-dang-nhap/`.

- Một bước, không có màn xác nhận: `app/auth/login.tsx` → `useSocialSignIn` → `login/*` (chưa có tài khoản thì máy chủ tạo
  ngay) → `useEnterApp` (nơi DUY NHẤT vào app) → `/(tabs)`. `isNewAccount` → `newAccountNoticeStore` (chỉ trong bộ nhớ) →
  `NewAccountNotice` ở trang chủ; đăng xuất / hết phiên xoá cờ.
- Đồng ý điều khoản = bấm tiếp tục: `LegalAgreementText` dưới hai nút, hai link mở `LegalDocumentSheet`. Máy chủ ghi phiên
  bản hiện hành khi tạo tài khoản; app không gửi phiên bản. Apple: gửi `fullName` khi Apple đưa (chỉ lần cấp quyền đầu).
- Lấy token: `lib/auth/googleAuthentication.ts`, `appleAuthentication.ts` (iOS), `appleWebSignIn.ts` (Android: trình duyệt →
  `soquy://auth/apple#…` → `app/+native-intent.ts` → `app/auth/apple.tsx`).
- Câu lỗi: `resolveSignInError` (nêu tên nhà cung cấp). KHÔNG ghi log token, nonce, body.
- Mở lại app: `app/index.tsx` khôi phục phiên qua `useHasSession`. Hết phiên: `useForceLogout` gắn ở `app/_layout.tsx`.
- Làm mới phiên (`lib/apiClient.ts`): chỉ 4xx (trừ 408, 429) mới xoá phiên; mất mạng / 5xx giữ phiên.
- Nút "Vào thử (dữ liệu giả)" ở màn đăng nhập chỉ có khi `__DEV__`: dữ liệu trong bộ nhớ, không gọi mạng (`lib/dev/demoSession.ts`, đầu tệp ghi cách gỡ).
- KHÔNG hiện `username` (mã máy chủ sinh). Email hiện qua `accountEmailLabel` (Apple có thể ẩn email).
