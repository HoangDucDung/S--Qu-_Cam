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
import { SERVICE_URLS } from '@/constants/api';
import type { AuthProvider } from '@/types/auths/AuthProvider';
// Lấy đúng URL app đang dùng (có thể bị .env / babel-preset-expo thay lúc biên dịch)
export const AUTH_BASE = SERVICE_URLS.auth;
export const BUSINESS_BASE = SERVICE_URLS.business;

/** Phiên bản điều khoản hiện hành lúc đầu của máy chủ giả */
export const LEGAL_VERSION = '2027-01-01';
/** Token Google / Apple có sẵn trong `identities` (fake không kiểm chữ ký, nonce — máy chủ thật kiểm) */
export const VALID_GOOGLE_TOKEN = 'google-id-token-ok';
export const VALID_APPLE_TOKEN = 'apple-identity-token-ok';

/** Người mà một token của nhà cung cấp đại diện */
export interface FakeIdentity {
  provider: AuthProvider;
  /** Mã người dùng ở nhà cung cấp (`sub`) */
  sub: string;
  /** Rỗng = Apple không gửi email */
  email: string;
  name: string;
}

export interface FakeUser {
  id: string;
  email: string;
  fullName: string;
  /** Như backend: mã ngẫu nhiên, không phải tên do người dùng đặt → app không được hiện */
  userName: string;
  /** Các cách đăng nhập đã nối: `<provider>:<sub>` */
  logins: string[];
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
  /** Token nhà cung cấp → người dùng của nó. Token không có ở đây → 401 / 1002 */
  identities = new Map<string, FakeIdentity>([
    [VALID_GOOGLE_TOKEN, { provider: 'google', sub: 'g-1', email: 'google.user@gmail.com', name: 'Người Dùng Google' }],
    [VALID_APPLE_TOKEN, { provider: 'apple', sub: 'a-1', email: 'apple.user@privaterelay.appleid.com', name: '' }],
  ]);
  /** `GET /User` có trả `loginProviders` không (máy chủ hiện chưa trả) */
  exposeLoginProviders = false;

  private failures: FailureRule[] = [];
  private offline = false;
  private tokenSeq = 0;
  private routes: Route[] = [];

  constructor() {
    this.registerRoutes();
  }

  // ------------------------------------------------------------------ setup

  addUser(partial: Partial<FakeUser> & { email: string }): FakeUser {
    const id = partial.id ?? `user-${this.users.size + 1}`;
    const user: FakeUser = {
      fullName: 'Nguyễn Văn An',
      userName: `guid-${id}`,
      logins: [],
      avatarUrl: null,
      legalAcceptedVersion: LEGAL_VERSION,
      ...partial,
      id,
    };
    // Tài khoản Apple không có email → khoá bằng id
    this.users.set(user.email.toLowerCase() || id, user);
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
      ...(this.exposeLoginProviders
        ? { loginProviders: user.logins.map((login) => (login.startsWith('google:') ? 'Google' : 'Apple')) }
        : {}),
      legalVersion: this.legalVersion,
      legalAcceptedVersion: user.legalAcceptedVersion ?? null,
    };
  }

  /** Như AuthService: tìm theo cách đăng nhập đã nối, rồi theo email đã xác minh (và nối luôn) */
  private findByIdentity(identity: FakeIdentity): FakeUser | null {
    const login = `${identity.provider}:${identity.sub}`;
    const linked = [...this.users.values()].find((u) => u.logins.includes(login));
    if (linked) return linked;
    const sameEmail = identity.email ? this.users.get(identity.email.toLowerCase()) : undefined;
    if (!sameEmail) return null;
    sameEmail.logins.push(login);
    return sameEmail;
  }

  private signedIn(user: FakeUser) {
    return ok({
      ...this.createTokens(user),
      userId: user.id,
      fullName: user.fullName,
      email: user.email,
      requiresRegistration: false,
      legalVersion: null,
      roles: ['User'],
    });
  }

  /** `login/*`: có tài khoản → token; chưa có → `requiresRegistration`, KHÔNG tạo gì */
  private loginWithToken(token: string | undefined): FakeResponseInit {
    const identity = this.identities.get(token ?? '');
    if (!identity) return fail(401, ErrorCode.auth.invalidToken, 'bad token');
    const user = this.findByIdentity(identity);
    if (user) return this.signedIn(user);
    return ok({
      accessToken: '',
      refreshToken: '',
      userId: '',
      fullName: identity.name,
      email: identity.email,
      requiresRegistration: true,
      legalVersion: this.legalVersion,
      roles: [],
    });
  }

  /** `register/*`: gửi lại cùng token → cùng tài khoản */
  private registerWithToken(token: string | undefined, body: Record<string, string>): FakeResponseInit {
    const fullName = (body.fullName ?? '').trim();
    if (!fullName) return fail(400, ErrorCode.validation.fieldRequired, 'Họ và tên là bắt buộc.');
    const identity = this.identities.get(token ?? '');
    if (!identity) return fail(401, ErrorCode.auth.invalidToken, 'bad token');
    const existing = this.findByIdentity(identity);
    if (existing) return this.signedIn(existing);
    if (body.acceptedLegalVersion !== this.legalVersion) {
      return fail(409, ErrorCode.business.legalVersionOutdated, 'outdated');
    }
    return this.signedIn(
      this.addUser({
        email: identity.email,
        fullName,
        logins: [`${identity.provider}:${identity.sub}`],
        legalAcceptedVersion: this.legalVersion,
      })
    );
  }

  private registerRoutes() {
    const add = (
      method: string,
      pattern: RegExp,
      handler: Route['handler'],
      auth = true
    ) => this.routes.push({ method, pattern, handler, auth });

    // ── Auth API ───────────────────────────────────────────────────────────
    add('POST', /^\/auth\/login\/google$/, ({ body }) => this.loginWithToken((body as Record<string, string>).token), false);
    add('POST', /^\/auth\/login\/apple$/, ({ body }) => this.loginWithToken((body as Record<string, string>).identityToken), false);
    add('POST', /^\/auth\/register\/google$/, ({ body }) => {
      const input = body as Record<string, string>;
      return this.registerWithToken(input.token, input);
    }, false);
    add('POST', /^\/auth\/register\/apple$/, ({ body }) => {
      const input = body as Record<string, string>;
      return this.registerWithToken(input.identityToken, input);
    }, false);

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
      this.users.delete(user!.email.toLowerCase() || id);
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
