/**
 * TEST LUỒNG — Tạo tài khoản lần đầu (US1): Google / Apple → xác nhận tên + điều khoản → danh sách quỹ trống.
 * Số trong ngoặc là kịch bản ở specs/002-dang-ky-dang-nhap/quickstart.md.
 */
import '@/testing/flow/flowMocks';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderApp } from '@/testing/flow/renderApp';
import {
  appleAccountChosen,
  appleSignInAvailable,
  appleSignInThrows,
  findBanner,
  googleAccountChosen,
  googleSignInReturns,
  queryBanner,
  setupFlowEnv,
  storedTokens,
  teardownFlowEnv,
  waitForPath,
  type FlowEnv,
} from '@/testing/flow/flowHelpers';
import { LEGAL_VERSION, VALID_APPLE_TOKEN, VALID_GOOGLE_TOKEN } from '@/testing/flow/fakeBackend';
import { usePendingSignUpStore } from '@/store/auths/pendingSignUpStore';
import { useLegalDocumentStore } from '@/store/business/legalDocumentStore';

let env: FlowEnv;
beforeEach(async () => {
  env = await setupFlowEnv();
});
afterEach(teardownFlowEnv);

const registerCalls = () => env.backend.callsTo('POST', /^\/auth\/register\/(google|apple)$/);
const loginCalls = () => env.backend.callsTo('POST', /^\/auth\/login\/(google|apple)$/);
const nameInput = () => screen.getByLabelText('Tên hiển thị');
const termsBox = () => screen.getByRole('checkbox');
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

async function openConfirm(provider: 'Google' | 'Apple' = 'Google') {
  renderApp('/auth/login');
  if (provider === 'Google') googleAccountChosen();
  fireEvent.press(await screen.findByRole('button', { name: `Tiếp tục với ${provider}` }));
  await waitForPath('/auth/confirm-account');
}

describe('Màn đăng nhập', () => {
  it('chỉ có Google và Apple; không còn mật khẩu, quên mật khẩu, đăng ký riêng', async () => {
    renderApp('/auth/login');
    expect(await screen.findByRole('header', { name: 'Cả nhóm cùng biết tiền đi đâu' })).toBeTruthy();
    expect(screen.getAllByRole('button').map((b) => b.props.accessibilityLabel)).toEqual([
      'Tiếp tục với Google',
      'Tiếp tục với Apple',
    ]);
    expect(screen.queryByText(/mật khẩu\?/i)).toBeNull();
  });
});

