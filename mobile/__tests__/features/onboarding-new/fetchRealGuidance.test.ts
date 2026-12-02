import { apiFetch } from '@/lib/apiFetch';
import { getSupabaseClient } from '@/lib/supabase';
import { fetchRealGuidance } from '@/features/onboarding-new/fetchRealGuidance';

jest.mock('@/lib/apiFetch', () => ({ apiFetch: jest.fn() }));
jest.mock('@/lib/supabase', () => ({ getSupabaseClient: jest.fn() }));

const askResponse = {
  answer: { summary: 'You are heard.', practical_guidance: 'Act without clinging.' },
  interpretation: { synthesis: 'Duty over outcome.' },
  sources: [{ translation: 'You have a claim on action alone.', citation_label: 'Bhagavad Gita 2.47' }],
};

function mockSession(session: { access_token: string } | null) {
  (getSupabaseClient as jest.Mock).mockReturnValue({
    auth: { getSession: jest.fn().mockResolvedValue({ data: { session } }) },
  });
}

describe("onboarding step 5's ask request", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (apiFetch as jest.Mock).mockResolvedValue({ ok: true, status: 200, json: async () => askResponse });
  });

  it('sends the signed-in token', async () => {
    mockSession({ access_token: 'token-a' });

    await expect(fetchRealGuidance('What is dharma?', 'Asha')).resolves.toEqual({
      hearing: 'You are heard.',
      anchor: 'You have a claim on action alone.',
      reference: 'Bhagavad Gita 2.47',
      action: 'Act without clinging.',
    });

    const [path, options] = (apiFetch as jest.Mock).mock.calls[0];
    expect(path).toBe('/api/ask');
    expect(options.headers).toEqual({ 'Content-Type': 'application/json', Authorization: 'Bearer token-a' });
  });

  it('still works signed out, without an Authorization header', async () => {
    mockSession(null);

    await fetchRealGuidance('What is dharma?', '');

    const [, options] = (apiFetch as jest.Mock).mock.calls[0];
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(options.body)).toMatchObject({ message: 'What is dharma?', userContext: { userName: 'Seeker' } });
  });
});
