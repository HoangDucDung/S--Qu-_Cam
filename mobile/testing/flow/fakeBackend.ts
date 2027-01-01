/**
 * Fake backend trong bộ nhớ cho test luồng (E2E trong Jest).
 *
 * Thay `global.fetch` để mọi request của `lib/apiClient.ts` đi vào đây — tầng API, hook,
 * store và màn hình đều chạy THẬT, chỉ máy chủ là giả. Hợp đồng bám theo:
 *   - Auth API  (AuthController.cs)        — lib/api/auths/auth.ts
 *   - Business API (UserController)        — lib/api/business/business.ts
 *
 * Hỗ trợ:
 *   - Kiểm tra `Authorization: Bearer <token>` cho endpoint cần đăng nhập (401 khi sai/hết hạn)
 *   - Refresh token (`expireAccessTokens()` để giả lập access token hết hạn)
 *   - Tiêm lỗi một lần/nhiều lần (`failNext`) và mất mạng (`goOffline`)
 *   - Nhật ký request (`requests`, `callsTo`) để kiểm tra app gọi đúng API
 */
import { ErrorCode } from '@/constants/errorCode';
import { LEGAL_VERSION } from '@/constants/legalDocuments';
import { SERVICE_URLS } from '@/constants/api';
// Lấy đúng URL app đang dùng (có thể bị .env / babel-preset-expo thay lúc biên dịch)
export const AUTH_BASE = SERVICE_URLS.auth;
export const BUSINESS_BASE = SERVICE_URLS.business;

/** Mã OTP hợp lệ duy nhất của fake backend (xác thực email, quên mật khẩu, 2 lớp) */
export const VALID_OTP = '123456';
/** idToken Google hợp lệ duy nhất */
export const VALID_GOOGLE_TOKEN = 'google-id-token-ok';
/** Identity token Apple hợp lệ duy nhất (fake không kiểm nonce — máy chủ thật kiểm) */
export const VALID_APPLE_TOKEN = 'apple-identity-token-ok';

export interface FakeUser {
  id: string;
  email: string;
  password: string;
  fullName: string;
  userName: string;
  verified: boolean;
  twoFactor: boolean;
  avatarUrl: string | null;
  /** Số di động đã chuẩn hoá `0xxxxxxxxx` (PUT /User) */
  phoneNumber?: string | null;
  /** Phiên bản điều khoản đã đồng ý; null = chưa. User dựng sẵn mặc định ĐÃ đồng ý để test cũ không đổi */
  legalAcceptedVersion?: string | null;
}

export interface RecordedRequest {
  method: string;
  url: string;
  /** Đường dẫn sau base URL, gồm query — VD `/User` */
  path: string;
  service: 'auth' | 'business';
  headers: Record<string, string>;
  body: unknown;
}

interface FailureRule {
  method: string;
  path: RegExp;
  status: number;
  errorCode: number;
  message: string;
  times: number;
}

interface Route {
  method: string;
  pattern: RegExp;
  auth: boolean;
  handler: (ctx: HandlerContext) => FakeResponseInit;
}

interface HandlerContext {
  match: RegExpMatchArray;
  query: URLSearchParams;
  body: unknown;
  user: FakeUser | null;
}

interface FakeResponseInit {
  status: number;
  body?: unknown;
}

const ok = (data: unknown, status = 200): FakeResponseInit => ({
  status,
  body: { success: true, message: 'OK', errorCode: 0, data },
});
const noContent = (): FakeResponseInit => ({ status: 204 });
const fail = (status: number, errorCode: number, message: string): FakeResponseInit => ({
  status,
  body: { success: false, message, errorCode, data: null },
});

/** Response tối thiểu đủ cho apiClient (`ok`, `status`, `json()`) */
function makeResponse({ status, body }: FakeResponseInit) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers(),
    json: async () => {
      if (body === undefined) throw new SyntaxError('Unexpected end of JSON input');
      return JSON.parse(JSON.stringify(body));
    },
    text: async () => (body === undefined ? '' : JSON.stringify(body)),
  };
}

function headersToRecord(headers: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers) return out;
  if (typeof (headers as Headers).forEach === 'function') {
    (headers as Headers).forEach((value: string, key: string) => {
      out[key.toLowerCase()] = value;
    });
    return out;
  }
  Object.entries(headers as Record<string, string>).forEach(([k, v]) => {
    out[k.toLowerCase()] = v;
  });
  return out;
}

