# Implementation Plan: Q-01 Tạo và sửa quỹ (app)

**Feature**: `001-tao-sua-quy` | **Date**: 2027-01-02 | **Spec**: [spec.md](./spec.md)

## Summary

Thêm vào app: danh sách quỹ, tạo quỹ, bước mời sau khi tạo, trang chi tiết quỹ, sửa và xóa quỹ. Giao diện theo prototype "Sổ Quỹ màu cam".
API quỹ ở Business service (cổng 5377) đã có, kế hoạch chỉ gồm việc ở app. Chức năng chưa làm (FR-032) mở bảng "Tính năng đang phát triển".

## Technical Context

- TypeScript strict, React Native 0.88, Expo SDK 58, Expo Router, TanStack Query v5. **Không thêm thư viện.**
- Dùng lại: `expo-image-picker`, `normalizePickedImage`, `uploadFile`, `expo-crypto` (mã `requestId`), `useConfirmDiscard`, `FloatingTabBar`.
- Test: Jest, test luồng với `testing/flow/fakeBackend.ts`.
- `.specify/memory/constitution.md` còn là mẫu trống → đối chiếu bằng `CLAUDE.md` và `.claude/rules/`: đạt, trừ một điểm lệch ở cuối.

## Hợp đồng API (`/api/Funds`, đọc từ Swagger ngày 2027-01-02)

| Lời gọi | Dùng cho | Lỗi app xử lý riêng |
|---|---|---|
| `GET /Funds` | Danh sách quỹ, mới tham gia trước | |
| `POST /Funds` | Tạo. `requestId` do app sinh, gửi lại cùng mã chỉ ra một quỹ | 3137 → đổi mã mới, mời bấm lại |
| `GET /Funds/{id}` | Chi tiết | 3132 |
| `PUT /Funds/{id}` | Sửa, gửi đủ trường | 3132, 3133, 3134 (loại vừa bị khóa) |
| `DELETE /Funds/{id}` | Xóa | 3135, 3136 (không đủ điều kiện); 404 coi như đã xóa |
| `PUT`, `DELETE /Funds/{id}/image` | Đặt (multipart, trường `Image`), gỡ ảnh | 3006, 3007, 3011 |

**Giả định cần backend xác nhận** (Swagger chỉ ghi số, không ghi tên):

- `FundType`: 1 Du lịch, 2 Câu lạc bộ, 3 Gia đình, 4 Lớp, 5 Khác.
- `FundDeleteBlockReason`: 0 xóa được, 1 đã có giao dịch, 2 đã có người khác.

Số quy đổi nằm một chỗ ở `lib/api/business/funds.ts`.

## Quyết định

1. **Bấm tạo nhiều lần, mất mạng rồi thử lại**: một lần mở màn tạo dùng một `requestId`. Máy chủ trả lại quỹ cũ mà người dùng đã sửa nội dung
   giữa hai lần thử → app gửi tiếp `PUT` để quỹ đúng với những gì đang hiện.
2. **Ảnh gửi sau khi tạo hoặc lưu**. Tạo xong mà ảnh lỗi: vẫn sang bước mời và báo ảnh chưa tải được. Sửa xong mà ảnh lỗi: ở lại màn sửa để thử lại.
3. **Loại đã khóa**: màn sửa luôn lấy loại từ máy chủ, không lấy từ biểu mẫu. Gặp 3134 thì báo lý do, tải lại quỹ, giữ nguyên phần đã nhập.
4. **Về đúng nơi đã bấm sửa** (FR-033): mở màn sửa bằng `push`, lưu xong thì `back`. Xóa xong thì về danh sách.
5. **Giao dịch gần nhất** (FR-034): API chưa trả. Quỹ chưa có giao dịch → "Chưa có khoản thu chi nào."; đã có (biết qua `isTypeLocked`) → nói danh
   sách đang phát triển, không nói sai là chưa có.

## Cấu trúc

```text
types/business/Fund.ts                    lib/api/business/funds.ts
lib/format/fund.ts, fundForm.ts           hooks/business/fundKeys.ts, useFunds.ts, useFundMutations.ts, useFundImagePicker.ts
components/ui/FundTypeArt.tsx, PillAction.tsx, RoundIconButton.tsx
components/business/FundCard.tsx, FundForm.tsx, FundScreenState.tsx
app/funds/create.tsx, app/funds/[id]/index.tsx, edit.tsx, invite.tsx
```

Sửa: `app/(tabs)/index.tsx`, `FloatingTabBar` (kiểu thanh của quỹ), `useConfirmDiscard` (câu hỏi riêng), mã và câu lỗi, `en.ts`, hạ tầng test.

## Ngoài phạm vi bản này

FR-020 đến FR-024, FR-028 đến FR-031 cần ghi thu chi, duyệt, ứng trước, thông báo. App chỉ lưu và giải thích quy tắc duyệt.
Ghi nhật ký (FR-016) do máy chủ làm, app chưa có màn xem.

## Điểm lệch quy ước

Quy ước cấm cộng tổng trên app. "Tổng số dư" ở trang Quỹ vẫn cộng trên app, vì `GET /Funds` trả đủ mọi quỹ (không phân trang) và chính danh sách
đó đang hiện trên màn. Khi API phân trang thì phải có tổng từ máy chủ.
