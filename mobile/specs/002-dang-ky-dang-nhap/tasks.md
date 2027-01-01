# Tasks: TK-01 Đăng ký, đăng nhập (app)

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Có. Quy ước dự án đòi `tsc` sạch và test pass, `quickstart.md` cũng đòi test luồng. Viết test trước và thấy nó fail rồi mới viết mã.

**Định dạng**: `[ID] [P?] [Story?] Mô tả`. `[P]` là làm song song được (khác tệp, không chờ việc chưa xong). Đường dẫn tính từ `mobile/`.

**Quy ước chung cho mọi việc**: tuân theo `CLAUDE.md` và `.claude/rules/`. Không thêm thư viện native, không chạy `expo prebuild`, không commit khi chưa được yêu cầu.

---

## Phase 1: Setup

- [X] T001 Chạy `npm ci`, rồi `npx tsc --noEmit` và `npm test`; ghi số test pass / fail ban đầu vào mục "Mốc ban đầu" ở cuối `specs/002-dang-ky-dang-nhap/tasks.md`. Test đã fail từ trước thì ghi tên, không sửa ở đây
- [X] T002 Thêm `@expo-google-fonts/unbounded` và `@expo-google-fonts/be-vietnam-pro` (0.4.x) vào `package.json`, cập nhật `package-lock.json`. Chưa gỡ `inter`, `baloo-2`
- [X] T003 [P] Thêm `EXPO_PUBLIC_APPLE_SERVICES_ID`, `EXPO_PUBLIC_APPLE_REDIRECT_URL` kèm chú thích "chỉ dùng cho Apple trên Android" vào `.env.example`

---

## Phase 2: Foundational (chặn mọi story)

**Mục đích**: nền giao diện màu cam (research R9) và xử lý lỗi dùng chung.

### Màu và chữ

- [X] T004 Đổi giá trị màu theo bảng "Token màu cam" của `contracts/ui-screens.md` và thêm `brand.link`, `brand.line` vào **cả hai** bảng màu trong `design/palettes.ts`; sửa mong đợi trong `__tests__/theme/theme.test.tsx`
- [X] T005 Đổi họ chữ, cỡ chữ, `buttonHeight` 56, bo góc và bóng trong `design/tokens.ts` và `theme/controls.ts` theo `contracts/ui-screens.md`: bỏ viền mực và bóng cứng, giữ tên hàm để nơi gọi không vỡ
- [X] T006 Nạp Unbounded Bold và Be Vietnam Pro (400, 500, 600, 700) thay Inter và Baloo 2 trong `app/_layout.tsx`; cập nhật `__tests__/flows/rootLayout.flow.test.tsx`
- [X] T007 [P] Thay tên chữ viết cứng (`Inter_*`, `Baloo2_*`) bằng tên mới trong `components/ui/*.tsx`
- [X] T008 [P] Thay tên chữ viết cứng trong `components/business/*.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/profile.tsx`. Bỏ qua các tệp sẽ bị xóa ở T041 và T042
- [X] T009 Chuyển mọi chỗ dùng `brand.primary` làm màu **chữ hoặc icon trên nền sáng** sang `brand.link` trong `components/ui/`, `components/business/`, `app/index.tsx`, `app/profile-info.tsx`, `app/(tabs)/profile.tsx` (tìm bằng `git grep "brand.primary"`). Giữ `brand.primary` cho nền nút và đầu màn

### Component dùng chung

- [X] T010 [P] Sửa `components/ui/Button.tsx`: cao 56, chữ 16/22 đậm, thêm biến thể `dark` (nền mực, chữ trắng); `outline` có nền trắng; `ghost` dùng `brand.link`
- [X] T011 [P] Sửa `components/ui/Input.tsx`: cao 58, bo 16, thêm `hint` và bộ đếm `n/max` tùy chọn; cập nhật `__tests__/components/ui/Input.test.tsx` và `InputTheme.test.tsx`
- [X] T012 [P] Thêm `title` tùy chọn và `accessibilityRole="alert"` vào `components/ui/ErrorBanner.tsx`, bỏ emoji, dùng icon Ionicons; test mới ở `__tests__/components/ui/ErrorBanner.test.tsx`
- [X] T013 [P] Tạo `components/ui/Checkbox.tsx` (`checked`, `onChange`, `label`, `error`; `accessibilityRole="checkbox"`, `accessibilityState`, vùng chạm ≥ 44) và test `__tests__/components/ui/Checkbox.test.tsx`
- [X] T014 [P] Tạo `components/ui/FundCardsArt.tsx`: ba thẻ nghiêng (du lịch, gia đình, câu lạc bộ) theo khung đăng nhập, dùng `View`, Ionicons và `react-native-svg` đang có; ẩn với trình đọc màn hình

