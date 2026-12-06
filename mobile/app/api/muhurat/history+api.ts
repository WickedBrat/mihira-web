import { handleMuhuratHistoryRequest } from '@core/server/routes/muhuratHistory';

export async function GET(request: Request): Promise<Response> {
  return handleMuhuratHistoryRequest(request);
}
