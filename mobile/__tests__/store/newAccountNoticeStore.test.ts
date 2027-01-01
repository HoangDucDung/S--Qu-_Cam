import { useNewAccountNoticeStore } from '@/store/auths/newAccountNoticeStore';

describe('newAccountNoticeStore', () => {
  beforeEach(() => useNewAccountNoticeStore.getState().dismiss());

  it('mặc định không có gì để báo; show → giữ cách đăng nhập; dismiss → xoá', () => {
    expect(useNewAccountNoticeStore.getState().provider).toBeNull();
    useNewAccountNoticeStore.getState().show('apple');
    expect(useNewAccountNoticeStore.getState().provider).toBe('apple');
    useNewAccountNoticeStore.getState().dismiss();
    expect(useNewAccountNoticeStore.getState().provider).toBeNull();
  });

  it('không lưu xuống máy (không dùng persist)', () => {
    expect((useNewAccountNoticeStore as unknown as { persist?: unknown }).persist).toBeUndefined();
  });
});
