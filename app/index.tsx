import { Ionicons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CourseCard } from '../src/components/CourseCard';
import { CourseDetailModal } from '../src/components/CourseDetailModal';
import { CourseFormModal } from '../src/components/CourseFormModal';
import { InstallHintBar } from '../src/components/InstallHintBar';
import { SettingsModal } from '../src/components/SettingsModal';
import { SummaryHeader } from '../src/components/SummaryHeader';
import { UndoSnackbar } from '../src/components/UndoSnackbar';
import { useAuth } from '../src/context/AuthContext';
import { useCourses } from '../src/context/CoursesContext';
import { useTheme } from '../src/context/ThemeContext';
import { useInstallPrompt } from '../src/hooks/useInstallPrompt';
import { t } from '../src/i18n';
import type { Course } from '../src/types/models';
import { evaluateCourseRisk } from '../src/utils/risk';

export default function HomeScreen() {
  const { user } = useAuth();
  return <Home key={user?.id ?? 'guest'} />;
}

function Home() {
  const pathname = usePathname();
  const router = useRouter();
  const { colors } = useTheme();
  const { user, isPasswordRecovery } = useAuth();
  const installPrompt = useInstallPrompt();
  const {
    loaded, guestCount, decideGuest, storageError, retryStorage,
    activeCourses,
    syncStatus,
    undoAction,
    getCourseUsed,
    getCourseLogs,
    addCourse,
    updateCourse,
    deleteCourse,
    incrementCourse,
    decrementCourse,
    resetCourseCounter,
    undoLastAction,
    syncNow,
  } = useCourses();

  const [formVisible, setFormVisible] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (isPasswordRecovery && pathname !== '/auth') {
      router.push('/auth');
    }
  }, [isPasswordRecovery, pathname, router]);

  const selectedCourse = useMemo(
    () => activeCourses.find((c) => c.id === selectedCourseId) ?? null,
    [activeCourses, selectedCourseId],
  );

  const criticalCount = useMemo(
    () =>
      activeCourses.filter((course) => {
        const used = getCourseUsed(course.id);
        const risk = evaluateCourseRisk(used, course.maxAbsences, course.step);
        return (
          risk.level === 'critical' ||
          risk.level === 'at_limit' ||
          risk.level === 'over_limit'
        );
      }).length,
    [activeCourses, getCourseUsed],
  );

  const handleRefresh = async () => {
    if (!user) return;
    setRefreshing(true);
    await syncNow();
    setRefreshing(false);
  };

  const openAddForm = () => {
    setEditingCourse(null);
    setFormVisible(true);
  };

  const openEditForm = (course: Course) => {
    setEditingCourse(course);
    setFormVisible(true);
  };

  if (guestCount || storageError === 'read') {
    const question = guestCount > 0;
    return (
      <SafeAreaView style={[styles.safe, styles.centerState, { backgroundColor: colors.background }]}>
        <View style={[styles.emptyCard, { maxWidth: 420, margin: 20, backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {question ? t('settings.guestQuestion', { count: guestCount }) : t('settings.readError')}
          </Text>
          <Pressable accessibilityRole="button" style={[styles.emptyCta, { backgroundColor: colors.primary }]}
            onPress={() => question ? decideGuest(true) : retryStorage()}>
            <Text style={[styles.emptyCtaText, { color: colors.primaryText }]}>
              {t(question ? 'settings.importGuest' : 'actions.retry')}
            </Text>
          </Pressable>
          {question && (
            <Pressable accessibilityRole="button" style={{ padding: 14 }} onPress={() => decideGuest(false)}>
              <Text style={[styles.emptyCtaText, { color: colors.text }]}>{t('settings.keepGuest')}</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <View style={styles.shell}>
        <SummaryHeader
          courseCount={activeCourses.length}
          criticalCount={criticalCount}
          syncStatus={syncStatus}
          onPressSettings={() => setSettingsVisible(true)}
        />

        {storageError === 'write' && (
          <Pressable accessibilityRole="button" onPress={retryStorage}
            style={{ padding: 12, backgroundColor: colors.dangerMuted }}>
            <Text style={{ color: colors.danger, textAlign: 'center' }}>
              {t('settings.writeError')} · {t('actions.retry')}
            </Text>
          </Pressable>
        )}

        <InstallHintBar
          visible={!installPrompt.isInstalled && !installPrompt.dismissed}
          isIOSWeb={installPrompt.isIOSWeb}
          canNativeInstall={installPrompt.canNativeInstall}
          onInstallPress={() => {
            if (installPrompt.canNativeInstall) {
              installPrompt.triggerInstall();
            } else {
              setSettingsVisible(true);
            }
          }}
          onDismiss={installPrompt.dismissBanner}
        />

        {!loaded ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <FlatList
            data={activeCourses}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.listContent,
              activeCourses.length === 0 && styles.emptyListContent,
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={
              user ? (
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  tintColor={colors.primary}
                />
              ) : undefined
            }
            renderItem={({ item }) => (
              <CourseCard
                course={item}
                used={getCourseUsed(item.id)}
                onPressCard={() => setSelectedCourseId(item.id)}
                onIncrement={() => incrementCourse(item.id)}
                onDecrement={() => decrementCourse(item.id)}
              />
            )}
            ListEmptyComponent={
              <View
                style={[
                  styles.emptyCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.emptyIconWrap,
                    { backgroundColor: colors.riskBg.safe },
                  ]}
                >
                  <Ionicons
                    name="checkmark-done-outline"
                    size={30}
                    color={colors.primary}
                  />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {t('summary.emptyTitle')}
                </Text>
                <Text
                  style={[styles.emptySubtitle, { color: colors.textMuted }]}
                >
                  {t('summary.emptySubtitle')}
                </Text>
                <Pressable
                  onPress={openAddForm}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.emptyCta,
                    {
                      backgroundColor: colors.primary,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Ionicons name="add" size={20} color={colors.primaryText} />
                  <Text
                    style={[styles.emptyCtaText, { color: colors.primaryText }]}
                  >
                    {t('summary.addFirstCourse')}
                  </Text>
                </Pressable>
              </View>
            }
          />
        )}

        {activeCourses.length > 0 ? (
          <View style={styles.fabContainer} pointerEvents="box-none">
            <Pressable
              onPress={openAddForm}
              accessibilityRole="button"
              accessibilityLabel={t('actions.addCourse')}
              style={({ pressed }) => [
                styles.fab,
                {
                  backgroundColor: colors.primary,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <Ionicons name="add" size={22} color={colors.primaryText} />
              <Text style={[styles.fabText, { color: colors.primaryText }]}>
                {t('actions.addCourse')}
              </Text>
            </Pressable>
          </View>
        ) : null}

        <UndoSnackbar action={undoAction} onUndo={undoLastAction} />
      </View>

      {formVisible && <CourseFormModal
        unitLocked={Boolean(editingCourse && getCourseLogs(editingCourse.id).length)}
        editingCourse={editingCourse}
        onClose={() => {
          setFormVisible(false);
          setEditingCourse(null);
        }}
        onSubmit={(values) => {
          if (editingCourse) {
            updateCourse(editingCourse.id, values);
          } else {
            addCourse(values);
          }
        }}
      />}

      <CourseDetailModal
        visible={Boolean(selectedCourse)}
        course={selectedCourse}
        used={selectedCourse ? getCourseUsed(selectedCourse.id) : 0}
        logs={selectedCourse ? getCourseLogs(selectedCourse.id) : []}
        onClose={() => setSelectedCourseId(null)}
        onEdit={openEditForm}
        onReset={resetCourseCounter}
        onDelete={deleteCourse}
      />

      {settingsVisible && loaded && <SettingsModal
        visible
        installPrompt={installPrompt}
        onClose={() => setSettingsVisible(false)}
        onOpenAuth={() => router.push('/auth')}
      />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 112,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 48,
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 22,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 22,
    height: 50,
    borderRadius: 14,
  },
  emptyCtaText: {
    fontSize: 15,
    fontWeight: '700',
  },
  fabContainer: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 20,
    alignItems: 'center',
  },
  fab: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 54,
    paddingHorizontal: 26,
    borderRadius: 999,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  fabText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
