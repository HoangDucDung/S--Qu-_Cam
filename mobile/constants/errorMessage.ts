/**
 * Thông báo lỗi từ backend — mirror từ C# ErrorMessage constants.
 * Nhóm theo domain, khớp key 1-1 với ErrorCode.
 */

import { t } from '@/lib/i18n';

/** Bản gốc tiếng Việt — đọc qua `ErrorMessage` (tự dịch theo ngôn ngữ hiện tại) */
export const ErrorMessageVi = {
  // General (100s)
  configSectionNotFound: 'Không tìm thấy phần cấu hình.',
  contentIsEmpty: 'Nội dung rỗng.',

  // Auth (1000–1999)
  auth: {
    invalidCredentials: 'Thông tin đăng nhập không chính xác.',
    emailNotConfirmed: 'Email chưa được xác thực.',
    invalidToken: 'Mã xác thực không hợp lệ hoặc đã hết hạn.',
    accountNotFound: 'Tài khoản không tồn tại.',
    unauthorized: 'Chưa đăng nhập hoặc Token không hợp lệ.',
    forbidden: 'Không có quyền truy cập.',
    accountAlreadyExists: 'Email này đã được sử dụng. Hãy đăng nhập hoặc dùng email khác.',
    registrationFailed: 'Đăng ký tài khoản thất bại.',
    createTokenFailer: 'Tạo token thất bại.',
    passwordFailer: 'Mật khẩu không hợp lệ.',
    invalidPassword: 'Mật khẩu phải tối thiểu 6 ký tự, gồm chữ hoa, chữ thường và số.',
    refreshTokenExpired: 'Refresh token đã hết hạn.',
    refreshTokenRevoked: 'Refresh token không hợp lệ hoặc đã bị thu hồi.',
    refreshTokenReuseDetected: 'Phát hiện tái sử dụng token. Toàn bộ phiên đăng nhập đã bị thu hồi.',
    refreshTokenUserMismatch: 'Thông tin xác thực không khớp.',
    userNameAlreadyExists: 'Tên người dùng đã được sử dụng.',
    invalidUserName: 'Tên người dùng chỉ gồm 3–30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.',
    currentPasswordIncorrect: 'Mật khẩu hiện tại không đúng.',
    invalidPhoneNumber: 'Số điện thoại không hợp lệ (VD: 0912345678).',
    phoneNumberAlreadyExists: 'Số điện thoại đã được tài khoản khác sử dụng.',
    emailSendFailed: 'Không gửi được mã xác thực tới email của bạn. Vui lòng thử lại sau.',
    passwordResetCodeInvalid: 'Mã xác nhận không đúng hoặc đã hết hạn.',
    passwordResetTooManyAttempts: 'Bạn đã nhập sai quá nhiều lần. Hãy gửi lại mã mới.',
    accountSuspended: 'Tài khoản đã bị khoá do vi phạm Điều khoản Sổ Quỹ. Liên hệ support@soquy.example nếu cần hỗ trợ.',
    appleSignInFailed: 'Đăng nhập Apple thất bại. Vui lòng thử lại.',
    appleSignInUnavailable: 'Thiết bị này chưa hỗ trợ đăng nhập Apple. Hãy dùng email/mật khẩu hoặc Google.',
  },

  // Đổi mật khẩu (Hồ sơ → Cài đặt — lib/format/changePasswordForm.ts)
  changePassword: {
    currentRequired: 'Vui lòng nhập mật khẩu hiện tại.',
    confirmRequired: 'Vui lòng nhập lại mật khẩu mới.',
    confirmMismatch: 'Mật khẩu nhập lại không khớp.',
    sameAsCurrent: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
    success: 'Đã đổi mật khẩu.',
    successDetail: 'Mật khẩu mới đã có hiệu lực. Lần đăng nhập sau hãy dùng mật khẩu này.',
    setSuccess: 'Đã đặt mật khẩu. Từ giờ bạn có thể đăng nhập bằng email và mật khẩu.',
    googleHint: 'Tài khoản đăng nhập bằng Google chưa có mật khẩu. Đặt mật khẩu để đăng nhập được cả bằng email.',
    rules: 'Ít nhất 6 ký tự, có chữ thường, chữ hoa và số.',
  },

  // Form Đăng ký (kiểm tra trên máy — lib/format/registerForm.ts)
  register: {
    emailRequired: 'Vui lòng nhập email.',
    emailInvalid: 'Email không đúng định dạng.',
    passwordRequired: 'Vui lòng nhập mật khẩu.',
    passwordTooShort: 'Mật khẩu phải dài ít nhất 6 ký tự.',
    passwordNeedsLower: 'Mật khẩu phải có ít nhất 1 chữ thường (a-z).',
    passwordNeedsUpper: 'Mật khẩu phải có ít nhất 1 chữ hoa (A-Z).',
    passwordNeedsDigit: 'Mật khẩu phải có ít nhất 1 chữ số (0-9).',
    fullNameTooLong: 'Họ và tên tối đa 50 ký tự.',
  },

  // Business (3000–3999)
  business: {
    notFoundExternal: 'Không tìm thấy từ dịch vụ ngoài.',
    imageInvalidFormat: 'Không đọc được ảnh này. Hãy chọn ảnh khác (JPEG, PNG, WebP, HEIC…).',
    imageTooLarge: 'Mỗi ảnh tối đa 5 MB.',
    imageEmpty: 'Chưa chọn ảnh nào để tải lên.',
    legalVersionOutdated: 'Điều khoản đã được cập nhật, vui lòng xem và đồng ý bản mới.',
  },

  // Lỗi hệ thống chung (không gắn với mã nghiệp vụ)
  system: {
    unknown: 'Đã có lỗi xảy ra.',
    network: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.',
    server: 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.',
    featureComingSoon: 'Tính năng sắp ra mắt.',
    /** Mã 106 — body không đọc được; 107–111 thiếu câu từ máy chủ */
    invalidRequest: 'Dữ liệu gửi lên không hợp lệ.',
    logoutConfirm: 'Bạn có chắc muốn đăng xuất khỏi tài khoản này?',
  },

  // Lời chào trong bong bóng thoại của hình minh hoạ
  chick: {
    loginHello: 'Chào bạn!',
    registerHello: 'Làm quen nha!',
  },

  // Rời biểu mẫu khi chưa lưu (hooks/useConfirmDiscard.ts)
  discard: {
    title: 'Bỏ thay đổi?',
    message: 'Những gì bạn vừa nhập sẽ không được lưu.',
  },

  // Thông báo giao diện màn Hồ sơ
  profile: {
    loadFailed: 'Không tải được hồ sơ.',
    firstNameRequired: 'Vui lòng nhập tên.',
    fullNameRequired: 'Vui lòng nhập họ và tên.',
    nameTooLong: 'Tối đa 50 ký tự.',
    phoneInvalid: 'Số điện thoại không hợp lệ (VD: 0912345678).',
    avatarPermissionDenied: 'Cần quyền truy cập thư viện ảnh để đổi ảnh đại diện.',
    avatarUploadFailed: 'Tải ảnh lên thất bại, vui lòng thử lại.',
    logoutConfirm: 'Bạn có chắc muốn đăng xuất khỏi tài khoản này?',
    deleteAccountConfirm:
      'Tài khoản cùng toàn bộ dữ liệu sẽ bị xoá vĩnh viễn, không khôi phục được. Bạn có chắc muốn xoá?',
    accountDeleted: 'Đã xoá tài khoản.',
    revokeAppleManually:
      'Để ngừng đăng nhập bằng Apple, vào account.apple.com → Đăng nhập và bảo mật → Đăng nhập bằng Apple → Sổ Quỹ → Ngừng sử dụng Đăng nhập bằng Apple.',
  },

  // Văn bản pháp lý mở trong bảng trượt
  legal: {
    loadFailed: 'Không tải được văn bản. Vui lòng kiểm tra mạng rồi thử lại.',
  },

} as const;

/** Bọc đối tượng để MỖI LẦN ĐỌC chuỗi lá sẽ dịch theo ngôn ngữ hiện tại (khoá = chuỗi tiếng Việt, lib/i18n) */
function translated<T extends object>(source: T): T {
  return new Proxy(source, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver) as unknown;
      if (typeof value === 'string') return t(value);
      if (value && typeof value === 'object') return translated(value);
      return value;
    },
  });
}

/**
 * Chuỗi người dùng thấy — đọc lúc render / xử lý (KHÔNG lưu vào hằng cấp module, sẽ bị giữ ngôn ngữ lúc nạp).
 * Kiểu giữ nguyên chuỗi tiếng Việt để tra cứu; giá trị thực tế theo ngôn ngữ đang chọn.
 */
export const ErrorMessage = translated(ErrorMessageVi);

/** Thay `{key}` trong thông báo bằng giá trị tương ứng */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}
