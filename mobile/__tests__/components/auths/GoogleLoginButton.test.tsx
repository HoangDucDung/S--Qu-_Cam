/**
 * Component Test: GoogleLoginButton
 *
 * Dùng inline mock factory (jest.mock với factory function)
 * để đảm bảo mock được hoisted trước khi module được require.
 */
import React from 'react';
import { Alert, type AlertButton } from 'react-native';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';

// ——— Mock phải là inline factory, không dùng biến bên ngoài ———
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn().mockResolvedValue(true),
    hasPreviousSignIn: jest.fn(),
    signIn: jest.fn(),
    signInSilently: jest.fn(),
    signOut: jest.fn().mockResolvedValue(null),
  },
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
}));

jest.mock('@/hooks/auths/useAuth', () => ({
  useAuth: jest.fn(),
}));

// Mock đầy đủ các token mà GoogleLoginButton.tsx sử dụng trong StyleSheet
jest.mock('@/design/tokens', () => ({
  Colors: {
    bgBase: '#1a1a1a',
    white: '#FFFFFF',
    googleBlue: '#4285F4',
    textOnWhite: '#1F1F1F',
  },
  Spacing: {
    4: 16,
    iconGap: 8,
    buttonHeight: 52,
  },
  Radius: { full: 999, lg: 12 },
  Typography: {
    size: { base: 15, icon: 14 },
    lineHeight: { base: 22, icon: 18 },
  },
}));

// ——— Import AFTER mocks ———
import { GoogleLoginButton } from '@/components/auths/GoogleLoginButton';
import { useAuth } from '@/hooks/auths/useAuth';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';

const mockGoogleLogin = jest.fn();
const mockSetErrorMessage = jest.fn();

describe('GoogleLoginButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset useAuth mock trước mỗi test
    (useAuth as jest.Mock).mockReturnValue({
      googleLogin: mockGoogleLogin,
      isGoogleLoading: false,
      setErrorMessage: mockSetErrorMessage,
    });
    // Default: hasPlayServices thành công
    (GoogleSignin.hasPlayServices as jest.Mock).mockResolvedValue(true);
    (GoogleSignin.hasPreviousSignIn as jest.Mock).mockReturnValue(false);
  });

  afterEach(() => jest.restoreAllMocks());

  async function chooseReturningAccountOption(label: string) {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (GoogleSignin.hasPreviousSignIn as jest.Mock).mockReturnValue(true);
    const { getByText } = render(<GoogleLoginButton />);
    await act(async () => fireEvent.press(getByText('Tiếp tục với Google')));
    expect(alert).toHaveBeenCalledTimes(1);
    expect(GoogleSignin.signInSilently).not.toHaveBeenCalled();
    expect(GoogleSignin.signIn).not.toHaveBeenCalled();
    const buttons: AlertButton[] = alert.mock.calls[0][2] ?? [];
    const button = buttons.find((item) => item.text === label);
    expect(button).toBeDefined();
    await act(async () => button?.onPress?.());
  }

  it('khôi phục tài khoản cũ và gửi ID token mà không mở đăng nhập Google', async () => {
    (GoogleSignin.signInSilently as jest.Mock).mockResolvedValueOnce({
      type: 'success',
      data: { idToken: 'restored-token' },
    });

    await chooseReturningAccountOption('Tiếp tục với tài khoản cũ');

    expect(GoogleSignin.signInSilently).toHaveBeenCalledTimes(1);
    expect(GoogleSignin.signIn).not.toHaveBeenCalled();
    expect(mockGoogleLogin).toHaveBeenCalledWith('restored-token');
  });

  it.each(['phiên đã mất', 'lỗi SDK'])('mở đăng nhập Google khi %s', async (reason) => {
    const silent = GoogleSignin.signInSilently as jest.Mock;
    if (reason === 'phiên đã mất') {
      silent.mockResolvedValueOnce({ type: 'noSavedCredential', data: null });
    } else {
      silent.mockRejectedValueOnce(new Error('Cannot restore'));
    }
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({ idToken: 'interactive-token' });

    await chooseReturningAccountOption('Tiếp tục với tài khoản cũ');

    expect(GoogleSignin.signInSilently).toHaveBeenCalledTimes(1);
    expect(GoogleSignin.signIn).toHaveBeenCalledTimes(1);
    expect(mockGoogleLogin).toHaveBeenCalledWith('interactive-token');
  });

  it('mở đăng nhập Google khi chọn dùng tài khoản khác', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({ idToken: 'other-token' });

    await chooseReturningAccountOption('Dùng tài khoản khác');

    expect(GoogleSignin.signInSilently).not.toHaveBeenCalled();
    expect(GoogleSignin.signIn).toHaveBeenCalledTimes(1);
    expect(mockGoogleLogin).toHaveBeenCalledWith('other-token');
  });

  it('không gọi Google hay backend khi hủy chọn tài khoản', async () => {
    await chooseReturningAccountOption('Hủy');

    expect(GoogleSignin.signInSilently).not.toHaveBeenCalled();
    expect(GoogleSignin.signIn).not.toHaveBeenCalled();
    expect(mockGoogleLogin).not.toHaveBeenCalled();
  });

  it('hiển thị đúng text "Tiếp tục với Google"', () => {
    const { getByText } = render(<GoogleLoginButton />);
    expect(getByText('Tiếp tục với Google')).toBeTruthy();
  });

  it('gọi GoogleSignin.configure khi mount', () => {
    render(<GoogleLoginButton />);
    expect(GoogleSignin.configure).toHaveBeenCalled();
  });

  it('gọi googleLogin(idToken) khi đăng nhập thành công', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({
      idToken: 'test-id-token-123',
    });

    const { getByText } = render(<GoogleLoginButton />);

    await act(async () => {
      fireEvent.press(getByText('Tiếp tục với Google'));
    });

    await waitFor(() => {
      expect(mockGoogleLogin).toHaveBeenCalledWith('test-id-token-123');
    });
  });

  it('KHÔNG gọi googleLogin khi user hủy (SIGN_IN_CANCELLED)', async () => {
    (GoogleSignin.signIn as jest.Mock).mockRejectedValueOnce(
      Object.assign(new Error('Cancelled'), { code: statusCodes.SIGN_IN_CANCELLED })
    );

    const { getByText } = render(<GoogleLoginButton />);

    await act(async () => {
      fireEvent.press(getByText('Tiếp tục với Google'));
    });

    await waitFor(() => {
      expect(mockGoogleLogin).not.toHaveBeenCalled();
    });
  });

  it('set errorMessage khi Play Services không khả dụng', async () => {
    (GoogleSignin.hasPlayServices as jest.Mock).mockRejectedValueOnce(
      Object.assign(new Error('No Play'), { code: statusCodes.PLAY_SERVICES_NOT_AVAILABLE })
    );

    const { getByText } = render(<GoogleLoginButton />);

    await act(async () => {
      fireEvent.press(getByText('Tiếp tục với Google'));
    });

    await waitFor(() => {
      expect(mockSetErrorMessage).toHaveBeenCalledWith(
        'Google Play Services không khả dụng trên thiết bị này.'
      );
    });
  });

  it('set errorMessage khi signIn không trả về idToken', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({ idToken: null });

    const { getByText } = render(<GoogleLoginButton />);

    await act(async () => {
      fireEvent.press(getByText('Tiếp tục với Google'));
    });

    await waitFor(() => {
      expect(mockSetErrorMessage).toHaveBeenCalledWith(
        'Không thể lấy token xác thực từ Google. Vui lòng thử lại.'
      );
      expect(mockGoogleLogin).not.toHaveBeenCalled();
    });
  });
});
