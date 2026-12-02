import { handleFestivalsRequest } from '@core/server/routes/festivals';

export async function GET(request: Request): Promise<Response> {
  return handleFestivalsRequest(request);
}
