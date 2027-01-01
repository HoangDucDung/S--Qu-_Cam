/**
 * Độ dài tối đa các trường tài khoản / người dùng — KHỚP backend
 * `Core/Project.SoQuy.Domain.Share/Constants/Auths/UserFieldConstants.cs` (API kiểm tra bằng attribute DTO, sai → 400).
 * Đổi số ở đây → đổi cả hằng backend (và ngược lại).
 */

/** Họ và tên (tạo tài khoản + sửa hồ sơ) */
export const FULL_NAME_MAX_LENGTH = 50;

/** Số điện thoại hồ sơ, trước chuẩn hoá (còn khoảng trắng / dấu) */
export const PROFILE_PHONE_MAX_LENGTH = 20;
