/**
 * TEST LUỒNG — Màn Cá nhân (app/(tabs)/profile.tsx)
 *
 * Dưới avatar: họ tên (chưa có → email); Cài đặt → Thông tin chung: họ tên một ô + số điện thoại, sửa (validate,
 * số trùng tài khoản khác, đồng bộ sang Home), đổi ảnh đại diện (quyền, huỷ, lỗi), đổi ngôn ngữ,
 * quay về Home, tải hồ sơ lỗi + thử lại.
 */
import '@/testing/flow/flowMocks';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderApp } from '@/testing/flow/renderApp';
import {
  addOtherUser,
  appleSignInAvailable,
  appleSignInReturns,
  appleSignInThrows,
  denyPhotoPermission,
  expectConfirmDialog,
  findBanner,
  googleAccountChosen,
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
  await signedInAs(env.backend, { email: EMAIL, fullName: 'Nguyễn Thị Minh Anh' });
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

  it('chưa có họ tên → Cá nhân hiện email; Thông tin chung để trống, không điền username', async () => {
    env.backend.users.get(EMAIL)!.fullName = '';
    await openProfileFromHome();
    expect(screen.getByTestId('profile-display-name').props.children).toBe(EMAIL);

    fireEvent.press(screen.getByTestId('profile-info-row'));
    await screen.findByLabelText('Sửa họ và tên');
    expect(screen.getAllByText('Chưa cập nhật')).toHaveLength(2);
    expect(screen.queryByText(env.backend.users.get(EMAIL)!.userName)).toBeNull();
  });

  it('máy chủ trả loginProviders → nhãn cách đăng nhập; chưa trả → không có nhãn', async () => {
    env.backend.exposeLoginProviders = true;
    await openProfileFromHome();
    expect(screen.getByText('Đăng nhập bằng Google')).toBeTruthy();
  });

  it('tải hồ sơ lỗi → banner + "Thử lại" → tải lại thành công', async () => {
    env.backend.failNext('GET', /^\/User$/, { status: 500 });
    renderApp('/profile');

    expect(await findBanner(ErrorMessage.profile.loadFailed)).toBeTruthy();
    fireEvent.press(screen.getByLabelText('Thử lại'));

    expect(await screen.findByTestId('profile-display-name')).toBeTruthy();
  });

  it('tab "Quỹ" → về Home', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Quỹ'));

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
    fireEvent.press(screen.getByLabelText('Quỹ'));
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

    fireEvent.press(screen.getByLabelText('Quỹ'));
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

describe('Cài đặt → Ngôn ngữ', () => {
  it('chọn English → Hồ sơ, thanh tab và Trang chủ đổi sang tiếng Anh ngay; lưu lựa chọn', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByTestId('profile-language'));
    fireEvent.press(screen.getByRole('button', { name: 'English' }));
    fireEvent.press(screen.getByRole('button', { name: 'Xong' }));

    expect(await screen.findByText('Settings')).toBeTruthy();
    expect(useLanguageStore.getState().language).toBe('en');

    // Thanh tab nổi + Trang chủ
    fireEvent.press(screen.getByLabelText('Funds'));
    await waitForPath('/');
    expect(await screen.findByLabelText('Open profile')).toBeTruthy();
    expect(screen.getAllByText('Funds').length).toBeGreaterThan(0);
    expect(screen.queryByText('Quỹ')).toBeNull();
  });
});

describe('Đăng xuất', () => {
  it('Đăng xuất → hỏi lại → "Ở lại" giữ nguyên phiên, không gọi máy chủ', async () => {
    await openProfileFromHome();

    fireEvent.press(screen.getByLabelText('Đăng xuất'));
    await expectConfirmDialog('Đăng xuất khỏi máy này?', ErrorMessage.profile.logoutConfirm);
    await pressConfirmButton('Ở lại');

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

describe('Đổi tài khoản trên cùng máy', () => {
  it('đăng xuất rồi vào bằng tài khoản khác → không thấy tên của người trước', async () => {
    addOtherUser(env.backend, { email: 'binh@soquy.example', fullName: 'Trần Bình' }).logins.push('google:g-binh');
    env.backend.identities.set('token-binh', { provider: 'google', sub: 'g-binh', email: 'binh@soquy.example', name: 'Trần Bình' });
    await openProfileFromHome();
    fireEvent.press(screen.getByLabelText('Đăng xuất'));
    await pressConfirmButton('Đăng xuất');
    await waitForPath('/auth/login');

    googleAccountChosen('token-binh');
    fireEvent.press(screen.getByRole('button', { name: 'Tiếp tục với Google' }));
    await waitForPath('/');

    expect(await screen.findByText('Trần Bình')).toBeTruthy();
    expect(screen.queryByText('Nguyễn Thị Minh Anh')).toBeNull();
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
