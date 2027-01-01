/**
 * Unit Test: resolveErrorMessage()
 *
 * Pure function — không cần render, không cần wrapper.
 * Arrange — Act — Assert pattern.
 */
import { resolveErrorMessage } from '@/lib/errors/resolveErrorMessage';
import { ApiError } from '@/types/ApiError';
import { ErrorCode } from '@/constants/errorCode';
import { ErrorMessage } from '@/constants/errorMessage';

// resolveErrorMessage imports React Native modules indirectly via useAuth.ts top-level imports.
// Mock the side-effect modules so Jest does not fail on native module resolution.
jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
  ToastAndroid: { show: jest.fn(), LONG: 0, SHORT: 0 },
  Alert: { alert: jest.fn() },
}));

jest.mock('expo-router', () => ({
  router: { replace: jest.fn(), push: jest.fn() },
}));

jest.mock('@/lib/apiClient', () => ({
  authApi: { post: jest.fn(), get: jest.fn() },
  businessApi: { post: jest.fn(), get: jest.fn() },
  registerForceLogoutHandler: jest.fn(),
}));

jest.mock('@/lib/api/auths/auth', () => ({
  login: jest.fn(),
  register: jest.fn(),
  loginWithGoogle: jest.fn(),
  verifyEmail: jest.fn(),
  resendVerificationEmail: jest.fn(),
  logout: jest.fn(),
}));

jest.mock('@/lib/api/business/business', () => ({
  fetchMyProfile: jest.fn(),
}));

jest.mock('@/store/auths/authStore', () => ({
  useAuthStore: () => ({ setAuth: jest.fn(), logout: jest.fn() }),
}));

// ─── Helper ────────────────────────────────────────────────────────────────
/**
 * Build an ApiError with errorCode 0 (no specific code) and a given httpStatus,
 * unless overridden.
 */
function makeApiError(httpStatus: number, errorCode: number, message = ''): ApiError {
  return new ApiError(httpStatus, errorCode, message);
}

