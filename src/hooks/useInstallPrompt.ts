import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

const DISMISS_KEY = '@devamsiz/install_banner_dismissed_v1';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface InstallPromptState {
  isInstalled: boolean;
  dismissed: boolean;
  isIOSWeb: boolean;
  isAndroidWeb: boolean;
  canNativeInstall: boolean;
  androidApkUrl: string;
  triggerInstall: () => Promise<boolean>;
  dismissBanner: () => void;
}

export function useInstallPrompt(): InstallPromptState {
  const androidApkUrl =
    process.env.EXPO_PUBLIC_ANDROID_APK_URL?.trim() || '';

  const isWeb = Platform.OS === 'web';
  const [isInstalled, setIsInstalled] = useState(!isWeb);
  const [dismissed, setDismissed] = useState(true);
  const [isIOSWeb, setIsIOSWeb] = useState(false);
  const [isAndroidWeb, setIsAndroidWeb] = useState(false);
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (!isWeb || typeof window === 'undefined') return;

    const nav = window.navigator as Navigator & { standalone?: boolean };
    const ua = nav.userAgent || '';
    const ios = /iphone|ipad|ipod/i.test(ua);
    const android = /android/i.test(ua);

    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches === true ||
      nav.standalone === true;
    let active = true;
    // Read client-only values after hydration.
    Promise.resolve().then(() => {
      if (!active) return;
      setIsIOSWeb(ios);
      setIsAndroidWeb(android);
      setIsInstalled(standalone);
    });
    AsyncStorage.getItem(DISMISS_KEY)
      .then((val) => {
        if (active) {
          setDismissed(val === '1');
        }
      })
      .catch(() => {
        if (active) {
          setDismissed(false);
        }
      });

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      active = false;
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt,
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [isWeb]);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    AsyncStorage.setItem(DISMISS_KEY, '1').catch(() => {});
  }, []);

  const triggerInstall = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        setIsInstalled(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [deferredPrompt]);

  if (!isWeb) {
    return {
      isInstalled: true,
      dismissed: true,
      isIOSWeb: false,
      isAndroidWeb: false,
      canNativeInstall: false,
      androidApkUrl,
      triggerInstall: async () => false,
      dismissBanner: () => {},
    };
  }

  return {
    isInstalled,
    dismissed,
    isIOSWeb,
    isAndroidWeb,
    canNativeInstall: Boolean(deferredPrompt),
    androidApkUrl,
    triggerInstall,
    dismissBanner,
  };
}
