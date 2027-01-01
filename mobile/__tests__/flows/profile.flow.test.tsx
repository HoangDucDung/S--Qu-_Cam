/**
 * TEST LUỒNG — Màn Hồ sơ (app/(tabs)/profile.tsx)
 *
 * Dưới avatar: họ tên (chưa có → email); Cài đặt → Thông tin chung: họ tên một ô + số điện thoại, sửa (validate,
 * số trùng tài khoản khác, đồng bộ sang Home), đổi ảnh đại diện (quyền, huỷ, lỗi), đổi mật khẩu, đổi ngôn ngữ,
 * quay về Home, tải hồ sơ lỗi + thử lại.
 */
import '@/testing/flow/flowMocks';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';
import { renderApp } from '@/testing/flow/renderApp';
import {
  addOtherUser,
  appleSignInAvailable,
  appleSignInReturns,
  appleSignInThrows,
  denyPhotoPermission,
  expectConfirmDialog,
  findBanner,
  makePickedAsset,
  nextLibraryPick,
  pressConfirmButton,
  setupFlowEnv,
  signedInAs,
  teardownFlowEnv,
  type FlowEnv,
  waitForPath,
} from '@/testing/flow/flowHelpers';
import { ErrorMessage } from '@/constants/errorMessage';
import { getAuthToken, getRefreshToken } from '@/lib/apiClient';
import { useLanguageStore } from '@/store/languageStore';
import * as notify from '@/lib/notify';
import { resolveMediaUrl } from '@/lib/format/mediaUrl';

let env: FlowEnv;
const EMAIL = 'an.nguyen@soquy.example';

beforeEach(async () => {
  env = await setupFlowEnv();
  await signedInAs(env.backend, { email: EMAIL, fullName: 'Nguyễn Thị Minh Anh', userName: 'minhanh' });
});
afterEach(teardownFlowEnv);

async function openProfileFromHome() {
  renderApp('/');
  fireEvent.press(await screen.findByLabelText('Mở hồ sơ'));
  await waitForPath('/profile');
  await screen.findByTestId('profile-info-row');
}

/** Hồ sơ → Cài đặt → "Thông tin chung" (Họ và tên / Số điện thoại) */
async function openInfoFromHome() {
  await openProfileFromHome();
  fireEvent.press(screen.getByTestId('profile-info-row'));
  await waitForPath('/profile-info');
  await screen.findByLabelText('Sửa họ và tên');
}

// Tiêu đề popup — mỗi thẻ mở popup sửa RIÊNG trường đó
const NAME_TITLE = 'Sửa họ và tên';
const PHONE_TITLE = 'Sửa số điện thoại';
const putInfoCalls = () => env.backend.callsTo('PUT', /^\/User$/);

describe('Hiển thị hồ sơ', () => {
  it('Hồ sơ: họ tên dưới avatar; Thông tin chung: họ tên một ô, số điện thoại "Chưa cập nhật"', async () => {
    await openProfileFromHome();

    // B+: Hồ sơ là tab, mở đầu bằng thẻ mái sọc (không còn tiêu đề "Hồ sơ")
    expect(screen.getByTestId('profile-identity-card')).toBeTruthy();
    expect(screen.getByTestId('profile-display-name').props.children).toBe('Nguyễn Thị Minh Anh');

    fireEvent.press(screen.getByTestId('profile-info-row'));
    await screen.findByRole('header', { name: 'Thông tin chung' });
    expect(screen.getByText('Nguyễn Thị Minh Anh')).toBeTruthy();
    expect(screen.getAllByText('Chưa cập nhật')).toHaveLength(1);
    expect(screen.queryByText('Giới tính')).toBeNull();
    expect(screen.queryByText('Ngày sinh')).toBeNull();
    expect(screen.queryByText('Địa chỉ của bạn')).toBeNull();
  });

  it('chưa có họ tên → Hồ sơ hiện email; Thông tin chung: họ tên lấy từ username', async () => {
    env.backend.users.get(EMAIL)!.fullName = '';
    await openProfileFromHome();
    expect(screen.getByTestId('profile-display-name').props.children).toBe(EMAIL);

    fireEvent.press(screen.getByTestId('profile-info-row'));
    expect(await screen.findByText('minhanh')).toBeTruthy();
  });

  it('tải hồ sơ lỗi → banner + "Thử lại" → tải lại thành công', async () => {
    env.backend.failNext('GET', /^\/User$/, { status: 500 });
    renderApp('/profile');

    expect(await findBanner(ErrorMessage.profile.loadFailed)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Thử lại'));

    expect(await screen.findByTestId('profile-display-name')).toBeTruthy();
  });

  it('tab "Nhà" → về Home', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Nhà'));

    await waitForPath('/');
  });
});