### Lỗi

- [X] T015 [P] Viết test trong `__tests__/lib/errors/resolveErrorMessage.test.ts`: 503 / 1025 ra câu về nhà cung cấp, các 5xx khác vẫn ra câu máy chủ sự cố
- [X] T016 Thêm mã 1025 vào `constants/errorCode.ts`, câu lỗi vào `constants/errorMessage.ts`, và xét 1025 trước nhánh 5xx trong `lib/errors/resolveErrorMessage.ts` (research R7)
- [X] T017 Cập nhật quy tắc màu cam, chữ và `brand.link` trong `.claude/rules/ui-theme.md`

**Checkpoint**: `npx tsc --noEmit` sạch, `npm test` không fail thêm so với mốc T001.

---

## Phase 3: User Story 1 - Tạo tài khoản lần đầu (P1) 🎯 MVP

**Goal**: Người mới chọn Google hoặc Apple, xác nhận tên và điều khoản rồi vào danh sách quỹ trống. Không còn mật khẩu.

**Independent Test**: Với một tài khoản Google và một tài khoản Apple mới, tạo được tài khoản và đến danh sách quỹ trống. Thoát ở bước xác nhận thì không có lời gọi `register/*`.

### Hạ tầng test

- [X] T018 [US1] Thêm vào `testing/flow/fakeBackend.ts` bốn route `login/google`, `login/apple`, `register/google`, `register/apple` theo `contracts/auth-client.md` (chưa có tài khoản → `requiresRegistration`, đăng ký lại cùng token → cùng `userId`), `legalVersion` trong phản hồi, cách ép lỗi 1002, 1024, 1025, 3131 và mất mạng
- [X] T019 [US1] Cập nhật mock `signOut`, `signIn`, Apple, `expo-crypto`, `Linking` ở `testing/flow/flowMocks.ts`, helper đăng nhập bằng nhà cung cấp ở `testing/flow/flowHelpers.ts`, và khai báo màn `auth/confirm-account`, `auth/apple` trong `testing/flow/renderApp.tsx`

### Test (viết trước)

- [X] T020 [P] [US1] Viết `__tests__/lib/format/confirmAccountForm.test.ts` (rỗng, toàn dấu cách, 50 và 51 ký tự, chưa đồng ý, hai lỗi cùng lúc) và `__tests__/lib/format/accountEmail.test.ts` (relay, Apple rỗng, Google rỗng)
- [X] T021 [P] [US1] Viết `__tests__/store/pendingSignUpStore.test.ts`: cất, xóa, không ghi gì vào AsyncStorage
- [X] T022 [P] [US1] Viết `__tests__/lib/auth/googleAuthentication.test.ts`: `signOut` chạy trước `signIn`, hủy, thiếu `idToken`, thiếu Play Services, chưa cấu hình, Expo Go
- [X] T023 [US1] Viết `__tests__/flows/signUp.flow.test.tsx` cho kịch bản 1–7, 15, 16 của `quickstart.md`, và trường hợp 1002 ở bước xác nhận → về đăng nhập kèm câu báo

### Kiểu dữ liệu, hàm thuần, API