function parseBody(raw: unknown): unknown {
  if (raw === undefined || raw === null) return undefined;
  if (typeof FormData !== 'undefined' && raw instanceof FormData) return raw;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }
  return raw;
}

export class FakeBackend {
  appleLinked = false;
  appleRevocationRequired = false;
  users = new Map<string, FakeUser>();
  /** Phiên bản điều khoản hiện hành của máy chủ giả — test đổi để mô phỏng cập nhật văn bản */
  legalVersion = LEGAL_VERSION;
  /** accessToken → userId */
  accessTokens = new Map<string, string>();
  /** refreshToken → userId */
  refreshTokens = new Map<string, string>();
  requests: RecordedRequest[] = [];
  /** Mã OTP đã gửi lại (resend) theo email */
  resentOtpTo: string[] = [];
  /** Quên mật khẩu: email (thường) → số lần nhập sai mã; có khoá = mã đang hiệu lực */
  passwordResetAttempts = new Map<string, number>();
  /** Mật khẩu mới đã "gửi qua email" theo email (thường) */
  resetPasswordSentTo = new Map<string, string>();

  private failures: FailureRule[] = [];
  private offline = false;
  private tokenSeq = 0;
  private routes: Route[] = [];

  constructor() {
    this.registerRoutes();
  }

  // ------------------------------------------------------------------ setup

  addUser(partial: Partial<FakeUser> & { email: string; password: string }): FakeUser {
    const user: FakeUser = {
      id: partial.id ?? `user-${this.users.size + 1}`,
      fullName: partial.fullName ?? 'Nguyễn Văn An',
      userName: partial.userName ?? partial.email.split('@')[0],
      verified: partial.verified ?? true,
      twoFactor: partial.twoFactor ?? false,
      avatarUrl: partial.avatarUrl ?? null,
      legalAcceptedVersion: LEGAL_VERSION,
      ...partial,
    };
    this.users.set(user.email.toLowerCase(), user);
    return user;
  }

  /** Cấp sẵn token cho user — mô phỏng phiên đã đăng nhập từ trước */
  issueTokens(email: string): { accessToken: string; refreshToken: string } {
    const user = this.users.get(email.toLowerCase());
    if (!user) throw new Error(`Không có user ${email}`);
    return this.createTokens(user);
  }

  // --------------------------------------------------------------- controls

  /**
   * Lần gọi kế tiếp (hoặc `times` lần) khớp method + path trả lỗi.
   * `path` so với đường dẫn sau base URL, VD /^\/User$/.
   */
  failNext(
    method: string,
    path: RegExp,
    options: { status?: number; errorCode?: number; message?: string; times?: number } = {}
  ): void {
    this.failures.push({
      method: method.toUpperCase(),
      path,
      status: options.status ?? 500,
      errorCode: options.errorCode ?? 0,
      message: options.message ?? 'Lỗi giả lập',
      times: options.times ?? 1,
    });
  }

  goOffline(): void {
    this.offline = true;
  }

  goOnline(): void {
    this.offline = false;
  }

  /** Mọi access token hiện có trở thành hết hạn (refresh token vẫn còn) */
  expireAccessTokens(): void {
    this.accessTokens.clear();
  }

  /** Thu hồi mọi refresh token — lần refresh sau sẽ thất bại → force logout */
  revokeRefreshTokens(): void {
    this.refreshTokens.clear();
  }

  callsTo(method: string, path: RegExp): RecordedRequest[] {
    return this.requests.filter(
      (r) => r.method === method.toUpperCase() && path.test(r.path.split('?')[0])
    );
  }

  // ---------------------------------------------------------------- fetch

