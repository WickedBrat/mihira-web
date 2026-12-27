const mockIsAvailableAsync = jest.fn();
const mockSignInAsync = jest.fn();
jest.mock('expo-apple-authentication', () => ({
  isAvailableAsync: (...args: unknown[]) => mockIsAvailableAsync(...args),
  signInAsync: (...args: unknown[]) => mockSignInAsync(...args),
  AppleAuthenticationScope: { FULL_NAME: 'FULL_NAME', EMAIL: 'EMAIL' },
}));

const mockGetRandomBytesAsync = jest.fn();
const mockDigestStringAsync = jest.fn();
jest.mock('expo-crypto', () => ({
  getRandomBytesAsync: (...args: unknown[]) => mockGetRandomBytesAsync(...args),
  digestStringAsync: (...args: unknown[]) => mockDigestStringAsync(...args),
  CryptoDigestAlgorithm: { SHA256: 'SHA256' },
}));

const mockSignInWithIdToken = jest.fn();
const mockUpdateUser = jest.fn();
jest.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({
    auth: {
      signInWithIdToken: (...args: unknown[]) => mockSignInWithIdToken(...args),
      updateUser: (...args: unknown[]) => mockUpdateUser(...args),
    },
  }),
}));

import {
  isNativeAppleSignInAvailable,
  signInWithAppleNative,
} from '@/features/auth/nativeAppleSignIn';

describe('isNativeAppleSignInAvailable', () => {
  it('delegates to AppleAuthentication.isAvailableAsync', async () => {
    mockIsAvailableAsync.mockResolvedValue(true);
    await expect(isNativeAppleSignInAvailable()).resolves.toBe(true);
    expect(mockIsAvailableAsync).toHaveBeenCalledTimes(1);
  });
});

describe('signInWithAppleNative', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetRandomBytesAsync.mockResolvedValue(new Uint8Array([1, 2, 3, 4]));
    mockDigestStringAsync.mockResolvedValue('hashed-nonce-abc');
    mockSignInWithIdToken.mockResolvedValue({ data: {}, error: null });
    mockUpdateUser.mockResolvedValue({ data: {}, error: null });
  });

  it('hashes a nonce derived from random bytes and passes it to signInAsync', async () => {
    mockSignInAsync.mockResolvedValue({ identityToken: 'id-token-1', fullName: null });

    await signInWithAppleNative();

    expect(mockDigestStringAsync).toHaveBeenCalledWith('SHA256', '01020304');
    expect(mockSignInAsync).toHaveBeenCalledWith({
      requestedScopes: ['FULL_NAME', 'EMAIL'],
      nonce: 'hashed-nonce-abc',
    });
  });

  it('exchanges the identity token and raw nonce with Supabase', async () => {
    mockSignInAsync.mockResolvedValue({ identityToken: 'id-token-1', fullName: null });

    await signInWithAppleNative();

    expect(mockSignInWithIdToken).toHaveBeenCalledWith({
      provider: 'apple',
      token: 'id-token-1',
      nonce: '01020304',
    });
  });

  it('patches full_name metadata when Apple returns a name', async () => {
    mockSignInAsync.mockResolvedValue({
      identityToken: 'id-token-1',
      fullName: { givenName: 'Arjun', familyName: 'Sharma' },
    });

    await signInWithAppleNative();

    expect(mockUpdateUser).toHaveBeenCalledWith({ data: { full_name: 'Arjun Sharma' } });
  });

  it('joins only the present name parts when Apple returns a partial name', async () => {
    mockSignInAsync.mockResolvedValue({
      identityToken: 'id-token-1',
      fullName: { givenName: 'Arjun', familyName: null },
    });

    await signInWithAppleNative();

    expect(mockUpdateUser).toHaveBeenCalledWith({ data: { full_name: 'Arjun' } });
  });

  it('does not patch metadata when Apple returns no name (returning user)', async () => {
    mockSignInAsync.mockResolvedValue({ identityToken: 'id-token-1', fullName: null });

    await signInWithAppleNative();

    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it('does not throw when the full_name metadata patch fails', async () => {
    mockSignInAsync.mockResolvedValue({
      identityToken: 'id-token-1',
      fullName: { givenName: 'Arjun', familyName: null },
    });
    mockUpdateUser.mockRejectedValue(new Error('network down'));

    await expect(signInWithAppleNative()).resolves.toBeUndefined();
  });

  it('throws when Apple does not return an identity token', async () => {
    mockSignInAsync.mockResolvedValue({ identityToken: null, fullName: null });

    await expect(signInWithAppleNative()).rejects.toThrow(
      'Apple did not return an identity token.'
    );
  });

  it('throws the Supabase error when the identity token exchange fails', async () => {
    mockSignInAsync.mockResolvedValue({ identityToken: 'id-token-1', fullName: null });
    mockSignInWithIdToken.mockResolvedValue({ data: null, error: new Error('invalid token') });

    await expect(signInWithAppleNative()).rejects.toThrow('invalid token');
  });
});
