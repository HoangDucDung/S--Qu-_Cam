import { router } from 'expo-router';

/** Lý do trả người dùng về màn đăng nhập. Chỉ các giá trị này được nhận từ tham số route — không truyền câu chữ. */
export const SIGN_IN_NOTICES = ['expired', 'suspended', 'apple-failed', 'apple-retry'] as const;
export type SignInNotice = (typeof SIGN_IN_NOTICES)[number];

export function parseSignInNotice(value: unknown): SignInNotice | null {
  return SIGN_IN_NOTICES.find((notice) => notice === value) ?? null;
}

/** Về màn đăng nhập (màn cũ còn trong lịch sử thì quay lại đúng nó), kèm lý do nếu có */
export function returnToSignIn(notice?: SignInNotice): void {
  router.dismissTo({ pathname: '/auth/login', params: notice ? { notice } : {} });
}