describe('Sửa thông tin chung', () => {
  it('thẻ Số điện thoại → popup CHỈ có ô số → PUT /User giữ nguyên họ tên, số đã chuẩn hoá', async () => {
    await openInfoFromHome();

    fireEvent.press(screen.getByLabelText('Sửa số điện thoại'));
    expect(await screen.findByText(PHONE_TITLE)).toBeTruthy();
    expect(screen.queryByLabelText('Họ và tên')).toBeNull();

    fireEvent.changeText(screen.getByLabelText('Số điện thoại'), '+84 912 345 678');
    fireEvent.press(screen.getByLabelText('Lưu'));

    await waitFor(() => expect(screen.queryByText(PHONE_TITLE)).toBeNull());
    expect(putInfoCalls()[0].body).toEqual({ fullName: 'Nguyễn Thị Minh Anh', phoneNumber: '0912345678' });
    expect(await screen.findByText('0912 345 678')).toBeTruthy();
  });

  it('thẻ Họ và tên → popup CHỈ có ô họ tên → lưu → cập nhật ở Thông tin chung, Hồ sơ VÀ Home', async () => {
    env.backend.users.get(EMAIL)!.phoneNumber = '0987654321';
    await openInfoFromHome();

    fireEvent.press(screen.getByLabelText('Sửa họ và tên'));
    expect(await screen.findByText(NAME_TITLE)).toBeTruthy();
    expect(screen.getByLabelText('Họ và tên').props.value).toBe('Nguyễn Thị Minh Anh');
    expect(screen.queryByLabelText('Số điện thoại')).toBeNull();

    fireEvent.changeText(screen.getByLabelText('Họ và tên'), '  Trần   Thị Bình ');
    fireEvent.press(screen.getByLabelText('Lưu'));

    await waitFor(() => expect(screen.queryByText(NAME_TITLE)).toBeNull());
    // Số điện thoại không sửa → gửi kèm nguyên giá trị cũ
    expect(putInfoCalls()[0].body).toEqual({ fullName: 'Trần Thị Bình', phoneNumber: '0987654321' });
    expect(await screen.findByText('Trần Thị Bình')).toBeTruthy();

    // Thông tin chung → Hồ sơ (tên mới dưới avatar) → Home
    fireEvent.press(screen.getByLabelText('Quay lại'));
    await waitForPath('/profile');
    await waitFor(() => expect(screen.getByTestId('profile-display-name').props.children).toBe('Trần Thị Bình'));
    fireEvent.press(screen.getByLabelText('Nhà'));
    await waitForPath('/');
    expect(await screen.findByText('Trần Thị Bình')).toBeTruthy();
  });

  it('họ tên trống → "Vui lòng nhập họ và tên.", không gọi API', async () => {
    await openInfoFromHome();
    fireEvent.press(screen.getByLabelText('Sửa họ và tên'));
    await screen.findByText(NAME_TITLE);

    fireEvent.changeText(screen.getByLabelText('Họ và tên'), '   ');
    fireEvent.press(screen.getByLabelText('Lưu'));

    expect(screen.getByText(ErrorMessage.profile.fullNameRequired)).toBeTruthy();
    expect(putInfoCalls()).toHaveLength(0);
  });

  it('số đã có tài khoản khác dùng → form vẫn mở + câu lỗi của máy chủ; mở lại form thì lỗi cũ biến mất', async () => {
    addOtherUser(env.backend, { email: 'binh@soquy.example', fullName: 'Bình' }).phoneNumber = '0912345678';
    await openInfoFromHome();
    fireEvent.press(screen.getByLabelText('Sửa số điện thoại'));
    await screen.findByText(PHONE_TITLE);

    fireEvent.changeText(screen.getByLabelText('Số điện thoại'), '0912345678');
    fireEvent.press(screen.getByLabelText('Lưu'));

    expect(await findBanner(ErrorMessage.auth.phoneNumberAlreadyExists)).toBeTruthy();
    expect(screen.getByText(PHONE_TITLE)).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Hủy'));
    await waitFor(() => expect(screen.queryByText(PHONE_TITLE)).toBeNull());
    fireEvent.press(screen.getByLabelText('Sửa số điện thoại'));
    await screen.findByText(PHONE_TITLE);
    expect(screen.queryByText(`⚠️ ${ErrorMessage.auth.phoneNumberAlreadyExists}`)).toBeNull();
  });

  it('"Hủy" đóng form, không lưu', async () => {
    await openInfoFromHome();
    fireEvent.press(screen.getByLabelText('Sửa họ và tên'));
    await screen.findByText(NAME_TITLE);

    fireEvent.changeText(screen.getByLabelText('Họ và tên'), 'Khác');
    fireEvent.press(screen.getByLabelText('Hủy'));

    await waitFor(() => expect(screen.queryByText(NAME_TITLE)).toBeNull());
    expect(screen.getByText('Nguyễn Thị Minh Anh')).toBeTruthy();
    expect(putInfoCalls()).toHaveLength(0);
  });
});

