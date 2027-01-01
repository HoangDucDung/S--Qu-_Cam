/**
 * Độ dài tối đa các trường tài khoản / người dùng — KHỚP backend
 * `Core/Project.SoQuy.Domain.Share/Constants/Auths/UserFieldConstants.cs` (API kiểm tra bằng attribute DTO, sai → 400).
 * Đổi số ở đây → đổi cả hằng backend (và ngược lại).
 */

/** Họ và tên (tạo tài khoản + sửa hồ sơ) */
export const FULL_NAME_MAX_LENGTH = 50;

/** Tên Apple gửi kèm `login/apple` — dài hơn thì máy chủ trả 400 / 108; tên hiển thị do máy chủ tự rút còn 50 */
export const APPLE_FULL_NAME_MAX_LENGTH = 200;

/** Số điện thoại hồ sơ, trước chuẩn hoá (còn khoảng trắng / dấu) */
export const PROFILE_PHONE_MAX_LENGTH = 20;

/** Quỹ — khớp `CreateFundDto` / `UpdateFundDto` */
export const FUND_NAME_MAX_LENGTH = 60;
export const FUND_CUSTOM_TYPE_MAX_LENGTH = 30;
export const FUND_DESCRIPTION_MAX_LENGTH = 300;
