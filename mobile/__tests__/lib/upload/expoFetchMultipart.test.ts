/**
 * Body multipart mà `expo/fetch` (fetch toàn cục của SDK 58) thật sự gửi khi tải ảnh lên.
 * Dùng CHÍNH code chuyển FormData của Expo — bắt lại lỗi "Unsupported FormDataPart implementation".
 */
import { installFormDataPatch } from 'expo/src/winter/FormData';
import { convertFormDataAsync } from 'expo/src/winter/fetch/convertFormData';
import { uploadFile } from '@/lib/upload/uploadFile';

const mockJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation(() => ({ bytes: async () => mockJpeg })),
}));

const RNFormData = jest.requireActual('react-native/Libraries/Network/FormData').default;
installFormDataPatch(RNFormData);
// Trên máy thật phần vá của Expo cài `entries()` (yield từng [tên, giá trị]); môi trường Jest bỏ qua bước này
RNFormData.prototype.entries ??= function* (this: { _parts: [string, unknown][] }) {
  yield* this._parts;
};
const originalFormData = global.FormData;
beforeAll(() => {
  global.FormData = RNFormData;
});
afterAll(() => {
  global.FormData = originalFormData;
});

describe('multipart tải ảnh qua expo/fetch', () => {
  it('có phần ảnh (tên tệp, image/jpeg, đúng byte)', async () => {
    const form = new FormData();
    form.append('avatar', uploadFile('file:///cache/avatar.jpg', 'avatar.jpg', 'image/jpeg'));
    const { body, boundary } = await convertFormDataAsync(form as never, 'B');
    expect(boundary).toBe('B');
    const text = Buffer.from(body).toString('latin1');

    expect(text).toContain('content-disposition: form-data; name="avatar"; filename="avatar.jpg"\r\ncontent-type: image/jpeg\r\n\r\n');
    expect(Buffer.from(body).includes(Buffer.from(mockJpeg))).toBe(true);
    expect(text.trimEnd().endsWith('--B--')).toBe(true);
  });

  it('phần tệp kiểu cũ { uri } thì expo/fetch từ chối — lý do phải dùng uploadFile', async () => {
    const form = new RNFormData();
    form.append('photo', { uri: 'file:///x.jpg', name: 'x.jpg', type: 'image/jpeg' });
    await expect(convertFormDataAsync(form, 'B')).rejects.toThrow('Unsupported FormDataPart implementation');
  });
});