describe('Đổi ảnh đại diện', () => {
  it('chọn ảnh (cắt vuông) → PUT /User/avatar multipart → avatar (đường dẫn tương đối, ghép origin) hiện ở Hồ sơ và Home', async () => {
    await openProfileFromHome();
    nextLibraryPick([makePickedAsset({ uri: 'file:///avatar.jpg' })]);

    fireEvent.press(screen.getByLabelText('Đổi ảnh đại diện'));

    await waitFor(() => expect(env.backend.callsTo('PUT', /^\/User\/avatar$/)).toHaveLength(1));
    const picker = jest.requireMock('expo-image-picker');
    expect(picker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, aspect: [1, 1] })
    );
    const avatarUrl = await waitFor(() => {
      const url = env.backend.users.get(EMAIL)!.avatarUrl;
      expect(url).toBeTruthy();
      return url!;
    });

    fireEvent.press(screen.getByLabelText('Nhà'));
    await waitForPath('/');
    await waitFor(() =>
      expect(
        screen.UNSAFE_root.findAll((n: { props: { source?: { uri?: string } } }) => n.props.source?.uri === resolveMediaUrl(avatarUrl)).length
      ).toBeGreaterThan(0)
    );
  });

  it('huỷ chọn ảnh → không tải lên', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Đổi ảnh đại diện'));

    await waitFor(() =>
      expect(jest.requireMock('expo-image-picker').launchImageLibraryAsync).toHaveBeenCalled()
    );
    expect(env.backend.callsTo('PUT', /^\/User\/avatar$/)).toHaveLength(0);
  });

  it('từ chối quyền thư viện ảnh → thông báo cần quyền', async () => {
    denyPhotoPermission();
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Đổi ảnh đại diện'));

    expect(await findBanner(ErrorMessage.profile.avatarPermissionDenied)).toBeTruthy();
  });

  it('tải ảnh lỗi → "Tải ảnh lên thất bại..."', async () => {
    env.backend.failNext('PUT', /^\/User\/avatar$/, { status: 500 });
    await openProfileFromHome();
    nextLibraryPick([makePickedAsset()]);

    fireEvent.press(screen.getByLabelText('Đổi ảnh đại diện'));

    expect(await findBanner(ErrorMessage.profile.avatarUploadFailed)).toBeTruthy();
  });
});

