import { handleGurukulRecordRequest } from '@core/server/routes/gurukulRecord';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  return handleGurukulRecordRequest(request);
}
