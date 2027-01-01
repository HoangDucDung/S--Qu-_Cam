/**
 * Màn Quên mật khẩu — 3 bước: Nhập email → Nhập mã → Đã gửi mật khẩu mới
 */
import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react-native';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaInsetsContext: require('react').createContext({ top: 47, bottom: 0, left: 0, right: 0 }),
    SafeAreaView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockCanGoBack = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    back: (...args: unknown[]) => mockBack(...args),
    canGoBack: () => mockCanGoBack(),
  },
}));

const mockRequest = jest.fn();
const mockVerify = jest.fn();
jest.mock('@/hooks/auths/useForgotPassword', () => ({
  useForgotPassword: () => ({
    request: { mutateAsync: mockRequest, isPending: false },
    verify: { mutateAsync: mockVerify, isPending: false },
  }),
}));

import ForgotPasswordScreen, { RESEND_COOLDOWN_SECONDS } from '@/app/auth/forgot-password';
import { ApiError } from '@/types/ApiError';
import { ErrorCode } from '@/constants/errorCode';
import { ErrorMessage } from '@/constants/errorMessage';
import { Spacing } from '@/design/tokens';
import { StyleSheet } from 'react-native';

const EMAIL = 'an@soquy.example';
const box = (n: number) => screen.getByLabelText(`Chữ số ${n} của mã OTP`);

function typeCode(code: string) {
  fireEvent.changeText(box(1), code);
}

async function goToCodeStep() {
  render(<ForgotPasswordScreen />);
  fireEvent.changeText(screen.getByPlaceholderText('Email'), `  ${EMAIL} `);
  fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));
  await screen.findByTestId('forgot-step-code');
}

beforeEach(() => {
  jest.useFakeTimers();
  mockRequest.mockReset().mockResolvedValue(undefined);
  mockVerify.mockReset().mockResolvedValue(undefined);
  mockReplace.mockReset();
  mockBack.mockReset();
  mockCanGoBack.mockReset().mockReturnValue(true);
});
afterEach(() => {
  jest.useRealTimers();
});

describe('Nút Quay lại', () => {
  it('nằm dưới vùng tai thỏ và quay về màn trước từ bước nhập email', () => {
    render(<ForgotPasswordScreen />);
    const back = screen.getByTestId('forgot-back');
    expect(StyleSheet.flatten(back.props.style)).toMatchObject({
      position: 'absolute',
      top: 47 + Spacing[1],
      left: Spacing[6],
    });
    fireEvent.press(screen.getByRole('button', { name: 'Quay lại' }));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('mở trực tiếp không có lịch sử → về đăng nhập từ bước nhập mã', async () => {
    mockCanGoBack.mockReturnValue(false);
    await goToCodeStep();
    fireEvent.press(screen.getByTestId('forgot-back'));
    expect(mockReplace).toHaveBeenCalledWith('/auth/login');
    expect(mockBack).not.toHaveBeenCalled();
  });

  it('sau khi đặt lại mật khẩu → mở đăng nhập với email đã chuẩn hóa', async () => {
    await goToCodeStep();
    typeCode('123456');
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByTestId('forgot-step-done');
    fireEvent.press(screen.getByTestId('forgot-back'));
    expect(mockReplace).toHaveBeenCalledWith({ pathname: '/auth/login', params: { email: EMAIL } });
    expect(mockBack).not.toHaveBeenCalled();
  });
});

describe('Bước Nhập email', () => {
  it('email trống / sai dạng → báo lỗi dưới ô, không gọi máy chủ', async () => {
    render(<ForgotPasswordScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));
    expect(screen.getByText(ErrorMessage.register.emailRequired)).toBeTruthy();
    // Nút chặn bấm lặp mở khoá khi handler (Promise) xong
    await act(async () => {});

    fireEvent.changeText(screen.getByPlaceholderText('Email'), 'an@');
    fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));
    expect(screen.getByText(ErrorMessage.register.emailInvalid)).toBeTruthy();

    expect(mockRequest).not.toHaveBeenCalled();
    expect(screen.queryByTestId('forgot-step-code')).toBeNull();
  });

  it('email hợp lệ → gửi email đã bỏ khoảng trắng, sang bước Nhập mã hiện email', async () => {
    await goToCodeStep();

    expect(mockRequest).toHaveBeenCalledWith(EMAIL);
    expect(screen.getByText(EMAIL)).toBeTruthy();
  });

  it('gửi email lỗi 1021 → báo lỗi, ở lại bước email', async () => {
    mockRequest.mockRejectedValue(new ApiError(422, ErrorCode.auth.emailSendFailed, 'x'));
    render(<ForgotPasswordScreen />);

    fireEvent.changeText(screen.getByPlaceholderText('Email'), EMAIL);
    fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));

    expect(await screen.findByText(`⚠️ ${ErrorMessage.auth.emailSendFailed}`)).toBeTruthy();
    expect(screen.getByTestId('forgot-step-email')).toBeTruthy();
  });

  it('ô email cao bằng nút (như màn Đăng nhập), viền mực', () => {
    render(<ForgotPasswordScreen />);

    const boxStyle = StyleSheet.flatten(screen.getByTestId('forgot-email-box').props.style);
    expect(boxStyle.height).toBe(Spacing.authButtonHeight);
  });

  it('"Đăng nhập" ở chân màn → quay lại', () => {
    render(<ForgotPasswordScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(mockBack).toHaveBeenCalled();
  });
});

