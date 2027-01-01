/**
 * Unit test cho các tiện ích còn thiếu độ phủ:
 *   - lib/notify.ts       (Toast trên Android / Alert trên iOS)
 *   - lib/api/business/business.ts (hồ sơ: đúng method/endpoint)
 */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

import { Alert, Platform, ToastAndroid } from 'react-native';
import { showToast } from '@/lib/notify';
import * as business from '@/lib/api/business/business';
import { businessApi } from '@/lib/apiClient';

describe('lib/notify — showToast', () => {
  const originalOS = Platform.OS;
  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS });
    jest.restoreAllMocks();
  });

  it('Android → ToastAndroid.show(LONG), không bật Alert', () => {
    Object.defineProperty(Platform, 'OS', { value: 'android' });
    const toast = jest.spyOn(ToastAndroid, 'show').mockImplementation(() => undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    showToast('Đã lưu');

    expect(toast).toHaveBeenCalledWith('Đã lưu', ToastAndroid.LONG);
    expect(alert).not.toHaveBeenCalled();
  });

  it('iOS → Alert với tiêu đề mặc định "Thông báo" hoặc tiêu đề truyền vào', () => {
    Object.defineProperty(Platform, 'OS', { value: 'ios' });
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    showToast('Đã lưu');
    showToast('Lỗi mạng', 'Lỗi');

    expect(alert).toHaveBeenNthCalledWith(1, 'Thông báo', 'Đã lưu');
    expect(alert).toHaveBeenNthCalledWith(2, 'Lỗi', 'Lỗi mạng');
  });
});

describe('lib/api/business/business', () => {
  afterEach(() => jest.restoreAllMocks());

  it('fetchMyProfile: map đủ field kèm số điện thoại', async () => {
    jest.spyOn(businessApi, 'get').mockResolvedValue({
      userId: 'u1',
      userName: 'an',
      fullName: 'Nguyễn An',
      email: 'an@x.vn',
      phoneNumber: '0912345678',
      isPublic: false,
    });

    await expect(business.fetchMyProfile()).resolves.toMatchObject({
      id: 'u1',
      username: 'an',
      displayName: 'Nguyễn An',
      phoneNumber: '0912345678',
      isPublic: false,
      avatarUrl: null,
    });
  });

  it('fetchMyProfile: giá trị lạ / rỗng → null, isPublic mặc định true', async () => {
    jest.spyOn(businessApi, 'get').mockResolvedValue({
      id: 'u2',
      username: 'b',
      phoneNumber: '',
    });

    await expect(business.fetchMyProfile()).resolves.toMatchObject({
      id: 'u2',
      username: 'b',
      displayName: '',
      phoneNumber: null,
      isPublic: true,
    });
  });

  it('updateProfileInfo / updateProfileAvatar gọi PUT đúng endpoint', async () => {
    const put = jest.spyOn(businessApi, 'put').mockResolvedValue({});
    const form = new FormData();

    await business.updateProfileInfo({ fullName: 'Trần Bình', phoneNumber: '0912345678' });
    await business.updateProfileAvatar(form);

    expect(put).toHaveBeenNthCalledWith(1, '/User', { fullName: 'Trần Bình', phoneNumber: '0912345678' });
    expect(put).toHaveBeenNthCalledWith(2, '/User/avatar', form, expect.any(Object));
  });
});
