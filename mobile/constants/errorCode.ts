/**
 * Mã lỗi từ SoQuy Backend — mirror từ C# ErrorCode constants.
 * Nhóm theo domain để dễ tra cứu và autocomplete.
 */

export const ErrorCode = {
  // General (100s)
  configSectionNotFound: 100,
  contentIsEmpty: 101,

  // Kiểm tra dữ liệu đầu vào (attribute trên DTO, HTTP 400) — mirror ErrorCodeValidation.cs.
  // 107–111: máy chủ gửi kèm câu cụ thể theo trường ("Email tối đa 256 ký tự.") → hiển thị nguyên câu đó.
  validation: {
    invalidRequest: 106,
    fieldRequired: 107,
    fieldTooLong: 108,
    fieldTooShort: 109,
    fieldInvalidFormat: 110,
    fieldOutOfRange: 111,
  },

  // Auth (1000–1999)
  auth: {
    invalidToken: 1002,
    accountNotFound: 1003,
    unauthorized: 1004,
    forbidden: 1005,
    registrationFailed: 1007,
    refreshTokenExpired: 1011,
    refreshTokenRevoked: 1012,
    refreshTokenReuseDetected: 1013,
    refreshTokenUserMismatch: 1014,
    refreshTokenAccessTokenMismatch: 1015,
    invalidPhoneNumber: 1019,
    phoneNumberAlreadyExists: 1020,
    emailSendFailed: 1021,
    accountSuspended: 1024,
    /** Google / Apple đang lỗi hoặc không gọi được — HTTP 503 */
    externalProviderUnavailable: 1025,
  },

  // Business (3000–3999)
  business: {
    notFoundExternal: 3000,
    imageInvalidFormat: 3006,
    imageTooLarge: 3007,
    imageEmpty: 3011,
    // Văn bản pháp lý: đồng ý phiên bản đã cũ — HTTP 409
    legalVersionOutdated: 3131,
    // Quỹ
    fundNotFound: 3132,
    fundOwnerRequired: 3133,
    fundTypeLocked: 3134,
    fundHasTransactions: 3135,
    fundHasOtherMembers: 3136,
    /** `requestId` đã dùng cho quỹ không còn hoặc của người khác — sinh mã mới */
    fundCreateConflict: 3137,
  },
} as const;

export type ErrorCodeAuth = (typeof ErrorCode.auth)[keyof typeof ErrorCode.auth];
export type ErrorCodeBusiness = (typeof ErrorCode.business)[keyof typeof ErrorCode.business];