describe('Cài đặt → Đổi mật khẩu', () => {
  async function openChangePassword() {
    await openProfileFromHome();
    fireEvent.press(screen.getByTestId('profile-change-password'));
    // Popup form giữa màn ngay trên Hồ sơ — không chuyển màn
    await screen.findByTestId('change-password-modal');
    expect(screen.getByLabelText('Mật khẩu hiện tại')).toBeTruthy();
    await waitForPath('/profile');
  }

  function fill(current: string, next: string, confirm = next) {
    fireEvent.changeText(screen.getByLabelText('Mật khẩu hiện tại'), current);
    fireEvent.changeText(screen.getByLabelText('Mật khẩu mới'), next);
    fireEvent.changeText(screen.getByLabelText('Nhập lại mật khẩu mới'), confirm);
    fireEvent.press(screen.getByTestId('change-password-submit'));
  }

  it('đúng mật khẩu cũ → popup báo đổi thành công, "Xong" đóng popup, VẪN đăng nhập', async () => {
    await openChangePassword();

    fill('Matkhau123', 'MoiMoi456');

    // Form chuyển thành thông báo thành công (không còn toast)
    expect(await screen.findByTestId('change-password-success')).toBeTruthy();
    expect(screen.getByText('Đổi mật khẩu thành công')).toBeTruthy();
    expect(screen.getByText(ErrorMessage.changePassword.successDetail)).toBeTruthy();
    expect(screen.queryByTestId('change-password-modal')).toBeNull();
    expect(env.backend.users.get(EMAIL)!.password).toBe('MoiMoi456');

    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));
    expect(screen.queryByTestId('change-password-success')).toBeNull();
    await waitForPath('/profile');
    expect(await getAuthToken()).toBeTruthy();
  });

  it('đổi xong rồi mở lại → hiện form trống, không còn thông báo cũ', async () => {
    await openChangePassword();
    fill('Matkhau123', 'MoiMoi456');
    await screen.findByTestId('change-password-success');
    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));

    fireEvent.press(screen.getByTestId('profile-change-password'));
    expect(await screen.findByTestId('change-password-modal')).toBeTruthy();
    expect(screen.getByLabelText('Mật khẩu hiện tại').props.value).toBe('');
  });

  it('"Hủy" rồi mở lại → dữ liệu đã nhập được xoá', async () => {
    await openChangePassword();
    fireEvent.changeText(screen.getByLabelText('Mật khẩu hiện tại'), 'Matkhau123');
    fireEvent.press(screen.getByTestId('change-password-cancel'));
    expect(screen.queryByTestId('change-password-modal')).toBeNull();

    fireEvent.press(screen.getByTestId('profile-change-password'));
    expect((await screen.findByLabelText('Mật khẩu hiện tại')).props.value).toBe('');
  });

  it('kiểm tra trên máy: thiếu mật khẩu cũ, mật khẩu yếu, nhập lại không khớp → không gọi máy chủ', async () => {
    await openChangePassword();

    fill('', 'abc', 'xyz');

    expect(screen.getByText(ErrorMessage.changePassword.currentRequired)).toBeTruthy();
    expect(screen.getByText(ErrorMessage.register.passwordTooShort)).toBeTruthy();
    expect(screen.getByText(ErrorMessage.changePassword.confirmMismatch)).toBeTruthy();
    expect(env.backend.users.get(EMAIL)!.password).toBe('Matkhau123');
  });

  it('sai mật khẩu cũ → báo dưới ô "Mật khẩu hiện tại", popup vẫn mở, không bị đăng xuất', async () => {
    await openChangePassword();

    fill('SaiRoi123', 'MoiMoi456');

    expect(await screen.findByText(ErrorMessage.auth.currentPasswordIncorrect)).toBeTruthy();
    expect(screen.getByTestId('change-password-modal')).toBeTruthy();
    expect(screen.queryByTestId('change-password-success')).toBeNull();
    expect(env.backend.users.get(EMAIL)!.password).toBe('Matkhau123');
    expect(await getAuthToken()).toBeTruthy();
  });

  it('tài khoản Google chưa có mật khẩu → "Đặt mật khẩu", không hỏi mật khẩu cũ', async () => {
    env.backend.users.get(EMAIL)!.password = '';
    await openProfileFromHome();
    fireEvent.press(screen.getByTestId('profile-change-password'));
    expect(await screen.findByText(ErrorMessage.changePassword.googleHint)).toBeTruthy();
    expect(screen.queryByLabelText('Mật khẩu hiện tại')).toBeNull();

    fireEvent.changeText(screen.getByLabelText('Mật khẩu mới'), 'MoiMoi456');
    fireEvent.changeText(screen.getByLabelText('Nhập lại mật khẩu mới'), 'MoiMoi456');
    // Nút gửi trong popup (dòng Cài đặt phía sau cũng tên "Đặt mật khẩu")
    expect(screen.getByTestId('change-password-submit').props.accessibilityLabel).toBe('Đặt mật khẩu');
    fireEvent.press(screen.getByTestId('change-password-submit'));

    await waitFor(() => expect(env.backend.users.get(EMAIL)!.password).toBe('MoiMoi456'));
    expect(await screen.findByText('Đặt mật khẩu thành công')).toBeTruthy();
    expect(screen.getByText(ErrorMessage.changePassword.setSuccess)).toBeTruthy();
  });
});

