import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { t } from '../i18n';
import type { UndoAction } from '../types/models';
import { formatNumber } from '../utils/risk';

interface UndoSnackbarProps {
  action: UndoAction | null;
  onUndo: () => void;
}

export function UndoSnackbar({ action, onUndo }: UndoSnackbarProps) {
  const { colors } = useTheme();
  if (!action) return null;

  const unitLabel = t(`units.${action.unit}`);
  const amount = formatNumber(Math.abs(action.deltaApplied));
  const label =
    action.deltaApplied > 0
      ? t('snackbar.added', {
          name: action.courseName,
          amount,
          unit: unitLabel,
        })
      : t('snackbar.removed', {
          name: action.courseName,
          amount,
          unit: unitLabel,
        });

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.isDark ? '#27272A' : '#0F172A',
          borderColor: colors.isDark ? '#3F3F46' : '#1E293B',
        },
      ]}
    >
      <Text style={styles.message} numberOfLines={1}>
        {label}
      </Text>
      <Pressable
        onPress={onUndo}
        accessibilityRole="button"
        accessibilityLabel={t('actions.undo')}
        style={({ pressed }) => [
          styles.undoBtn,
          { opacity: pressed ? 0.72 : 1 },
        ]}
      >
        <Text style={styles.undoText}>{t('actions.undo')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 90,
    maxWidth: 528,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  message: {
    flex: 1,
    color: '#FAFAFA',
    fontSize: 14,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  undoBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  undoText: {
    color: '#34D399',
    fontSize: 14,
    fontWeight: '700',
  },
});
