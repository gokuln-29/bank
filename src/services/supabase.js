import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
// Supabase's current quickstart uses EXPO_PUBLIC_SUPABASE_KEY; older docs use
// EXPO_PUBLIC_SUPABASE_ANON_KEY.  Accept either.
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const KYC_BUCKET = process.env.EXPO_PUBLIC_SUPABASE_KYC_BUCKET || 'kyc';

export const supabaseEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let cachedClient = null;
let warnedDisabled = false;

export function getSupabase() {
  if (!supabaseEnabled) {
    if (!warnedDisabled) {
      console.info('[supabase] disabled — set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to enable live backend.');
      warnedDisabled = true;
    }
    return null;
  }

  if (cachedClient) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    console.info('[supabase] client initialized successfully');
    return cachedClient;
  } catch (error) {
    console.error('[supabase] initialization failed:', error?.message);
    return null;
  }
}
