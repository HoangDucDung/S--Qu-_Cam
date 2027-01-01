import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AppToastHost, APP_TOAST_DURATION_MS } from '@/components/business/AppToastHost';
import { showAppToast } from '@/lib/notify';
import { useAppToastStore } from '@/store/business/appToastStore';

describe('Thông báo kiểu app (AppToastHost)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    act(() => useAppToastStore.getState().hide());
  });
  afterEach(() => jest.useRealTimers());

  it('showAppToast → hiện thẻ trong app rồi tự ẩn', () => {
    render(<AppToastHost />);
    expect(screen.queryByTestId('app-toast')).toBeNull();

    act(() => showAppToast('Đã chuyển "Phở Thìn" sang Đã đến'));
    expect(screen.getByTestId('app-toast')).toBeTruthy();
    expect(screen.getByText('Đã chuyển "Phở Thìn" sang Đã đến')).toBeTruthy();

    act(() => jest.advanceTimersByTime(APP_TOAST_DURATION_MS));
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });

  it('chạm thẻ → ẩn ngay', () => {
    render(<AppToastHost />);
    act(() => showAppToast('Xong'));
    fireEvent.press(screen.getByTestId('app-toast'));
    expect(screen.queryByTestId('app-toast')).toBeNull();
  });
});
