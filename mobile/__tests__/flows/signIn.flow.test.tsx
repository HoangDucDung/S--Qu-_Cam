/**
 * TEST LUỒNG — Đăng nhập lại (US2) và mở lại app.
 */
import '@/testing/flow/flowMocks';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderApp } from '@/testing/flow/renderApp';
import {
  appleAccountChosen,
  flushTimers,
  googleAccountChosen,
  pressConfirmButton,
  setupFlowEnv,
  signedInAs,
  storedTokens,
  teardownFlowEnv,
  waitForPath,
  type FlowEnv,
} from '@/testing/flow/flowHelpers';
import { VALID_APPLE_TOKEN, VALID_GOOGLE_TOKEN } from '@/testing/flow/fakeBackend';

let env: FlowEnv;
beforeEach(async () => {
  env = await setupFlowEnv();
});
afterEach(teardownFlowEnv);

const tap = async (provider: 'Google' | 'Apple') =>
  fireEvent.press(await screen.findByRole('button', { name: `Tiếp tục với ${provider}` }));

describe('Mở app', () => {
  it('chưa có phiên → màn đăng nhập', async () => {
    renderApp('/');
    await waitForPath('/auth/login');
  });

  it('đã có phiên → vào thẳng danh sách quỹ, không gọi login', async () => {
    await signedInAs(env.backend, { fullName: 'Lê Thu Hà' });
    renderApp('/');
    expect(await screen.findByText('Lê Thu Hà')).toBeTruthy();
    expect(screen).toHavePathname('/');
    expect(env.backend.callsTo('POST', /login/)).toHaveLength(0);
  });

  it('mở lại app lúc mất mạng → vẫn vào app, vẫn giữ phiên', async () => {
    const tokens = await signedInAs(env.backend);
    env.backend.goOffline();
    renderApp('/');
    expect(await screen.findByText(/Không tải được danh sách quỹ/, {}, { timeout: 5000 })).toBeTruthy();
    await flushTimers();
    expect(screen).toHavePathname('/');
    expect(await storedTokens()).toEqual(tokens);
  });
});

describe('Người đã có tài khoản', () => {
  it('Google → vào thẳng app, không qua bước xác nhận; chọn lại tài khoản Google mỗi lần', async () => {
    env.backend.addUser({ email: 'google.user@gmail.com', fullName: 'Trần Bình', logins: ['google:g-1'] });
    renderApp('/auth/login');
    googleAccountChosen();
    await tap('Google');

    await waitForPath('/');
    expect(await screen.findByText('Trần Bình')).toBeTruthy();
    expect(env.backend.users.size).toBe(1);
    expect(screen.queryByTestId('new-account-notice')).toBeNull();
    expect(router.canGoBack()).toBe(false);
    const { GoogleSignin } = jest.requireMock('@react-native-google-signin/google-signin');
    expect(GoogleSignin.signOut.mock.invocationCallOrder.at(-1)).toBeLessThan(GoogleSignin.signIn.mock.invocationCallOrder.at(-1));
  });

  it('GET /User lỗi → vẫn vào app, hiện tên từ phản hồi đăng nhập', async () => {
    env.backend.addUser({ email: 'google.user@gmail.com', fullName: 'Trần Bình', logins: ['google:g-1'] });
    env.backend.failNext('GET', /^\/User$/, { status: 500, times: 5 });
    renderApp('/auth/login');
    googleAccountChosen();
    await tap('Google');

    await waitForPath('/');
    expect(await screen.findByText('Trần Bình')).toBeTruthy();
    expect((await storedTokens()).accessToken).toBeTruthy();
  });

  it('Apple cùng email đã xác minh → vào đúng tài khoản cũ', async () => {
    const user = env.backend.addUser({ email: 'binh@gmail.com', fullName: 'Trần Bình', logins: ['google:g-9'] });
    env.backend.identities.set(VALID_APPLE_TOKEN, { provider: 'apple', sub: 'a-9', email: 'binh@gmail.com', name: '' });
    renderApp('/auth/login');
    appleAccountChosen();
    await tap('Apple');

    await waitForPath('/');
    expect(await screen.findByText('Trần Bình')).toBeTruthy();
    expect(env.backend.users.size).toBe(1);
    expect(user.logins).toEqual(['google:g-9', 'apple:a-9']);
  });

  it('(US2.4) Apple ẩn email → tạo tài khoản mới, báo rõ là tài khoản mới bằng Apple', async () => {
    env.backend.addUser({ email: 'google.user@gmail.com', fullName: 'Trần Bình', logins: ['google:g-1'] });
    renderApp('/auth/login');
    appleAccountChosen();
    await tap('Apple');

    await waitForPath('/');
    expect(env.backend.users.size).toBe(2);
    expect(await screen.findByText('Đã tạo tài khoản mới bằng Apple')).toBeTruthy();
    expect(screen.queryByText('Trần Bình')).toBeNull();
  });

  it('đăng nhập tài khoản cũ → không báo "tài khoản mới"; đăng xuất thì báo của lần trước biến mất', async () => {
    env.backend.addUser({ email: 'google.user@gmail.com', fullName: 'Trần Bình', logins: ['google:g-1'] });
    renderApp('/auth/login');
    appleAccountChosen();
    await tap('Apple');
    expect(await screen.findByTestId('new-account-notice')).toBeTruthy();

    fireEvent.press(screen.getByLabelText('Chào Thành viên mới, mở hồ sơ'));
    fireEvent.press(await screen.findByTestId('profile-logout'));
    await pressConfirmButton('Đăng xuất');
    await waitForPath('/auth/login');

    googleAccountChosen();
    await tap('Google');
    await waitForPath('/');
    expect(await screen.findByText('Trần Bình')).toBeTruthy();
    expect(screen.queryByTestId('new-account-notice')).toBeNull();
  });
});

it('đăng xuất rồi vào bằng tài khoản khác → không thấy dữ liệu của người trước', async () => {
  await signedInAs(env.backend, { fullName: 'Người Trước' });
  env.backend.addUser({ email: 'google.user@gmail.com', fullName: 'Người Sau', logins: ['google:g-1'] });
  renderApp('/profile');
  expect(await screen.findByText('Người Trước')).toBeTruthy();
  fireEvent.press(screen.getByTestId('profile-logout'));
  await pressConfirmButton('Đăng xuất');
  await waitForPath('/auth/login');

  googleAccountChosen(VALID_GOOGLE_TOKEN);
  await tap('Google');
  await waitForPath('/');
  expect(screen.queryByText('Người Trước')).toBeNull();
  expect(await screen.findByText('Người Sau')).toBeTruthy();
  await waitFor(() => expect(screen.queryByText('Người Trước')).toBeNull());
});
