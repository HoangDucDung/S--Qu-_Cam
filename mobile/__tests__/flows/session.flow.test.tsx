/**
 * TEST LUỒNG — Phiên đăng nhập & làm mới token (lib/apiClient.ts + useForceLogout)
 *
 * Access token hết hạn → app tự refresh rồi gọi lại request gốc, người dùng không nhận ra.
 * Refresh token cũng hỏng → xoá phiên, báo "Hết phiên", đưa về màn Đăng nhập.
 */
import '@/testing/flow/flowMocks';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { renderApp } from '@/testing/flow/renderApp';
import {
  DEFAULT_EMAIL,
  expectAlert,
  setupFlowEnv,
  signedInAs,
  storedTokens,
  teardownFlowEnv,
  waitForPath,
  type FlowEnv,
} from '@/testing/flow/flowHelpers';
import { useAuthStore } from '@/store/auths/authStore';
import { fetchMyProfile } from '@/lib/api/business/business';

let env: FlowEnv;
beforeEach(async () => {
  env = await setupFlowEnv();
});
afterEach(teardownFlowEnv);

describe('Làm mới access token', () => {
  it('access token hết hạn khi mở app → tự refresh, Home vẫn tải đủ dữ liệu, lưu cặp token mới', async () => {
    const old = await signedInAs(env.backend, { fullName: 'Đỗ Quốc Huy' });
    env.backend.expireAccessTokens();

    renderApp('/');

    expect(await screen.findByText(/Đỗ Quốc Huy/)).toBeTruthy();

    const refreshCalls = env.backend.callsTo('POST', /^\/auth\/refresh-token$/);
    // Gửi kèm access token cũ để backend đối chiếu cặp
    expect(refreshCalls[0].body).toEqual({
      accessToken: old.accessToken,
      refreshToken: old.refreshToken,
    });
    const tokens = await storedTokens();
    expect(tokens.accessToken).not.toBe(old.accessToken);
    expect(tokens.refreshToken).not.toBe(old.refreshToken);
    expect(screen).toHavePathname('/');
  });

  it('nhiều request cùng nhận 401 → chỉ refresh MỘT lần, các request còn lại xếp hàng rồi gọi lại', async () => {
    await signedInAs(env.backend);
    env.backend.expireAccessTokens();

    const profiles = await Promise.all([fetchMyProfile(), fetchMyProfile(), fetchMyProfile()]);

    expect(profiles).toHaveLength(3);
    expect(env.backend.callsTo('POST', /^\/auth\/refresh-token$/)).toHaveLength(1);
    // 3 lần bị 401 + 3 lần gọi lại
    expect(env.backend.callsTo('GET', /^\/User$/)).toHaveLength(6);
  });
});

describe('Hết phiên (refresh token hỏng) → đăng xuất bắt buộc', () => {
  it('refresh thất bại → xoá token + authStore, Alert "Hết phiên", về màn Đăng nhập', async () => {
    await signedInAs(env.backend);
    env.backend.expireAccessTokens();
    env.backend.revokeRefreshTokens();
    useAuthStore.setState({ isAuthenticated: true, user: null });

    renderApp('/');

    await waitForPath('/auth/login');
    expectAlert(env.alertSpy, 'Hết phiên', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
    expect(await storedTokens()).toEqual({ accessToken: null, refreshToken: null });
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  // Cả hai lối vào: qua Trang chủ, và mở thẳng màn bằng link sâu (không đi qua nhóm tab)
  it.each(['/', '/profile-info'])('phiên hết hạn GIỮA CHỪNG khi đang ở %s → về Login', async (start) => {
    await signedInAs(env.backend);
    renderApp(start);
    if (start === '/') {
      fireEvent.press(await screen.findByLabelText('Mở hồ sơ'));
      fireEvent.press(await screen.findByTestId('profile-info-row'));
    }
    fireEvent.press(await screen.findByLabelText('Sửa họ và tên'));
    fireEvent.changeText(screen.getByLabelText('Họ và tên'), 'Tên Mới');

    env.backend.expireAccessTokens();
    env.backend.revokeRefreshTokens();
    await act(async () => {
      fireEvent.press(screen.getByLabelText('Lưu'));
    });

    await waitForPath('/auth/login');
    expectAlert(env.alertSpy, 'Hết phiên');
    // Thao tác không được ghi lên máy chủ
    expect(env.backend.users.get(DEFAULT_EMAIL)!.fullName).toBe('Nguyễn Văn An');
  });

  it('không có refresh token trong máy → không gọi refresh, đá về Login luôn', async () => {
    await signedInAs(env.backend);
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    await AsyncStorage.removeItem('soquy_refresh_token');
    env.backend.expireAccessTokens();

    renderApp('/');

    await waitForPath('/auth/login');
    expect(env.backend.callsTo('POST', /^\/auth\/refresh-token$/)).toHaveLength(0);
  });
});

describe('Token được đính kèm đúng', () => {
  it('mọi request Business API gửi header Authorization: Bearer <accessToken>', async () => {
    const { accessToken } = await signedInAs(env.backend);

    renderApp('/');
    await waitFor(() => expect(env.backend.callsTo('GET', /^\/User$/).length).toBeGreaterThan(0));

    env.backend.requests
      .filter((r) => r.service === 'business')
      .forEach((r) => expect(r.headers.authorization).toBe(`Bearer ${accessToken}`));
  });
});