describe('Tạo tài khoản bằng Google', () => {
  it('(1) tên điền sẵn, ô điều khoản trống → tạo → vào danh sách quỹ trống, lưu phiên và bản điều khoản', async () => {
    await openConfirm();

    expect(screen.getByText('Đang dùng Google')).toBeTruthy();
    expect(screen.getByText('google.user@gmail.com')).toBeTruthy();
    expect(nameInput().props.value).toBe('Người Dùng Google');
    expect(termsBox().props.accessibilityState).toMatchObject({ checked: false });
    // Chưa tạo gì, chưa lưu gì trước khi người dùng xác nhận
    expect(env.backend.users.size).toBe(0);
    expect(await storedTokens()).toEqual({ accessToken: null, refreshToken: null });

    fireEvent.changeText(nameInput(), '  Minh Anh ');
    fireEvent.press(termsBox());
    press('Tạo tài khoản');

    await waitForPath('/');
    expect(registerCalls().map((c) => c.body)).toEqual([
      { token: VALID_GOOGLE_TOKEN, fullName: 'Minh Anh', acceptedLegalVersion: LEGAL_VERSION },
    ]);
    expect(loginCalls()[0].body).toEqual({ token: VALID_GOOGLE_TOKEN });
    expect((await storedTokens()).accessToken).toBeTruthy();
    expect(await screen.findByText('Minh Anh')).toBeTruthy();
    expect(screen.getByText('Tạo quỹ đầu tiên')).toBeTruthy();
    expect(screen.queryByTestId('legal-consent-gate')).toBeNull();
    expect(usePendingSignUpStore.getState().pending).toBeNull();
    // Back không đưa về đăng nhập hay bước xác nhận
    expect(router.canGoBack()).toBe(false);
  });

  it('(2) tên toàn dấu cách + chưa đồng ý → hai câu lỗi cùng lúc, không gọi máy chủ; sửa ô nào hết lỗi ô đó', async () => {
    await openConfirm();
    fireEvent.changeText(nameInput(), '   ');
    press('Tạo tài khoản');

    expect(await screen.findByText('Bạn chưa nhập tên hiển thị')).toBeTruthy();
    expect(screen.getByText('Bạn cần đồng ý để tạo tài khoản')).toBeTruthy();
    expect(registerCalls()).toHaveLength(0);

    fireEvent.changeText(nameInput(), 'An');
    expect(screen.queryByText('Bạn chưa nhập tên hiển thị')).toBeNull();
    expect(screen.getByText('Bạn cần đồng ý để tạo tài khoản')).toBeTruthy();
    fireEvent.press(termsBox());
    expect(screen.queryByText('Bạn cần đồng ý để tạo tài khoản')).toBeNull();
  });

  it.each(['Quay lại', 'Chọn cách đăng nhập khác'])('(3) "%s" → về đăng nhập, không tạo, quên thông tin đang chờ', async (button) => {
    await openConfirm();
    expect(usePendingSignUpStore.getState().pending).not.toBeNull();
    press(button);

    await waitForPath('/auth/login');
    await waitFor(() => expect(usePendingSignUpStore.getState().pending).toBeNull());
    expect(registerCalls()).toHaveLength(0);
    expect(env.backend.users.size).toBe(0);
  });

  it('(5) bấm "Tạo tài khoản" liên tục → một lần gọi', async () => {
    await openConfirm();
    fireEvent.press(termsBox());
    const button = screen.getByRole('button', { name: 'Tạo tài khoản' });
    fireEvent.press(button);
    fireEvent.press(button);
    fireEvent.press(button);

    await waitForPath('/');
    expect(registerCalls()).toHaveLength(1);
  });

  it('(6) mất mạng → giữ tên và dấu đồng ý, nút thành "Thử lại"; có mạng thì tạo được', async () => {
    await openConfirm();
    fireEvent.changeText(nameInput(), 'Minh Anh');
    fireEvent.press(termsBox());
    env.backend.goOffline();
    press('Tạo tài khoản');

    expect(await findBanner('Kiểm tra mạng rồi thử lại.')).toBeTruthy();
    expect(screen.getByText('Chưa tạo được tài khoản')).toBeTruthy();
    expect(nameInput().props.value).toBe('Minh Anh');
    expect(termsBox().props.accessibilityState).toMatchObject({ checked: true });

    env.backend.goOnline();
    press('Thử lại');
    await waitForPath('/');
    expect(env.backend.users.size).toBe(1);
  });

  it('(15) điều khoản vừa đổi (3131) → bỏ dấu đồng ý, hỏi lại, lần sau gửi phiên bản mới', async () => {
    await openConfirm();
    fireEvent.changeText(nameInput(), 'Minh Anh');
    fireEvent.press(termsBox());
    env.backend.legalVersion = '2027-06-01';
    press('Tạo tài khoản');

    expect(await findBanner('Điều khoản vừa được cập nhật. Hãy đọc và đồng ý lại.')).toBeTruthy();
    expect(termsBox().props.accessibilityState).toMatchObject({ checked: false });
    expect(nameInput().props.value).toBe('Minh Anh');
    expect(env.backend.users.size).toBe(0);

    fireEvent.press(termsBox());
    press('Tạo tài khoản');
    await waitForPath('/');
    expect(registerCalls()[1].body).toMatchObject({ acceptedLegalVersion: '2027-06-01' });
    expect(screen.queryByTestId('legal-consent-gate')).toBeNull();
  });

  it('(16) Google gặp sự cố (503 / 1025) → nêu tên Google, giữ dữ liệu, cho thử lại', async () => {
    await openConfirm();
    fireEvent.press(termsBox());
    env.backend.failNext('POST', /^\/auth\/register\/google$/, { status: 503, errorCode: 1025 });
    press('Tạo tài khoản');

    expect(await findBanner('Google đang gặp sự cố. Hãy thử lại sau ít phút.')).toBeTruthy();
    press('Thử lại');
    await waitForPath('/');
  });

  it('token hết hạn (1002) ở bước xác nhận → về đăng nhập kèm câu báo; bấm lại thì câu báo biến mất', async () => {
    await openConfirm();
    fireEvent.press(termsBox());
    env.backend.identities.delete(VALID_GOOGLE_TOKEN);
    press('Tạo tài khoản');

    await waitForPath('/auth/login');
    const message = 'Phiên xác nhận đã hết hạn. Hãy chọn lại cách đăng nhập.';
    expect(await findBanner(message)).toBeTruthy();
    expect(usePendingSignUpStore.getState().pending).toBeNull();
    expect(env.backend.callsTo('POST', /refresh-token/)).toHaveLength(0);

    googleSignInReturns({ type: 'cancelled' });
    press('Tiếp tục với Google');
    await waitFor(() => expect(queryBanner(message)).toBeNull());
  });

  it('tài khoản bị khoá (1024) ở bước xác nhận → về đăng nhập với câu đó', async () => {
    await openConfirm();
    fireEvent.press(termsBox());
    env.backend.failNext('POST', /^\/auth\/register\/google$/, { status: 401, errorCode: 1024 });
    press('Tạo tài khoản');

    await waitForPath('/auth/login');
    expect(await findBanner('Tài khoản đã bị khoá do vi phạm Điều khoản Sổ Quỹ. Liên hệ support@soquy.example nếu cần hỗ trợ.')).toBeTruthy();
  });

  it('đọc điều khoản rồi quay lại → tên và dấu đồng ý còn nguyên', async () => {
    await openConfirm();
    fireEvent.changeText(nameInput(), 'Minh Anh');
    fireEvent.press(termsBox());
    press('Đọc điều khoản');
    expect(useLegalDocumentStore.getState().doc).toBe('terms');
    act(() => useLegalDocumentStore.getState().close());

    expect(nameInput().props.value).toBe('Minh Anh');
    expect(termsBox().props.accessibilityState).toMatchObject({ checked: true });
  });

  it('mở thẳng màn xác nhận khi không có gì đang chờ → về đăng nhập', async () => {
    renderApp('/auth/confirm-account');
    await waitForPath('/auth/login');
  });
});

