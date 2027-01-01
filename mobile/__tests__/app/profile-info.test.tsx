/**
 * Hồ sơ → Cài đặt → "Thông tin chung" (`app/profile-info.tsx`): Họ và tên (một ô) + Số điện thoại, cả hai
 * sửa được. Không còn Địa chỉ / Giới tính / Ngày sinh.
 */
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { router } from 'expo-router';
import ProfileInfoScreen from '@/app/profile-info';
import { useProfile } from '@/hooks/business/useProfile';
import { useUpdateProfileInfo } from '@/hooks/business/useUpdateProfileInfo';
import { ErrorMessage } from '@/constants/errorMessage';
import { ApiError } from '@/types/ApiError';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/hooks/business/useProfile');
jest.mock('@/hooks/business/useUpdateProfileInfo');
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    SafeAreaInsetsContext: require('react').createContext(null),
  };
});
jest.mock('@expo/vector-icons', () => {
  const { View } = require('react-native');
  return {
    Ionicons: (props: { name: string }) => <View testID={`icon-${props.name}`} />,
  };
});

const baseProfile = {
  id: '1',
  username: 'lucifer',
  displayName: 'Tran Lucifer',
  email: 'a@b.c',
  avatarUrl: null,
  bio: null,
  isPublic: true,
  createdAt: '2026-01-01T00:00:00Z',
  phoneNumber: null as string | null,
};

function mockProfile(overrides: Record<string, unknown> = {}) {
  (useProfile as jest.Mock).mockReturnValue({
    data: baseProfile,
    isLoading: false,
    isError: false,
    error: null,
    isFetching: false,
    refetch: jest.fn(),
    ...overrides,
  });
}

