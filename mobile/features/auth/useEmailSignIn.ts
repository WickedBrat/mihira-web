// Email sign-in with a one-time code (Supabase OTP). The same email also carries a sign-in link;
// tapping it opens mihira://oauth-native-callback, which lib/auth.tsx turns into a session.
import { useState } from 'react';
import { makeRedirectUri } from 'expo-auth-session';
import { analytics } from '@/lib/analytics';
import { getSupabaseClient } from '@/lib/supabase';
import { useIsOffline } from '@/lib/connectivity';

const redirectUrl = makeRedirectUri({
  scheme: 'mihira',
  path: 'oauth-native-callback',
});

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string) {
  return EMAIL_PATTERN.test(email.trim());
}

/** Supabase codes are 6 digits by default; projects can set up to 10. */
export function normalizeCode(code: string) {
  return code.replace(/\D/g, '').slice(0, 10);
}

type Stage = 'email' | 'code';

export function useEmailSignIn(onSuccess?: () => void) {
  const isOffline = useIsOffline();
  const [stage, setStage] = useState<Stage>('email');
  const [email, setEmail] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendCode = async (rawEmail: string = email) => {
    const target = rawEmail.trim().toLowerCase();
    if (isOffline) return false;
    if (!isValidEmail(target)) {
      setError('Enter a valid email address.');
      return false;
    }
    setError(null);
    setIsSending(true);
    try {
      const { error: otpError } = await getSupabaseClient().auth.signInWithOtp({
        email: target,
        options: { shouldCreateUser: true, emailRedirectTo: redirectUrl },
      });
      if (otpError) throw otpError;
      setEmail(target);
      setStage('code');
      return true;
    } catch (err) {
      console.error('[useEmailSignIn] send code error', err);
      setError(err instanceof Error ? err.message : 'Could not send the code. Please try again.');
      return false;
    } finally {
      setIsSending(false);
    }
  };

  const verifyCode = async (rawCode: string) => {
    const token = normalizeCode(rawCode);
    if (isOffline) return false;
    if (token.length < 6) {
      setError('Enter the code from the email.');
      return false;
    }
    setError(null);
    setIsVerifying(true);
    try {
      const { data, error: verifyError } = await getSupabaseClient().auth.verifyOtp({
        email,
        token,
        type: 'email',
      });
      if (verifyError) throw verifyError;
      if (!data.session) throw new Error('No session was created. Please try again.');
      analytics.userSignedIn({ method: 'email' });
      onSuccess?.();
      return true;
    } catch (err) {
      console.error('[useEmailSignIn] verify code error', err);
      setError(
        err instanceof Error && /expired|invalid/i.test(err.message)
          ? 'That code is wrong or has expired. Check the email or send a new code.'
          : err instanceof Error
            ? err.message
            : 'Could not sign in. Please try again.'
      );
      return false;
    } finally {
      setIsVerifying(false);
    }
  };

  const changeEmail = () => {
    setStage('email');
    setError(null);
  };

  return {
    stage,
    email,
    setEmail,
    sendCode,
    verifyCode,
    changeEmail,
    isSending,
    isVerifying,
    isBusy: isSending || isVerifying,
    error,
    isOffline,
  };
}
