import React from 'react';
import { renderHook, waitFor, act } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useAvatarPicker } from '@/hooks/business/useAvatarPicker';
import { PROFILE_KEYS } from '@/hooks/business/useProfile';
import { updateProfileAvatar } from '@/lib/api/business/business';
import { ErrorMessage } from '@/constants/errorMessage';
import { ErrorCode } from '@/constants/errorCode';
import { ApiError } from '@/types/ApiError';

jest.mock('@/lib/api/business/business', () => ({
  updateProfileAvatar: jest.fn(),
  fetchMyProfile: jest.fn(),
}));
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  MediaTypeOptions: { Images: 'Images' },
}));

function setup() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  const hook = renderHook(() => useAvatarPicker(), { wrapper: Wrapper });
  return { ...hook, invalidate };
}

const grant = (granted: boolean) =>
  (ImagePicker.requestMediaLibraryPermissionsAsync as jest.Mock).mockResolvedValue({ granted });
const pick = (result: object) =>
  (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue(result);

describe('useAvatarPicker', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('từ chối quyền → báo lỗi quyền, không mở thư viện, không tải lên', async () => {
    grant(false);
    const { result } = setup();

    await act(() => result.current.pickAvatar());

    expect(result.current.errorMessage).toBe(ErrorMessage.profile.avatarPermissionDenied);
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
    expect(updateProfileAvatar).not.toHaveBeenCalled();
  });

  it('huỷ chọn ảnh → không tải lên, không có lỗi', async () => {
    grant(true);
    pick({ canceled: true, assets: [] });
    const { result } = setup();

    await act(() => result.current.pickAvatar());

    expect(updateProfileAvatar).not.toHaveBeenCalled();
    expect(result.current.errorMessage).toBeNull();
  });

  it('chọn ảnh vuông → tải FormData field "avatar", isUploading trong lúc chờ, xong thì invalidate hồ sơ', async () => {
    grant(true);
    pick({ canceled: false, assets: [{ uri: 'file://a.jpg' }] });
    let resolveUpload: (v: unknown) => void = () => {};
    (updateProfileAvatar as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        resolveUpload = resolve;
      })
    );
    const { result, invalidate } = setup();

    await act(() => result.current.pickAvatar());

    expect(ImagePicker.launchImageLibraryAsync).toHaveBeenCalledWith(
      expect.objectContaining({ allowsEditing: true, aspect: [1, 1] })
    );
    const formData = (updateProfileAvatar as jest.Mock).mock.calls[0][0] as FormData;
    expect(formData).toBeInstanceOf(FormData);
    expect(formData.get('avatar')).toBeTruthy();
    await waitFor(() => expect(result.current.isUploading).toBe(true));

    await act(async () => resolveUpload(undefined));

    await waitFor(() => expect(result.current.isUploading).toBe(false));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: PROFILE_KEYS.myProfile });
    expect(result.current.errorMessage).toBeNull();
  });

  it('tải lên lỗi → báo lỗi tải ảnh', async () => {
    grant(true);
    pick({ canceled: false, assets: [{ uri: 'file://a.jpg' }] });
    (updateProfileAvatar as jest.Mock).mockRejectedValue(new Error('500'));
    const { result } = setup();

    await act(() => result.current.pickAvatar());

    await waitFor(() =>
      expect(result.current.errorMessage).toBe(ErrorMessage.profile.avatarUploadFailed)
    );
  });

  it.each([
    [ErrorCode.business.imageInvalidFormat, ErrorMessage.business.imageInvalidFormat],
    [ErrorCode.business.imageTooLarge, ErrorMessage.business.imageTooLarge],
  ])('máy chủ từ chối ảnh (mã %i) → nói rõ lý do', async (code, message) => {
    grant(true);
    pick({ canceled: false, assets: [{ uri: 'file://a.jpg' }] });
    (updateProfileAvatar as jest.Mock).mockRejectedValue(new ApiError(422, code, 'x'));
    const { result } = setup();

    await act(() => result.current.pickAvatar());

    await waitFor(() => expect(result.current.errorMessage).toBe(message));
  });
});