- [X] T024 [P] [US1] Tạo `types/auths/AuthProvider.ts` và `types/auths/ProviderCredential.ts` theo `data-model.md` `AuthProvider`, `ProviderCredential.token`, `ProviderCredential.identityToken`, `ProviderCredential.nonce`, `ProviderCredential.fullName`
- [X] T025 [P] [US1] Thêm `requiresRegistration` vào `types/auths/AuthResponse.ts` theo `data-model.md` `AuthResponse.requiresRegistration`, `AuthResponse.accessToken`, `AuthResponse.refreshToken`, `AuthResponse.userId`, `AuthResponse.fullName`, `AuthResponse.email`, `AuthResponse.roles`. Trường `requiresTwoFactor` gỡ ở T042
- [X] T026 [P] [US1] Tạo `lib/format/confirmAccountForm.ts` theo `data-model.md` `ConfirmAccountForm.fullName`, `ConfirmAccountForm.acceptedTerms`, và `lib/format/accountEmail.ts` theo research R6
- [X] T027 [US1] Tạo `store/auths/pendingSignUpStore.ts` theo `data-model.md` `PendingSignUp.credential`, `PendingSignUp.suggestedName`, `PendingSignUp.email`
- [X] T028 [US1] Sửa `loginWithGoogle`, `loginWithApple` và thêm `registerWithGoogle`, `registerWithApple` trong `lib/api/auths/auth.ts` theo bảng "Lời gọi" của `contracts/auth-client.md`; chỉ lưu token khi không `requiresRegistration`
- [X] T029 [US1] Thêm `register/google`, `register/apple`, `logout` vào `PUBLIC_AUTH_ENDPOINTS` trong `lib/apiClient.ts`; thêm ca 401 / 1002 của `register/*` không kích hoạt làm mới phiên vào `__tests__/lib/apiClientSession.test.ts`
- [X] T030 [US1] Giữ `legalVersion` của phản hồi `login/*` trong `PendingSignUp`, gửi lại ở `register/*`; thiếu → dùng `LEGAL_VERSION`; gặp 3131 thì gọi lại `login/*` lấy bản mới (research R10; thay cho `GET /Legal/version` dự tính ban đầu)

### Nhà cung cấp và hook

- [X] T031 [P] [US1] Tạo `lib/auth/googleAuthentication.ts` từ mã SDK trong `components/auths/GoogleLoginButton.tsx` theo research R2: trả `ProviderCredential` hoặc "đã hủy", không có Alert
- [X] T032 [P] [US1] Sửa `lib/auth/appleAuthentication.ts` để đăng nhập iOS trả `ProviderCredential`; giữ nguyên `requestAppleAuthorizationCode` mà xóa tài khoản đang dùng
- [X] T033 [US1] Đổi nhãn thành "Điều khoản sử dụng", "Chính sách quyền riêng tư" trong `constants/legalDocuments.ts`; thêm mọi chuỗi của hai màn và bảng lỗi vào `constants/errorMessage.ts` và `lib/i18n/en.ts`; sửa các test `LegalConsentGate`, `LegalDocumentSheet`, `legalConsent.flow` theo nhãn mới
- [X] T034 [US1] Tạo `hooks/auths/useSocialSignIn.ts`: `signIn(provider)`, `completeSignIn(credential)` (dùng lại cho T046), trạng thái nhà cung cấp đang chờ, lỗi hiện tại chỗ, hủy thì im lặng, và `enterApp()` là nơi **duy nhất** điều hướng sau khi vào app, không chờ hồ sơ (research R1, R11)
- [X] T035 [US1] Tạo `hooks/auths/useConfirmAccount.ts`: gọi `register/*` với credential đang chờ, xử lý 1002, 1024, 1025, 3131 và mất mạng theo cột "Màn xác nhận" của `contracts/auth-client.md`; thành công thì xóa store rồi `enterApp()`

### Màn hình

- [X] T036 [P] [US1] Tạo `components/auths/ProviderButton.tsx` cho Google (trắng, viền) và Apple (mực), dùng `GuardedPressable` với `busy`, `accessibilityLabel`
- [X] T037 [US1] Viết lại `app/auth/login.tsx` theo mục `auth/login` của `contracts/ui-screens.md`, hai nút có trên cả iOS và Android; đọc tham số `notice` và chỉ nhận giá trị đã liệt kê ở đó
- [X] T038 [US1] Tạo `app/auth/confirm-account.tsx` theo mục `auth/confirm-account` của `contracts/ui-screens.md`; rời màn bằng mọi cách (nút, Back Android, vuốt) đều xóa `pendingSignUpStore`; không có dữ liệu chờ thì về `auth/login`
- [X] T039 [US1] Khai báo `auth/confirm-account` trong `app/_layout.tsx`
- [X] T040 [US1] Dựng lại `app/(tabs)/index.tsx` theo mục `(tabs)/index` của `contracts/ui-screens.md`; không hiện số dư giả hay nút "Tạo quỹ" chưa chạy; cập nhật `__tests__/flows/home.flow.test.tsx`

