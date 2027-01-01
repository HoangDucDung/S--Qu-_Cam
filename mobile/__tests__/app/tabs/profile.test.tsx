/** Màn Hồ sơ (app/(tabs)/profile.tsx) */
import { useLegalDocumentStore } from '@/store/business/legalDocumentStore';
import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import ProfileScreen from '@/app/(tabs)/profile';
import { useProfile } from '@/hooks/business/useProfile';
import { useAvatarPicker } from '@/hooks/business/useAvatarPicker';
import { ErrorMessage } from '@/constants/errorMessage';
import { expectConfirm, pressConfirm } from '@/testing/confirmDialog';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('@/hooks/business/useProfile');
jest.mock('@/hooks/business/useAvatarPicker');
const mockLogout = jest.fn();
const mockDeleteAccount = jest.fn();
jest.mock('@/hooks/auths/useChangePassword', () => ({
  useChangePassword: () => ({ mutate: jest.fn(), reset: jest.fn(), isPending: false, error: null }),
}));
jest.mock('@/hooks/auths/useDeleteAccount', () => ({
  useDeleteAccount: () => ({ deleteAccount: mockDeleteAccount, isDeleting: false }),
}));
jest.mock('@/hooks/auths/useLogout', () => ({
  useLogout: () => ({ logout: mockLogout, isLoggingOut: false }),
}));
jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    // ActionSheet "Giao diện" đọc insets qua context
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
  phoneNumber: null,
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

