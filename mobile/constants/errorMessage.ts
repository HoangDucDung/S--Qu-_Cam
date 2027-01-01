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
    invalidToken: 'Mã xác thực không hợp lệ hoặc đã hết hạn.',
    accountNotFound: 'Tài khoản không tồn tại.',
    unauthorized: 'Chưa đăng nhập hoặc Token không hợp lệ.',
    forbidden: 'Không có quyền truy cập.',
    registrationFailed: 'Đăng ký tài khoản thất bại.',
    refreshTokenExpired: 'Refresh token đã hết hạn.',
    refreshTokenRevoked: 'Refresh token không hợp lệ hoặc đã bị thu hồi.',
    refreshTokenReuseDetected: 'Phát hiện tái sử dụng token. Toàn bộ phiên đăng nhập đã bị thu hồi.',
    refreshTokenUserMismatch: 'Thông tin xác thực không khớp.',
    refreshTokenAccessTokenMismatch: 'Thông tin xác thực không khớp.',
    invalidPhoneNumber: 'Số điện thoại không hợp lệ (VD: 0912345678).',
    phoneNumberAlreadyExists: 'Số điện thoại đã được tài khoản khác sử dụng.',
    emailSendFailed: 'Không gửi được mã xác thực tới email của bạn. Vui lòng thử lại sau.',
    accountSuspended: 'Tài khoản đã bị khoá do vi phạm Điều khoản Sổ Quỹ. Liên hệ support@soquy.example nếu cần hỗ trợ.',
    externalProviderUnavailable: 'Dịch vụ đăng nhập đang gặp sự cố. Hãy thử lại sau ít phút.',
  },

  // Đăng nhập bằng Google / Apple — `{provider}` là "Google" hoặc "Apple" (lib/errors/resolveSignInError.ts)
  signIn: {
    titleFailed: 'Chưa đăng nhập được',
    network: 'Kiểm tra mạng rồi thử lại.',
    providerUnavailable: '{provider} đang gặp sự cố. Hãy thử lại sau ít phút.',
    invalidToken: 'Không xác nhận được tài khoản {provider}. Hãy thử lại.',
    failed: 'Không đăng nhập được bằng {provider}. Hãy thử lại.',
    expoGo: 'Expo Go không đăng nhập được bằng {provider}. Hãy mở bằng bản development build.',
    missingModule: 'Máy hoặc bản cài này chưa hỗ trợ đăng nhập bằng {provider}.',
    notConfigured: 'Đăng nhập bằng {provider} chưa được cấu hình ở bản này.',
    playServices: 'Máy này thiếu Google Play Services nên chưa đăng nhập bằng {provider} được.',
    appleRetry: 'Lần đăng nhập Apple này không còn dùng được. Hãy thử lại.',
  },

  // Business (3000–3999)
  business: {
    notFoundExternal: 'Không tìm thấy từ dịch vụ ngoài.',
    imageInvalidFormat: 'Không đọc được ảnh này. Hãy chọn ảnh khác (JPEG, PNG, WebP, HEIC…).',
    imageTooLarge: 'Mỗi ảnh tối đa 5 MB.',
    imageEmpty: 'Chưa chọn ảnh nào để tải lên.',
    legalVersionOutdated: 'Điều khoản đã được cập nhật, vui lòng xem và đồng ý bản mới.',
    fundNotFound: 'Không tìm thấy quỹ. Quỹ có thể đã bị xóa hoặc bạn không còn trong quỹ.',
    fundOwnerRequired: 'Chỉ chủ quỹ sửa hoặc xóa được quỹ này.',
    fundTypeLocked: 'Quỹ đã có giao dịch nên không đổi được loại quỹ.',
    fundHasTransactions: 'Quỹ đã có giao dịch. Khoản chờ duyệt, bị từ chối hoặc đã hủy vẫn được tính.',
    fundHasOtherMembers: 'Đã có người khác tham gia quỹ.',
    fundCreateConflict: 'Lần tạo này không dùng được nữa. Hãy bấm Thử lại.',
  },

  // Màn hình quỹ
  fund: {
    nameRequired: 'Bạn chưa nhập tên quỹ',
    listFailed: 'Không tải được danh sách quỹ.',
    createFailed: 'Chưa tạo được quỹ',
    saveFailed: 'Chưa lưu được thay đổi',
    createdWithoutImage: 'Quỹ đã tạo nhưng chưa tải được ảnh. Hãy thêm lại ảnh ở phần sửa quỹ.',
    savedWithoutImage: 'Đã lưu thông tin nhưng chưa lưu được ảnh',
    imagePermissionDenied: 'Cần quyền truy cập thư viện ảnh để thêm ảnh quỹ.',
    imageUnreadable: 'Không đọc được ảnh này. Hãy chọn ảnh JPG, PNG hoặc WebP khác.',
    imageTooLarge: 'Ảnh vượt mức 10 MB. Hãy chọn ảnh nhẹ hơn.',
  },

  // Lỗi hệ thống chung (không gắn với mã nghiệp vụ)
  system: {
    unknown: 'Đã có lỗi xảy ra.',
    network: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.',
    server: 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.',
    /** Mã 106 — body không đọc được; 107–111 thiếu câu từ máy chủ */
    invalidRequest: 'Dữ liệu gửi lên không hợp lệ.',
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
    logoutTitle: 'Đăng xuất khỏi máy này?',
    logoutConfirm: 'Các quỹ của bạn vẫn còn nguyên. Những máy khác không bị đăng xuất.',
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
