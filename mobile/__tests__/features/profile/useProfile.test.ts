import { renderHook, act, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useProfile } from '@/features/profile/useProfile';
import { getCachedProfile, saveCachedProfile } from '@/lib/profileStorage';
import { checkInternetReachable } from '@/lib/connectivity';

jest.mock('@/lib/connectivity', () => ({ checkInternetReachable: jest.fn(() => Promise.resolve(true)) }));

const mockGetToken = jest.fn().mockResolvedValue('test-jwt');
jest.mock('@/lib/auth', () => ({
  useAuth: jest.fn(),
}));

// Mock Supabase client
const mockSingle = jest.fn();
const mockEq = jest.fn(() => ({ single: mockSingle }));
const mockSelect = jest.fn(() => ({ eq: mockEq }));
const mockUpdate = jest.fn(() => ({ eq: jest.fn().mockResolvedValue({ error: null }) }));
const mockUpsert = jest.fn().mockResolvedValue({ error: null });
const mockFrom = jest.fn(() => ({
  upsert: mockUpsert,
  select: mockSelect,
  update: mockUpdate,
}));
const mockClient = { from: mockFrom };

jest.mock('@/lib/supabase', () => ({
  getSupabaseClient: jest.fn(() => mockClient),
}));

// Stable like the real provider's: a new function each render would reload the profile every render.
const mockShowToast = jest.fn();
jest.mock('@/components/ui/ToastProvider', () => ({
  useToast: () => ({ showToast: mockShowToast }),
}));

const { useAuth } = require('@/lib/auth') as {
  useAuth: jest.Mock;
};

describe('useProfile (signed out)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: false, userId: null, getToken: mockGetToken });
  });

  it('returns initial empty profile when signed out', () => {
    const { result } = renderHook(() => useProfile());
    expect(result.current.profile.name).toBe('');
    expect(result.current.profile.language).toBe('English');
  });

  it('does not call Supabase when signed out', () => {
    renderHook(() => useProfile());
    expect(mockFrom).not.toHaveBeenCalled();
  });
});

describe('useProfile (signed in)', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    useAuth.mockReturnValue({
      isLoaded: true,
      isSignedIn: true,
      userId: 'user_123',
      getToken: mockGetToken,
    });
    mockSingle.mockResolvedValue({
      data: {
        id: 'user_123',
        name: 'Arjun',
        birth_dt: '01/01/2000, 9:00 AM',
        birth_place: 'Mumbai, India',
        gender: 'male',
        language: 'Hindi',
        region: 'India',
        focus_area: 'purpose',
      },
      error: null,
    });
  });

  it('fetches and populates profile from Supabase on mount', async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.profile.name).toBe('Arjun'));
    expect(result.current.profile.language).toBe('Hindi');
    expect(result.current.profile.birth_place).toBe('Mumbai, India');
    expect(result.current.profile.gender).toBe('male');
  });

  it('updateField updates local state immediately', async () => {
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.profile.name).toBe('Arjun'));
    act(() => {
      result.current.updateField('name', 'Krishna');
    });
    expect(result.current.profile.name).toBe('Krishna');
  });

  it('a saved field reaches other screens using the profile, without saving it again', async () => {
    const editor = renderHook(() => useProfile());
    const home = renderHook(() => useProfile());
    await waitFor(() => expect(editor.result.current.profile.name).toBe('Arjun'));
    await waitFor(() => expect(home.result.current.profile.name).toBe('Arjun'));
    mockUpsert.mockClear();

    await act(async () => {
      await editor.result.current.saveField('birth_place', 'Varanasi, Uttar Pradesh, India');
    });

    expect(home.result.current.profile.birth_place).toBe('Varanasi, Uttar Pradesh, India');
    // Only the editor's save went to the server.
    await new Promise((resolve) => setTimeout(resolve, 900));
    expect(mockUpsert).toHaveBeenCalledTimes(1);
  });
});

describe('useProfile offline', () => {
  const saved = {
    name: 'Arjun',
    birth_dt: '01/01/2000, 9:00 AM',
    birth_place: 'Mumbai, India',
    gender: 'male',
    language: 'English' as const,
    region: 'India',
    focus_area: '',
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    await AsyncStorage.clear();
    useAuth.mockReturnValue({ isLoaded: true, isSignedIn: true, userId: 'user_123', getToken: mockGetToken });
  });

  afterEach(() => {
    (console.error as jest.Mock).mockRestore();
  });

  it('shows the copy saved on the phone and no error toast when offline', async () => {
    await saveCachedProfile({ userId: 'user_123', profile: saved, savedAt: '2026-12-01T00:00:00Z' });
    mockUpsert.mockResolvedValueOnce({ error: { message: 'Load failed' } });
    (checkInternetReachable as jest.Mock).mockResolvedValueOnce(false);

    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.profile.birth_place).toBe('Mumbai, India'));
    await waitFor(() => expect(checkInternetReachable).toHaveBeenCalled());

    expect(result.current.profile.birth_dt).toBe('01/01/2000, 9:00 AM');
    expect(mockShowToast).not.toHaveBeenCalled();
  });

  it('still says so when the profile fails to load while online', async () => {
    mockUpsert.mockResolvedValueOnce({ error: { message: 'permission denied' } });

    renderHook(() => useProfile());
    await waitFor(() =>
      expect(mockShowToast).toHaveBeenCalledWith(expect.objectContaining({ title: 'Could not load profile' })),
    );
  });

  it('keeps the saved copy up to date after a load and after a save', async () => {
    mockSingle.mockResolvedValue({ data: { ...saved, name: 'Arjun' }, error: null });
    const { result } = renderHook(() => useProfile());
    await waitFor(() => expect(result.current.profile.name).toBe('Arjun'));
    await waitFor(async () => expect((await getCachedProfile('user_123'))?.profile.birth_place).toBe('Mumbai, India'));

    await act(async () => {
      await result.current.saveField('birth_place', 'Pune, India');
    });
    await waitFor(async () => expect((await getCachedProfile('user_123'))?.profile.birth_place).toBe('Pune, India'));
  });
});
