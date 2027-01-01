/**
 * Mock Jest cho file `.svg` (metro dùng react-native-svg-transformer, Jest thì không).
 * Không có mock này, `import Logo from '@/assets/logo.svg'` trả về số (asset id) và
 * React báo "Element type is invalid: ... got: number".
 */
import React from 'react';
import { View, type ViewProps } from 'react-native';

export default function SvgMock(props: ViewProps) {
  return <View testID="svg-mock" {...props} />;
}