### Xóa mật khẩu (FR-003, research R8)

- [X] T041 [US1] Xóa `app/auth/register.tsx`, `forgot-password.tsx`, `verify-email.tsx`, `verify-2fa.tsx` cùng khai báo trong `app/_layout.tsx` và `testing/flow/renderApp.tsx`; xóa `OtpCodeInput`, `GoogleLoginButton`, `AppleLoginButton`, `SocialLoginRow`, `LegalConsentText`, `LoginLoadingOverlay` trong `components/auths/`; xóa test đi kèm trong `__tests__/app/auth/`, `__tests__/auths/`, `__tests__/components/auths/`
- [X] T042 [US1] Xóa `useAuth`, `useForgotPassword`, `useVerify2FALogin`, `useChangePassword`, `useAppleSignInAvailable` trong `hooks/auths/`, `components/business/ChangePasswordModal.tsx`, dòng mật khẩu trong `app/(tabs)/profile.tsx`, `lib/format/registerForm.ts`, `changePasswordForm.ts`, `email.ts`, các type mật khẩu / OTP / 2 lớp trong `types/auths/`, hàm API cũ trong `lib/api/auths/auth.ts`, `hasPassword` trong `types/auths/UserProfile.ts` và `lib/api/business/business.ts`, `requiresTwoFactor`, cùng test đi kèm trong `__tests__/`
- [X] T043 [US1] Gỡ route và dữ liệu mật khẩu khỏi `testing/flow/fakeBackend.ts` và `testing/flow/flowHelpers.ts`, xóa `__tests__/flows/auth.flow.test.tsx` (phần khởi động app chuyển sang T049) và các test mật khẩu trong `__tests__/flows/profile.flow.test.tsx`, `__tests__/app/tabs/profile.test.tsx`; dọn hằng ở `constants/fieldLimits.ts`, `constants/errorMessage.ts`, chuỗi thừa ở `lib/i18n/en.ts` và đường dẫn cũ trong `PUBLIC_AUTH_ENDPOINTS` của `lib/apiClient.ts`

**Checkpoint MVP**: tạo tài khoản được bằng Google trên Android và iOS, bằng Apple trên iOS. `tsc` sạch, test pass.

### Apple trên Android (hoàn tất FR-001)

- [X] T044 [US1] Viết `__tests__/lib/auth/appleWebSignIn.test.ts`: địa chỉ mở đúng bảng tham số trong `contracts/auth-client.md` (dấu cách là `%20`, nonce đã băm), `state` sai, quá 10 phút, dùng lại lần hai, hủy, lỗi, và `+native-intent` không bao giờ ném lỗi
- [X] T045 [US1] Tạo `lib/auth/appleWebSignIn.ts` theo research R3 và `data-model.md` `PendingAppleWebSignIn.state`, `PendingAppleWebSignIn.nonce`, `PendingAppleWebSignIn.createdAt`; thiếu cấu hình thì báo rõ
- [X] T046 [US1] Tạo `app/+native-intent.ts` và `app/auth/apple.tsx`, khai báo `auth/apple` trong `app/_layout.tsx`, nối nhánh Android vào `hooks/auths/useSocialSignIn.ts`; kết quả xử lý theo bảng "Nhận về" của `contracts/auth-client.md`, chuyển màn bằng `replace`
- [ ] T047 [US1] Thử trên **Android thật** kịch bản 13 của `specs/002-dang-ky-dang-nhap/quickstart.md`. Cần Services ID và tên miền HTTPS. Ghi vào `specs/002-dang-ky-dang-nhap/research.md` (R3) hai điều: Chrome có chặn đường về app không, và `+native-intent` có nhận phần sau `#` không. Bị chặn thì dừng, báo Vân để sửa callback ở backend

**Checkpoint**: US1 đủ cả hai cách trên cả hai loại điện thoại.

---

## Phase 4: User Story 2 - Đăng nhập lại (P1)

