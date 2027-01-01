import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { useTheme } from '@/theme/useTheme';

interface DashedDividerProps {
  style?: StyleProp<ViewStyle>;
  /** Độ dày nét (mặc định 2 — như `border-top: 2px dashed` trong artifact) */
  thickness?: number;
}

/**
 * Đường kẻ ngang nét đứt (artifact B+: `border-top: 2px dashed rgba(74,44,34,.18)`).
 * Vẽ bằng SVG vì `borderStyle: 'dashed'` của React Native không hiện khi chỉ có một cạnh viền (iOS).
 */
export function DashedDivider({ style, thickness = 2 }: DashedDividerProps) {
  const { colors } = useTheme();
  return (
    <View style={[{ height: thickness }, style]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height={thickness}>
        <Line
          x1="0"
          y1={thickness / 2}
          x2="100%"
          y2={thickness / 2}
          stroke={colors.dividerOnDark}
          strokeWidth={thickness}
          strokeDasharray="6 5"
        />
      </Svg>
    </View>
  );
}
