import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KvkkModal } from '../src/components/KvkkModal';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { t } from '../src/i18n';

export default function AuthScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const {
    isConfigured,
    isPasswordRecovery,
    recoveryError,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    resetPassword,
    updatePassword,
    clearPasswordRecovery,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [kvkkConsent, setKvkkConsent] = useState(false);
  const [kvkkVisible, setKvkkVisible] = useState(false);

  const handleBack = () => {
    if (isPasswordRecovery) {
      clearPasswordRecovery();
    }
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleEmailSubmit = async () => {
    setError(null);
    setInfoMessage(null);

    if (!isConfigured) {
      setError(t('auth.errorNotConfigured'));
      return;
    }

    if (mode === 'forgot') {
      if (!email.includes('@')) {
        setError(t('auth.errorEmailOnly'));
        return;
      }
      setSubmitting(true);
      const res = await resetPassword(email);
      setSubmitting(false);

      if (!res.ok) {
        setError(res.error || t('auth.errorGeneric'));
        return;
      }
      setInfoMessage(t('auth.resetSentMessage'));
      return;
    }

    if (!email.includes('@') || password.length < 6) {
      setError(t('auth.errorInvalid'));
      return;
    }

    if (mode === 'signup' && !kvkkConsent) {
      setError(t('kvkk.consentError'));
      return;
    }

    setSubmitting(true);
    const res =
      mode === 'signin'
        ? await signInWithEmail(email, password)
        : await signUpWithEmail(email, password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || t('auth.errorGeneric'));
      return;
    }

    if (res.needsEmailConfirmation) {
      setInfoMessage(
        `${t('auth.emailSentTitle')} — ${t('auth.emailSentMessage')}`,
      );
      return;
    }

    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const handleUpdatePassword = async () => {
    setError(null);
    setInfoMessage(null);

    if (newPassword.length < 6) {
      setError(t('auth.errorInvalid'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('auth.passwordMismatch'));
      return;
    }

    setSubmitting(true);
    const res = await updatePassword(newPassword);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || t('auth.errorGeneric'));
      return;
    }

    setInfoMessage(t('auth.passwordUpdated'));
    setTimeout(() => router.replace('/'), 600);
  };

  const handleGoogle = async () => {
    setError(null);
    setInfoMessage(null);

    if (!isConfigured) {
      setError(t('auth.errorNotConfigured'));
      return;
    }

    setSubmitting(true);
    const res = await signInWithGoogle();
    setSubmitting(false);

    if (!res.ok) {
      if (res.error !== 'cancelled') {
        setError(t('auth.errorGoogle'));
      }
      return;
    }

    if (Platform.OS !== 'web') {
      if (router.canGoBack()) router.back();
      else router.replace('/');
    }
  };

  const title = isPasswordRecovery
    ? t('auth.newPasswordTitle')
    : mode === 'forgot'
      ? t('auth.resetTitle')
      : t('auth.title');

  const subtitle = recoveryError && !isPasswordRecovery && mode === 'signin'
    ? t('auth.recoveryError')
    : isPasswordRecovery
    ? t('auth.newPasswordSubtitle')
    : mode === 'forgot'
      ? t('auth.resetSubtitle')
      : t('auth.subtitle');

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel={t('actions.back')}
              style={[
                styles.backBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Ionicons name="arrow-back" size={20} color={colors.text} />
            </Pressable>
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.riskBg.safe },
              ]}
            >
              <Ionicons
                name={
                  isPasswordRecovery || mode === 'forgot'
                    ? 'key-outline'
                    : 'cloud-outline'
                }
                size={28}
                color={colors.primary}
              />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {!isConfigured ? t('auth.localOnlyNotice') : subtitle}
            </Text>

            {!isConfigured ? (
              <Pressable
                onPress={handleBack}
                style={[
                  styles.submitBtn,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[styles.submitText, { color: colors.primaryText }]}
                >
                  {t('actions.back')}
                </Text>
              </Pressable>
            ) : isPasswordRecovery ? (
              <>
                <Text style={[styles.label, { color: colors.textMuted }]}>
                  {t('auth.newPasswordLabel')}
                </Text>
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor={colors.textSubtle}
                  secureTextEntry
                  autoCapitalize="none"
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />

                <Text style={[styles.label, { color: colors.textMuted }]}>
                  {t('auth.confirmPasswordLabel')}
                </Text>
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder={t('auth.passwordPlaceholder')}
                  placeholderTextColor={colors.textSubtle}
                  secureTextEntry
                  autoCapitalize="none"
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />

                {error ? (
                  <Text style={[styles.error, { color: colors.danger }]}>
                    {error}
                  </Text>
                ) : null}

                {infoMessage ? (
                  <Text style={[styles.info, { color: colors.primary }]}>
                    {infoMessage}
                  </Text>
                ) : null}

                <Pressable
                  onPress={handleUpdatePassword}
                  disabled={submitting}
                  style={[
                    styles.submitBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: submitting ? 0.6 : 1,
                    },
                  ]}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={colors.primaryText} />
                  ) : (
                    <Text
                      style={[styles.submitText, { color: colors.primaryText }]}
                    >
                      {t('auth.updatePasswordButton')}
                    </Text>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                {mode !== 'forgot' && process.env.EXPO_PUBLIC_GOOGLE_ENABLED === 'true' ? (
                  <>
                    <Pressable
                      onPress={handleGoogle}
                      disabled={submitting}
                      style={[
                        styles.googleBtn,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.borderStrong,
                          opacity: submitting ? 0.6 : 1,
                        },
                      ]}
                    >
                      <Ionicons
                        name="logo-google"
                        size={18}
                        color={colors.text}
                      />
                      <Text style={[styles.googleText, { color: colors.text }]}>
                        {t('auth.googleButton')}
                      </Text>
                    </Pressable>

                    <View style={styles.dividerRow}>
                      <View
                        style={[
                          styles.dividerLine,
                          { backgroundColor: colors.border },
                        ]}
                      />
                      <Text
                        style={[
                          styles.dividerText,
                          { color: colors.textSubtle },
                        ]}
                      >
                        {t('auth.orDivider')}
                      </Text>
                      <View
                        style={[
                          styles.dividerLine,
                          { backgroundColor: colors.border },
                        ]}
                      />
                    </View>
                  </>
                ) : null}

                <Text style={[styles.label, { color: colors.textMuted }]}>
                  {t('auth.emailLabel')}
                </Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t('auth.emailPlaceholder')}
                  placeholderTextColor={colors.textSubtle}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />

                {mode !== 'forgot' ? (
                  <>
                    <Text style={[styles.label, { color: colors.textMuted }]}>
                      {t('auth.passwordLabel')}
                    </Text>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder={t('auth.passwordPlaceholder')}
                      placeholderTextColor={colors.textSubtle}
                      secureTextEntry
                      autoCapitalize="none"
                      style={[
                        styles.input,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                          color: colors.text,
                        },
                      ]}
                    />

                    {mode === 'signup' ? (
                      <View style={styles.consentWrap}>
                        <Pressable
                          onPress={() => setKvkkVisible(true)}
                          accessibilityRole="link"
                        >
                          <Text
                            style={[styles.noticeLink, { color: colors.primary }]}
                          >
                            {t('kvkk.readNotice')}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            setKvkkConsent((prev) => !prev);
                            setError(null);
                          }}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: kvkkConsent }}
                          style={styles.consentRow}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              {
                                borderColor: kvkkConsent
                                  ? colors.primary
                                  : colors.borderStrong,
                                backgroundColor: kvkkConsent
                                  ? colors.primary
                                  : 'transparent',
                              },
                            ]}
                          >
                            {kvkkConsent ? (
                              <Ionicons
                                name="checkmark"
                                size={14}
                                color={colors.primaryText}
                              />
                            ) : null}
                          </View>
                          <Text
                            style={[
                              styles.consentText,
                              { color: colors.textMuted },
                            ]}
                          >
                            {t('kvkk.consentLabel')}
                          </Text>
                        </Pressable>
                      </View>
                    ) : null}

                    {mode === 'signin' ? (
                      <Pressable
                        onPress={() => {
                          setMode('forgot');
                          setError(null);
                          setInfoMessage(null);
                        }}
                        accessibilityRole="button"
                        style={styles.forgotBtn}
                      >
                        <Text
                          style={[
                            styles.forgotText,
                            { color: colors.textMuted },
                          ]}
                        >
                          {t('auth.forgotPassword')}
                        </Text>
                      </Pressable>
                    ) : null}
                  </>
                ) : null}

                {error ? (
                  <Text style={[styles.error, { color: colors.danger }]}>
                    {error}
                  </Text>
                ) : null}

                {infoMessage ? (
                  <Text style={[styles.info, { color: colors.primary }]}>
                    {infoMessage}
                  </Text>
                ) : null}

                <Pressable
                  onPress={handleEmailSubmit}
                  disabled={submitting}
                  style={[
                    styles.submitBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: submitting ? 0.6 : 1,
                    },
                  ]}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color={colors.primaryText} />
                  ) : (
                    <Text
                      style={[styles.submitText, { color: colors.primaryText }]}
                    >
                      {mode === 'forgot'
                        ? t('auth.sendResetLink')
                        : mode === 'signin'
                          ? t('actions.signIn')
                          : t('actions.signUp')}
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => {
                    setMode((prev) =>
                      prev === 'signin' ? 'signup' : 'signin',
                    );
                    setError(null);
                    setInfoMessage(null);
                    setKvkkConsent(false);
                  }}
                  style={styles.switchBtn}
                >
                  <Text style={[styles.switchText, { color: colors.primary }]}>
                    {mode === 'forgot'
                      ? t('auth.backToSignIn')
                      : mode === 'signin'
                        ? t('auth.switchToSignUp')
                        : t('auth.switchToSignIn')}
                  </Text>
                </Pressable>

                {mode === 'signin' ? (
                  <Pressable
                    onPress={() => setKvkkVisible(true)}
                    style={styles.signinNoticeBtn}
                  >
                    <Text
                      style={[
                        styles.signinNoticeText,
                        { color: colors.textSubtle },
                      ]}
                    >
                      {t('kvkk.readNotice')}
                    </Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <KvkkModal
        visible={kvkkVisible}
        onClose={() => setKvkkVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  topBar: {
    marginBottom: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
    marginBottom: 20,
  },
  googleBtn: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleText: {
    fontSize: 15,
    fontWeight: '600',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: 8,
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
  },
  error: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
  },
  info: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 12,
  },
  submitBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  submitText: {
    fontSize: 15,
    fontWeight: '700',
  },
  switchBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 6,
  },
  switchText: {
    fontSize: 14,
    fontWeight: '600',
  },
  consentWrap: {
    marginTop: 14,
    gap: 8,
  },
  noticeLink: {
    fontSize: 13,
    fontWeight: '600',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  consentText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  signinNoticeBtn: {
    marginTop: 6,
    alignItems: 'center',
    paddingVertical: 4,
  },
  signinNoticeText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
