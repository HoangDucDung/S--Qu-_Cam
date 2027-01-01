---
paths:
  - "app/**"
  - "components/**"
  - "theme/**"
  - "design/**"
---

# Giao diện

## Màu
- App chỉ có MỘT giao diện: nền trắng, màu nhấn cam (`useTheme` luôn trả `light`). `darkColors` còn giữ cùng cấu trúc — thêm màu thì thêm ở CẢ HAI bảng (`design/palettes.ts`).
- Style: `const useStyles = makeStyles((c) => ({ … c.brand.surface … }))`; màu trong JSX: `const { colors } = useTheme()`. Không import `Colors` trong component.
- `textOnDark` = chữ chính trên nền màn (màu mực); `surface` = thẻ. Chữ đè lên ảnh: `brand.onOverlay`.

- `brand.primary` (cam) CHỈ làm nền (nút chính, đầu màn), chữ trên nó là `brand.onPrimary` (mực). Chữ / icon cam trên nền sáng dùng `brand.link`
  — cam trên trắng không đủ tương phản. Đường kẻ nhạt: `brand.line`; viền ô nhập, nút phụ: `brand.border`.
- Màn chính: đầu màn nền cam, thân trắng bo `Radius.sheet` đè lên 30.

## Nút / thẻ (`theme/controls.ts`)
- Mặt phẳng, không viền đậm, không bóng (bóng mềm `stickerShadow` chỉ cho thứ nổi đè lên nội dung). `primaryPill` nút chính, `glassPill` nút phụ,
  `selectedPill` đang chọn, `stickerSquare` nút tròn chỉ có icon, `surfaceCard` thẻ. Nút mới KHÔNG tự đặt nền / viền / bóng.
- Component `Button`: `primary` cam, `dark` mực, `outline` viền, `ghost` chỉ chữ; `isLoading` + `loadingTitle` khi đang gửi.
- Chữ thường: Be Vietnam Pro (`BeVietnamPro_400Regular` … `_700Bold`). Tiêu đề: `FontFamily.display` (Unbounded); có `lineHeight` thì PHẢI dùng `displayLineHeight(fontSize)`, nếu không iOS cắt mất dấu.
- Spacing / radius / cỡ chữ lấy từ `design/tokens.ts`. Nút hành động chính đặt ở đáy màn, ngoài `ScrollView`.

## Thành phần dùng chung
- Nền màn: `<ScreenBackground />` là phần tử đầu. Tiêu đề màn: `ProfileHeader`. Dòng cài đặt: `SettingsRow`, `SettingsSwitchRow`.
- Bảng trượt: `BottomSheet`; chọn một giá trị: `WheelPickerSheet`; danh sách hành động: `ActionSheet`.
- Popup giữa màn: `Popup` + `PopupActions` — không tự dựng `<Modal>`. Ô nhập trong popup: `PillTextField`.
- Hỏi lại trước khi làm: `confirmDestructive(...)` (bảng trượt), không `Alert.alert`. Nút đỏ mặc định; việc không mất dữ liệu (Đăng xuất) → `tone: 'neutral'`.
- Lỗi trong màn: `ErrorBanner`. Hình minh hoạ: `FundTypeArt` (loại quỹ; ảnh hoặc hình: `FundPicture`), `FundCardsArt`, `CoinsArt`, `Illustration`. Mục chưa làm: `showComingSoon(tên)`.

## Safe area
- Nội dung không nằm trong vùng `insets.top`; panel có nền riêng thì nền tràn lên mép trên. Dùng `useTopInset()` / `topSpacing(...)`, không ghi số cứng.
- Màn có thanh tab nổi chừa `tabBarTotalHeight(insets.bottom)` cuối nội dung cuộn. `<Modal>` phải tự cộng insets.
