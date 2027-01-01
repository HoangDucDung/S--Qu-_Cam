import { captureAppleReturn } from '@/lib/auth/appleWebSignIn';

/** expo-router gọi với mọi link hệ thống mở app, TRƯỚC khi điều hướng. Ném lỗi ở đây làm app không mở được. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return captureAppleReturn(path);
}
