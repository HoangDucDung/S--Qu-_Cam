import { router, type Href } from 'expo-router';

/**
 * Quay lại màn trước; không có lịch sử (VD mở thẳng bằng link sâu / thông báo) → thay bằng `fallback`
 * để không thoát khỏi app.
 */
export function goBackOr(fallback: Href): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
