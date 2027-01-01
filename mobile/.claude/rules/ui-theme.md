---
paths:
  - "app/**"
  - "components/**"
  - "theme/**"
  - "design/**"
---

# Giao diện

## Màu
- App chỉ có MỘT giao diện: nền kem (`useTheme` luôn trả `light`). `darkColors` còn giữ cùng cấu trúc — thêm màu thì thêm ở CẢ HAI bảng (`design/palettes.ts`).
- Style: `const useStyles = makeStyles((c) => ({ … c.brand.surface … }))`; màu trong JSX: `const { colors } = useTheme()`. Không import `Colors` trong component.
- `textOnDark` = chữ chính trên nền màn (nâu đậm); `surface` = thẻ. Chữ đè lên ảnh: `brand.onOverlay`.

## Nút / thẻ (`theme/controls.ts`)
- Nền kem, viền mực `brand.ink` + bóng cứng lệch. `primaryPill` nút chính, `glassPill` nút phụ, `selectedPill` đang chọn,
  `stickerSquare` nút chỉ có icon (ô vuông 44, không dùng nút tròn), `surfaceCard` thẻ. Nút mới KHÔNG tự đặt nền / viền / bóng.
- Tiêu đề: `FontFamily.display` (Baloo 2); có `lineHeight` thì PHẢI dùng `displayLineHeight(fontSize)`, nếu không iOS cắt mất dấu.
- Spacing / radius / cỡ chữ lấy từ `design/tokens.ts`. Nút hành động chính đặt ở đáy màn, ngoài `ScrollView`.

## Thành phần dùng chung
- Nền màn: `<ScreenBackground />` là phần tử đầu. Tiêu đề màn: `ProfileHeader`. Dòng cài đặt: `SettingsRow`, `SettingsSwitchRow`.
- Bảng trượt: `BottomSheet`; chọn một giá trị: `WheelPickerSheet`; danh sách hành động: `ActionSheet`.
- Popup giữa màn: `Popup` + `PopupActions` — không tự dựng `<Modal>`. Ô nhập trong popup: `PillTextField`.
- Hỏi trước thao tác phá huỷ: `confirmDestructive(...)`, không `Alert.alert`.
- Trạng thái trống: `ChickScene` (hình tạm của dự án gốc).

## Safe area
- Nội dung không nằm trong vùng `insets.top`; panel có nền riêng thì nền tràn lên mép trên. Dùng `useTopInset()` / `topSpacing(...)`, không ghi số cứng.
- Màn có thanh tab nổi chừa `tabBarTotalHeight(insets.bottom)` cuối nội dung cuộn. `<Modal>` phải tự cộng insets.
