/**
 * TEST LUỒNG — Tạo tài khoản lần đầu (US1): Google / Apple → máy chủ tạo tài khoản ngay → danh sách quỹ trống, có báo
 * "tài khoản mới". Không có bước xác nhận. Số trong ngoặc là kịch bản ở specs/002-dang-ky-dang-nhap/quickstart.md.
 */
import '@/testing/flow/flowMocks';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderApp } from '@/testing/flow/renderApp';
import {
  appleAccountChosen,
  appleSignInAvailable,
  appleSignInThrows,
  findBanner,
  googleAccountChosen,
  googleSignInReturns,
  setupFlowEnv,
  storedTokens,
  teardownFlowEnv,
  waitForPath,
  type FlowEnv,
} from '@/testing/flow/flowHelpers';
import { DEFAULT_FULL_NAME, LEGAL_VERSION, VALID_APPLE_TOKEN, VALID_GOOGLE_TOKEN } from '@/testing/flow/fakeBackend';
import { useNewAccountNoticeStore } from '@/store/auths/newAccountNoticeStore';
import { useLegalDocumentStore } from '@/store/business/legalDocumentStore';

let env: FlowEnv;
beforeEach(async () => {
  env = await setupFlowEnv();
});
afterEach(teardownFlowEnv);

const loginCalls = () => env.backend.callsTo('POST', /^\/auth\/login\/(google|apple)$/);
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));
const notice = () => screen.findByTestId('new-account-notice');

async function signInWith(provider: 'Google' | 'Apple' = 'Google') {
  renderApp('/auth/login');
  if (provider === 'Google') googleAccountChosen();
  fireEvent.press(await screen.findByRole('button', { name: `Tiếp tục với ${provider}` }));
  await waitForPath('/');
}

describe('Màn đăng nhập', () => {
  it('chỉ có Google và Apple; không còn mật khẩu, quên mật khẩu, đăng ký riêng', async () => {
    renderApp('/auth/login');
    expect(await screen.findByRole('header', { name: 'Cả nhóm cùng biết tiền đi đâu' })).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.props.accessibilityLabel)).toEqual([
      'Tiếp tục với Google',
      'Tiếp tục với Apple',
      // Chỉ có ở bản phát triển (`__DEV__`), xem demoSignIn.flow.test.tsx
      'Vào thử (dữ liệu giả)',
    ]);
    expect(screen.queryByText(/mật khẩu\?/i)).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('(US1.4) dòng đồng ý có hai link mở đúng trang; đóng bảng là về lại màn đăng nhập', async () => {
    renderApp('/auth/login');
    const line = await screen.findByTestId('legal-agreement-text');
    expect(line).toHaveTextContent(
      'Bằng cách tiếp tục bạn đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư'
    );

    fireEvent.press(within(line).getByRole('link', { name: 'Điều khoản sử dụng' }));
    expect(useLegalDocumentStore.getState().doc).toBe('terms');
    act(() => useLegalDocumentStore.getState().close());

    fireEvent.press(within(line).getByRole('link', { name: 'Chính sách quyền riêng tư' }));
    expect(useLegalDocumentStore.getState().doc).toBe('privacy');
    act(() => useLegalDocumentStore.getState().close());

    expect(screen).toHavePathname('/auth/login');
    // Đọc văn bản không gọi đăng nhập, không tạo gì
    expect(loginCalls()).toHaveLength(0);
    expect(env.backend.users.size).toBe(0);
  });
});

