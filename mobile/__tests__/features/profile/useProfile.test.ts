import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useProfile } from '@/features/profile/useProfile';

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
  beforeEach(() => {
    jest.clearAllMocks();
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