function mockAvatarPicker(overrides: Record<string, unknown> = {}) {
  (useAvatarPicker as jest.Mock).mockReturnValue({
    pickAvatar: jest.fn(),
    isUploading: false,
    errorMessage: null,
    ...overrides,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  mockProfile();
  mockAvatarPicker();
});

describe('US1 — bố cục B+ (artifact "B+ · Hồ sơ")', () => {
  it('là một tab: không có header "Hồ sơ" / nút quay lại; mở đầu bằng thẻ mái sọc', () => {
    render(<ProfileScreen />);
    expect(screen.queryByLabelText('Quay lại')).toBeNull();
    expect(screen.getByTestId('profile-identity-card')).toBeTruthy();
  });

  it('không còn hiển thị @username của màn cũ', () => {
    render(<ProfileScreen />);
    expect(screen.queryByText('@lucifer')).toBeNull();
  });
});

describe('US2 — hiển thị thông tin hồ sơ', () => {
  it('đang tải → hiện ActivityIndicator, chưa hiện tên', () => {
    mockProfile({ data: undefined, isLoading: true });
    render(<ProfileScreen />);
    expect(screen.getByTestId('profile-loading')).toBeTruthy();
    expect(screen.queryByTestId('profile-display-name')).toBeNull();
  });

  it('lỗi và chưa có dữ liệu → thông báo lỗi + "Thử lại" gọi refetch', () => {
    const refetch = jest.fn();
    mockProfile({ data: undefined, isError: true, error: new Error('x'), refetch });
    render(<ProfileScreen />);
    expect(screen.getByText(new RegExp(ErrorMessage.profile.loadFailed))).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Thử lại' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('dưới avatar: họ tên → mã của bạn → Cài đặt', () => {
    render(<ProfileScreen />);
    expect(screen.getByTestId('profile-display-name').props.children).toBe('Tran Lucifer');
    // Họ và tên / Số điện thoại nằm ở "Thông tin chung"
    expect(screen.queryByText('Số điện thoại')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Sửa họ và tên' })).toBeNull();
  });

  it('chưa có họ tên → hiện email', () => {
    mockProfile({ data: { ...baseProfile, displayName: '' } });
    render(<ProfileScreen />);
    expect(screen.getByTestId('profile-display-name').props.children).toBe('a@b.c');
  });

  it('Cài đặt → "Thông tin chung" mở /profile-info', () => {
    render(<ProfileScreen />);
    fireEvent.press(screen.getByTestId('profile-info-row'));
    expect(router.push).toHaveBeenCalledWith('/profile-info');
  });
});

describe('US3 — đổi ảnh đại diện', () => {
  it('nhấn nút máy ảnh gọi pickAvatar', () => {
    const pickAvatar = jest.fn();
    mockAvatarPicker({ pickAvatar });
    render(<ProfileScreen />);
    fireEvent.press(screen.getByTestId('profile-avatar-camera'));
    expect(pickAvatar).toHaveBeenCalledTimes(1);
  });

  it('đang tải lên → hiện spinner trên avatar', () => {
    mockAvatarPicker({ isUploading: true });
    render(<ProfileScreen />);
    expect(screen.getByTestId('profile-avatar-uploading')).toBeTruthy();
  });

  it('có lỗi (VD từ chối quyền) → hiện thông báo', () => {
    mockAvatarPicker({ errorMessage: ErrorMessage.profile.avatarPermissionDenied });
    render(<ProfileScreen />);
    expect(
      screen.getByText(new RegExp(ErrorMessage.profile.avatarPermissionDenied))
    ).toBeTruthy();
  });
});

describe('US5 — mục Cài đặt', () => {
  it('hiện tiêu đề "Cài đặt" và các dòng', () => {
    render(<ProfileScreen />);
    expect(screen.getByText('Cài đặt')).toBeTruthy();
    expect(screen.getByLabelText('Ngôn ngữ: Tiếng Việt')).toBeTruthy();
    expect(screen.getByText('Đổi mật khẩu')).toBeTruthy();
  });

  it('"Đổi mật khẩu" → mở popup đổi mật khẩu ngay trên Hồ sơ (không chuyển màn)', () => {
    render(<ProfileScreen />);
    expect(screen.queryByTestId('change-password-modal')).toBeNull();
    fireEvent.press(screen.getByTestId('profile-change-password'));
    expect(screen.getByTestId('change-password-modal')).toBeTruthy();
    expect(screen.getByLabelText('Mật khẩu hiện tại')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('popup đổi mật khẩu: cả 3 ô đều có nút mắt, bấm ô nào chỉ hiện ô đó', () => {
    render(<ProfileScreen />);
    fireEvent.press(screen.getByTestId('profile-change-password'));
    const field = (label: string) => screen.getByLabelText(label);
    expect(screen.getAllByLabelText('Hiện mật khẩu')).toHaveLength(3);

    fireEvent.press(screen.getAllByLabelText('Hiện mật khẩu')[1]);
    expect(field('Mật khẩu hiện tại').props.secureTextEntry).toBe(true);
    expect(field('Mật khẩu mới').props.secureTextEntry).toBe(false);
    expect(field('Nhập lại mật khẩu mới').props.secureTextEntry).toBe(true);
    expect(screen.getAllByLabelText('Hiện mật khẩu')).toHaveLength(2);
    expect(screen.getAllByLabelText('Ẩn mật khẩu')).toHaveLength(1);
    // Mật khẩu tối đa 128 ký tự — khớp ChangePasswordDto ở API
    for (const label of ['Mật khẩu hiện tại', 'Mật khẩu mới', 'Nhập lại mật khẩu mới']) {
      expect(field(label).props.maxLength).toBe(128);
    }
  });

  it('tài khoản Google chưa có mật khẩu → dòng "Đặt mật khẩu"', () => {
    mockProfile({ data: { ...baseProfile, hasPassword: false } });
    render(<ProfileScreen />);
    expect(screen.getByText('Đặt mật khẩu')).toBeTruthy();
    expect(screen.queryByText('Đổi mật khẩu')).toBeNull();
  });
});

describe('Cài đặt → Ngôn ngữ', () => {
  it('chọn lại Theo thiết bị → bỏ lựa chọn thủ công khi bấm Xong', () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { useLanguageStore } = require('@/store/languageStore');
    useLanguageStore.getState().setLanguage('vi');
    render(<ProfileScreen />);
    fireEvent.press(screen.getByTestId('profile-language'));
    fireEvent.press(screen.getByRole('button', { name: 'Theo thiết bị' }));
    expect(useLanguageStore.getState().preference).toBe('vi');
    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
    expect(useLanguageStore.getState().preference).toBe('system');
  });

  it('chọn "English" + Xong → cả màn đổi sang tiếng Anh ngay; chọn lại Tiếng Việt → trở về', () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { useLanguageStore } = require('@/store/languageStore');
    render(<ProfileScreen />);

    fireEvent.press(screen.getByTestId('profile-language'));
    fireEvent.press(screen.getByRole('button', { name: 'English' }));
    expect(useLanguageStore.getState().language).toBe('vi'); // chưa bấm Xong
    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));

    expect(useLanguageStore.getState().language).toBe('en');
    expect(screen.getByText('Settings')).toBeTruthy();
    expect(screen.getByLabelText('Language: English')).toBeTruthy();
    expect(screen.getByText('Change password')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Log out' })).toBeTruthy();
    expect(screen.queryByText('Cài đặt')).toBeNull();

    fireEvent.press(screen.getByTestId('profile-language'));
    fireEvent.press(screen.getByRole('button', { name: 'Tiếng Việt' }));
    fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    expect(screen.getByText('Cài đặt')).toBeTruthy();
  });
});

describe('Cài đặt → không còn "Giao diện"', () => {
  it('app chỉ có nền kem (B+) → bỏ dòng chọn Sáng / Tối', () => {
    render(<ProfileScreen />);
    expect(screen.queryByTestId('profile-theme')).toBeNull();
    expect(screen.queryByText('Giao diện')).toBeNull();
  });
});

describe('Điều khoản & quyền riêng tư', () => {
  it('bấm mục → mở 2 lựa chọn; mỗi lựa chọn mở đúng văn bản; bấm lại thì thu', () => {
    render(<ProfileScreen />);
    const row = screen.getByRole('button', { name: 'Điều khoản & quyền riêng tư' });
    expect(screen.queryByRole('button', { name: 'Điều khoản dịch vụ' })).toBeNull();

    fireEvent.press(row);
    fireEvent.press(screen.getByRole('button', { name: 'Chính sách bảo vệ dữ liệu cá nhân' }));
    expect(useLegalDocumentStore.getState().doc).toBe('privacy');
    fireEvent.press(screen.getByRole('button', { name: 'Điều khoản dịch vụ' }));
    expect(useLegalDocumentStore.getState().doc).toBe('terms');

    fireEvent.press(screen.getByRole('button', { name: 'Điều khoản & quyền riêng tư' }));
    expect(screen.queryByRole('button', { name: 'Điều khoản dịch vụ' })).toBeNull();
  });
});

describe('Đăng xuất', () => {
  it('bấm "Đăng xuất" → hỏi lại; chỉ đăng xuất khi xác nhận', () => {
    render(<ProfileScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Đăng xuất' }));
    expectConfirm('Đăng xuất', ErrorMessage.profile.logoutConfirm);
    expect(mockLogout).not.toHaveBeenCalled();

    pressConfirm('Đăng xuất');
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});

describe('Xoá tài khoản', () => {
  it('bấm "Xoá tài khoản" → hỏi lại; chỉ xoá khi xác nhận', () => {
    render(<ProfileScreen />);

    fireEvent.press(screen.getByRole('button', { name: 'Xoá tài khoản' }));
    expectConfirm('Xoá tài khoản', ErrorMessage.profile.deleteAccountConfirm);
    expect(mockDeleteAccount).not.toHaveBeenCalled();

    pressConfirm('Xoá tài khoản');
    expect(mockDeleteAccount).toHaveBeenCalledTimes(1);
    expect(mockLogout).not.toHaveBeenCalled();
  });
});