describe('Tạo tài khoản bằng Google', () => {
  it('(1) chọn tài khoản → tạo ngay, vào danh sách quỹ trống, lưu phiên và bản điều khoản hiện hành', async () => {
    await signInWith('Google');

    expect(loginCalls().map((c) => c.body)).toEqual([{ token: VALID_GOOGLE_TOKEN }]);
    expect(env.backend.callsTo('POST', /^\/auth\/register\//)).toHaveLength(0);
    expect((await storedTokens()).accessToken).toBeTruthy();
    const [user] = [...env.backend.users.values()];
    expect(user).toMatchObject({ fullName: 'Người Dùng Google', legalAcceptedVersion: LEGAL_VERSION });

    expect(await screen.findByText('Người Dùng Google')).toBeTruthy();
    expect(await screen.findByText('Tạo quỹ đầu tiên')).toBeTruthy();
    expect(screen.queryByTestId('legal-consent-gate')).toBeNull();
    // Back không đưa về màn đăng nhập
    expect(router.canGoBack()).toBe(false);
  });

  it('(FR-010) báo "tài khoản mới" ở trang chủ; đóng thì mất', async () => {
    await signInWith('Google');

    const box = await notice();
    expect(within(box).getByText('Đã tạo tài khoản mới bằng Google')).toBeTruthy();
    expect(
      within(box).getByText(
        'Nếu bạn từng dùng Sổ Quỹ bằng cách khác, hãy đăng xuất rồi chọn lại cách cũ để thấy các quỹ của mình.'
      )
    ).toBeTruthy();

    press('Đóng thông báo');
    await waitFor(() => expect(screen.queryByTestId('new-account-notice')).toBeNull());
    expect(useNewAccountNoticeStore.getState().provider).toBeNull();
  });

  it('(5) bấm "Tiếp tục với Google" liên tục → một lần gọi, một tài khoản', async () => {
    renderApp('/auth/login');
    googleAccountChosen();
    const button = await screen.findByRole('button', { name: 'Tiếp tục với Google' });
    fireEvent.press(button);
    fireEvent.press(button);
    fireEvent.press(button);

    await waitForPath('/');
    expect(loginCalls()).toHaveLength(1);
    expect(env.backend.users.size).toBe(1);
  });

  it('Google không có tên → tên tạm "Thành viên mới"', async () => {
    env.backend.identities.set(VALID_GOOGLE_TOKEN, { provider: 'google', sub: 'g-2', email: 'lan@gmail.com', name: '  ' });
    await signInWith('Google');
    expect(await screen.findByText(DEFAULT_FULL_NAME)).toBeTruthy();
  });
});

describe('Tạo tài khoản bằng Apple (iOS)', () => {
  it('(4) Apple ẩn email, có tên → gửi tên và nonce, tài khoản mang tên đó', async () => {
    appleAccountChosen({ fullName: { givenName: 'Anh', familyName: 'Minh' } });
    await signInWith('Apple');

    expect(loginCalls()[0].body).toEqual({
      identityToken: VALID_APPLE_TOKEN,
      nonce: expect.any(String),
      fullName: 'Minh Anh',
    });
    expect(await screen.findByText('Minh Anh')).toBeTruthy();
    expect(within(await notice()).getByText('Đã tạo tài khoản mới bằng Apple')).toBeTruthy();
  });

  it('(4) Apple không đưa tên (đã cấp quyền từ trước) → không gửi fullName, tên tạm "Thành viên mới"', async () => {
    env.backend.identities.set(VALID_APPLE_TOKEN, { provider: 'apple', sub: 'a-2', email: '', name: '' });
    appleAccountChosen();
    await signInWith('Apple');

    expect(loginCalls()[0].body).not.toHaveProperty('fullName');
    expect(await screen.findByText(DEFAULT_FULL_NAME)).toBeTruthy();
  });
});

describe('Lỗi ở bước chọn tài khoản', () => {
  it('(7) huỷ ở bảng Google, Apple → không báo lỗi, không gọi máy chủ, không tạo gì, bấm lại được', async () => {
    renderApp('/auth/login');
    googleSignInReturns({ type: 'cancelled' });
    fireEvent.press(await screen.findByRole('button', { name: 'Tiếp tục với Google' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tiếp tục với Apple' })).toBeEnabled());

    appleSignInAvailable();
    appleSignInThrows({ code: 'ERR_REQUEST_CANCELED' });
    press('Tiếp tục với Apple');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Tiếp tục với Google' })).toBeEnabled());

    expect(screen.queryByTestId('error-banner')).toBeNull();
    expect(env.alertSpy).not.toHaveBeenCalled();
    expect(loginCalls()).toHaveLength(0);
    expect(env.backend.users.size).toBe(0);
    expect(await storedTokens()).toEqual({ accessToken: null, refreshToken: null });
  });

  it('(6) mất mạng khi đăng nhập → khối lỗi trên màn, không Alert, không tạo gì; có mạng thì vào được', async () => {
    renderApp('/auth/login');
    env.backend.goOffline();
    googleAccountChosen();
    fireEvent.press(await screen.findByRole('button', { name: 'Tiếp tục với Google' }));

    expect(await findBanner('Kiểm tra mạng rồi thử lại.')).toBeTruthy();
    expect(screen.getByText('Chưa đăng nhập được')).toBeTruthy();
    expect(env.alertSpy).not.toHaveBeenCalled();
    expect(env.backend.users.size).toBe(0);

    env.backend.goOnline();
    googleAccountChosen();
    press('Tiếp tục với Google');
    await waitForPath('/');
  });

  it('(16) 1002 và 1025 ở bước đăng nhập nêu đúng tên nhà cung cấp', async () => {
    renderApp('/auth/login');
    googleAccountChosen('token-la');
    fireEvent.press(await screen.findByRole('button', { name: 'Tiếp tục với Google' }));
    expect(await findBanner('Không xác nhận được tài khoản Google. Hãy thử lại.')).toBeTruthy();

    env.backend.failNext('POST', /^\/auth\/login\/apple$/, { status: 503, errorCode: 1025 });
    appleAccountChosen();
    press('Tiếp tục với Apple');
    expect(await findBanner('Apple đang gặp sự cố. Hãy thử lại sau ít phút.')).toBeTruthy();
  });

  it('không tạo được tài khoản (422 / 1007) → báo lỗi trên màn, thử lại được', async () => {
    env.backend.failNext('POST', /^\/auth\/login\/google$/, { status: 422, errorCode: 1007 });
    renderApp('/auth/login');
    googleAccountChosen();
    fireEvent.press(await screen.findByRole('button', { name: 'Tiếp tục với Google' }));
    expect(await findBanner('Đăng ký tài khoản thất bại.')).toBeTruthy();

    googleAccountChosen();
    press('Tiếp tục với Google');
    await waitForPath('/');
  });

  it('tham số notice lạ → bỏ qua, không hiện chữ từ bên ngoài', async () => {
    renderApp('/auth/login?notice=Ban+da+trung+thuong');
    expect(await screen.findByRole('button', { name: 'Tiếp tục với Google' })).toBeTruthy();
    expect(screen.queryByTestId('error-banner')).toBeNull();
    expect(screen.queryByText(/trung thuong/)).toBeNull();
  });

  it('màn xác nhận cũ không còn: notice=expired cũ bị bỏ qua', async () => {
    renderApp('/auth/login?notice=expired');
    expect(await screen.findByRole('button', { name: 'Tiếp tục với Google' })).toBeTruthy();
    expect(screen.queryByTestId('error-banner')).toBeNull();
  });
});
