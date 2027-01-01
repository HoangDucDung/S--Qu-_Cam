# Tasks: Q-01 Tạo và sửa quỹ (app)

**Input**: [plan.md](./plan.md), [spec.md](./spec.md). `[P]`: làm song song được. Đường dẫn tính từ `mobile/`.

## Phase 1: Nền

- [X] T001 Kiểu dữ liệu `types/business/Fund.ts` và tầng API `lib/api/business/funds.ts`, test `__tests__/lib/api/funds.test.ts`
- [X] T002 [P] Mã lỗi 3132 đến 3137, câu lỗi, giới hạn 60 / 30 / 300 ở `constants/`
- [X] T003 [P] Tên loại, định dạng tiền, kiểm tra biểu mẫu ở `lib/format/fund.ts`, `fundForm.ts`, kèm test
- [X] T004 [P] Hình năm loại quỹ `components/ui/FundTypeArt.tsx`; `FundCardsArt` dùng lại. Nút dùng chung `PillAction`, `RoundIconButton`
- [X] T005 Query và mutation ở `hooks/business/`; chọn ảnh `useFundImagePicker.ts`
- [X] T006 Route quỹ vào `testing/flow/fakeBackend.ts` và `renderApp.tsx`

## Phase 2: US1, US2 Tạo quỹ, chọn loại và quy tắc (P1)

- [X] T007 Biểu mẫu `components/business/FundForm.tsx` (FR-002, 003, 007 đến 010, 019, 023, 025)
- [X] T008 Màn `app/funds/create.tsx`: một `requestId`, giữ dữ liệu khi lỗi (FR-001, 006)
- [X] T009 Màn `app/funds/[id]/invite.tsx` (FR-005, 032)
- [X] T010 Danh sách quỹ, tổng số dư, nút tạo ở `app/(tabs)/index.tsx` (FR-033)

## Phase 3: Trang chi tiết quỹ

- [X] T011 Màn `app/funds/[id]/index.tsx`, thanh điều hướng của quỹ (FR-027, 032, 034)

## Phase 4: US3, US4 Sửa và xóa

- [X] T012 Màn `app/funds/[id]/edit.tsx`: khóa loại, xung đột 3134, về đúng nơi đã bấm (FR-013 đến 015, 033)
- [X] T013 Xóa quỹ có xác nhận, nêu lý do khi không xóa được (FR-017, 018)

## Phase 5: Hoàn tất

- [X] T014 Test luồng `__tests__/flows/funds.flow.test.tsx`
- [X] T015 `CLAUDE.md`, `tsc` sạch, toàn bộ test pass
- [ ] T016 Xem từng màn trên máy ảo
- [ ] T017 Thử với máy chủ thật sau khi đăng nhập được; xác nhận số của `FundType` và `FundDeleteBlockReason` (cần client ID Google)
