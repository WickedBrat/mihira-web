import { handleGitaChapterRequest } from '@core/server/routes/gurukul';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ chapter: string }> }
): Promise<Response> {
  const { chapter } = await params;
  return handleGitaChapterRequest(chapter);
}
