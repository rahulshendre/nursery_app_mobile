import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';

/** Prefer local session (RN); fall back to server-validated user. */
export async function getCurrentAuthUser(): Promise<{ user: User | null; error?: string }> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionData.session?.user) {
    return { user: sessionData.session.user };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userData.user) {
    return { user: userData.user };
  }

  return {
    user: null,
    error: userError?.message || sessionError?.message || 'Not authenticated',
  };
}
