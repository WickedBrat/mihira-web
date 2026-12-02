import { handleGurukulExplanationRequest } from '@core/server/routes/gurukulExplanation';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ passageId: string }> }
): Promise<Response> {
  const { passageId } = await params;
  return handleGurukulExplanationRequest(passageId);
}