**Goal**: Mở app là dùng được ngay. Mất mạng không làm mất phiên. Đổi máy vẫn vào đúng tài khoản.

**Independent Test**: Tạo sẵn tài khoản, mở lại app vào thẳng danh sách quỹ. Cho access token hết hạn lúc mất mạng rồi có mạng lại, người dùng vẫn đăng nhập. "Thấy đủ quỹ" chờ Q-01.

### Test (viết trước)

- [X] T048 [P] [US2] Thêm vào `lib/__tests__/refreshToken.test.ts`: lỗi mạng, 408, 429, 5xx → giữ token và không gọi force logout; 400, 401, 403 → xóa phiên; đăng xuất giữa lúc làm mới → không ghi lại token; vẫn 401 sau khi làm mới → chỉ gửi lại một lần
- [X] T049 [P] [US2] Viết `__tests__/flows/signIn.flow.test.tsx`: mở app chưa có và đã có phiên, người cũ không qua bước xác nhận, `GET /User` lỗi vẫn vào app, Apple cùng email vào tài khoản cũ, Apple ẩn email sang bước xác nhận và quay lại được
- [X] T050 [P] [US2] Thêm vào `__tests__/flows/session.flow.test.tsx` kịch bản 9 và 10 của `quickstart.md`: câu hết phiên chỉ hiện một lần

### Thực hiện

- [X] T051 [US2] Sửa nhánh làm mới phiên trong `lib/apiClient.ts` theo research R4. Yêu cầu đang xếp hàng nhận đúng lỗi mạng, không phải câu "Phiên đăng nhập đã hết hạn"
- [X] T052 [P] [US2] Đặt `android:allowBackup="false"` trong `android/app/src/main/AndroidManifest.xml` và `android.allowBackup: false` trong `app.config.ts` (research R5)
- [X] T053 [P] [US2] Bỏ `username` khỏi phần hiển thị ở `app/(tabs)/index.tsx`, `app/(tabs)/profile.tsx`, `app/profile-info.tsx`, `lib/format/fullName.ts`: thiếu tên thì dùng email rồi "Khách", ô sửa tên để trống; cập nhật `__tests__/lib/format/fullName.test.ts`, `__tests__/app/profile-info.test.tsx`, `__tests__/flows/home.flow.test.tsx`, `profile.flow.test.tsx`
- [X] T054 [US2] Cho email rỗng ở `types/auths/UserProfile.ts` và `lib/api/business/business.ts` theo `data-model.md` `UserProfile.email`; hiện email qua `lib/format/accountEmail.ts` ở `app/(tabs)/profile.tsx`

**Checkpoint**: US1 và US2 đều chạy. `tsc` sạch, test pass.

---

## Phase 5: User Story 3 - Vào quỹ từ link mời (P1) ⛔ BỊ CHẶN

**Goal**: Xem tên quỹ và người mời trước, đăng nhập xong quay lại đúng lời mời.

**Independent Test**: Mở link mời khi chưa đăng nhập, tham gia và đến đúng quỹ.

**Chưa làm được**: cần quỹ (Q-01), lời mời (TV-01) và API tham gia quỹ. Khi mở chặn, chia nhỏ việc dưới đây trong `tasks.md` của TV-01.

- [ ] T055 [US3] BỊ CHẶN bởi Q-01 và TV-01: dựng năm màn ở mục "Link mời" của `contracts/ui-screens.md` tại `app/invite/[code].tsx`, và nối đường quay lại lời mời vào `enterApp()` trong `hooks/auths/useSocialSignIn.ts`

---

## Phase 6: User Story 4 - Đăng xuất (P2)

**Goal**: Đăng xuất khỏi máy đang dùng sau một bước xác nhận, máy khác không bị ảnh hưởng.

**Independent Test**: Đăng nhập hai máy, đăng xuất một máy. Máy đó về đăng nhập, máy kia vẫn dùng được.

### Test (viết trước)

