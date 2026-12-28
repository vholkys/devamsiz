import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { t } from '../i18n';

interface KvkkModalProps {
  visible: boolean;
  onClose: () => void;
}

export function KvkkModal({ visible, onClose }: KvkkModalProps) {
  const { colors } = useTheme();
  const contactEmail = process.env.EXPO_PUBLIC_CONTACT_EMAIL?.trim() || '';

  const sections = [
    { title: t('kvkk.controllerTitle'), body: contactEmail ? `${t('kvkk.controllerBody')} (${contactEmail})` : t('kvkk.controllerBody') },
    { title: t('kvkk.localFirstTitle'), body: t('kvkk.localFirstBody') },
    { title: t('kvkk.dataTitle'), body: t('kvkk.dataBody') },
    { title: t('kvkk.crossBorderTitle'), body: t('kvkk.crossBorderBody') },
    { title: t('kvkk.rightsTitle'), body: t('kvkk.rightsBody') },
    { title: t('kvkk.disclaimerTitle'), body: t('kvkk.disclaimerBody') },
  ];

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
          <View
            style={[styles.handle, { backgroundColor: colors.borderStrong }]}
          />

          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t('kvkk.modalTitle')}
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

          <ScrollView
            style={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            {sections.map((section) => (
              <View key={section.title} style={styles.block}>
                <Text style={[styles.blockTitle, { color: colors.primary }]}>
                  {section.title}
                </Text>
                <Text style={[styles.blockBody, { color: colors.textMuted }]}>
                  {section.body}
                </Text>
              </View>
            ))}

            {Platform.OS === 'web' ? (
              <Pressable
                onPress={() => {
                  if (typeof window !== 'undefined') {
                    window.open('./privacy.html', '_blank', 'noopener,noreferrer');
                  }
                }}
                style={[
                  styles.fullPageBtn,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <Ionicons name="open-outline" size={16} color={colors.text} />
                <Text style={[styles.fullPageText, { color: colors.text }]}>
                  {t('kvkk.openFullPage')}
                </Text>
              </Pressable>
            ) : null}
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
    paddingBottom: 24,
    maxHeight: '86%',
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
    marginBottom: 12,
  },
  title: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexShrink: 1,
  },
  block: {
    marginBottom: 14,
  },
  blockTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  blockBody: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  fullPageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  fullPageText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