describe('Cài đặt → Ngôn ngữ', () => {
  it('chọn English → Hồ sơ, thanh tab và Trang chủ đổi sang tiếng Anh ngay; lưu lựa chọn', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByTestId('profile-language'));
    fireEvent.press(screen.getByRole('button', { name: 'English' }));
    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));

    expect(await screen.findByText('Settings')).toBeTruthy();
    expect(useLanguageStore.getState().language).toBe('en');

    // Thanh tab nổi + Trang chủ
    fireEvent.press(screen.getByLabelText('Home'));
    await waitForPath('/');
    expect(await screen.findByLabelText('Open profile')).toBeTruthy();
    expect(screen.getAllByText('Home').length).toBeGreaterThan(0);
    expect(screen.queryByText('Trang chủ')).toBeNull();
  });
});

describe('Đăng xuất', () => {
  it('Đăng xuất → hỏi lại → "Huỷ" giữ nguyên phiên, không gọi máy chủ', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Đăng xuất'));
    await expectConfirmDialog('Đăng xuất', ErrorMessage.profile.logoutConfirm);
    await pressConfirmButton('Huỷ');

    expect(env.backend.callsTo('POST', /^\/auth\/logout$/)).toHaveLength(0);
    expect(await getAuthToken()).not.toBeNull();
  });

  it('Đăng xuất → xác nhận: thu hồi token ở máy chủ, xoá phiên trên máy, về màn Đăng nhập', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Đăng xuất'));
    await pressConfirmButton('Đăng xuất');

    await waitForPath('/auth/login');
    expect(env.backend.callsTo('POST', /^\/auth\/logout$/)).toHaveLength(1);
    expect(await getAuthToken()).toBeNull();
    expect(await getRefreshToken()).toBeNull();

    // Truy vấn tự làm mới chạy tiếp sau khi đăng xuất → không báo "Hết phiên", ở yên Đăng nhập
    await act(async () => {
      jest.advanceTimersByTime(120_000);
    });
    expect(env.alertSpy).not.toHaveBeenCalledWith('Hết phiên', expect.anything());
    expect(screen).toHavePathname('/auth/login');
  });

  it('mất mạng khi đăng xuất → vẫn xoá phiên trên máy và về màn Đăng nhập', async () => {
    await openProfileFromHome();
    env.backend.failNext('POST', /^\/auth\/logout$/, { status: 500 });

    fireEvent.press(screen.getByLabelText('Đăng xuất'));
    await pressConfirmButton('Đăng xuất');

    await waitForPath('/auth/login');
    expect(await getAuthToken()).toBeNull();
  });
});

