import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { formatShortDateTime, t } from '../i18n';
import type { AbsenceLog, Course } from '../types/models';
import { evaluateCourseRisk, formatNumber } from '../utils/risk';

interface CourseDetailModalProps {
  visible: boolean;
  course: Course | null;
  used: number;
  logs: AbsenceLog[];
  onClose: () => void;
  onEdit: (course: Course) => void;
  onReset: (courseId: string) => void;
  onDelete: (courseId: string) => void;
}

function confirmAction(
  title: string,
  message: string,
  confirmLabel: string,
  cancelLabel: string,
  onConfirm: () => void,
) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

export function CourseDetailModal({
  visible,
  course,
  used,
  logs,
  onClose,
  onEdit,
  onReset,
  onDelete,
}: CourseDetailModalProps) {
  const { colors } = useTheme();
  if (!course) return null;

  const risk = evaluateCourseRisk(used, course.maxAbsences, course.step);
  const unitLabel = t(`units.${course.unit}`);

  const handleReset = () => {
    confirmAction(
      t('detail.resetTitle'),
      t('detail.resetConfirm', { name: course.name }),
      t('actions.resetCounter'),
      t('actions.cancel'),
      () => onReset(course.id),
    );
  };

  const handleDelete = () => {
    confirmAction(
      t('detail.deleteTitle'),
      t('detail.deleteConfirm', { name: course.name }),
      t('actions.delete'),
      t('actions.cancel'),
      () => {
        onDelete(course.id);
        onClose();
      },
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />

          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
              {course.name}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityLabel={t('actions.close')}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>

          <View
            style={[
              styles.statsCard,
              { backgroundColor: colors.background, borderColor: colors.border },
            ]}
          >
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                {t('detail.usedLabel')}
              </Text>
              <Text style={[styles.statValue, { color: risk.color }]}>
                {formatNumber(used)} {unitLabel}
              </Text>
            </View>
            <View
              style={[styles.statDivider, { backgroundColor: colors.border }]}
            />
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                {t('detail.remainingLabel')}
              </Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {formatNumber(risk.remaining)} {unitLabel}
              </Text>
            </View>
            <View
              style={[styles.statDivider, { backgroundColor: colors.border }]}
            />
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textMuted }]}>
                {t('detail.maxLabel')}
              </Text>
              <Text style={[styles.statValue, { color: colors.text }]}>
                {formatNumber(course.maxAbsences)} {unitLabel}
              </Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={() => {
                onClose();
                onEdit(course);
              }}
              style={[
                styles.actionBtn,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Ionicons name="create-outline" size={16} color={colors.text} />
              <Text style={[styles.actionText, { color: colors.text }]}>
                {t('actions.edit')}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleReset}
              disabled={used <= 0}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  opacity: used <= 0 ? 0.4 : 1,
                },
              ]}
            >
              <Ionicons name="refresh-outline" size={16} color={colors.text} />
              <Text style={[styles.actionText, { color: colors.text }]}>
                {t('actions.resetCounter')}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleDelete}
              style={[
                styles.actionBtn,
                { backgroundColor: colors.dangerMuted },
              ]}
            >
              <Ionicons name="trash-outline" size={16} color={colors.danger} />
              <Text style={[styles.actionText, { color: colors.danger }]}>
                {t('actions.delete')}
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
            {t('detail.historyTitle')}
          </Text>

          <ScrollView
            style={styles.historyScroll}
            showsVerticalScrollIndicator={false}
          >
            {logs.length === 0 ? (
              <Text style={[styles.emptyText, { color: colors.textSubtle }]}>
                {t('detail.historyEmpty')}
              </Text>
            ) : (
              logs.map((log) => {
                const isAdd = log.delta > 0;
                const amount = formatNumber(Math.abs(log.delta));
                return (
                  <View
                    key={log.id}
                    style={[
                      styles.logRow,
                      { borderBottomColor: colors.border },
                    ]}
                  >
                    <Text
                      style={[styles.logDate, { color: colors.textMuted }]}
                    >
                      {formatShortDateTime(log.createdAt)}
                    </Text>
                    <Text
                      style={[
                        styles.logDelta,
                        { color: isAdd ? colors.danger : colors.primary },
                      ]}
                    >
                      {isAdd ? '+' : '−'}
                      {amount} {unitLabel}
                    </Text>
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    maxHeight: '82%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 8,
  },
  historyScroll: {
    maxHeight: 260,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: 12,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  logDate: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  logDelta: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
