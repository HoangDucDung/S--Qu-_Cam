import { useCallback, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { ErrorMessage } from '@/constants/errorMessage';
import { resolveImageMimeType, type PickedAsset } from '@/lib/format/validateImageAsset';
import { normalizePickedImage } from '@/lib/image/normalizePickedImage';

/** Khớp giới hạn của `PUT /Funds/{id}/image` */
export const FUND_IMAGE_MAX_BYTES = 10 * 1024 * 1024;

/** Chọn ảnh quỹ (cắt vuông) từ thư viện. Chỉ giữ trên máy; gửi lên khi lưu quỹ. Ảnh không dùng được → `errorMessage` */
export function useFundImagePicker(onPicked: (image: PickedAsset) => void) {
  const [errorMessage, setErrorMessage] = useState('');

  const pickImage = useCallback(async () => {
    setErrorMessage('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage(ErrorMessage.fund.imagePermissionDenied);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    const picked = result.assets?.[0];
    if (result.canceled || !picked) return;

    const image = await normalizePickedImage(picked);
    if (!resolveImageMimeType(image)) setErrorMessage(ErrorMessage.fund.imageUnreadable);
    else if ((image.fileSize ?? 0) > FUND_IMAGE_MAX_BYTES) setErrorMessage(ErrorMessage.fund.imageTooLarge);
    else onPicked(image);
  }, [onPicked]);

  return { pickImage, errorMessage };
}
