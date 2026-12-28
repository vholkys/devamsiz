import React, { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { t } from '../i18n';
import type { Course } from '../types/models';
import { evaluateCourseRisk, formatNumber } from '../utils/risk';

interface CourseCardProps {
  course: Course;
  used: number;
  onPressCard: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
}

export function CourseCard({
  course,
  used,
  onPressCard,
  onIncrement,
  onDecrement,
}: CourseCardProps) {
  const { colors } = useTheme();
  const risk = evaluateCourseRisk(used, course.maxAbsences, course.step);
  const [progressAnim] = useState(() => new Animated.Value(risk.ratio));

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: risk.ratio,
      duration: 240,
      useNativeDriver: false,
    }).start();
  }, [progressAnim, risk.ratio]);

  const unitLabel = t(`units.${course.unit}`);
  const badgeLabel = t(`risk.${risk.level}`);
  const badgeBg = colors.riskBg[risk.level];

  const remainingText =
    risk.level === 'over_limit'
      ? t('card.overBy', { count: formatNumber(risk.overBy), unit: unitLabel })
      : risk.level === 'at_limit'
        ? t('card.zeroRemaining', { unit: unitLabel })
        : t('card.remaining', {
            count: formatNumber(risk.remaining),
            unit: unitLabel,
          });

  const canDecrement = used > 0;
  const stepLabel = `+${formatNumber(course.step)}`;
  const cardBorderColor =
    risk.level === 'over_limit' ? '#991B1B' : colors.border;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Pressable
      onPress={onPressCard}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: cardBorderColor,
          borderWidth: risk.level === 'over_limit' ? 1.5 : 1,
          opacity: pressed ? 0.96 : 1,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Text
          style={[styles.courseName, { color: colors.text }]}
          numberOfLines={1}
        >
          {course.name}
        </Text>
        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          <View style={[styles.badgeDot, { backgroundColor: risk.color }]} />
          <Text style={[styles.badgeText, { color: risk.color }]}>
            {badgeLabel}
          </Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <Text
          style={[
            styles.remainingText,
            {
              color:
                risk.level === 'at_limit' || risk.level === 'over_limit'
                  ? risk.color
                  : colors.text,
            },
          ]}
        >
          {remainingText}
        </Text>
        <Text style={[styles.ratioText, { color: colors.textMuted }]}>
          {t('card.usedOfMax', {
            used: formatNumber(used),
            max: formatNumber(course.maxAbsences),
            unit: unitLabel,
          })}
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: colors.track }]}>
        <Animated.View
          style={[
            styles.fill,
            {
              width: progressWidth,
              backgroundColor: risk.color,
            },
          ]}
        />
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            if (canDecrement) onDecrement();
          }}
          disabled={!canDecrement}
          accessibilityRole="button"
          accessibilityLabel={t('card.decrementLabel', { name: course.name })}
          style={({ pressed }) => [
            styles.counterBtn,
            styles.minusBtn,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.borderStrong,
              opacity: !canDecrement ? 0.35 : pressed ? 0.72 : 1,
            },
          ]}
        >
          <Text style={[styles.minusText, { color: colors.text }]}>−</Text>
        </Pressable>

        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            onIncrement();
          }}
          accessibilityRole="button"
          accessibilityLabel={t('card.incrementLabel', { name: course.name })}
          style={({ pressed }) => [
            styles.counterBtn,
            styles.plusBtn,
            {
              backgroundColor:
                risk.level === 'over_limit' || risk.level === 'at_limit'
                  ? risk.color
                  : colors.primary,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.plusText,
              {
                color:
                  risk.level === 'over_limit' || risk.level === 'at_limit'
                    ? '#FFFFFF'
                    : colors.primaryText,
              },
            ]}
          >
            {stepLabel}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  courseName: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 10,
  },
  remainingText: {
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  ratioText: {
    fontSize: 14,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  counterBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusBtn: {
    flex: 1,
    borderWidth: 1,
  },
  plusBtn: {
    flex: 2,
  },
  minusText: {
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 24,
  },
  plusText: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
