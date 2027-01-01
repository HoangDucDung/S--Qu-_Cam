---
paths:
  - "lib/api/**"
  - "lib/apiClient.ts"
  - "hooks/**"
  - "store/**"
  - "types/**"
  - "constants/**"
---

# Tầng API / Service / State

1. **API** (`lib/api/**`): chỉ gọi `authApi` (5362) / `businessApi` (5377), map sang type. Không đụng Zustand, TanStack Query.
2. **Service** (`hooks/**`): bọc API bằng TanStack Query; nơi DUY NHẤT ghi vào Zustand dữ liệu liên quan máy chủ.
3. **UI**: chỉ gọi hook. KHÔNG `fetch`, `apiClient`, query key viết tay, `invalidateQueries`.

- Query key ở `hooks/business/<domain>Keys.ts`; mutation tự `invalidate` đúng nhánh.
- KHÔNG sao chép dữ liệu máy chủ vào Zustand (Zustand chỉ cho bộ lọc, tab, bản nháp…).
- Lỗi: `ApiError`, mã ở `constants/errorCode.ts`, hiển thị qua `resolveErrorMessage`.
- Upload: `FormData.append(field, uploadFile(uri, name, type))` — phần tệp kiểu cũ `{ uri, name, type }` lỗi với `expo/fetch`.
- `EXPO_PUBLIC_*` bị babel thay lúc biên dịch → đọc qua hằng cấp module.
- `authStore.isAuthenticated` KHÔNG được khôi phục khi mở lại app → đừng dùng để chặn query; dùng `useHasSession()`.
