import { handleCalendarRequest } from '@core/server/routes/calendar';

export async function GET(request: Request): Promise<Response> {
  return handleCalendarRequest(request);
}
