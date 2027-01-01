/**
 * Độ dài tối đa các trường tài khoản / người dùng — KHỚP backend
 * `Core/Project.SoQuy.Domain.Share/Constants/Auths/UserFieldConstants.cs` (API kiểm tra bằng attribute DTO, sai → 400).
 * Đổi số ở đây → đổi cả hằng backend (và ngược lại).
 */

/** Email — cột AspNetUsers.Email varchar(256) */
export const EMAIL_MAX_LENGTH = 256;

/** Ô đăng nhập nhận email hoặc tên người dùng */
export const LOGIN_IDENTIFIER_MAX_LENGTH = EMAIL_MAX_LENGTH;

/** Họ và tên (đăng ký + sửa hồ sơ) */
export const FULL_NAME_MAX_LENGTH = 50;

/** Số điện thoại hồ sơ, trước chuẩn hoá (còn khoảng trắng / dấu) */
export const PROFILE_PHONE_MAX_LENGTH = 20;

/** Mật khẩu: tối thiểu 6 (kèm chữ thường, hoa, số), tối đa 128 */
export const PASSWORD_MIN_LENGTH = 6;
export const PASSWORD_MAX_LENGTH = 128;
