import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  '';

// Strict opt-in: default is 100% local-only (zero personal data collected, zero network calls).
export const isCloudSyncEnabled =
  process.env.EXPO_PUBLIC_CLOUD_SYNC_ENABLED?.trim().toLowerCase() === 'true';

export const isGoogleAuthEnabled =
  process.env.EXPO_PUBLIC_GOOGLE_ENABLED?.trim().toLowerCase() === 'true';

export const isSupabaseConfigured = Boolean(
  isCloudSyncEnabled && supabaseUrl && supabaseKey,
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
        flowType: 'pkce',
      },
    })
  : null;

// Keep session tokens fresh while native app is in the foreground
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
