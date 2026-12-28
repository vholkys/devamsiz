import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { t } from '../i18n';

interface InstallHintBarProps {
  visible: boolean;
  isIOSWeb: boolean;
  canNativeInstall: boolean;
  onInstallPress: () => void;
  onDismiss: () => void;
}

export function InstallHintBar({
  visible,
  isIOSWeb,
  canNativeInstall,
  onInstallPress,
  onDismiss,
}: InstallHintBarProps) {
  const { colors } = useTheme();

  if (Platform.OS !== 'web' || !visible) {
    return null;
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Ionicons
        name={isIOSWeb ? 'share-outline' : 'download-outline'}
        size={17}
        color={colors.primary}
      />
      <Text
        style={[styles.text, { color: colors.textMuted }]}
        numberOfLines={2}
      >
        {isIOSWeb ? t('install.bannerIos') : t('install.bannerTitle')}
      </Text>

      {!isIOSWeb ? (
        <Pressable
          onPress={onInstallPress}
          accessibilityRole="button"
          accessibilityLabel={
            canNativeInstall ? t('install.pwaButton') : t('install.bannerAction')
          }
          style={({ pressed }) => [
            styles.installBtn,
            {
              backgroundColor: colors.riskBg.safe,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Text style={[styles.installText, { color: colors.primary }]}>
            {t('install.bannerAction')}
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel={t('install.dismissLabel')}
        hitSlop={8}
        style={({ pressed }) => [
          styles.closeBtn,
          { opacity: pressed ? 0.65 : 1 },
        ]}
      >
        <Ionicons name="close" size={16} color={colors.textSubtle} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  text: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '500',
    lineHeight: 17,
  },
  installBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  installText: {
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
