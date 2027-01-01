---
paths:
  - "__tests__/**"
  - "testing/**"
  - "__mocks__/**"
---

# Test (Jest + React Native Testing Library)

- `npm test`, `npm run test:flows`. Máy chậm → chạy tách test luồng và phần còn lại.
- Sửa lỗi UI → thêm test hồi quy và xác nhận nó FAIL khi bỏ phần sửa.
- Tìm phần tử theo vai trò / nhãn trợ năng. Màu mong đợi lấy từ `lightColors`.
- Mock gói native ở `__mocks__/`, phải gọi `jest.mock('<gói>')` (test luồng đã gọi sẵn ở `testing/flow/flowMocks.ts`).
- Toast: `jest.spyOn(notify, 'showToast')`. Hộp xác nhận: `expectConfirm` / `pressConfirm` (`testing/confirmDialog.ts`); test luồng dùng
  `expectConfirmDialog` / `pressConfirmButton`. `expectAlert` chỉ cho Alert hệ thống.
- Test luồng (`__tests__/flows/`): app thật + `testing/flow/fakeBackend.ts`. Màn mới PHẢI đăng ký ở `renderApp.tsx`, nếu không ra "Unmatched Route".
  Chờ điều hướng bằng `waitForPath`; giả lỗi máy chủ bằng `backend.failNext(method, pathRegex, { status })`.