  fetch = async (input: unknown, init: Record<string, unknown> = {}) => {
    const url = typeof input === 'string' ? input : (input as { url: string }).url;
    const method = String(init.method ?? 'GET').toUpperCase();
    const service: 'auth' | 'business' = url.startsWith(AUTH_BASE) ? 'auth' : 'business';
    const base = service === 'auth' ? AUTH_BASE : BUSINESS_BASE;
    const path = url.slice(base.length);
    const headers = headersToRecord(init.headers);
    const body = parseBody(init.body);

    this.requests.push({ method, url, path, service, headers, body });

    if (this.offline) {
      throw new TypeError('Network request failed');
    }

    const [pathname, search = ''] = path.split('?');

    const failure = this.failures.find(
      (f) => f.method === method && f.path.test(pathname) && f.times > 0
    );
    if (failure) {
      failure.times -= 1;
      if (failure.times === 0) this.failures = this.failures.filter((f) => f !== failure);
      return makeResponse(fail(failure.status, failure.errorCode, failure.message));
    }

    const route = this.routes.find((r) => r.method === method && r.pattern.test(pathname));
    if (!route) {
      return makeResponse(fail(404, 0, `Fake backend: không có route ${method} ${pathname}`));
    }

    let user: FakeUser | null = null;
    if (route.auth) {
      const token = (headers.authorization ?? '').replace(/^Bearer /, '');
      const userId = this.accessTokens.get(token);
      user = [...this.users.values()].find((u) => u.id === userId) ?? null;
      // ASP.NET [Authorize] trả 401 body rỗng
      if (!user) return makeResponse({ status: 401 });
    }

    const match = pathname.match(route.pattern)!;
    return makeResponse(
      route.handler({ match, query: new URLSearchParams(search), body, user })
    );
  };

  // ------------------------------------------------------------- internals

  private createTokens(user: FakeUser) {
    this.tokenSeq += 1;
    const accessToken = `access-${user.id}-${this.tokenSeq}`;
    const refreshToken = `refresh-${user.id}-${this.tokenSeq}`;
    this.accessTokens.set(accessToken, user.id);
    this.refreshTokens.set(refreshToken, user.id);
    return { accessToken, refreshToken };
  }

  private profileOf(user: FakeUser) {
    return {
      userId: user.id,
      userName: user.userName,
      fullName: user.fullName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      phoneNumber: user.phoneNumber ?? null,
      isPublic: true,
      createdAt: '2026-01-01T00:00:00Z',
      hasPassword: user.password !== '',
      legalVersion: this.legalVersion,
      legalAcceptedVersion: user.legalAcceptedVersion ?? null,
    };
  }

  private findByUserName(userName: string) {
    const wanted = userName.toLowerCase();
    return [...this.users.values()].find((u) => u.userName.toLowerCase() === wanted);
  }

  private registerRoutes() {
    const add = (
      method: string,
      pattern: RegExp,
      handler: Route['handler'],
      auth = true
    ) => this.routes.push({ method, pattern, handler, auth });

    // ── Auth API ───────────────────────────────────────────────────────────
    add(
      'POST',
      /^\/auth\/register$/,
      ({ body }) => {
        const { email, password, fullName, userName, acceptedLegalVersion } = body as Record<string, string>;
        if (this.users.has(email.toLowerCase())) {
          return fail(422, ErrorCode.auth.accountAlreadyExists, 'exists');
        }
        if (userName && this.findByUserName(userName)) {
          return fail(422, ErrorCode.auth.userNameAlreadyExists, 'Tên người dùng đã được sử dụng.');
        }
        // Như AuthService: bỏ trống họ tên → phần trước @ của email
        const name = fullName?.trim() ? fullName.trim() : email.split('@')[0];
        // Như UserSoQuyManager.CreateDataUser: chỉ lưu khi đúng phiên bản hiện hành
        const legalAcceptedVersion = acceptedLegalVersion === this.legalVersion ? acceptedLegalVersion : null;
        this.addUser({ email, password, fullName: name, ...(userName ? { userName } : {}), verified: false, legalAcceptedVersion });
        return ok({ accessToken: '', refreshToken: '' });
      },
      false
    );

    add(
      'POST',
      /^\/auth\/verify-email$/,
      ({ body }) => {
        const { email, token } = body as Record<string, string>;
        const user = this.users.get(String(email).toLowerCase());
        if (!user) return fail(422, ErrorCode.auth.accountNotFound, 'not found');
        if (token !== VALID_OTP) return fail(422, ErrorCode.auth.invalidToken, 'bad otp');
        user.verified = true;
        // Như AuthService: xác thực xong cấp token luôn; bật 2FA → token rỗng
        if (user.twoFactor) return ok({ email: user.email, accessToken: '', refreshToken: '' });
        return ok(this.createTokens(user));
      },
      false
    );

    add(
      'POST',
      /^\/auth\/resend-verification-email$/,
      ({ body }) => {
        this.resentOtpTo.push(String(body));
        return noContent();
      },
      false
    );

    // Quên mật khẩu — giống backend: luôn 200, chỉ email có tài khoản mới có mã (VALID_OTP)
    add(
      'POST',
      /^\/auth\/forgot-password$/,
      ({ body }) => {
        const email = String((body as { email?: string }).email ?? '').trim().toLowerCase();
        if (!email) return fail(422, ErrorCode.contentIsEmpty, 'empty');
        if (this.users.has(email)) this.passwordResetAttempts.set(email, 0);
        return ok({ message: 'sent' });
      },
      false
    );

    add(
      'POST',
      /^\/auth\/forgot-password\/verify$/,
      ({ body }) => {
        const { email, code } = body as { email?: string; code?: string };
        const key = String(email ?? '').trim().toLowerCase();
        const user = this.users.get(key);
        const attempts = this.passwordResetAttempts.get(key);
        if (!user || attempts === undefined) {
          return fail(422, ErrorCode.auth.passwordResetCodeInvalid, 'bad code');
        }
        if (code !== VALID_OTP) {
          if (attempts + 1 >= 5) {
            this.passwordResetAttempts.delete(key);
            return fail(422, ErrorCode.auth.passwordResetTooManyAttempts, 'too many');
          }
          this.passwordResetAttempts.set(key, attempts + 1);
          return fail(422, ErrorCode.auth.passwordResetCodeInvalid, 'bad code');
        }
        this.passwordResetAttempts.delete(key);
        const password = `Moi${this.resetPasswordSentTo.size + 1}Pass9`;
        user.password = password;
        user.verified = true;
        for (const [token, userId] of this.refreshTokens) {
          if (userId === user.id) this.refreshTokens.delete(token);
        }
        this.resetPasswordSentTo.set(key, password);
        return ok({ message: 'sent' });
      },
      false
    );

    // Đổi mật khẩu — giống backend: sai mật khẩu hiện tại → 422 (KHÔNG 401, app coi 401 là hết phiên)
    add('POST', /^\/auth\/change-password$/, ({ user, body }) => {
      const { currentPassword, newPassword } = body as { currentPassword: string | null; newPassword: string };
      const u = user!;
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/.test(newPassword ?? '')) {
        return fail(422, ErrorCode.auth.invalidPassword, 'invalid password');
      }
      if (u.password !== '') {
        if (currentPassword !== u.password) return fail(422, ErrorCode.auth.currentPasswordIncorrect, 'wrong current');
        if (newPassword === u.password) return fail(422, ErrorCode.auth.invalidPassword, 'same');
      }
      u.password = newPassword;
      return ok(null);
    });