function mockUpdate(overrides: Record<string, unknown> = {}) {
  (useUpdateProfileInfo as jest.Mock).mockReturnValue({
    mutate: jest.fn(),
    isPending: false,
    isError: false,
    error: null,
    reset: jest.fn(),
    ...overrides,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockProfile();
  mockUpdate();
});

describe('Thông tin chung — tiêu đề & quay lại', () => {
  it('tiêu đề "Thông tin chung"; "Quay lại" → router.back()', () => {
    render(<ProfileInfoScreen />);
    expect(screen.getByText('Thông tin chung')).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Quay lại'));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('Thông tin chung — hiển thị', () => {
  it('họ tên trong MỘT ô; số điện thoại định dạng "0912 345 678"', () => {
    mockProfile({ data: { ...baseProfile, phoneNumber: '0912345678' } });
    render(<ProfileInfoScreen />);
    expect(screen.getByText('Họ và tên')).toBeTruthy();
    expect(screen.getByText('Tran Lucifer')).toBeTruthy();
    expect(screen.getByText('0912 345 678')).toBeTruthy();
  });

  it('Email đứng ĐẦU, bị khoá: báo disabled, có ổ khoá, không phải nút, không mở popup', () => {
    render(<ProfileInfoScreen />);
    const email = screen.getByLabelText('Email: a@b.c');
    expect(email.props.accessibilityState).toEqual({ disabled: true });
    expect(email.props.accessibilityHint).toBe('Email đăng nhập — không đổi được');
    expect(screen.getByTestId('icon-lock-closed-outline')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Email/ })).toBeNull();
    // Thứ tự: Email → Họ và tên → Số điện thoại
    const icons = screen.getAllByTestId(/^icon-(mail|person|call)-outline$/).map((n) => n.props.testID);
    expect(icons).toEqual(['icon-mail-outline', 'icon-person-outline', 'icon-call-outline']);
    fireEvent.press(email);
    expect(screen.queryByText('Sửa họ và tên')).toBeNull();
    expect(screen.queryByText('Sửa số điện thoại')).toBeNull();
  });

  it('KHÔNG còn Họ / Tên tách rời, Địa chỉ, Giới tính, Ngày sinh', () => {
    render(<ProfileInfoScreen />);
    for (const label of ['Họ', 'Tên', 'Địa chỉ của bạn', 'Giới tính', 'Ngày sinh']) {
      expect(screen.queryByText(label)).toBeNull();
    }
  });

  it('chưa có số điện thoại → "Chưa cập nhật"', () => {
    render(<ProfileInfoScreen />);
    expect(screen.getAllByText('Chưa cập nhật')).toHaveLength(1);
  });

  it('chưa có displayName → "Chưa cập nhật", KHÔNG điền username (mã máy)', () => {
    mockProfile({ data: { ...baseProfile, displayName: '' } });
    render(<ProfileInfoScreen />);
    expect(screen.queryByText('lucifer')).toBeNull();
    expect(screen.getAllByText('Chưa cập nhật').length).toBeGreaterThan(0);
  });

  it('đã có dữ liệu cũ nhưng tải lại lỗi → vẫn hiện dữ liệu kèm thông báo lỗi', () => {
    mockProfile({ isError: true, error: new Error('x') });
    render(<ProfileInfoScreen />);
    expect(screen.getByText('Tran Lucifer')).toBeTruthy();
    expect(screen.getByText(new RegExp(ErrorMessage.profile.loadFailed))).toBeTruthy();
  });
});

describe('Thông tin chung — sửa', () => {
  it('bấm thẻ Họ và tên → popup CHỈ có ô họ tên (điền sẵn)', () => {
    mockProfile({ data: { ...baseProfile, phoneNumber: '0912345678' } });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa họ và tên' }));
    expect(screen.getByLabelText('Họ và tên').props.value).toBe('Tran Lucifer');
    expect(screen.queryByLabelText('Số điện thoại')).toBeNull();
  });

  it('bấm thẻ Số điện thoại → popup CHỈ có ô số (điền sẵn dạng "0912 345 678")', () => {
    mockProfile({ data: { ...baseProfile, phoneNumber: '0912345678' } });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa số điện thoại' }));
    expect(screen.getByLabelText('Số điện thoại').props.value).toBe('0912 345 678');
    expect(screen.queryByLabelText('Họ và tên')).toBeNull();
  });

  it('sửa họ tên → gửi họ tên gọn + số CŨ giữ nguyên, thành công thì đóng popup', () => {
    const mutate = jest.fn((_v: unknown, opts?: { onSuccess?: () => void }) => opts?.onSuccess?.());
    mockProfile({ data: { ...baseProfile, phoneNumber: '0912345678' } });
    mockUpdate({ mutate });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa họ và tên' }));
    fireEvent.changeText(screen.getByLabelText('Họ và tên'), '  Nguyễn   Văn An ');
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(mutate).toHaveBeenCalledWith({ fullName: 'Nguyễn Văn An', phoneNumber: '0912345678' }, expect.any(Object));
    expect(screen.queryByLabelText('Họ và tên')).toBeNull();
  });

  it('sửa số → gửi số đã chuẩn hoá + họ tên CŨ giữ nguyên', () => {
    const mutate = jest.fn();
    mockUpdate({ mutate });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa số điện thoại' }));
    fireEvent.changeText(screen.getByLabelText('Số điện thoại'), '+84 912.345.678');
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(mutate).toHaveBeenCalledWith({ fullName: 'Tran Lucifer', phoneNumber: '0912345678' }, expect.any(Object));
  });

  it('xoá trắng số điện thoại → gửi null (xoá số)', () => {
    const mutate = jest.fn();
    mockProfile({ data: { ...baseProfile, phoneNumber: '0912345678' } });
    mockUpdate({ mutate });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa số điện thoại' }));
    fireEvent.changeText(screen.getByLabelText('Số điện thoại'), '');
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(mutate).toHaveBeenCalledWith({ fullName: 'Tran Lucifer', phoneNumber: null }, expect.any(Object));
  });

  it('họ tên trống → báo lỗi tại ô, KHÔNG gọi máy chủ', () => {
    const mutate = jest.fn();
    mockUpdate({ mutate });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa họ và tên' }));
    fireEvent.changeText(screen.getByLabelText('Họ và tên'), '   ');
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText(ErrorMessage.profile.fullNameRequired)).toBeTruthy();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('ô số điện thoại bỏ chữ cái ngay khi gõ / dán', () => {
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa số điện thoại' }));
    fireEvent.changeText(screen.getByLabelText('Số điện thoại'), '+84 9a1b2-345.678');
    expect(screen.getByLabelText('Số điện thoại').props.value).toBe('+84 912-345.678');
  });

  it('đầu số không cấp (095) → báo lỗi, KHÔNG gọi máy chủ', () => {
    const mutate = jest.fn();
    mockUpdate({ mutate });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa số điện thoại' }));
    fireEvent.changeText(screen.getByLabelText('Số điện thoại'), '0951234567');
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText(ErrorMessage.profile.phoneInvalid)).toBeTruthy();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('số sai → báo lỗi tại ô, KHÔNG gọi máy chủ', () => {
    const mutate = jest.fn();
    mockUpdate({ mutate });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa số điện thoại' }));
    fireEvent.changeText(screen.getByLabelText('Số điện thoại'), '12345');
    fireEvent.press(screen.getByRole('button', { name: 'Lưu' }));
    expect(screen.getByText(ErrorMessage.profile.phoneInvalid)).toBeTruthy();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('máy chủ báo số đã có người dùng → form vẫn mở và hiện đúng câu lỗi', () => {
    mockUpdate({ isError: true, error: new ApiError(422, 1020, 'x') });
    render(<ProfileInfoScreen />);
    fireEvent.press(screen.getByRole('button', { name: 'Sửa số điện thoại' }));
    expect(screen.getByLabelText('Số điện thoại')).toBeTruthy();
    expect(screen.getByText(new RegExp(ErrorMessage.auth.phoneNumberAlreadyExists))).toBeTruthy();
  });
});
