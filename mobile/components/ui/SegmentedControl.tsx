import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Spacing, Typography, Radius } from '@/design/tokens';
import { makeStyles } from '@/theme/makeStyles';

interface SegmentedControlProps {
  options: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
}

export function SegmentedControl({ options, selectedIndex, onChange }: SegmentedControlProps) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      {options.map((option, index) => {
        const isSelected = index === selectedIndex;
        return (
          <Pressable
            key={option}
            style={[styles.option, isSelected && styles.optionSelected]}
            onPress={() => onChange(index)}
          >
            <Text style={[styles.text, isSelected && styles.textSelected]}>
              {option}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  container: {
    flexDirection: 'row',
    backgroundColor: c.bgElevated,
    borderRadius: Radius.full,
    padding: 4,
    marginVertical: Spacing[4],
  },
  option: {
    flex: 1,
    paddingVertical: Spacing[2],
    alignItems: 'center',
    borderRadius: Radius.full,
  },
  optionSelected: {
    backgroundColor: c.gold500,
  },
  text: {
    color: c.textMuted,
    fontFamily: 'BeVietnamPro_600SemiBold',
    fontSize: Typography.size.sm,
  },
  textSelected: {
    color: c.textOnGold,
  },
}));
