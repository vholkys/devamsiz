import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { parseAmount } from '../utils/risk';
import { useTheme } from '../context/ThemeContext';
import { t } from '../i18n';
import type { AbsenceUnit, Course } from '../types/models';

const MAX_PRESETS = [4, 6, 8, 12, 14];
const STEP_PRESETS = [1, 2, 3, 4];

interface CourseFormModalProps {
  unitLocked: boolean;
  editingCourse: Course | null;
  onClose: () => void;
  onSubmit: (values: {
    name: string;
    maxAbsences: number;
    unit: AbsenceUnit;
    step: number;
  }) => void;
}

export function CourseFormModal({
  unitLocked,
  editingCourse,
  onClose,
  onSubmit,
}: CourseFormModalProps) {
  const { colors } = useTheme();
  const [name, setName] = useState(editingCourse?.name ?? '');
  const [maxText, setMaxText] = useState(String(editingCourse?.maxAbsences ?? 12));
  const [unit, setUnit] = useState<AbsenceUnit>(editingCourse?.unit ?? 'saat');
  const [stepText, setStepText] = useState(String(editingCourse?.step ?? 1));
  const [submitted, setSubmitted] = useState(false);
  const trimmed = name.trim();
  const parsedMax = parseAmount(maxText, 9999.9);
  const parsedStep = parseAmount(stepText, 999.9);

  const handleSave = () => {
    setSubmitted(true);
    if (!trimmed || parsedMax === null || parsedStep === null) return;
    onSubmit({
      name: trimmed,
      maxAbsences: parsedMax,
      unit,
      step: parsedStep,
    });
    onClose();
  };

  const unitShort = t(`units.${unit}`);

  return (
    <Modal
      visible
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.borderStrong }]} />
          <Text style={[styles.title, { color: colors.text }]}>
            {editingCourse ? t('form.editTitle') : t('form.newTitle')}
          </Text>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.formScroll}
          >
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('form.nameLabel')}
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('form.namePlaceholder')}
              placeholderTextColor={colors.textSubtle}
              autoFocus={!editingCourse && Platform.OS !== 'web'}
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            {submitted && !trimmed && (
              <Text style={[styles.error, { color: colors.danger }]}>{t('form.errorName')}</Text>
            )}
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('form.unitLabel')}
            </Text>
            <View
              style={[
                styles.segmented,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
            >
              {(['saat', 'ders'] as const).map((item) => {
                const selected = unit === item;
                return (
                  <Pressable
                    key={item}
                    disabled={unitLocked}
                    accessibilityState={{ disabled: unitLocked, selected }}
                    onPress={() => setUnit(item)}
                    style={[
                      styles.segmentItem,
                      unitLocked && !selected && { opacity: 0.4 },
                      selected && { backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: selected ? colors.text : colors.textMuted },
                      ]}
                    >
                      {t(`units.${item}Label`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {unitLocked && (
              <Text style={[styles.hint, { color: colors.textMuted }]}>{t('form.unitLocked')}</Text>
            )}
            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('form.maxLabel')}
            </Text>
            <TextInput
              value={maxText}
              onChangeText={setMaxText}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            />
            {submitted && parsedMax === null && (
              <Text style={[styles.error, { color: colors.danger }]}>{t('form.errorMax')}</Text>
            )}
            <View style={styles.chipRow}>
              {MAX_PRESETS.map((preset) => {
                const active = maxText === String(preset);
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setMaxText(String(preset))}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.background,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.primaryText : colors.text },
                      ]}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textMuted }]}>
              {t('form.stepLabel', { unit: unitShort })}
            </Text>
            <View style={styles.stepRow}>
              <TextInput
                value={stepText}
                onChangeText={setStepText}
                keyboardType="decimal-pad"
                style={[
                  styles.stepInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              />
              <View style={styles.stepChips}>
                {STEP_PRESETS.map((preset) => {
                  const active = stepText === String(preset);
                  return (
                    <Pressable
                      key={preset}
                      onPress={() => setStepText(String(preset))}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? colors.primary
                            : colors.background,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: active ? colors.primaryText : colors.text },
                        ]}
                      >
                        +{preset}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <Text style={[styles.hint, { color: colors.textSubtle }]}>
              {t('form.stepHint')}
            </Text>

            {submitted && parsedStep === null ? (
              <Text style={[styles.error, { color: colors.danger }]}>
                {t('form.errorStep')}
              </Text>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={onClose}
              style={[
                styles.footerBtn,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Text style={[styles.footerBtnText, { color: colors.text }]}>
                {t('actions.cancel')}
              </Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              style={[
                styles.footerBtn,
                styles.saveBtn,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[styles.footerBtnText, { color: colors.primaryText }]}
              >
                {t('actions.save')}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    paddingBottom: 20,
    maxHeight: '85%',
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  formScroll: {
    flexShrink: 1,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepInput: {
    width: 72,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 16,
    textAlign: 'center',
  },
  stepChips: {
    flex: 1,
    flexWrap: 'wrap',
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  hint: {
    fontSize: 12,
    marginTop: 6,
  },
  error: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  footerBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flex: 1.4,
  },
  footerBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
