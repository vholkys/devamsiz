import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { t } from '../i18n';
import type { SyncStatus } from '../types/models';

interface SummaryHeaderProps {
  courseCount: number;
  criticalCount: number;
  syncStatus: SyncStatus;
  onPressSettings: () => void;
}

export function SummaryHeader({
  courseCount,
  criticalCount,
  syncStatus,
  onPressSettings,
}: SummaryHeaderProps) {
  const { colors } = useTheme();

  const syncDotColor =
    syncStatus === 'synced'
      ? '#10B981'
      : syncStatus === 'syncing'
        ? '#F59E0B'
        : syncStatus === 'unavailable'
          ? '#EF4444'
          : null;

  return (
    <View style={styles.container}>
      <View style={styles.titleColumn}>
        <View style={styles.titleRow}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('appName')}
          </Text>
          {syncDotColor ? (
            <View
              style={[styles.syncDot, { backgroundColor: syncDotColor }]}
              accessibilityLabel={
                syncStatus === 'unavailable'
                  ? t('settings.syncStatusUnavailable')
                  : t(syncStatus === 'syncing' ? 'settings.syncStatusSyncing' : 'settings.syncStatusSynced')
              }
            />
          ) : null}
        </View>
        <View style={styles.summaryRow}>
          <Text style={[styles.summaryText, { color: colors.textMuted }]}>
            {t('summary.coursesCount', { count: courseCount })}
          </Text>
          {criticalCount > 0 ? (
            <>
              <Text style={[styles.dotSep, { color: colors.textSubtle }]}>·</Text>
              <Text style={[styles.criticalText, { color: colors.danger }]}>
                {t('summary.criticalCount', { count: criticalCount })}
              </Text>
            </>
          ) : null}
        </View>
      </View>

      <Pressable
        onPress={onPressSettings}
        accessibilityRole="button"
        accessibilityLabel={t('settings.title')}
        style={({ pressed }) => [
          styles.settingsButton,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            opacity: pressed ? 0.72 : 1,
          },
        ]}
      >
        <Ionicons name="settings-outline" size={20} color={colors.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 16,
  },
  titleColumn: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 2,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
    gap: 6,
  },
  summaryText: {
    fontSize: 14,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  dotSep: {
    fontSize: 14,
    fontWeight: '600',
  },
  criticalText: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
