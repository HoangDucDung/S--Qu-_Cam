import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Radius, Spacing, Typography } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';

export interface ErrorBannerProps {
  message: string;
  style?: ViewStyle | ViewStyle[];
}

export function ErrorBanner({ message, style }: ErrorBannerProps) {
  const styles = useStyles();
  if (!message) return null;
  
  return (
    <View style={[styles.banner, style]}>
      <Text style={styles.text}>⚠️ {message}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  banner: {
    backgroundColor: c.errorBg,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing[4],
    paddingVertical: Spacing[3],
    marginBottom: Spacing[4],
    borderWidth: 1,
    borderColor: c.error,
  },
  text: {
    fontFamily: 'Inter_500Medium',
    fontSize: Typography.size.sm,
    lineHeight: Typography.lineHeight.sm,
    color: c.error,
  },
}));