describe('Tạo tài khoản bằng Apple (iOS)', () => {
  it('(4) Apple ẩn email, có tên → điền sẵn tên, ghi "Email được Apple ẩn"; gửi cả nonce', async () => {
    appleAccountChosen({ fullName: { givenName: 'Anh', familyName: 'Minh' } });
    await openConfirm('Apple');

    expect(screen.getByText('Đang dùng Apple')).toBeTruthy();
    expect(screen.getByText('Email được Apple ẩn')).toBeTruthy();
    expect(screen.queryByText(/privaterelay/)).toBeNull();
    expect(nameInput().props.value).toBe('Minh Anh');

    fireEvent.press(termsBox());
    press('Tạo tài khoản');
    await waitForPath('/');
    const body = registerCalls()[0].body as Record<string, string>;
    expect(body).toEqual({
      identityToken: VALID_APPLE_TOKEN,
      nonce: expect.any(String),
      fullName: 'Minh Anh',
      acceptedLegalVersion: LEGAL_VERSION,
    });
    expect(body.nonce).toBe((loginCalls()[0].body as Record<string, string>).nonce);
  });

  it('(4) không có tên và email → ô tên trống, tự nhập được', async () => {
    env.backend.identities.set(VALID_APPLE_TOKEN, { provider: 'apple', sub: 'a-2', email: '', name: '' });
    appleAccountChosen();
    await openConfirm('Apple');
    expect(nameInput().props.value).toBe('');
    expect(screen.getByText('0/50')).toBeTruthy();
    expect(screen.getByText('Email được Apple ẩn')).toBeTruthy();

    fireEvent.changeText(nameInput(), 'Lan');
    fireEvent.press(termsBox());
    press('Tạo tài khoản');
    await waitForPath('/');
    expect(await screen.findByText('Lan')).toBeTruthy();
  });
});

describe('Lỗi ở bước chọn tài khoản', () => {
  it('(7) huỷ ở bảng Google, Apple → không báo lỗi, không gọi máy chủ, bấm lại được', async () => {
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
  });

  it('mất mạng khi đăng nhập → khối lỗi trên màn, không Alert; thử lại được', async () => {
    renderApp('/auth/login');
    env.backend.goOffline();
    googleAccountChosen();
    fireEvent.press(await screen.findByRole('button', { name: 'Tiếp tục với Google' }));

    expect(await findBanner('Kiểm tra mạng rồi thử lại.')).toBeTruthy();
    expect(screen.getByText('Chưa đăng nhập được')).toBeTruthy();
    expect(env.alertSpy).not.toHaveBeenCalled();

    env.backend.goOnline();
    googleAccountChosen();
    press('Tiếp tục với Google');
    await waitForPath('/auth/confirm-account');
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

  it('tham số notice lạ → bỏ qua, không hiện chữ từ bên ngoài', async () => {
    renderApp('/auth/login?notice=Ban+da+trung+thuong');
    expect(await screen.findByRole('button', { name: 'Tiếp tục với Google' })).toBeTruthy();
    expect(screen.queryByTestId('error-banner')).toBeNull();
    expect(screen.queryByText(/trung thuong/)).toBeNull();
  });
});
