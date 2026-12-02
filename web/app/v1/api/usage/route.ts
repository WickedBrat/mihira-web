import { handleUsageRequest } from '@core/server/routes/usage';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  return handleUsageRequest(request);
}
