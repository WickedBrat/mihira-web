import { handleUsageRequest } from '@core/server/routes/usage';

export async function GET(request: Request): Promise<Response> {
  return handleUsageRequest(request);
}
