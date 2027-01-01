import React from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GuardedPressable, PRESS_COOLDOWN_MS } from '@/components/ui/GuardedPressable';
import { Button } from '@/components/ui/Button';

function deferred() {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function renderGuarded(onPress: () => unknown, props: { busy?: boolean; disabled?: boolean } = {}) {
  return render(
    <GuardedPressable accessibilityRole="button" accessibilityLabel="Gửi" onPress={onPress} {...props}>
      <Text>Gửi</Text>
    </GuardedPressable>
  );
}

describe('GuardedPressable', () => {
  afterEach(() => jest.useRealTimers());

  it('handler trả Promise: bấm liên tiếp chỉ gọi 1 lần, khoá + busy tới khi Promise xong', async () => {
    const task = deferred();
    const onPress = jest.fn(() => task.promise);
    renderGuarded(onPress);

    const button = screen.getByRole('button', { name: 'Gửi' });
    fireEvent.press(button);
    fireEvent.press(button);
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Gửi' }).props.accessibilityState).toMatchObject({
      disabled: true,
      busy: true,
    });

    await act(async () => task.resolve());
    expect(screen.getByRole('button', { name: 'Gửi' }).props.accessibilityState).toMatchObject({ busy: false });
    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('Promise lỗi vẫn mở khoá', async () => {
    const task = deferred();
    const onPress = jest.fn(() => task.promise);
    renderGuarded(onPress);

    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    await act(async () => {
      task.reject(new Error('lỗi'));
      await task.promise.catch(() => undefined);
    });
    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('handler đồng bộ: khoá trong PRESS_COOLDOWN_MS rồi mở', () => {
    jest.useFakeTimers();
    const onPress = jest.fn();
    renderGuarded(onPress);

    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    act(() => jest.advanceTimersByTime(PRESS_COOLDOWN_MS));
    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('handler đồng bộ + busy: khoá tới khi busy tắt rồi mở ngay (không chờ hết cooldown)', () => {
    jest.useFakeTimers();
    const onPress = jest.fn();
    const ui = (busy: boolean) => (
      <GuardedPressable accessibilityRole="button" accessibilityLabel="Gửi" onPress={onPress} busy={busy}>
        <Text>Gửi</Text>
      </GuardedPressable>
    );
    const { rerender } = render(ui(false));

    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    rerender(ui(true)); // mutate → isPending
    act(() => jest.advanceTimersByTime(PRESS_COOLDOWN_MS * 4)); // API chậm hơn cooldown → vẫn khoá
    rerender(ui(false)); // API xong
    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    expect(onPress).toHaveBeenCalledTimes(2);

    rerender(ui(true));
    rerender(ui(false)); // API xong trước cooldown → mở ngay
    fireEvent.press(screen.getByRole('button', { name: 'Gửi' }));
    expect(onPress).toHaveBeenCalledTimes(3);
  });

  it('busy (isPending từ hook) → không gọi handler, accessibilityState.busy', () => {
    const onPress = jest.fn();
    renderGuarded(onPress, { busy: true });

    const button = screen.getByRole('button', { name: 'Gửi' });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('disabled → không gọi handler, không báo busy', () => {
    const onPress = jest.fn();
    renderGuarded(onPress, { disabled: true });

    const button = screen.getByRole('button', { name: 'Gửi' });
    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: false });
    fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('Button — chặn bấm hai lần', () => {
  it('onPress trả Promise: bấm liên tiếp chỉ gọi 1 lần', async () => {
    const task = deferred();
    const onPress = jest.fn(() => task.promise);
    render(<Button title="Lưu" onPress={onPress} />);

    fireEvent.press(screen.getByRole('button'));
    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalledTimes(1);
    await act(async () => task.resolve());
  });

  it('isLoading → khoá nút', () => {
    const onPress = jest.fn();
    render(<Button title="Lưu" onPress={onPress} isLoading />);

    fireEvent.press(screen.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByRole('button').props.accessibilityState).toMatchObject({ disabled: true, busy: true });
  });
});
