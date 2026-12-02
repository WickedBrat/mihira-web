import { handleGurukulRecordRequest } from '@core/server/routes/gurukulRecord';

export async function POST(request: Request): Promise<Response> {
  return handleGurukulRecordRequest(request);
}
