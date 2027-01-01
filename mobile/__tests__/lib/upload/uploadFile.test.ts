import { uploadFile } from '@/lib/upload/uploadFile';

const mockBytes = jest.fn(async (_uri: string) => new Uint8Array([1, 2, 3]));
jest.mock('expo-file-system', () => ({
  File: jest.fn().mockImplementation((uri: string) => ({ uri, bytes: () => mockBytes(uri) })),
}));

describe('uploadFile', () => {
  it('có name / type / uri và bytes() đọc tệp khi gửi (expo/fetch)', async () => {
    const part = uploadFile('file:///a.jpg', 'a.jpg', 'image/jpeg') as unknown as {
      uri: string;
      name: string;
      type: string;
      bytes: () => Promise<Uint8Array>;
    };
    expect(part).toMatchObject({ uri: 'file:///a.jpg', name: 'a.jpg', type: 'image/jpeg' });
    expect(mockBytes).not.toHaveBeenCalled();
    expect(await part.bytes()).toEqual(new Uint8Array([1, 2, 3]));
    expect(mockBytes).toHaveBeenCalledWith('file:///a.jpg');
  });
});