- [X] T056 [P] [US4] Sửa `__tests__/components/business/ConfirmDialogHost.test.tsx`: hiện dạng bảng trượt; `tone: 'neutral'` dùng nút mực, mặc định vẫn là nút đỏ; chạm ra ngoài và Back là hủy
- [X] T057 [P] [US4] Sửa nhóm "Đăng xuất" và "Hiển thị hồ sơ" trong `__tests__/flows/profile.flow.test.tsx`: chữ mới, "Ở lại" giữ phiên, mất mạng vẫn đăng xuất trên máy, có và không có `loginProviders`; đăng nhập lại bằng tài khoản khác không thấy dữ liệu cũ

### Thực hiện

- [X] T058 [US4] Thêm `tone` vào `store/business/confirmDialogStore.ts` và `lib/feedback.ts`, chuyển `components/business/ConfirmDialogHost.tsx` sang `components/ui/BottomSheet.tsx`, giữ nguyên `testID`; cập nhật `testing/confirmDialog.ts` nếu cần
- [X] T059 [US4] Thêm `loginProviders` vào `types/auths/UserProfile.ts` và `lib/api/business/business.ts` theo `data-model.md` `UserProfile.loginProviders`; bỏ qua giá trị lạ
- [X] T060 [US4] Dựng lại `app/(tabs)/profile.tsx` theo mục `(tabs)/profile` của `contracts/ui-screens.md`, dùng chữ xác nhận đăng xuất mới với `tone: 'neutral'`; giữ nguyên hành vi xóa tài khoản; thêm chuỗi vào `lib/i18n/en.ts`; cập nhật `__tests__/app/tabs/profile.test.tsx`

**Checkpoint**: US1, US2, US4 đều chạy. `tsc` sạch, test pass.

---

## Phase 7: Polish

- [X] T061 Gỡ `@expo-google-fonts/inter` và `@expo-google-fonts/baloo-2` khỏi `package.json`, `package-lock.json`; xóa `components/ui/ChickScene.tsx`, `components/ui/Awning.tsx` và ảnh `assets/illustrations/chick-*.png` nếu `git grep` cho thấy không còn nơi dùng (`components/business/LegalConsentGate.tsx` đang dùng, phải thay hình trước)
- [X] T062 [P] Cập nhật `CLAUDE.md`: mục "Đăng nhập", "Cấu hình", và lệnh hằng ngày là development build vì Expo Go không đăng nhập được
- [X] T063 [P] Cập nhật `testing/flow/README.md` theo route và helper mới
- [X] T064 Chạy phần "Kiểm tự động" của `specs/002-dang-ky-dang-nhap/quickstart.md`, gồm lệnh `git grep` tìm mã cũ; kiểm không có log nào in token, nonce hay body ở `lib/`, `hooks/`
- [ ] T065 Kiểm tay kịch bản 11, 12, 17 và đo SC-002 theo `specs/002-dang-ky-dang-nhap/quickstart.md` trên máy thật, với backend đã có client ID; ghi kết quả vào cuối tệp đó

---

## Phase 8: Bỏ bước xác nhận (spec cập nhật 2027-01-01, lần 2)

**Goal**: Xác nhận ở Google / Apple là vào thẳng danh sách quỹ. Đồng ý điều khoản bằng dòng chữ có hai link ở màn đăng nhập. Tài khoản mới được báo ở trang chủ.

**Independent Test**: Với tài khoản Google và Apple mới, bấm nút là vào danh sách quỹ trống kèm khối "tài khoản mới"; không có màn xác nhận và không có lời gọi `register/*`.

**Thay cho**: T020 (`confirmAccountForm`), T021, T027 (`pendingSignUpStore`), T026 (`confirmAccountForm`), T030, T035, T038, phần `register/*` của T018, T028, T029 và phần màn xác nhận của T023, T039. Các việc này đã làm; mã của chúng bị gỡ ở T070.

### Test (viết trước)

