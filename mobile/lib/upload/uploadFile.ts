import { File } from 'expo-file-system';

/**
 * Phần tệp để `FormData.append` khi upload ảnh.
 *
 * Expo SDK 58 thay `fetch` toàn cục bằng `expo/fetch`: phần tệp kiểu React Native `{ uri, name, type }`
 * KHÔNG được hỗ trợ ("Unsupported FormDataPart implementation") — chỉ nhận chuỗi, Blob hoặc đối tượng có
 * `bytes()`. Đối tượng này có cả hai: `bytes()` (đọc tệp qua expo-file-system, chỉ khi gửi) cho `expo/fetch`,
 * và `uri` cho fetch cũ của React Native / test.
 */
export function uploadFile(uri: string, name: string, type: string): Blob {
  const part = {
    uri,
    name,
    type,
    bytes: () => new File(uri).bytes(),
  };
  // lib.dom không mô tả được phần tệp này → cast khi append
  return part as unknown as Blob;
}
