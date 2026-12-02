import { handleHistorySyncRequest } from '@core/server/routes/historySync';

export async function POST(request: Request): Promise<Response> {
  return handleHistorySyncRequest(request);
}
