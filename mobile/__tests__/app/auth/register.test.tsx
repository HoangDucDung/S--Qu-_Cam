/**
 * Screen Test: RegisterScreen (app/auth/register.tsx)
 *
 * Kiem thu hanh vi nguoi dung quan sat duoc — khong test implementation detail.
 * Form: Email, Mật khẩu (bắt buộc) + Tên (không bắt buộc); dòng điều khoản / chính sách.
 *
 * Arrange — Act — Assert pattern.
 */
import { useLegalDocumentStore } from '@/store/business/legalDocumentStore';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';

// ─── Infrastructure mocks (khai bao truoc import screen) ─────────────────────

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// expo-linear-gradient — khong can render that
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

// expo-router — dung jest.fn() trong factory de tranh TDZ/hoisting issue
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn() },
}));

// GoogleLoginButton — mock nguyen khoi, kiem thu rieng
jest.mock('@/components/auths/GoogleLoginButton', () => {
  const { Pressable, Text } = require('react-native');
  return {
    GoogleLoginButton: ({ disabled }: { disabled?: boolean }) => (
      <Pressable
        disabled={disabled}
        testID="google-login-button"
        accessibilityLabel="Tiep tuc voi Google"
      >
        <Text>Tiep tuc voi Google</Text>
      </Pressable>
    ),
  };
});

// ErrorBanner — mock hien thi message khi co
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

// design/tokens — gia tri flat cho StyleSheet.create
// design/tokens: dùng token THẬT — mock cứng từng bị lệch khi token thêm khoá mới


// ─── Import AFTER mocks ───────────────────────────────────────────────────────
import RegisterScreen from '@/app/auth/register';
import { useAuth } from '@/hooks/auths/useAuth';
import { router } from 'expo-router';

// ─── Default useAuth mock state ────────────────────────────────────────────────
const mockRegister = jest.fn();
const mockSetErrorMessage = jest.fn();

const defaultUseAuthReturn = {
  register: mockRegister,
  isLoading: false,
  isGoogleLoading: false,
  errorMessage: null,
  setErrorMessage: mockSetErrorMessage,
};

beforeEach(() => {
  jest.clearAllMocks();
  (useAuth as jest.Mock).mockReturnValue(defaultUseAuthReturn);
  (router.canGoBack as jest.Mock).mockReturnValue(false);
});

// ─── Helpers ─────────────────────────────────────────────────────────────────
const email = () => screen.getByPlaceholderText('Email');
const password = () => screen.getByPlaceholderText('Mật khẩu');
const fullName = () => screen.getByPlaceholderText('Tên của bạn (không bắt buộc)');
const submit = () => fireEvent.press(screen.getByLabelText('Đăng ký'));

function fillRequired(pw = 'Password123') {
  fireEvent.changeText(email(), 'user@test.com');
  fireEvent.changeText(password(), pw);
}

