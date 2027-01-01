# CLAUDE.md — App Sổ Quỹ

File này chỉ giữ thông tin cần ở MỌI phiên; quy ước chi tiết ở `.claude/rules/` (tự nạp theo đường dẫn).

## Lệnh

```bash
npm run start:go              # Hằng ngày với Expo Go: Metro qua LAN (đổi cấu hình / thư viện → thêm -- --clear)
npm run start:device          # Với development build (có Google Sign-In)
npm run adb:reverse           # Emulator Android: chuyển tiếp cổng 8081, 5362, 5377 về máy tính
npm test                      # Toàn bộ test (npm run test:flows: chỉ test luồng)
npx tsc --noEmit              # Kiểm tra kiểu — phải sạch trước khi báo xong
npm run ios:build:dev         # Build dev client iOS trên EAS (cần EAS_PROJECT_ID)
# Android: KHÔNG chạy `npx expo prebuild` — nó xoá & tạo lại cả android/ (được git theo dõi).
# Đổi cấu hình native → sửa app.config.ts VÀ sửa tay android/.
```

### Chạy trên điện thoại thật
- **Expo Go** không có module native của dự án → `constants/runtime.ts` (`IS_EXPO_GO`) tắt nút Google.
- **Development build iOS** trên Windows phải qua EAS, cần Apple Developer Program.
- `scripts/startDevice.js` tự tìm IP Wi-Fi và trỏ `EXPO_PUBLIC_*_API_URL` sang cổng HTTP; đổi IP → `-- --clear`.
- Điện thoại và máy tính cùng Wi-Fi; tường lửa Windows mở inbound TCP 8081, 5362, 5377.

## Tech stack

React Native 0.88 + Expo SDK 58 (React 19.3, New Architecture) · TypeScript strict · Expo Router · TanStack Query v5 (dữ liệu máy chủ) ·
Zustand (trạng thái UI) · `lib/apiClient.ts` trên Fetch · `design/tokens.ts` + `theme/` · AsyncStorage (JWT).

## Cấu trúc

```
app/                      Màn Expo Router: auth/*, (tabs)/index + profile, profile-info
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

Trang chủ hiện chỉ có lời chào và trạng thái trống — thay bằng nghiệp vụ thu chi.

## Cấu hình

`.env` (chép từ `.env.example`, không commit): `EXPO_PUBLIC_AUTH_API_URL`, `EXPO_PUBLIC_BUSINESS_API_URL`,
`EXPO_PUBLIC_GOOGLE_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. Cấu hình Expo ở `app.config.ts`.

## Đăng nhập

- Email / tên đăng nhập: `app/auth/login.tsx` → `useAuth().login` → token lưu AsyncStorage → `/(tabs)`.
- 2 lớp: `login` trả `requiresTwoFactor` → `app/auth/verify-2fa.tsx` → `useVerify2FALogin`. App chưa có màn BẬT 2 lớp.
- Google: `GoogleLoginButton`; trống client ID → báo chưa cấu hình. Apple (chỉ iOS): `AppleLoginButton`.
- Mở lại app: `app/index.tsx` khôi phục phiên qua `useHasSession`. Hết phiên: `useForceLogout` gắn ở `app/_layout.tsx`.