- [x] T066 [US1] Sửa `testing/flow/fakeBackend.ts`: `login/*` tạo tài khoản khi chưa có và trả `isNewAccount`, `login/apple` nhận `fullName` (thiếu → "Thành viên mới"); gỡ route `register/*`, cách ép 3131 ở đăng nhập; giữ 1002, 1024, 1025 và mất mạng. Gỡ khai báo `auth/confirm-account` ở `testing/flow/renderApp.tsx`
- [x] T067 [US1] Viết lại `__tests__/flows/signUp.flow.test.tsx` theo kịch bản 1, 2, 4, 5, 6, 7, 15, 16 của `quickstart.md`; sửa `__tests__/flows/signIn.flow.test.tsx`: người cũ không thấy khối tài khoản mới, Apple ẩn email tạo tài khoản mới và có khối báo
- [x] T068 [P] [US1] Viết `__tests__/store/newAccountNoticeStore.test.ts` (đặt, đóng, đăng xuất xóa, không ghi AsyncStorage) và `__tests__/components/auths/LegalAgreementText.test.tsx` (hai link mở đúng văn bản, `accessibilityRole="link"`, có bản tiếng Anh)

### Thực hiện

- [x] T069 [US1] Sửa `types/auths/AuthResponse.ts` theo `data-model.md` `AuthResponse.isNewAccount` (bỏ `requiresRegistration`, `legalVersion`); `loginWithApple` trong `lib/api/auths/auth.ts` gửi `fullName` khi có; xóa `registerWithGoogle`, `registerWithApple`; luôn lưu token; bỏ `register/*` khỏi `PUBLIC_AUTH_ENDPOINTS` trong `lib/apiClient.ts` và sửa `__tests__/lib/apiClientSession.test.ts`
- [x] T070 [US1] Xóa `app/auth/confirm-account.tsx` cùng khai báo trong `app/_layout.tsx`, `hooks/auths/useConfirmAccount.ts`, `store/auths/pendingSignUpStore.ts`, `lib/format/confirmAccountForm.ts` và test đi kèm; gỡ chuỗi thừa ở `constants/errorMessage.ts`, `lib/i18n/en.ts`. Xóa `components/ui/Checkbox.tsx` và `LEGAL_VERSION` nếu `git grep` không còn nơi dùng
- [x] T071 [US1] Tạo `store/auths/newAccountNoticeStore.ts` theo `data-model.md` `NewAccountNotice.provider`; sửa `hooks/auths/useSocialSignIn.ts` và `hooks/auths/useAppleReturn.ts`: thành công luôn `enterApp()`, `isNewAccount` thì đặt cờ; `hooks/auths/useLogout.ts`, `useForceLogout.ts` xóa cờ
- [x] T072 [P] [US1] Tạo `components/auths/LegalAgreementText.tsx` theo mục `auth/login` của `contracts/ui-screens.md`, mở `LegalDocumentSheet`; gắn vào `app/auth/login.tsx`; bỏ giá trị `expired` của tham số `notice`; thêm chuỗi vào `lib/i18n/en.ts`
- [x] T073 [P] [US1] Tạo `components/auths/NewAccountNotice.tsx` theo mục `(tabs)/index` của `contracts/ui-screens.md` và gắn vào `app/(tabs)/index.tsx`; thêm chuỗi vào `lib/i18n/en.ts`; cập nhật `__tests__/flows/home.flow.test.tsx`
- [x] T074 Cập nhật `CLAUDE.md` (mục "Đăng nhập") và `testing/flow/README.md` theo luồng một bước
- [x] T075 Chạy `npx tsc --noEmit`, `npm test` và lệnh `git grep` ở "Kiểm tự động" của `quickstart.md`; ghi kết quả vào mục "Kết quả"

**Checkpoint**: không còn màn xác nhận; `tsc` sạch, test pass. Phát hành cùng Phase 8 của `backend/SoQuyBackend/specs/002-dang-ky-dang-nhap/tasks.md`.

---

## Dependencies

- **Pha 1 → Pha 2 → các story.** Trong Pha 2: T004, T005 trước T006–T014; T015 trước T016.
- **US1**: T018, T019 → T023. T024 → T027, T031, T032. T025, T027–T033 → T034, T035 → T037, T038. T037–T040 → T041 → T042 → T043. T044 → T045 → T046 → T047.
- **US2**: cần US1 tới T043, vì màn đăng nhập và backend giả đổi ở đó. Riêng T048, T051, T052 chỉ cần Pha 1, có thể làm sớm vì sửa lỗi đang có.
- **US4**: cần T042 và T054 (cùng sửa `profile.tsx`, `UserProfile.ts`).
- **US3**: chờ Q-01 và TV-01.
- **T047, T065** cần cấu hình thật: Google client ID, Apple Services ID, tên miền HTTPS, điện thoại thật.
- **Phase 8**: T066 → T067, T068 → T069 → T070 → T071 → T072, T073 → T074 → T075. T072 và T073 khác tệp nên làm song song.

