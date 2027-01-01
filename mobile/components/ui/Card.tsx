import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Radius, Spacing, Typography, FontFamily, displayLineHeight } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';

export interface CardProps {
  children: React.ReactNode;
  title?: string;
  style?: ViewStyle | ViewStyle[];
}

export function Card({ children, title, style }: CardProps) {
  const styles = useStyles();
  return (
    <View style={[styles.card, style]}>
      {title && <Text style={styles.title}>{title}</Text>}
      {children}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    backgroundColor: c.bgSurface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: c.brand.border,
    padding: Spacing[4],
  },
  title: {
    fontFamily: FontFamily.display,
    fontSize: Typography.size.xl,
    lineHeight: displayLineHeight(Typography.size.xl),
    letterSpacing: -0.5,
    color: c.textPrimary,
    marginBottom: Spacing[6],
  },
}));