describe('Xoá tài khoản', () => {
  beforeEach(() => {
    jest.spyOn(notify, 'showToast').mockImplementation(() => undefined);
  });
  const deleteCalls = () => env.backend.callsTo('DELETE', /^\/User$/);

  async function confirmAppleDeletion() {
    env.backend.appleLinked = true;
    await openProfileFromHome();
    fireEvent.press(screen.getByLabelText('Xoá tài khoản'));
    await pressConfirmButton('Xoá tài khoản');
  }

  it('Apple liên kết → gửi mã mới chỉ trong header DELETE', async () => {
    appleSignInAvailable();
    appleSignInReturns({ authorizationCode: 'fresh-code' });
    await confirmAppleDeletion();
    await waitForPath('/auth/login');
    expect(deleteCalls()[0].headers['x-apple-authorization-code']).toBe('fresh-code');
    expect(deleteCalls()[0].url).not.toContain('fresh-code');
  });

  it('huỷ xác nhận Apple → giữ phiên và tài khoản', async () => {
    appleSignInAvailable();
    appleSignInThrows({ code: 'ERR_REQUEST_CANCELED' });
    await confirmAppleDeletion();
    await waitFor(() => expect(jest.requireMock('expo-apple-authentication').signInAsync).toHaveBeenCalled());
    expect(deleteCalls()).toHaveLength(0);
    expect(await getAuthToken()).not.toBeNull();
    expect(screen).toHavePathname('/profile');
  });

  it('không thể thu hồi Apple → vẫn xoá và hướng dẫn thủ công', async () => {
    env.backend.appleRevocationRequired = true;
    await confirmAppleDeletion();
    await waitForPath('/auth/login');
    expect(deleteCalls()[0].headers['x-apple-authorization-code']).toBeUndefined();
    await waitFor(() => expect(JSON.stringify(env.alertSpy.mock.calls)).toContain('Apple'));
  });

  it('nút "Xoá tài khoản" đứng ngay TRÊN nút Đăng xuất', async () => {
    await openProfileFromHome();

    const buttons = screen.getAllByRole('button').map((b) => b.props.accessibilityLabel);
    const deleteIndex = buttons.indexOf('Xoá tài khoản');
    expect(deleteIndex).toBeGreaterThanOrEqual(0);
    expect(buttons[deleteIndex + 1]).toBe('Đăng xuất');
  });

  it('bấm → hỏi lại; "Huỷ" giữ nguyên tài khoản, không gọi máy chủ', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Xoá tài khoản'));
    await expectConfirmDialog('Xoá tài khoản', ErrorMessage.profile.deleteAccountConfirm);
    await pressConfirmButton('Huỷ');

    expect(deleteCalls()).toHaveLength(0);
    expect(env.backend.users.has(EMAIL)).toBe(true);
    expect(await getAuthToken()).not.toBeNull();
  });

  it('xác nhận → máy chủ xoá hẳn người dùng (không đụng người khác); xoá phiên trên máy, về Đăng nhập', async () => {
    const other = addOtherUser(env.backend, { email: 'binh@soquy.example', fullName: 'Trần Bình' });
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Xoá tài khoản'));
    await pressConfirmButton('Xoá tài khoản');

    await waitForPath('/auth/login');
    expect(deleteCalls()).toHaveLength(1);
    expect(env.backend.users.has(EMAIL)).toBe(false);
    expect(env.backend.users.has(other.email)).toBe(true);
    expect(await getAuthToken()).toBeNull();
    expect(await getRefreshToken()).toBeNull();
    expect(notify.showToast).toHaveBeenCalledWith(ErrorMessage.profile.accountDeleted);
  });

  it('máy chủ lỗi → báo lỗi, GIỮ phiên và ở lại Hồ sơ để thử lại', async () => {
    await openProfileFromHome();
    env.backend.failNext('DELETE', /^\/User$/, { status: 500 });

    fireEvent.press(screen.getByLabelText('Xoá tài khoản'));
    await pressConfirmButton('Xoá tài khoản');

    await waitFor(() => expect(deleteCalls()).toHaveLength(1));
    await waitFor(() => expect(notify.showToast).toHaveBeenCalledWith(ErrorMessage.system.server));
    expect(env.backend.users.has(EMAIL)).toBe(true);
    expect(await getAuthToken()).not.toBeNull();
    expect(screen).toHavePathname('/profile');
  });
});

describe('Giao diện — chỉ nền kem (B+)', () => {
  it('không còn dòng "Giao diện"; thanh tab dùng bảng kem kể cả khi store cũ lưu "Tối"', async () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { lightColors } = require('@/design/palettes');
    await openProfileFromHome();

    expect(screen.queryByTestId('profile-theme')).toBeNull();
    const profileLabel = screen.getByTestId('tab-profile-pill').findAllByType(Text).at(-1);
    expect(JSON.stringify(profileLabel?.props.style)).toContain(lightColors.brand.onAccent);
  });
});