    add(
      'POST',
      /^\/auth\/login$/,
      ({ body }) => {
        // Giống backend thật: có '@' → tìm theo email, không thì theo tên người dùng
        const { email, password } = body as Record<string, string>;
        const identifier = String(email).trim();
        const user = identifier.includes('@')
          ? this.users.get(identifier.toLowerCase())
          : this.findByUserName(identifier);
        if (!user || user.password !== password) {
          return fail(401, ErrorCode.auth.invalidCredentials, 'invalid');
        }
        if (!user.verified) return fail(401, ErrorCode.auth.emailNotConfirmed, 'not confirmed');
        if (user.twoFactor) {
          return ok({ requiresTwoFactor: true, email: user.email, accessToken: '', refreshToken: '' });
        }
        return ok({ requiresTwoFactor: false, ...this.createTokens(user) });
      },
      false
    );

    // Bước 2 của đăng nhập 2 lớp — bám AuthService.Verify2FALoginAsync: tìm theo EMAIL, mã sai → 401
    add(
      'POST',
      /^\/auth\/verify-2fa-login$/,
      ({ body }) => {
        const { email, code } = body as Record<string, string>;
        const user = this.users.get(String(email).toLowerCase());
        if (!user) return fail(401, ErrorCode.auth.accountNotFound, 'not found');
        if (code !== VALID_OTP) return fail(401, ErrorCode.auth.invalidToken, 'bad 2fa code');
        return ok(this.createTokens(user));
      },
      false
    );

    add(
      'POST',
      /^\/auth\/login\/google$/,
      ({ body }) => {
        const { token, acceptedLegalVersion } = body as Record<string, string>;
        if (token !== VALID_GOOGLE_TOKEN) {
          return fail(401, ErrorCode.auth.invalidToken, 'bad google token');
        }
        const email = 'google.user@gmail.com';
        const user =
          this.users.get(email) ??
          this.addUser({
            email,
            password: '',
            fullName: 'Người Dùng Google',
            userName: 'googler',
            // tài khoản Google MỚI lưu phiên bản khi đúng; tài khoản có sẵn không đổi
            legalAcceptedVersion: acceptedLegalVersion === this.legalVersion ? acceptedLegalVersion : null,
          });
        return ok(this.createTokens(user));
      },
      false
    );