// ─── Test Suite ─────────────────────────────────────────────────────────────
describe('resolveErrorMessage()', () => {
  // ── Auth ErrorCode 1000–1013 ──────────────────────────────────────────────
  describe('Auth ErrorCode constants (1000–1013)', () => {
    it('errorCode 1000 (invalidCredentials) → ErrorMessage.auth.invalidCredentials', () => {
      // Arrange
      const error = makeApiError(422, ErrorCode.auth.invalidCredentials);
      // Act
      const result = resolveErrorMessage(error);
      // Assert
      expect(result).toBe(ErrorMessage.auth.invalidCredentials);
    });

    it('errorCode 1001 (emailNotConfirmed) → ErrorMessage.auth.emailNotConfirmed', () => {
      const error = makeApiError(422, ErrorCode.auth.emailNotConfirmed);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.emailNotConfirmed);
    });

    it('errorCode 1002 (invalidToken) → ErrorMessage.auth.invalidToken', () => {
      const error = makeApiError(422, ErrorCode.auth.invalidToken);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.invalidToken);
    });

    it('errorCode 1003 (accountNotFound) → ErrorMessage.auth.accountNotFound', () => {
      const error = makeApiError(422, ErrorCode.auth.accountNotFound);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.accountNotFound);
    });

    it('errorCode 1004 (unauthorized) → ErrorMessage.auth.unauthorized', () => {
      const error = makeApiError(422, ErrorCode.auth.unauthorized);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.unauthorized);
    });

    it('errorCode 1005 (forbidden) → ErrorMessage.auth.forbidden', () => {
      const error = makeApiError(422, ErrorCode.auth.forbidden);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.forbidden);
    });

    it('errorCode 1006 (accountAlreadyExists) → ErrorMessage.auth.accountAlreadyExists', () => {
      const error = makeApiError(422, ErrorCode.auth.accountAlreadyExists);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.accountAlreadyExists);
    });

    it('errorCode 1007 (registrationFailed) → ErrorMessage.auth.registrationFailed', () => {
      const error = makeApiError(422, ErrorCode.auth.registrationFailed);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.registrationFailed);
    });

    it('errorCode 1008 (createTokenFailer) → ErrorMessage.auth.createTokenFailer', () => {
      const error = makeApiError(422, ErrorCode.auth.createTokenFailer);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.createTokenFailer);
    });

    it('errorCode 1011 (refreshTokenExpired) → ErrorMessage.auth.refreshTokenExpired', () => {
      const error = makeApiError(422, ErrorCode.auth.refreshTokenExpired);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.refreshTokenExpired);
    });

    it('errorCode 1012 (refreshTokenRevoked) → ErrorMessage.auth.refreshTokenRevoked', () => {
      const error = makeApiError(422, ErrorCode.auth.refreshTokenRevoked);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.refreshTokenRevoked);
    });

    it('errorCode 1013 (refreshTokenReuseDetected) → ErrorMessage.auth.refreshTokenReuseDetected', () => {
      const error = makeApiError(422, ErrorCode.auth.refreshTokenReuseDetected);
      expect(resolveErrorMessage(error)).toBe(ErrorMessage.auth.refreshTokenReuseDetected);
    });
  });

  // ── Google Login — ErrorCode 1002 & 1007 (Spec 5.3 Google) ──────────────
  // Spec mục 5.3 liệt kê 1002 và 1007 riêng trong ngữ cảnh Google Login.
  // resolveErrorMessage() là hàm chung — map đúng bất kể flow nào gọi nó.
  describe('Google Login — ErrorCode 1002 & 1007 (Spec 5.3)', () => {
    it('errorCode 1002 (invalidToken — Google idToken hết hạn) → "Mã xác thực không hợp lệ hoặc đã hết hạn."', () => {
      // Arrange — mô phỏng backend trả 1002 sau khi Google idToken hết hạn
      const error = makeApiError(422, ErrorCode.auth.invalidToken);

      // Act
      const result = resolveErrorMessage(error);

      // Assert — khớp Spec 5.3: "Mã xác thực không hợp lệ hoặc đã hết hạn."
      expect(result).toBe('Mã xác thực không hợp lệ hoặc đã hết hạn.');
      expect(result).toBe(ErrorMessage.auth.invalidToken);
    });

    it('errorCode 1002 khớp chính xác giá trị số 1002', () => {
      // Arrange — dùng literal 1002 để pin giá trị ErrorCode không đổi
      const error = makeApiError(422, 1002);

      // Act
      const result = resolveErrorMessage(error);

      // Assert
      expect(result).toBe('Mã xác thực không hợp lệ hoặc đã hết hạn.');
    });

    it('errorCode 1007 (registrationFailed — Google auto-register thất bại) → "Đăng ký tài khoản thất bại."', () => {
      // Arrange — mô phỏng backend trả 1007 khi tự tạo tài khoản từ Google thất bại
      const error = makeApiError(422, ErrorCode.auth.registrationFailed);

      // Act
      const result = resolveErrorMessage(error);

      // Assert — khớp Spec 5.3: "Đăng ký tài khoản thất bại."
      expect(result).toBe('Đăng ký tài khoản thất bại.');
      expect(result).toBe(ErrorMessage.auth.registrationFailed);
    });

    it('errorCode 1007 khớp chính xác giá trị số 1007', () => {
      // Arrange — dùng literal 1007 để pin giá trị ErrorCode không đổi
      const error = makeApiError(422, 1007);

      // Act
      const result = resolveErrorMessage(error);

      // Assert
      expect(result).toBe('Đăng ký tài khoản thất bại.');
    });

    it('1002 và 1007 trả về message khác nhau (không bị nhầm lẫn)', () => {
      // Arrange
      const error1002 = makeApiError(422, ErrorCode.auth.invalidToken);
      const error1007 = makeApiError(422, ErrorCode.auth.registrationFailed);

      // Act
      const msg1002 = resolveErrorMessage(error1002);
      const msg1007 = resolveErrorMessage(error1007);

      // Assert
      expect(msg1002).not.toBe(msg1007);
      expect(msg1002).toBe('Mã xác thực không hợp lệ hoặc đã hết hạn.');
      expect(msg1007).toBe('Đăng ký tài khoản thất bại.');
    });
  });

  // ── General ErrorCode ─────────────────────────────────────────────────────
  describe('General ErrorCode constants', () => {
    it('errorCode 101 (contentIsEmpty) → ErrorMessage.contentIsEmpty', () => {
      // Arrange
      const error = makeApiError(422, ErrorCode.contentIsEmpty);
      // Act
      const result = resolveErrorMessage(error);
      // Assert
      expect(result).toBe(ErrorMessage.contentIsEmpty);
    });
  });

  // ── Network / Server errors ───────────────────────────────────────────────
  describe('Network and server errors (httpStatus-based)', () => {
    it('httpStatus = 0 → "Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng."', () => {
      // Arrange
      const error = makeApiError(0, 0);
      // Act
      const result = resolveErrorMessage(error);
      // Assert
      expect(result).toBe('Không thể kết nối đến máy chủ. Vui lòng kiểm tra mạng.');
    });

    it('httpStatus = 500 → "Máy chủ đang gặp sự cố. Vui lòng thử lại sau."', () => {
      const error = makeApiError(500, 0);
      expect(resolveErrorMessage(error)).toBe('Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');
    });

    it('httpStatus = 503 → "Máy chủ đang gặp sự cố. Vui lòng thử lại sau."', () => {
      const error = makeApiError(503, 0);
      expect(resolveErrorMessage(error)).toBe('Máy chủ đang gặp sự cố. Vui lòng thử lại sau.');
    });
  });

  // ── Fallback — unknown errorCode ──────────────────────────────────────────
  describe('Fallback — unknown errorCode', () => {
    it('unknown errorCode 9999 with error.message "backend msg" → "backend msg"', () => {
      // Arrange
      const error = makeApiError(422, 9999, 'backend msg');
      // Act
      const result = resolveErrorMessage(error);
      // Assert
      expect(result).toBe('backend msg');
    });

    it('unknown errorCode 9999 with empty error.message → "Đã có lỗi xảy ra."', () => {
      // Arrange
      const error = makeApiError(422, 9999, '');
      // Act
      const result = resolveErrorMessage(error);
      // Assert
      expect(result).toBe('Đã có lỗi xảy ra.');
    });
  });

  // ── Non-ApiError inputs ───────────────────────────────────────────────────
  describe('Non-ApiError inputs (edge cases)', () => {
    it('plain Error object → "Đã có lỗi xảy ra."', () => {
      // Arrange
      const error = new Error('plain error');
      // Act
      const result = resolveErrorMessage(error);
      // Assert
      expect(result).toBe('Đã có lỗi xảy ra.');
    });

    it('null → "Đã có lỗi xảy ra."', () => {
      // Arrange + Act
      const result = resolveErrorMessage(null);
      // Assert
      expect(result).toBe('Đã có lỗi xảy ra.');
    });
  });
});
