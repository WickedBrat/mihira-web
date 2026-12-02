import { handleGitaChapterRequest } from '@core/server/routes/gurukul';

export async function GET(_request: Request, params: { chapter?: string }): Promise<Response> {
  return handleGitaChapterRequest(params?.chapter);
}
