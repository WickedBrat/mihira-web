import { handleMuhuratHistoryRequest } from '@core/server/routes/muhuratHistory';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  return handleMuhuratHistoryRequest(request);
}
