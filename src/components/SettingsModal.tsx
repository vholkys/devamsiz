import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useCourses } from '../context/CoursesContext';
import { useTheme } from '../context/ThemeContext';
import type { InstallPromptState } from '../hooks/useInstallPrompt';
import { formatShortDateTime, t } from '../i18n';
import type { ThemePreference } from '../types/models';
import { formatNumber } from '../utils/risk';
import { KvkkModal } from './KvkkModal';

interface SettingsModalProps {
  visible: boolean;
  installPrompt: InstallPromptState;
  onClose: () => void;
  onOpenAuth: () => void;
}

export function SettingsModal({
  visible,
  installPrompt,
  onClose,
  onOpenAuth,
}: SettingsModalProps) {
  const { colors, preference, setPreference } = useTheme();
  const { user, isConfigured, signOut } = useAuth();
  const {
    activeSemester,
    archivedSemesters,
    syncStatus,
    lastSyncedAt,
    getCoursesForSemester,
    getCourseUsed,
    startNewSemester,
    removeAccount,
    exportBackup,
    importBackup,
    storageError,
    syncNow,
  } = useCourses();

  const [showArchive, setShowArchive] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [kvkkVisible, setKvkkVisible] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pasteModalVisible, setPasteModalVisible] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const handleStartNewSemester = () => {
    const title = t('settings.newSemesterTitle');
    const message = t('settings.newSemesterConfirm');
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`${title}\n\n${message}`)) {
        startNewSemester();
      }
      return;
    }
    Alert.alert(title, message, [
      { text: t('actions.cancel'), style: 'cancel' },
      {
        text: t('actions.confirm'),
        onPress: () => startNewSemester(),
      },
    ]);
  };

  const executeDeleteAccount = async (keepLocal: boolean) => {
    setDeleting(true);
    setDeleteError(null);
    const ok = await removeAccount(keepLocal);
    setDeleting(false);
    if (!ok) {
      setDeleteError(t('settings.deleteAccountError'));
      return;
    }

  };

  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const handleExportBackup = async () => {
    setBackupMessage(null);
    const json = exportBackup();
    const dateTag = new Date().toISOString().slice(0, 10);
    const filename = `devamsiz-yedek-${dateTag}.json`;

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      setBackupMessage({ ok: true, text: t('backup.exportedOk') });
      return;
    }

    try {
      await Share.share({ message: json, title: filename });
      setBackupMessage({ ok: true, text: t('backup.exportedOk') });
    } catch {
      // User dismissed share sheet
    }
  };

  const applyImportedJson = (raw: string) => {
    const result = importBackup(raw);
    if (!result.ok) {
      setBackupMessage({ ok: false, text: t('backup.importError') });
      return;
    }
    setBackupMessage({
      ok: true,
      text: t('backup.importedOk', { count: result.count ?? 0 }),
    });
  };

  const handleImportBackup = () => {
    setBackupMessage(null);
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          applyImportedJson(String(reader.result ?? ''));
        };
        reader.onerror = () => {
          setBackupMessage({ ok: false, text: t('backup.importError') });
        };
        reader.readAsText(file, 'utf-8');
      };
      input.click();
      return;
    }
    setPasteText('');
    setPasteModalVisible(true);
  };

  const handleOpenPrivacy = () => {
    setKvkkVisible(true);
  };

  const syncStatusLabel =
    syncStatus === 'syncing'
      ? t('settings.syncStatusSyncing')
      : syncStatus === 'synced'
        ? t('settings.syncStatusSynced')
        : syncStatus === 'unavailable'
          ? t('settings.syncStatusUnavailable')
          : t('settings.syncStatusIdle');

  const syncStatusColor =
    syncStatus === 'synced'
      ? colors.primary
      : syncStatus === 'unavailable'
        ? colors.danger
        : syncStatus === 'syncing'
          ? '#F59E0B'
          : colors.textMuted;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => { if (!deleting) onClose(); }}
    >
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <Pressable style={styles.backdrop} disabled={deleting} onPress={onClose} />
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
              {showArchive ? t('settings.archiveTitle') : t('settings.title')}
            </Text>
            <Pressable
              disabled={deleting}
              onPress={showArchive ? () => setShowArchive(false) : onClose}
              style={[
                styles.iconBtn,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Ionicons
                name={showArchive ? 'arrow-back' : 'close'}
                size={20}
                color={colors.text}
              />
            </Pressable>
          </View>

          {showArchive ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              style={styles.scroll}
            >
              {archivedSemesters.length === 0 ? (
                <Text style={[styles.mutedText, { color: colors.textSubtle }]}>
                  {t('settings.archiveEmpty')}
                </Text>
              ) : (
                archivedSemesters.map((sem) => {
                  const semCourses = getCoursesForSemester(sem.id);
                  return (
                    <View
                      key={sem.id}
                      style={[
                        styles.sectionCard,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.archiveHeader}>
                        <Text
                          style={[styles.cardTitle, { color: colors.text }]}
                        >
                          {sem.name}
                        </Text>
                        <Text
                          style={[
                            styles.smallMeta,
                            { color: colors.textMuted },
                          ]}
                        >
                          {t('settings.archiveCourseCount', {
                            count: semCourses.length,
                          })}
                        </Text>
                      </View>
                      {semCourses.map((course) => {
                        const used = getCourseUsed(course.id);
                        return (
                          <View
                            key={course.id}
                            style={[
                              styles.archiveCourseRow,
                              { borderTopColor: colors.border },
                            ]}
                          >
                            <Text
                              style={[
                                styles.archiveCourseName,
                                { color: colors.text },
                              ]}
                              numberOfLines={1}
                            >
                              {course.name}
                            </Text>
                            <Text
                              style={[
                                styles.archiveCourseValue,
                                { color: colors.textMuted },
                              ]}
                            >
                              {formatNumber(used)} /{' '}
                              {formatNumber(course.maxAbsences)}{' '}
                              {t(`units.${course.unit}`)}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  );
                })
              )}
            </ScrollView>
          ) : (
            <ScrollView
              pointerEvents={deleting ? 'none' : 'auto'}
              showsVerticalScrollIndicator={false}
              style={styles.scroll}
            >
              {/* Appearance */}
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('settings.appearanceSection')}
              </Text>
              <View
                style={[
                  styles.segmented,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                {(
                  [
                    ['system', t('settings.themeSystem')],
                    ['light', t('settings.themeLight')],
                    ['dark', t('settings.themeDark')],
                  ] as [ThemePreference, string][]
                ).map(([key, label]) => {
                  const selected = preference === key;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => setPreference(key)}
                      style={[
                        styles.segmentItem,
                        selected && { backgroundColor: colors.surfaceElevated },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          { color: selected ? colors.text : colors.textMuted },
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={[styles.noteText, { color: colors.textSubtle }]}>
                {t('settings.languageNote')}
              </Text>

              {/* Install App (web only, hidden once installed) */}
              {Platform.OS === 'web' && !installPrompt.isInstalled ? (
                <>
                  <Text
                    style={[styles.sectionLabel, { color: colors.textMuted }]}
                  >
                    {t('install.sectionTitle')}
                  </Text>
                  <View
                    style={[
                      styles.sectionCard,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.mutedText, { color: colors.textMuted }]}
                    >
                      {t('install.pwaDesc')}
                    </Text>

                    {installPrompt.canNativeInstall ? (
                      <Pressable
                        onPress={() => installPrompt.triggerInstall()}
                        style={[
                          styles.primaryBtn,
                          { backgroundColor: colors.primary },
                        ]}
                      >
                        <Ionicons
                          name="add-circle-outline"
                          size={18}
                          color={colors.primaryText}
                        />
                        <Text
                          style={[
                            styles.primaryBtnText,
                            { color: colors.primaryText },
                          ]}
                        >
                          {t('install.pwaButton')}
                        </Text>
                      </Pressable>
                    ) : null}

                    {installPrompt.isIOSWeb ? (
                      <View
                        style={[
                          styles.iosGuideBox,
                          {
                            backgroundColor: colors.surfaceElevated,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name="share-outline"
                          size={16}
                          color={colors.primary}
                        />
                        <Text
                          style={[styles.iosGuideText, { color: colors.text }]}
                        >
                          {t('install.iosGuide')}
                        </Text>
                      </View>
                    ) : installPrompt.androidApkUrl ? (
                      <Pressable
                        onPress={() => {
                          if (typeof window !== 'undefined') {
                            window.open(
                              installPrompt.androidApkUrl,
                              '_blank',
                              'noopener,noreferrer',
                            );
                          } else {
                            Linking.openURL(installPrompt.androidApkUrl).catch(
                              () => {},
                            );
                          }
                        }}
                        style={[
                          styles.secondaryBtn,
                          {
                            backgroundColor: colors.surfaceElevated,
                            marginTop: 10,
                          },
                        ]}
                      >
                        <Ionicons
                          name="logo-android"
                          size={16}
                          color={colors.primary}
                        />
                        <Text
                          style={[
                            styles.secondaryBtnText,
                            { color: colors.text },
                          ]}
                        >
                          {t('install.androidApkButton')}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </>
              ) : null}

              {/* Cloud Sync (only rendered when cloud sync is explicitly enabled) */}
              {isConfigured ? (
                <>
                  <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                    {t('settings.syncSection')}
                  </Text>
                  <View
                    style={[
                      styles.sectionCard,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    {user ? (
                      <>
                        <Text style={[styles.cardTitle, { color: colors.text }]}>
                          {user.email}
                        </Text>
                        <View style={styles.statusRow}>
                          <View
                            style={[
                              styles.statusDot,
                              { backgroundColor: syncStatusColor },
                            ]}
                          />
                          <Text
                            style={[
                              styles.statusText,
                              { color: syncStatusColor },
                            ]}
                          >
                            {syncStatusLabel}
                          </Text>
                        </View>
                        {lastSyncedAt ? (
                          <Text
                            style={[
                              styles.smallMeta,
                              { color: colors.textSubtle, marginTop: 4 },
                            ]}
                          >
                            {t('settings.syncLastSynced', {
                              time: formatShortDateTime(lastSyncedAt),
                            })}
                          </Text>
                        ) : null}

                        <View style={styles.syncActions}>
                          <Pressable
                            onPress={() => syncNow()}
                            disabled={syncStatus === 'syncing'}
                            style={[
                              styles.secondaryBtn,
                              {
                                backgroundColor: colors.surfaceElevated,
                                opacity: syncStatus === 'syncing' ? 0.6 : 1,
                              },
                            ]}
                          >
                            <Ionicons
                              name="sync-outline"
                              size={16}
                              color={colors.text}
                            />
                            <Text
                              style={[
                                styles.secondaryBtnText,
                                { color: colors.text },
                              ]}
                            >
                              {t('actions.syncNow')}
                            </Text>
                          </Pressable>

                          <Pressable
                            disabled={deleting || Boolean(storageError)}
                            onPress={() => signOut()}
                            style={[
                              styles.secondaryBtn,
                              { backgroundColor: colors.surfaceElevated },
                            ]}
                          >
                            <Ionicons
                              name="log-out-outline"
                              size={16}
                              color={colors.text}
                            />
                            <Text
                              style={[
                                styles.secondaryBtnText,
                                { color: colors.text },
                              ]}
                            >
                              {t('actions.signOut')}
                            </Text>
                          </Pressable>
                        </View>
                      </>
                    ) : (
                      <>
                        <Text
                          style={[styles.mutedText, { color: colors.textMuted }]}
                        >
                          {t('settings.syncLocalDesc')}
                        </Text>
                        <Pressable
                          onPress={() => {
                            onClose();
                            onOpenAuth();
                          }}
                          style={[
                            styles.primaryBtn,
                            { backgroundColor: colors.primary },
                          ]}
                        >
                          <Ionicons
                            name="cloud-upload-outline"
                            size={18}
                            color={colors.primaryText}
                          />
                          <Text
                            style={[
                              styles.primaryBtnText,
                              { color: colors.primaryText },
                            ]}
                          >
                            {t('settings.syncBackupCta')}
                          </Text>
                        </Pressable>
                      </>
                    )}
                  </View>
                </>
              ) : null}

              {/* Local JSON Backup & Restore */}
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('backup.sectionTitle')}
              </Text>
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text style={[styles.mutedText, { color: colors.textMuted }]}>
                  {t('backup.localOnlyBadge')}
                </Text>
                <Text
                  style={[
                    styles.smallMeta,
                    { color: colors.textSubtle, marginTop: 4 },
                  ]}
                >
                  {t('backup.description')}
                </Text>
                {Platform.OS === 'web' && installPrompt.isIOSWeb ? (
                  <Text
                    style={[
                      styles.smallMeta,
                      { color: '#F59E0B', marginTop: 8, lineHeight: 17 },
                    ]}
                  >
                    {t('backup.iosWarning')}
                  </Text>
                ) : null}
                <View style={styles.syncActions}>
                  <Pressable
                    onPress={handleExportBackup}
                    disabled={Boolean(storageError)}
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    <Ionicons
                      name="download-outline"
                      size={16}
                      color={colors.text}
                    />
                    <Text
                      style={[styles.secondaryBtnText, { color: colors.text }]}
                    >
                      {t('backup.exportButton')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleImportBackup}
                    disabled={Boolean(storageError)}
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    <Ionicons
                      name="cloud-download-outline"
                      size={16}
                      color={colors.text}
                    />
                    <Text
                      style={[styles.secondaryBtnText, { color: colors.text }]}
                    >
                      {t('backup.importButton')}
                    </Text>
                  </Pressable>
                </View>
                {backupMessage ? (
                  <Text
                    style={[
                      styles.smallMeta,
                      {
                        color: backupMessage.ok ? colors.primary : colors.danger,
                        marginTop: 8,
                        fontWeight: '600',
                      },
                    ]}
                  >
                    {backupMessage.text}
                  </Text>
                ) : null}
              </View>

              {/* Semesters */}
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {t('settings.semesterSection')}
              </Text>
              <View
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                {activeSemester ? (
                  <Text
                    style={[
                      styles.smallMeta,
                      { color: colors.textMuted, marginBottom: 6 },
                    ]}
                  >
                    {t('settings.currentSemester', {
                      name: activeSemester.name,
                    })}
                  </Text>
                ) : null}
                <Text style={[styles.mutedText, { color: colors.textSubtle }]}>
                  {t('settings.newSemesterDesc')}
                </Text>

                <View style={styles.semesterActions}>
                  <Pressable
                    onPress={handleStartNewSemester}
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    <Ionicons
                      name="sparkles-outline"
                      size={16}
                      color={colors.text}
                    />
                    <Text
                      style={[styles.secondaryBtnText, { color: colors.text }]}
                    >
                      {t('settings.newSemester')}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setShowArchive(true)}
                    style={[
                      styles.secondaryBtn,
                      { backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    <Ionicons
                      name="archive-outline"
                      size={16}
                      color={colors.text}
                    />
                    <Text
                      style={[styles.secondaryBtnText, { color: colors.text }]}
                    >
                      {t('settings.archiveTitle')} ({archivedSemesters.length})
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* Account Deletion */}
              {user ? (
                <>
                  <Text
                    style={[styles.sectionLabel, { color: colors.textMuted }]}
                  >
                    {t('settings.accountSection')}
                  </Text>
                  <Pressable
                    onPress={() => setConfirmingDelete(!confirmingDelete)}
                    disabled={deleting || Boolean(storageError)}
                    style={[
                      styles.dangerBtn,
                      { backgroundColor: colors.dangerMuted },
                    ]}
                  >
                    {deleting ? (
                      <ActivityIndicator size="small" color={colors.danger} />
                    ) : (
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={colors.danger}
                      />
                    )}
                    <Text
                      style={[styles.dangerBtnText, { color: colors.danger }]}
                    >
                      {t(confirmingDelete ? 'actions.cancel' : 'actions.deleteAccount')}
                    </Text>
                  </Pressable>
                  {confirmingDelete && (
                    <View style={{ gap: 12, marginTop: 12 }}>
                      <Text style={[styles.mutedText, { color: colors.text }]}>
                        {t('settings.deleteAccountConfirm')}
                      </Text>
                      {[true, false].map(keep => (
                        <Pressable
                          key={String(keep)}
                          accessibilityRole="button"
                          disabled={deleting || Boolean(storageError)}
                          style={[styles.dangerBtn, { backgroundColor: colors.dangerMuted }]}
                          onPress={() => executeDeleteAccount(keep)}
                        >
                          <Text style={[styles.dangerBtnText, { color: colors.danger }]}>
                            {t(keep ? 'settings.deleteAccountKeepLocal' : 'settings.deleteAccountClearAll')}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  )}
                  {deleteError ? (
                    <Text
                      style={[
                        styles.smallMeta,
                        { color: colors.danger, marginTop: 6 },
                      ]}
                    >
                      {deleteError}
                    </Text>
                  ) : null}
                </>
              ) : null}

              {/* Footer */}
              <Text style={[styles.disclaimerLine, { color: colors.textSubtle }]}>
                {t('settings.disclaimerShort')}
              </Text>
              <View style={styles.footerMeta}>
                <Pressable onPress={handleOpenPrivacy}>
                  <Text style={[styles.privacyLink, { color: colors.primary }]}>
                    {t('settings.privacyPolicy')}
                  </Text>
                </Pressable>
                <Text style={[styles.smallMeta, { color: colors.textSubtle }]}>
                  {t('settings.versionLabel', { version: '1.0.0' })}
                </Text>
              </View>
            </ScrollView>
          )}
        </View>
      </View>

      <KvkkModal
        visible={kvkkVisible}
        onClose={() => setKvkkVisible(false)}
      />

      <Modal
        visible={pasteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPasteModalVisible(false)}
      >
        <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
          <Pressable
            style={styles.backdrop}
            onPress={() => setPasteModalVisible(false)}
          />
          <View
            style={[
              styles.sheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.title, { color: colors.text, marginBottom: 10 }]}>
              {t('backup.pasteTitle')}
            </Text>
            <TextInput
              value={pasteText}
              onChangeText={setPasteText}
              multiline
              placeholder={t('backup.pastePlaceholder')}
              placeholderTextColor={colors.textSubtle}
              style={[
                styles.pasteInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
            <View style={styles.syncActions}>
              <Pressable
                onPress={() => setPasteModalVisible(false)}
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: colors.surfaceElevated },
                ]}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.text }]}>
                  {t('actions.cancel')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  applyImportedJson(pasteText);
                  setPasteModalVisible(false);
                }}
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[styles.secondaryBtnText, { color: colors.primaryText }]}
                >
                  {t('backup.pasteSubmit')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    maxHeight: '90%',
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
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingBottom: 8,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 16,
    marginBottom: 8,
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
  noteText: {
    fontSize: 12,
    marginTop: 6,
  },
  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  mutedText: {
    fontSize: 13,
    lineHeight: 19,
  },
  smallMeta: {
    fontSize: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  primaryBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  syncActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  semesterActions: {
    flexDirection: 'column',
    gap: 8,
    marginTop: 12,
  },
  secondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dangerBtn: {
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dangerBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  archiveHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  archiveCourseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  archiveCourseName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    marginRight: 8,
  },
  archiveCourseValue: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  footerMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 22,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  iosGuideBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  iosGuideText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  privacyLink: {
    fontSize: 13,
    fontWeight: '600',
  },
  disclaimerLine: {
    fontSize: 11.5,
    lineHeight: 16,
    marginTop: 18,
    textAlign: 'center',
  },
  pasteInput: {
    minHeight: 130,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    textAlignVertical: 'top',
  },
});
