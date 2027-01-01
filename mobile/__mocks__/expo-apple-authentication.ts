import React from 'react';
import { Pressable, type PressableProps } from 'react-native';

export const AppleAuthenticationButtonType = { CONTINUE: 1 };
export const AppleAuthenticationButtonStyle = { WHITE: 0, BLACK: 2 };
export function AppleAuthenticationButton(props: PressableProps) {
  return React.createElement(Pressable, { accessibilityRole: 'button', ...props });
}

/** Mock thủ công (Jest tự dùng cho mọi test) — Sign in with Apple. Mặc định máy KHÔNG hỗ trợ (chỉ nút Google). */
export const AppleAuthenticationScope = { FULL_NAME: 0, EMAIL: 1 };
export const isAvailableAsync = jest.fn().mockResolvedValue(false);
export const signInAsync = jest.fn();
export const formatFullName = jest.fn(
  (name: { givenName?: string | null; familyName?: string | null }) =>
    [name.familyName, name.givenName].filter(Boolean).join(' ')
);
