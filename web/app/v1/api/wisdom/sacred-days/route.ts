import { handleSacredDaysRequest } from '@core/server/routes/sacredDays';

// Writing a missing day's text can take Claude a while; the route stops waiting after 20 s.
export const maxDuration = 60;

export async function GET(request: Request): Promise<Response> {
  return handleSacredDaysRequest(request);
}
