/**
 * Screen Test: LoginScreen (app/auth/login.tsx)
 *
 * Kiểm thử hành vi người dùng quan sát được — không test implementation detail.
 * Covers: AC1, AC3, AC4, AC5, AC9, AC10, AC13 và API error banner.
 *
 * Arrange — Act — Assert pattern.
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';

// ─── Infrastructure mocks (khai báo trước import screen) ────────────────────

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// expo-linear-gradient — không cần render thật
jest.mock('expo-linear-gradient', () => {
  const { View } = require('react-native');
  return {
    LinearGradient: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
  };
});

// react-native-safe-area-context
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    // Không có provider → useTopInset() đọc null → 0
    SafeAreaInsetsContext: require('react').createContext(null),
    SafeAreaView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

// expo-router — dùng jest.fn() trong factory để tránh TDZ/hoisting issue
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));
let mockParams: { email?: string } = {};

// GoogleLoginButton — mock nguyên khối, kiểm thử riêng
jest.mock('@/components/auths/GoogleLoginButton', () => {
  const { Pressable, Text } = require('react-native');
  return {
    GoogleLoginButton: ({ disabled }: { disabled?: boolean }) => (
      <Pressable
        disabled={disabled}
        testID="google-login-button"
        accessibilityLabel="Tiếp tục với Google"
      >
        <Text>Tiếp tục với Google</Text>
      </Pressable>
    ),
  };
});

// ErrorBanner — mock hiển thị message khi có
jest.mock('@/components/ui/ErrorBanner', () => {
  const { Text } = require('react-native');
  return {
    ErrorBanner: ({ message }: { message: string }) =>
      message ? <Text testID="error-banner">{message}</Text> : null,
  };
});

// useAuth — mock service layer
jest.mock('@/hooks/auths/useAuth', () => ({
  useAuth: jest.fn(),
}));

// design/tokens — giá trị flat cho StyleSheet.create
// design/tokens: dùng token THẬT — mock cứng từng bị lệch khi token thêm khoá mới


// ─── Import AFTER mocks ──────────────────────────────────────────────────────
import LoginScreen from '@/app/auth/login';
import { useAuth } from '@/hooks/auths/useAuth';
import { router } from 'expo-router';

// ─── Default useAuth mock state ───────────────────────────────────────────────
const mockLogin = jest.fn();
const mockSetErrorMessage = jest.fn();

const defaultUseAuthReturn = {
  login: mockLogin,
  isLoading: false,
  isGoogleLoading: false,
  errorMessage: null,
  setErrorMessage: mockSetErrorMessage,
};

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  (useAuth as jest.Mock).mockReturnValue(defaultUseAuthReturn);
});

// ─── Helpers ─────────────────────────────────────────────────────────────────
function renderLoginScreen() {
  return render(<LoginScreen />);
}

function getIdentifierInput() {
  return screen.getByPlaceholderText('Email hoặc tên người dùng');
}

function getPasswordInput() {
  return screen.getByPlaceholderText('Mật khẩu');
}

function getLoginButton() {
  return screen.getAllByLabelText('Đăng nhập')[0];
}

function getRegisterButton() {
  return screen.getByLabelText('Đăng ký');
}


/**
 * Helper: kiểm tra một element có bị disabled không.
 * React Native Pressable map disabled=true thành accessibilityState.disabled=true
 * ở host component level, nên cần check cả 2 prop.
 */
function isElementDisabled(element: ReturnType<typeof screen.getByTestId>): boolean {
  return (
    element.props.disabled === true ||
    element.props.accessibilityState?.disabled === true
  );
}

// ─── Test Suite ──────────────────────────────────────────────────────────────

