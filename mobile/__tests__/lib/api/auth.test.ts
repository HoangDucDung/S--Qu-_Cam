import { authApi, setTokens } from '@/lib/apiClient';
import { loginWithApple, loginWithGoogle } from '@/lib/api/auths/auth';

jest.mock('@/lib/apiClient', () => ({
  authApi: { post: jest.fn() },
  setTokens: jest.fn(),
  getRefreshToken: jest.fn(),
  clearTokens: jest.fn(),
}));

const post = authApi.post as jest.Mock;
const session = { accessToken: 'a', refreshToken: 'r', userId: 'u', fullName: 'An', email: 'an@x.vn', isNewAccount: false, roles: [] };

beforeEach(() => {
  jest.clearAllMocks();
  post.mockResolvedValue(session);
});

describe('login/apple — fullName', () => {
  const sentName = () => (post.mock.calls[0][1] as { fullName?: string }).fullName;

  it('dài hơn 200 ký tự → cắt còn 200 (máy chủ từ chối cả lần đăng nhập nếu dài hơn)', async () => {
    await loginWithApple({ identityToken: 't', nonce: 'n', fullName: 'a'.repeat(201) });
    expect(sentName()).toBe('a'.repeat(200));
  });

  it('không cắt đôi emoji ở vị trí 200', async () => {
    await loginWithApple({ identityToken: 't', nonce: 'n', fullName: `${'a'.repeat(199)}😀` });
    expect(sentName()).toBe('a'.repeat(199));
  });
});

it('máy chủ trả fullName / email / roles null → chuỗi và mảng rỗng, vẫn lưu phiên', async () => {
  post.mockResolvedValue({ ...session, fullName: null, email: null, roles: null });
  await expect(loginWithGoogle({ token: 't' })).resolves.toMatchObject({ fullName: '', email: '', roles: [] });
  expect(setTokens).toHaveBeenCalledWith('a', 'r');
});