```text
Pha 1 → Pha 2 → US1 (T018–T043, MVP) ─┬─► US1 Apple Android (T044–T047) ─┐
                                      └─► US2 ─► US4 ────────────────────┴─► Polish
US3: chờ Q-01, TV-01
```

## Parallel

- **Pha 2**: T007 và T008; sau đó T010, T011, T012, T013, T014 cùng lúc; T015 độc lập.
- **US1**: T020, T021, T022 cùng lúc; T024, T025, T026 cùng lúc; T031 và T032 cùng lúc sau T024.
- **US2**: T048, T049, T050 cùng lúc; T052 và T053 cùng lúc.
- **US4**: T056 và T057 cùng lúc.
- **Khác nhóm**: T044–T047 làm song song với US2, trừ lúc T046 và T051 cùng cần chạy lại toàn bộ test.

## Implementation Strategy

1. **MVP**: T001–T043. Dừng lại, thử Google trên Android và iOS, Apple trên iOS.
2. **Thử sớm rủi ro lớn nhất**: làm T044–T047 ngay khi có Services ID và tên miền, vì kết quả có thể buộc sửa backend.
3. **Thêm US2**, rồi **US4**, rồi Polish.
4. **Chỉ phát hành cùng backend mới.** App cũ không đăng nhập được với backend mới và ngược lại.
5. **Trước khi phát hành**: chốt `expo-secure-store` (không nằm trong danh sách việc này).

## Mốc ban đầu

T001 (trước khi sửa): `tsc` sạch; jest 71 bộ, 653 test, pass hết.

## Kết quả

T064: `tsc` sạch; jest 68 bộ, 478 test, pass hết; tìm mã mật khẩu cũ không ra kết quả; bundle Android (`expo export`) dựng được. Chưa chạy trên máy thật (T047, T065).

T075 (Phase 8, 2027-01-01): `tsc` sạch; jest 67 bộ, 468 test, pass hết (`test:flows` 8 bộ, 79 test); lệnh `git grep` tìm mã cũ không ra kết quả. Chưa chạy trên máy thật.

## Phase 9: Convergence

- [X] T076 [US1] Sửa `hooks/auths/useAppleReturn.ts` để lỗi của `login/apple` trên Android hiện đúng câu theo bảng "Xử lý lỗi" của `contracts/auth-client.md` (mất mạng, 503 / 1025, 401 / 1002, lỗi khác) thay vì gộp hết thành `apple-failed`; thêm giá trị `notice` tương ứng vào `lib/auth/signInNavigation.ts`, `app/auth/login.tsx` và danh sách ở `contracts/ui-screens.md`, không đưa câu chữ hay token vào tham số; thêm ca mất mạng, 1025, 1002 vào `__tests__/flows/appleAndroid.flow.test.tsx` per Edge Case "Mất mạng hoặc Google, Apple đang gặp sự cố" (partial)
- [X] T077 [P] [US1] Sửa hai link trong `components/auths/LegalAgreementText.tsx` theo mục `auth/login` của `contracts/ui-screens.md`: màu `brand.link`, vùng chạm ≥ 44 (chữ lồng trong `Text` không nhận `hitSlop`), bỏ chú thích sai về tương phản; cập nhật `__tests__/components/auths/LegalAgreementText.test.tsx` per FR-006 (partial)

T076, T077 (Phase 9, 2027-01-01): `tsc` sạch; jest 67 bộ, 477 test, pass hết. Chưa chạy trên máy thật.

- [X] T078 [US1] Đối chiếu app với đặc tả API thật (`/swagger/v1/swagger.json` của Auth): cắt `fullName` của Apple còn 200 ký tự, chịu được `fullName` / `email` / `roles` là `null` trong `lib/api/auths/auth.ts`, thêm mã 1015 vào `constants/errorCode.ts`; test `__tests__/lib/api/auth.test.ts`. `tsc` sạch; jest 68 bộ, 480 test, pass hết
