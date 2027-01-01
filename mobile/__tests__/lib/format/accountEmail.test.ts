import { accountEmailLabel } from '@/lib/format/accountEmail';
import type { AuthProvider } from '@/types/auths/AuthProvider';

const HIDDEN = 'Email được Apple ẩn';

describe('accountEmailLabel', () => {
  it.each<[string, string | null | undefined, AuthProvider[] | undefined, string | null]>([
    ['email thường', ' an@soquy.example ', ['google'], 'an@soquy.example'],
    ['địa chỉ trung chuyển của Apple', 'x7@PrivateRelay.appleid.com', ['apple'], HIDDEN],
    ['địa chỉ trung chuyển, chưa biết cách đăng nhập', 'x7@privaterelay.appleid.com', undefined, HIDDEN],
    ['Apple không gửi email', '', ['apple'], HIDDEN],
    ['Google rỗng', '', ['google'], null],
    ['rỗng, không rõ nguồn', null, undefined, null],
  ])('%s', (_name, email, providers, expected) => {
    expect(accountEmailLabel(email, providers)).toBe(expected);
  });
});
