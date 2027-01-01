/**
 * Hàm dùng chung sau refactor: `confirmDestructive`, `runWithToast` (lib/feedback), `goBackOr` (lib/navigation),
 * `nameInitial` (lib/format/fullName).
 */
import { Alert, Platform } from 'react-native';
import { router } from 'expo-router';
import { confirmDestructive, runWithToast } from '@/lib/feedback';
import { goBackOr } from '@/lib/navigation';
import { nameInitial } from '@/lib/format/fullName';
import { ApiError } from '@/types/ApiError';
import { currentConfirm, expectConfirm, pressConfirm } from '@/testing/confirmDialog';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() },
}));

beforeEach(() => {
  jest.clearAllMocks();
  Platform.OS = 'ios';
});

describe('confirmDestructive', () => {
  it('mở popup chung (KHÔNG Alert hệ thống): "Huỷ" + nút đỏ; bấm nút đỏ → onConfirm, đóng hộp', () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const onConfirm = jest.fn();
    confirmDestructive({ title: 'Xoá?', message: 'Không hoàn tác', confirmLabel: 'Xoá', onConfirm });

    const request = expectConfirm('Xoá?', 'Không hoàn tác');
    expect(request).toMatchObject({ cancelLabel: 'Huỷ', confirmLabel: 'Xoá' });
    expect(alertSpy).not.toHaveBeenCalled();

    pressConfirm('Xoá');
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(currentConfirm()).toBeNull();
    alertSpy.mockRestore();
  });

  it('đổi nhãn huỷ được (VD "Ở lại"); bấm huỷ → onCancel, không onConfirm', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    confirmDestructive({ title: 't', message: 'm', confirmLabel: 'Bỏ', cancelLabel: 'Ở lại', onConfirm, onCancel });

    expect(currentConfirm()).toMatchObject({ cancelLabel: 'Ở lại' });
    pressConfirm('Ở lại');
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('runWithToast', () => {
  it('thành công → trả kết quả + toast thông báo thành công', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await expect(runWithToast(async () => 42, 'Đã lưu')).resolves.toBe(42);
    expect(alertSpy).toHaveBeenCalledWith('Thông báo', 'Đã lưu');
    alertSpy.mockRestore();
  });

  it('thành công không có thông báo → không toast', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await runWithToast(async () => undefined);
    expect(alertSpy).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('lỗi → toast thông báo lỗi tiếng Việt, trả undefined (không ném)', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const error = new ApiError(400, 3101, 'Bạn đã đủ 10 bạn');
    await expect(runWithToast(() => Promise.reject(error), 'Đã gửi')).resolves.toBeUndefined();
    expect(alertSpy).toHaveBeenCalledTimes(1);
    expect(alertSpy.mock.calls[0][1]).not.toBe('Đã gửi');
    alertSpy.mockRestore();
  });
});

describe('goBackOr', () => {
  it('có lịch sử → back', () => {
    (router.canGoBack as jest.Mock).mockReturnValue(true);
    goBackOr('/(tabs)');
    expect(router.back).toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('không có lịch sử (mở bằng link sâu) → replace về màn dự phòng', () => {
    (router.canGoBack as jest.Mock).mockReturnValue(false);
    goBackOr('/post');
    expect(router.replace).toHaveBeenCalledWith('/post');
    expect(router.back).not.toHaveBeenCalled();
  });
});

describe('nameInitial', () => {
  it.each([
    ['Nguyễn Thị Minh Anh', 'A'],
    ['an@soquy.example', 'A'],
    ['  ', '?'],
    [undefined, '?'],
  ])('%p → %s', (name, initial) => {
    expect(nameInitial(name)).toBe(initial);
  });
});
