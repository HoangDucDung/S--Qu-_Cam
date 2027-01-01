import { useCallback, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { useUpdateAvatar } from './useUpdateAvatar';
import { ErrorCode } from '@/constants/errorCode';
import { ErrorMessage } from '@/constants/errorMessage';
import { hasErrorCode } from '@/lib/errors/resolveErrorMessage';
import { uploadFile } from '@/lib/upload/uploadFile';
import { normalizePickedImage } from '@/lib/image/normalizePickedImage';

/**
 * Chọn ảnh từ thư viện (cắt vuông) rồi tải lên làm ảnh đại diện.
 *
 * Tách khỏi màn Hồ sơ để UI chỉ gọi hook. Upload thành công
 * thì `useUpdateAvatar` invalidate hồ sơ → avatar mới hiện ở cả Hồ sơ và Home.
 */
export function useAvatarPicker() {
  const updateAvatar = useUpdateAvatar();
  const [permissionDenied, setPermissionDenied] = useState(false);

  const isUploading = updateAvatar.isPending;
  const { mutate, reset } = updateAvatar;

  const pickAvatar = useCallback(async () => {
    if (isUploading) return; // Đang tải → bỏ qua lần nhấn lặp

    setPermissionDenied(false);
    reset();

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setPermissionDenied(true);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || result.assets.length === 0) return;

    // HEIC / ảnh quá lớn → JPEG thu nhỏ (máy chủ chỉ nhận JPEG / PNG / WebP)
    const picked = result.assets[0];
    const image = await normalizePickedImage({
      uri: picked.uri,
      fileName: picked.fileName ?? null,
      mimeType: picked.mimeType ?? null,
      fileSize: picked.fileSize ?? null,
      width: picked.width,
      height: picked.height,
    });
    const mimeType = image.mimeType?.toLowerCase() || 'image/jpeg';
    const formData = new FormData();
    formData.append('avatar', uploadFile(image.uri, `avatar.${mimeType.split('/')[1] ?? 'jpg'}`, mimeType));
    mutate(formData);
  }, [isUploading, mutate, reset]);

  const errorMessage = permissionDenied
    ? ErrorMessage.profile.avatarPermissionDenied
    : updateAvatar.isError
      ? uploadErrorMessage(updateAvatar.error)
      : null;

  return { pickAvatar, isUploading, errorMessage };
}

/** Máy chủ từ chối ảnh: sai định dạng / quá 5 MB → nói rõ; lỗi khác → câu chung */
function uploadErrorMessage(error: unknown): string {
  if (hasErrorCode(error, ErrorCode.business.imageInvalidFormat)) return ErrorMessage.business.imageInvalidFormat;
  if (hasErrorCode(error, ErrorCode.business.imageTooLarge)) return ErrorMessage.business.imageTooLarge;
  return ErrorMessage.profile.avatarUploadFailed;
}
