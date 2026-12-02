import { handleHistorySyncRequest } from '@core/server/routes/historySync';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  return handleHistorySyncRequest(request);
}
