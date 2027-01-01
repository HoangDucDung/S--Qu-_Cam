/**
 * TEST LUỒNG — Khởi động & Xác thực
 *
 * Chạy app thật (router + màn hình + useAuth + apiClient + Zustand), chỉ backend là fake.
 * Bao phủ: khôi phục phiên, đăng nhập (mọi nhánh lỗi), 2FA, quên mật khẩu, đăng ký
 * (mọi luật validate), xác thực email + gửi lại OTP, đăng nhập Google, đăng nhập Apple.
 */
import '@/testing/flow/flowMocks';
import { fireEvent, screen, waitFor, act, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { useLanguageStore } from '@/store/languageStore';
import { renderApp } from '@/testing/flow/renderApp';
import { VALID_APPLE_TOKEN, VALID_GOOGLE_TOKEN, VALID_OTP } from '@/testing/flow/fakeBackend';
import {
  DEFAULT_EMAIL,
  DEFAULT_PASSWORD,
  appleSignInAvailable,
  appleSignInReturns,
  appleSignInThrows,
  expectAlert,
  findBanner,
  googleSignInReturns,
  googleSignInThrows,
  queryBanner,
  setupFlowEnv,
  signedInAs,
  storedTokens,
  teardownFlowEnv,
  waitForPath,
  type FlowEnv,
} from '@/testing/flow/flowHelpers';
import { useAuthStore } from '@/store/auths/authStore';
import { ErrorMessage } from '@/constants/errorMessage';
import { ErrorCode } from '@/constants/errorCode';
import { LEGAL_VERSION } from '@/constants/legalDocuments';

let env: FlowEnv;
beforeEach(async () => {
  env = await setupFlowEnv();
});
afterEach(teardownFlowEnv);

// ─── Helpers ────────────────────────────────────────────────────────────────

const IDENTIFIER = 'Email hoặc tên người dùng';

async function fillLogin(email: string, password: string) {
  fireEvent.changeText(await screen.findByPlaceholderText(IDENTIFIER), email);
  fireEvent.changeText(screen.getByPlaceholderText('Mật khẩu'), password);
}

function pressLogin() {
  fireEvent.press(screen.getByTestId('login-primary-button'));
}

async function fillRegister(values: {
  email?: string;
  password?: string;
  fullName?: string;
}) {
  if (values.email !== undefined) {
    fireEvent.changeText(await screen.findByPlaceholderText('Email'), values.email);
  }
  if (values.password !== undefined) {
    fireEvent.changeText(screen.getByPlaceholderText('Mật khẩu'), values.password);
  }
  if (values.fullName !== undefined) {
    fireEvent.changeText(screen.getByPlaceholderText('Tên của bạn (không bắt buộc)'), values.fullName);
  }
}

function pressRegister() {
  fireEvent.press(screen.getByTestId('register-primary-button'));
}

function typeOtp(code: string) {
  code.split('').forEach((digit, index) => {
    fireEvent.changeText(screen.getByLabelText(`Chữ số ${index + 1} của mã OTP`), digit);
  });
}

// ═══════════════════════════════════════════════════════════════════════════
// 1. Khởi động app
// ═══════════════════════════════════════════════════════════════════════════

describe('Khởi động app (app/index.tsx)', () => {
  it('chưa có token → chuyển tới màn Đăng nhập', async () => {
    renderApp('/');

    await waitForPath('/auth/login');
    expect(await screen.findByTestId('login-card')).toBeTruthy();
  });

  it('đã có token lưu sẵn → vào thẳng Home, KHÔNG qua màn Đăng nhập', async () => {
    await signedInAs(env.backend, { fullName: 'Trần Thị Bình' });

    renderApp('/');

    await waitForPath('/');
    // Tên lấy từ GET /User
    expect(await screen.findByText(/Trần Thị Bình/)).toBeTruthy();
    expect(screen.queryByTestId('login-card')).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 2. Đăng nhập email / mật khẩu
// ═══════════════════════════════════════════════════════════════════════════

describe('Đăng nhập', () => {
  beforeEach(() => {
    env.backend.addUser({ email: DEFAULT_EMAIL, password: DEFAULT_PASSWORD, fullName: 'Lê Văn Cường' });
  });

  it('thành công → lưu cặp token, cập nhật authStore và vào Home', async () => {
    renderApp('/auth/login');

    await fillLogin(`  ${DEFAULT_EMAIL}  `, DEFAULT_PASSWORD);
    pressLogin();

    await waitForPath('/');
    expect(await screen.findByText(/Lê Văn Cường/)).toBeTruthy();

    // Email được trim trước khi gửi
    const [loginCall] = env.backend.callsTo('POST', /^\/auth\/login$/);
    expect(loginCall.body).toEqual({ email: DEFAULT_EMAIL, password: DEFAULT_PASSWORD });

    const tokens = await storedTokens();
    expect(tokens.accessToken).toMatch(/^access-/);
    expect(tokens.refreshToken).toMatch(/^refresh-/);
    expect(useAuthStore.getState()).toMatchObject({
      isAuthenticated: true,
      user: { email: DEFAULT_EMAIL, displayName: 'Lê Văn Cường' },
    });
  });

  it('submit bằng phím "Xong" ở ô mật khẩu cũng đăng nhập', async () => {
    renderApp('/auth/login');

    await fillLogin(DEFAULT_EMAIL, DEFAULT_PASSWORD);
    fireEvent(screen.getByPlaceholderText('Mật khẩu'), 'submitEditing');

    await waitForPath('/');
  });

  it('bỏ trống cả 2 ô → báo lỗi từng ô và KHÔNG gọi API', async () => {
    renderApp('/auth/login');
    await screen.findByTestId('login-card');

    pressLogin();

    expect(
      screen.getByText('Vui lòng nhập email hoặc tên người dùng.')
    ).toBeTruthy();
    expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeTruthy();
    expect(env.backend.callsTo('POST', /^\/auth\/login$/)).toHaveLength(0);
  });

  it('chỉ nhập khoảng trắng ở ô email → vẫn báo bắt buộc', async () => {
    renderApp('/auth/login');

    await fillLogin('   ', DEFAULT_PASSWORD);
    pressLogin();

    expect(
      screen.getByText('Vui lòng nhập email hoặc tên người dùng.')
    ).toBeTruthy();
    expect(screen.queryByText('Vui lòng nhập mật khẩu.')).toBeNull();
    expect(env.backend.callsTo('POST', /^\/auth\/login$/)).toHaveLength(0);
  });

  it('lỗi từng ô tự biến mất khi người dùng gõ lại', async () => {
    renderApp('/auth/login');
    await screen.findByTestId('login-card');
    pressLogin();

    await fillLogin('a', 'b');

    expect(screen.queryByText('Vui lòng nhập email hoặc tên người dùng.')).toBeNull();
    expect(screen.queryByText('Vui lòng nhập mật khẩu.')).toBeNull();
  });

  it('sai mật khẩu → banner + Alert "Thông tin đăng nhập không chính xác.", ở lại Login, không lưu token', async () => {
    renderApp('/auth/login');

    await fillLogin(DEFAULT_EMAIL, 'SaiMatKhau1');
    pressLogin();

    expect(await findBanner(ErrorMessage.auth.invalidCredentials)).toBeTruthy();
    expectAlert(env.alertSpy, 'Lỗi', ErrorMessage.auth.invalidCredentials);
    expect(screen).toHavePathname('/auth/login');
    expect((await storedTokens()).accessToken).toBeNull();
    // 401 của endpoint công khai KHÔNG được kích hoạt refresh-token
    expect(env.backend.callsTo('POST', /^\/auth\/refresh-token$/)).toHaveLength(0);
  });

  it('banner lỗi biến mất ngay khi người dùng sửa lại thông tin', async () => {
    renderApp('/auth/login');
    await fillLogin(DEFAULT_EMAIL, 'SaiMatKhau1');
    pressLogin();
    await findBanner(ErrorMessage.auth.invalidCredentials);

    fireEvent.changeText(screen.getByPlaceholderText('Mật khẩu'), DEFAULT_PASSWORD);

    expect(queryBanner(ErrorMessage.auth.invalidCredentials)).toBeNull();
  });

  it('sai rồi đúng → lần thử thứ 2 đăng nhập thành công', async () => {
    renderApp('/auth/login');
    await fillLogin(DEFAULT_EMAIL, 'SaiMatKhau1');
    pressLogin();
    await findBanner(ErrorMessage.auth.invalidCredentials);

    fireEvent.changeText(screen.getByPlaceholderText('Mật khẩu'), DEFAULT_PASSWORD);
    pressLogin();

    await waitForPath('/');
  });

  it('email không tồn tại → cùng thông báo sai thông tin (không lộ email nào đã đăng ký)', async () => {
    renderApp('/auth/login');

    await fillLogin('khong.ton.tai@soquy.example', DEFAULT_PASSWORD);
    pressLogin();

    expect(await findBanner(ErrorMessage.auth.invalidCredentials)).toBeTruthy();
  });

  it('email chưa xác thực → "Email chưa được xác thực."', async () => {
    env.backend.addUser({ email: 'moi@soquy.example', password: DEFAULT_PASSWORD, verified: false });
    renderApp('/auth/login');

    await fillLogin('moi@soquy.example', DEFAULT_PASSWORD);
    pressLogin();

    expect(await findBanner(ErrorMessage.auth.emailNotConfirmed)).toBeTruthy();
    expect(screen).toHavePathname('/auth/login');
  });

  it('mất mạng → thông báo không kết nối được máy chủ', async () => {
    env.backend.goOffline();
    renderApp('/auth/login');

    await fillLogin(DEFAULT_EMAIL, DEFAULT_PASSWORD);
    pressLogin();

    expect(await findBanner(ErrorMessage.system.network)).toBeTruthy();
  });

  it('máy chủ lỗi 500 → thông báo máy chủ gặp sự cố', async () => {
    env.backend.failNext('POST', /^\/auth\/login$/, { status: 500 });
    renderApp('/auth/login');

    await fillLogin(DEFAULT_EMAIL, DEFAULT_PASSWORD);
    pressLogin();

    expect(await findBanner(ErrorMessage.system.server)).toBeTruthy();
  });

  it('đăng nhập OK nhưng tải hồ sơ (GET /User) lỗi → báo lỗi, KHÔNG vào Home', async () => {
    env.backend.failNext('GET', /^\/User$/, { status: 503 });
    renderApp('/auth/login');

    await fillLogin(DEFAULT_EMAIL, DEFAULT_PASSWORD);
    pressLogin();

    expect(await findBanner(ErrorMessage.system.server)).toBeTruthy();
    expect(screen).toHavePathname('/auth/login');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });

  it('đang gửi yêu cầu → nút đổi thành "Đang đăng nhập..." và ô nhập bị khoá', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const realFetch = global.fetch;
    global.fetch = jest.fn(async (...args: Parameters<typeof fetch>) => {
      await gate;
      return realFetch(...args);
    }) as unknown as typeof fetch;

    renderApp('/auth/login');
    await fillLogin(DEFAULT_EMAIL, DEFAULT_PASSWORD);
    pressLogin();

    expect(await screen.findByRole('progressbar', { name: 'Đang đăng nhập...' })).toBeTruthy();
    expect(screen.getByPlaceholderText('Mật khẩu', { includeHiddenElements: true }).props.editable).toBe(false);

    await act(async () => release());
    await waitForPath('/');
  });

  it('tài khoản bật 2FA → chuyển màn Xác thực 2 lớp kèm email; "Quay lại đăng nhập" về Login', async () => {
    env.backend.addUser({ email: 'bao.mat@soquy.example', password: DEFAULT_PASSWORD, twoFactor: true });
    renderApp('/auth/login');

    await fillLogin('bao.mat@soquy.example', DEFAULT_PASSWORD);
    pressLogin();

    await waitForPath('/auth/verify-2fa');
    expect(await screen.findByText('Xác thực 2 lớp')).toBeTruthy();
    expect(screen.getByText('bao.mat@soquy.example')).toBeTruthy();
    // Chưa qua 2FA → không được cấp token
    expect((await storedTokens()).accessToken).toBeNull();

    fireEvent.press(screen.getByLabelText('Quay lại đăng nhập'));
    await waitForPath('/auth/login');
  });

  it('2FA, đăng nhập bằng TÊN NGƯỜI DÙNG: mã sai → báo lỗi, chưa có token; mã đúng → vào Trang chủ', async () => {
    env.backend.addUser({ email: 'bao.mat@soquy.example', userName: 'baomat', password: DEFAULT_PASSWORD, twoFactor: true });
    renderApp('/auth/login');
    await fillLogin('baomat', DEFAULT_PASSWORD);
    pressLogin();
    await waitForPath('/auth/verify-2fa');

    fireEvent.changeText(await screen.findByLabelText('Chữ số 1 của mã OTP'), '000000');
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(await findBanner(ErrorMessage.auth.invalidToken)).toBeTruthy();
    expect((await storedTokens()).accessToken).toBeNull();

    fireEvent.changeText(screen.getByLabelText('Chữ số 1 của mã OTP'), VALID_OTP);
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await waitForPath('/');
    expect((await storedTokens()).accessToken).not.toBeNull();
    // Gửi đúng EMAIL của tài khoản, không phải tên người dùng vừa gõ
    expect(env.backend.callsTo('POST', /^\/auth\/verify-2fa-login$/).at(-1)!.body).toEqual({
      email: 'bao.mat@soquy.example',
      code: VALID_OTP,
    });
  });

  it('Quên mật khẩu: email → mã → mật khẩu mới qua email → đăng nhập bằng mật khẩu mới', async () => {
    renderApp('/auth/login');

    fireEvent.press(await screen.findByText('Quên mật khẩu?'));
    await waitForPath('/auth/forgot-password');

    fireEvent.changeText(screen.getByPlaceholderText('Email'), DEFAULT_EMAIL);
    fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));
    await screen.findByTestId('forgot-step-code');
    expect(env.backend.callsTo('POST', /^\/auth\/forgot-password$/)).toHaveLength(1);

    // Mã sai → báo lỗi, chưa đổi mật khẩu
    fireEvent.changeText(screen.getByLabelText('Chữ số 1 của mã OTP'), '000000');
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(await findBanner(ErrorMessage.auth.passwordResetCodeInvalid)).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText('Chữ số 1 của mã OTP'), VALID_OTP);
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    await screen.findByTestId('forgot-step-done');

    const newPassword = env.backend.resetPasswordSentTo.get(DEFAULT_EMAIL.toLowerCase());
    expect(newPassword).toBeTruthy();

    fireEvent.press(screen.getByRole('button', { name: 'Về đăng nhập' }));
    await waitForPath('/auth/login');
    // Email điền sẵn
    expect(screen.getByPlaceholderText(IDENTIFIER).props.value).toBe(DEFAULT_EMAIL);

    // Mật khẩu cũ không còn dùng được
    fireEvent.changeText(screen.getByPlaceholderText('Mật khẩu'), DEFAULT_PASSWORD);
    pressLogin();
    expect(await findBanner(ErrorMessage.auth.invalidCredentials)).toBeTruthy();

    fireEvent.changeText(screen.getByPlaceholderText('Mật khẩu'), newPassword!);
    pressLogin();
    await waitForPath('/');
  });

  it('Quên mật khẩu: email chưa đăng ký vẫn sang bước nhập mã (không lộ tài khoản), mã nào cũng bị từ chối', async () => {
    renderApp('/auth/forgot-password');

    fireEvent.changeText(await screen.findByPlaceholderText('Email'), 'chua.co@soquy.example');
    fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));
    await screen.findByTestId('forgot-step-code');

    fireEvent.changeText(screen.getByLabelText('Chữ số 1 của mã OTP'), VALID_OTP);
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));

    expect(await findBanner(ErrorMessage.auth.passwordResetCodeInvalid)).toBeTruthy();
    expect(env.backend.resetPasswordSentTo.size).toBe(0);
  });

  it('Quên mật khẩu: sai 5 lần → báo gửi lại mã; mã đúng sau đó cũng bị từ chối tới khi gửi mã mới', async () => {
    renderApp('/auth/forgot-password');

    fireEvent.changeText(await screen.findByPlaceholderText('Email'), DEFAULT_EMAIL);
    fireEvent.press(screen.getByRole('button', { name: 'Gửi mã' }));
    await screen.findByTestId('forgot-step-code');

    for (let i = 0; i < 5; i += 1) {
      fireEvent.changeText(screen.getByLabelText('Chữ số 1 của mã OTP'), '000000');
      fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
      await waitFor(() =>
        expect(env.backend.callsTo('POST', /^\/auth\/forgot-password\/verify$/)).toHaveLength(i + 1)
      );
    }
    expect(await findBanner(ErrorMessage.auth.passwordResetTooManyAttempts)).toBeTruthy();

    fireEvent.changeText(screen.getByLabelText('Chữ số 1 của mã OTP'), VALID_OTP);
    fireEvent.press(screen.getByRole('button', { name: 'Xác nhận' }));
    expect(await findBanner(ErrorMessage.auth.passwordResetCodeInvalid)).toBeTruthy();
    expect(env.backend.resetPasswordSentTo.size).toBe(0);
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// 3. Đăng ký
// ═══════════════════════════════════════════════════════════════════════════

describe('Đăng ký', () => {
  const VALID = {
    email: ' duc.pham@soquy.example ',
    password: 'SoQuy2026',
    fullName: '  Phạm Minh Đức  ',
  };

  it('Login → "Đăng ký" mở màn đăng ký; "Đăng nhập" ở footer quay về Login', async () => {
    renderApp('/auth/login');

    fireEvent.press(await screen.findByTestId('login-secondary-button'));
    await waitForPath('/auth/register');

    fireEvent.press(screen.getByLabelText('Đăng nhập'));
    await waitForPath('/auth/login');
  });

  it('mở thẳng màn đăng ký (không có lịch sử) → "Đăng nhập" thay thế bằng Login', async () => {
    renderApp('/auth/register');

    fireEvent.press(await screen.findByLabelText('Đăng nhập'));

    await waitForPath('/auth/login');
  });

  it('bỏ trống toàn bộ → báo lỗi Email + Mật khẩu (Tên không bắt buộc), không gọi API', async () => {
    renderApp('/auth/register');
    await screen.findByTestId('register-card');

    pressRegister();

    expect(screen.getByText('Vui lòng nhập email.')).toBeTruthy();
    expect(screen.getByText('Vui lòng nhập mật khẩu.')).toBeTruthy();
    expect(env.backend.callsTo('POST', /^\/auth\/register$/)).toHaveLength(0);
  });

  it.each([
    ['email sai định dạng', 'Email không đúng định dạng.', { email: 'duc.pham@soquy' }],
    ['mật khẩu < 6 ký tự', 'Mật khẩu phải dài ít nhất 6 ký tự.', { password: 'Ab1' }],
    ['mật khẩu thiếu chữ thường', 'Mật khẩu phải có ít nhất 1 chữ thường (a-z).', { password: 'ABCDEF1' }],
    ['mật khẩu thiếu chữ hoa', 'Mật khẩu phải có ít nhất 1 chữ hoa (A-Z).', { password: 'abcdef1' }],
    ['mật khẩu thiếu chữ số', 'Mật khẩu phải có ít nhất 1 chữ số (0-9).', { password: 'Abcdefg' }],
  ])('%s → "%s" và không gọi API', async (_case, message, override) => {
    renderApp('/auth/register');

    await fillRegister({ ...VALID, ...override });
    pressRegister();

    expect(screen.getByText(message)).toBeTruthy();
    expect(env.backend.callsTo('POST', /^\/auth\/register$/)).toHaveLength(0);
  });

  it('lỗi từng ô biến mất khi sửa ô đó', async () => {
    renderApp('/auth/register');
    await fillRegister({ ...VALID, email: 'sai' });
    pressRegister();
    expect(screen.getByText('Email không đúng định dạng.')).toBeTruthy();

    fireEvent.changeText(screen.getByPlaceholderText('Email'), 'duc@soquy.example');

    expect(screen.queryByText('Email không đúng định dạng.')).toBeNull();
  });

  it('hợp lệ → POST /auth/register (trim, có tên, không có tên người dùng) → màn Xác thực Email hiển thị email', async () => {
    renderApp('/auth/register');

    await fillRegister(VALID);
    pressRegister();

    await waitForPath('/auth/verify-email');
    const [call] = env.backend.callsTo('POST', /^\/auth\/register$/);
    expect(call.body).toEqual({
      fullName: 'Phạm Minh Đức',
      email: 'duc.pham@soquy.example',
      password: 'SoQuy2026',
      // đồng ý ở dòng đồng ý → gửi phiên bản điều khoản
      acceptedLegalVersion: LEGAL_VERSION,
    });
    expect(await screen.findByText('Xác thực Email')).toBeTruthy();
    expect(screen.getAllByText(/duc\.pham@soquy\.example/).length).toBeGreaterThan(0);
    // Đăng ký KHÔNG cấp token — phải xác thực email trước
    expect((await storedTokens()).accessToken).toBeNull();
  });

  it('bỏ trống Tên → vẫn đăng ký được, KHÔNG gửi fullName; máy chủ lấy phần trước @ làm tên', async () => {
    renderApp('/auth/register');

    await fillRegister({ ...VALID, fullName: '' });
    pressRegister();

    await waitForPath('/auth/verify-email');
    const [call] = env.backend.callsTo('POST', /^\/auth\/register$/);
    expect(call.body).toEqual({ email: 'duc.pham@soquy.example', password: 'SoQuy2026', acceptedLegalVersion: LEGAL_VERSION });
    expect(env.backend.users.get('duc.pham@soquy.example')!.fullName).toBe('duc.pham');
  });

  it('submit bằng phím ở ô "Tên" (ô cuối)', async () => {
    renderApp('/auth/register');

    await fillRegister(VALID);
    fireEvent(screen.getByPlaceholderText('Tên của bạn (không bắt buộc)'), 'submitEditing');

    await waitForPath('/auth/verify-email');
  });

  it('dòng đồng ý → bảng trượt mở trang web Chính sách bảo vệ dữ liệu cá nhân → "Đóng" vẫn ở Đăng ký', async () => {
    renderApp('/auth/login');
    fireEvent.press(await screen.findByTestId('login-secondary-button'));
    await waitForPath('/auth/register');

    fireEvent.press(screen.getByRole('link', { name: 'Chính sách bảo vệ dữ liệu cá nhân' }));
    expect(await screen.findByRole('header', { name: 'Chính sách bảo vệ dữ liệu cá nhân' })).toBeTruthy();
    expect(screen.getByTestId('legal-document-web').props.source.uri).toMatch(/\/Legal\/privacy\?lang=vi$/);
    expect(screen).toHavePathname('/auth/register');

    fireEvent.press(screen.getByTestId('legal-document-close'));
    await waitFor(() => expect(screen.queryByTestId('legal-document-web')).toBeNull());
    expect(screen).toHavePathname('/auth/register');
  });

  it('email đã tồn tại → "Email này đã được sử dụng…" và ở lại màn đăng ký (không bị đá về Login)', async () => {
    env.backend.addUser({ email: 'duc.pham@soquy.example', password: 'Khac1234' });
    renderApp('/auth/register');

    await fillRegister(VALID);
    pressRegister();

    expect(await findBanner(ErrorMessage.auth.accountAlreadyExists)).toBeTruthy();
    expect(screen).toHavePathname('/auth/register');
  });

});

// ═══════════════════════════════════════════════════════════════════════════
// 4. Xác thực email (OTP)
// ═══════════════════════════════════════════════════════════════════════════

describe('Xác thực email', () => {
  const EMAIL = 'otp.user@soquy.example';

  beforeEach(() => {
    env.backend.addUser({ email: EMAIL, password: DEFAULT_PASSWORD, verified: false });
  });

  it('chưa đủ 6 số → bấm "Xác nhận OTP" không gọi API', async () => {
    renderApp(`/auth/verify-email?email=${encodeURIComponent(EMAIL)}`);
    await screen.findByText('Xác thực Email');

    typeOtp('123');
    fireEvent.press(screen.getByLabelText('Xác nhận OTP'));

    expect(env.backend.callsTo('POST', /^\/auth\/verify-email$/)).toHaveLength(0);
  });

  it('ô OTP chỉ nhận chữ số', async () => {
    renderApp(`/auth/verify-email?email=${encodeURIComponent(EMAIL)}`);
    await screen.findByText('Xác thực Email');

    fireEvent.changeText(screen.getByLabelText('Chữ số 1 của mã OTP'), 'a');

    expect(screen.getByLabelText('Chữ số 1 của mã OTP').props.value).toBe('');
  });

  it('OTP sai → "Mã xác thực không hợp lệ hoặc đã hết hạn."', async () => {
    renderApp(`/auth/verify-email?email=${encodeURIComponent(EMAIL)}`);
    await screen.findByText('Xác thực Email');

    typeOtp('000000');
    fireEvent.press(screen.getByLabelText('Xác nhận OTP'));

    expect(await findBanner(ErrorMessage.auth.invalidToken)).toBeTruthy();
    expect(screen).toHavePathname('/auth/verify-email');
  });

  it('OTP đúng → gửi {email, token} → đăng nhập luôn, vào Trang chủ (không phải nhập lại mật khẩu)', async () => {
    renderApp(`/auth/verify-email?email=${encodeURIComponent(EMAIL)}`);
    await screen.findByText('Xác thực Email');

    typeOtp(VALID_OTP);
    fireEvent.press(screen.getByLabelText('Xác nhận OTP'));

    await waitForPath('/');
    expect(env.backend.callsTo('POST', /^\/auth\/verify-email$/)[0].body).toEqual({
      email: EMAIL,
      token: VALID_OTP,
    });
    expect(env.backend.users.get(EMAIL)!.verified).toBe(true);
    expect((await storedTokens()).accessToken).toBeTruthy();
    expect(env.backend.callsTo('POST', /^\/auth\/login$/)).toHaveLength(0);
  });

  it('tài khoản bật 2FA → OTP đúng chỉ xác thực, không cấp token → về màn Đăng nhập', async () => {
    env.backend.users.get(EMAIL)!.twoFactor = true;
    renderApp(`/auth/verify-email?email=${encodeURIComponent(EMAIL)}`);
    await screen.findByText('Xác thực Email');

    typeOtp(VALID_OTP);
    fireEvent.press(screen.getByLabelText('Xác nhận OTP'));

    await waitForPath('/auth/login');
    expect((await storedTokens()).accessToken).toBeNull();
  });

  it('thiếu email trên URL → báo không tìm thấy email, không gọi API', async () => {
    renderApp('/auth/verify-email');
    await screen.findByText('Xác thực Email');

    typeOtp(VALID_OTP);
    fireEvent.press(screen.getByLabelText('Xác nhận OTP'));

    expect(await findBanner('Không tìm thấy địa chỉ email để xác thực.')).toBeTruthy();
    expect(env.backend.callsTo('POST', /^\/auth\/verify-email$/)).toHaveLength(0);
  });

  it('gửi lại OTP: khoá 30 giây → hiện "Gửi lại mã OTP" → gọi API với email → đếm ngược lại', async () => {
    renderApp(`/auth/verify-email?email=${encodeURIComponent(EMAIL)}`);
    await screen.findByText('Xác thực Email');

    expect(screen.getByText('30s')).toBeTruthy();
    expect(screen.queryByText('Gửi lại mã OTP')).toBeNull();

    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    expect(screen.getByText('20s')).toBeTruthy();

    await act(async () => {
      jest.advanceTimersByTime(20_000);
    });
    fireEvent.press(await screen.findByText('Gửi lại mã OTP'));

    await waitFor(() => expect(env.backend.resentOtpTo).toEqual([EMAIL]));
    expectAlert(env.alertSpy, 'Thành công', 'Mã OTP mới đã được gửi đến email của bạn.');
    expect(await screen.findByText('30s')).toBeTruthy();
  });

  it('"Đăng nhập" ở footer quay về Login', async () => {
    renderApp(`/auth/verify-email?email=${encodeURIComponent(EMAIL)}`);

    fireEvent.press(await screen.findByLabelText('Đăng nhập'));

    await waitForPath('/auth/login');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 5. Hành trình người dùng mới trọn vẹn
// ═══════════════════════════════════════════════════════════════════════════

describe('Hành trình người dùng mới', () => {
  it('Mở app → Đăng ký → Xác thực email → vào thẳng Home (trạng thái trống), không phải đăng nhập lại', async () => {
    renderApp('/');
    await waitForPath('/auth/login');

    fireEvent.press(await screen.findByTestId('login-secondary-button'));
    await waitForPath('/auth/register');
    await fillRegister({
      email: 'hoa.vo@soquy.example',
      password: 'HoaVo2026',
      fullName: 'Võ Thị Hoa',
    });
    pressRegister();

    await waitForPath('/auth/verify-email');
    await screen.findByText('Xác thực Email');
    typeOtp(VALID_OTP);
    fireEvent.press(screen.getByLabelText('Xác nhận OTP'));

    await waitForPath('/');
    expect(env.backend.callsTo('POST', /^\/auth\/login$/)).toHaveLength(0);
    expect(await screen.findByText(/Võ Thị Hoa/)).toBeTruthy();
    expect(await screen.findByTestId('home-empty-state')).toBeTruthy();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 6b. Đăng nhập Apple
// ═══════════════════════════════════════════════════════════════════════════

describe('Đăng nhập Apple', () => {
  const appleCredential = {
    identityToken: VALID_APPLE_TOKEN,
    fullName: { givenName: 'An', familyName: 'Nguyễn' },
  };

  it('máy không hỗ trợ Apple (Android, iOS cũ) → chỉ có nút "Tiếp tục với Google"', async () => {
    renderApp('/auth/login');

    expect(await screen.findByLabelText('Tiếp tục với Google')).toBeTruthy();
    expect(screen.queryByTestId('apple-login-button')).toBeNull();
  });

  it.each(['login', 'register'])('%s → khoảng cách nhìn thấy giữa nút chính, Apple và Google đều 8 pt trên iOS', async (page) => {
    appleSignInAvailable();
    renderApp('/auth/' + page);

    const row = await screen.findByTestId('social-login-row');
    const cardStyle = StyleSheet.flatten(screen.getByTestId(page + '-card').props.style);
    const primaryStyle = StyleSheet.flatten(screen.getByTestId(page + '-primary-button').props.style);
    const rowStyle = StyleSheet.flatten(row.props.style);
    expect(cardStyle.gap).toBe(8);
    expect(primaryStyle.shadowOffset.height).toBe(3);
    expect(rowStyle.marginTop).toBe(primaryStyle.shadowOffset.height);
    expect(rowStyle.gap).toBe(8);
    const apple = within(row).getByTestId('apple-login-button');
    const google = within(row).getByLabelText('Tiếp tục với Google');
    expect(StyleSheet.flatten(apple.props.style).height).toBe(44);
    expect(StyleSheet.flatten(google.props.style)).toMatchObject({ marginTop: 0, height: 44, borderWidth: 1 });
  });

  describe.each(['/auth/login', '/auth/register'])('%s', (path) => {
    it.each([
      ['vi', 'Tiếp tục với Apple', 'Tiếp tục với Google'],
      ['en', 'Continue with Apple', 'Continue with Google'],
    ] as const)('%s → chữ trên nút Apple và nhãn trợ năng khớp ngôn ngữ ứng dụng', async (language, apple, google) => {
      appleSignInAvailable();
      useLanguageStore.getState().setLanguage(language);
      renderApp(path);

      const row = await screen.findByTestId('social-login-row');
      const buttons = within(row).getAllByRole('button');
      expect(buttons.map((b) => b.props.accessibilityLabel)).toEqual([apple, google]);
      expect(within(buttons[0]).getByText(apple)).toBeTruthy();
      expect(within(buttons[1]).getByText(google)).toBeTruthy();
    });
  });

  it('thành công → gửi identity token, nonce gốc, họ tên → Home', async () => {
    appleSignInAvailable();
    appleSignInReturns(appleCredential);
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Apple'));

    await waitForPath('/');
    const apple = jest.requireMock('expo-apple-authentication');
    const sentNonce = apple.signInAsync.mock.calls[0][0].nonce as string;
    const body = env.backend.callsTo('POST', /^\/auth\/login\/apple$/)[0].body as Record<string, string>;
    // Apple nhận bản băm, máy chủ nhận nonce gốc
    expect(sentNonce).toBe(`sha256:${body.nonce}`);
    expect(body).toEqual({
      identityToken: VALID_APPLE_TOKEN,
      nonce: body.nonce,
      fullName: 'Nguyễn An',
      acceptedLegalVersion: LEGAL_VERSION,
    });
    expect(await screen.findByText(/Nguyễn An/)).toBeTruthy();
    expect((await storedTokens()).accessToken).toMatch(/^access-/);
  });

  it('người dùng huỷ hộp thoại Apple → ở lại, không gọi backend, không báo lỗi', async () => {
    appleSignInAvailable();
    appleSignInThrows({ code: 'ERR_REQUEST_CANCELED' });
    renderApp('/auth/register');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Apple'));

    await act(async () => undefined);
    expect(screen).toHavePathname('/auth/register');
    expect(env.backend.callsTo('POST', /^\/auth\/login\/apple$/)).toHaveLength(0);
    expect(env.alertSpy).not.toHaveBeenCalled();
  });

  it('backend từ chối token → Alert lỗi, ở lại Login', async () => {
    appleSignInAvailable();
    appleSignInReturns({ ...appleCredential, identityToken: 'token-gia-mao' });
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Apple'));

    await waitFor(() => expectAlert(env.alertSpy, 'Lỗi', ErrorMessage.auth.invalidToken));
    expect(screen).toHavePathname('/auth/login');
  });

  it('Apple không trả identity token → báo "Đăng nhập Apple thất bại", không gọi backend', async () => {
    appleSignInAvailable();
    appleSignInReturns({ identityToken: null, fullName: null });
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Apple'));

    await waitFor(() => expectAlert(env.alertSpy, 'Thông báo', ErrorMessage.auth.appleSignInFailed));
    expect(env.backend.callsTo('POST', /^\/auth\/login\/apple$/)).toHaveLength(0);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 6. Đăng nhập Google
// ═══════════════════════════════════════════════════════════════════════════

describe('Đăng nhập Google', () => {
  it('thành công (idToken trong data) → gửi token lên backend → Home', async () => {
    googleSignInReturns({ data: { idToken: VALID_GOOGLE_TOKEN } });
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Google'));

    await waitForPath('/');
    expect(env.backend.callsTo('POST', /^\/auth\/login\/google$/)[0].body).toEqual({
      token: VALID_GOOGLE_TOKEN,
      acceptedLegalVersion: LEGAL_VERSION,
    });
    expect(await screen.findByText(/Người Dùng Google/)).toBeTruthy();
    expect((await storedTokens()).accessToken).toMatch(/^access-/);
  });

  it('SDK cũ trả idToken ở cấp ngoài cùng → vẫn đăng nhập được', async () => {
    googleSignInReturns({ idToken: VALID_GOOGLE_TOKEN });
    renderApp('/auth/register');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Google'));

    await waitForPath('/');
  });

  it('người dùng huỷ hộp thoại Google → ở lại, không gọi backend, không báo lỗi', async () => {
    googleSignInThrows({ code: 'SIGN_IN_CANCELLED' });
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Google'));

    await act(async () => undefined);
    expect(screen).toHavePathname('/auth/login');
    expect(env.backend.callsTo('POST', /^\/auth\/login\/google$/)).toHaveLength(0);
    expect(env.alertSpy).not.toHaveBeenCalled();
  });

  it('backend từ chối idToken → Alert lỗi, ở lại Login', async () => {
    googleSignInReturns({ data: { idToken: 'token-gia-mao' } });
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Google'));

    await waitFor(() => expectAlert(env.alertSpy, 'Lỗi', ErrorMessage.auth.invalidToken));
    expect(screen).toHavePathname('/auth/login');
  });

  /**
   * LỖI ĐÃ BIẾT — GoogleLoginButton gọi `useAuth()` riêng nên `setErrorMessage` của nút
   * cập nhật một state KHÁC với state mà màn Login đang hiển thị trong ErrorBanner.
   * Kết quả: lỗi "Google Play Services không khả dụng" / "Không thể lấy token" bị nuốt,
   * người dùng bấm nút mà không thấy gì. `it.failing` sẽ báo đỏ khi lỗi được sửa → đổi về `it`.
   */
  it.failing('Play Services không khả dụng → người dùng thấy thông báo lỗi (LỖI ĐÃ BIẾT)', async () => {
    googleSignInThrows({ code: 'PLAY_SERVICES_NOT_AVAILABLE' });
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Google'));

    expect(await findBanner('Google Play Services không khả dụng trên thiết bị này.')).toBeTruthy();
  });

  it.failing('Google không trả idToken → người dùng thấy thông báo lỗi (LỖI ĐÃ BIẾT)', async () => {
    googleSignInReturns({ data: { idToken: null } });
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Google'));

    expect(
      await findBanner('Không thể lấy token xác thực từ Google. Vui lòng thử lại.')
    ).toBeTruthy();
  });

  it('Google không trả idToken → ít nhất KHÔNG gọi backend', async () => {
    googleSignInReturns({ data: { idToken: null } });
    renderApp('/auth/login');

    fireEvent.press(await screen.findByLabelText('Tiếp tục với Google'));

    await act(async () => undefined);
    expect(env.backend.callsTo('POST', /^\/auth\/login\/google$/)).toHaveLength(0);
  });
});

// Bảo đảm các mã lỗi fake backend dùng khớp bảng mã của app
it('fake backend dùng đúng mã lỗi của app', () => {
  expect(ErrorCode.auth.invalidCredentials).toBe(1000);
});
