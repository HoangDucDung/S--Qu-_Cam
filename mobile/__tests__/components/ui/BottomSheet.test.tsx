/**
 * BottomSheet — kéo thanh nắm xuống để đóng.
 * Hồi quy: thanh nắm phải nhận cử chỉ NGAY KHI CHẠM (onStartShouldSetResponder) — trước đây chỉ chờ "move" nên trên
 * máy thật chạm vào thanh nắm rồi kéo, bảng không đi xuống.
 */
import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { BottomSheet } from '@/components/ui/BottomSheet';

/** Sự kiện chạm tối thiểu cho PanResponder (một ngón, toạ độ trang) */
function touchEvent(pageY: number, timestamp: number, active = true, previousPageY = pageY) {
  const touch = {
    touchActive: active,
    startPageX: 100,
    startPageY: 100,
    startTimeStamp: 0,
    currentPageX: 100,
    currentPageY: pageY,
    currentTimeStamp: timestamp,
    previousPageX: 100,
    previousPageY,
    previousTimeStamp: timestamp,
  };
  const touchHistory = {
    numberActiveTouches: active ? 1 : 0,
    indexOfSingleActiveTouch: 0,
    mostRecentTimeStamp: timestamp,
    touchBank: [touch],
  };
  return {
    touchHistory,
    nativeEvent: { touches: active ? [{ pageX: 100, pageY }] : [], changedTouches: [{ pageX: 100, pageY }], pageX: 100, pageY, timestamp },
    currentTarget: 1,
    target: 1,
  };
}

function renderSheet(onClose = jest.fn()) {
  render(
    <BottomSheet visible onClose={onClose} testID="sheet">
      <Text>Nội dung</Text>
    </BottomSheet>
  );
  return { onClose, grabber: screen.getByTestId('bottom-sheet-grabber') };
}

/** Chạm thanh nắm ở y = 100, kéo tới `toY` trong `ms` mili giây rồi thả */
function dragGrabber(grabber: ReturnType<typeof screen.getByTestId>, toY: number, ms = 1000) {
  const start = touchEvent(100, 0);
  expect(grabber.props.onStartShouldSetResponder(start)).toBe(true);
  grabber.props.onResponderGrant(start);
  grabber.props.onResponderMove(touchEvent(toY, ms, true, 100));
  grabber.props.onResponderRelease(touchEvent(toY, ms, false));
}

describe('BottomSheet — kéo thanh nắm', () => {
  it('thanh nắm nhận cử chỉ ngay khi chạm, vùng chạm cao ≥ 44', () => {
    const { grabber } = renderSheet();

    expect(grabber.props.onStartShouldSetResponder(touchEvent(100, 0))).toBe(true);
    expect(grabber.props.style).toMatchObject({ minHeight: 44 });
  });

  it('kéo xuống quá ngưỡng rồi thả → đóng', () => {
    const { onClose, grabber } = renderSheet();

    dragGrabber(grabber, 300);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('kéo chậm một đoạn ngắn rồi thả → không đóng (bảng bật về)', () => {
    const { onClose, grabber } = renderSheet();

    dragGrabber(grabber, 130, 2000);

    expect(onClose).not.toHaveBeenCalled();
  });

  it('đang kéo thì không nhường cử chỉ cho thành phần khác', () => {
    const { grabber } = renderSheet();

    expect(grabber.props.onResponderTerminationRequest(touchEvent(150, 100))).toBe(false);
  });
});
