# Quy ước viết code (luôn áp dụng)

## Ngôn ngữ
- Phản hồi, tài liệu, comment, chuỗi hiển thị: **tiếng Việt** có dấu. Tên biến / hàm / type / file: **tiếng Anh**.
- Đa ngôn ngữ: chuỗi hiển thị bọc `t('…', { biến })` (`@/lib/i18n`) — câu tiếng Việt là khoá, bản tiếng Anh ở `lib/i18n/en.ts`
  (`__tests__/lib/i18n.test.ts` báo chuỗi thiếu). Hằng cấp module: getter hoặc `tk('…')` rồi `t(CONST)` lúc dùng.
  Component có chữ mà không dùng `useStyles` → gọi `useLanguage()` để vẽ lại khi đổi ngôn ngữ.
- Câu lỗi, toast, xác nhận đặt ở `constants/errorMessage.ts`, chèn biến bằng `formatMessage`.

## Đặt tên & vị trí
| Loại | Vị trí | Tên | Export |
|---|---|---|---|
| Màn | `app/**` | theo route | `export default` |
| Component | `components/<ui|business|auths>/` | `PascalCase.tsx` | named |
| Hook | `hooks/<auths|business>/` | `useXxx.ts`, query key `<domain>Keys.ts` | named |
| Gọi API | `lib/api/<auths|business>/` | `camelCase.ts` | named |
| Hàm thuần | `lib/format/`, `lib/<nhóm>/` | `camelCase.ts` | named |
| Store | `store/<auths|business>/` | `xxxStore.ts` | named |
| Type | `types/<auths|business>/` | `PascalCase.ts` | named |
| Test | `__tests__/` (cây giống mã nguồn) | `*.test.ts(x)`, luồng `*.flow.test.tsx` | — |

## TypeScript & component
- Không `any`; không `!` trên dữ liệu API. Import bằng alias `@/…`.
- `Pressable` (không `TouchableOpacity`); `SafeAreaView` từ `react-native-safe-area-context`.
- Mọi nút có `accessibilityRole` + `accessibilityLabel`; vùng chạm tối thiểu 44 (bù bằng `hitSlop`).
- Nút gọi API → `GuardedPressable` hoặc `Button` (chặn bấm hai lần). `onPress` trả Promise, hoặc truyền `busy={isPending}`.
- `useMemo` / `useCallback` trả JSX có dùng `styles` / `colors` → phải có chúng trong deps.

## Hàm dùng chung — KHÔNG tự viết lại
- `lib/notify.ts`: `showToast`, `showAppToast`. `lib/feedback.ts`: `confirmDestructive`, `runWithToast`.
- `lib/errors/resolveErrorMessage.ts`; `lib/navigation.ts` → `goBackOr(fallback)`; `lib/upload/uploadFile.ts`; `hooks/auths/useHasSession.ts`.

## Phạm vi thay đổi
- KHÔNG format hàng loạt. Không thêm thư viện native khi chưa hỏi. Không commit khi chưa được yêu cầu.
- Xong việc: `npx tsc --noEmit` sạch + test pass.
