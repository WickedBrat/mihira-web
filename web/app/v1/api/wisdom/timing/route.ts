import { handleTimingRequest } from '@core/server/routes/timing';

export async function GET(request: Request): Promise<Response> {
  return handleTimingRequest(request);
}
