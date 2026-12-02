import { handleGurukulExplanationRequest } from '@core/server/routes/gurukulExplanation';

export async function GET(_request: Request, params: { passageId?: string }): Promise<Response> {
  return handleGurukulExplanationRequest(params?.passageId);
}
