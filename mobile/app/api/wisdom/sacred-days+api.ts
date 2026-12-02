import { handleSacredDaysRequest } from '@core/server/routes/sacredDays';

export async function GET(request: Request): Promise<Response> {
  return handleSacredDaysRequest(request);
}