describe('Bước Nhập mã', () => {
  it('chưa đủ 6 số → không gửi; đủ 6 số → gửi { email, code } và sang bước Đã gửi', async () => {
    await goToCodeStep();

    typeCode('123');
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(mockVerify).not.toHaveBeenCalled();

    typeCode('123456');
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));

    await screen.findByTestId('forgot-step-done');
    expect(mockVerify).toHaveBeenCalledWith({ email: EMAIL, code: '123456' });
    expect(screen.getByText(EMAIL)).toBeTruthy();
    expect(screen.getByText(/Hồ sơ → Đổi mật khẩu/)).toBeTruthy();
  });

  it.each([
    [ErrorCode.auth.passwordResetCodeInvalid, ErrorMessage.auth.passwordResetCodeInvalid],
    [ErrorCode.auth.passwordResetTooManyAttempts, ErrorMessage.auth.passwordResetTooManyAttempts],
  ])('mã bị từ chối (%i) → báo lỗi, xoá các ô, ở lại bước', async (code, message) => {
    mockVerify.mockRejectedValue(new ApiError(422, code, 'x'));
    await goToCodeStep();

    typeCode('000000');
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));

    expect(await screen.findByText(`⚠️ ${message}`)).toBeTruthy();
    expect(box(1).props.value).toBe('');
    expect(screen.getByTestId('forgot-step-code')).toBeTruthy();
  });

  it('"Gửi lại mã" khoá trong 30 s, hết giờ bấm được → gửi mã mới và đếm lại', async () => {
    await goToCodeStep();

    expect(screen.getByText(`${RESEND_COOLDOWN_SECONDS}s`)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Gửi lại mã' })).toBeNull();

    act(() => {
      jest.advanceTimersByTime(RESEND_COOLDOWN_SECONDS * 1000);
    });
    fireEvent.press(screen.getByRole('button', { name: 'Gửi lại mã' }));

    await waitFor(() => expect(mockRequest).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(`${RESEND_COOLDOWN_SECONDS}s`)).toBeTruthy();
  });

  it('"Đổi email" → về bước email, giữ email cũ', async () => {
    await goToCodeStep();

    fireEvent.press(screen.getByRole('button', { name: 'Đổi email' }));

    expect(screen.getByTestId('forgot-step-email')).toBeTruthy();
    expect(screen.getByPlaceholderText('Email').props.value).toBe(`  ${EMAIL} `);
  });
});

describe('Bước Đã gửi', () => {
  it('"Về đăng nhập" → mở Đăng nhập với email điền sẵn', async () => {
    await goToCodeStep();
    typeCode('123456');
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByTestId('forgot-step-done');

    fireEvent.press(screen.getByRole('button', { name: 'Về đăng nhập' }));

    expect(mockReplace).toHaveBeenCalledWith({ pathname: '/auth/login', params: { email: EMAIL } });
  });
});