describe('LoginScreen', () => {

  // ── Render cơ bản ──────────────────────────────────────────────────────────
  describe('Default render', () => {
    it('hiển thị tiêu đề "Đăng nhập"', () => {
      renderLoginScreen();
      // Title + nút có cùng text — dùng getAllByText
      const matches = screen.getAllByText('Đăng nhập');
      expect(matches.length).toBeGreaterThanOrEqual(1);
    });

    it('hiển thị input placeholder identifier', () => {
      renderLoginScreen();
      expect(getIdentifierInput()).toBeTruthy();
    });

    it('hiển thị input placeholder "Mật khẩu"', () => {
      renderLoginScreen();
      expect(getPasswordInput()).toBeTruthy();
    });

    it('độ dài tối đa khớp API: email / tên đăng nhập 256, mật khẩu 128', () => {
      renderLoginScreen();
      expect(getIdentifierInput().props.maxLength).toBe(256);
      expect(getPasswordInput().props.maxLength).toBe(128);
    });

    it('hiển thị link "Quên mật khẩu?"', () => {
      renderLoginScreen();
      expect(screen.getByText('Quên mật khẩu?')).toBeTruthy();
    });

    it('hiển thị nút Google', () => {
      renderLoginScreen();
      expect(screen.getByText('Tiếp tục với Google')).toBeTruthy();
    });

  });

  // ── AC1: Happy path email ──────────────────────────────────────────────────
  describe('AC1 — Happy path email login', () => {
    it('gọi login() với đúng email + password khi form hợp lệ', () => {
      // Arrange
      renderLoginScreen();

      // Act
      fireEvent.changeText(getIdentifierInput(), 'user@test.com');
      fireEvent.changeText(getPasswordInput(), 'password123');
      fireEvent.press(getLoginButton());

      // Assert
      expect(mockLogin).toHaveBeenCalledWith({
        email: 'user@test.com',
        password: 'password123',
      });
    });

    it('trim whitespace khỏi identifier trước khi gọi login()', () => {
      renderLoginScreen();

      fireEvent.changeText(getIdentifierInput(), '  user@test.com  ');
      fireEvent.changeText(getPasswordInput(), 'password123');
      fireEvent.press(getLoginButton());

      expect(mockLogin).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'user@test.com' })
      );
    });

    it('login() được gọi khi submit bàn phím (onSubmitEditing) từ field password', () => {
      renderLoginScreen();

      fireEvent.changeText(getIdentifierInput(), 'user@test.com');
      fireEvent.changeText(getPasswordInput(), 'pass123');
      fireEvent(getPasswordInput(), 'submitEditing');

      expect(mockLogin).toHaveBeenCalledTimes(1);
    });
  });

  // ── AC3: Validation — Identifier trống ────────────────────────────────────
  describe('AC3 — Validation: identifier trống', () => {
    it('hiển thị error "Vui lòng nhập email..." khi identifier để trống', () => {
      // Arrange
      renderLoginScreen();

      // Act
      fireEvent.changeText(getPasswordInput(), 'password123');
      fireEvent.press(getLoginButton());

      // Assert
      expect(
        screen.getByText('Vui lòng nhập email hoặc tên người dùng.')
      ).toBeTruthy();
    });

    it('KHÔNG gọi login() khi identifier để trống', () => {
      renderLoginScreen();
      fireEvent.changeText(getPasswordInput(), 'password123');
      fireEvent.press(getLoginButton());

      expect(mockLogin).not.toHaveBeenCalled();
    });

    it('hiển thị error khi identifier chỉ có whitespace', () => {
      renderLoginScreen();

      fireEvent.changeText(getIdentifierInput(), '   ');
      fireEvent.changeText(getPasswordInput(), 'password123');
      fireEvent.press(getLoginButton());

      expect(
        screen.getByText('Vui lòng nhập email hoặc tên người dùng.')
      ).toBeTruthy();
      expect(mockLogin).not.toHaveBeenCalled();
    });

    it('error identifier tự xóa khi user bắt đầu nhập lại', () => {
      // Arrange — trigger error trước
      renderLoginScreen();
      fireEvent.press(getLoginButton());
      expect(
        screen.getByText('Vui lòng nhập email hoặc tên người dùng.')
      ).toBeTruthy();

      // Act
      fireEvent.changeText(getIdentifierInput(), 'a');

      // Assert
      expect(
        screen.queryByText('Vui lòng nhập email hoặc tên người dùng.')
      ).toBeNull();
    });
  });

  // ── AC4: Validation — Password trống ──────────────────────────────────────
  describe('AC4 — Validation: password trống', () => {
    it('hiển thị error "Vui lòng nhập mật khẩu." khi password để trống', () => {
      // Arrange
      renderLoginScreen();

      // Act
      fireEvent.changeText(getIdentifierInput(), 'user@test.com');
      fireEvent.press(getLoginButton());

      // Assert
      expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeTruthy();
    });

    it('KHÔNG gọi login() khi password để trống', () => {
      renderLoginScreen();
      fireEvent.changeText(getIdentifierInput(), 'user@test.com');
      fireEvent.press(getLoginButton());

      expect(mockLogin).not.toHaveBeenCalled();
    });

    it('hiển thị cả 2 error khi cả 2 field đều trống', () => {
      renderLoginScreen();
      fireEvent.press(getLoginButton());

      expect(
        screen.getByText('Vui lòng nhập email hoặc tên người dùng.')
      ).toBeTruthy();
      expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeTruthy();
    });

    it('error password tự xóa khi user bắt đầu nhập lại', () => {
      // Arrange — trigger error
      renderLoginScreen();
      fireEvent.changeText(getIdentifierInput(), 'user@test.com');
      fireEvent.press(getLoginButton());
      expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeTruthy();

      // Act
      fireEvent.changeText(getPasswordInput(), 'x');

      // Assert
      expect(screen.queryByText('Vui lòng nhập mật khẩu.')).toBeNull();
    });
  });

  // ── AC5: Loading state ─────────────────────────────────────────────────────
  describe('AC5 — Loading state', () => {
    it('hiện lớp chờ trong lúc API đăng nhập xử lý và gỡ khi hoàn tất', () => {
      (useAuth as jest.Mock).mockReturnValue({ ...defaultUseAuthReturn, isLoading: true });
      renderLoginScreen();
      expect(screen.getByTestId('login-loading-overlay')).toBeTruthy();
      (useAuth as jest.Mock).mockReturnValue(defaultUseAuthReturn);
      screen.rerender(<LoginScreen />);
      expect(screen.queryByTestId('login-loading-overlay')).toBeNull();
    });

    it('hiển thị text "Đang đăng nhập..." khi isLoading=true', () => {
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        isLoading: true,
      });
      renderLoginScreen();
      expect(screen.getByRole('progressbar', { name: 'Đang đăng nhập...' })).toBeTruthy();
    });

    it('nút "Đăng nhập" có prop disabled khi isLoading=true', () => {
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        isLoading: true,
      });
      renderLoginScreen();
      expect(isElementDisabled(screen.getAllByLabelText('Đăng nhập', { includeHiddenElements: true })[0])).toBe(true);
    });

    it('nút "Đăng ký" có prop disabled khi isLoading=true (concurrent protection)', () => {
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        isLoading: true,
      });
      renderLoginScreen();
      expect(isElementDisabled(screen.getByLabelText('Đăng ký', { includeHiddenElements: true }))).toBe(true);
    });

    it('nút Google bị disabled khi isGoogleLoading=true', () => {
      // Arrange
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        isGoogleLoading: true,
      });
      renderLoginScreen();

      // Act — tìm Google button bằng label
      const googleButton = screen.getByLabelText('Tiếp tục với Google', { includeHiddenElements: true });

      // Assert — disabled prop hoặc accessibilityState.disabled
      expect(isElementDisabled(googleButton)).toBe(true);
    });

    it('nút Google bị disabled khi isLoading=true (isBusy=true)', () => {
      // Arrange — isLoading=true → isBusy=true → GoogleLoginButton nhận disabled={true}
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        isLoading: true,
      });
      renderLoginScreen();

      // Act
      const googleButton = screen.getByLabelText('Tiếp tục với Google', { includeHiddenElements: true });

      // Assert
      expect(isElementDisabled(googleButton)).toBe(true);
    });

    it('input identifier không thể chỉnh sửa khi isBusy=true', () => {
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        isLoading: true,
      });
      renderLoginScreen();
      expect(screen.getByPlaceholderText('Email hoặc tên người dùng', { includeHiddenElements: true }).props.editable).toBe(false);
    });

    it('input password không thể chỉnh sửa khi isBusy=true', () => {
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        isLoading: true,
      });
      renderLoginScreen();
      expect(screen.getByPlaceholderText('Mật khẩu', { includeHiddenElements: true }).props.editable).toBe(false);
    });
  });

  // ── AC9: Navigate Register ─────────────────────────────────────────────────
  describe('AC9 — Navigate to Register screen', () => {
    it('gọi router.push("/auth/register") khi bấm nút "Đăng ký"', () => {
      // Arrange
      renderLoginScreen();

      // Act
      fireEvent.press(getRegisterButton());

      // Assert
      expect(router.push).toHaveBeenCalledWith('/auth/register');
    });

    it('KHÔNG navigate khi isBusy=true (nút disabled)', () => {
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        isLoading: true,
      });
      renderLoginScreen();

      fireEvent.press(screen.getByLabelText('Đăng ký', { includeHiddenElements: true }));

      expect(router.push).not.toHaveBeenCalledWith('/auth/register');
    });
  });

  // ── AC10: Navigate Forgot Password ────────────────────────────────────────
  describe('AC10 — Navigate to Forgot Password', () => {
    it('gọi router.push("/auth/forgot-password") khi bấm "Quên mật khẩu?"', () => {
      renderLoginScreen();
      fireEvent.press(screen.getByText('Quên mật khẩu?'));
      expect(router.push).toHaveBeenCalledWith('/auth/forgot-password');
    });
  });

  // ── API Error banner ────────────────────────────────────────────────────────
  describe('API Error state', () => {
    it('hiển thị ErrorBanner khi có errorMessage từ hook', () => {
      // Arrange
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        errorMessage: 'Thông tin đăng nhập không chính xác.',
      });

      // Act
      renderLoginScreen();

      // Assert
      expect(screen.getByTestId('error-banner')).toBeTruthy();
      expect(screen.getByText('Thông tin đăng nhập không chính xác.')).toBeTruthy();
    });

    it('KHÔNG hiển thị ErrorBanner khi errorMessage là null', () => {
      renderLoginScreen();
      expect(screen.queryByTestId('error-banner')).toBeNull();
    });

    it('gọi setErrorMessage(null) khi user nhập vào identifier field', () => {
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        errorMessage: 'Thông tin đăng nhập không chính xác.',
      });
      renderLoginScreen();

      fireEvent.changeText(getIdentifierInput(), 'a');

      expect(mockSetErrorMessage).toHaveBeenCalledWith(null);
    });

    it('gọi setErrorMessage(null) khi user nhập vào password field', () => {
      (useAuth as jest.Mock).mockReturnValue({
        ...defaultUseAuthReturn,
        errorMessage: 'Thông tin đăng nhập không chính xác.',
      });
      renderLoginScreen();

      fireEvent.changeText(getPasswordInput(), 'x');

      expect(mockSetErrorMessage).toHaveBeenCalledWith(null);
    });
  });

  // Về từ Quên mật khẩu
  describe('Điền sẵn email', () => {
    it('mở với ?email= → ô email điền sẵn', () => {
      mockParams = { email: 'an@soquy.example' };
      renderLoginScreen();

      expect(screen.getByPlaceholderText('Email hoặc tên người dùng').props.value).toBe('an@soquy.example');
    });

    it('không có tham số → ô email trống', () => {
      renderLoginScreen();

      expect(screen.getByPlaceholderText('Email hoặc tên người dùng').props.value).toBe('');
    });
  });
});
