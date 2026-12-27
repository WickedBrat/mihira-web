import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { getSupabaseClient } from '@/lib/supabase';

async function generateNonce(): Promise<{ rawNonce: string; hashedNonce: string }> {
  const randomBytes = await Crypto.getRandomBytesAsync(32);
  const rawNonce = Array.from(randomBytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
  const hashedNonce = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    rawNonce
  );
  return { rawNonce, hashedNonce };
}

async function patchFullNameMetadata(
  fullName: AppleAuthentication.AppleAuthenticationFullName | null
) {
  if (!fullName) return;

  const name = [fullName.givenName, fullName.familyName].filter(Boolean).join(' ').trim();
  if (!name) return;

  try {
    const { error } = await getSupabaseClient().auth.updateUser({ data: { full_name: name } });
    if (error) console.error('[nativeAppleSignIn] full name patch error', error);
  } catch (error) {
    console.error('[nativeAppleSignIn] full name patch error', error);
  }
}

export async function isNativeAppleSignInAvailable(): Promise<boolean> {
  return AppleAuthentication.isAvailableAsync();
}

export async function signInWithAppleNative(): Promise<void> {
  const { rawNonce, hashedNonce } = await generateNonce();

  const credential = await AppleAuthentication.signInAsync({
    requestedScopes: [
      AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
      AppleAuthentication.AppleAuthenticationScope.EMAIL,
    ],
    nonce: hashedNonce,
  });

  if (!credential.identityToken) {
    throw new Error('Apple did not return an identity token.');
  }

  const { error } = await getSupabaseClient().auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
    nonce: rawNonce,
  });
  if (error) throw error;

  await patchFullNameMetadata(credential.fullName ?? null);
}