describe('RegisterScreen', () => {
  describe('Hiển thị', () => {
    it('có 3 ô: Email, Mật khẩu, Tên (không bắt buộc) — không còn ô Tên người dùng / Nhập lại mật khẩu', () => {
      render(<RegisterScreen />);
      expect(screen.getAllByText('Đăng ký')).toHaveLength(2); // tiêu đề + nút
      expect(email()).toBeTruthy();
      expect(password()).toBeTruthy();
      expect(screen.queryByPlaceholderText('Nhập lại mật khẩu')).toBeNull();
      expect(fullName()).toBeTruthy();
      expect(screen.queryByPlaceholderText('Tên người dùng')).toBeNull();
      expect(screen.queryByPlaceholderText('Tên đầy đủ')).toBeNull();
      // Độ dài tối đa khớp API (UserFieldConstants): email 256, mật khẩu 128, họ tên 50
      expect(email().props.maxLength).toBe(256);
      expect(password().props.maxLength).toBe(128);
      expect(fullName().props.maxLength).toBe(50);
    });

    it('nút Google (không còn Facebook) và footer "Bạn đã có tài khoản?"', () => {
      render(<RegisterScreen />);
      expect(screen.getByTestId('google-login-button')).toBeTruthy();
      expect(screen.queryByLabelText('Đăng ký với Facebook')).toBeNull();
      expect(screen.getByText(/Bạn đã có tài khoản\?/)).toBeTruthy();
    });
  });

  describe('Gửi form', () => {
    it('chỉ điền 2 ô bắt buộc → gọi register() KHÔNG kèm tên / tên người dùng', () => {
      render(<RegisterScreen />);
      fillRequired();
      submit();
      expect(mockRegister).toHaveBeenCalledWith({ email: 'user@test.com', password: 'Password123' });
    });

    it('có tên → gửi tên đã trim; email cũng trim', () => {
      render(<RegisterScreen />);
      fireEvent.changeText(email(), '  user@test.com  ');
      fireEvent.changeText(password(), 'Password123');
      fireEvent.changeText(fullName(), '  Nguyễn Văn A ');
      submit();
      expect(mockRegister).toHaveBeenCalledWith({
        email: 'user@test.com',
        password: 'Password123',
        fullName: 'Nguyễn Văn A',
      });
    });

    it('tên chỉ có khoảng trắng → coi như bỏ trống', () => {
      render(<RegisterScreen />);
      fillRequired();
      fireEvent.changeText(fullName(), '   ');
      submit();
      expect(mockRegister).toHaveBeenCalledWith({ email: 'user@test.com', password: 'Password123' });
    });

    it('gửi bằng bàn phím từ ô Tên', () => {
      render(<RegisterScreen />);
      fillRequired();
      fireEvent(fullName(), 'submitEditing');
      expect(mockRegister).toHaveBeenCalledTimes(1);
    });
  });

  describe('Kiểm tra', () => {
    it('bỏ trống cả form → báo lỗi 2 ô bắt buộc, không gọi register()', () => {
      render(<RegisterScreen />);
      submit();
      expect(screen.getByText('Vui lòng nhập email.')).toBeTruthy();
      expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeTruthy();
      expect(mockRegister).not.toHaveBeenCalled();
    });

    it.each([
      ['abc', 'Mật khẩu phải dài ít nhất 6 ký tự.'],
      ['PASSWORD1', 'Mật khẩu phải có ít nhất 1 chữ thường (a-z).'],
      ['password1', 'Mật khẩu phải có ít nhất 1 chữ hoa (A-Z).'],
      ['Password', 'Mật khẩu phải có ít nhất 1 chữ số (0-9).'],
    ])('mật khẩu "%s" → "%s"', (pw, message) => {
      render(<RegisterScreen />);
      fillRequired(pw);
      submit();
      expect(screen.getByText(message)).toBeTruthy();
      expect(mockRegister).not.toHaveBeenCalled();
    });

    it.each(['abc', 'user@', '@test.com', 'user test@a.com'])('email sai định dạng "%s"', (bad) => {
      render(<RegisterScreen />);
      fillRequired();
      fireEvent.changeText(email(), bad);
      submit();
      expect(screen.getByText('Email không đúng định dạng.')).toBeTruthy();
    });

    it('lỗi của một ô tự xoá khi gõ lại ô đó', () => {
      render(<RegisterScreen />);
      submit();
      fireEvent.changeText(password(), 'x');
      expect(screen.queryByText('Vui lòng nhập mật khẩu.')).toBeNull();
      expect(screen.getByText('Vui lòng nhập email.')).toBeTruthy();
      expect(mockSetErrorMessage).toHaveBeenCalledWith(null);
    });
  });

  describe('Đang gửi / lỗi máy chủ', () => {
    it('isLoading → nút hiện "Đang đăng ký..." và bị khoá', () => {
      (useAuth as jest.Mock).mockReturnValue({ ...defaultUseAuthReturn, isLoading: true });
      render(<RegisterScreen />);
      expect(screen.getByText('Đang đăng ký...')).toBeTruthy();
      const button = screen.getByTestId('register-primary-button');
      expect(button.props.accessibilityState?.disabled ?? button.props.disabled).toBe(true);
    });

    it('errorMessage từ service → hiện banner', () => {
      (useAuth as jest.Mock).mockReturnValue({ ...defaultUseAuthReturn, errorMessage: 'Email này đã được sử dụng. Hãy đăng nhập hoặc dùng email khác.' });
      render(<RegisterScreen />);
      expect(screen.getByTestId('error-banner')).toHaveTextContent('Email này đã được sử dụng. Hãy đăng nhập hoặc dùng email khác.');
    });
  });

  describe('Điều hướng', () => {
    it('"Đăng nhập" → không có lịch sử thì replace về /auth/login', () => {
      render(<RegisterScreen />);
      fireEvent.press(screen.getByLabelText('Đăng nhập'));
      expect(router.replace).toHaveBeenCalledWith('/auth/login');
    });

    it('dòng đồng ý: mở Điều khoản dịch vụ và Chính sách bảo vệ dữ liệu cá nhân', () => {
      render(<RegisterScreen />);
      expect(screen.getByText(/Bằng việc đăng ký, bạn đồng ý với/)).toBeTruthy();
      fireEvent.press(screen.getByRole('link', { name: 'Điều khoản dịch vụ' }));
      expect(useLegalDocumentStore.getState().doc).toBe('terms');
      fireEvent.press(screen.getByRole('link', { name: 'Chính sách bảo vệ dữ liệu cá nhân' }));
      expect(useLegalDocumentStore.getState().doc).toBe('privacy');
      expect(router.push).not.toHaveBeenCalled();
    });
  });
});