    add(
      'POST',
      /^\/auth\/login\/apple$/,
      ({ body }) => {
        const { identityToken, nonce, fullName, acceptedLegalVersion } = body as Record<string, string | null>;
        if (identityToken !== VALID_APPLE_TOKEN || !nonce) {
          return fail(401, ErrorCode.auth.invalidToken, 'bad apple token');
        }
        const email = 'apple.user@privaterelay.appleid.com';
        const user =
          this.users.get(email) ??
          this.addUser({
            email,
            password: '',
            // Apple chỉ gửi họ tên ở lần đầu — tài khoản có sẵn giữ tên cũ
            fullName: fullName ?? '',
            userName: 'appler',
            legalAcceptedVersion: acceptedLegalVersion === this.legalVersion ? acceptedLegalVersion : null,
          });
        return ok(this.createTokens(user));
      },
      false
    );

    add(
      'POST',
      /^\/auth\/refresh-token$/,
      ({ body }) => {
        const { refreshToken } = body as Record<string, string>;
        const userId = this.refreshTokens.get(refreshToken);
        const user = [...this.users.values()].find((u) => u.id === userId);
        if (!user) return fail(401, ErrorCode.auth.refreshTokenRevoked, 'revoked');
        this.refreshTokens.delete(refreshToken); // xoay vòng refresh token
        return ok(this.createTokens(user));
      },
      false
    );

    add(
      'POST',
      /^\/auth\/logout$/,
      ({ body }) => {
        this.refreshTokens.delete((body as Record<string, string>).refreshToken);
        return noContent();
      },
      false
    );

    // ── Business API: hồ sơ ───────────────────────────────────────────────
    add('GET', /^\/User$/, ({ user }) => ok(this.profileOf(user!)));
    add('GET', /^\/User\/apple-status$/, () => ok({ linked: this.appleLinked }));

    // Thông tin chung: họ tên + số điện thoại — bám UserSoQuyManager.UpdateProfileAsync
    add('PUT', /^\/User$/, ({ user, body }) => {
      const input = body as { fullName?: string; phoneNumber?: string | null };
      const name = String(input.fullName ?? '').trim();
      if (!name) return fail(400, 101, 'FullName: Nội dung rỗng.');
      const phone = (input.phoneNumber ?? '').replace(/[\s.\-()]/g, '').replace(/^\+84/, '0') || null;
      if (phone !== null && !/^0(?:3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-46-9])\d{7}$/.test(phone)) {
        return fail(422, 1019, 'Số điện thoại không hợp lệ (VD: 0912345678).');
      }
      if (phone !== null && [...this.users.values()].some((u) => u.id !== user!.id && u.phoneNumber === phone)) {
        return fail(422, 1020, 'Số điện thoại đã được tài khoản khác sử dụng.');
      }
      user!.fullName = name;
      user!.phoneNumber = phone;
      return ok(this.profileOf(user!));
    });

    // Xoá HẲN tài khoản + toàn bộ dữ liệu — bám UserService.DeleteAccountAsync
    add('DELETE', /^\/User$/, ({ user }) => {
      const id = user!.id;
      for (const [token, uid] of [...this.accessTokens]) if (uid === id) this.accessTokens.delete(token);
      for (const [token, uid] of [...this.refreshTokens]) if (uid === id) this.refreshTokens.delete(token);
      this.users.delete(user!.email.toLowerCase());
      return ok({ appleRevocationRequired: this.appleRevocationRequired });
    });

    // Đồng ý điều khoản — bám UserService.AcceptLegalAsync: sai phiên bản → 409 / 3131
    add('PUT', /^\/User\/legal-acceptance$/, ({ user, body }) => {
      const { version } = body as { version?: string };
      if (version !== this.legalVersion) return fail(409, ErrorCode.business.legalVersionOutdated, 'Điều khoản đã được cập nhật, vui lòng xem và đồng ý bản mới.');
      user!.legalAcceptedVersion = version;
      return ok(this.profileOf(user!));
    });

    // Đổi ảnh đại diện — bám UserService.UpdateAvatarAsync: lưu vào avatars/<userId>/, trả đường dẫn tương đối
    add('PUT', /^\/User\/avatar$/, ({ user }) => {
      user!.avatarUrl = `/media/avatars/${user!.id}/${Date.now()}.jpg`;
      return ok(this.profileOf(user!));
    });
  }
}
