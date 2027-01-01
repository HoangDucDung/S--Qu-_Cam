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
    invalidCredentials: 1000,
    emailNotConfirmed: 1001,
    invalidToken: 1002,
    accountNotFound: 1003,
    unauthorized: 1004,
    forbidden: 1005,
    accountAlreadyExists: 1006,
    registrationFailed: 1007,
    createTokenFailer: 1008,
    passwordFailer: 1009,
    invalidPassword: 1010,
    refreshTokenExpired: 1011,
    refreshTokenRevoked: 1012,
    refreshTokenReuseDetected: 1013,
    refreshTokenUserMismatch: 1014,
    userNameAlreadyExists: 1016,
    invalidUserName: 1017,
    currentPasswordIncorrect: 1018,
    invalidPhoneNumber: 1019,
    phoneNumberAlreadyExists: 1020,
    emailSendFailed: 1021,
    passwordResetCodeInvalid: 1022,
    passwordResetTooManyAttempts: 1023,
    accountSuspended: 1024,
  },

  // Business (3000–3999)
  business: {
    notFoundExternal: 3000,
    imageInvalidFormat: 3006,
    imageTooLarge: 3007,
    imageEmpty: 3011,
    // Văn bản pháp lý: đồng ý phiên bản đã cũ — HTTP 409
    legalVersionOutdated: 3131,
  },
} as const;

export type ErrorCodeAuth = (typeof ErrorCode.auth)[keyof typeof ErrorCode.auth];
export type ErrorCodeBusiness = (typeof ErrorCode.business)[keyof typeof ErrorCode.business];
