/**
 * Mock thủ công (Jest tự dùng cho mọi test) — cắt / nén ảnh tin.
 * Ghi lại thao tác vào `__calls` để test kiểm tra thông số cắt / resize / lưu.
 */
export const SaveFormat = { JPEG: 'jpeg', PNG: 'png', WEBP: 'webp' } as const;

export const __calls: { crop: unknown[]; resize: unknown[]; save: unknown[] } = {
  crop: [],
  resize: [],
  save: [],
};

export function __resetCalls() {
  __calls.crop = [];
  __calls.resize = [];
  __calls.save = [];
}

function context() {
  const ctx = {
    crop: (rect: unknown) => {
      __calls.crop.push(rect);
      return ctx;
    },
    resize: (size: unknown) => {
      __calls.resize.push(size);
      return ctx;
    },
    renderAsync: async () => ({
      saveAsync: async (options: unknown) => {
        __calls.save.push(options);
        return { uri: 'file:///prepared.jpg', width: 1080, height: 1080 };
      },
    }),
  };
  return ctx;
}

export const ImageManipulator = {
  manipulate: jest.fn(() => context()),
};
