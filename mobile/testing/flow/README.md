# Test luồng (E2E trong Jest)

Chạy **toàn bộ ứng dụng** trong Jest: router expo-router thật, các màn trong `app/` thật,
hook / store Zustand / `apiClient` thật — chỉ **backend là giả** (`fakeBackend.ts`) và các
module native được mock (`flowMocks.ts`). Không cần máy ảo, không cần backend C#.

```bash
npm run test:flows      # chỉ test luồng (__tests__/flows)
npm test                # toàn bộ (unit + component + hook + luồng)
npm run test:coverage   # kèm báo cáo độ phủ
```

## Cấu trúc

| File | Vai trò |
|------|---------|
| `fakeBackend.ts` | Auth API + Business API trong bộ nhớ: user, token (refresh/thu hồi), hồ sơ. Tiêm lỗi `failNext()`, mất mạng `goOffline()`, nhật ký `callsTo()` |
| `flowMocks.ts` | Mock native: AsyncStorage, Google Sign-In, image picker, crypto, safe area. **Import đầu tiên** trong mỗi file test luồng |
| `renderApp.tsx` | `renderApp(url)` — dựng cả app tại URL bất kỳ, QueryClient mới mỗi test |
| `flowHelpers.ts` | `setupFlowEnv` (reset mọi state), `signedInAs`, `pressAlertButton`, `nextLibraryPick`, `findBanner`, `waitForPath`… |

## Bộ test (`__tests__/flows/`)

| File | Phạm vi |
|------|---------|
| `auth.flow.test.tsx` | Khởi động, đăng nhập (mọi nhánh lỗi), 2FA, quên mật khẩu, đăng ký (mọi luật), OTP + gửi lại, Google, hành trình người dùng mới |
| `session.flow.test.tsx` | Refresh token, nhiều request 401 đồng thời, hết phiên → về Login |
| `home.flow.test.tsx` | Lời chào, trạng thái trống, mở Hồ sơ |
| `legalConsent.flow.test.tsx` | Cổng đồng ý điều khoản theo phiên bản |
| `profile.flow.test.tsx` | Hồ sơ, sửa họ tên, đổi avatar, cài đặt |
| `rootLayout.flow.test.tsx` | Root layout thật (font, splash) |

## Viết test mới

```tsx
import '@/testing/flow/flowMocks';                  // luôn đầu tiên
import { fireEvent, screen } from '@testing-library/react-native';
import { renderApp } from '@/testing/flow/renderApp';
import { setupFlowEnv, signedInAs, teardownFlowEnv, waitForPath, type FlowEnv } from '@/testing/flow/flowHelpers';

let env: FlowEnv;
beforeEach(async () => { env = await setupFlowEnv(); await signedInAs(env.backend); });
afterEach(teardownFlowEnv);

it('…', async () => {
  renderApp('/');
  fireEvent.press(await screen.findByLabelText('Mở hồ sơ'));
  await waitForPath('/profile');
});
```

Lưu ý:
- Tìm phần tử theo **nhãn trợ năng / placeholder / chữ hiển thị** như người dùng thấy, không theo cấu trúc component.
- jest-expo chạy `Platform.OS = 'ios'` → toast đi qua `Alert.alert('Thông báo', …)`; dùng `expectAlert`.
- `it.failing(...)` = lỗi đã biết của app. Khi sửa lỗi, test sẽ báo đỏ → đổi lại thành `it(...)`.

Thêm tính năng mới: khai báo route tương ứng trong `registerRoutes()` của `fakeBackend.ts` và màn mới trong `appRoutes()` của `renderApp.tsx`.
