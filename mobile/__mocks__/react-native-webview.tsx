/**
 * Mock Jest cho react-native-webview (module native) — bảng trượt văn bản pháp lý.
 * WebView = View giữ nguyên props (`source`, `onLoad`, `onError`, `onHttpError`, `onShouldStartLoadWithRequest`…).
 * Không tự tải trang — test gọi `fireEvent(web, 'load')`, `fireEvent(web, 'error')`, hoặc đọc `props.onShouldStartLoadWithRequest`.
 */
import React from 'react';
import { View, type ViewProps } from 'react-native';

export function WebView(props: ViewProps & Record<string, unknown>) {
  return <View {...props} />;
}

export default WebView;
